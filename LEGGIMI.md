# Luli Shop

## Provarlo subito
Apri `index.html` con un doppio clic. Il pannello di Luli è `luli.html`.
Senza Firebase i dati restano nel browser in cui provi.

## Firebase (progetto luli-shop)
La configurazione è già in `firebase-config.js`. Nella console https://console.firebase.google.com:
1. **Firestore Database** → Crea database (modalità produzione).
2. Firestore → **Regole**: incolla il contenuto di `firestore.rules` e pubblica.
3. **Authentication** → Metodo di accesso: attiva **Google**.
4. Authentication → Impostazioni → **Domini autorizzati**: aggiungi il dominio del sito (es. `lu-mari.github.io`).
5. Nel sito, in fondo alla pagina, **Accedi** con lucianomveccia@gmail.com o paola.fatigato@gmail.com: compare **Area di Luli**.

Aprendo i file con un doppio clic l'accesso con Google non funziona: serve il sito online.

## Metterlo online
    npm install -g firebase-tools
    firebase login
    firebase use --add
    firebase deploy

## Offerte e capi
- Gli amici aprono un capo e premono **Fai un'offerta**. Luli dal pannello accetta, rifiuta o propone un altro prezzo.
- Il prezzo concordato vale solo per chi ha fatto l'offerta: lo ritrova nel carrello.
- Un capo venduto o ritirato si toglie con **Elimina**: sparisce dal sito insieme a foto, offerte e cuori.
- Se hai già pubblicato le regole di Firestore, incolla di nuovo `firestore.rules`.

## Descrizione della marca
- Scrivendo la marca in un capo, la sua descrizione compare da sola e si può sempre modificare.
- È unica per marca: la modifica vale per tutti i capi di quella marca.
- Per le marche non ancora conosciute la scrivi la prima volta, poi resta salvata.
- Con Firebase incolla di nuovo `firestore.rules` e pubblica, altrimenti le tue modifiche non si salvano.

## Cose da sapere
- **Prima di pubblicare** sostituisci i capi di esempio: foto, nomi, marche, prezzi e commenti
  sono solo dimostrativi, e le foto di esempio non sono di Luli.
- **Notifiche**: Luli le vede nel pannello. Con "Attiva gli avvisi" il browser lo avvisa finché
  il pannello è aperto. Per farlo avvisare anche a sito chiuso, scrivi il suo numero in
  `LULI_WHATSAPP`: gli amici avranno il pulsante "Avvisa Luli su WhatsApp".
  Le notifiche push vere richiedono Cloud Functions, con il piano a pagamento di Firebase.
- Le foto caricate dal pannello vengono ridotte e salvate in Firestore: non serve Storage.
- Tutti vedono la vetrina. Per cuori, carrello, offerte e messaggi serve l’accesso con Google; Luli vede nome ed email.
