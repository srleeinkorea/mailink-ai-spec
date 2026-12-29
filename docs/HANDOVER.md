# MAI-EVIDENCE HUB 인수인계 안내

처음 보는 사람이 이 저장소를 이해하고 고칠 수 있도록 정리한 문서임. (2026-12-22 기준)

---

## 1. 이 프로젝트는 무엇인가

- maiLink(마이허브 의료 AI 통합 플랫폼)에 연동된 **의료 AI 제품 25종**의 허가·임상 근거·기술 사양을 공개 자료로 모아 보여 주는 사이트임.
- 새 제품은 제품명·제조사만 입력받아 사이트에 바로 제품 화면을 만듦 (제품 추가 화면, 4장 참고).
- 사이트: https://srleeinkorea.github.io/mailink-ai-spec/
- 저장소: https://github.com/srleeinkorea/mailink-ai-spec (브랜치 `main`, GitHub Pages로 자동 배포)
- 서버·DB 없음. 정적 HTML/JS + YAML 데이터 + Python 빌드 스크립트로만 구성됨.

### 사이트에서 볼 수 있는 것

| 화면 | 주소 | 내용 |
|---|---|---|
| Overview | `#/` | 제품 목록, 분야·제조사·근거 수준 필터 |
| 제품 상세 | `#/p/{제품ID}` (예: `#/p/820`) | 제품 소개 → Spec → 인증·급여 → 근거 → 출처 |
| 비교 | `#/compare` | 제품끼리 항목 비교 |
| 제품 추가 | 숨김 기능. 입력칸 밖에서 A 키를 5번 연속 누르면 팝업이 열림 | 제품명·제조사 입력 → 제품 화면 생성. 추가한 제품 수정·삭제 |
| 자료 소개 | `#/about` | 근거 수준 A~E, 지표 기준 설명 |
| Evidence Brief | 제품 상세의 "외부 발표용 / 내부 발표용" 버튼 | 슬라이드형 근거 요약 (외부용·사내용) |

---

## 2. 데이터가 화면이 되는 흐름

```
data/*.yaml, data/*.json   ← 사람이(또는 Agent가) 고치는 원본. 값마다 출처 URL·확인일
        │  python scripts/build.py
        ▼
products.json              ← 사이트가 읽는 생성 파일 (직접 고치지 않음)
README.md 비교표 · docs/products/{ID}.md   ← 같이 자동 생성
        │  git push (main)
        ▼
GitHub Actions 검증 → GitHub Pages 배포
```

- **원칙: 생성 파일(products.json, README 비교표, docs/products/*.md)은 직접 고치지 않음.** 원본 데이터를 고치고 빌드함.
- 값을 모르면 비워 두거나 "확인 필요"로 둠. 추정값을 넣지 않음.

---

## 3. 폴더·파일 지도

### 화면 (루트)

| 파일 | 역할 |
|---|---|
| `index.html` | 사이트 본체 (화면 구조·라우팅) |
| `kt.js`, `kt.css` | 제품 상세·인증·근거 화면 그리기 |
| `deck.js`, `deck.css` | Evidence Brief 창 열기. `KT_BRIEF`에 제품별 브리프 파일 연결 |
| `mfds_docs.js` | 식약처 공개 문서 목록 (생성 파일, `scripts/build_mfds_docs.py`) |
| `paper_notes.js` | 논문별 의의 (생성 파일, `scripts/build_paper_notes.py`) |
| `journals.js` | 학술지 지표·SCIE 색인 (생성 파일, `scripts/fetch_journals.py`) |
| `add.js` | 제품 추가·수정·삭제·복원 팝업(숨김 기능)과 저장 |
| `auto.js` | 추가할 제품의 공개 DB 자동 조회와 "검증 전" 표시 |
| `evidence-charts.js` | 근거 차트 |
| `products.json` | 전체 제품 데이터 (생성 파일) |

- 파일을 고친 뒤에는 `index.html`의 `?v=날짜` 값을 바꿔야 브라우저 캐시가 갱신됨.

### 원본 데이터 (`data/`) — 자주 고치는 것

| 파일 | 내용 |
|---|---|
| `products.yaml` | 제품 기본 정보 (이름·제조사·입출력·처리 시간·출처) |
| `added_products.json` | 사이트 제품 추가 화면에서 저장한 제품 (입력 정보, 자동 수집 자료, 조사 상태) |
| `hidden_products.json` | 사이트에서 내린 제품 ID (자료는 보존) |
| `evidence.yaml`, `studies_add.yaml` | 임상 연구 목록, 근거 수준 A~E |
| `performance.yaml`, `metrics.yaml` | 대표 성능, 지표 |
| `mfds.yaml`, `regulatory_official.json` | 식약처·FDA·CE 허가 정보와 판정 (보유 / 별도 품목 / 미확인) |
| `mfds_doc_ids.txt` | 식약처 의료기기안심책방 공개 문서 ID. 한 제품이 여러 품목이면 `@820/NM=Heuron NM` 형식 |
| `mfds_documents.json` | 허가 성능 기준(목표치) 요약 |
| `neca_reports.yaml`, `reimbursement.yaml` | 신의료기술평가·급여 |
| `images.yaml` | 제품 이미지와 출처 |
| `review_fixes.yaml` | 원문 대조로 고친 값 (빌드 마지막에 적용) |

그 밖의 파일은 대부분 수집 스크립트가 만든 중간 자료임 (`biblio_oa.json`, `ctgov.json`, `figures.json` 등).

### 원문 자료 (출처 보관)

| 폴더 | 내용 |
|---|---|
| `mfds/` | 식약처 허가 성능 문서, `mfds/docs/`는 의료기기안심책방 공개 원본 PDF (`{제품ID}_{D·L}_{항목}.pdf`, D=현행·L=전환 전 허가) |
| `fda/` | FDA 510(k) Summary PDF |
| `papers/` | 인용 논문 원문 PDF. CC 라이선스가 확인된 논문만 원본 그대로 보관 (CC BY-NC 계열은 2026-12-29 사용자 결정으로 포함). 목록은 `data/paper_pdfs.json`, 추가 후 `python scripts/build_paper_pdfs.py` 실행 (화면용 `paper_pdfs.js` 생성) |
| `hta/` | 한국보건의료연구원 신의료기술평가보고서 (공공누리 4유형) |
| `reports/` | 제품별 AI 리포트 화면 PDF |
| `catalog/` | 제조사 카탈로그 |
| `img/` | 제품 이미지, `img/viewer/`는 maiLink 뷰어 캡처 |
| `prompts/` | AI Agent 지시서·구성도 (6장) |
| `hira-review/` | HIRA 디지털의료기술 심의 결과 단독 페이지 (사이트 메뉴에는 연결 안 됨, 주소로 직접 접근) |

### Evidence Brief (`brief/`)

| 파일 | 내용 |
|---|---|
| `493.html`, `493-internal.html` | **기준 브리프** (Medical Insight-ICH). 다른 제품도 이 형식을 따름 |
| `{ID}.html`, `{ID}-internal.html` | 나머지 24개 제품 브리프. 모두 공통 생성기로 생성 (2026-12-18, 768·508도 이전 완료) |
| `data/{ID}.json` | 공통 생성기용 브리프 데이터 |
| `evidence-brief.css`, `evidence-brief.js` | 493 형식 공통 디자인·넘기기 |
| `product.html`, `product.js`, `product.css` | 옛 기본 브리프 (현재 25개 모두 전용 브리프가 있어 쓰이지 않음) |
| `evidence.js`, `evidence-verified.js` | 기본 브리프용 근거 데이터 |

- **새 제품 브리프 만들기:** `brief/data/{ID}.json` 작성 → `python scripts/build_brief.py {ID}` → `deck.js`의 `KT_BRIEF`에 `{ID}`와 `'{ID}i'`(사내용) 추가.
- 브리프 HTML을 직접 고치면 다음 생성 때 덮어써짐. 고칠 내용은 `brief/data/{ID}.json`에 반영할 것.
- 사내용 브리프(`*-internal.html`)도 현재 공개 주소에 올라가 있음. 비공개 저장소로 옮길지 검토 필요.

### 스크립트 (`scripts/`)

| 구분 | 파일 | 언제 |
|---|---|---|
| 빌드 (매번) | `build.py` | 원본 데이터를 고친 뒤 항상 |
| 검증 (매번) | `validate_data.py`, `test_knowledge.py` | 푸시 전. CI도 같은 검사를 함 |
| 화면용 변환 | `build_mfds_docs.py`, `build_paper_notes.py` | 해당 원본을 고쳤을 때 |
| 브리프 | `build_brief.py` (공통) | 브리프를 만들 때 (`build_brief_768.py`는 옛 방식, 사용 안 함) |
| 수집 (가끔) | `fetch_ctgov.py`, `fetch_figures.py`, `fetch_journals.py`, `biblio_oa.py`, `figures_*.py`, `hta_studies.py`, `ledger.py` | 임상시험·그림·학술지·식약처 대장을 새로 받을 때 |
| 내부 모듈 | `knowledge.py`, `kt_review.py`, `review_fixes.py`, `audit_kt.py` | `build.py`가 불러 씀 |

### 문서 (`docs/`)

- `HANDOVER.md`: 이 문서
- AI Agent 지시서는 `prompts/` (아래 6장)
- `products/{ID}.md`: 제품별 상세 (자동 생성)
- `KT_UPDATE_2026-12-16.md`, `DESIGN_VALIDATION_2026-12-17.md`: 검토 기록
- `verification/`: 개별 항목 검증 기록

---

## 4. 자주 하는 작업

### 값 하나 고치기
```bash
pip install pyyaml
# data/ 아래 해당 YAML 수정 (출처 URL·확인일 함께)
python scripts/build.py
python scripts/validate_data.py
python scripts/test_knowledge.py
git add -A && git commit -m "..." && git push
```
- 푸시 후 GitHub Actions("Validate evidence data")와 Pages 배포가 끝나면 사이트를 새로고침해 반영을 확인함.

### 제품 추가하기
1. 사이트에서 A 키를 5번 연속 눌러(한글 입력 상태도 가능) 팝업을 열고 제품명·제조사를 입력한 뒤 "추가"를 누름
   - 자동 조회(`auto.js`): 식약처 대장(`mfds/ledger/`), 미국 FDA 510(k)(openFDA), PubMed, ClinicalTrials.gov. 진행 상황이 화면에 표시됨
   - 확인 화면: 제품명과 제조사가 원문에서 함께 확인된 자료만 미리 선택됨. 구분할 수 없는 자료는 선택하지 않은 채 이유와 함께 보여 줌. 영문 이름처럼 더 필요한 정보도 여기서 요청함
   - "최종 업로드"를 눌러야 저장됨. 그 전에는 아무것도 저장되지 않음
   - 저장에는 이 저장소의 Contents 쓰기 권한이 있는 GitHub 토큰이 필요함 (편집 모드와 같은 토큰, 브라우저에만 보관)
   - `data/added_products.json`에 저장되고 1~2분 뒤 모든 방문자에게 보임. 공개 저장소이므로 공개된 정보만 입력
2. 저장 직후 상태는 "조사 전"이며, 자동 수집 자료는 출처·조회일과 함께 "자동 수집 · 검증 전"으로 표시됨. 허가 "보유"나 근거 수준으로 표시하지 않음
   - CE (Conformité Européenne, 유럽 적합성 인증)와 급여는 제품명으로 조회할 공개 DB가 없어 자동 수집하지 않음
3. 조사: Claude Code에서 "추가된 제품 {ID} 1단계 조사 시작해줘". 결과는 기존 제품과 똑같이 `data/`의 각 파일에 같은 ID로 넣음
4. 검사까지 끝나면 `added_products.json`에서 그 제품의 `status`를 `조사 완료`로 바꾸고 빌드·푸시. 이때부터 조사한 내용이 화면에 나옴
- 임시 ID는 6자리(900000번대)로 자동 부여됨. `714`와 `9000~9099`는 목록에서 뺀 제품의 자료가 남아 있어 새 제품에 쓸 수 없음
- 입력 항목을 바꿀 때는 `add.js`의 `AD_FIELDS`와 `scripts/added_products.py`를 함께 고침. 자동 수집 저장 형식은 `auto.js`의 `auPack`과 `check_auto`를 함께 고침

### 제품 삭제·복원
- 같은 팝업의 "수정·삭제·복원"에서 함
- 추가한 "조사 전" 제품: `added_products.json`에서 자동 수집 자료까지 함께 지워짐 (화면에서 복원 불가)
- 기존 제품과 "조사 완료" 제품: `data/hidden_products.json`에 ID만 올라가 사이트 화면과 README 비교표에서 빠짐. `data/` 조사 자료, `docs/products/`, `brief/` 페이지는 그대로 남으며 직접 주소로는 열림

### 로컬에서 보기
```bash
python -m http.server 8765
# http://localhost:8765 접속
```

### 식약처 공개 문서 추가
1. 의료기기안심책방(emedi.mfds.go.kr)에서 품목 조회 → 공개 문서 ID 확인
2. `data/mfds_doc_ids.txt`에 추가, 원본 PDF는 `mfds/docs/`에 저장
3. `python scripts/build_mfds_docs.py` → `index.html`의 `mfds_docs.js?v=` 갱신

---

## 5. 작성 규칙 (요약)

- 모든 값에 출처와 확인일. 원문 쪽 번호까지 적을 수 있으면 적음.
- "보고되지 않음"(원문에 없음)과 "확인 필요"(아직 못 찾음)를 구분함.
- 같은 회사의 다른 품목 허가를 이 제품 허가로 올리지 않음 (보유 / 별도 품목 / 미확인으로 판정).
- 그림은 CC BY·CC0만 원본 사용. NC·ND 그림은 논문 수치로 다시 그림.
- 약어는 정식 명칭을 함께 적음. 예: CUPS (Clinically Uncertain Parkinsonian Syndromes, 임상적으로 불확실한 파킨슨증)
- 좋은 결과와 유의차 없는·불리한 결과를 함께 적음.

---

## 6. 이 사이트를 만드는 AI Agent 지시서

이 저장소의 `prompts/` 폴더에 있음. 공개 저장소라 사이트 주소로도 열림 (예: `/prompts/agent-architecture.html`).

| 위치 | 내용 |
|---|---|
| `prompts/overview.html` | **프로젝트 안내**: 처음 보는 사람용 쉬운 설명 (왜·무엇·사용 예·제작 방법·현재 상태·용어) |
| `prompts/case-study.html` | **구축 사례**: 추진 과정과 배운 점을 정리한 한 페이지 (왜·무엇·구조·과정·원칙·Heuron PD 사례·배운 점) |
| `prompts/kickoff-guide.html` | 프로젝트 시작 가이드 (6단계 순서, 현재 위치) — 한 페이지 |
| `prompts/architecture.html` | 시스템 아키텍처·데이터 흐름도 (한 화면) |
| `prompts/agent-architecture.html` | Agent 구성도 (브라우저로 열기) |
| `prompts/ARCHITECTURE_PROMPT.md` | 흐름도 생성 프롬프트 (입력 정보만 채워 재사용) |
| `prompts/DESIGN_GUIDE.md` | 소개 페이지·문서 공통 디자인 지침 (aitrics Dr.Answer 사이트 기준) |
| `prompts/evidence-hub-kit/` | Agent Kit v0.4. Orchestrator + 실무 Agent 10개 지시서, 의료 AI 팩, 프로젝트 설정 |
| `prompts/evidence-hub-kit/packs/medical-ai/BRIEF_FORMAT.md` | 493 기준 브리프 형식 |
| `prompts/evidence-hub-kit/packs/medical-ai/BRIEF_REQUEST.md` | 브리프 제작 요청서 양식 |
| `prompts/archive/` | 지시서 초안 v0.1·v0.2 (기록용) |
| `.claude/agents/` | **설치된 실무 Agent 10개** (Claude Code 서브에이전트). Kit 원본에서 경로만 바꾼 복사본 |
| `CLAUDE.md` | Orchestrator 규칙 (메인 세션이 총괄). 이 저장소에서 Claude Code를 열면 자동 적용 |
| `project.config.yaml` | Agent가 읽는 프로젝트 설정 (경로, 모듈, 브리프 기준) |

사용 예: 이 저장소에서 Claude Code를 열고 "project.config.yaml 기준으로 {제품 ID} 1단계 조사 시작해줘" 또는 `BRIEF_REQUEST.md`에 제품명·URL을 채워 붙여 넣음.

---

## 7. 저장소 주인이 바뀔 때

이 저장소와 사이트는 개인 GitHub 계정 `srleeinkorea`에 있음. **계정을 삭제하면 저장소와 사이트가 함께 사라지므로, 삭제 전에 이전해야 함.**

1. 저장소 이전: GitHub 저장소 Settings → Danger Zone → Transfer ownership. 받을 계정(회사 조직 계정 권장)을 입력하고, 받는 쪽에서 수락
2. GitHub Pages 확인: 새 저장소의 Settings → Pages에서 `main` 브랜치, `/ (root)`로 설정
3. 주소 교체: 사이트 주소가 `https://{새 계정}.github.io/mailink-ai-spec/`로 바뀜. 아래 파일의 `srleeinkorea`를 새 계정으로 변경
   - `index.html` (`ED_REPO`: 화면 편집 저장 위치), `README.md`, `docs/HANDOVER.md`
   - `project.config.yaml`, `prompts/evidence-hub-kit/project/examples/mailink.config.yaml`
   - `prompts/`의 안내 페이지와 `packs/medical-ai/BRIEF_FORMAT.md`, `BRIEF_REQUEST.md`
4. 확인: 빌드와 검증 실행 → 푸시 → 새 주소에서 제품 상세와 Evidence Brief가 열리는지 확인
5. 이전 계정 정리: 화면 편집 기능에 쓴 GitHub 토큰이 있으면 폐기

저장소 비밀값(Actions secrets)과 별도 도메인은 쓰지 않으므로 옮길 것이 없음.

---

## 8. 남은 과제

- 사내용 브리프를 공개 저장소에서 분리할지 결정
- 브리프 후속 확인: 본문에 제품명이 없는 논문의 귀속(9004·256·9001·768), 원문 미확인 수치(1·137·531·508)
- 설치한 Agent 10개의 인식·시험 운전
- Heuron PD 허가(제허 25-368)의 성능 문서 입수, 논문 버전과 허가 버전 대응 확인
