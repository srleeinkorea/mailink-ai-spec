# Registry 모듈: CE (유럽 MDR)

| 항목 | 내용 |
|---|---|
| 조회처 | 인증기관(Notified Body) 인증서 DB (예: BSI), EUDAMED |
| 검색어 | 회사명, 제품명 |
| 번호 체계 | 인증기관별 인증서 번호 (예: MDR 731765) |
| 확보할 원문 | 인증서, 인증 범위(Scope) 문서 |

## records에 추가로 적을 것
- 인증서 보유 회사, 등급 (Class I / IIa / IIb / III)
- 발급일, 만료일, 인증 범위
- product_match: 제품이 인증 범위나 EUDAMED 제품 등록에 명시되는지 (true/false)

## relation 판단 힌트
- 회사 인증서만 있고 제품이 명시되지 않음 → manufacturer_only (화면은 "미확인")
- EUDAMED에 제품 등록 확인 → same_product
