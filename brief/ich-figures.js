/* One shared ICH workflow for the detailed and compact Evidence Brief. */
function ichFigureSlides(image, sourceLink, product, official) {
  const detailed = !product;
  const journal = sourceLink('https://doi.org/10.1038/s41746-023-00798-8', 'Yun et al. 2023');
  const manufacturer = sourceLink('https://www.purple-ai.co/solutions/ich-vol', '제조사 제품 안내');
  if (!document.getElementById('ich-flow-style')) {
    const style = document.createElement('style');
    style.id = 'ich-flow-style';
    style.textContent = `
      .ich-flow-page .flow-sequence{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;margin:22px 0 20px;padding:0;list-style:none}
      .ich-flow-page .flow-sequence li{position:relative;min-width:0;padding:12px 14px;background:#e8edef;border-top:3px solid #527884}
      .ich-flow-page .flow-sequence li:nth-child(3){background:#e4eeed;border-top-color:#14656c}
      .ich-flow-page .flow-sequence li:not(:last-child)::after{content:'→';font-size:20px;font-weight:700;color:#637181;position:absolute;right:-18px;top:35%}
      .ich-flow-page .flow-sequence b{display:block;font-size:15px;color:#46505c;margin-bottom:3px}
      .ich-flow-page .flow-sequence strong{display:block;font-size:19px;line-height:1.3}
      .ich-flow-page .flow-sequence span{display:block;color:#46505c;font-size:13px;line-height:1.4;margin-top:5px}
      .ich-flow-page .flow-detail{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:30px;align-items:start;min-height:0}
      .ich-flow-page .flow-detail figure{min-width:0;margin:0}
      .ich-flow-page .flow-detail figure img{width:100%;height:275px;max-height:275px;object-fit:contain;display:block;background:#10151a}
      .ich-flow-page .flow-detail .zm{border:0;background:#10151a}
      .ich-flow-page .flow-detail figcaption{font-size:11.5px;line-height:1.35;margin-top:5px}
      .ich-flow-page .flow-detail h3{font-size:19px;margin:0 0 6px}
      .ich-flow-page .flow-outputs{margin:0;display:grid;grid-template-columns:100px minmax(0,1fr);gap:0 12px;font-size:15px;line-height:1.4}
      .ich-flow-page .flow-outputs dt,.ich-flow-page .flow-outputs dd{border-bottom:1px solid #d5dade;padding:7px 0;margin:0}
      .ich-flow-page .flow-outputs dt{font-weight:700;color:#14656c}
      .ich-flow-page .flow-impact{margin-top:12px;padding:10px 12px;border-left:3px solid #9a5200;background:#fbefe1;font-size:14px;line-height:1.4}
      .ich-flow-page footer{font-size:12px;line-height:1.4;padding-top:8px}
      @media screen and (max-width:820px){.ich-flow-page .flow-sequence{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ich-flow-page .flow-sequence li::after{display:none}.ich-flow-page .flow-detail{grid-template-columns:1fr;gap:18px}.ich-flow-page .flow-detail figure img{height:auto;max-height:330px}}
    `;
    document.head.append(style);
  }
  const steps = [
    ['입력','비조영 뇌 CT','응급실에서 출혈이 의심돼 촬영한 영상'],
    ['AI 분석','출혈 의심 소견 탐지','CT 영상의 출혈 의심 영역을 자동 분석'],
    ['출력','의심 위치 · 가능성','히트맵과 슬라이스·환자 단위 점수'],
    ['의료진 활용','원본 영상 재확인','AI 표시를 참고해 최종 판독 및 진료 판단']
  ].map(([label,title,sub])=>`<li><b>${label}</b><strong>${title}</strong><span>${sub}</span></li>`).join('');
  const body = `<header><p class="q eyebrow">How it works</p><h2>뇌 CT에서 출혈 의심 소견을 찾아 판독을 돕습니다</h2></header>
    <ol class="flow-sequence" aria-label="제품 작동 흐름">${steps}</ol>
    <div class="flow-detail">
      <div>${image || ''}</div>
      <div><h3>AI 결과를 어떻게 활용하나요?</h3>
        <dl class="flow-outputs"><dt>히트맵</dt><dd>출혈 의심 부위를 색으로 표시해 작은 병변이나 놓치기 쉬운 위치를 다시 확인합니다.</dd><dt>가능성 점수</dt><dd>슬라이스별·환자별 점수로 의심 정도를 확인합니다. 확진 여부나 검사 배제를 의미하지 않습니다.</dd><dt>부피 (mL)</dt><dd>제조사 안내상 제공되는 정량값으로, 출혈 범위를 파악하는 데 참고합니다. 연동 기능 확인 필요.</dd></dl>
        <div class="flow-impact"><b>임상적 활용</b> · 의심 소견을 빠르게 재검토하고, 원본 CT 및 환자 상태와 함께 종합 판단합니다.</div>
      </div>
    </div>
    <footer>${detailed ? '허가 제허 21-720호 · SKH-BCH-001 · 혁신의료기술 고시 제2024-203호 (응급실 만 19세 이상 뇌출혈 의심 환자) · 19세 미만은 검출 성능 미확인(허가 주의사항) · 비급여 상한 18,100원 · 2026-12-16 확인<br>' : ''}${journal} · ${manufacturer}${official ? ' · '+official : ''}</footer>`;
  if (detailed) {
    // Replace the existing workflow slide in place: the deck renumbers the rest.
    const slide = document.querySelector('#dk .stage .sl[data-t="작동 방식"]');
    if (slide) {
      slide.classList.add('ich-flow-page');
      slide.dataset.t = 'How it works';
      slide.dataset.n = 'How it works';
      slide.innerHTML = body + '<span class="pg"></span>';
      return [];
    }
  }
  return [{title:'How it works',style:'ich-how ich-flow-page',body}];
}
