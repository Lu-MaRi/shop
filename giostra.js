// "Sfoglia per tipo": una sola striscia di rettangoli grandi. Uno alla volta, da sinistra a destra,
// si ribalta e mostra la categoria successiva. Con "riduci movimento" (o senza GSAP) la striscia
// resta ferma e si scorre a mano.
const Giostra = (() => {
  const OGNI = 2600; // millisecondi tra un rettangolo e il successivo
  const fermo = !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stretto = matchMedia('(max-width: 700px)');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  let voci = [];
  let mostrate = [];   // indice della categoria in ogni rettangolo
  let posto = 0;       // prossimo rettangolo da ribaltare
  let prossima = 0;    // prossima categoria della fila
  let firma = '';
  let giro = 0;        // un ribaltamento sì e uno no tocca alle categorie "spesso"
  const ultima = [-1, -1];
  let inPausa = false; // scelta con il pulsante
  let sopra = false;   // mouse o dito sulla striscia
  let inVista = false;

  const box = () => document.querySelector('#tipiGriglia');
  const pulsante = () => document.querySelector('#pausaTipi');

  const contenuto = v => `
    <span class="tipo-testo" style="--lettere:${Math.max(8, ...v.categoria.split(' ').map(w => w.length))}">
      <strong>${esc(v.categoria)}</strong>
      <small>${v.n} ${v.n === 1 ? 'capo' : 'capi'}</small>
    </span>
    <img src="${esc(v.img)}" alt="">`;

  function riempi(el, v) {
    el.className = `tipo tono-${v.tono}`;
    el.dataset.tipo = v.categoria;
    el.innerHTML = contenuto(v);
  }

  // Ferma (o "riduci movimento"): tutte le categorie in fila, da scorrere di lato.
  // In movimento: solo i rettangoli visibili, che si ribaltano a turno.
  function disegna() {
    const posti = Math.min(voci.length, stretto.matches ? 2 : 3);
    const altre = voci.length > posti;
    const scorre = fermo || inPausa;
    // fermando il giro si resta sulle categorie che si stavano guardando
    const visti = mostrate.filter(i => voci[i]);
    const ordine = [...new Set([...visti, ...voci.map((_, i) => (prossima + i) % voci.length)])];
    mostrate = scorre ? ordine : (visti.length === posti ? visti : ordine.slice(0, posti));
    posto = 0;
    prossima = (Math.max(-1, ...mostrate.slice(-1)) + 1) % (voci.length || 1);

    box().classList.toggle('scorrevole', scorre);
    box().style.setProperty('--posti', posti || 1);
    box().replaceChildren(...mostrate.map(i => {
      const el = document.createElement('button');
      el.type = 'button';
      riempi(el, voci[i]);
      return el;
    }));
    box().scrollLeft = 0;
    pulsante().hidden = fermo || !altre;
    pulsante().textContent = inPausa ? 'Fai girare' : 'Ferma';
    document.querySelectorAll('[data-scorri]').forEach(b => { b.hidden = !scorre || !altre; });
  }

  function avanza() {
    if (inPausa || sopra || !inVista || document.hidden || document.querySelector('dialog[open]')) return;
    if (voci.length <= mostrate.length) return; // anche quando è ferma: sono tutte in fila
    const el = box().children[posto];
    if (!el || el === document.activeElement) return;

    // tra quelle non in mostra, a turno una "spesso" e una delle altre
    const libere = voci.map((_, i) => i).filter(i => !mostrate.includes(i));
    const tocca = giro++ % 2 === 0 ? 1 : 0;
    const gruppo = libere.filter(i => Number(!!voci[i].spesso) === tocca);
    const scelta = gruppo.length ? gruppo : libere;
    const indice = scelta.find(i => i > ultima[tocca]) ?? scelta[0];
    ultima[tocca] = indice;
    mostrate[posto] = indice;
    prossima = (indice + 1) % voci.length;
    posto = (posto + 1) % mostrate.length;

    const foto = new Image();
    foto.src = voci[indice].img;
    foto.decode().catch(() => {}).then(() => {
      gsap.to(el, {
        rotationX: 90, duration: 0.35, ease: 'power2.in', transformPerspective: 900,
        onComplete: () => {
          if (!voci[indice]) return;
          riempi(el, voci[indice]);
          gsap.fromTo(el, { rotationX: -90 }, { rotationX: 0, duration: 0.6, ease: 'back.out(1.6)', transformPerspective: 900 });
        }
      });
    });
  }

  function mostra(nuove) {
    voci = nuove;
    const f = JSON.stringify(nuove);
    if (f === firma) return;
    firma = f;
    disegna();
  }

  function avvia() {
    const el = box();
    el.addEventListener('pointerenter', () => { sopra = true; });
    el.addEventListener('pointerleave', () => { sopra = false; });
    pulsante().addEventListener('click', () => {
      inPausa = !inPausa;
      if (!inPausa) mostrate = [];
      disegna();
    });
    document.querySelectorAll('[data-scorri]').forEach(b => b.addEventListener('click', () => {
      el.scrollBy({ left: Number(b.dataset.scorri) * (el.clientWidth + parseFloat(getComputedStyle(el).columnGap)), behavior: fermo ? 'auto' : 'smooth' });
    }));
    stretto.addEventListener('change', disegna);
    new IntersectionObserver(([v]) => { inVista = v.isIntersecting; }, { threshold: 0.4 }).observe(el);
    if (!fermo) setInterval(avanza, OGNI);
  }

  document.addEventListener('DOMContentLoaded', avvia);
  return { mostra };
})();
