// Gestione dei capi condivisa da vetrina, pannello di Luli e archivio.
// I capi vivono nella collezione 'prodotti' dello store. Al primo avvio, se la collezione
// è vuota, vengono caricati i capi di esempio di data.js.
const Catalogo = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  // I capi di esempio si caricano da soli in prova; con Firebase li carica Luli dal pannello.
  function semina() {
    return Promise.all(PRODOTTI.map((p, i) => Store.set('prodotti', p.id, { ...p, ordine: i, venduto: false })));
  }

  function ascolta(callback) {
    if (!Store.remoto && !localStorage.getItem('luli-seminato-v3')) {
      localStorage.setItem('luli-seminato-v3', '1');
      semina();
    }
    return Store.subscribe('prodotti', docs => {
      callback(docs.slice().sort((a, b) => (a.ordine ?? 0) - (b.ordine ?? 0)));
    });
  }

  function salva(esistente, campi) {
    if (esistente) return Store.set('prodotti', esistente.id, campi);
    const id = 'capo-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    return Store.set('prodotti', id, { ...campi, venduto: false, ordine: -Date.now() });
  }

  function setVenduto(id, venduto) {
    return Store.set('prodotti', id, { venduto, vendutoIl: venduto ? Date.now() : null });
  }

  function elimina(p) {
    if (!confirm(`Eliminare per sempre "${p.nome}"? Non si può annullare.`)) return;
    Store.remove('vendite', p.id)
      .then(() => Store.remove('prodotti', p.id))
      .then(() => toast('Capo eliminato'));
  }

  // A chi e a quanto: resta in 'vendite', che vede solo Luli (i capi invece sono pubblici).
  // Il capo passa in archivio solo quando lei salva.
  function apriVendita(p, { acquirente = '', prezzo = p.prezzo, nomi = [] } = {}) {
    let dlg = document.querySelector('#dlgVendita');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'dlgVendita';
      dlg.className = 'foglio stretto';
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = `
      <form class="modulo">
        <h2>${p.venduto ? 'Dati della vendita' : 'Venduto!'}</h2>
        <p class="muted">${esc(p.nome)}, in vetrina a ${Number(p.prezzo) || 0} €</p>
        <label class="campo">A chi<input name="acquirente" required maxlength="60" value="${esc(acquirente)}" list="nomiAmici" autocomplete="off"></label>
        <datalist id="nomiAmici">${[...new Set(nomi)].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
        <label class="campo">A quanto (€)<input name="prezzo" type="number" min="0" step="0.5" required value="${esc(prezzo)}"></label>
        <div class="form-actions">
          <button class="btn piccolo" type="button" data-annulla>Annulla</button>
          <button class="btn pieno piccolo" type="submit">Salva</button>
        </div>
      </form>`;
    dlg.querySelector('[data-annulla]').onclick = () => dlg.close();
    dlg.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const chi = String(f.get('acquirente')).trim();
      if (!chi) return toast('Scrivi a chi lo hai venduto');
      try {
        await Store.set('vendite', p.id, { acquirente: chi, prezzo: Math.max(0, Number(f.get('prezzo')) || 0) });
        if (!p.venduto) await setVenduto(p.id, true);
        dlg.close();
        toast(p.venduto ? 'Vendita aggiornata' : "Capo spostato nell'archivio");
      } catch (err) {
        console.error(err);
        toast('Errore nel salvataggio, riprova');
      }
    };
    dlg.showModal();
    dlg.querySelector('input[name="acquirente"]').focus();
  }

  // Il contenitore è un popover, così gli avvisi stanno sopra anche alle finestre aperte.
  function toast(msg) {
    let box = document.querySelector('#toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toasts';
      box.className = 'toasts';
      document.body.appendChild(box);
    }
    box.popover = 'manual';
    box.setAttribute('aria-live', 'polite');
    if (box.showPopover) { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); }
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3000);
  }

  // Ridimensiona la foto scelta (max 1000px, JPEG) così sta comodamente nel database.
  function ridimensiona(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scala = Math.min(1, 1000 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scala);
        c.height = Math.round(img.height * scala);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Immagine non leggibile')); };
      img.src = url;
    });
  }

  function apriForm(p) {
    let dlg = document.querySelector('#dlgCapo');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'dlgCapo';
      dlg.className = 'foglio';
      document.body.appendChild(dlg);
    }
    const lista = arr => (arr || []).join(', ');

    dlg.innerHTML = `
      <form class="modulo" id="formCapo">
        <h2>${p ? 'Modifica capo' : 'Nuovo capo'}</h2>
        <div class="form-grid">
          <label class="campo">Nome<input name="nome" required value="${esc(p?.nome)}"></label>
          <label class="campo">Marca<input name="marca" value="${esc(p?.marca)}"></label>
          <label class="campo">Categoria<input name="categoria" required value="${esc(p?.categoria)}"></label>
          <label class="campo">Prezzo (€)<input name="prezzo" type="number" min="0" step="1" required value="${esc(p?.prezzo)}"></label>
          <label class="campo full">Taglie (separate da virgola)<input name="taglie" value="${esc(lista(p ? p.taglie : ['XS', 'S', 'M', 'L', 'XL']))}"></label>
          <label class="campo full">Colori (separati da virgola)<input name="colori" value="${esc(lista(p?.colori))}"></label>
          <label class="campo full">Commento per gli amici<textarea name="commento" rows="2">${esc(p?.commento)}</textarea></label>
          <label class="campo full">Descrizione<textarea name="descrizione" rows="3">${esc(p?.descrizione)}</textarea></label>
          <label class="campo full">Foto del capo (la prima è la copertina; puoi sceglierne più d'una)<input name="foto" type="file" accept="image/*" multiple></label>
          <div class="foto-lista" id="fotoLista"></div>
          <label class="campo full">Oppure link a un'immagine (facoltativo)<input name="img" type="url" placeholder="https://..."></label>
          <label class="check"><input type="checkbox" name="nuovo" ${p?.nuovo ? 'checked' : ''}> Mostra il badge "Nuovo"</label>
        </div>
        <div class="form-actions">
          <button class="btn piccolo" type="button" data-annulla>Annulla</button>
          <button class="btn pieno piccolo" type="submit">Salva</button>
        </div>
      </form>`;

    const form = dlg.querySelector('#formCapo');
    const contenitoreFoto = dlg.querySelector('#fotoLista');
    // Elenco delle foto del capo, nell'ordine scelto: la prima è quella di copertina
    const fotos = p?.foto?.length ? [...p.foto] : (p?.img ? [p.img] : []);

    const disegnaFoto = () => {
      contenitoreFoto.innerHTML = fotos.length ? fotos.map((src, i) => `
        <figure class="foto-item">
          <img src="${esc(src)}" alt="">
          ${i === 0 ? '<span class="foto-copertina">Copertina</span>' : ''}
          <div class="foto-azioni">
            <button type="button" data-su="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Sposta a sinistra">◀</button>
            <button type="button" data-giu="${i}" ${i === fotos.length - 1 ? 'disabled' : ''} aria-label="Sposta a destra">▶</button>
            <button type="button" data-via="${i}" aria-label="Rimuovi foto">✕</button>
          </div>
        </figure>`).join('') : '<span class="muted">Nessuna foto ancora</span>';
    };
    contenitoreFoto.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const scambia = (i, j) => { [fotos[i], fotos[j]] = [fotos[j], fotos[i]]; };
      if (b.dataset.su !== undefined) scambia(Number(b.dataset.su), Number(b.dataset.su) - 1);
      else if (b.dataset.giu !== undefined) scambia(Number(b.dataset.giu), Number(b.dataset.giu) + 1);
      else if (b.dataset.via !== undefined) fotos.splice(Number(b.dataset.via), 1);
      disegnaFoto();
    });
    disegnaFoto();

    dlg.querySelector('[data-annulla]').onclick = () => dlg.close();
    form.foto.onchange = async () => {
      const files = [...form.foto.files];
      form.foto.value = '';
      for (const file of files) {
        try {
          fotos.push(await ridimensiona(file));
        } catch (err) {
          console.error(err);
          toast('Un\'immagine non è valida');
        }
      }
      disegnaFoto();
    };
    form.onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(form);
      const testo = k => String(f.get(k) || '').trim();
      const elenco = k => testo(k).split(',').map(s => s.trim()).filter(Boolean);
      const nome = testo('nome');
      const link = testo('img');
      if (link && !fotos.includes(link)) fotos.push(link);
      // Firestore accetta documenti fino a 1 MB: con troppe foto il capo non si salverebbe
      if (fotos.reduce((somma, src) => somma + src.length, 0) > 900000) {
        toast('Troppe foto per un solo capo: toglierne qualcuna');
        return;
      }
      const campi = {
        nome,
        marca: testo('marca'),
        categoria: testo('categoria'),
        prezzo: Math.max(0, Math.round(Number(f.get('prezzo')) || 0)),
        taglie: elenco('taglie').length ? elenco('taglie') : ['Unica'],
        colori: elenco('colori').length ? elenco('colori') : ['Unico'],
        commento: testo('commento'),
        descrizione: testo('descrizione'),
        foto: fotos.slice(),
        img: fotos[0] || 'img/senza-foto.svg',
        nuovo: f.get('nuovo') === 'on'
      };
      try {
        await salva(p, campi);
        dlg.close();
        toast('Capo salvato');
      } catch (err) {
        console.error(err);
        toast('Errore nel salvataggio, riprova');
      }
    };

    dlg.showModal();
    dlg.querySelector('input[name="nome"]').focus();
  }

  return { ascolta, semina, salva, setVenduto, elimina, apriForm, apriVendita, toast };
})();
