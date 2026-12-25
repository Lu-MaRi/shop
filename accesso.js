// Finestra di accesso per gli amici, solo con Google.
const Accesso = (() => {
  let dlg = null;

  function crea() {
    dlg = document.createElement('dialog');
    dlg.className = 'foglio stretto';
    dlg.setAttribute('aria-label', 'Accesso');
    dlg.innerHTML = `
      <div class="modulo">
        <h2>Entra in Luli Shop</h2>
        <p class="muted">Così ritrovi cuori e carrello su ogni dispositivo. Luli vede il tuo nome e la tua email.</p>
        <button class="btn pieno largo" type="button" data-google>Continua con Google</button>
        <p class="errore" role="alert"></p>
        <button class="link-btn" type="button" data-chiudi>Annulla</button>
      </div>`;
    document.body.appendChild(dlg);

    const errore = dlg.querySelector('.errore');
    dlg.querySelector('[data-google]').addEventListener('click', async () => {
      errore.textContent = '';
      try {
        await Store.accedi();
        dlg.close();
      } catch (err) {
        console.error(err);
        if (err.code === 'auth/popup-closed-by-user') return;
        errore.textContent = err.code === 'auth/operation-not-supported-in-this-environment'
          ? 'L’accesso funziona solo sul sito online.'
          : 'Non è andata. Se hai aperto il link da WhatsApp o Instagram, aprilo in Chrome o Safari.';
      }
    });
  }

  function apri() {
    if (!dlg) crea();
    dlg.querySelector('.errore').textContent = '';
    if (!dlg.open) dlg.showModal();
  }

  return { apri };
})();
