/* Generic 493 brief: one compact How it works slide; keep clinical comparison in the same view. */
function ichFigureSlides(image, sourceLink, product, official) {
  const manufacturer = sourceLink('https://www.purple-ai.co/solutions/ich-vol', 'Purple AI 제품 안내');
  const journal = sourceLink('https://www.nature.com/articles/s41746-023-00798-8', 'Yun et al. 2023');
  const metrics = [
    ['민감도','94.4%','97.2%'], ['특이도','95.0%','96.9%'], ['정확도','94.7%','97.0%']
  ].map(([label,without,withAI])=>`<div><span>${label}</span><strong>${without} → ${withAI}</strong></div>`).join('');
  return [{
    title:'How it works',
    style:'ich-how',
    body:`<header><p class="eyebrow">How it works</p><h2>뇌 CT의 출혈 의심 위치와 확률을 확인합니다</h2></header>
      <div class="ich-how-grid">
        <div>${image}<ol class="ich-how-steps"><li><b>입력</b> 비조영 뇌 CT</li><li><b>AI 분석</b> 출혈 의심 위치·가능성 표시</li><li><b>의료진</b> 원본 CT 대조 및 판독</li></ol></div>
        <div class="ich-how-evidence"><h3>AI 없이 → AI 보조 판독</h3><p>CT 296건 · 판독자 9명 교차 판독</p><div class="ich-how-metrics">${metrics}</div>
        <h3>AI 단독 외부 검증</h3><p>6개 기관 49,841명 중 출혈 6,442명</p>
        <dl class="ich-how-subtypes"><dt>지주막하</dt><dd>95.4%</dd><dt>경막하</dt><dd>93.3%</dd><dt>경막외</dt><dd>93.3%</dd><dt>뇌실내</dt><dd>99.4%</dd><dt>뇌실질내</dt><dd>97.7%</dd></dl><p class="ich-how-note">출혈 유형별 민감도 · 환자 예후 개선 자체를 평가한 결과는 아님.</p></div>
      </div>
      <footer>검사 목록·리포트·모바일 알림은 병원 연동 범위 확인 필요. · ${manufacturer} · ${journal} · ${official || ''}</footer>`
  }];
}
