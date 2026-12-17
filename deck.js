/* 원문 그림·그래프가 들어간 전용 브리프가 있는 제품은 전용 파일을 연다. 나머지는 brief/product.html 공통 브리프 */
const KT_BRIEF = { '493i': ['brief/493-internal.html?v=20261217-flow-final', 'Medical Insight-ICH Evidence Brief 내부용'], 493: ['brief/493.html?v=20261217-flow-final', 'Medical Insight-ICH Evidence Brief'], '508i': ['brief/508-internal.html?v=20261217-fig3b', 'mai:BoneAge Evidence Brief 내부용'], 508: ['brief/508.html?v=20261217-fig3b', 'mai:BoneAge Evidence Brief'], '820i': ['brief/820-internal.html?v=20261217-flow-final', 'Heuron PD Evidence Brief 내부용'], 820: ['brief/820.html?v=20261217-flow-final', 'Heuron PD Evidence Brief'], '768i': ['brief/768-internal.html?v=20261217-visuals', 'Lunit INSIGHT CXR Evidence Brief 내부용'], 768: ['brief/768.html?v=20261217-visuals', 'Lunit INSIGHT CXR Evidence Brief'] };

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
    if (Object.hasOwn(KT_BRIEF, key)) {
      openBrief(...KT_BRIEF[key]);
      return;
    }
    const query = new URLSearchParams({ product: id, ...(internal ? { view: 'internal' } : {}), ...(id === '820' ? { v: '20261217-pd-template' } : {}) });
    const title = product.product + ' Evidence Brief' + (internal ? ' · 내부용' : '');
    openBrief('brief/product.html?' + query, title);
  });
})();
