# GPT 방식 논문 요약 — 152편 진행 현황

기준일: 2027-01-01 (한국시간)

- 대상: 기존 논문 요약 152편
- 원문 근거 검증 및 독립 재구성: 127편 (신규 126편, 기존 검증 1편)
- 원문 전문 미확보로 작성 보류: 25편
- C 버전 내용 유지, 원문 전문 확보 후 GPT 버전 작성
- 부록·저널 지표·이해관계 정보 등 확인되지 않은 항목은 미확인으로 표기

## 제품별 현황

| 제품 | 대상 | 원문 검증 | 보류 |
|---|---:|---:|---:|
| AVIEW LCS | 10 | 8 | 2 |
| Heuron PD | 8 | 7 | 1 |
| Heuron AD | 1 | 1 | 0 |
| Medical Insight+ BI | 1 | 1 | 0 |
| Medical Insight+ Brain Hemorrhage | 4 | 4 | 0 |
| AVIEW CAC | 6 | 6 | 0 |
| Lunit INSIGHT DBT | 4 | 4 | 0 |
| Lunit INSIGHT MMG | 44 | 35 | 9 |
| Lunit INSIGHT CXR | 74 | 61 | 13 |

## 원문 미확보 목록

| 제품 | DOI / 원문 링크 | 사유 |
|---|---|---|
| AVIEW LCS | [10.2214/ajr.24.32470](https://doi.org/10.2214/ajr.24.32470) | 공개 PDF는 스페인어 초록 번역으로 전문 아님. |
| AVIEW LCS | [10.1016/j.ejrad.2021.109976](https://doi.org/10.1016/j.ejrad.2021.109976) | 출판사 미리보기만 제공. |
| Heuron PD | [10.1016/j.parkreldis.2021.03.004](https://doi.org/10.1016/j.parkreldis.2021.03.004) | 출판사 전문 구독 또는 구매 필요. |
| Lunit INSIGHT MMG | [10.1007/s00330-026-12493-9](https://doi.org/10.1007/s00330-026-12493-9) | Springer 출판사 초록 및 구독 미리보기만 제공; PMC ID 없음. GitHub PDF 없음, Library 제목/DOI 검색 및 공개 검색에서 정확한 전문 미확보. |
| Lunit INSIGHT MMG | [10.1148/ryai.250281](https://doi.org/10.1148/ryai.250281) | RSNA 출판사 전문 구독/구매 필요, ResearchGate 전문 미제공(저자 요청 방식). PMC ID·GitHub PDF 없음, Library에서 정확 일치 전문 미확보. |
| Lunit INSIGHT MMG | [10.1148/ryai.240804](https://doi.org/10.1148/ryai.240804) | RSNA 출판사 전문 구독/구매 필요. SKKU ScholarX 논문 레코드 접근 불가. PMC ID·GitHub PDF 없음 및 Library 정확 전문 미확보. |
| Lunit INSIGHT MMG | [10.1007/s00330-024-10718-3](https://doi.org/10.1007/s00330-024-10718-3) | Springer 출판사 구독 미리보기. PMC ID·GitHub PDF 없음, Library 및 공개 검색에서 정당한 전문 미확보. |
| Lunit INSIGHT MMG | [10.1148/radiol.231173](https://doi.org/10.1148/radiol.231173) | 저장 papers/10.1148_radiol.231173.pdf는 실제 다른 논문(Deep learning algorithms as a stand-alone reader or in conjunction with a human reader in a UK screening cohort, 2023-07-26 초기 초안; 10.1148/radiol.233147에 대응)의 내용이므로 제외. 정확 DOI의 RSNA 전문은 구독 필요, PMC ID 없음, Library와 공개 검색에서 정당한 전문 미확보. |
| Lunit INSIGHT MMG | [10.1007/s00330-023-10422-8](https://doi.org/10.1007/s00330-023-10422-8) | Springer 출판사 구독 미리보기. PMC ID·GitHub PDF 없음, Library 및 공개 검색에서 정확 전문 미확보. |
| Lunit INSIGHT MMG | [10.1007/s00330-023-09692-z](https://doi.org/10.1007/s00330-023-09692-z) | Springer 출판사 구독 미리보기. PMC ID·GitHub PDF 없음, Library 및 공개 검색에서 정확 전문 미확보. |
| Lunit INSIGHT MMG | [10.1177/02841851221140556](https://doi.org/10.1177/02841851221140556) | SAGE 출판사 전문 링크 열기 실패. PMC ID·GitHub PDF 없음, Library 및 공개 검색에서 정확 전문 미확보. |
| Lunit INSIGHT MMG | [10.1007/s00330-022-08718-2](https://doi.org/10.1007/s00330-022-08718-2) | Springer 출판사 구독 미리보기. PMC ID·GitHub PDF 없음, Library 및 공개 검색에서 정확 전문 미확보. |
| Lunit INSIGHT CXR | [10.1016/j.radi.2025.01.011](https://doi.org/10.1016/j.radi.2025.01.011) | PubMed와 출판사 초록·미리보기만 확인. PMC, 저장소 PDF 및 Library에 일치 원문 없음; UCC/Bangor 기관 저장소 검색에서도 원문 미확보. |
| Lunit INSIGHT CXR | [10.1097/rti.0000000000000746](https://doi.org/10.1097/rti.0000000000000746) | PubMed 및 UT Southwestern 기관 연구정보에서 초록만 확인. PMC, 저장소 PDF, Library에 일치 원문 없음; DOI 출판사 원문 접근 불가. |
| Lunit INSIGHT CXR | [10.1016/j.acra.2023.02.016](https://doi.org/10.1016/j.acra.2023.02.016) | 출판사 ScienceDirect 원문 접근 불가(초록 및 일부 절 미리보기만 확인). PMC, 저장소 PDF, Library, 서울대 기관 연구정보 원문 미확보. |
| Lunit INSIGHT CXR | [10.2214/ajr.23.29769](https://doi.org/10.2214/ajr.23.29769) | AJR 원문 HTML 및 PDF 모두 접근 불가. PMC, 저장소 PDF, Library에 일치 원문 없음. SNU 연구정보·PubMed에서 초록만 확인. |
| Lunit INSIGHT CXR | [10.1016/j.socscimed.2023.115949](https://doi.org/10.1016/j.socscimed.2023.115949) | ScienceDirect 초록/미리보기만 확인, 원문은 조직 로그인 또는 PDF 구매 필요. PMC, 저장소 PDF, Library 및 Montréal·McGill·York 기관 저장소 원문 미확보. |
| Lunit INSIGHT CXR | [10.1007/s00330-022-08593-x](https://doi.org/10.1007/s00330-022-08593-x) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |
| Lunit INSIGHT CXR | [10.1007/s00330-021-08162-8](https://doi.org/10.1007/s00330-021-08162-8) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |
| Lunit INSIGHT CXR | [10.1148/radiol.2021210578](https://doi.org/10.1148/radiol.2021210578) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |
| Lunit INSIGHT CXR | [10.1007/s00330-021-08074-7](https://doi.org/10.1007/s00330-021-08074-7) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |
| Lunit INSIGHT CXR | [10.1111/1754-9485.13105](https://doi.org/10.1111/1754-9485.13105) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |
| Lunit INSIGHT CXR | [10.1007/s00330-020-07062-7](https://doi.org/10.1007/s00330-020-07062-7) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |
| Lunit INSIGHT CXR | [10.1007/s00330-020-06771-3](https://doi.org/10.1007/s00330-020-06771-3) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |
| Lunit INSIGHT CXR | [10.1007/s00330-019-06589-8](https://doi.org/10.1007/s00330-019-06589-8) | 저장소 원문 PDF 및 PMC 전문 미확보. 정확한 원문 확보 후 검증 필요. |

※ 본 문서는 GPT 요약의 원문 접근 범위를 관리하기 위한 현황 자료이며, 원문 미확보 항목을 검증 완료로 집계하지 않음.

## 배포 전 화면 검증

- 신규 125편: 1440px PC / 390px 모바일, 밝은 / 어두운 테마 전수 자동 브라우저 검증 통과.
- 결과 표 736개 행, 용어 설명 807개, 결과 그룹 221개 표시 검증.
- 기존 1편 포함 126편: PC·모바일 C ver / GPT ver 탭 전환 전수 검증 통과.
- 대표 논문 화면 캡처 육안 확인. 논문별 전 화면 수동 육안 검증을 실시한 것은 아님.
- [최종 브라우저 자동화 검사](https://github.com/srleeinkorea/mailink-ai-spec/actions/runs/52957342597)

## 2027-01-01 추가 검수

- 87편 후속 원문 말미 대조 기록 main 기준 커밋 `4a2afbd1f8c60e83210b5ed780cbd0ad5e1430dc` 확인. [기존 126편 브라우저 QA](https://github.com/srleeinkorea/mailink-ai-spec/actions/runs/53104983528) 통과.
- 10.1148/radiol.242566: 출판사 PDF 전문 텍스트 7쪽 확인, Table 2 및 Figure 4 화면 확인. Table 2와 초록·본문의 일부 분모 불일치 명시 및 독립 요약 추가. 저작권 있는 PDF 파일은 재배포하지 않음.
- 신규 1편 포함 127편은 검증 브랜치 검사 통과 후 main 반영 대상. 공개 운영 페이지 확인은 별도 수행 대상.
