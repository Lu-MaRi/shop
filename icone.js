// Icone disegnate in un unico stile (tratto 1.8). Uso: ico('cuore') oppure <i data-ico="cuore"></i>.
const ICONE = {
  cuore: '<path d="M12 20s-7.5-4.6-9-9.300C2 7.6 4.100 4.800 7.200 4.800c2 0 3.700 1.100 4.800 2.900 1.100-1.800 2.800-2.900 4.800-2.900 3.100 0 5.200 2.800 4.200 5.900C19.500 15.400 12 20 12 20Z"/>',
  fiamma: '<path d="M12 21c-3.900 0-6.500-2.500-6.500-6.100 0-4.300 4.300-6.300 4.600-11.400 3.300 1.900 5 4.700 4.800 7.700 1.100-.4 1.900-1.300 2.200-2.500 1 1.500 1.400 3.500 1.400 5.600C18.500 18.200 15.900 21 12 21Z"/>',
  no: '<path d="M17 4v10M17 4H8.200c-.9 0-1.700.6-2 1.500L4 12.200c-.3 1 .5 2 1.500 2H10l-.8 3.600c-.3 1.300.6 2.500 1.900 2.500L17 14M17 4h3v10h-3"/>',
  borsa: '<path d="M5 8h14l-1 12H6L5 8Zm4 3V7a3 3 0 0 1 6 0v4"/>',
  cerca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20c.8-3.800 3.900-6 7.500-6s6.700 2.200 7.500 6"/>',
  chiudi: '<path d="m6 6 12 12M18 6 6 18"/>',
  griglia: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
  lettera: '<path d="M4 6h16v12H4zM4 7l8 6 8-6"/>',
  cestino: '<path d="M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13"/>'
};
const ico = nome => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONE[nome]}</svg>`;
document.querySelectorAll('[data-ico]').forEach(el => { el.outerHTML = ico(el.dataset.ico); });
