const params = new URLSearchParams(location.search);
const internal = params.get('view') === 'internal';
const brief = document.querySelector('#brief');
const stage = brief.querySelector('.stage');
const viewport = brief.querySelector('.viewport');
const tabs = brief.querySelector('.tabs');
const page = document.querySelector('#product');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

function sourceLink(url, text) {
  if (!url) return '';
  const target = new URL(url, new URL('../', location.href));
  if (!['http:', 'https:'].includes(target.protocol)) return '';
  return `<a href="${esc(target.href)}" target="_blank" rel="noopener">${esc(text)} ↗</a>`;
}

function studyEntries(product) {
  const { entries } = BRIEF_EVIDENCE[product.id] || { entries: [] };
  const studies = product.evidence.studies || [];
  const doiOf = value => String(value ?? '').toLowerCase();
  return entries.map(entry => {
    const study = studies.find(item => (
      entry.doi && doiOf(item.doi) === doiOf(entry.doi) ||
      entry.study && item.knowledge_ids?.study_id === entry.study ||
      entry.page && item.hta?.page === entry.page
    ));
    const highlight = (product.evidence.highlights || []).find(item =>
      entry.doi && doiOf(item.doi) === doiOf(entry.doi));
    const record = { ...study, ...entry };
    record.kind ||= '동료심사 논문';
    record.url = entry.url || (record.doi ? 'https://doi.org/' + record.doi : study?.url);
    record.meaning = highlight?.m;
    record.designLabel ||= ({
      META: '체계적 고찰 또는 메타분석',
      RCT: '무작위 배정 연구',
      PRO: '전향 연구',
      RET: '후향·검증 연구'
    })[study?.design_type];
    return record;
  });
}

function productImage(product) {
  const image = product.image || {};
  if (!image.file) return '';
  const src = new URL('../img/' + image.file, location.href);
  return `<figure><img src="${esc(src.href)}" alt="${esc(product.product)} 제품 화면">
    <figcaption>${image.is_mock ? '시연용 데이터 · ' : ''}${esc(image.caption)}${image.source ? ' · ' + esc(image.source) : ''}</figcaption></figure>`;
}

function buildSlides(product, studies, official) {
  const ev = product.evidence;
  const reg = product.regulatory;
  const tech = product.technical;
  const general = product.general;
  const image = productImage(product);
  const row = (heading, value) => value ? `<dt>${heading}</dt><dd>${esc(value)}</dd>` : '';
  const direct = studies.filter(study => study.kind.startsWith('동료심사 논문') || study.kind === 'AAAI 학술대회 논문');
  const state = direct.length
    ? '제품 관련 연구 ' + direct.length + '건'
    : '제품을 직접 평가한 동료심사 논문 미확인';
  const source = study => sourceLink(study.url, study.doi && !study.kind.startsWith('배경') ? '논문 원문' : '자료 원문');
  const heading = (label, title) => `<header><p class="eyebrow">${label}</p><h2>${esc(title)}</h2></header>`;
  const listed = (title, content) => ({ title, body: content, style: '' });

  const slides = [{
    title: 'Brief', style: 'cover', body: `<div class="cover-copy">
      <p class="eyebrow">Evidence Brief${internal ? ' · 내부 검토용' : ''}</p>
      <h1>${esc(product.product)}</h1><p class="cover-lead">${esc(general.summary_line || general.task)}</p>
      <div class="metrics">${studies.slice(0, 2).filter(s => s.metric).map(s =>
        `<div><strong>${esc(s.metric)}</strong><span>${esc(s.label)}</span><small>${esc(s.kind)}</small></div>`).join('')}</div>
      <p class="cover-state">${esc(state)} · ${esc(product.vendor)}</p></div>${image}`
  }, listed('근거 요약', `${heading('Evidence summary', '대표 근거 요약')}
    <p class="study-state">${esc(state)}</p>
    <table><thead><tr><th>연구·자료</th><th>평가 대상</th><th>주요 결과</th></tr></thead>
    <tbody>${studies.map(s => `<tr><td><b>${esc(s.venue || s.kind)} ${esc(s.year)}</b><small>${esc(s.kind)} · ${source(s)}</small></td>
    <td>${esc(s.n || '공개 규모 미확인')}${s.version ? `<small>${esc(s.version)}</small>` : ''}</td>
    <td>${esc([s.metric, s.label].filter(Boolean).join(' · ') || s.result)}</td></tr>`).join('')}</tbody></table>
    <footer>연구마다 평가 대상, 지표와 비교 기준이 다릅니다.</footer>`),
  listed('작동 방식', `${heading('How it works', '사용 목적과 작동 방식')}
    <div class="workflow">${image}<dl>${row('사용 목적', reg.intended_use || general.task)}
    ${row('입력', general.input_data)}${row('출력', tech.output)}
    ${row('국내 허가', reg.mfds || reg.kr_status)}${row('연동 버전', ev.current_version)}</dl></div>`)
  ];

  studies.forEach((study, number) => slides.push({
    title: study.doi && !study.kind.startsWith('배경') ? '논문 ' + (number + 1) : '자료 ' + (number + 1),
    style: 'paper',
    body: `<aside class="paper-rail"><p class="eyebrow">${esc(study.kind)}</p>
      ${study.metric ? `<strong class="paper-metric">${esc(study.metric)}</strong>` : ''}
      <p>${esc(study.label)}</p>
      <div class="citation"><b>${esc(study.venue || study.kind)} ${esc(study.year)}</b>
        <p>${esc(study.title)}</p>${source(study)}
        ${study.extra ? sourceLink(study.extra[1], study.extra[0]) : ''}</div></aside>
      <div class="paper-body"><h2>${esc(study.label || study.title)}</h2>
        <dl>${row('연구 설계', study.designLabel)}${row('평가 대상', study.n || '공개 규모 미확인')}${row('연구 모델', study.version)}</dl>
        <section><h3>주요 결과</h3><p>${esc(study.result)}</p></section>
        ${study.meaning ? `<section><h3>임상적 의미</h3><p>${esc(study.meaning)}</p></section>` : ''}
        <section class="limitations"><h3>한계 · 해석 시 고려</h3><p>${esc(study.limit)}</p></section></div>`
  }));

  if (internal) {
    slides.push(listed('검토 메모', `${heading('Internal review', '제품 버전과 추가 확인 항목')}
      <dl class="internal-notes">${row('연동 버전', ev.current_version || '확인 필요')}
      ${row('연구 모델과 비교', ev.version_note || '논문의 연구 모델과 허가·연동 버전 대조')}
      ${row('학습 자료', tech.limits?.training || '학습 자료와 검증 자료의 기관·기간 및 중복 여부 확인')}
      ${row('허가 성능', tech.limits?.mfds_perf || '임상 목적, 대상군과 비교 기준을 허가 자료와 대조')}</dl>`));
  }

  slides.push(listed('원문', `${heading('References', '참고문헌과 원문')}
    <ol class="references">${studies.map(study => `<li><b>${esc(study.title)}</b>
      <div>${esc([study.kind, study.venue, study.year].filter(Boolean).join(' · '))}</div>
      ${source(study)}${study.extra ? ' · ' + sourceLink(study.extra[1], study.extra[0]) : ''}</li>`).join('')}</ol>
    <footer><a href="../#/p/${encodeURIComponent(product.id)}" target="_blank" rel="noopener">제품 상세의 전체 근거 ↗</a>${official ? ' · ' + official : ''}</footer>`));
  return slides;
}

function mount(product) {
  const studies = studyEntries(product);
  const title = product.product + ' Evidence Brief' + (internal ? ' · 내부용' : '');
  document.title = title;
  brief.setAttribute('aria-label', title);
  document.querySelector('#brief-title').textContent = title;
  page.innerHTML = `<p><a href="../#/p/${encodeURIComponent(product.id)}">마이링크 연동 AI ↗</a></p>
    <h1>${esc(product.product)}</h1><p>${esc(product.general.summary_line || product.general.task)}</p>
    <button type="button" id="open-brief">브리핑 열기</button>`;
  const official = sourceLink(product.general.vendor_url || product.image?.source_url, '제조사 제품 자료');
  const slides = buildSlides(product, studies, official);
  stage.innerHTML = slides.map((slide, index) =>
    `<article class="slide ${slide.style}" aria-label="${index + 1} / ${slides.length} ${slide.title}" hidden>
      ${slide.body}<span class="page-number">${index + 1} / ${slides.length}</span></article>`).join('');
  tabs.innerHTML = slides.map((slide, index) =>
    `<button type="button" data-slide="${index}" aria-label="${index + 1}장 ${slide.title}">${slide.title}</button>`).join('');

  let current = 0;
  function go(index) {
    current = Math.max(0, Math.min(index, slides.length - 1));
    [...stage.children].forEach((slide, number) => { slide.hidden = number !== current; });
    [...tabs.children].forEach((tab, number) => tab.setAttribute('aria-current', String(number === current)));
    brief.querySelector('[data-action="prev"]').disabled = current === 0;
    brief.querySelector('[data-action="next"]').disabled = current === slides.length - 1;
    viewport.scrollTop = 0;
  }
  const actions = {
    prev: () => go(current - 1),
    next: () => go(current + 1),
    close: () => brief.close(),
    print: () => window.print(),
    full: () => document.fullscreenElement ? document.exitFullscreen() : brief.requestFullscreen?.().catch(() => {})
  };
  brief.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.action) actions[button.dataset.action]();
    if (button?.dataset.slide !== undefined) go(Number(button.dataset.slide));
  });
  brief.addEventListener('keydown', event => {
    if (event.target.closest('a,input,textarea')) return;
    const route = { ArrowLeft: actions.prev, ArrowRight: actions.next, PageUp: actions.prev,
      PageDown: actions.next, Home: () => go(0), End: () => go(slides.length - 1) };
    if (route[event.key]) {
      event.preventDefault();
      route[event.key]();
    }
  });
  brief.addEventListener('close', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    if (parent !== window) parent.postMessage('brief-close', location.origin);
    else document.querySelector('#open-brief').focus();
  });
  new ResizeObserver(() => {
    const scale = Math.min((viewport.clientWidth - 24) / 1280, (viewport.clientHeight - 16) / 720);
    stage.style.setProperty('--scale', Math.max(scale, 0.1));
  }).observe(viewport);
  function open() {
    go(0);
    brief.showModal();
  }
  document.querySelector('#open-brief').addEventListener('click', open);
  open();
}

fetch('../products.json')
  .then(response => {
    if (!response.ok) throw new Error('Products unavailable');
    return response.json();
  })
  .then(({ products }) => {
    const product = products.find(item => item.id === params.get('product'));
    if (!product) throw new Error('Product unavailable');
    mount(product);
  })
  .catch(() => {
    page.innerHTML = '<p>제품 근거를 불러오지 못했습니다.</p><a href="../#/">제품 목록으로 돌아가기</a>';
    if (parent !== window) {
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = '닫기';
      close.onclick = () => parent.postMessage('brief-close', location.origin);
      page.append(close);
    }
  });
