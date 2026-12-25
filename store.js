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
  const vuoto = () => ({ prodotti: [], preferenze: [], richieste: [], messaggi: [], notifiche: [], offerte: [], vendite: [] });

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

  // Chi sta usando il sito: con Firebase l'id dell'account (anonimo per gli amici),
  // in prova il nome scritto nel benvenuto.
  const uid = () => remoto ? (auth.currentUser?.uid || '') : (localStorage.getItem('luli-utente') || '');

  // Gli amici entrano senza password, con un account anonimo legato al loro telefono.
  async function entraComeAmico() {
    if (!remoto) return;
    await new Promise(ok => { const stop = auth.onAuthStateChanged(() => { stop(); ok(); }); });
    if (!auth.currentUser) await auth.signInAnonymously();
  }

  async function add(collezione, dati) {
    const doc = { ...dati, uid: uid(), creatoIl: Date.now() };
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

  // Pagine di Luli: chiama "pronto" solo dopo l'accesso di un account presente nella
  // collezione 'admins'. In prova non serve accedere.
  function riservato(pronto) {
    if (!remoto) return pronto();
    const porta = document.createElement('dialog');
    porta.className = 'foglio stretto';
    porta.innerHTML = `
      <form class="modulo">
        <h2>Accesso di Luli</h2>
        <label class="campo">Email<input name="email" type="email" required autocomplete="username"></label>
        <label class="campo">Password<input name="password" type="password" required autocomplete="current-password"></label>
        <p class="errore" role="alert"></p>
        <button class="btn pieno" type="submit">Entra</button>
        <a href="index.html">Torna alla vetrina</a>
      </form>`;
    document.body.appendChild(porta);
    porta.addEventListener('cancel', e => e.preventDefault());
    const errore = porta.querySelector('.errore');
    let avviato = false;

    porta.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      errore.textContent = '';
      const f = new FormData(e.target);
      try {
        await auth.signInWithEmailAndPassword(f.get('email'), f.get('password'));
      } catch (err) {
        console.error(err);
        errore.textContent = 'Email o password non corrette. Riprova.';
      }
    });

    auth.onAuthStateChanged(async utente => {
      if (avviato) return;
      let autorizzato = false;
      if (utente && !utente.isAnonymous) {
        try { autorizzato = (await db.collection('admins').doc(utente.uid).get()).exists; }
        catch (err) { console.error(err); }
        if (!autorizzato) errore.textContent = `Questo account non è abilitato. Il suo UID è ${utente.uid}`;
      }
      if (autorizzato) {
        avviato = true;
        if (porta.open) porta.close();
        pronto();
      } else if (!porta.open) porta.showModal();
    });
  }

  return { remoto, mode: db ? 'Firebase' : 'prova (solo questo browser)', uid, entraComeAmico, riservato, add, set, remove, subscribe };
})();
