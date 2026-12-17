/* 제품 근거 요약과 전용 Evidence Brief 뷰어 */
const KT_BRIEF = { '493i': ['brief/493-internal.html?v=20261217-1', 'Medical Insight-ICH Evidence Brief 내부용'], 493: ['brief/493.html?v=20261217-1', 'Medical Insight-ICH Evidence Brief'], '508i': ['brief/508-internal.html?v=20261217-2', 'mai:BoneAge Evidence Brief 내부용'], 508: ['brief/508.html?v=20261217-2', 'mai:BoneAge Evidence Brief'], '768i': ['brief/768-internal.html?v=20261217-1', 'Lunit INSIGHT CXR Evidence Brief 내부용'], 768: ['brief/768.html?v=20261217-2', 'Lunit INSIGHT CXR Evidence Brief'] }; // 단독 HTML (외부용)
(function () {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const br = s => e(s).replace(/\n/g, '<br>');
  const W = 1280, H = 720;

  /* 도표: 논문 수치로 새로 그린 막대 (원문 그림 미사용) */
  function bars(c) {
    const x = v => Math.max(0.5, v / c.max * 100);
    return `<div class="dk-bars">${c.bars.map(b => `<div class="dk-br${b.hi ? ' hi' : ''}"><span class="dk-bl">${e(b.l)}</span><div class="dk-bt"><i style="width:${x(b.v).toFixed(2)}%"></i>${b.ci ? `<u style="left:${x(b.ci[0]).toFixed(2)}%;width:${(x(b.ci[1]) - x(b.ci[0])).toFixed(2)}%"></u>` : ''}</div><span class="dk-bv"><b>${e(b.t)}</b>${b.ci ? `<small>${e(b.ci[0])}–${e(b.ci[1])}</small>` : b.sub ? `<small>${e(b.sub)}</small>` : ''}</span></div>`).join('')}</div>`;
  }
  function groups(c) {
    const x = v => Math.max(0.5, v / c.max * 100), u = c.unit === '%' ? '%' : c.unit === '초' ? '초' : '';
    return `<div class="dk-lg"><span><i class="a"></i>${e(c.legend[0])}</span><span><i class="b"></i>${e(c.legend[1])}</span></div><div class="dk-grp">${c.groups.map(g => `<div class="dk-g"><p class="dk-gl">${e(g.l)}<small>${e(g.p || '')}</small></p>${[['a', g.a], ['b', g.b]].map(([k, v]) => `<div class="dk-br ${k}"><div class="dk-bt"><i style="width:${x(v).toFixed(2)}%"></i></div><span class="dk-bv"><b>${e(v.toFixed(1))}${u}</b></span></div>`).join('')}</div>`).join('')}</div>`;
  }
  const chart = c => `<div class="dk-chart"><p class="dk-ct">${e(c.title)}</p>${c.kind === 'groups' ? groups(c) : bars(c)}${c.foot ? `<p class="dk-cf">${e(c.foot)}</p>` : ''}</div>`;
  const tbl = t => t ? `<table class="dk-tb"><thead><tr>${t.head.map(h => `<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(x => `<td>${e(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  const dl = L => `<dl class="dk-dl">${L.map(([k, v]) => `<dt>${e(k)}</dt><dd>${br(v)}</dd>`).join('')}</dl>`;
  const ul = L => `<ul>${L.map(x => `<li>${e(x)}</li>`).join('')}</ul>`;

  function productDeck(p, internal) {
    const ev = p.evidence, reg = p.regulatory, tech = p.technical, perf = tech.perf || {};
    const papers = ktPapers(p), other = ktOther(p);
    const title = p.product + (internal ? ' Evidence Brief · 내부용' : ' Evidence Brief');
    const evidenceCount = '동료심사 논문 ' + papers.length + '편 · 기타 자료 ' + other.length + '건';
    const facts = (heading, rows, source = '', url = '', callout = '') => ({
      type: 'facts', eyebrow: p.product, title: heading, rows, source, url, callout
    });
    const slides = [{
      type: 'cover', eyebrow: internal ? 'Evidence Brief · 내부 검토용' : 'Evidence Brief',
      title: p.product, subtitle: [p.category, p.general.input_data].filter(Boolean).join(' · '),
      facts: [['제조사', p.vendor], ['근거 수준', lvOf(p) + ' · 사이트 자체 분류'], ['등록 근거', evidenceCount]],
      note: '제품 상세에 등록된 근거를 요약했습니다.'
    }, facts('제품 개요', [
      ['사용 목적', reg.intended_use || p.general.summary_line || p.general.task || '확인 필요'],
      ['입력', p.general.input_data || '확인 필요'],
      ['국내 인허가', reg.mfds || reg.kr_status || '확인 필요']
    ], reg.intended_use_src)];

    // Keep each reported metric paired with its own study population and source.
    const byReference = new Map();
    for (const tile of perf.tiles || []) {
      const number = tile.r || 1;
      if (!byReference.has(number)) byReference.set(number, []);
      byReference.get(number).push([tile.k, tile.v]);
    }
    for (const [number, rows] of byReference) {
      const ref = perf.refs?.[number - 1] || {};
      slides.push(facts('성능 지표', [...rows, ['평가 조건', ref.t || '확인 필요']], ref.src, ref.url));
    }
    if (!byReference.size) {
      slides.push(facts('공개 성능 근거', [
        ['대표 지표', '공개 성능 수치 미확인'],
        ['등록 근거', evidenceCount]
      ], '', '', perf.none || ev.headline || ''));
    }

    const selected = ktTop3(p).map(x => x.s).filter(Boolean);
    const related = [...new Set([...selected, ...papers, ...other])].slice(0, 3);
    for (const study of related) {
      const rows = [['자료명', study.title], ['자료 유형', ktSourceLabel(study)]];
      if (study.design_type) rows.push(['연구 설계', ktDesign(study)]);
      if (study.n) rows.push(['평가 대상', study.n]);
      if (study.result) rows.push(['주요 결과', study.result]);
      const source = [study.venue, study.year, study.doi ? 'DOI ' + study.doi : ''].filter(Boolean).join(' · ');
      slides.push(facts('등록 근거', rows, source, study.doi ? 'https://doi.org/' + study.doi : study.url));
    }

    if (internal) {
      slides.push(facts('제품 버전 및 검토 항목', [
        ['maiLink 연동 버전', ev.current_version || '확인 필요'],
        ['버전 참고', ev.version_note || '상세 페이지에서 연구 대상 모델과 연동 버전 대조'],
        ['학습 데이터', tech.limits?.training || '상세 페이지에서 학습 데이터의 출처와 적용 범위 확인'],
        ['허가 성능 자료', tech.limits?.mfds_perf || '상세 페이지에서 허가자료 및 연구별 평가 조건 확인']
      ], '', '', perf.note || ''));
    }
    return { title, slides };
  }

  function slide(s, i, D) {
    const N = D.slides.length, foot = `<footer><span>${e(D.title)}${D.asof ? ' · 기준일 ' + e(D.asof) : ''}</span><span>${i + 1} / ${N}</span></footer>`;
    const head = (eb, t) => `<p class="dk-eb">${eb}</p><h2>${e(t)}</h2>`;
    if (s.type === 'cover') return `<section class="dk-s dk-cover"><div><p class="dk-eb">${e(s.eyebrow)}</p><h1>${e(s.title)}</h1><p class="dk-sub">${br(s.subtitle)}</p></div>${dl(s.facts)}<p class="dk-note">${e(s.note)}</p>${foot}</section>`;
    if (s.type === 'facts') {
      const source = /^https?:\/\//i.test(s.url || '')
        ? `<a href="${e(s.url)}" target="_blank" rel="noopener">${e(s.source || '원문 보기')} ↗</a>`
        : e(s.source);
      return `<section class="dk-s dk-facts">${head(e(s.eyebrow), s.title)}${dl(s.rows)}${s.callout ? `<p class="dk-call">${e(s.callout)}</p>` : ''}${source ? `<p class="dk-src">${source}</p>` : ''}${foot}</section>`;
    }
    if (s.type === 'overview') {
      const mx = Math.max(...s.dist.bars.map(b => b[1]));
      return `<section class="dk-s dk-ov">${head(e(s.eyebrow), s.title)}<div class="dk-2"><div><p class="dk-ct">${e(s.dist.label)}</p><div class="dk-bars">${s.dist.bars.map(([l, v]) => `<div class="dk-br"><span class="dk-bl">${e(l)}</span><div class="dk-bt"><i style="width:${(v / mx * 100).toFixed(1)}%"></i></div><span class="dk-bv"><b>${v}편</b></span></div>`).join('')}</div><p class="dk-ct" style="margin-top:22px">선정 기준</p>${ul(s.criteria)}</div><div>${tbl(s.table)}</div></div>${foot}</section>`;
    }
    if (s.type === 'paper') return `<section class="dk-s dk-paper"><header>${head(`<b>논문 ${s.n}</b> · ${e(s.eyebrow)}`, s.q)}<p class="dk-km">${e(s.km)}</p></header><div class="dk-2"><div>${chart(s.chart)}${tbl(s.table)}${s.points ? ul(s.points) : ''}</div><div><h3>연구 개요</h3>${dl(s.design)}<h3>한계 · 해석 시 고려</h3>${ul(s.limits)}</div></div><div class="dk-cite"><p>${e(s.cite)} <a href="https://doi.org/${e(s.doi)}" target="_blank" rel="noopener">doi:${e(s.doi)}</a></p><p>${e(s.meta)}</p></div>${foot}</section>`;
    if (s.type === 'summary') return `<section class="dk-s dk-sum">${head(e(s.eyebrow), s.title)}<div class="dk-3">${s.cols.map(c => `<div class="${e(c.tone)}"><h3>${e(c.h)}</h3>${ul(c.items)}</div>`).join('')}</div>${s.bottom ? `<p class="dk-bot">${e(s.bottom)}</p>` : ''}${foot}</section>`;
    if (s.type === 'refs') {
      const P = D.slides.filter(x => x.type === 'paper');
      return `<section class="dk-s dk-refs">${head(e(s.eyebrow), s.title)}<ol>${P.map(p => `<li>${e(p.cite)} <a href="https://doi.org/${e(p.doi)}" target="_blank" rel="noopener">doi:${e(p.doi)}</a><small>${e(p.meta)}</small></li>`).join('')}</ol><h3>작성 기준</h3>${ul(s.notes)}${foot}</section>`;
    }
    return '';
  }

  let M = null, cur = 0, D = null;
  function fit() {
    if (!M) return;
    const st = M.querySelector('.dk-stage'), f = M.querySelector('.dk-fit'), w = st.clientWidth, h = st.clientHeight;
    const k = Math.min(w / W, h / H);
    f.style.transform = `scale(${k})`; f.style.left = `${(w - W * k) / 2}px`; f.style.top = `${(h - H * k) / 2}px`;
  }
  function go(i) {
    const S = M.querySelectorAll('.dk-s'); cur = Math.max(0, Math.min(S.length - 1, i));
    S.forEach((s, j) => s.classList.toggle('on', j === cur));
    M.querySelectorAll('.dk-dots button').forEach((b, j) => b.setAttribute('aria-current', j === cur ? 'true' : 'false'));
    M.querySelector('.dk-n').textContent = `${cur + 1} / ${S.length}`;
    M.querySelector('[data-dk="prev"]').disabled = cur === 0; M.querySelector('[data-dk="next"]').disabled = cur === S.length - 1;
  }
  function printDeck() {
    const css = new URL('deck.css?v=20261217-1', location.href).href;
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${e(D.title)}</title><link rel="stylesheet" href="${css}"><style>@page{size:13.333in 7.5in;margin:0}html,body{margin:0;background:#fff}</style></head><body class="dk-print">${D.slides.map((s, i) => slide(s, i, D)).join('')}<script>addEventListener('load',()=>setTimeout(()=>print(),300))<\/script></body></html>`);
    w.document.close();
  }
  function openBrief([src, title]) {
    const d = document.createElement('dialog'); d.className = 'dk-frame'; d.setAttribute('aria-label', title);
    const f = document.createElement('iframe'); f.src = src; f.title = title; f.allow = 'fullscreen';
    const msg = ev => { if (ev.source === f.contentWindow && ev.data === 'brief-close') d.close(); };
    const from = document.activeElement;
    addEventListener('message', msg);
    d.addEventListener('close', () => { removeEventListener('message', msg); d.remove(); document.documentElement.style.overflow = ''; from?.focus?.(); });
    d.append(f); document.body.append(d); document.documentElement.style.overflow = 'hidden'; d.showModal();
    f.addEventListener('load', () => f.contentWindow.focus());
  }
  function open(id) {
    if (Object.hasOwn(KT_BRIEF, id)) return openBrief(KT_BRIEF[id]);
    const internal = id.endsWith('i');
    const productId = internal ? id.slice(0, -1) : id;
    const product = P.find(p => p.id === productId);
    if (!product) return;
    D = productDeck(product, internal);
    if (!M) {
      M = document.createElement('dialog'); M.id = 'deckM'; M.className = 'dk'; M.setAttribute('aria-label', 'Evidence Brief'); document.body.append(M);
      M.addEventListener('click', ev => {
        const b = ev.target.closest('[data-dk]'); if (!b) return; const k = b.dataset.dk;
        if (k === 'prev') go(cur - 1); else if (k === 'next') go(cur + 1); else if (k === 'print') printDeck(); else if (k === 'close') M.close(); else if (k === 'to') go(+b.dataset.i);
      });
      document.addEventListener('keydown', ev => {
        if (!M.open) return;
        if (['ArrowRight', 'PageDown', ' '].includes(ev.key)) { ev.preventDefault(); go(cur + 1); }
        else if (['ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); go(cur - 1); }
        else if (ev.key === 'Home') go(0); else if (ev.key === 'End') go(1e3);
      });
      addEventListener('resize', fit);
    }
    M.innerHTML = `<div class="dk-bar"><b>${e(D.title)}</b><span class="dk-n"></span><div class="dk-act"><button type="button" data-dk="prev" aria-label="이전 슬라이드">←</button><button type="button" data-dk="next" aria-label="다음 슬라이드">→</button><button type="button" data-dk="print">PDF 저장 · 인쇄</button><button type="button" data-dk="close" aria-label="닫기">×</button></div></div><div class="dk-stage"><div class="dk-fit">${D.slides.map((s, i) => slide(s, i, D)).join('')}</div></div><nav class="dk-dots" aria-label="슬라이드 목록">${D.slides.map((s, i) => `<button type="button" data-dk="to" data-i="${i}" aria-label="${i + 1}번 슬라이드"></button>`).join('')}</nav>`;
    M.setAttribute('aria-label', D.title);
    if (!M.open) M.showModal();
    go(0); requestAnimationFrame(fit);
  }
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-deck]'); if (b) { ev.preventDefault(); open(b.dataset.deck); } });
})();
