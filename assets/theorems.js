/* Progressive enhancement of native, offline Lean disclosures into one modal. */
(function () {
  'use strict';
  const dialog = document.querySelector('[data-lean-dialog]');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const title = dialog.querySelector('[data-lean-dialog-title]');
  const body = dialog.querySelector('[data-lean-dialog-body]');
  const close = dialog.querySelector('[data-lean-close]');
  if (!title || !body || !close) return;
  let active = null;
  const summaries = document.querySelectorAll('details[data-lean-details] > summary');
  for (const summary of summaries) summary.setAttribute('aria-haspopup', 'dialog');

  function restore({ focus = true, expand = false } = {}) {
    if (!active) return;
    const { details, panel, summary } = active;
    active = null;
    details.append(panel);
    details.open = expand;
    if (focus && summary.isConnected) summary.focus({ preventScroll: true });
  }

  document.addEventListener('click', (event) => {
    const summary = event.target.closest?.('details[data-lean-details] > summary');
    if (!summary || active || dialog.open) return;
    const details = summary.parentElement;
    const panel = details.querySelector(':scope > [data-lean-panel]');
    if (!panel) return;
    event.preventDefault();
    active = { details, summary, panel };
    details.open = false;
    title.textContent = summary.textContent.trim() + ' — ' + details.dataset.leanTitle;
    body.append(panel);
    try {
      dialog.showModal();
      body.scrollTop = 0;
      close.focus({ preventScroll: true });
    } catch (_) {
      // The original disclosure remains fully usable if native modal support
      // is absent or unavailable in the current embedding.
      summary.removeAttribute('aria-haspopup');
      restore({ focus: false, expand: true });
    }
  });
  close.addEventListener('click', () => { if (dialog.open) dialog.close(); });
  dialog.addEventListener('close', () => restore());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
})();
