(function () {
  function openBrief(src, title) {
    const dialog = document.createElement('dialog');
    dialog.className = 'dk-frame';
    dialog.setAttribute('aria-label', title);
    const frame = document.createElement('iframe');
    frame.src = src;
    frame.title = title;
    frame.allow = 'fullscreen';
    const from = document.activeElement;
    const overflow = document.documentElement.style.overflow;
    const closeFromFrame = event => {
      if (event.origin === location.origin && event.source === frame.contentWindow && event.data === 'brief-close') {
        dialog.close();
      }
    };
    addEventListener('message', closeFromFrame);
    dialog.addEventListener('close', () => {
      removeEventListener('message', closeFromFrame);
      dialog.remove();
      document.documentElement.style.overflow = overflow;
      from?.focus?.();
    });
    dialog.append(frame);
    document.body.append(dialog);
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    frame.addEventListener('load', () => frame.contentWindow.focus());
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-deck]');
    if (!button) return;
    const key = button.dataset.deck;
    const internal = key.endsWith('i');
    const id = internal ? key.slice(0, -1) : key;
    const product = P.find(item => item.id === id);
    if (!product) return;
    event.preventDefault();
    const query = new URLSearchParams({ product: id, ...(internal ? { view: 'internal' } : {}) });
    const title = product.product + ' Evidence Brief' + (internal ? ' · 내부용' : '');
    openBrief('brief/product.html?' + query, title);
  });
})();
