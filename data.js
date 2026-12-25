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
