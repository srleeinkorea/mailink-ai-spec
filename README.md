# maiLink AI Evidence

maiLink 연동 의료 AI 제품의 임상 근거와 기술 사양을 공개 자료로 정리한 사이트입니다.

마이허브(maihub) 의료 AI 통합 플랫폼 **maiLink** 연동 제품의 스펙 비교표입니다.

- 기준 목록: 마이링크 연동 AI 22건 (2026-12-14)
- 항목 구조: General / Regulatory / Evidence / Technical / Market
- 데이터 원본: [`data/products.yaml`](data/products.yaml) — 표와 상세 페이지는 이 파일에서 자동 생성
- `확인 필요` = 아직 확인되지 않은 값

## 국내 허가분류 구분

| 구분 | 의미 |
|---|---|
| 인허가 | 식약처 의료기기 허가·인증 |
| 혁신의료기술 고시 확인 | 혁신의료기술 평가 후 고시 |
| 평가유예 신의료기술 고시 확인 / 홈페이지 등재 | 신의료기술평가 유예 대상 |
| 비의료기기 | 의료기기 비해당 (웰니스·위험도 예측 등) |

## 비교표

<!-- TABLE:START -->
### 흉부 (3)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 256 | **AVIEW LCS**<br><a href="docs/products/256.md"><img src="img/256.webp" width="160" alt="AVIEW LCS 제품 이미지"></a> | 코어라인소프트 | 평가유예 신의료기술 고시 확인 | 흉부 CT | 폐 | 폐결절, 폐암 | 결절 검출, 크기·상태 측정, Lung-RADS 분류 | CE MDR Class IIb (AVIEW LCS+) | 510(k) K201710 (Class II) | 확인 필요 | [보기](docs/products/256.md) |
| 768 | **Lunit INSIGHT CXR**<br><a href="docs/products/768.md"><img src="img/768.webp" width="160" alt="Lunit INSIGHT CXR 제품 이미지"></a> | 루닛 | 혁신의료기술 고시 확인 | 흉부 X-ray | 흉부 | 11개 주요 흉부 소견 (폐결절, 기흉, 흉수, 경화, 급성 골절 등) + 결핵 선별 지원 | 흉부 X-ray 이상 소견 탐지 | CE MDR (CXR4, 2025-05), Class IIa | 510(k) K211733 (CXR Triage, Class II). CXR4는 FDA 미신청 | ≈ 15–20 sec | [보기](docs/products/768.md) |
| 9004 | **VUNO Med-Chest X-ray**<br><a href="docs/products/9004.md"><img src="img/9004.webp" width="160" alt="VUNO Med-Chest X-ray 제품 이미지"></a> | 뷰노 | 인허가 | 흉부 X-ray | 흉부 | 결절/종괴, 경화, 간질성 음영, 흉막삼출, 기흉 (5종) + 결핵·폐렴 선별 정보 | 이상 부위 검출·표시 | 확인 필요 | 510(k) K241439 | 확인 필요 | [보기](docs/products/9004.md) |

### 유방 (3)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 293 | **CadAI-B**<br><a href="docs/products/293.md"><img src="img/293.webp" width="160" alt="CadAI-B 제품 이미지"></a> | 빔웍스 | 혁신의료기술 고시 확인 | 유방 초음파 | 유방 | 유방암 | 유방암 의심 병변 검출 | 확인 필요 | 510(k) K260086 (2026-08, CadAI-B Dx) | ≈ 0.02 sec / frame | [보기](docs/products/293.md) |
| 9001 | **Lunit INSIGHT DBT**<br><a href="docs/products/9001.md"><img src="img/9001.webp" width="160" alt="Lunit INSIGHT DBT 제품 이미지"></a> | 루닛 | 인허가 | 유방단층촬영(DBT) | 유방 | 유방암 | 의심 병변 위치 표시 + Abnormality Score | 확인 필요 | 510(k) K231470 (2023-11) · v1.1 K242652 · v1.2 K253796 | 확인 필요 | [보기](docs/products/9001.md) |
| 854 | **Lunit INSIGHT MMG**<br><a href="docs/products/854.md"><img src="img/854.webp" width="160" alt="Lunit INSIGHT MMG 제품 이미지"></a> | 루닛 | 평가유예 신의료기술 고시 확인 | 유방 촬영 | 유방 | 유방암 | 유방암 검출 (악성 가능성 점수, 병변 분류) | CE 인증 (35개국 이상 허가, 제조사) | 510(k) K211678 (2021) · K260320 (추가) | 확인 필요 | [보기](docs/products/854.md) |

### 심혈관 (6)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 236 | **AVIEW CAC**<br><a href="docs/products/236.md"><img src="img/236.webp" width="160" alt="AVIEW CAC 제품 이미지"></a> | 코어라인소프트 | 인허가 | 흉부 CT | 심장, 관상동맥 | 관상동맥질환, 죽상경화증 | 관상동맥 석회화 검출 및 점수화 | CE MDR·UKCA (제조사 연혁) | 510(k) 획득 (제조사 연혁) · 510(k) K243696 | 확인 필요 | [보기](docs/products/236.md) |
| 309 | **SmartECG-AFrisk**<br><a href="docs/products/309.md"><img src="img/309.webp" width="160" alt="SmartECG-AFrisk 제품 이미지"></a> | 딥카디오 | 혁신의료기술 고시 확인 | 심전도 (ECG) | 심장 | 심방세동, 발작성 심방세동 | 심방세동 위험 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/309.md) |
| 653 | **SmartECG-CV Risk**<br><a href="docs/products/653.md"><img src="img/653.webp" width="160" alt="SmartECG-CV Risk 제품 이미지"></a> | 딥카디오 | 비의료기기 | 심전도 (ECG) | 심장 | 심혈관질환 | 심혈관질환 위험 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/653.md) |
| 1 | **SmartECG-EF**<br><a href="docs/products/1.md"><img src="img/1.webp" width="160" alt="SmartECG-EF 제품 이미지"></a> | 딥카디오 | 평가유예 신의료기술 홈페이지 등재 | 심전도 (ECG) | 심장 | 심부전, 좌심실수축기능부전 | 심기능 저하 위험 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/1.md) |
| 686 | **XAIMED Retina AI DL-FAS**<br><a href="docs/products/686.md"><img src="img/686.webp" width="160" alt="XAIMED Retina AI DL-FAS 제품 이미지"></a> | 자이메드 | 평가유예 신의료기술 고시 확인 | 안저 사진 | 망막, 안저 | 경동맥 죽상경화증, 관상동맥석회화증 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/686.md) |
| 9011 | **닥터아이 ECAS** | 파이헬스케어 | 미인증 | 확인 필요 | 경동맥 | 경동맥 협착 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9011.md) |

### 신경 (7)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 936 | **Heuron AD**<br><a href="docs/products/936.md"><img src="img/936.webp" width="160" alt="Heuron AD 제품 이미지"></a> | 휴런 | 인허가 | 뇌 MRI | 뇌 | 확인 필요 | 뇌 위축 정량분석 | CE (제조사 연혁) | 510(k) 획득 (Heuron Beta Amyloid) | 확인 필요 | [보기](docs/products/936.md) |
| 820 | **Heuron IPD**<br><a href="docs/products/820.md"><img src="img/820.webp" width="160" alt="Heuron IPD 제품 이미지"></a> | 휴런 | 인허가 | 뇌 MRI | 뇌, 나이그로좀, 뉴로멜라닌 영역 | 신경퇴행성 파킨슨증 | 파킨슨병 진단 보조 | CE (Veuron-Brain-mN1) | 510(k) 획득 (Veuron-Brain-mN1) | 확인 필요 | [보기](docs/products/820.md) |
| 137 | **Medical Insight-CTA Aneurysm**<br><a href="docs/products/137.md"><img src="img/137.webp" width="160" alt="Medical Insight-CTA Aneurysm 제품 이미지"></a> | 퍼플에이아이 | 인허가 | 뇌 CT, CTA, 뇌CTA 영상 | 확인 필요 | 뇌동맥류 | 비파열 뇌동맥류 검출·위치 표시 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/137.md) |
| 493 | **Medical Insight-ICH**<br><a href="docs/products/493.md"><img src="img/493.webp" width="160" alt="Medical Insight-ICH 제품 이미지"></a> | 퍼플에이아이 | 혁신의료기술 고시 확인 | 뇌 CT | 뇌 | 두개내출혈, 뇌출혈 | 확인 필요 | 확인 필요 | 510(k) K240353 (2024-07) | A few seconds (manufacturer) | [보기](docs/products/493.md) |
| 456 | **Medical Insight-LVO (Infarct)**<br><a href="docs/products/456.md"><img src="img/456.webp" width="160" alt="Medical Insight-LVO (Infarct) 제품 이미지"></a> | 퍼플에이아이 | 인허가 | 뇌 CT | 확인 필요 | 뇌졸중, 뇌경색 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/456.md) |
| 9009 | **닥터아이 ADHD** | 파이헬스케어 | 미인증 | 확인 필요 | 확인 필요 | ADHD | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9009.md) |
| 9010 | **닥터아이 Aneurysms**<br><a href="docs/products/9010.md"><img src="img/9010.webp" width="160" alt="닥터아이 Aneurysms 제품 이미지"></a> | 파이헬스케어 | 미인증 | 확인 필요 | 뇌혈관 | 뇌동맥류 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9010.md) |

### 안과 (3)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 9005 | **VUNO Med-Fundus AI**<br><a href="docs/products/9005.md"><img src="img/9005.webp" width="160" alt="VUNO Med-Fundus AI 제품 이미지"></a> | 뷰노 | 인허가 | 안저 사진 | 망막 | 12가지 안저 이상 소견 (출혈, 드루젠, 녹내장성 시신경유두 이상 등) | 정상/비정상 판정 + 소견·위치 표시 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9005.md) |
| 941 | **Wisky**<br><a href="docs/products/941.md"><img src="img/941.webp" width="160" alt="Wisky 제품 이미지"></a> | 아크 | 혁신의료기술 고시 확인 | 안저 사진 | 망막, 안저, 황반 | 황반변성, 당뇨병성 망막병증, 녹내장, 당뇨 | 3대 실명질환 동시 판독 | CE 인증 | 확인 필요 | 3–5 sec | [보기](docs/products/941.md) |
| 531 | **닥터아이 X-EYE**<br><a href="docs/products/531.md"><img src="img/531.webp" width="160" alt="닥터아이 X-EYE 제품 이미지"></a> | 파이헬스케어 | 인허가 | 안저 사진 | 망막 | 당뇨병성 망막병증, 황반변성, 녹내장 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/531.md) |

### 근골격 (7)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 714 | **ClariQCT**<br><a href="docs/products/714.md"><img src="img/714.webp" width="160" alt="ClariQCT 제품 이미지"></a> | 클라리파이 | 인허가 | 척추 CT, 복부 CT | 척추 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/714.md) |
| 508 | **mai:BoneAge**<br><a href="docs/products/508.md"><img src="img/508.webp" width="160" alt="mai:BoneAge 제품 이미지"></a> | 마이허브 (maihub Corp.) | 인허가 | 골 X-ray | 손 | 성장장애, 저신장, 고신장, 성조숙/사춘기 지연, 선천성 부신과형성 | 골연령 판독, 최종 예측 키 | CE (MDD, Class IIa) | 확인 필요 | < 3 sec | [보기](docs/products/508.md) |
| 9008 | **Osteoporosis**<br><a href="docs/products/9008.md"><img src="img/9008.webp" width="160" alt="Osteoporosis 제품 이미지"></a> | 바이오메디카 | 확인 필요 | 확인 필요 | 뼈 | 골다공증 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9008.md) |
| 536 | **Pine-DXC**<br><a href="docs/products/536.md"><img src="img/536.webp" width="160" alt="Pine-DXC 제품 이미지"></a> | 신라시스템 | 인허가 | 골 X-ray | 척추 | 척추측만증 | Cobb's angle 자동 계산, Risser grade 자동 측정 | 확인 필요 | 확인 필요 | ≈ 1.1 sec | [보기](docs/products/536.md) |
| 893 | **The A DDH**<br><a href="docs/products/893.md"><img src="img/893.webp" width="160" alt="The A DDH 제품 이미지"></a> | 엠에이아이이티 | 인허가 | 근골격계 초음파 | 고관절 | 발달성 고관절 이형성증(DDH) | 영아 고관절 초음파 선별 분석 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/893.md) |
| 9003 | **The A F&A**<br><a href="docs/products/9003.md"><img src="img/9003.webp" width="160" alt="The A F&amp;A 제품 이미지"></a> | 엠에이아이티 | 인허가 | 발·발목 X-ray | 발·발목 | 발·발목 정렬 이상 | 발·발목 뼈 시각화·각도 측정 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9003.md) |
| 9002 | **The A TELE&EOS**<br><a href="docs/products/9002.md"><img src="img/9002.webp" width="160" alt="The A TELE&amp;EOS 제품 이미지"></a> | 엠에이아이티 | 인허가 | 하지 전장 X-ray | 하지 | 하지 정렬 이상 (O다리·X다리·다리 길이 차이) | 하지 정렬 시각화·각도 측정 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/9002.md) |

### 영상 처리 (2)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 9006 | **ClariCT.AI**<br><a href="docs/products/9006.md"><img src="img/9006.webp" width="160" alt="ClariCT.AI 제품 이미지"></a> | 클라리파이 | 인허가 | CT | 두부·흉부·복부 | 해당 없음 (영상 품질 개선) | 저선량 CT 노이즈 저감 | 확인 필요 | 510(k) K183460 (2019-06) · K212074 (2021-07) | 확인 필요 | [보기](docs/products/9006.md) |
| 9007 | **SwiftMR**<br><a href="docs/products/9007.md"><img src="img/9007.webp" width="160" alt="SwiftMR 제품 이미지"></a> | 에어스메디컬 | 인허가 | MRI | 전신 | 해당 없음 (영상 품질 개선) | MRI 화질 개선, 촬영 시간 최대 50% 단축 (제조사 표기) | 확인 필요 | 510(k) K220416 (2022-05) · K253775 (2026-03) | 확인 필요 | [보기](docs/products/9007.md) |

### 검진 데이터 (2)

| ID | 제품명 | 제조사 | 국내 허가분류 | 입력 데이터 | 대상부위 | 질환/상태 | 주요 기능 | CE | FDA | 처리시간 | 상세 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 656 | **ANRISK**<br><a href="docs/products/656.md"><img src="img/656.webp" width="160" alt="ANRISK 제품 이미지"></a> | 탈로스 | 비의료기기 | Other | 뇌혈관 | 뇌동맥류 | 확인 필요 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/656.md) |
| 655 | **Selvy Checkup**<br><a href="docs/products/655.md"><img src="img/655.webp" width="160" alt="Selvy Checkup 제품 이미지"></a> | 셀바스AI | 비의료기기 | Other | 확인 필요 | 당뇨, 심장질환, 뇌졸중, 치매, 간암, 위암, 대장암, 유방암, 전립선암, 폐암 (10종) | 질환 위험도·발병 확률 예측 | 확인 필요 | 확인 필요 | 확인 필요 | [보기](docs/products/655.md) |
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

- Health AI Register는 CE 인증 제품 중심 레지스트리로, 본 목록 중 등재 확인 제품은 mai:BoneAge 1건
- 인허가 등급·성능 값은 각 제조사 공식 자료로 최종 검증 필요

🌐 **사이트:** https://srleeinkorea.github.io/mailink-ai-spec/
