// L'unico momento animato: i capi arrivano sulla stanga e dondolano, anche quando si scorre.
// Senza GSAP (offline) o con "riduci movimento" restano semplicemente appesi.
const Moto = (() => {
  const attivo = !!window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let entrato = false;
  if (attivo && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  const appesi = () => document.querySelectorAll('.appeso');

  function dondola(el, forza) {
    gsap.fromTo(el, { rotation: forza },
      { rotation: 0, duration: 2.2, ease: 'elastic.out(1, 0.22)', transformOrigin: '50% 0', overwrite: 'auto' });
  }

  function stanga() {
    if (!attivo || !appesi().length || entrato) return;
    entrato = true;
    gsap.from(appesi(), { x: 220, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.07 });
    appesi().forEach((el, i) => gsap.delayedCall(i * 0.07 + 0.15, dondola, [el, 9]));

    const box = document.querySelector('#stanga');
    box.addEventListener('pointerover', e => {
      const el = e.target.closest('.appeso');
      if (el && e.pointerType === 'mouse' && !el.contains(e.relatedTarget)) dondola(el, 4);
    });

    if (window.ScrollTrigger) {
      let ultimo = 0;
      ScrollTrigger.create({
        trigger: '.apertura', start: 'top top', end: 'bottom top',
        onUpdate: self => {
          if (Math.abs(self.getVelocity()) < 500 || Date.now() - ultimo < 500) return;
          ultimo = Date.now();
          const verso = Math.sign(self.getVelocity());
          appesi().forEach(el => dondola(el, verso * gsap.utils.random(2, 5)));
        }
      });
    }
  }

  // Il contatore del carrello salta quando si aggiunge un capo.
  function salta() {
    if (attivo) gsap.fromTo('.conta', { scale: 1.7 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  }

  return { stanga, salta };
})();
