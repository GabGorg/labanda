/* =========================================================
   fb.js — piccolo strato sopra Firebase (Firestore + Auth anonimo)
   Espone window.DB con la stessa interfaccia in due modalità:
   - "firebase": database vero, condiviso con la banda
   - "demo": tutto salvato solo su questo telefono (per provare)
   I percorsi sono stringhe: "msgs" (collezione) o "msgs/abc" (documento).
   ========================================================= */
(function () {
  var DEL = { __del: true };

  function isDocPath(p) { return p.split('/').length % 2 === 0; }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function rid() {
    var c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', s = '';
    for (var i = 0; i < 20; i++) s += c[Math.floor(Math.random() * c.length)];
    return s;
  }
  function configOk(c) {
    return c && c.apiKey && c.apiKey.indexOf('INCOLLA') < 0 && c.projectId && c.projectId.indexOf('INCOLLA') < 0;
  }

  // ---------------------------------------------------------------- FIREBASE
  function makeFirebase(cfg) {
    firebase.initializeApp(cfg);
    var fs = firebase.firestore();
    var auth = firebase.auth();
    var api = { mode: 'firebase', uid: null, DEL: DEL };

    function ref(p) { return isDocPath(p) ? fs.doc(p) : fs.collection(p); }
    function conv(data) {
      if (!data || typeof data !== 'object') return data;
      var out = Array.isArray(data) ? [] : {};
      for (var k in data) {
        var v = data[k];
        if (v === DEL) out[k] = firebase.firestore.FieldValue.delete();
        else out[k] = v;
      }
      return out;
    }
    function query(p, q) {
      var r = ref(p);
      if (q && q.where) r = r.where(q.where[0], q.where[1], q.where[2]);
      if (q && q.order) r = r.orderBy(q.order, q.dir || 'asc');
      if (q && q.limit) r = q.last ? r.limitToLast(q.limit) : r.limit(q.limit);
      return r;
    }
    function snapList(s) { var a = []; s.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); }); return a; }
    function snapDoc(d) { if (!d.exists) return null; var o = d.data(); o.id = d.id; return o; }

    api.ready = function () {
      return new Promise(function (res, rej) {
        var done = false;
        auth.onAuthStateChanged(function (u) {
          if (u) { api.uid = u.uid; if (!done) { done = true; res(u.uid); } }
          else auth.signInAnonymously().catch(function (e) { if (!done) { done = true; rej(e); } });
        });
      });
    };
    // Ascolto in tempo reale. Se il server rifiuta (es. il profilo è appena stato
    // creato/approvato e il server non lo sa ancora) riprova da solo qualche volta.
    api.on = function (p, cb, q, onErr) {
      var stop = null, closed = false, tries = 0;
      function sub() {
        var err = function (e) {
          console.warn('DB.on', p, e && e.code);
          if (closed) return;
          if (tries < 6) { tries++; setTimeout(function () { if (!closed) sub(); }, 700 * tries); }
          else if (onErr) onErr(e);
        };
        if (isDocPath(p)) stop = ref(p).onSnapshot(function (d) { tries = 0; cb(snapDoc(d)); }, err);
        else stop = query(p, q).onSnapshot(function (s) { tries = 0; cb(snapList(s)); }, err);
      }
      sub();
      return function () { closed = true; if (stop) stop(); };
    };
    api.get = function (p, q) {
      if (isDocPath(p)) return ref(p).get().then(snapDoc);
      return query(p, q).get().then(snapList);
    };
    api.set = function (p, data, merge) { return ref(p).set(conv(data), merge ? { merge: true } : {}); };
    api.upd = function (p, data) { return ref(p).update(conv(data)); };
    api.del = function (p) { return ref(p).delete(); };
    api.add = function (p, data) { var id = rid(); return ref(p + '/' + id).set(conv(data)).then(function () { return id; }); };
    api.batch = function (ops) {
      var b = fs.batch();
      ops.forEach(function (o) {
        if (o.op === 'set') b.set(fs.doc(o.path), conv(o.data), o.merge ? { merge: true } : {});
        else if (o.op === 'upd') b.update(fs.doc(o.path), conv(o.data));
        else if (o.op === 'del') b.delete(fs.doc(o.path));
      });
      return b.commit();
    };
    return api;
  }

  // ---------------------------------------------------------------- DEMO (locale)
  function makeDemo() {
    var KEY = 'banda_demo_db';
    var store = {};
    try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
    var subs = [];
    var api = { mode: 'demo', uid: null, DEL: DEL };

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(store)); }
      catch (e) { console.warn('Spazio locale pieno', e); }
    }
    function parentOf(p) { return p.split('/').slice(0, -1).join('/'); }
    function list(col, q) {
      var a = [];
      for (var k in store) if (parentOf(k) === col && isDocPath(k)) { var o = clone(store[k]); o.id = k.split('/').pop(); a.push(o); }
      if (q && q.where) a = a.filter(function (o) { return o[q.where[0]] === q.where[2]; });
      if (q && q.order) {
        var f = q.order, d = q.dir === 'desc' ? -1 : 1;
        a.sort(function (x, y) { return (x[f] > y[f] ? 1 : x[f] < y[f] ? -1 : 0) * d; });
      }
      if (q && q.limit) a = q.last ? a.slice(-q.limit) : a.slice(0, q.limit);
      return a;
    }
    function docGet(p) { if (!store[p]) return null; var o = clone(store[p]); o.id = p.split('/').pop(); return o; }
    function notify(paths) {
      setTimeout(function () {
        subs.forEach(function (s) {
          var hit = paths.some(function (p) { return s.doc ? s.path === p : parentOf(p) === s.path; });
          if (hit) s.cb(s.doc ? docGet(s.path) : list(s.path, s.q));
        });
      }, 0);
    }
    function applyUpd(obj, data) {
      for (var k in data) {
        var parts = k.split('.'), o = obj;
        for (var i = 0; i < parts.length - 1; i++) { if (typeof o[parts[i]] !== 'object' || !o[parts[i]]) o[parts[i]] = {}; o = o[parts[i]]; }
        var last = parts[parts.length - 1];
        if (data[k] === DEL) delete o[last]; else o[last] = clone(data[k]);
      }
    }
    function doSet(p, data, merge) {
      if (merge && store[p]) { var o = store[p]; for (var k in data) { if (data[k] === DEL) delete o[k]; else o[k] = clone(data[k]); } }
      else { var n = {}; for (var j in data) if (data[j] !== DEL) n[j] = clone(data[j]); store[p] = n; }
    }

    api.ready = function () {
      var u = localStorage.getItem('banda_demo_uid');
      if (!u) { u = 'demo_' + rid().slice(0, 8); localStorage.setItem('banda_demo_uid', u); }
      api.uid = u;
      return Promise.resolve(u);
    };
    api.on = function (p, cb, q) {
      var s = { path: p, cb: cb, q: q, doc: isDocPath(p) };
      subs.push(s);
      setTimeout(function () { cb(s.doc ? docGet(p) : list(p, q)); }, 0);
      return function () { subs = subs.filter(function (x) { return x !== s; }); };
    };
    api.get = function (p, q) { return Promise.resolve(isDocPath(p) ? docGet(p) : list(p, q)); };
    api.set = function (p, data, merge) { doSet(p, data, merge); save(); notify([p]); return Promise.resolve(); };
    api.upd = function (p, data) {
      if (!store[p]) return Promise.reject(new Error('not-found'));
      applyUpd(store[p], data); save(); notify([p]); return Promise.resolve();
    };
    api.del = function (p) { delete store[p]; save(); notify([p]); return Promise.resolve(); };
    api.add = function (p, data) { var id = rid(); return api.set(p + '/' + id, data).then(function () { return id; }); };
    api.batch = function (ops) {
      var paths = [];
      ops.forEach(function (o) {
        paths.push(o.path);
        if (o.op === 'set') doSet(o.path, o.data, o.merge);
        else if (o.op === 'upd') { if (store[o.path]) applyUpd(store[o.path], o.data); }
        else if (o.op === 'del') delete store[o.path];
      });
      save(); notify(paths); return Promise.resolve();
    };
    api.reset = function () { localStorage.removeItem(KEY); localStorage.removeItem('banda_demo_uid'); };
    return api;
  }

  var wantDemo = /[?&]demo=1/.test(location.search) || localStorage.getItem('banda_force_demo') === '1';
  var ok = configOk(window.FB_CONFIG) && typeof firebase !== 'undefined';
  if (wantDemo) window.DB = makeDemo();
  else if (ok) window.DB = makeFirebase(window.FB_CONFIG);
  else window.DB = null; // config mancante: l'app mostra la schermata di configurazione
  window.DB_CONFIG_OK = configOk(window.FB_CONFIG);
  window.DB_newId = rid;
})();
