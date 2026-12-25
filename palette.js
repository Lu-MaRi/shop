// PROVA COLORI, provvisorio: dopo la scelta si toglie questo file e la sua riga in index.html.
(() => {
  const palette = [['', 'Blu', '#1d2a6d'], ['prugna', 'Prugna', '#651d4c'], ['bosco', 'Bosco', '#1e4d38']];
  const box = document.createElement('div');
  box.className = 'prova-colori';
  box.setAttribute('aria-label', 'Prova i colori');
  box.innerHTML = palette.map(([id, nome, colore]) => `<button type="button" data-id="${id}"><i style="background:${colore}"></i>${nome}</button>`).join('');
  const applica = id => {
    document.documentElement.dataset.palette = id;
    localStorage.setItem('luli-palette', id);
    box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) applica(b.dataset.id); });
  document.body.appendChild(box);
  applica(localStorage.getItem('luli-palette') || '');
})();
