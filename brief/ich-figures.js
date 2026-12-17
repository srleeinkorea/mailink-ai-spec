function ichFigureSlides(image, sourceLink) {
  const manufacturer = sourceLink('https://www.purple-ai.co/solutions/ich-vol', 'Purple AI · ICH Plus 제품 안내');
  const journal = sourceLink('https://www.nature.com/articles/s41746-023-00798-8', 'Yun 등 · npj Digital Medicine 2023');
  const plotPosition = value => ((value - 90) * 10).toFixed(1) + '%';
  const axis = '<div class="ich-axis" aria-hidden="true"><span>90%</span><span>95%</span><span>100%</span></div>';
  const readerRows = [
    ['민감도', 94.4, 97.2],
    ['특이도', 95.0, 96.9],
    ['정확도', 94.7, 97.0]
  ].map(([label, without, withAI]) => `
    <li><b>${label}</b><div class="ich-track" aria-hidden="true">
      <span class="ich-interval" style="left:${plotPosition(without)};width:${((withAI - without) * 10).toFixed(1)}%"></span>
      <i class="ich-dot without" style="left:${plotPosition(without)}"></i>
      <i class="ich-dot with-ai" style="left:${plotPosition(withAI)}"></i>
    </div><span>${without.toFixed(1)}% → <strong>${withAI.toFixed(1)}%</strong></span></li>`).join('');
  const subtypeRows = [
    ['지주막하출혈 (SAH)', 95.4],
    ['경막하출혈 (SDH)', 93.3],
    ['경막외출혈 (EDH)', 93.3],
    ['뇌실내출혈 (IVH)', 99.4],
    ['뇌실질내출혈 (IPH)', 97.7]
  ].map(([label, value]) => `
    <li><b>${label}</b><div class="ich-track" aria-hidden="true">
      <i class="ich-dot with-ai" style="left:${plotPosition(value)}"></i>
    </div><strong>${value.toFixed(1)}%</strong></li>`).join('');
  return [
    {
      title: '판독 화면',
      style: '',
      body: `<header><h2>출혈 의심 위치와 확률을 판독 화면에서 확인합니다</h2></header>
        <div class="ich-workflow">
          ${image}
          <ol class="ich-steps">
            <li><strong>검사 목록</strong><span>출혈 의심 표시를 보고 먼저 검토할 CT를 확인합니다.</span></li>
            <li><strong>영상 뷰어</strong><span>원본 CT에서 AI가 표시한 부위와 확률을 대조합니다.</span></li>
            <li><strong>결과 요약</strong><span>리포트에서 의심 슬라이스와 분석 결과를 다시 확인합니다.</span></li>
            <li><strong>의료진 공유</strong><span>제조사 안내에는 모바일 알림과 DICOM 뷰어가 포함됩니다.</span></li>
          </ol>
        </div>
        <footer>검사 목록·리포트·모바일 기능은 병원 연동 범위 확인이 필요합니다. · ${manufacturer}</footer>`
    },
    {
      title: '판독 보조 효과',
      style: '',
      body: `<header><h2>같은 CT 판독에서 AI를 참고했을 때의 변화</h2></header>
        <p class="clinical-context">비조영 뇌 CT 296건 · 출혈 146건과 대조 150건 · 판독자 9명의 교차 판독</p>
        <figure class="ich-plot"><figcaption>빈 점은 AI 없이 판독, 채운 점은 AI 보조 판독 · 90~100% 구간</figcaption>
          ${axis}<ul class="ich-rows">${readerRows}</ul>
        </figure>
        <footer>판독 성능을 비교한 연구입니다. 치료 시작 시간과 환자 예후는 평가하지 않았습니다. · ${journal}</footer>`
    },
    {
      title: '출혈 유형별 민감도',
      style: '',
      body: `<header><h2>외부 검증에서 다섯 출혈 유형의 민감도를 비교했습니다</h2></header>
        <p class="clinical-context">6개 기관 49,841명 · 출혈 6,442명 · AI 단독 분석</p>
        <figure class="ich-plot"><figcaption>유형별 민감도 · 90~100% 구간</figcaption>
          ${axis}<ul class="ich-rows">${subtypeRows}</ul>
        </figure>
        <footer>제조사가 외부 검증 자료를 바탕으로 공개한 유형별 결과입니다. · ${manufacturer}</footer>`
    }
  ];
}
