// Livello dati: usa Firestore se in firebase-config.js ci sono le chiavi vere,
// altrimenti localStorage (funziona solo nello stesso browser).
const Store = (() => {
  const cfg = window.FIREBASE_CONFIG || {};
  const remoto = !!cfg.apiKey && !String(cfg.apiKey).startsWith('INSERISCI') && !!window.firebase;
  let db = null;
  let auth = null;

  if (remoto) {
    if (!firebase.apps.length) firebase.initializeApp(cfg);
    db = firebase.firestore();
    auth = firebase.auth();
  }

  const CHIAVE_LOCALE = 'luli-shop-dati-v2';
  const vuoto = () => ({ prodotti: [], preferenze: [], richieste: [], messaggi: [], notifiche: [], offerte: [], vendite: [], carrelli: [] });

  function leggiLocale() {
    try {
      return { ...vuoto(), ...JSON.parse((localStorage.getItem(CHIAVE_LOCALE) || '{}').replace(/"(?:img\/(?:esempi\/)?)?([a-z0-9-]+\.(?:jpg|svg))"/g, '"img/$1"')) };
    } catch {
      return vuoto();
    }
  }

  function scriviLocale(dati) {
    localStorage.setItem(CHIAVE_LOCALE, JSON.stringify(dati));
    window.dispatchEvent(new Event('luli-store-change'));
  }

  const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // Chi sta usando il sito: con Firebase l'id dell'account, in prova il nome scritto nel benvenuto.
  const uid = () => remoto ? (auth.currentUser?.uid || '') : (localStorage.getItem('luli-utente') || '');
  const email = () => (remoto && auth.currentUser?.email) || '';

  async function add(collezione, dati) {
    const doc = { ...dati, uid: uid(), email: email(), creatoIl: Date.now() };
    if (db) return db.collection(collezione).add(doc);
    const tutti = leggiLocale();
    tutti[collezione].push({ id: nuovoId(), ...doc });
    scriviLocale(tutti);
  }

  async function set(collezione, id, dati) {
    const doc = { ...dati, aggiornatoIl: Date.now() };
    if (db) return db.collection(collezione).doc(id).set(doc, { merge: true });
    const tutti = leggiLocale();
    const i = tutti[collezione].findIndex(x => x.id === id);
    if (i >= 0) tutti[collezione][i] = { ...tutti[collezione][i], ...doc };
    else tutti[collezione].push({ id, creatoIl: Date.now(), ...doc });
    scriviLocale(tutti);
  }

  async function remove(collezione, id) {
    if (db) return db.collection(collezione).doc(id).delete();
    const tutti = leggiLocale();
    tutti[collezione] = tutti[collezione].filter(x => x.id !== id);
    scriviLocale(tutti);
  }

  // { mio: true } limita ai documenti di chi sta usando il sito.
  function subscribe(collezione, callback, { mio = false } = {}) {
    if (db) {
      const rif = db.collection(collezione);
      return (mio ? rif.where('uid', '==', uid()) : rif).onSnapshot(
        snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
        err => console.error('Firestore:', collezione, err)
      );
    }
    const emetti = () => {
      const lista = leggiLocale()[collezione];
      callback(mio ? lista.filter(d => d.uid === uid()) : lista);
    };
    const alCambioAltroTab = e => { if (e.key === CHIAVE_LOCALE) emetti(); };
    window.addEventListener('luli-store-change', emetti);
    window.addEventListener('storage', alCambioAltroTab);
    emetti();
    return () => {
      window.removeEventListener('luli-store-change', emetti);
      window.removeEventListener('storage', alCambioAltroTab);
    };
  }

  const eLuli = u => !!u && u.emailVerified && u.providerData.some(p => p.providerId === 'google.com') &&
    String(u.email).toLowerCase() === String(window.LULI_EMAIL).toLowerCase();

  // Va chiamata direttamente da un clic, altrimenti il browser blocca la finestra di Google.
  function accedi() {
    const google = new firebase.auth.GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    return auth.signInWithPopup(google);
  }

  const esci = () => auth.signOut();

  // Dice subito, e a ogni cambio di accesso, chi sta usando il sito:
  // null finché non è entrato con Google.
  function seUtente(callback) {
    if (!remoto) return;
    auth.onAuthStateChanged(u => callback(u && u.emailVerified ? {
      uid: u.uid,
      email: u.email,
      nome: (u.displayName || u.email.split('@')[0]).slice(0, 30),
      luli: eLuli(u)
    } : null));
  }

  // Pagine di Luli: chiama "pronto" solo dopo l'accesso con la sua email.
  // In prova non serve accedere.
  function riservato(pronto) {
    if (!remoto) return pronto();
    const porta = document.createElement('dialog');
    porta.className = 'foglio stretto';
    porta.innerHTML = `
      <div class="modulo">
        <h2>Accesso di Luli</h2>
        <button class="btn pieno" type="button">Accedi con Google</button>
        <p class="errore" role="alert"></p>
        <a href="index.html">Torna alla vetrina</a>
      </div>`;
    document.body.appendChild(porta);
    porta.addEventListener('cancel', e => e.preventDefault());
    const errore = porta.querySelector('.errore');
    let avviato = false;

    porta.querySelector('button').addEventListener('click', async () => {
      errore.textContent = '';
      try {
        await accedi();
      } catch (err) {
        console.error(err);
        errore.textContent = 'Accesso non riuscito. Riprova.';
      }
    });

    auth.onAuthStateChanged(utente => {
      if (avviato) return;
      if (eLuli(utente)) {
        avviato = true;
        if (porta.open) porta.close();
        pronto();
        return;
      }
      if (utente && !utente.isAnonymous) errore.textContent = 'Questo account non è quello di Luli.';
      if (!porta.open) porta.showModal();
    });
  }

  return { remoto, mode: db ? 'Firebase' : 'prova (solo questo browser)', uid, email, accedi, esci, seUtente, riservato, add, set, remove, subscribe };
})();
