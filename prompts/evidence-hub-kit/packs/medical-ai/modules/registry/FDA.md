# Registry 모듈: FDA (미국 식품의약국)

| 항목 | 내용 |
|---|---|
| 조회처 | 510(k) Premarket Notification DB, De Novo DB, PMA DB |
| 검색어 | 회사명 (영문 법인명), 제품명, 이전 제품명 |
| 번호 체계 | K###### (510k), DEN###### (De Novo), P###### (PMA) |
| 확보할 원문 | Summary PDF (성능 시험 포함) |
| 원문 저장 | sources/FDA/K######.pdf |

## records에 추가로 적을 것
- Product Code, Regulation Number, 결정일
- 등록 용도 (Indications for Use)

## relation 판단 힌트
- 이름은 같아도 용도가 다르면 (예: 판독 우선순위 지정용 Triage판) → separate_product
- 같은 이름·다른 버전이 여러 건이면 모두 기록하고 버전을 적음

## Appraisal에 넘길 것
- Summary의 성능 시험: 표본 수, 판독자 수, 지표와 값 (AUROC·민감도·특이도 등)
