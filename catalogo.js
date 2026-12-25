// Gestione dei capi condivisa da vetrina e pannello di Luli.
// I capi vivono nella collezione 'prodotti' dello store. Al primo avvio, se la collezione
// è vuota, vengono caricati i capi di esempio di data.js.
const Catalogo = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  // I capi di esempio si caricano da soli in prova; con Firebase li carica Luli dal pannello.
  function semina() {
    return Promise.all(PRODOTTI.map((p, i) => Store.set('prodotti', p.id, { ...p, ordine: i })));
  }

  // Descrizioni delle marche: una per marca (collezione 'marche'), così resta anche
  // quando i capi di quella marca vengono eliminati.
  let marche = [];
  const chiaveMarca = m => String(m || '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
  function descrizioneMarca(marca) {
    const chiave = chiaveMarca(marca);
    const salvata = marche.find(m => m.id === chiave);
    if (salvata) return salvata.descrizione;
    return Object.hasOwn(MARCHE_NOTE, chiave) ? MARCHE_NOTE[chiave] : '';
  }
  Store.subscribe('marche', docs => { marche = docs; });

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
    return Store.set('prodotti', id, { ...campi, ordine: -Date.now() });
  }

  // Cancella il capo dal sito, con le sue foto. Risolve true se è stato eliminato.
  async function elimina(p) {
    if (!confirm(`Eliminare per sempre "${p.nome}"? Non si può annullare.`)) return false;
    try {
      await Store.remove('prodotti', p.id);
    } catch (err) {
      console.error(err);
      toast('Capo non eliminato, riprova');
      return false;
    }
    toast('Capo eliminato');
    return true;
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

  // Il rettangolo che contiene il capo in una foto senza sfondo; null se la foto è piena.
  function ritaglio(img) {
    const scala = Math.min(1, 1000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scala);
    c.height = Math.round(img.height * scala);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const punti = ctx.getImageData(0, 0, c.width, c.height).data;
    let vuoti = 0, x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        const alfa = punti[(y * c.width + x) * 4 + 3];
        if (alfa < 16) { vuoti++; continue; }
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    // Qualche pixel trasparente (angoli stondati) non basta a dire che il capo è scontornato
    if (vuoti < c.width * c.height * 0.03 || x1 < 0) return null;
    return { x: x0 / scala, y: y0 / scala, w: (x1 - x0 + 1) / scala, h: (y1 - y0 + 1) / scala };
  }

  // Ridimensiona la foto (di base max 1000px) così sta comodamente nel database.
  // Le foto piene diventano JPEG. Quelle senza sfondo restano trasparenti (WebP, o PNG
  // dove il browser non lo sa scrivere), tagliate a filo del capo: lo stile le riconosce
  // dal formato e mette l'ombra sulla sagoma.
  function ridimensiona(sorgente, lato = 1000, qualita = 0.82) {
    return new Promise((resolve, reject) => {
      const url = typeof sorgente === 'string' ? sorgente : URL.createObjectURL(sorgente);
      const img = new Image();
      img.onload = () => {
        const taglio = ritaglio(img);
        const r = taglio || { x: 0, y: 0, w: img.width, h: img.height };
        const scala = Math.min(1, lato / Math.max(r.w, r.h));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(r.w * scala));
        c.height = Math.max(1, Math.round(r.h * scala));
        const ctx = c.getContext('2d');
        if (!taglio) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL(taglio ? 'image/webp' : 'image/jpeg', qualita));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Immagine non leggibile')); };
      img.src = url;
    });
  }

  // Firestore accetta documenti fino a 1 MB: se le foto di un capo superano questo spazio,
  // vengono alleggerite quanto basta, dividendolo in parti uguali.
  const SPAZIO_FOTO = 900000;
  const MAX_FOTO = 10;
  // La copertina è salvata due volte (in 'img' e in 'foto'), quindi conta doppio.
  const peso = lista => lista.reduce((somma, src) => somma + src.length, lista[0]?.length || 0);

  async function faiStare(fotos) {
    if (peso(fotos) <= SPAZIO_FOTO) return fotos;
    const caricata = src => src.startsWith('data:');
    const altre = fotos.filter(src => !caricata(src)).join('').length;
    const quota = (SPAZIO_FOTO - altre) / (fotos.filter(caricata).length + 1);
    return Promise.all(fotos.map(async src => {
      if (!caricata(src) || src.length <= quota) return src;
      let leggera = src;
      for (const [lato, qualita] of [[1000, 0.7], [900, 0.65], [800, 0.6], [700, 0.55], [600, 0.5], [500, 0.5], [400, 0.5]]) {
        leggera = await ridimensiona(src, lato, qualita);
        if (leggera.length <= quota) break;
      }
      return leggera;
    }));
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
          <label class="campo full">Descrizione della marca<textarea name="descrizioneMarca" rows="2">${esc(descrizioneMarca(p?.marca))}</textarea></label>
          <label class="campo full">Descrizione<textarea name="descrizione" rows="3">${esc(p?.descrizione)}</textarea></label>
          <label class="campo full">Foto del capo (da 1 a ${MAX_FOTO}; la prima è la copertina)<input name="foto" type="file" accept="image/*" multiple></label>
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

    // Scrivendo la marca la sua descrizione compare da sola, senza cancellare un testo scritto a mano.
    let automatica = form.descrizioneMarca.value;
    form.marca.oninput = () => {
      const campo = form.descrizioneMarca;
      if (campo.value && campo.value !== automatica) return;
      automatica = campo.value = descrizioneMarca(form.marca.value);
    };

    dlg.querySelector('[data-annulla]').onclick = () => dlg.close();
    form.foto.onchange = async () => {
      const files = [...form.foto.files];
      form.foto.value = '';
      const posti = Math.max(0, MAX_FOTO - fotos.length);
      if (files.length > posti) toast(`Massimo ${MAX_FOTO} foto per capo`);
      for (const file of files.slice(0, posti)) {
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
      const tutte = link && !fotos.includes(link) ? [...fotos, link] : fotos;
      if (!tutte.length) { toast('Aggiungi almeno una foto'); return; }
      if (tutte.length > MAX_FOTO) { toast(`Massimo ${MAX_FOTO} foto per capo`); return; }
      let pronte;
      try {
        pronte = await faiStare(tutte);
      } catch (err) {
        console.error(err);
        toast('Errore nel salvataggio, riprova');
        return;
      }
      if (peso(pronte) > SPAZIO_FOTO) {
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
        descrizione: testo('descrizione'),
        foto: pronte.slice(),
        img: pronte[0],
        nuovo: f.get('nuovo') === 'on'
      };
      try {
        await salva(p, campi);
      } catch (err) {
        console.error(err);
        toast('Errore nel salvataggio, riprova');
        return;
      }
      dlg.close();
      const chiave = chiaveMarca(campi.marca);
      const descrizione = testo('descrizioneMarca');
      try {
        if (chiave && descrizione !== descrizioneMarca(campi.marca)) {
          await Store.set('marche', chiave, { nome: campi.marca, descrizione });
        }
        toast('Capo salvato');
      } catch (err) {
        console.error(err);
        toast('Capo salvato, ma non la descrizione della marca');
      }
    };

    dlg.showModal();
    dlg.querySelector('input[name="nome"]').focus();
  }

  return { ascolta, semina, salva, elimina, apriForm, toast, descrizioneMarca };
})();
