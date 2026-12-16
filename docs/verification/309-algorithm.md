# SmartECG-AFrisk (ID 309) 알고리즘·기술 명세 검증 (2026-12-16)

## 대조한 원문

| # | 원문 | 링크 | 확인 위치 | 적용 모델·버전 |
|---|---|---|---|---|
| R1 | Heart Rhythm O2 2026, DEEP-AF 무작위 임상시험 **프로토콜** (결과 논문 아님) | https://pmc.ncbi.nlm.nih.gov/articles/PMC13700359/ · DOI 10.1016/j.hroo.2026.07.009 | Methods: AI-ECG algorithm / Model architecture and training / Validation and performance, Figure 1 | 앙상블로 최적화한 연구 모델. 허가 버전(V1.0.X)과 같은지 원문에 없음 |
| R2 | Front Cardiovasc Med 2023, AIAFib 다기관 후향 연구 **프로토콜** | https://www.frontiersin.org/journals/cardiovascular-medicine/articles/10.3389/fcvm.2023.1258167/full (PMC10598864) | Methods 2.1 Study design and the AI modeling process, Figure 1 | 연구 계획상의 SmartECG-AF® 분석 방법. 버전 표기 없음 |
| R3 | 식약처 허가사항 제허 24-22호 '성능' (프로젝트 첨부 PDF) | mfds/309_24-22.pdf | 1. 입출력 정보, 2. 성능 | 허가 제품 |
| R4 | 식약처 허가사항 제허 24-22호 '사용목적·작용원리' — 신의료기술평가보고서 PV-2024-2 표 1.2가 식약처 의료기기전자민원창구에서 인용 | hta/NECA_PV-2024-2.pdf (3~4쪽, PDF 9~10쪽) | 표 1.1 기술 개요, 표 1.2 소요장비 허가사항 | 허가 제품 (모델명 SmartECG-AF, 2024-01-09 허가) |
| R5 | Sci Rep 2021 (Baek et al.) 초기 개발 논문 | https://doi.org/10.1038/s41598-021-92172-5 | Abstract | 초기 개발 모델 |

## 원문 발췌와 해석

- **R4 사용목적**: "정상동율동을 보이는 12-유도 심전도를 인공지능 알고리즘(RNN)으로 분석하고 발작성 심방세동(PAF)의 잠재 확률을 제시"
- **R4 작용원리**: "12리드 심전도측정장치에서 만들어진 환자의 데이터를 전송받아 8개 리드 (I, II, V1, V2, V3, V4, V5, V6)의 데이터를 활용", "순환신경망(Recurrent Neural network, RNN)을 활용하여 시계열적 심전도를 학습시킴", "이중방향성(Bi-directional) 연결을 통해 심전도를 정방향 및 역방향으로도 학습시켜 RNN의 단점을 보완함"
- **R4 표 1.1 (신청자료)**: "촬영된 심전도 파일을 xml형태로 업로드함", "발작성 심방세동 의심 점수를 제시"
- **R3**: 입력 "ECG 측정기(12-리드 심전도 검사 장비)에서 출력한 12-리드 데이터", 출력 "발작성 심방세동(PAF)의 잠재 확률(%)", 성능 "AUC 0.85 이상"
- **R1**: "The algorithm uses a bidirectional long short-term memory neural network" → 알고리즘은 양방향 LSTM 신경망을 쓴다.
- **R1**: "extracting complex temporal features from raw ECG data in XML format" → XML 형식의 원시 심전도에서 시간적 특징을 뽑는다.
- **R1**: "The training data set consisted of 16,496 ECGs collected from a single-center cohort between 2005 and 2025. Labels for paroxysmal AF were assigned on the basis of physician-adjudicated diagnoses" → 학습 데이터는 단일기관 2005~2025년 심전도 16,496건이며, 발작성 심방세동 라벨은 의사 판정에 근거했다(= 지도학습).
- **R1**: "further optimized into an ensemble model ... external validation ... 20,462 ECG recordings from Seoul National University, Ajou University, Ewha Womans University Seoul, and Chungbuk National University hospitals ... AUROC 0.897 ... sensitivity of 89.2% ... specificity of 71.0% ... PPV 74.6%" → 앙상블 모델로 최적화했고, 4개 병원 20,462건 외부 검증에서 AUROC 0.897, 민감도 89.2%, 특이도 71.0%, PPV 74.6%였다.
- **R1**: "certified as an innovative medical device (no. 24-22) by the MFDS before the commencement of this trial" → 시험 시작 전에 식약처 24-22호로 인증됐다. 단, 시험에 쓰는 앙상블 모델이 허가 당시 버전과 같은지는 쓰여 있지 않다.
- **R2**: "only the eight measured signals of leads I, II, V1, V2, V3, V4, V5, and V6", "measured for 10 s", "extract and analyze XML data from the MUSE data management system" → 8개 리드, 10초, MUSE XML.
- **R2**: "will use Bidirectional Long Short-Term Memory (Bi-LSTM) and a Convolutional Neural Network (CNN)", "softmax", "Class Activation Map (CAM)" → 연구 계획에 CNN·softmax·CAM도 나오지만 허가 제품에 적용됐다는 근거는 없어 **확정 명세에 넣지 않음**.

## 수정 전후와 판정

| 항목 | 수정 전 | 수정 후 | 근거 | 판정 | 제한사항 |
|---|---|---|---|---|---|
| 알고리즘 (허가 제품) | Deep Neural Network (8리드 심전도, 지도학습) · 출처 식약처 '작용원리' | 양방향 순환신경망(Bi-directional RNN) 기반 딥러닝 · 8개 리드(I, II, V1~V6) 시계열 학습 | R4 | VERIFIED | 작용원리는 NECA 보고서에 인용된 문구로 확인(식약처 원문 화면은 직접 열람 못함) |
| 알고리즘 (연구 모델) | 없음 | Bi-LSTM 기반 딥러닝 · Ensemble · Supervised Learning — 2026 DEEP-AF 모델, 허가 버전과 동일 여부 미확인 | R1 (Methods, Fig 1), R2 | PARTIAL | Bi-LSTM·앙상블은 R1에서 직접 확인. 허가 버전과의 동일성은 미확인. 지도학습은 '의사 판정 라벨' 문구로 확인 |
| 쉬운 설명 | 겉보기에 정상인 심전도에서 … 위험을 예측합니다. | 심전도 파형을 시간 순서에 따라 양방향(앞→뒤, 뒤→앞)으로 분석하여, 정상 심전도에서도 발작성 심방세동과 관련된 미세한 신호 특징을 찾아냅니다. | R4 (Bi-directional), R1 | VERIFIED | — |
| 입력 데이터 (분류용) | 심전도 (ECG) | 유지 (제품 필터 분류값이라 그대로 둠). 정상동율동·12유도는 입력 형식과 사용목적에 표시 | R3, R4 | VERIFIED | — |
| 입력 형식 | 표준 12유도 심전도 10초 (XML/이미지 여부 미공개) | XML 원시 심전도 데이터 · 정상동율동 표준 12유도 심전도 10초 중 8개 리드(I, II, V1~V6) 사용 | R4 (xml 업로드, 8개 리드), R1·R2 (XML), R2·NECA 임상자료 (10초) | VERIFIED | XML은 신청자료·연구 기준. 허가사항 '성능'(R3)에는 파일 형식 언급 없음 |
| 주요 기능 | 심방세동 위험 예측 | 발작성 심방세동 잠재 확률 추정 | R3, R4 | VERIFIED | — |
| 출력 결과 | 발작성 심방세동 위험 점수 | 발작성 심방세동 잠재 확률(%) (식약처 허가사항 기준) | R3 | VERIFIED | 요청안의 '위험 점수'는 허가사항 '잠재 확률(%)'과 표현이 달라 허가사항을 따름. 신청자료(R4)는 '의심 점수', R1은 'AI score ≥50 고위험'으로 표현 |
| 학습 데이터 | 초기 모델(Sci Rep 2021)·후속 모델(IEEE Access 2024) | 기존 2건 유지 + 학습 16,496건(DEEP-AF 연구 모델) 추가 | R1 | PARTIAL | 허가 버전의 학습 규모는 미공개 |
| 수집 기간 | 2015-03~2019-03 수집 | 초기 모델 2015-03~2019-03 · 2026 연구 모델 2005~2025 | R1, 기존 출처 | PARTIAL | 모델별로 다름 |
| 외부 검증 | 1,291건(초기 모델) | 기존 유지 + 20,462건(4개 병원) AUROC 0.897 등 추가 | R1 | PARTIAL | 프로토콜에 보고된 사전 검증 수치이며 별도 결과 논문은 확인 못함 |

## 미확인으로 남긴 것
- 허가 버전(V1.0.X)과 DEEP-AF 앙상블 모델이 같은 버전인지
- 허가 제품의 최종 학습 데이터 규모와 수집 기간
- CNN·softmax·CAM의 상용 제품 적용 여부 (R2 연구 계획에만 있음)

---

## 2차 독립 QA (2026-12-16, 원문 재대조)

원문 재확인: R1·R2·R5는 PubMed Central 전문(PMC13700359, PMC10598864, PMC8211689), R3는 `mfds/309_24-22.pdf`, R4는 `hta/NECA_PV-2024-2.pdf` 9~10쪽.

| 항목 | 1차 수정 후 | 2차 수정 후 | 근거·위치 | 판정 | 제한사항 |
|---|---|---|---|---|---|
| 알고리즘 (허가 제품) | 양방향 순환신경망(Bi-directional RNN) 기반 딥러닝 · 8개 리드 시계열 학습 | 순환신경망(RNN) 인공지능 알고리즘 · 양방향(Bi-directional) 학습 · 8개 리드 시계열 분석, 허가사항에 'LSTM'·'Ensemble' 표기 없음 명시 | R4 표 1.2 사용목적("인공지능 알고리즘(RNN)")·작용원리("이중방향성(Bi-directional) 연결") | VERIFIED | '딥러닝' 용어는 허가사항 원문에 없어 원문 용어로 교체. 식약처 원 화면은 직접 열람 못함(NECA 인용본) |
| 알고리즘 (DEEP-AF 연구 모델) | Bi-LSTM · Ensemble · Supervised Learning | 동일 + 'Supervised Learning'은 원문 용어가 아님을 명시 | R1 AI-ECG algorithm("bidirectional long short-term memory neural network"), Validation and performance("optimized into an ensemble model"), Model architecture and training("physician-adjudicated diagnoses"), Figure 1 | PARTIAL | Bi-LSTM·Ensemble은 직접 확인. 지도학습은 라벨 기술에서 도출. 허가 버전 V1.0.X와 동일성 미확인 |
| 알고리즘 (AIAFib 연구 계획) | 없음 (검증 문서에만 기재) | Bi-LSTM 사용, CNN·softmax·CAM은 명세 미반영 사유 명시 | R2 Methods 2.1, Figure 1 ("will use Bidirectional Long Short-Term Memory (Bi-LSTM) and a Convolutional Neural Network (CNN)") | VERIFIED | 연구 '계획' 기술. 결과 논문 미확인 |
| 입력 형식 | XML 원시 심전도 · 정상동율동 12유도 10초 중 8개 리드 | 항목별 근거 표기: 정상동율동 12유도(식약처), 8개 리드(식약처 작용원리), XML(신청자료·DEEP-AF 2026), 10초(AIAFib 2023) | R3 입출력 정보, R4 표 1.1·1.2, R1 Model architecture, R2 Methods 2.1 | VERIFIED | 10초는 식약처 허가사항에 없음(연구 기준). R5(2021)에도 8개 리드·10초·XML 동일 기술 |
| 학습 데이터 (요약 칸) | 심전도 1,677건 (426명) | 심전도 1,677건 (426명) — 2021 초기 모델 학습 세트 (Sci Rep) | R5 Results("1677 ECGs from 426 patients ... training") | VERIFIED | 기존 표기는 허가 제품 학습 규모로 오인될 수 있어 모델 명시 |
| 학습 데이터 16,496건 · 2005~2025 | 1차 반영 | 변경 없음 | R1 Model architecture and training | PARTIAL | 연구 모델 기준, 허가 버전 동일성 미확인 |
| 외부 검증 20,462건 (4개 병원) | 1차 반영 | 변경 없음 | R1 Validation and performance | PARTIAL | 프로토콜에 보고된 사전 검증. 별도 결과 논문 없음 |
| 출력 결과 | 발작성 심방세동 잠재 확률(%) | 변경 없음 | R3 출력 정보 | VERIFIED | 요청안 '위험 점수'는 R1('risk score')·R4('의심 점수') 표현. 허가사항 표현 유지 |
| 쉬운 설명 | 양방향 분석 문구 | 변경 없음 | R4 작용원리, R1 Figure 1("processes ECG signals in both forward and backward directions") | VERIFIED | — |

추가 확인 사항
- R5(Sci Rep 2021) Methods에도 "bi-directional connection ... long short-term memory" 기술 → Bi-LSTM은 초기 모델부터 사용. 같은 논문 Figure 5의 "two-dimensional convolution"은 상용 제품 적용 근거가 없어 미반영.
- 모델명 표기: 허가 모델명 SmartECG-AF, 제품명 SmartECG-AFrisk(식약처 대장), R2는 SmartECG-AF®, R1은 SmartECG-AFrisk. 소프트웨어 버전은 허가 V1.0.X 외 공개 자료 없음.
- 링크: PMC13700359, doi 10.3389/fcvm.2023.1258167(→ frontiersin.org 302), doi 10.1016/j.hroo.2026.07.009(→ Elsevier 302), 로컬 PDF 2건(200) 확인.

---

## 3차 QA — 현행 식약처 '모양 및 구조 – 작용원리' 원문 대조 (2026-12-16)

2차까지는 식약처 작용원리를 신의료기술평가보고서(PV-2024-2) 표 1.2의 **인용본**으로만 봤다. 이번에는 의료기기안심책방 품목 상세(제허24-22호)의 '모양 및 구조 – 작용원리' 원본 PDF를 직접 받아 대조했다 (`mfds/309_24-22_mechanism.pdf`).

| 항목 | 현행 식약처 원문 (안심책방, 2026-12-16 조회) | 2024 평가보고서 인용본 (표 1.2) |
|---|---|---|
| 사용목적 | "인공지능 알고리즘(RNN)으로 분석" | "인공지능 알고리즘(RNN)으로 분석" |
| 작용원리 – 알고리즘 | "딥러닝을 활용하여 심전도를 학습", "지도학습을 통해 … PAF-NSR와 … healthy-NSR로 구분하여 학습", "8 채널 데이터를 Deep Neural Network에 입력" | "순환신경망(Recurrent Neural network, RNN)을 활용하여 시계열적 심전도를 학습", "이중방향성(Bi-directional) 연결을 통해 … 정방향 및 역방향으로도 학습" |
| 작용원리 – 처리 과정 | 10초 측정 → SQL DB 업로드 → De-trending → Pan Tompkins QRS 검출로 단일 wave 10~15개 추출 → 관심 영역 추출 → DNN 추론(PAF score·Healthy normal score) → 출력 | 기재 없음 |
| 8개 리드 (I, II, V1~V6) | 있음 | 있음 |

판정과 반영
- 허가 알고리즘의 'RNN' 표기: 사용목적에 남아 있음 → **VERIFIED (사용목적 기준)**
- '양방향(Bi-directional)' 학습: 2024 인용본에만 있고 현행 작용원리에는 없음 → **CONTRADICTED (현행 문서 기준)**. 지우지 않고 '2024 평가보고서 인용본'으로 구분해 표시
- '딥러닝 · 지도학습 · Deep Neural Network': 현행 작용원리 원문 → **VERIFIED**. 2차 QA의 "'딥러닝' 용어는 허가사항 원문에 없음" 판단을 바로잡음
- 10초: 현행 작용원리에 "10초간 측정" 명시 → 입력 형식의 10초 근거를 식약처 허가사항으로 바꿈
- 쉬운 설명('?' 아이콘): 양방향 분석 문구 대신 현행 작용원리 기준(박동 추출 → 8개 리드 신호 → PAF 환자 정상 심전도 vs 건강인 정상 심전도 점수)으로 교체
- 화면: 알고리즘 칸을 '허가 제품 · 현행 식약처 허가사항 / 허가 제품 · 2024 평가보고서 인용본 / 연구 모델 · 허가 버전과 같은지 미확인' 3줄로 줄이고, 두 판본 원문은 '작용원리 원문 보기'에 원문 그대로 넣음

남은 확인 사항
- 작용원리 문서가 바뀐 시점과 경위(변경허가 여부)는 공개 자료로 확인되지 않음
