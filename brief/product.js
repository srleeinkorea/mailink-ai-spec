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
      entry.page && !item.doi && item.hta?.page === entry.page
    ));
    const highlight = (product.evidence.highlights || []).find(item =>
      entry.doi && doiOf(item.doi) === doiOf(entry.doi));
    const patches = (typeof BRIEF_VERIFIED !== 'undefined' && BRIEF_VERIFIED[product.id]?.entries) || {};
    const patch = patches[doiOf(entry.doi)] || patches[entry.title] || patches[String(entry.page ?? '')] || patches[entry.study] || {};
    const record = { ...study, ...entry, ...patch };
    record.kind ||= '동료심사 논문';
    record.url = entry.url || (record.doi ? 'https://doi.org/' + record.doi : study?.url);
    record.meaning ||= highlight?.m;
    record.designLabel ||= ({
      META: '체계적 고찰 또는 메타분석',
      RCT: '무작위 배정 연구',
      PRO: '전향 연구',
      RET: '후향·검증 연구'
    })[study?.design_type];
    return record;
  });
}

function productImage(product, showCaption = true) {
  const image = product.image || {};
  if (!image.file) return '';
  const src = new URL('../img/' + image.file, location.href);
  return `<figure><img src="${esc(src.href)}" alt="${esc(product.product)} 제품 화면">
    ${showCaption ? `<figcaption>${image.is_mock ? '시연용 데이터 · ' : ''}${esc(image.caption)}${image.source ? ' · ' + esc(image.source) : ''}</figcaption>` : ''}</figure>`;
}

/* 논문 슬라이드 그림: 허락받은 원본(study.fig) → 공개 라이선스 원본(study.figLabel) → 공개 수치로 다시 그린 도표 */
function paperFigure(product, study, registries) {
  const [figures, redraws] = registries || [{}, {}];
  if (study.fig?.img) {
    const src = new URL('../' + study.fig.img, location.href).href;
    return `<figure class="paper-figure"><a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(study.fig.alt || study.fig.caption || '')}" loading="lazy" onerror="this.closest('figure').remove()"></a>
      <figcaption>${esc(study.fig.caption || '')}${study.fig.credit ? ' · ' + esc(study.fig.credit) : ''}</figcaption></figure>`;
  }
  const doi = String(study.doi || '').toLowerCase();
  const key = doi || study.redrawKey;
  if (!key) return '';
  const work = figures[doi];
  const license = String(work?.license_xml || work?.license || '').toLowerCase();
  const pick = study.figLabel && /^(cc by(?: 4\.0)?|cc0)$/.test(license) &&
    work?.figs?.find(item => item.label === study.figLabel && /^https:\/\//.test(item.img || ''));
  if (pick) {
    return `<figure class="paper-figure"><a href="${esc(pick.img)}" target="_blank" rel="noopener"><img src="${esc(pick.img)}" alt="${esc([pick.label, pick.title].filter(Boolean).join(' '))}" loading="lazy"></a>
      <figcaption>${esc([pick.label, pick.title].filter(Boolean).join(' '))} · ${esc(license.toUpperCase())} · ${sourceLink(work.url || study.url, '논문 원문')}</figcaption></figure>`;
  }
  const drawing = redraws[product.id + '|' + key] || redraws[key];
  if (!drawing?.charts?.length) return '';
  return `<div class="paper-figure paper-chart">${drawing.charts.slice(0, 2).map(chart => renderEvidenceChart(chart, esc)).join('')}
    <p>원문 그림 아님 · ${esc(drawing.src || '공개 논문')} 수치로 다시 그림 · ${sourceLink(study.url, '원문 그림 보기')}</p></div>`;
}

function buildSlides(product, studies, official, visuals) {
  const content = BRIEF_EVIDENCE[product.id] || {};
  const review = BRIEF_REVIEW[product.id];
  const ev = product.evidence;
  const reg = product.regulatory;
  const tech = product.technical;
  const general = product.general;
  const image = productImage(product, String(product.id) !== '820');
  const row = (heading, value) => value ? `<dt>${heading}</dt><dd>${esc(value)}</dd>` : '';
  const state = '대표 근거 자료 ' + studies.length + '건';
  const source = study => sourceLink(study.url, study.doi ? '논문 확인' : '자료 원문');
  const heading = (label, title) => `<header><p class="eyebrow">${label}</p><h2>${esc(title)}</h2></header>`;
  const listed = (title, content) => ({ title, body: content, style: '' });

  const clinical = CLINICAL_BRIEFS[product.id] && { ...CLINICAL_BRIEFS[product.id], ...((typeof BRIEF_VERIFIED !== 'undefined' && BRIEF_VERIFIED[product.id]?.clinical) || {}) };
  const title = clinical?.title || content.coverTitle;
  const tags = (clinical?.tags || content.coverTags)?.map(tag => `<li>${esc(tag)}</li>`).join('');
  const summaryTitle = clinical?.heading || content.summaryTitle;
  const slides = [{
    title: 'Brief', style: 'cover', body: `<div class="cover-copy">
      <p class="eyebrow">Evidence Brief${internal ? ' · 내부 검토용' : ''}</p>
      ${title ? `<p class="cover-product">${esc(product.product)}</p>` : ''}
      <h1>${esc(title || product.product)}</h1>
      ${clinical ? '' : `<p class="cover-lead">${esc(content.topline || review?.scope || general.summary_line || general.task)}</p>`}
      ${tags ? `<ul class="cover-tags" aria-label="주요 기능">${tags}</ul>` : ''}
      ${clinical ? '' : `<div class="metrics">${studies.slice(0, 2).filter(s => s.metric).map(s =>
        `<div><strong>${esc(s.metric)}</strong><span>${esc(s.label)}</span><small>${esc(s.kind)}</small></div>`).join('')}</div>`}
      <p class="cover-state">${esc(clinical ? product.vendor : state + ' · ' + product.vendor)}</p></div>${image}`
  }, listed('근거 요약', `${heading('Evidence summary', summaryTitle || '대표 근거 요약')}
    ${clinical ? `<p class="clinical-context">${esc(clinical.context)}</p>` : summaryTitle ? '' : `<p class="study-state">${esc(state)}</p>`}
    <table><thead><tr><th>연구·자료</th><th>평가 대상</th><th>주요 결과</th></tr></thead>
    <tbody>${studies.map(s => `<tr><td><b>${esc(s.venue || s.kind)} ${esc(s.year)}</b><small>${esc(s.kind)} · ${source(s)}</small></td>
    <td>${esc(s.n || '공개 규모 미확인')}${s.version ? `<small>${esc(s.version)}</small>` : ''}</td>
    <td>${esc(s.summaryFinding || [s.metric, s.label].filter(Boolean).join(' · ') || s.result)}</td></tr>`).join('')}</tbody></table>
    <footer>${esc(clinical?.limit || content.summaryNote || '연구마다 평가 대상, 지표와 비교 기준이 다릅니다.')}</footer>`),
  listed('기능·허가 범위', `<header><h2>제품 기능과 허가 범위</h2></header>
    <dl class="evidence-facts">${row('허가 사용 목적', reg.intended_use)}
    ${row('입력', general.input_data)}${row('출력', tech.output)}
    ${row('제조사 안내 기능', tech.key_features?.join(' · '))}
    ${row('국내 품목 정보', reg.mfds || reg.kr_status)}</dl>
    <footer>${official}</footer>`)
  ];

  if (product.id === '493') slides.push(...ichFigureSlides(image, sourceLink));
  slides.splice(2, 0, ...briefVisualSlides(product, studies, visuals, esc, sourceLink));

  studies.forEach((study, number) => { const figure = paperFigure(product, study, visuals); slides.push({
    title: study.doi && !study.kind.startsWith('배경') ? '논문 ' + (number + 1) : '자료 ' + (number + 1),
    style: 'paper' + (figure ? ' has-figure' : ''),
    body: `<aside class="paper-rail"><p class="eyebrow">${esc(study.kind)}</p>
      ${study.metric ? `<strong class="paper-metric">${esc(study.metric)}</strong>` : ''}
      <p>${esc(study.label)}</p>
      <div class="citation"><b>${esc(study.venue || study.kind)} ${esc(study.year)}</b>
        <p>${esc(study.title)}</p>${source(study)}
        ${study.extra ? sourceLink(study.extra[1], study.extra[0]) : ''}</div></aside>
      <div class="paper-body"><h2>${esc(study.label || study.title)}</h2>
        <div class="paper-cols"><div class="paper-text">
        <dl>${row('연구 설계', study.designLabel)}${row('평가 대상', study.n || '공개 규모 미확인')}${row('연구 모델', study.version)}</dl>
        <section><h3>주요 결과</h3><p>${esc(study.result)}</p></section>
        ${study.meaning ? `<section class="meaning"><h3>임상적 의미</h3><p>${esc(study.meaning)}</p></section>` : ''}
        <section class="limitations"><h3>한계 · 해석 시 고려</h3><p>${esc(study.limit)}</p></section>
        ${internal && study.verifiedAt ? `<p class="verify-note${study.verified ? '' : ' warn'}">원문 대조 ${esc(study.verifiedAt)} · ${study.verified ? '수치·설계·제품명 확인' : '일부 미확인 — 제품 귀속·본문 수치를 원문에서 다시 확인 필요'}</p>` : ''}</div>${figure}</div></div>`
  }); });

  for (const section of content.sections || []) {
    if (section.internal && !internal) continue;
    const facts = section.facts
      ? `<dl class="evidence-facts">${section.facts.map(([label, value]) => row(esc(label), value)).join('')}</dl>` : '';
    const table = section.columns ? `<table><thead><tr>${section.columns.map(label =>
      `<th scope="col">${esc(label)}</th>`).join('')}</tr></thead><tbody>${section.rows.map(([label, ...values]) =>
      `<tr><th scope="row">${esc(label)}</th>${values.map(value => `<td>${esc(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
    const links = section.links.map(([label, url]) => sourceLink(url, label)).join(' · ');
    slides.push(listed(section.title, `<header><h2>${esc(section.heading)}</h2></header>${facts}${table}<footer>${links}</footer>`));
  }

  if (review) {
    const evidenceLinks = studies.slice(0, 2).map(source).filter(Boolean).join(' · ');
    slides.push(listed('임상적 의의', `<header><h2>임상적 의미와 적용 범위</h2></header>
      <dl class="evidence-facts">${row('설명할 수 있는 기능', review.scope)}
      ${row('연구 결과의 의미', review.use)}</dl>
      <footer>${[official, evidenceLinks].filter(Boolean).join(' · ')}</footer>`));
    if (internal) {
      slides.push(listed('대외 응대 Q&A', `<header><h2>제품 문의에 답하기</h2></header>
        <dl class="evidence-facts">${row('질문', review.question)}
        ${row('답변', review.answer)}</dl>
        <footer>${[official, evidenceLinks].filter(Boolean).join(' · ')}</footer>`));
    }
  }

  if (internal) {
    const reimbursement = reg.reimb;
    const permitDocument = reg.mfds_documents?.documents?.find(document => document.result_page);
    slides.push(listed('검토 메모', `${heading('Internal review', '제품 버전과 추가 확인 항목')}
      <dl class="evidence-facts">${row('연동 버전', ev.current_version || '확인 필요')}
      ${row('연구 모델과 비교', ev.version_note || '논문의 연구 모델과 허가·연동 버전 대조')}
      ${row('허가 성능 기준', permitDocument?.result || tech.limits?.mfds_perf || '허가 문서의 기준 확인 필요')}
      ${row('신의료기술·급여 자료', [reimbursement?.type, reimbursement?.period].filter(Boolean).join(' · '))}
      ${row('추가 확인', reimbursement?.note)}</dl>
      <footer>${[
        permitDocument && sourceLink(permitDocument.file + '#page=' + permitDocument.result_page, '식약처 공개 허가사항'),
        sourceLink(reimbursement?.url, '고시·평가 자료')
      ].filter(Boolean).join(' · ')}</footer>`));
  }

  slides.push(listed('원문', `${heading('References', '참고문헌과 원문')}
    <ol class="references">${studies.map(study => `<li><b>${esc(study.title)}</b>
      <div>${esc([study.kind, study.venue, study.year].filter(Boolean).join(' · '))}</div>
      ${source(study)}${study.extra ? ' · ' + sourceLink(study.extra[1], study.extra[0]) : ''}</li>`).join('')}</ol>
    <footer><a href="../#/p/${encodeURIComponent(product.id)}" target="_blank" rel="noopener">제품 상세의 전체 근거 ↗</a>${official ? ' · ' + official : ''}</footer>`));
  return slides;
}

async function mount(product) {
  const studies = studyEntries(product);
  const title = product.product + ' Evidence Brief' + (internal ? ' · 내부용' : '');
  document.title = title;
  brief.setAttribute('aria-label', title);
  document.querySelector('#brief-title').textContent = title;
  page.innerHTML = `<p><a href="../#/p/${encodeURIComponent(product.id)}">마이링크 연동 AI ↗</a></p>
    <h1>${esc(product.product)}</h1><p>${esc(BRIEF_EVIDENCE[product.id]?.topline || BRIEF_REVIEW[product.id]?.scope || product.general.summary_line || product.general.task)}</p>
    <button type="button" id="open-brief">브리핑 열기</button>`;
  const official = sourceLink(product.technical.key_features_source?.url || product.general.vendor_url, '제조사 제품 자료');
  const detailedBrief = DETAILED_BRIEF[product.id];
  if (detailedBrief) {
    const link = brief.querySelector('#detailed-brief');
    link.href = internal ? detailedBrief.internal : detailedBrief.public;
    link.hidden = false;
  }
  const slides = buildSlides(product, studies, official, await BRIEF_VISUALS);
  stage.innerHTML = slides.map((slide, index) =>
    `<article class="slide ${slide.style}" aria-label="${index + 1} / ${slides.length} ${slide.title}" hidden>
      ${slide.body}<span class="page-number">${index + 1} / ${slides.length}</span></article>`).join('');
  tabs.innerHTML = slides.map((slide, index) =>
    `<button type="button" data-slide="${index}" aria-label="${index + 1}장 ${slide.title}">${slide.title}</button>`).join('');

  let current = 0;
  const previousButton = brief.querySelector('[data-action="prev"]');
  const nextButton = brief.querySelector('[data-action="next"]');
  function go(index) {
    current = Math.max(0, Math.min(index, slides.length - 1));
    const focused = document.activeElement;
    const atStart = current === 0;
    const atEnd = current === slides.length - 1;
    [...stage.children].forEach((slide, number) => { slide.hidden = number !== current; });
    [...tabs.children].forEach((tab, number) => tab.setAttribute('aria-current', String(number === current)));
    if (tabs.contains(focused) || (atStart && focused === previousButton) || (atEnd && focused === nextButton)) {
      tabs.children[current].focus({ preventScroll: true });
    }
    tabs.children[current].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    previousButton.disabled = atStart;
    nextButton.disabled = atEnd;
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
