(function () {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const data = ts => new Date(ts).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });

  let prodotti = [];
  let vendite = [];
  const vendita = id => vendite.find(v => v.id === id);

  function renderArchivio() {
    const venduti = prodotti
      .filter(p => p.venduto)
      .sort((a, b) => (b.vendutoIl || 0) - (a.vendutoIl || 0));
    $('#contaArchivio').textContent = venduti.length;
    $('#incassato').textContent = `${venduti.reduce((s, p) => s + (Number(vendita(p.id)?.prezzo) || 0), 0)} €`;
    $('#listaArchivio').innerHTML = venduti.length ? venduti.map(p => `
      <li>
        <div class="item-row">
          <div class="cap-info">
            <img src="${esc(p.img)}" alt="" class="thumb">
            <div><strong>${esc(p.nome)}</strong>
              <small class="muted">${esc(p.marca || 'Senza marca')} · ${esc(p.categoria)} · ${Number(p.prezzo) || 0} €${p.vendutoIl ? ' · venduto il ' + data(p.vendutoIl) : ''}</small>
              <span>${vendita(p.id) ? `A <strong>${esc(vendita(p.id).acquirente)}</strong> per <strong>${Number(vendita(p.id).prezzo) || 0} €</strong>` : '<span class="muted">Compratore e prezzo non segnati</span>'}</span></div>
          </div>
          <div class="cap-actions">
            <button class="btn piccolo" data-vendita="${esc(p.id)}">A chi e quanto</button>
            <button class="btn piccolo" data-modifica="${esc(p.id)}">Modifica</button>
            <button class="btn pieno piccolo" data-ripristina="${esc(p.id)}">Rimetti in vetrina</button>
            <button class="btn piccolo pericolo" data-elimina="${esc(p.id)}">Elimina</button>
          </div>
        </div>
      </li>`).join('') : '<li class="muted">Nessun capo venduto ancora.</li>';
  }

  function collegaEventi() {
    $('#listaArchivio').addEventListener('click', e => {
      const m = e.target.closest('[data-modifica]');
      const r = e.target.closest('[data-ripristina]');
      const d = e.target.closest('[data-vendita]');
      if (d) {
        const v = vendita(d.dataset.vendita);
        Catalogo.apriVendita(prodotti.find(p => p.id === d.dataset.vendita),
          { acquirente: v?.acquirente, prezzo: v?.prezzo, nomi: vendite.map(x => x.acquirente) });
      }
      if (m) Catalogo.apriForm(prodotti.find(p => p.id === m.dataset.modifica));
      const x = e.target.closest('[data-elimina]');
      if (x) Catalogo.elimina(prodotti.find(p => p.id === x.dataset.elimina));
      if (r) {
        Store.remove('vendite', r.dataset.ripristina)
          .then(() => Catalogo.setVenduto(r.dataset.ripristina, false))
          .then(() => Catalogo.toast('Capo rimesso in vetrina'));
      }
    });
  }

  $('#modo').textContent = Store.mode;
  collegaEventi();
  Store.riservato(() => {
    Catalogo.ascolta(docs => { prodotti = docs; renderArchivio(); });
    Store.subscribe('vendite', docs => { vendite = docs; renderArchivio(); });
  });
})();
