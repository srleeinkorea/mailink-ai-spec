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

  return slides;
}
