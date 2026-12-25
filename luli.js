(function () {
  'use strict';

  const $ = (sel, radice = document) => radice.querySelector(sel);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const dataOra = ts => new Date(ts || Date.now()).toLocaleString('it-IT', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  });
  const perData = (a, b) => (b.creatoIl || 0) - (a.creatoIl || 0);

  const dati = { notifiche: [], richieste: [], messaggi: [], preferenze: [], prodotti: [], offerte: [], carrelli: [] };

  function renderStatistiche() {
    $('#statNotifiche').textContent = dati.notifiche.filter(n => !n.letta).length;
    $('#statOfferte').textContent = dati.offerte.filter(daValutare).length;
    $('#statRichieste').textContent = dati.richieste.filter(r => r.stato === 'nuova').length;
    $('#statMessaggi').textContent = dati.messaggi.filter(m => !m.risposta).length;
    $('#statArchivio').textContent = dati.prodotti.filter(p => p.venduto).length;
  }

  function renderCapi() {
    const attivi = dati.prodotti.filter(p => !p.venduto);
    $('#caricaEsempi').hidden = dati.prodotti.length > 0;
    $('#listaCapi').innerHTML = attivi.length ? attivi.map(p => `
      <li>
        <div class="item-row">
          <div class="cap-info">
            <img src="${esc(p.img)}" alt="" class="thumb">
            <div><strong>${esc(p.nome)}</strong>
              <small class="muted">${esc(p.marca || 'Senza marca')} · ${esc(p.categoria)} · ${Number(p.prezzo) || 0} €</small></div>
          </div>
          <div class="cap-actions">
            <button class="btn piccolo" data-modifica="${esc(p.id)}">Modifica</button>
            <button class="btn pieno piccolo" data-venduto="${esc(p.id)}">Venduto</button>
            <button class="btn piccolo pericolo" data-elimina="${esc(p.id)}">Elimina</button>
          </div>
        </div>
      </li>`).join('') : '<li class="muted">Nessun capo in vetrina.</li>';
    renderStatistiche();
  }

  const capoDi = id => dati.prodotti.find(p => p.id === id);
  const daValutare = o => o.stato === 'attesa' && capoDi(o.prodottoId) && !capoDi(o.prodottoId).venduto;

  function renderOfferte() {
    const lista = [...dati.offerte].sort((a, b) => daValutare(b) - daValutare(a) || perData(a, b));
    $('#listaOfferte').innerHTML = lista.length ? lista.map(o => {
      const p = capoDi(o.prodottoId);
      const stato = !p || p.venduto ? 'Capo non più in vetrina' : {
        accettata: `Accettata a ${Number(o.controfferta || o.importo)} €`,
        rifiutata: 'Rifiutata',
        controproposta: `Hai proposto ${Number(o.controfferta)} €, in attesa di risposta`
      }[o.stato];
      return `
      <li class="${daValutare(o) ? 'unread' : 'done'}">
        <strong>${esc(o.utente)}</strong> offre <strong>${Number(o.importo)} €</strong> per ${esc(o.nome)}
        <span class="muted">(in vetrina a ${Number(p ? p.prezzo : o.listino)} €)</span><br>
        <small class="muted">${esc(dataOra(o.creatoIl))}</small>
        ${daValutare(o) ? `
          <div class="offerta-azioni">
            <button class="btn pieno piccolo" data-esito="accettata" data-id="${esc(o.id)}">Accetta</button>
            <button class="btn piccolo pericolo" data-esito="rifiutata" data-id="${esc(o.id)}">Rifiuta</button>
            <form data-contro="${esc(o.id)}">
              <input type="number" min="1" step="1" required placeholder="€" aria-label="Il tuo prezzo per ${esc(o.utente)}">
              <button class="btn piccolo" type="submit">Proponi questo prezzo</button>
            </form>
          </div>` : `<p>${stato}</p>`}
      </li>`;
    }).join('') : '<li class="muted">Nessuna offerta.</li>';
    renderStatistiche();
  }

  // Apre "Venduto" già compilato se c'è un'offerta accettata o una richiesta per quel capo.
  function vendi(id) {
    const p = capoDi(id);
    const offerta = dati.offerte.filter(o => o.prodottoId === id && o.stato === 'accettata').sort(perData)[0];
    const richiesta = [...dati.richieste].sort(perData)
      .find(r => r.stato !== 'annullata' && (r.articoli || []).some(a => a.prodottoId === id));
    Catalogo.apriVendita(p, {
      acquirente: offerta?.utente || richiesta?.utente || '',
      prezzo: offerta ? offerta.controfferta || offerta.importo : p.prezzo,
      nomi: [...dati.offerte, ...dati.richieste, ...dati.messaggi, ...dati.preferenze].map(d => d.utente).filter(Boolean)
    });
  }

  function renderNotifiche() {
    const lista = [...dati.notifiche].sort(perData);
    $('#listaNotifiche').innerHTML = lista.length ? lista.map(n => `
      <li class="${n.letta ? 'done' : 'unread'}">
        <div class="item-row">
          <span>${esc(n.testo)}</span>
          ${n.letta ? '' : `<button class="btn piccolo" data-letta="${esc(n.id)}">Letta</button>`}
        </div>
        <small class="muted">${dataOra(n.creatoIl)}</small>
      </li>`).join('') : '<li class="muted">Nessuna notifica.</li>';
    renderStatistiche();
  }

  function renderRichieste() {
    const lista = [...dati.richieste].sort(perData);
    const stati = {
      nuova: 'Nuova', in_lavorazione: 'In lavorazione', concordata: 'Concordata',
      completata: 'Completata', annullata: 'Annullata'
    };
    $('#listaRichieste').innerHTML = lista.length ? lista.map(r => `
      <li class="${r.stato === 'completata' || r.stato === 'annullata' ? 'done' : ''}">
        <div class="item-row">
          <strong>${esc(r.utente)} · ${(r.articoli || []).reduce((s, a) => s + (Number(a.qty) || 0), 0)} capo/i</strong>
          <select class="stato-select" data-stato="${esc(r.id)}" aria-label="Stato richiesta">
            ${Object.entries(stati).map(([v, l]) => `<option value="${v}" ${r.stato === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
        <ul class="muted" style="margin:8px 0;padding-left:18px">
          ${(r.articoli || []).map(a => `<li>${esc(a.nome)} · taglia ${esc(a.taglia)} · ${esc(a.colore)} × ${Number(a.qty) || 0} · ${Number(a.prezzo) || 0} €</li>`).join('')}
        </ul>
        ${r.nota ? `<p class="nota">“${esc(r.nota)}”</p>` : ''}
        <small class="muted">${esc(dataOra(r.creatoIl))}</small>
      </li>`).join('') : '<li class="muted">Nessuna richiesta.</li>';
    renderStatistiche();
  }

  function renderMessaggi() {
    const lista = [...dati.messaggi].sort(perData);
    $('#listaMessaggi').innerHTML = lista.length ? lista.map(m => `
      <li class="${m.risposta ? 'done' : 'unread'}">
        <strong>${esc(m.utente)}</strong> <small class="muted">${esc(dataOra(m.creatoIl))}</small>
        <p>${esc(m.testo)}</p>
        ${m.risposta
          ? `<div class="reply"><strong>Tua risposta</strong><p>${esc(m.risposta)}</p></div>`
          : `<div class="reply-form">
               <textarea rows="2" placeholder="Scrivi una risposta…" aria-label="Risposta a ${esc(m.utente)}"></textarea>
               <button class="btn pieno piccolo" data-rispondi="${esc(m.id)}">Rispondi</button>
             </div>`}
      </li>`).join('') : '<li class="muted">Nessun messaggio.</li>';
    renderStatistiche();
  }

  // Tutto quello che si sa di ciascuno, raccolto per email.
  function renderAmici() {
    const amici = new Map();
    ['preferenze', 'carrelli', 'offerte', 'richieste', 'messaggi'].forEach(c => dati[c].forEach(d => {
      if (d.email) amici.set(d.email, d.utente);
    }));
    const nomi = elenco => elenco.map(x => capoDi(x)?.nome).filter(Boolean).map(esc).join(', ');
    $('#listaAmici').innerHTML = amici.size ? [...amici].map(([email, nome]) => {
      const gusti = tipo => nomi(dati.preferenze.filter(d => d.email === email && d.tipo === tipo).map(d => d.prodottoId));
      const righe = [
        ['Lo ama', gusti('amo')],
        ['Mi piace', gusti('mi_piace')],
        ['Non fa per lui/lei', gusti('no')],
        ['Nel carrello', nomi((dati.carrelli.find(c => c.email === email)?.voci || []).map(v => v.id))]
      ].filter(([, v]) => v);
      return `
      <li>
        <strong>${esc(nome)}</strong> <a href="mailto:${esc(email)}">${esc(email)}</a>
        ${righe.map(([titolo, v]) => `<br><small>${titolo}: ${v}</small>`).join('')}
      </li>`;
    }).join('') : '<li class="muted">Ancora nessuno.</li>';
  }

  function renderGusti() {
    renderAmici();
    $('#tabellaGusti').innerHTML = dati.prodotti.filter(p => !p.venduto).map(p => {
      const di = tipo => dati.preferenze.filter(d => d.prodottoId === p.id && d.tipo === tipo);
      const cella = tipo => {
        const elenco = di(tipo);
        return elenco.length
          ? `${elenco.length}<br><small>${elenco.map(d => esc(d.utente)).join(', ')}</small>`
          : '<span class="muted">–</span>';
      };
      return `<tr><td><strong>${esc(p.nome)}</strong></td><td>${cella('mi_piace')}</td><td>${cella('amo')}</td><td>${cella('no')}</td></tr>`;
    }).join('');
  }

  function collegaEventi() {
    $('#listaOfferte').addEventListener('click', e => {
      const b = e.target.closest('[data-esito]');
      if (b) Store.set('offerte', b.dataset.id, { stato: b.dataset.esito });
    });

    $('#listaOfferte').addEventListener('submit', e => {
      e.preventDefault();
      const prezzo = Math.round(Number(e.target.querySelector('input').value));
      if (prezzo > 0) Store.set('offerte', e.target.dataset.contro, { stato: 'controproposta', controfferta: prezzo });
    });

    $('#listaNotifiche').addEventListener('click', e => {
      const b = e.target.closest('[data-letta]');
      if (b) Store.set('notifiche', b.dataset.letta, { letta: true });
    });

    $('#segnaTutte').addEventListener('click', () => {
      dati.notifiche.filter(n => !n.letta).forEach(n => Store.set('notifiche', n.id, { letta: true }));
    });

    $('#listaRichieste').addEventListener('change', e => {
      const s = e.target.closest('[data-stato]');
      if (s) Store.set('richieste', s.dataset.stato, { stato: s.value });
    });

    $('#listaMessaggi').addEventListener('click', e => {
      const b = e.target.closest('[data-rispondi]');
      if (!b) return;
      const testo = b.parentElement.querySelector('textarea').value.trim();
      if (!testo) return;
      Store.set('messaggi', b.dataset.rispondi, { risposta: testo, rispostaIl: Date.now() });
    });

    $('#caricaEsempi').addEventListener('click', () => Catalogo.semina().catch(err => {
      console.error(err);
      Catalogo.toast('Caricamento non riuscito: controlla le regole di Firestore');
    }));

    avvisi();

    $('#nuovoCapo').addEventListener('click', () => Catalogo.apriForm(null));

    $('#listaCapi').addEventListener('click', e => {
      const m = e.target.closest('[data-modifica]');
      const v = e.target.closest('[data-venduto]');
      if (m) Catalogo.apriForm(dati.prodotti.find(p => p.id === m.dataset.modifica));
      const x = e.target.closest('[data-elimina]');
      if (x) Catalogo.elimina(dati.prodotti.find(p => p.id === x.dataset.elimina));
      if (v) vendi(v.dataset.venduto);
    });
  }

  // Avvisi del browser: arrivano solo mentre il pannello è aperto (anche in secondo piano).
  function avvisi() {
    const b = $('#attivaAvvisi');
    b.hidden = !('Notification' in window) || Notification.permission !== 'default';
    b.addEventListener('click', async () => {
      await Notification.requestPermission();
      b.hidden = Notification.permission !== 'default';
    });
  }

  let viste = null;
  function avvisaNuove(docs) {
    if (viste && 'Notification' in window && Notification.permission === 'granted') {
      docs.filter(n => !viste.has(n.id) && !n.letta).forEach(n => {
        try { new Notification('Luli Shop', { body: n.testo, tag: n.id }); } catch (err) { console.warn(err); }
      });
    }
    viste = new Set(docs.map(n => n.id));
  }

  function avvia() {
    $('#modo').textContent = Store.mode;
    collegaEventi();

    Store.riservato(() => {
      Catalogo.ascolta(docs => { dati.prodotti = docs; renderCapi(); renderGusti(); renderOfferte(); });
      Store.subscribe('offerte', docs => { dati.offerte = docs; renderOfferte(); renderAmici(); });
      Store.subscribe('carrelli', docs => { dati.carrelli = docs; renderAmici(); });
      Store.subscribe('notifiche', docs => { avvisaNuove(docs); dati.notifiche = docs; renderNotifiche(); });
      Store.subscribe('richieste', docs => { dati.richieste = docs; renderRichieste(); renderAmici(); });
      Store.subscribe('messaggi', docs => { dati.messaggi = docs; renderMessaggi(); renderAmici(); });
      Store.subscribe('preferenze', docs => { dati.preferenze = docs; renderGusti(); });
    });
  }

  avvia();
})();
