/* 원문 그림·그래프가 들어간 전용 브리프가 있는 제품은 전용 파일을 연다. 나머지는 brief/product.html 공통 브리프 */
const KT_BRIEF = { '493i': ['brief/493-internal.html?v=20261229-chart', 'Medical Insight-ICH 내부 발표용'], 493: ['brief/493.html?v=20261229-chart', 'Medical Insight-ICH 외부 발표용'], '820i': ['brief/820-internal.html?v=20261229-chart', 'Heuron PD 내부 발표용'], 820: ['brief/820.html?v=20261229-chart', 'Heuron PD 외부 발표용'], '854i': ['brief/854-internal.html?v=20261229-chart', 'Lunit INSIGHT MMG 내부 발표용'], 854: ['brief/854.html?v=20261229-chart', 'Lunit INSIGHT MMG 외부 발표용'], '9001i': ['brief/9001-internal.html?v=20261229-chart', 'Lunit INSIGHT DBT 내부 발표용'], 9001: ['brief/9001.html?v=20261229-chart', 'Lunit INSIGHT DBT 외부 발표용'], '768i': ['brief/768-internal.html?v=20261229-chart', 'Lunit INSIGHT CXR 내부 발표용'], 768: ['brief/768.html?v=20261229-chart', 'Lunit INSIGHT CXR 외부 발표용'], '9004i': ['brief/9004-internal.html?v=20261229-chart', 'VUNO Med - Chest X-ray 내부 발표용'], 9004: ['brief/9004.html?v=20261229-chart', 'VUNO Med - Chest X-ray 외부 발표용'], '256i': ['brief/256-internal.html?v=20261229-chart', 'AVIEW LCS 내부 발표용'], 256: ['brief/256.html?v=20261229-chart', 'AVIEW LCS 외부 발표용'], '236i': ['brief/236-internal.html?v=20261229-chart', 'AVIEW CAC 내부 발표용'], 236: ['brief/236.html?v=20261229-chart', 'AVIEW CAC 외부 발표용'], '293i': ['brief/293-internal.html?v=20261229-chart', 'CadAI-B for Breast 내부 발표용'], 293: ['brief/293.html?v=20261229-chart', 'CadAI-B for Breast 외부 발표용'], '936i': ['brief/936-internal.html?v=20261229-chart', 'Heuron AD 내부 발표용'], 936: ['brief/936.html?v=20261229-chart', 'Heuron AD 외부 발표용'], '309i': ['brief/309-internal.html?v=20261229-chart', 'SmartECG-AFrisk 내부 발표용'], 309: ['brief/309.html?v=20261229-chart', 'SmartECG-AFrisk 외부 발표용'], '686i': ['brief/686-internal.html?v=20261229-chart', 'XAIMED Retina AI DL-FAS 내부 발표용'], 686: ['brief/686.html?v=20261229-chart', 'XAIMED Retina AI DL-FAS 외부 발표용'], '137i': ['brief/137-internal.html?v=20261229-chart', 'Medical Insight + BA 내부 발표용'], 137: ['brief/137.html?v=20261229-chart', 'Medical Insight + BA 외부 발표용'], '456i': ['brief/456-internal.html?v=20261229-chart', 'Medical Insight+ BI 내부 발표용'], 456: ['brief/456.html?v=20261229-chart', 'Medical Insight+ BI 외부 발표용'], '893i': ['brief/893-internal.html?v=20261229-chart', 'MaiT-View 내부 발표용'], 893: ['brief/893.html?v=20261229-chart', 'MaiT-View 외부 발표용'], '656i': ['brief/656-internal.html?v=20261229-chart', 'ANRISK 내부 발표용'], 656: ['brief/656.html?v=20261229-chart', 'ANRISK 외부 발표용'], '941i': ['brief/941-internal.html?v=20261229-chart', 'Wisky 내부 발표용'], 941: ['brief/941.html?v=20261229-chart', 'Wisky 외부 발표용'], '531i': ['brief/531-internal.html?v=20261229-chart', '닥터아이 X-EYE 내부 발표용'], 531: ['brief/531.html?v=20261229-chart', '닥터아이 X-EYE 외부 발표용'], '653i': ['brief/653-internal.html?v=20261229-chart', 'SmartECG-CV Risk 내부 발표용'], 653: ['brief/653.html?v=20261229-chart', 'SmartECG-CV Risk 외부 발표용'], '1i': ['brief/1-internal.html?v=20261229-chart', 'SmartECG-EF 내부 발표용'], 1: ['brief/1.html?v=20261229-chart', 'SmartECG-EF 외부 발표용'], '536i': ['brief/536-internal.html?v=20261229-chart', 'Pine-DXC 내부 발표용'], 536: ['brief/536.html?v=20261229-chart', 'Pine-DXC 외부 발표용'], '655i': ['brief/655-internal.html?v=20261229-chart', 'Selvy Checkup 내부 발표용'], 655: ['brief/655.html?v=20261229-chart', 'Selvy Checkup 외부 발표용'], '9003i': ['brief/9003-internal.html?v=20261229-chart', 'The A F&A 내부 발표용'], 9003: ['brief/9003.html?v=20261229-chart', 'The A F&A 외부 발표용'], '9002i': ['brief/9002-internal.html?v=20261229-chart', 'The A TELE & EOS 내부 발표용'], 9002: ['brief/9002.html?v=20261229-chart', 'The A TELE & EOS 외부 발표용'], '508i': ['brief/508-internal.html?v=20261229-chart', 'mai:BoneAge 내부 발표용'], 508: ['brief/508.html?v=20261229-chart', 'mai:BoneAge 외부 발표용'] };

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
    const title = product.product + (internal ? ' 내부 발표용' : ' 외부 발표용');
    openBrief('brief/product.html?' + query, title);
  });
})();
