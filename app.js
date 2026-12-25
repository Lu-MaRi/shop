(function () {
  'use strict';

  const $ = (sel, radice = document) => radice.querySelector(sel);
  const $$ = sel => document.querySelectorAll(sel);
  const PREF = {
    mi_piace: { nome: 'Mi piace', icona: 'cuore' },
    amo: { nome: 'Lo amo', icona: 'fiamma' },
    no: { nome: 'Non per me', icona: 'no' }
  };

  const leggi = (chiave, altrimenti) => {
    try { return JSON.parse(localStorage.getItem(chiave)) ?? altrimenti; } catch { return altrimenti; }
  };

  const state = {
    utente: localStorage.getItem('luli-utente') || '',
    categoria: 'Tutti',
    taglia: '',
    cerca: '',
    ordina: 'novita',
    soloGusti: false,
    preferenze: {},
    carrello: Store.remoto ? [] : leggi('luli-carrello', []),
    email: '',
    prodotti: [],
    caricato: false,
    messaggi: [],
    richieste: [],
    offerte: []
  };
  let dopoIlNome = null;
  let ascolti = [];

  const visibili = () => state.prodotti;
  const prodotto = id => state.prodotti.find(p => p.id === id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const euro = n => `${Number(n) || 0} €`;
  const dataOra = ts => new Date(ts || Date.now()).toLocaleString('it-IT', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  });
  const perData = (a, b) => (b.creatoIl || 0) - (a.creatoIl || 0);
  const toast = Catalogo.toast;

  /* ---------- Stanga e catalogo ---------- */
  // Scarpe e accessori non si appendono: stanno nel catalogo e in "Sfoglia per tipo".
  const NON_APPESI = /scarp|stival|sneaker|sandal|anfib|accessor|bors|zain|cintur|cappell|sciarp|gioiell|occhial/i;
  // Gonne e pantaloni si appendono con le mollette, tutto il resto con la gruccia.
  const CON_PINZE = /pantalon|gonn|jeans|short|bermuda|legging/i;
  const scontornata = src => /^data:image\/(webp|png)/.test(src);

  function renderStanga() {
    const lista = visibili().filter(p => !NON_APPESI.test(p.categoria)).slice(0, 9);
    $('.stanga').hidden = state.caricato && !lista.length;
    const chiave = lista.map(p => p.id + p.img + p.prezzo + p.categoria).join();
    if ($('#stanga').dataset.chiave === chiave) return;
    $('#stanga').dataset.chiave = chiave;
    $('#stanga').innerHTML = lista.map(p => {
      const pinze = CON_PINZE.test(p.categoria);
      return `
      <button class="appeso ${pinze ? 'con-pinze' : 'con-gruccia'}${scontornata(p.img) ? '' : ' con-sfondo'}" data-apri="${esc(p.id)}" aria-label="${esc(p.nome)}, ${euro(p.prezzo)}">
        ${pinze ? '<span class="pinza"></span><span class="pinza"></span>' : '<svg class="gruccia" aria-hidden="true"><path/></svg>'}
        <span class="foto">
          <img src="${esc(p.img)}" alt="" draggable="false">
          <span class="cartellino">${euro(p.prezzo)}</span>
        </span>
      </button>`;
    }).join('');
    $$('#stanga img').forEach(img => img.addEventListener('load', () => appendi(img.closest('.appeso'))));
    $$('#stanga .appeso').forEach(appendi);
    Moto.stanga();
  }

  // La sagoma di un capo scontornato, misurata su una copia larga 100 punti.
  // 'inizio' è dove comincia il capo vero: il gancetto sottile rimasto nella foto non conta.
  function sagoma(img) {
    const c = document.createElement('canvas');
    c.width = 100;
    c.height = Math.max(1, Math.round(100 * img.naturalHeight / img.naturalWidth));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const punti = ctx.getImageData(0, 0, c.width, c.height).data;
    const pieno = (x, y) => punti[(y * c.width + x) * 4 + 3] > 40;
    const colonne = [...Array(100).keys()];
    let inizio = 0;
    while (inizio < c.height && colonne.filter(x => pieno(x, inizio)).length < 15) inizio++;
    if (inizio === c.height) return null;
    // per ogni colonna, il primo punto pieno da 'inizio' in giù
    const alto = colonne.map(x => {
      let y = inizio;
      while (y < c.height && !pieno(x, y)) y++;
      return y < c.height ? y : Infinity;
    });
    const primi = colonne.filter(x => alto[x] < inizio + c.height * 0.08);
    const sx = primi[0], dx = primi[primi.length - 1];
    const x = Math.round((sx + dx) / 2);
    return { x, inizio, alto, colletto: Number.isFinite(alto[x]) ? alto[x] : inizio,
      vita: [sx + (dx - sx) * 0.12, dx - (dx - sx) * 0.12] };
  }

  // Appende il capo: misura gancio e mollette sulla larghezza della scheda.
  function appendi(el) {
    const img = el.querySelector('img');
    const foto = el.querySelector('.foto');
    const w = el.clientWidth;
    if (!w) return;
    const conSfondo = el.classList.contains('con-sfondo');
    const s = !conSfondo && img.complete && img.naturalWidth ? sagoma(img) : null;
    const punto = w / 100;
    const pinze = el.querySelectorAll('.pinza');
    // Il capo scontornato sale finché il colletto copre la cima della gruccia
    // (o la vita arriva sotto le mollette); quello che sta sopra viene tagliato.
    if (s) {
      foto.style.marginTop = (pinze.length ? 36 - s.inizio * punto : 28 - s.colletto * punto) + 'px';
      img.style.clipPath = `inset(${s.inizio * punto}px -40px -40px -40px)`;
    }
    pinze.forEach((p, i) => {
      p.style.left = (s ? s.vita[i] * punto : [0.3, 0.7][i] * w) + 'px';
      p.style.height = '40px';
    });
    const gruccia = el.querySelector('.gruccia path');
    if (!gruccia) return;
    const x = s ? s.x * punto : w / 2;
    let spalle = w * (conSfondo ? 0.36 : 0.3);
    // dietro il capo: le spalle si stringono finché restano tutte coperte
    const coperte = () => [-1, 1].every(verso => [0.25, 0.5, 0.75, 1].every(t => {
      const col = Math.round((x + verso * spalle * t) / punto);
      return (s.alto[col] - s.colletto) * punto <= 28 * t - 5;
    }));
    if (s) while (spalle > w * 0.08 && !coperte()) spalle -= w * 0.02;
    gruccia.setAttribute('d',
      `M${x - 7} 12C${x - 9} -1 ${x + 9} -1 ${x + 7} 11C${x + 6} 18 ${x} 17 ${x} 26V30M${x - spalle} 58L${x} 30L${x + spalle} 58`);
  }
  addEventListener('resize', () => $$('#stanga .appeso').forEach(appendi));

  function renderFiltri() {
    const categorie = ['Tutti', ...new Set(visibili().map(p => p.categoria))];
    $('#chips').innerHTML = categorie.map(c =>
      `<button class="chip" data-cat="${esc(c)}" aria-pressed="${state.categoria === c}">${esc(c)}</button>`
    ).join('') + `<button class="chip" data-gusti aria-pressed="${state.soloGusti}">${ico('cuore')} Solo i miei gusti</button>`;

    const taglie = [...new Set(visibili().flatMap(p => p.taglie || []))]
      .sort((a, b) => a.localeCompare(b, 'it', { numeric: true }));
    if (!taglie.includes(state.taglia)) state.taglia = '';
    $('#filtroTaglia').innerHTML = '<option value="">Tutte le taglie</option>' +
      taglie.map(t => `<option value="${esc(t)}" ${t === state.taglia ? 'selected' : ''}>Taglia ${esc(t)}</option>`).join('');
  }

  // Si cerca in nome, marca, tipo, colori, taglie e descrizione (senza maiuscole e accenti).
  const normalizza = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const testoRicerca = p => normalizza([p.nome, p.marca, p.categoria, ...(p.colori || []), ...(p.taglie || []), p.descrizione].join(' '));

  function filtra() {
    const parole = normalizza(state.cerca).split(/\s+/).filter(Boolean);
    const lista = visibili().filter(p =>
      (state.categoria === 'Tutti' || p.categoria === state.categoria) &&
      (!state.taglia || (p.taglie || []).includes(state.taglia)) &&
      parole.every(w => testoRicerca(p).includes(w)) &&
      (!state.soloGusti || ['mi_piace', 'amo'].includes(state.preferenze[p.id]))
    );
    if (state.ordina === 'prezzo-asc') lista.sort((a, b) => a.prezzo - b.prezzo);
    if (state.ordina === 'prezzo-desc') lista.sort((a, b) => b.prezzo - a.prezzo);
    if (state.ordina === 'nome') lista.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
    return lista;
  }

  const bottoniPref = (id, conTesto) => Object.entries(PREF).map(([tipo, t]) => `
    <button class="pref" data-pref="${tipo}" data-id="${esc(id)}" aria-pressed="${state.preferenze[id] === tipo}"
      ${conTesto ? '' : `aria-label="${t.nome}" title="${t.nome}"`}>${ico(t.icona)}${conTesto ? t.nome : ''}</button>`).join('');

  function renderGriglia() {
    const lista = filtra();
    $('#quanti').textContent = state.caricato ? `${lista.length} ${lista.length === 1 ? 'capo' : 'capi'}` : 'Caricamento…';
    $('#vuoto').hidden = !state.caricato || lista.length > 0;
    $('#vuoto p').textContent = visibili().length
      ? 'Nessun capo con questi filtri.'
      : 'Luli sta ancora appendendo i capi. Torna tra poco.';
    $('#azzera').hidden = !visibili().length;
    $('#griglia').innerHTML = lista.map(p => `
      <article class="capo">
        <button class="capo-foto" data-apri="${esc(p.id)}" aria-label="Apri ${esc(p.nome)}">
          <img src="${esc(p.img)}" alt="${esc(p.nome)}" loading="lazy">
          ${p.nuovo ? '<span class="nuovo">Nuovo</span>' : ''}
        </button>
        <div class="capo-riga">
          <h3>${esc(p.nome)}</h3>
          <span class="cartellino">${euro(p.prezzo)}</span>
        </div>
        <p class="muted">${esc(p.marca || p.categoria)}, ${(p.taglie || []).map(esc).join(' ')}</p>
        <div class="pref-riga">${bottoniPref(p.id)}</div>
      </article>`).join('');
  }

  function renderTipi() {
    const gruppi = {};
    visibili().forEach(p => (gruppi[p.categoria] ||= []).push(p));
    const categorie = Object.keys(gruppi);
    $('#tipi').hidden = categorie.length === 0;
    // Scarpe e accessori non stanno sulla stanga: qui partono per primi e tornano più spesso.
    categorie.sort((a, b) => NON_APPESI.test(b) - NON_APPESI.test(a));
    Giostra.mostra(categorie.map((c, i) => ({ categoria: c, n: gruppi[c].length, img: gruppi[c][0].img, tono: i % 4, spesso: NON_APPESI.test(c) })));
  }

  function renderGusti() {
    const ids = Object.keys(state.preferenze).filter(id => prodotto(id));
    $('#riepilogoGusti').innerHTML = ids.length
      ? ids.map(id => {
          const p = prodotto(id);
          const t = PREF[state.preferenze[id]];
          return `<button class="gusto" data-apri="${esc(id)}"><img src="${esc(p.img)}" alt="">
            <span><strong>${esc(p.nome)}</strong><span class="muted">${ico(t.icona)} ${t.nome}</span></span></button>`;
        }).join('')
      : Store.remoto && !state.utente
        ? '<p class="muted">Accedi con la tua email per salvare i tuoi gusti e ritrovarli ovunque. <button class="btn piccolo" data-accedi>Accedi</button></p>'
        : '<p class="muted">Ancora niente. Tocca il cuore o la fiamma sotto un capo e lo ritrovi qui.</p>';
  }

  /* ---------- Offerte ---------- */
  const offertaPer = id => state.offerte.find(o => o.prodottoId === id);
  // Prezzo per chi sta guardando: quello concordato con Luli, se c'è.
  const prezzoPer = p => {
    const o = offertaPer(p.id);
    return o?.stato === 'accettata' ? Math.min(p.prezzo, o.controfferta || o.importo) : p.prezzo;
  };
  const chiaveOfferta = (o, stato = o.stato) => `${o.id}:${stato}:${o.importo}:${o.controfferta}`;

  const bottoniControfferta = o => `
    <div class="offerta-azioni">
      <button class="btn pieno piccolo" data-risposta="accettata" data-offerta="${esc(o.id)}">Accetto ${Number(o.controfferta)} €</button>
      <button class="btn piccolo" data-risposta="rifiutata" data-offerta="${esc(o.id)}">No, grazie</button>
    </div>`;

  function testoOfferta(o) {
    if (o.stato === 'accettata') return `Affare fatto a ${Number(o.controfferta || o.importo)} €`;
    if (o.stato === 'rifiutata') return `Niente da fare per ${Number(o.controfferta || o.importo)} €`;
    if (o.stato === 'controproposta') return `Hai offerto ${Number(o.importo)} €, Luli propone ${Number(o.controfferta)} €`;
    return `Hai offerto ${Number(o.importo)} €, in attesa di Luli`;
  }

  // Riquadro nella scheda del capo: si ridisegna quando cambia l'offerta.
  function renderBoxOfferta() {
    const box = $('#scheda [data-box-offerta]');
    const p = box && prodotto(box.dataset.boxOfferta);
    if (!p) return;
    const o = offertaPer(p.id);
    const puoOffrire = o?.stato !== 'accettata' && p.prezzo > 1;
    const sconti = [...new Set([10, 20].map(s => Math.round(p.prezzo * (100 - s) / 100)))].filter(n => n > 0 && n < p.prezzo);
    box.innerHTML = `
      ${o ? `<p class="esito">${testoOfferta(o)}</p>` : ''}
      ${o?.stato === 'controproposta' ? bottoniControfferta(o) : ''}
      ${puoOffrire ? `
        <details>
          <summary class="btn largo">${o ? 'Fai un\'altra offerta' : 'Fai un\'offerta'}</summary>
          <form data-form-offerta>
            <div class="offerta-azioni">${sconti.map(n => `<button type="button" class="chip" data-sconto="${n}">${n} €</button>`).join('')}</div>
            <div class="offerta-azioni">
              <input type="number" name="importo" min="1" max="${p.prezzo - 1}" step="1" required placeholder="Il tuo prezzo in €" aria-label="La tua offerta in euro">
              <button class="btn pieno" type="submit">Invia offerta</button>
            </div>
            <p class="muted piccolo-testo">La vede solo Luli, che può accettare, rifiutare o proporti un altro prezzo.</p>
          </form>
        </details>` : ''}`;
  }

  function inviaOfferta(id, importo) {
    conNome(async () => {
      const p = prodotto(id);
      if (!p || !(importo > 0 && importo < p.prezzo)) return;
      try {
        await Store.set('offerte', `${encodeURIComponent(Store.uid())}__${id}`, {
          uid: Store.uid(), email: Store.email(), utente: state.utente, prodottoId: id, nome: p.nome, listino: p.prezzo,
          importo, controfferta: 0, stato: 'attesa', creatoIl: Date.now()
        });
        await Store.add('notifiche', {
          utente: state.utente, tipo: 'offerta', letta: false,
          testo: `${state.utente} offre ${importo} € per ${p.nome} (in vetrina a ${p.prezzo} €)`.slice(0, 500)
        });
      } catch (err) {
        console.error(err);
        toast('Offerta non inviata. Controlla la connessione e riprova.');
        return;
      }
      toast('Offerta inviata a Luli');
      mostraWhatsappDopo(`Ciao Luli, sono ${state.utente}. Ti ho fatto un'offerta di ${importo} € per ${p.nome}`);
    });
  }

  async function rispondiControfferta(id, stato) {
    const o = state.offerte.find(x => x.id === id);
    if (!o) return;
    // la risposta è la mia: non va segnata come novità
    localStorage.setItem('luli-lette', JSON.stringify([...risposteLette(), chiaveOfferta(o, stato)]));
    try {
      await Store.set('offerte', id, { stato });
      await Store.add('notifiche', {
        utente: state.utente, tipo: 'offerta', letta: false,
        testo: `${state.utente} ${stato === 'accettata' ? 'accetta' : 'non accetta'} ${o.controfferta} € per ${o.nome}`.slice(0, 500)
      });
    } catch (err) {
      console.error(err);
      toast('Risposta non inviata. Riprova.');
    }
  }

  function renderOfferte() {
    const lista = [...state.offerte].sort(perData);
    $('#listaOfferte').innerHTML = lista.length ? lista.map(o => {
      const p = prodotto(o.prodottoId);
      const disponibile = !!p;
      return `
      <li class="scheda-msg">
        ${disponibile ? `<button class="link-btn" data-apri="${esc(p.id)}">${esc(o.nome)}</button>` : `<strong>${esc(o.nome)}</strong>`}
        <p>${testoOfferta(o)}</p>
        ${!disponibile ? '<small class="muted">Il capo non è più in vetrina.</small>'
          : o.stato === 'controproposta' ? bottoniControfferta(o) : ''}
      </li>`;
    }).join('') : '<li class="muted">Nessuna offerta. Apri un capo per proporre il tuo prezzo.</li>';
    segnaRisposte();
  }

  /* ---------- Carrello ---------- */
  function renderCarrello() {
    $$('.conta').forEach(el => { el.textContent = state.carrello.reduce((s, i) => s + i.qty, 0); });
    $('#carrelloVuoto').hidden = state.carrello.length > 0;
    $('#chiusura').hidden = state.carrello.length === 0;
    $('#totale').textContent = euro(state.carrello.reduce((s, i) => s + (prodotto(i.id) ? prezzoPer(prodotto(i.id)) : 0) * i.qty, 0));
    $('#listaCarrello').innerHTML = state.carrello.map((it, idx) => {
      const p = prodotto(it.id);
      if (!p) return '';
      return `
        <li class="riga">
          <img src="${esc(p.img)}" alt="">
          <div>
            <strong>${esc(p.nome)}</strong>
            <span class="muted">Taglia ${esc(it.taglia)}, ${esc(it.colore)}</span>
            <span>${prezzoPer(p) < p.prezzo ? `<s class="muted">${euro(p.prezzo)}</s> ` : ''}${euro(prezzoPer(p))}</span>
          </div>
          <button class="tondo" data-rimuovi="${idx}" aria-label="Togli ${esc(p.nome)}">${ico('cestino')}</button>
        </li>`;
    }).join('');
  }

  function salvaCarrello() {
    if (!Store.remoto) localStorage.setItem('luli-carrello', JSON.stringify(state.carrello));
    else if (state.utente) {
      Store.set('carrelli', Store.uid(),
        { uid: Store.uid(), email: Store.email(), utente: state.utente, voci: state.carrello })
        .catch(err => {
          console.error(err);
          toast('Carrello non salvato. Controlla la connessione.');
        });
    }
    renderCarrello();
  }

  const soloDisponibili = voci => !state.caricato ? voci
    : voci.filter(i => prodotto(i.id));

  // Ogni capo è un pezzo unico: nel carrello entra una volta sola.
  function aggiungi(id, taglia, colore) {
    conNome(() => {
      const p = prodotto(id);
      if (!p) return;
      const voce = { id, taglia, colore, qty: 1 };
      const i = state.carrello.findIndex(x => x.id === id);
      if (i >= 0) state.carrello[i] = voce;
      else state.carrello.push(voce);
      salvaCarrello();
      toast(i >= 0 ? `${p.nome}: scelta aggiornata` : `${p.nome} è nel carrello`);
      Moto.salta();
    });
  }

  /* ---------- Messaggi e richieste ---------- */
  const risposteLette = () => leggi('luli-lette', []);

  function renderMessaggi() {
    const messaggi = [...state.messaggi].sort(perData);
    const richieste = [...state.richieste].sort(perData);

    $('#listaMessaggi').innerHTML = messaggi.length ? messaggi.map(m => `
      <li class="scheda-msg">
        <p>${esc(m.testo)}</p>
        <small class="muted">${dataOra(m.creatoIl)}</small>
        ${m.risposta
          ? `<div class="risposta"><strong>Luli</strong><p>${esc(m.risposta)}</p></div>`
          : '<small class="muted">, in attesa di risposta</small>'}
      </li>`).join('') : '<li class="muted">Nessun messaggio.</li>';

    $('#listaRichieste').innerHTML = richieste.length ? richieste.map(r => `
      <li class="scheda-msg">
        <div class="tra">
          <strong>${(r.articoli || []).map(a => esc(a.nome)).join(', ')}</strong>
          <span class="stato ${esc(r.stato)}">${esc(STATI_RICHIESTA[r.stato] || r.stato)}</span>
        </div>
        <small class="muted">${dataOra(r.creatoIl)}</small>
        ${r.nota ? `<p class="muted">La tua nota: ${esc(r.nota)}</p>` : ''}
      </li>`).join('') : '<li class="muted">Nessuna richiesta inviata.</li>';

    segnaRisposte();
  }

  // Pallino sulla voce "Messaggi" finché ci sono risposte non ancora viste.
  function segnaRisposte() {
    const lette = risposteLette();
    const nuove = state.messaggi.filter(m => m.risposta && !lette.includes(m.id)).length
      + state.offerte.filter(o => o.stato !== 'attesa' && !lette.includes(chiaveOfferta(o))).length;
    $$('[data-risposte]').forEach(el => { el.hidden = !nuove; el.textContent = nuove; });
  }

  /* ---------- Faccia del profilo ---------- */
  const facciaACaso = 1 + Math.floor(Math.random() * 9);
  // Quella scelta; finché non si sceglie, una fissa per ogni persona.
  const facciaMia = () => state.faccia ||
    (!Store.remoto && Number(localStorage.getItem('luli-faccia'))) ||
    1 + [...Store.uid()].reduce((s, c) => s + c.charCodeAt(0), 0) % 9;

  const segnaFaccia = () => $$('[data-faccia]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.faccia) === facciaMia()));

  function scegliFaccia() {
    let dlg = $('#facce');
    if (!dlg) {
      document.body.insertAdjacentHTML('beforeend', `
        <dialog class="foglio stretto" id="facce" aria-labelledby="titoloFacce">
          <div class="modulo">
            <h2 id="titoloFacce">Scegli la tua faccia</h2>
            <div class="facce">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n =>
              `<button type="button" data-faccia="${n}" aria-label="Faccia ${n}"><img src="img/faccia-${n}-bianca.png" alt=""></button>`).join('')}</div>
            <button class="btn pieno largo" type="button" data-fatto>Fatto</button>
            <button class="link-btn" type="button" data-esci>Esci dal profilo</button>
          </div>
        </dialog>`);
      dlg = $('#facce');
      dlg.addEventListener('click', e => {
        if (e.target.closest('[data-fatto]')) return dlg.close();
        if (e.target.closest('[data-esci]')) return $('#accesso').click();
        const b = e.target.closest('[data-faccia]');
        if (!b) return;
        // Prima di aver letto il carrello salvato non si scrive, per non svuotarlo.
        if (Store.remoto && !state.carrelloLetto) return toast('Un attimo, sto ancora caricando il profilo.');
        state.faccia = Number(b.dataset.faccia);
        if (Store.remoto) {
          Store.set('carrelli', Store.uid(),
            { uid: Store.uid(), email: Store.email(), utente: state.utente, voci: state.carrello, faccia: state.faccia })
            .catch(err => {
              console.error(err);
              toast('Faccia non salvata. Controlla la connessione.');
            });
        } else localStorage.setItem('luli-faccia', state.faccia);
        segnaFaccia();
        renderTutto();
      });
    }
    segnaFaccia();
    dlg.showModal();
  }

  function renderTutto() {
    renderStanga();
    renderTipi();
    renderFiltri();
    renderGriglia();
    renderGusti();
    renderCarrello();
    renderMessaggi();
    renderOfferte();
    renderBoxOfferta();
    $('#accesso').textContent = !state.utente ? 'Accedi'
      : Store.remoto ? `Esci (${state.email})` : `Non sei ${state.utente}? Cambia nome.`;
    $('#accesso').hidden = !Store.remoto && !state.utente;
    // Tasto tondo: da fuori una faccia a caso su azzurro; dentro la propria, bianca su blu.
    const tondo = $('#accessoTestata');
    tondo.innerHTML = `<img src="img/faccia-${state.utente ? facciaMia() + '-bianca' : facciaACaso}.png" alt="">`;
    tondo.title = state.utente ? `${state.utente}: scegli la tua faccia o esci` : 'Accedi';
    tondo.setAttribute('aria-label', tondo.title);
    tondo.classList.toggle('dentro', !!state.utente);
    $('#accessoTestata').hidden = $('#accesso').hidden;
  }

  /* ---------- Accesso: chiesto solo quando serve, poi l'azione continua ---------- */
  function conNome(azione) {
    if (state.utente) return azione();
    dopoIlNome = azione;
    if (Store.remoto) return Accesso.apri();
    $('#nomeUtente').value = '';
    $('#benvenuto').showModal();
  }

  /* ---------- Preferenze ---------- */
  // Al cuore la mascotte fa il cuore con le mani; alla fiamma un saltello.
  const DURATA_CUORE = 4400;
  let cuoreBlob = null;
  let fineCuore = 0;
  // Con un indirizzo nuovo ogni volta l'animazione riparte dall'inizio (da file:// il fetch non va).
  fetch('img/cuore.webp').then(r => r.blob()).then(b => { cuoreBlob = b; }).catch(() => {});

  function esultaMascotte(tipo) {
    const m = $('.mascotte');
    if (tipo !== 'mi_piace') {
      m.classList.remove('contenta');
      void m.offsetWidth; // fa ripartire l'animazione
      m.classList.add('contenta');
      return;
    }
    const img = m.querySelector('img');
    const ferma = m.querySelector('source');
    clearTimeout(fineCuore);
    if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
    ferma.srcset = 'img/cuore-ferma.png'; // per chi ha le animazioni ridotte
    img.src = cuoreBlob ? URL.createObjectURL(cuoreBlob) : 'img/cuore.webp?' + Date.now();
    fineCuore = setTimeout(() => {
      ferma.srcset = 'img/seduta-ferma.png';
      img.src = 'img/seduta.webp';
    }, DURATA_CUORE);
  }

  function togglePreferenza(id, tipo) {
    conNome(async () => {
      const nuovo = state.preferenze[id] === tipo ? null : tipo;
      if (nuovo) state.preferenze[id] = nuovo;
      else delete state.preferenze[id];
      aggiornaBottoni(id);
      if (nuovo === 'mi_piace' || nuovo === 'amo') esultaMascotte(nuovo);
      if (state.soloGusti) renderGriglia();
      renderGusti();

      try {
        await Store.set('preferenze', `${encodeURIComponent(Store.uid())}__${id}`,
          { uid: Store.uid(), email: Store.email(), utente: state.utente, prodottoId: id, tipo: nuovo });
        if (nuovo) {
          await Store.add('notifiche', {
            utente: state.utente, tipo: 'preferenza', letta: false,
            testo: `${state.utente}: "${PREF[nuovo].nome}" su ${prodotto(id).nome}`
          });
        }
        toast(nuovo ? `Segnato: ${PREF[nuovo].nome}` : 'Preferenza tolta');
      } catch (err) {
        console.error(err);
        toast('Preferenza non salvata. Controlla la connessione e riprova.');
      }
    });
  }

  // Aggiorna solo lo stato dei bottoni, senza ridisegnare (il focus resta dov'è).
  function aggiornaBottoni(id) {
    $$('[data-pref]').forEach(b => {
      if (b.dataset.id === id) b.setAttribute('aria-pressed', state.preferenze[id] === b.dataset.pref);
    });
  }

  /* ---------- Scheda del capo ---------- */
  function apriScheda(id) {
    const p = prodotto(id);
    if (!p) return;
    const dlg = $('#scheda');
    const foto = p.foto?.length ? p.foto : [p.img];
    let taglia = p.taglie[0];
    let colore = p.colori[0];

    const scelte = (etichetta, nome, valori, scelto) => `
      <fieldset class="scelte"><legend>${etichetta}</legend>
        ${valori.map(v => `<label><input type="radio" name="${nome}" value="${esc(v)}" ${v === scelto ? 'checked' : ''}><span>${esc(v)}</span></label>`).join('')}
      </fieldset>`;

    dlg.innerHTML = `
      <button class="tondo chiusura" data-chiudi aria-label="Chiudi">${ico('chiudi')}</button>
      <div class="scheda-griglia">
        <div>
          <img class="scheda-foto" src="${esc(foto[0])}" alt="${esc(p.nome)}">
          ${foto.length > 1 ? `<div class="miniature">${foto.map((src, i) =>
            `<button data-foto="${i}" aria-pressed="${i === 0}" aria-label="Foto ${i + 1}"><img src="${esc(src)}" alt=""></button>`).join('')}</div>` : ''}
        </div>
        <div>
          <h2>${esc(p.nome)}</h2>
          <p class="muted">${esc(p.marca ? `${p.marca}, ${p.categoria}` : p.categoria)}</p>
          <p><span class="cartellino grande">${euro(p.prezzo)}</span></p>
          <p>${esc(p.descrizione)}</p>
          ${Catalogo.descrizioneMarca(p.marca) ? `<p class="marca-info"><strong>${esc(p.marca)}</strong> ${esc(Catalogo.descrizioneMarca(p.marca))}</p>` : ''}
          <div class="offerta" data-box-offerta="${esc(id)}"></div>
          ${scelte('Taglia', 'taglia', p.taglie, taglia)}
          ${scelte('Colore', 'colore', p.colori, colore)}
          <button class="btn pieno largo" data-aggiungi>Aggiungi al carrello</button>
          <div class="pref-riga con-testo">${bottoniPref(id, true)}</div>
        </div>
      </div>`;

    dlg.onchange = e => {
      if (e.target.name === 'taglia') taglia = e.target.value;
      if (e.target.name === 'colore') colore = e.target.value;
    };
    dlg.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.sconto) {
        $('[name="importo"]', dlg).value = b.dataset.sconto;
      } else if (b.hasAttribute('data-aggiungi')) {
        dlg.close();
        aggiungi(id, taglia, colore);
      } else if (b.dataset.pref) {
        togglePreferenza(id, b.dataset.pref);
      } else if (b.dataset.foto !== undefined) {
        $('.scheda-foto', dlg).src = foto[Number(b.dataset.foto)];
        dlg.querySelectorAll('[data-foto]').forEach(x => x.setAttribute('aria-pressed', x === b));
      }
    };
    dlg.onsubmit = e => {
      if (!e.target.matches('[data-form-offerta]')) return;
      e.preventDefault();
      inviaOfferta(id, Math.round(Number(e.target.importo.value)));
    };
    renderBoxOfferta();
    dlg.showModal();
  }

  /* ---------- Invio ---------- */
  function mostraWhatsapp(testo) {
    const numero = String(window.LULI_WHATSAPP || '').replace(/\D/g, '');
    if (!numero) return;
    const link = $('.whatsapp');
    link.href = `https://wa.me/${numero}?text=${encodeURIComponent(testo)}`;
    link.hidden = false;
    $('#messaggi').scrollIntoView();
  }

  // Per le offerte: il pulsante WhatsApp compare senza chiudere la scheda del capo.
  function mostraWhatsappDopo(testo) {
    const numero = String(window.LULI_WHATSAPP || '').replace(/\D/g, '');
    if (!numero) return;
    const link = $('.whatsapp');
    link.href = `https://wa.me/${numero}?text=${encodeURIComponent(testo)}`;
    link.hidden = false;
  }

  function inviaRichiesta() {
    if (!state.carrello.length) return;
    const nota = $('#notaRichiesta').value.trim();
    if (!state.utente) $('#carrello').close();
    conNome(async () => {
      const articoli = state.carrello.map(i => {
        const p = prodotto(i.id);
        return { prodottoId: i.id, nome: p.nome, prezzo: prezzoPer(p), taglia: i.taglia, colore: i.colore, qty: i.qty };
      });
      const elenco = articoli.map(a => `${a.nome} (taglia ${a.taglia})`).join(', ');
      const bottone = $('#inviaRichiesta');
      bottone.disabled = true;
      try {
        await Store.add('richieste', { utente: state.utente, articoli, nota, stato: 'nuova' });
        await Store.add('notifiche', {
          utente: state.utente, tipo: 'richiesta', letta: false,
          testo: `${state.utente} ha chiesto: ${elenco}`.slice(0, 500)
        });
      } catch (err) {
        console.error(err);
        toast('Richiesta non inviata. Il carrello è salvo: riprova.');
        return;
      } finally {
        bottone.disabled = false;
      }
      state.carrello = [];
      salvaCarrello();
      $('#notaRichiesta').value = '';
      $('#carrello').close();
      toast('Richiesta inviata a Luli');
      mostraWhatsapp(`Ciao Luli, sono ${state.utente}. Ti ho mandato una richiesta dal sito: ${elenco}`);
    });
  }

  function inviaMessaggio(e) {
    e.preventDefault();
    const campo = $('#testoMessaggio');
    const testo = campo.value.trim();
    if (!testo) return;
    conNome(async () => {
      try {
        await Store.add('messaggi', { utente: state.utente, testo, risposta: '' });
        await Store.add('notifiche', { utente: state.utente, tipo: 'messaggio', letta: false, testo: `Nuovo messaggio da ${state.utente}` });
      } catch (err) {
        console.error(err);
        toast('Messaggio non inviato. Controlla la connessione e riprova.');
        return;
      }
      campo.value = '';
      toast('Messaggio inviato a Luli');
      mostraWhatsapp(`Ciao Luli, sono ${state.utente}: ${testo}`);
    });
  }

  /* ---------- Eventi ---------- */
  function azzeraFiltri() {
    Object.assign(state, { categoria: 'Tutti', taglia: '', cerca: '', soloGusti: false });
    $('#cerca').value = '';
    renderFiltri();
    renderGriglia();
  }

  function collegaEventi() {
    document.addEventListener('click', e => {
      if (e.target.closest('[data-accedi]')) { dopoIlNome = null; return Accesso.apri(); }
      const apri = e.target.closest('[data-apri]');
      if (apri) return apriScheda(apri.dataset.apri);
      const risposta = e.target.closest('[data-risposta]');
      if (risposta) return rispondiControfferta(risposta.dataset.offerta, risposta.dataset.risposta);
      // chiusura delle finestre: bottone "chiudi" oppure tocco sullo sfondo
      const dlg = e.target.closest('dialog');
      if (dlg && (e.target === dlg || e.target.closest('[data-chiudi]'))) dlg.close();
    });

    $('#chips').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-gusti')) state.soloGusti = !state.soloGusti;
      else state.categoria = b.dataset.cat;
      renderFiltri();
      renderGriglia();
    });

    $('#tipiGriglia').addEventListener('click', e => {
      const b = e.target.closest('[data-tipo]');
      if (!b) return;
      azzeraFiltri();
      state.categoria = b.dataset.tipo;
      renderFiltri();
      renderGriglia();
      $('#catalogo').scrollIntoView();
    });

    $('#cerca').addEventListener('input', e => { state.cerca = e.target.value; renderGriglia(); });
    $('#filtroTaglia').addEventListener('change', e => { state.taglia = e.target.value; renderGriglia(); });
    $('#ordina').addEventListener('change', e => { state.ordina = e.target.value; renderGriglia(); });
    $('#azzera').addEventListener('click', azzeraFiltri);

    $('#griglia').addEventListener('click', e => {
      const b = e.target.closest('[data-pref]');
      if (b) togglePreferenza(b.dataset.id, b.dataset.pref);
    });

    $$('.apri-carrello').forEach(b => b.addEventListener('click', () => $('#carrello').showModal()));
    $('#listaCarrello').addEventListener('click', e => {
      const r = e.target.closest('[data-rimuovi]');
      if (!r) return;
      state.carrello.splice(Number(r.dataset.rimuovi), 1);
      salvaCarrello();
    });
    $('#inviaRichiesta').addEventListener('click', inviaRichiesta);
    $('#formMessaggio').addEventListener('submit', inviaMessaggio);

    $('#formNome').addEventListener('submit', e => {
      e.preventDefault();
      const nome = $('#nomeUtente').value.trim();
      if (!nome) return;
      state.utente = nome;
      localStorage.setItem('luli-utente', nome);
      $('#benvenuto').close();
      if (!Store.remoto) ascoltaMiei();
      renderTutto();
      const azione = dopoIlNome;
      dopoIlNome = null;
      azione?.();
    });

    $('#accessoTestata').addEventListener('click', () => {
      if (state.utente) return scegliFaccia();
      $('#accesso').click();
    });
    $('#accesso').addEventListener('click', async () => {
      if (Store.remoto && !state.utente) { dopoIlNome = null; return Accesso.apri(); }
      localStorage.removeItem('luli-utente');
      localStorage.removeItem('luli-carrello');
      if (Store.remoto) await Store.esci();
      location.reload();
    });

    // Le risposte contano come lette quando la sezione messaggi è sullo schermo.
    new IntersectionObserver(([voce]) => {
      if (!voce.isIntersecting) return;
      const ids = state.messaggi.filter(m => m.risposta).map(m => m.id);
      ids.push(...state.offerte.map(o => chiaveOfferta(o)));
      if (ids.length) localStorage.setItem('luli-lette', JSON.stringify(ids));
      segnaRisposte();
    }, { threshold: 0.3 }).observe($('#messaggi'));
  }

  // Preferenze, messaggi e richieste di chi sta usando il sito.
  function ascoltaMiei() {
    ascolti.forEach(stop => stop());
    ascolti = [];
    if (!Store.uid()) return;
    ascolti = [
      Store.subscribe('preferenze', docs => {
        state.preferenze = {};
        docs.forEach(d => { if (d.tipo) state.preferenze[d.prodottoId] = d.tipo; });
        $$('[data-pref]').forEach(b => b.setAttribute('aria-pressed', state.preferenze[b.dataset.id] === b.dataset.pref));
        if (state.soloGusti) renderGriglia();
        renderGusti();
      }, { mio: true }),
      Store.subscribe('messaggi', docs => { state.messaggi = docs; renderMessaggi(); }, { mio: true }),
      Store.subscribe('richieste', docs => { state.richieste = docs; renderMessaggi(); }, { mio: true }),
      Store.subscribe('offerte', docs => {
        state.offerte = docs;
        renderOfferte();
        renderBoxOfferta();
        renderCarrello();
      }, { mio: true }),
      ...(!Store.remoto ? [] : [Store.subscribe('carrelli', docs => {
        state.carrello = soloDisponibili(docs[0]?.voci || []);
        state.faccia = docs[0]?.faccia || 0;
        state.carrelloLetto = true;
        renderCarrello();
        renderTutto();
        // Con Firebase l'azione in sospeso parte solo ora, per non sovrascrivere il carrello salvato.
        if (Store.remoto && dopoIlNome) {
          const azione = dopoIlNome;
          dopoIlNome = null;
          azione();
        }
      }, { mio: true })])
    ];
  }

  // Il bottone del pannello compare solo quando entra Luli.
  function seguiAccesso() {
    Store.seUtente(u => {
      state.utente = u?.nome || '';
      state.email = u?.email || '';
      $('#areaLuli').hidden = $('#areaLuliTestata').hidden = !u?.luli;
      if (!u) {
        ascolti.forEach(stop => stop());
        ascolti = [];
        Object.assign(state, { faccia: 0, carrelloLetto: false, preferenze: {}, carrello: [], messaggi: [], richieste: [], offerte: [] });
      }
      renderTutto();
      if (u) ascoltaMiei();
    });
  }

  function avvia() {
    $('#modo').textContent = Store.mode;
    collegaEventi();
    renderTutto();

    Catalogo.ascolta(docs => {
      state.prodotti = docs;
      state.caricato = true;
      const prima = state.carrello.length;
      state.carrello = state.carrello.filter(i => prodotto(i.id));
      if (state.carrello.length !== prima) {
        salvaCarrello();
        toast('Ho tolto dal carrello i capi non più disponibili');
      }
      renderTutto();
    });

    if (Store.remoto) seguiAccesso();
    else ascoltaMiei();
  }

  avvia();
})();
