// 1) Configurazione del progetto Firebase "luli-shop". Non è segreta: a proteggere
//    i dati sono le regole di firestore.rules.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCMkXrOoIS1m-BF14RCqxJE25qF8tUt0e8",
  authDomain: "luli-shop.firebaseapp.com",
  projectId: "luli-shop",
  storageBucket: "luli-shop.firebasestorage.app",
  messagingSenderId: "955379516738",
  appId: "1:955379516738:web:c6eef99372d18d9dd174db"
};

// Gli account Google che gestiscono il negozio. Se cambiano, vanno cambiati anche in firestore.rules.
window.LULI_EMAIL = ["lucianomveccia@gmail.com", "paola.fatigato@gmail.com"];

// 2) Facoltativo: numero WhatsApp di Luli con prefisso, solo cifre (es. "393331234567").
//    Se lo scrivi, dopo una richiesta o un messaggio compare "Avvisa Luli su WhatsApp".
//    Attenzione: chi apre il codice del sito può leggerlo.
window.LULI_WHATSAPP = "";
