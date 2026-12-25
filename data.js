// Capi di esempio, solo per mostrare il funzionamento: nomi, prezzi e commenti sono inventati.
// I capi veri si aggiungono dal pannello di Luli (luli.html).

const STATI_RICHIESTA = {
  nuova: 'Nuova',
  in_lavorazione: 'In lavorazione',
  concordata: 'Concordata',
  completata: 'Completata',
  annullata: 'Annullata'
};

const TAGLIE = ['S', 'M', 'L'];

const capo = (id, nome, categoria, prezzo, marca, taglie, colori, commento, descrizione, altro = {}) => ({
  id, nome, categoria, prezzo, marca, taglie, colori, commento, descrizione,
  img: `img/${id}.jpg`, foto: [`img/${id}.jpg`], nuovo: false, ...altro
});

// Due righe già pronte per le marche più comuni. Quello che Luli scrive dal pannello le sostituisce.
// Le chiavi sono il nome della marca in minuscolo, senza spazi né simboli.
const MARCHE_NOTE = {
  adidas: 'Marchio sportivo tedesco, nato nel 1949. Lo riconosci dalle tre strisce su scarpe e tute.',
  asos: 'Marchio inglese nato online. Propone moda giovane, con tanti modelli e tante taglie.',
  avirex: 'Marchio americano legato all’abbigliamento da aviatore. Famoso per i giubbotti in stile militare.',
  benetton: 'Marchio italiano nato nel 1965 in Veneto. Famoso per la maglieria e i colori vivaci.',
  bershka: 'Marchio spagnolo del gruppo Inditex. Moda giovane che segue le tendenze del momento.',
  carhartt: 'Marchio americano nato nel 1889 per gli abiti da lavoro. Capi robusti, poi adottati dallo streetwear.',
  champion: 'Marchio sportivo americano, nato nel 1919. Famoso per le felpe.',
  converse: 'Marchio americano nato nel 1908. Celebre per le Chuck Taylor All Star, le sneaker in tela.',
  diesel: 'Marchio italiano fondato da Renzo Rosso nel 1978. Famoso per il denim dal carattere deciso.',
  drmartens: 'Marchio di calzature noto dal 1960 in Inghilterra. Anfibi robusti con le cuciture gialle.',
  fila: 'Marchio sportivo nato in Italia, a Biella. Molto amato per il tennis e lo stile anni 90.',
  guess: 'Marchio americano nato nel 1981. Conosciuto per i jeans e il logo a triangolo.',
  hm: 'Catena svedese nata nel 1947. Moda per tutti i giorni a prezzi accessibili.',
  levis: 'Marchio americano di San Francisco. Ha inventato i jeans con i rivetti: il modello 501 è un classico.',
  mango: 'Marchio spagnolo nato a Barcellona nel 1984. Capi femminili, curati e facili da abbinare.',
  massimodutti: 'Marchio spagnolo del gruppo Inditex. Stile elegante e sobrio, con materiali curati.',
  newbalance: 'Marchio americano di Boston. Famoso per le sneaker comode, nate per la corsa.',
  nike: 'Marchio sportivo americano, con sede in Oregon. Il suo simbolo è il baffo, lo "swoosh".',
  northface: 'Marchio americano nato a San Francisco negli anni 60. Capi tecnici da montagna e piumini.',
  thenorthface: 'Marchio americano nato a San Francisco negli anni 60. Capi tecnici da montagna e piumini.',
  puma: 'Marchio sportivo tedesco, nato nel 1948. Scarpe e abbigliamento con il felino che salta.',
  pullbear: 'Marchio spagnolo del gruppo Inditex. Stile casual e rilassato, pensato per i giovani.',
  stradivarius: 'Marchio spagnolo del gruppo Inditex. Moda femminile giovane e di tendenza.',
  timberland: 'Marchio americano del New England. Famoso per gli scarponcini impermeabili color grano.',
  vans: 'Marchio californiano nato nel 1966. Scarpe e abbigliamento amati dal mondo dello skate.',
  zara: 'Marchio spagnolo del gruppo Inditex, nato nel 1975. Porta in fretta in negozio le tendenze del momento.'
};

const PRODOTTI = [
  capo('polo-righe', 'Polo a righe anni 70', 'Magliette', 14, 'Vintage', ['M'], ['Arancio e marrone'],
    'La più allegra del banco.', 'Polo in maglia a maniche corte con colletto marrone e tre bottoni.', { nuovo: true }),
  capo('giacca-1', 'Giacca coach verde salvia', 'Giacche', 35, 'Avirex', ['M', 'L'], ['Verde salvia'],
    'Sembra mai messa.', 'Giacca leggera con bottoni a pressione, tasche con zip e fodera verde oliva.',
    { nuovo: true, foto: [1, 2, 3, 4].map(n => `img/giacca-${n}.jpg`) }),
  capo('abito-quadri', 'Abito a quadri', 'Abiti', 18, 'Vintage', TAGLIE, ['Ruggine'],
    'Sta bene anche sopra una maglietta.', 'Abito corto con spalline sottili.'),
  capo('jeans', 'Jeans chiari vita alta', 'Pantaloni', 20, 'Denim Lab', ['42'], ['Denim chiaro'],
    'Vestono stretti in vita.', 'Jeans a gamba dritta, lavaggio chiaro.'),
  capo('maglione-montagne', 'Maglione con le montagne', 'Maglieria', 28, 'Fatto a mano', ['L'], ['Panna'],
    'Caldissimo, per la settimana bianca.', 'Maglione morbido con baita e montagne ricamate.', { nuovo: true }),
  capo('cardigan-fantasia', 'Cardigan fantasia', 'Maglieria', 30, 'Vintage', ['M', 'L'], ['Nero e ruggine'],
    'Il pezzo che si nota.', 'Cardigan con bordi neri e bottoni bassi.'),
  capo('gilet-jacquard', 'Gilet jacquard', 'Maglieria', 16, 'Vintage', ['S', 'M'], ['Marrone'],
    'Perfetto con una camicia bianca.', 'Gilet senza maniche a righe lavorate.'),
  capo('maglione-rombi', 'Maglione a rombi', 'Maglieria', 24, 'Vintage', ['M'], ['Caramello'],
    'Pizzica un pochino.', 'Maglione girocollo con polsini a coste.'),
  capo('canotta', 'Canotta a coste', 'Magliette', 9, 'Zara', ['S', 'M'], ['Ecru'],
    'Ancora come nuova.', 'Canotta in maglia con scollo a V.'),
  capo('camicia', 'Camicia stampata', 'Camicie', 15, 'Vintage', ['L', 'XL'], ['Panna'],
    'Larga apposta.', 'Camicia a maniche corte con piccoli motivi ripetuti.'),
  capo('bomber-quadri', 'Bomber a quadretti', 'Giacche', 32, 'Massimo Dutti', ['S', 'M'], ['Grigio'],
    'Elegante senza sforzo.', 'Giacca corta con elastico in vita.'),
  capo('giubbino-velluto', 'Giubbino di velluto', 'Giacche', 34, 'Massimo Dutti', ['M'], ['Cammello'],
    'Il colpo di fortuna della domenica.', 'Velluto a coste con colletto e due tasche.'),
  capo('cappotto-montone', 'Cappotto effetto montone', 'Giacche', 55, 'Vintage', ['M', 'L'], ['Marrone'],
    'Pesa, ma scalda davvero.', 'Doppiopetto con interno e collo in pelliccia sintetica.'),
  capo('blazer-righe', 'Blazer rigato', 'Giacche', 26, 'Vintage', ['M', 'L'], ['Beige e bianco'],
    'Da portare con le maniche arrotolate.', 'Blazer lungo e morbido.'),
  capo('pantaloni-panna', 'Pantaloni larghi panna', 'Pantaloni', 22, 'Mango', ['40', '42'], ['Panna'],
    'Belli lunghi, occhio all’orlo.', 'Vita alta e gamba dritta.'),
  capo('gonna-pois', 'Gonna a pois', 'Gonne', 12, 'Vintage', ['S'], ['Senape'],
    'Gira benissimo.', 'Gonna a pieghe con grandi pois marroni.'),
  capo('scarponcini', 'Scarponcini scamosciati', 'Scarpe', 30, 'Vintage', ['39'], ['Sabbia'],
    'Qualche segno sulla punta.', 'Lacci neri e suola a carrarmato.'),
  capo('stivaletti', 'Stivaletti con fibbie', 'Scarpe', 28, 'Bershka', ['38'], ['Nero'],
    'Suola quasi nuova.', 'Pelle nera, due fibbie e suola alta.'),
  capo('borsa-nera', 'Borsa a bauletto', 'Accessori', 18, 'Vintage', ['Unica'], ['Nero'],
    'Ci sta dentro tutto.', 'Borsa con cinturini e occhielli in metallo.'),
  capo('cintura', 'Cintura di cuoio', 'Accessori', 8, 'Vintage', ['Unica'], ['Nero'],
    'Vero cuoio, fibbia vissuta.', 'Cintura con cuciture chiare.')
];
