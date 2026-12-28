/* 원문 그림·그래프가 들어간 전용 브리프가 있는 제품은 전용 파일을 연다. 나머지는 brief/product.html 공통 브리프 */
const KT_BRIEF = { '493i': ['brief/493-internal.html?v=20261228-name', 'Medical Insight-ICH 사내용 BRIEF'], 493: ['brief/493.html?v=20261228-name', 'Medical Insight-ICH 외부용 BRIEF'], '820i': ['brief/820-internal.html?v=20261228-name', 'Heuron PD 사내용 BRIEF'], 820: ['brief/820.html?v=20261228-name', 'Heuron PD 외부용 BRIEF'], '854i': ['brief/854-internal.html?v=20261228-name', 'Lunit INSIGHT MMG 사내용 BRIEF'], 854: ['brief/854.html?v=20261228-name', 'Lunit INSIGHT MMG 외부용 BRIEF'], '9001i': ['brief/9001-internal.html?v=20261228-name', 'Lunit INSIGHT DBT 사내용 BRIEF'], 9001: ['brief/9001.html?v=20261228-name', 'Lunit INSIGHT DBT 외부용 BRIEF'], '768i': ['brief/768-internal.html?v=20261228-name', 'Lunit INSIGHT CXR 사내용 BRIEF'], 768: ['brief/768.html?v=20261228-name', 'Lunit INSIGHT CXR 외부용 BRIEF'], '9004i': ['brief/9004-internal.html?v=20261228-name', 'VUNO Med - Chest X-ray 사내용 BRIEF'], 9004: ['brief/9004.html?v=20261228-name', 'VUNO Med - Chest X-ray 외부용 BRIEF'], '256i': ['brief/256-internal.html?v=20261228-name', 'AVIEW LCS 사내용 BRIEF'], 256: ['brief/256.html?v=20261228-name', 'AVIEW LCS 외부용 BRIEF'], '236i': ['brief/236-internal.html?v=20261228-name', 'AVIEW CAC 사내용 BRIEF'], 236: ['brief/236.html?v=20261228-name', 'AVIEW CAC 외부용 BRIEF'], '293i': ['brief/293-internal.html?v=20261228-name', 'CadAI-B for Breast 사내용 BRIEF'], 293: ['brief/293.html?v=20261228-name', 'CadAI-B for Breast 외부용 BRIEF'], '936i': ['brief/936-internal.html?v=20261228-name', 'Heuron AD 사내용 BRIEF'], 936: ['brief/936.html?v=20261228-name', 'Heuron AD 외부용 BRIEF'], '309i': ['brief/309-internal.html?v=20261228-name', 'SmartECG-AFrisk 사내용 BRIEF'], 309: ['brief/309.html?v=20261228-name', 'SmartECG-AFrisk 외부용 BRIEF'], '686i': ['brief/686-internal.html?v=20261228-name', 'XAIMED Retina AI DL-FAS 사내용 BRIEF'], 686: ['brief/686.html?v=20261228-name', 'XAIMED Retina AI DL-FAS 외부용 BRIEF'], '137i': ['brief/137-internal.html?v=20261228-name', 'Medical Insight + BA 사내용 BRIEF'], 137: ['brief/137.html?v=20261228-name', 'Medical Insight + BA 외부용 BRIEF'], '456i': ['brief/456-internal.html?v=20261228-name', 'Medical Insight+ BI 사내용 BRIEF'], 456: ['brief/456.html?v=20261228-name', 'Medical Insight+ BI 외부용 BRIEF'], '893i': ['brief/893-internal.html?v=20261228-name', 'MaiT-View 사내용 BRIEF'], 893: ['brief/893.html?v=20261228-name', 'MaiT-View 외부용 BRIEF'], '656i': ['brief/656-internal.html?v=20261228-name', 'ANRISK 사내용 BRIEF'], 656: ['brief/656.html?v=20261228-name', 'ANRISK 외부용 BRIEF'], '941i': ['brief/941-internal.html?v=20261228-name', 'Wisky 사내용 BRIEF'], 941: ['brief/941.html?v=20261228-name', 'Wisky 외부용 BRIEF'], '531i': ['brief/531-internal.html?v=20261228-name', '닥터아이 X-EYE 사내용 BRIEF'], 531: ['brief/531.html?v=20261228-name', '닥터아이 X-EYE 외부용 BRIEF'], '653i': ['brief/653-internal.html?v=20261228-name', 'SmartECG-CV Risk 사내용 BRIEF'], 653: ['brief/653.html?v=20261228-name', 'SmartECG-CV Risk 외부용 BRIEF'], '1i': ['brief/1-internal.html?v=20261228-name', 'SmartECG-EF 사내용 BRIEF'], 1: ['brief/1.html?v=20261228-name', 'SmartECG-EF 외부용 BRIEF'], '536i': ['brief/536-internal.html?v=20261228-name', 'Pine-DXC 사내용 BRIEF'], 536: ['brief/536.html?v=20261228-name', 'Pine-DXC 외부용 BRIEF'], '655i': ['brief/655-internal.html?v=20261228-name', 'Selvy Checkup 사내용 BRIEF'], 655: ['brief/655.html?v=20261228-name', 'Selvy Checkup 외부용 BRIEF'], '9003i': ['brief/9003-internal.html?v=20261228-name', 'The A F&A 사내용 BRIEF'], 9003: ['brief/9003.html?v=20261228-name', 'The A F&A 외부용 BRIEF'], '9002i': ['brief/9002-internal.html?v=20261228-name', 'The A TELE & EOS 사내용 BRIEF'], 9002: ['brief/9002.html?v=20261228-name', 'The A TELE & EOS 외부용 BRIEF'], '508i': ['brief/508-internal.html?v=20261228-name', 'mai:BoneAge 사내용 BRIEF'], 508: ['brief/508.html?v=20261228-name', 'mai:BoneAge 외부용 BRIEF'] };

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
    const title = product.product + (internal ? ' 사내용 BRIEF' : ' 외부용 BRIEF');
    openBrief('brief/product.html?' + query, title);
  });
})();
