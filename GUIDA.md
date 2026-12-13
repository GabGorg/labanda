# La Banda: guida passo passo (tutto dal telefono)

Ti servono circa 20 minuti. Dall'iPhone usa **Safari**, da Android usa **Chrome**. Non serve installare niente.

I file dell'app sono 10:
`index.html`, `fb.js`, `sw.js`, `manifest.json`, `config.js`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `firestore.rules`

---

## 0. Porta i file sull'iPhone

1. Manda sull'iPhone il file **LaBanda.zip** (con AirDrop, iCloud Drive o via mail a te stesso).
2. Apri l'app **File**, trova `LaBanda.zip` e **toccalo**: iPhone lo estrae in una cartella `LaBanda`.

---

## 1. Firebase: crea il database

### 1a. Il progetto
1. Vai su **console.firebase.google.com** ed entra con un account Google.
2. Tocca **Crea un progetto** (o «Aggiungi progetto»). Nome: `labanda`.
3. Quando ti chiede di **Google Analytics**, **disattivalo** (non serve). Tocca **Crea progetto** e aspetta.

### 1b. L'app web (per avere i codici di configurazione)
1. Nella pagina del progetto tocca l'icona **`</>`** («Web»).
2. Nome: `La Banda`. **Non** spuntare «Firebase Hosting». Tocca **Registra app**.
3. Appare un blocco di codice con `const firebaseConfig = { apiKey: "...", ... }`.
   **Tienilo aperto** o copia i 6 valori in una nota: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`.
   (Li ritrovi sempre in ⚙️ **Impostazioni progetto → Generali → Le tue app**.)

### 1c. Accesso anonimo
1. Menu (☰) → **Build → Authentication** → **Inizia**.
2. Scheda **Metodo di accesso** → scegli **Anonimo** → attiva l'interruttore → **Salva**.

### 1d. Firestore (il database)
1. Menu → **Build → Firestore Database** → **Crea database**.
2. Località: scegli **eur3 (Europe)** o `europe-west`. Avanti.
3. Scegli **Avvia in modalità produzione** → **Crea**.

### 1e. Le regole di sicurezza
1. Sempre in Firestore, apri la scheda **Regole**.
2. Nell'app **File** apri `firestore.rules` → tieni premuto il testo → **Seleziona tutto → Copia**.
   (Se File non lo apre, aprilo da GitHub dopo il passo 2 e copialo da lì.)
3. Torna su Firebase, cancella tutto quello che c'è nell'editor delle regole e **incolla**.
4. Tocca **Pubblica**.

> Le regole fanno sì che solo i membri approvati leggano e scrivano, che la configurazione la cambi solo l'admin e che ognuno modifichi solo il proprio profilo.

---

## 2. GitHub Pages: metti l'app online

### 2a. Il repository
1. Vai su **github.com** e crea un account (o entra).
2. Tocca **+** (in alto) → **New repository**.
3. Nome: `labanda`. Lascialo **Public**. Tocca **Create repository**.

### 2b. Carica i file
1. Nella pagina del repository tocca **uploading an existing file** (oppure **Add file → Upload files**).
2. Tocca **choose your files** → **Sfoglia** → apri la cartella `LaBanda` → tocca **Seleziona** in alto → seleziona **tutti i file** (anche GUIDA.md va bene) → **Apri**.
3. In fondo tocca **Commit changes**.

### 2c. Inserisci la configurazione di Firebase
1. Nel repository tocca il file **config.js** → icona della **matita ✏️**.
2. Sostituisci ogni `INCOLLA_QUI...` con i valori del passo 1b (lascia le virgolette). Esempio:
   ```js
   apiKey: "AIzaSyB...",
   authDomain: "labanda-12345.firebaseapp.com",
   projectId: "labanda-12345",
   storageBucket: "labanda-12345.appspot.com",
   messagingSenderId: "1234567890",
   appId: "1:1234567890:web:abc123"
   ```
3. Tocca **Commit changes…** → **Commit changes**.

> La `apiKey` di Firebase non è un segreto: serve solo a trovare il progetto. A proteggere i dati sono le regole del passo 1e.

### 2d. Accendi GitHub Pages
1. Nel repository vai su **Settings** (se non lo vedi, scorri le schede in alto o usa il menu «…»).
2. A sinistra (o nel menu) **Pages**.
3. In **Source** scegli **Deploy from a branch**; in **Branch** scegli **main** e **/ (root)** → **Save**.
4. Aspetta 1–2 minuti e ricarica la pagina: in alto appare il link, tipo
   **https://TUONOME.github.io/labanda/**

### 2e. Autorizza il dominio (consigliato)
Su Firebase: **Authentication → Impostazioni → Domini autorizzati → Aggiungi dominio** → scrivi `TUONOME.github.io` → **Aggiungi**.

---

## 3. Primo avvio: diventa admin

**Su iPhone**
1. Apri il link in **Safari**.
2. Tocca **Condividi** (quadrato con la freccia ⬆️) → **Aggiungi alla schermata Home** → **Aggiungi**.
3. Apri **La Banda dalla schermata Home** (non da Safari: su iPhone non condividono i dati, quindi il profilo va creato dentro l'app installata).

**Su Android**
1. Apri il link in **Chrome**.
2. Tocca **Installa** nel riquadro verde dell'app, oppure i **tre puntini ⋮** → **Installa app** (o «Aggiungi a schermata Home»). Con Samsung Internet: menu ☰ → «Aggiungi pagina a» → «Schermata Home».
3. Apri La Banda dalla schermata Home. Su Android browser e app condividono i dati: se hai già creato il profilo in Chrome, lo ritrovi.
4. Sei il primo: scegli il **codice segreto admin** (segnatelo!) e crea il tuo profilo.
5. In Home tocca **⚙️ Admin → Copia link** e mandalo agli amici.

Gli amici fanno lo stesso (passi 1–3), ognuno col suo telefono, creano il profilo e restano **in attesa**: tu li approvi da **⚙️ Admin** (in Home compare un pallino rosa quando c'è qualcuno in attesa).

**Cambi telefono?** Apri l'app sul nuovo telefono, nella schermata di ingresso tocca **«Sono l'admin (ho il codice segreto)»** e inserisci il codice: torni admin con il tuo profilo.

---

## 4. Domande frequenti

**Vedo «Manca la configurazione».** `config.js` non è stato compilato bene: controlla che non ci sia più `INCOLLA_QUI` e che le virgolette siano rimaste. Poi chiudi e riapri l'app.

**Vedo «Accesso non riuscito».** Non hai attivato l'accesso **Anonimo** (passo 1c).

**Vedo «Non riesco a leggere il database».** Le regole non sono pubblicate (passo 1e) o Firestore non è stato creato (passo 1d).

**Ho cambiato un file ma il telefono mostra la versione vecchia.** Chiudi l'app dal multitasking e riaprila (a volte due volte). Se cambi molto, apri `sw.js` su GitHub e cambia `banda-v1` in `banda-v2`.

**Quanto regge il piano gratuito?** 50.000 letture e 20.000 scritture al giorno, 1 GB di spazio: per un gruppo di amici basta e avanza. Le foto pesano circa 100–300 KB l'una; se un giorno lo spazio finisce, l'admin può usare **Svuota la chat**.

**Voglio solo provarla senza Firebase.** Aggiungi `?demo=1` in fondo al link: i dati restano solo su quel telefono.

**Bestemmie e parolacce.** La modalità «senza censura» è **accesa** di base: il bot e i generatori bestemmiano e insultano pesante. Per spegnerla: **⚙️ Admin → Bot Insolente → 🔞 Senza censura**.

**Voglio cambiare insulti, carte, domande…** Su GitHub apri `index.html` con la matita e cerca `var T = {`: lì ci sono tutti i testi, uno per riga tra virgolette.
