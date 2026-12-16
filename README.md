# maiLink AI Evidence

maiLink 연동 의료 AI 제품의 임상 근거와 기술 사양을 공개 자료로 정리한 사이트입니다.

마이허브(maihub) 의료 AI 통합 플랫폼 **maiLink** 연동 제품의 스펙 비교표입니다.

- 등록 제품: 25건 (2026-12-15 기준, 공개 대상 제품만 수록)
- 항목 구조: General / Regulatory / Evidence / Technical / Market
- 데이터 원본: [`data/products.yaml`](data/products.yaml) — 표와 상세 페이지는 이 파일에서 자동 생성
- `확인 필요` = 아직 확인되지 않은 값

## 국내 허가 단계 구분

국내 의료기기는 **식약처 허가 → 신의료기술평가 → 건강보험 급여** 순서를 거칩니다. 평가유예 신의료기술·혁신의료기술은 식약처 허가를 받은 뒤의 단계이므로 두 항목을 따로 표시합니다.

| 항목 | 값 |
|---|---|
| 식약처 허가 | 허가 / 인증 / 신고 (식약처 의료기기·디지털의료기기 대장 기준), 의료기기 비해당, 확인 중 |
| 신의료기술·급여 | 평가유예 신의료기술, 혁신의료기술 (고시 또는 홈페이지 기준). 정보가 없으면 빈칸 |

## 비교표

<!-- TABLE:START -->
### 흉부 (3)

| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 256 | **AVIEW LCS**<br><a href="docs/products/256.md"><img src="img/viewer/coreline-aview-lcs-results.jpg" width="160" alt="AVIEW LCS 제품 이미지"></a> | 코어라인소프트 | 허가 | 평가유예 신의료기술 고시 확인 | 흉부 CT | 폐 | 폐결절, 폐암 | 결절 검출, 크기·상태 측정, Lung-RADS 분류 | CE MDR Class IIb (AVIEW LCS+ 기준) · Sectra Amplifier Marketplace에 AVIEW LCS CE 표기 | 510(k) K193220 (2020-05-05) · K201710 (영상 분석 소프트웨어, 제품코드 LLZ). 결절 CAD는 AVIEW Lung Nodule CAD K251203 (2025-12-03)으로 별도 | 1–10 min | [보기](docs/products/256.md) |
| 768 | **Lunit INSIGHT CXR**<br><a href="docs/products/768.md"><img src="img/viewer/lunit-cxr-combined.jpg" width="160" alt="Lunit INSIGHT CXR 제품 이미지"></a> | 루닛 | 허가 | 혁신의료기술 고시 확인 | 흉부 X-ray | 흉부 | 11개 주요 흉부 소견 (폐결절, 기흉, 흉수, 경화, 급성 골절 등) + 결핵 선별 지원 | 흉부 X-ray 이상 소견 탐지 | CE MDR (CXR 2022-11, CXR4 2025-05 · 제조사). Class IIa는 유통사 Incepto 표기 · Sectra Amplifier Marketplace 제품 페이지 CE 표기 | 연동 제품(CXR)은 FDA 미허가. 별도 품목 CXR Triage만 510(k) K211733 (2021-11-10) | ≈ 15–20 sec | [보기](docs/products/768.md) |
| 9004 | **VUNO Med-Chest X-ray**<br><a href="docs/products/9004.md"><img src="img/9004.webp" width="160" alt="VUNO Med-Chest X-ray 제품 이미지"></a> | 뷰노 | 허가 | 혁신의료기술 고시 확인 | 흉부 X-ray | 흉부 | 결절/종괴, 경화, 간질성 음영, 흉막삼출, 기흉 (5종) + 결핵·폐렴 선별 정보 | 이상 부위 검출·표시 | CE MDR (사내 인증 현황, UDI-DI 08800045800113). 최초 CE Class IIa 2020-06 (제조사 발표) | 별도 품목 VUNO Med-Chest X-ray Triage · CXR Link Triage 510(k) K241439 (2024-11-15, 기흉·흉막삼출 우선순위 지정) | < 10 sec | [보기](docs/products/9004.md) |

### 유방 (3)

| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 293 | **CadAI-B**<br><a href="docs/products/293.md"><img src="img/viewer/beamworks-cadai-b-heatmap.jpg" width="160" alt="CadAI-B 제품 이미지"></a> | 빔웍스 | 허가 | 혁신의료기술 고시 확인 | 유방 초음파 | 유방 | 유방암 | 유방암 의심 병변 검출 | 확인 필요 | 510(k) K260086 (2026-08, CadAI-B Dx) | ≈ 0.02 sec / frame | [보기](docs/products/293.md) |
| 9001 | **Lunit INSIGHT DBT**<br><a href="docs/products/9001.md"><img src="img/9001.webp" width="160" alt="Lunit INSIGHT DBT 제품 이미지"></a> | 루닛 | 허가 | 확인 필요 | 유방단층촬영(DBT) | 유방 | 유방암 | 의심 병변 위치 표시 + Abnormality Score | CE MDR (제조사 EU 고지) · Sectra Amplifier Marketplace CE 표기. 등급은 인증서 확인 필요 | 510(k) K231470 (2023-11) · v1.1 K242652 · v1.2 K253796 (2026-03-26) | 확인 필요 | [보기](docs/products/9001.md) |
| 854 | **Lunit INSIGHT MMG**<br><a href="docs/products/854.md"><img src="img/viewer/lunit-mmg-combined.jpg" width="160" alt="Lunit INSIGHT MMG 제품 이미지"></a> | 루닛 | 허가 | 평가유예 신의료기술 고시 확인 | 유방 촬영 | 유방 | 유방암 | 유방암 검출 (악성 가능성 점수, 병변 분류) | CE MDR (2022-11, 최초 CE 2020 · 제조사) · Sectra Amplifier Marketplace CE 표기. 등급은 인증서 확인 필요 | 510(k) K211678 (2021-11-17) · K260320 (v1.1.10) | 확인 필요 | [보기](docs/products/854.md) |

### 심혈관 (5)

| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 236 | **AVIEW CAC**<br><a href="docs/products/236.md"><img src="img/viewer/coreline-aview-cac-viewer.jpg" width="160" alt="AVIEW CAC 제품 이미지"></a> | 코어라인소프트 | 허가 | 확인 필요 | 흉부 CT | 심장, 관상동맥 | 관상동맥질환, 죽상경화증 | 관상동맥 석회화 검출 및 점수화 | CE (Sectra Amplifier Marketplace 표기 · 제조사 연혁 CE MDR). 등급은 인증서 확인 필요 | 510(k) K233211 (2024-03-29) · K243696 (2025-02-14) | 57 sec (41–80 sec) | [보기](docs/products/236.md) |
| 309 | **SmartECG-AFrisk**<br><a href="docs/products/309.md"><img src="img/viewer/deepcardio-af-risk-report.jpg" width="160" alt="SmartECG-AFrisk 제품 이미지"></a> | 딥카디오 | 허가 | 혁신의료기술 고시 확인 | 심전도 (ECG) | 심장 | 심방세동, 발작성 심방세동 | 발작성 심방세동 잠재 확률 추정 | 확인 필요 | 확인 필요 | < 10 sec (제조사 카탈로그: '정상 심전도에서도 단 10초 만에') | [보기](docs/products/309.md) |
| 653 | **SmartECG-CV Risk**<br><a href="docs/products/653.md"><img src="img/viewer/deepcardio-cv-risk-report.jpg" width="160" alt="SmartECG-CV Risk 제품 이미지"></a> | 딥카디오 | 의료기기 비해당 | 확인 필요 | 심전도 (ECG) | 심장 | 심혈관질환 | 심혈관질환 위험 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/653.md) |
| 1 | **SmartECG-EF**<br><a href="docs/products/1.md"><img src="img/viewer/deepcardio-ef-report.jpg" width="160" alt="SmartECG-EF 제품 이미지"></a> | 딥카디오 | 허가 | 평가유예 신의료기술 홈페이지 등재 | 심전도 (ECG) | 심장 | 심부전, 좌심실수축기능부전 | 심기능 저하 위험 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/1.md) |
| 686 | **XAIMED Retina AI DL-FAS**<br><a href="docs/products/686.md"><img src="img/viewer/xaimed-dl-fas-viewer.jpg" width="160" alt="XAIMED Retina AI DL-FAS 제품 이미지"></a> | 자이메드 | 허가 | 평가유예 신의료기술 고시 확인 | 안저 사진 | 망막, 안저 | 경동맥 죽상경화증, 관상동맥석회화증 | 안저 영상 기반 경동맥 죽상경화·관상동맥 석회화 위험 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/686.md) |

### 신경 (5)

| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 936 | **Heuron AD**<br><a href="docs/products/936.md"><img src="img/936-heuron.webp" width="160" alt="Heuron AD 제품 이미지"></a> | 휴런 | 확인 중 | 확인 필요 | 뇌 MRI | 뇌 | 알츠하이머병 등 퇴행성 뇌질환 관련 뇌 위축 | 뇌 위축 정량분석 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/936.md) |
| 820 | **Heuron IPD**<br><a href="docs/products/820.md"><img src="img/820.webp" width="160" alt="Heuron IPD 제품 이미지"></a> | 휴런 | 허가 | 확인 필요 | 뇌 MRI | 뇌, 나이그로좀, 뉴로멜라닌 영역 | 신경퇴행성 파킨슨증 | 파킨슨병 진단 보조 | Veuron-Brain-mN1 명의 CE만 확인. Heuron IPD와 동일 제품 여부 미확인 | 확인 필요 | 확인 필요 | [보기](docs/products/820.md) |
| 137 | **Medical Insight-CTA Aneurysm**<br><a href="docs/products/137.md"><img src="img/137.webp" width="160" alt="Medical Insight-CTA Aneurysm 제품 이미지"></a> | 퍼플에이아이 | 허가 | 확인 필요 | 뇌 CT, CTA, 뇌CTA 영상 | 뇌혈관 | 뇌동맥류 | 비파열 뇌동맥류 검출·위치 표시 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/137.md) |
| 493 | **Medical Insight-ICH**<br><a href="docs/products/493.md"><img src="img/viewer/purpleai-ich-heatmap.jpg" width="160" alt="Medical Insight-ICH 제품 이미지"></a> | 퍼플에이아이 | 허가 | 혁신의료기술 고시 확인 | 뇌 CT | 뇌 | 두개내출혈, 뇌출혈 | 비조영 뇌 CT 뇌출혈 의심 부위 검출·확률 제시 | 확인 필요 | 확인 필요 | 슬라이스당 1초 이내 | [보기](docs/products/493.md) |
| 456 | **Medical Insight-LVO (Infarct)**<br><a href="docs/products/456.md"><img src="img/viewer/purpleai-infarct-heatmap.jpg" width="160" alt="Medical Insight-LVO (Infarct) 제품 이미지"></a> | 퍼플에이아이 | 허가 | 확인 필요 | 뇌 CT | 뇌 | 뇌졸중, 뇌경색 | 비조영 뇌 CT 급성 뇌경색 의심 부위 검출·확률 제시 | 확인 필요 | 확인 필요 | 슬라이스당 1초 이내 | [보기](docs/products/456.md) |

### 안과 (2)

| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 941 | **Wisky**<br><a href="docs/products/941.md"><img src="img/viewer/ark-wisky-fundus-viewer.jpg" width="160" alt="Wisky 제품 이미지"></a> | 아크 | 허가 | 혁신의료기술 고시 확인 | 안저 사진 | 망막, 안저, 황반 | 황반변성, 당뇨병성 망막병증, 녹내장, 당뇨 | 3대 실명질환 동시 판독 | 제조사 CE 표기. 공개 인증 자료는 미확인 (등급·인증서 확인 필요) | 확인 필요 | 3–5 sec | [보기](docs/products/941.md) |
| 531 | **닥터아이 X-EYE**<br><a href="docs/products/531.md"><img src="img/viewer/pie-xeye-fundus-viewer.jpg" width="160" alt="닥터아이 X-EYE 제품 이미지"></a> | 파이헬스케어 | 허가 | 확인 필요 | 안저 사진 | 망막 | 당뇨병성 망막병증, 황반변성, 녹내장, 망막앞막 | 안저 영상 기반 4개 안질환 유무 판별 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/531.md) |

### 근골격 (5)

| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 508 | **mai:BoneAge**<br><a href="docs/products/508.md"><img src="img/viewer/maihub-boneage-viewer.jpg" width="160" alt="mai:BoneAge 제품 이미지"></a> | 마이허브 (maihub Corp.) | 허가 | 확인 필요 | 골 X-ray | 손 | 성장장애, 저신장, 고신장, 성조숙/사춘기 지연, 선천성 부신과형성 | 골연령 판독, 최종 예측 키 | 확인 필요 | 확인 필요 | < 3 sec | [보기](docs/products/508.md) |
| 536 | **Pine-DXC**<br><a href="docs/products/536.md"><img src="img/viewer/silla-pinedx-measurements.jpg" width="160" alt="Pine-DXC 제품 이미지"></a> | 신라시스템 | 인증 | 확인 필요 | 골 X-ray | 척추 | 척추측만증 | Cobb's angle 자동 계산, Risser grade 자동 측정 | 확인 필요 | 확인 필요 | ≈ 1.1 sec | [보기](docs/products/536.md) |
| 893 | **The A DDH**<br><a href="docs/products/893.md"><img src="img/viewer/mait-ddh-MOCK-viewer.jpg" width="160" alt="The A DDH 제품 이미지"></a> | 엠에이아이티 | 신고 | 확인 필요 | 근골격계 초음파 | 고관절 | 발달성 고관절 이형성증(DDH) | 영아 고관절 초음파 선별 분석 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/893.md) |
| 9003 | **The A F&A**<br><a href="docs/products/9003.md"><img src="img/viewer/mait-foot-ankle-viewer.jpg" width="160" alt="The A F&amp;A 제품 이미지"></a> | 엠에이아이티 | 신고 | 확인 필요 | 발·발목 X-ray | 발·발목 | 발·발목 정렬 이상 | 발·발목 뼈 시각화·각도 측정 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9003.md) |
| 9002 | **The A TELE&EOS**<br><a href="docs/products/9002.md"><img src="img/viewer/mait-tele-viewer.jpg" width="160" alt="The A TELE&amp;EOS 제품 이미지"></a> | 엠에이아이티 | 신고 | 확인 필요 | 하지 전장 X-ray | 하지 | 하지 정렬 이상 (O다리·X다리·다리 길이 차이) | 하지 정렬 시각화·각도 측정 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9002.md) |

### 검진 데이터 (2)

| ID | 제품명 | 제조사 | 식약처 허가 | 신의료기술·급여 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 656 | **ANRISK**<br><a href="docs/products/656.md"><img src="img/viewer/talos-anrisk-report.jpg" width="160" alt="ANRISK 제품 이미지"></a> | 탈로스 | 의료기기 비해당 | 확인 필요 | Other | 뇌혈관 | 뇌동맥류 | 검진 자료 기반 뇌동맥류 발생 위험 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/656.md) |
| 655 | **Selvy Checkup**<br><a href="docs/products/655.md"><img src="img/viewer/selvas-selvy-checkup-report.jpg" width="160" alt="Selvy Checkup 제품 이미지"></a> | 셀바스AI | 의료기기 비해당 | 확인 필요 | Other | 전신 (10개 질환) | 당뇨, 심장질환, 뇌졸중, 치매, 간암, 위암, 대장암, 유방암, 전립선암, 폐암 (10종) | 질환 위험도·발병 확률 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/655.md) |
<!-- TABLE:END -->

## 업데이트 방법

```bash
pip install pyyaml
# data/products.yaml 수정 후
python scripts/build.py
```

- 값 추가 시 해당 제품 `sources`에 근거 URL 기재
- 기술 스펙·임상 근거(연구 목록, 근거 수준 A~E)는 `data/evidence.yaml`에 기재 → 빌드 시 병합
- 신규 연동 제품은 `products` 목록에 같은 형식으로 추가

## 참고

- Health AI Register는 CE 인증 제품 중심 레지스트리로, 등재 여부는 제품별로 재확인 필요 (AVIEW LCS+는 Grand Challenge AI for Radiology에 CE MDR Class IIb로 등재)
- 인허가 등급·성능 값은 각 제조사 공식 자료로 최종 검증 필요

🌐 **사이트:** https://srleeinkorea.github.io/mailink-ai-spec/



## maiLink 뷰어 캡처 반영 (2026-12-15)

20개 제품의 캡처를 갤러리 첫 이미지로 추가했습니다. 기존 제조사 참고 이미지는 유지했습니다. 파일별 대응은 `data/viewer_captures.json`에 기록했습니다.

캡처는 로그인된 시연 환경의 기존 검사·분석 결과를 열어 촬영했습니다. 새 AI 분석을 실행하지 않았으며 임상 사례 여부와 버전 일치 여부는 미확인입니다. 식별정보 표시 영역을 제외했으므로 일부 이미지는 결과 패널이나 리포트 본문만 포함합니다.

The A DDH는 `MOCK_DDH_STILL_01`이며 목록·상세·확대 화면에 **시연용 데이터**로 표시합니다. 루닛 CXR·MMG의 Evaluation / Not for clinical use 문구는 캡처에 유지했습니다.

루닛 DBT와 제품 10종의 AI 리포트 화면을 추가했습니다(이름·생년월일·검사일 영역 제외). 뷰노 CXR, 휴런 IPD·AD, 퍼플 CTA Aneurysm은 표시된 검사 목록에서 사례를 확인하지 못해 기존 이미지를 유지했습니다. Clari QCT는 사이트 제품 목록에 없어 추가하지 않았습니다.

ANRISK의 목록과 리포트 위험등급, DDH의 목록 요약과 뷰어 계측값이 다릅니다. 화면 값은 수정하지 않았습니다.

## 신의료기술평가보고서 (2026-12-15)

`hta/`의 PDF 6건은 한국보건의료연구원이 공개한 원본입니다(공공누리 4유형: 출처표시, 상업적 이용 금지, 변경 금지). 보고서 본문의 식약처 허가번호로 제품을 대조했고, 내용은 `data/neca_reports.yaml`에 정리했습니다.
