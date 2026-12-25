// 1) Incolla qui la configurazione del tuo progetto Firebase
//    (Console Firebase > Impostazioni progetto > Le tue app > Config).
//    Finché i valori restano "INSERISCI...", il sito gira in prova con la memoria del browser.
window.FIREBASE_CONFIG = {
  apiKey: "INSERISCI_API_KEY",
  authDomain: "INSERISCI_AUTH_DOMAIN",
  projectId: "INSERISCI_PROJECT_ID",
  storageBucket: "INSERISCI_STORAGE_BUCKET",
  messagingSenderId: "INSERISCI_MESSAGING_SENDER_ID",
  appId: "INSERISCI_APP_ID"
};

// 2) Facoltativo: numero WhatsApp di Luli con prefisso, solo cifre (es. "393331234567").
//    Se lo scrivi, dopo una richiesta o un messaggio compare "Avvisa Luli su WhatsApp".
//    Attenzione: chi apre il codice del sito può leggerlo.
window.LULI_WHATSAPP = "";
