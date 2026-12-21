/* 원문 그림·그래프가 들어간 전용 브리프가 있는 제품은 전용 파일을 연다. 나머지는 brief/product.html 공통 브리프 */
const KT_BRIEF = { '493i': ['brief/493-internal.html?v=20261221-reader', 'Medical Insight-ICH Evidence Brief 내부용'], 493: ['brief/493.html?v=20261221-public', 'Medical Insight-ICH Evidence Brief'], '820i': ['brief/820-internal.html?v=20261218-820', 'Heuron PD Evidence Brief 내부용'], 820: ['brief/820.html?v=20261221-public', 'Heuron PD Evidence Brief'], '854i': ['brief/854-internal.html?v=20261218-854', 'Lunit INSIGHT MMG Evidence Brief 내부용'], 854: ['brief/854.html?v=20261221-public', 'Lunit INSIGHT MMG Evidence Brief'], '9001i': ['brief/9001-internal.html?v=20261218-9001', 'Lunit INSIGHT DBT Evidence Brief 내부용'], 9001: ['brief/9001.html?v=20261221-public', 'Lunit INSIGHT DBT Evidence Brief'], '768i': ['brief/768-internal.html?v=20261218-768', 'Lunit INSIGHT CXR Evidence Brief 내부용'], 768: ['brief/768.html?v=20261221-public', 'Lunit INSIGHT CXR Evidence Brief'], '9004i': ['brief/9004-internal.html?v=20261218-9004', 'VUNO Med - Chest X-ray Evidence Brief 내부용'], 9004: ['brief/9004.html?v=20261221-public', 'VUNO Med - Chest X-ray Evidence Brief'], '256i': ['brief/256-internal.html?v=20261218-256', 'AVIEW LCS Evidence Brief 내부용'], 256: ['brief/256.html?v=20261221-public', 'AVIEW LCS Evidence Brief'], '236i': ['brief/236-internal.html?v=20261218-236', 'AVIEW CAC Evidence Brief 내부용'], 236: ['brief/236.html?v=20261221-public', 'AVIEW CAC Evidence Brief'], '293i': ['brief/293-internal.html?v=20261218-293', 'CadAI-B for Breast Evidence Brief 내부용'], 293: ['brief/293.html?v=20261221-public', 'CadAI-B for Breast Evidence Brief'], '936i': ['brief/936-internal.html?v=20261218-936', 'Heuron AD Evidence Brief 내부용'], 936: ['brief/936.html?v=20261221-public', 'Heuron AD Evidence Brief'], '309i': ['brief/309-internal.html?v=20261218-309', 'SmartECG-AFrisk Evidence Brief 내부용'], 309: ['brief/309.html?v=20261221-public', 'SmartECG-AFrisk Evidence Brief'], '686i': ['brief/686-internal.html?v=20261218-686', 'XAIMED Retina AI DL-FAS Evidence Brief 내부용'], 686: ['brief/686.html?v=20261221-public', 'XAIMED Retina AI DL-FAS Evidence Brief'], '137i': ['brief/137-internal.html?v=20261218-137', 'Medical Insight + BA Evidence Brief 내부용'], 137: ['brief/137.html?v=20261221-public', 'Medical Insight + BA Evidence Brief'], '456i': ['brief/456-internal.html?v=20261218-456', 'Medical Insight+ BI Evidence Brief 내부용'], 456: ['brief/456.html?v=20261221-public', 'Medical Insight+ BI Evidence Brief'], '893i': ['brief/893-internal.html?v=20261218-893', 'MaiT-View Evidence Brief 내부용'], 893: ['brief/893.html?v=20261221-public', 'MaiT-View Evidence Brief'], '656i': ['brief/656-internal.html?v=20261218-656', 'ANRISK Evidence Brief 내부용'], 656: ['brief/656.html?v=20261221-public', 'ANRISK Evidence Brief'], '941i': ['brief/941-internal.html?v=20261218-941', 'Wisky Evidence Brief 내부용'], 941: ['brief/941.html?v=20261221-public', 'Wisky Evidence Brief'], '531i': ['brief/531-internal.html?v=20261218-531', '닥터아이 X-EYE Evidence Brief 내부용'], 531: ['brief/531.html?v=20261221-public', '닥터아이 X-EYE Evidence Brief'], '653i': ['brief/653-internal.html?v=20261218-653', 'SmartECG-CV Risk Evidence Brief 내부용'], 653: ['brief/653.html?v=20261221-public', 'SmartECG-CV Risk Evidence Brief'], '1i': ['brief/1-internal.html?v=20261218-1', 'SmartECG-EF Evidence Brief 내부용'], 1: ['brief/1.html?v=20261221-public', 'SmartECG-EF Evidence Brief'], '536i': ['brief/536-internal.html?v=20261218-536', 'Pine-DXC Evidence Brief 내부용'], 536: ['brief/536.html?v=20261221-public', 'Pine-DXC Evidence Brief'], '655i': ['brief/655-internal.html?v=20261218-655', 'Selvy Checkup Evidence Brief 내부용'], 655: ['brief/655.html?v=20261221-public', 'Selvy Checkup Evidence Brief'], '9003i': ['brief/9003-internal.html?v=20261218-9003', 'The A F&A Evidence Brief 내부용'], 9003: ['brief/9003.html?v=20261221-public', 'The A F&A Evidence Brief'], '9002i': ['brief/9002-internal.html?v=20261218-9002', 'The A TELE & EOS Evidence Brief 내부용'], 9002: ['brief/9002.html?v=20261221-public', 'The A TELE & EOS Evidence Brief'], '508i': ['brief/508-internal.html?v=20261218-508', 'mai:BoneAge Evidence Brief 내부용'], 508: ['brief/508.html?v=20261221-public', 'mai:BoneAge Evidence Brief'] };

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
