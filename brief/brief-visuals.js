const BRIEF_VISUALS = Promise.all(['figures.json', 'figure_redraw.json'].map(file =>
  fetch('../data/' + file)
    .then(response => response.ok ? response.json() : {})
    .then(data => data.works || {})
    .catch(() => ({}))
));

function briefVisualSlides(product, studies, registries, esc, sourceLink) {
  const [figures, redraws] = registries;
  const stock = product.image || {};
  const gallery = stock.gallery?.length ? stock.gallery : stock.file ? [stock] : [];
  const pictures = [...new Map(gallery.filter(item => item.file).map(item => [item.file, item])).values()].slice(0, 3);
  const slides = [];
  if (pictures.length) {
    slides.push({
      title: '제품 화면',
      style: 'visual-slide',
      body: `<header><h2>판독 화면과 결과 예시</h2></header>
        <div class="brief-visual-grid">${pictures.map(item => {
          const url = new URL('../img/' + item.file, location.href).href;
          const caption = item.caption || product.product + ' 화면 예시';
          return `<figure><a href="${esc(url)}" target="_blank" rel="noopener">
            <img src="${esc(url)}" alt="${esc(caption)}" loading="lazy"></a>
            <figcaption>${item.is_mock ? '시연용 · ' : ''}${esc(caption)}${item.source_url ? ' · ' + sourceLink(item.source_url, item.source || '출처') : item.source ? ' · ' + esc(item.source) : ''}</figcaption></figure>`;
        }).join('')}</div>`
    });
  }

  const visuals = new Map();
  for (const study of [...studies, ...(product.evidence.studies || [])]) {
    const doi = study.doi?.toLowerCase();
    const key = doi || 'id8:' + (study.knowledge_ids?.study_id || '').slice(6, 14);
    if (visuals.has(key)) continue;
    const work = figures[key];
    const drawing = redraws[product.id + '|' + key] || redraws[key];
    const license = String(work?.license_xml || work?.license || '').toLowerCase();
    const reusable = /^(cc by(?: 4\.0)?|cc0)$/.test(license);
    const okImg = item => item.img && /^https:\/\//.test(item.img);
    const figure = reusable && (study.figLabel && work?.figs?.find(item => item.label === study.figLabel && okImg(item)) || work?.figs?.find(okImg));
    const url = doi ? 'https://doi.org/' + doi : study.url;
    if (figure) {
      const title = [figure.label, figure.title].filter(Boolean).join(' ');
      visuals.set(key, `<figure><a href="${esc(figure.img)}" target="_blank" rel="noopener">
        <img src="${esc(figure.img)}" alt="${esc(title)}" loading="lazy"></a>
        <figcaption>${esc(title)} · ${esc(license.toUpperCase())} · ${sourceLink(work.url || url, '논문 원문')}</figcaption></figure>`);
    } else if (drawing?.charts?.length) {
      visuals.set(key, `<div class="brief-study-chart">${renderEvidenceChart(drawing.charts[0], esc)}
        <p>${sourceLink(url, '논문 원문')} · ${esc(drawing.src || '공개 논문') } 수치로 작성</p></div>`);
    }
  }
  if (!visuals.size && product.id === '941') {
    const chart = {
      t: '질환별 확증시험의 민감도', k: 'bars', max: 100, u: '%',
      rows: [{ l: '녹내장', v: 93.86 }, { l: '황반변성', v: 95.24 }, { l: '당뇨망막병증', v: 91.39 }],
      note: '질환별 시험의 안저영상 수는 각각 594안, 500안, 584안입니다.'
    };
    visuals.set('Wisky', `<div class="brief-study-chart">${renderEvidenceChart(chart, esc)}
      <p>${sourceLink('hta/NECA_PV-2023-10.pdf#page=17', 'NECA 평가보고서 · PDF 17~19쪽')}</p></div>`);
  }
  if (!visuals.size && product.id === '137') {
    const chart = {
      t: 'CTA 동맥류 검출 · 제조사 내부 검증', k: 'bars', max: 100, u: '%',
      rows: [{ l: '민감도', v: 84.36 }, { l: '특이도', v: 92.56 }],
      note: '제조사 표기 기준 병변 단위이며 표본 규모는 공개되지 않았습니다.'
    };
    visuals.set('CTA Aneurysm', `<div class="brief-study-chart">${renderEvidenceChart(chart, esc)}
      <p>${sourceLink('https://www.purple-ai.co/solutions/cta-aneurysm', 'Purple AI 내부 검증')}</p></div>`);
  }
  if (visuals.size) {
    slides.push({
      title: '주요 그림',
      style: 'visual-slide',
      body: `<header><h2>연구 결과를 보여 주는 그래프와 그림</h2></header>
        <div class="brief-visual-grid">${[...visuals.values()].slice(0, 2).join('')}</div>
        <footer><a href="../#/p/${encodeURIComponent(product.id)}" target="_blank" rel="noopener">제품 상세에서 전체 논문·그림 보기 ↗</a></footer>`
    });
  }
  return slides;
}
