# Evidence Hub Agent Kit v0.4

제품별 인증·근거·사양을 공개 자료로 모아 비교 사이트를 만드는 Agent 묶음.
처음 사례는 MAI-EVIDENCE HUB (의료 AI)이지만, 분야 팩만 바꾸면 다른 분야에도 쓸 수 있음.

---

## 3단 구조

| 층 | 들어 있는 것 | 언제 바꾸나 |
|---|---|---|
| **1. Core** (`core/`) | 공통 헌장, 총괄 지시문, 실무 Agent 10개 | 거의 안 바꿈 |
| **2. 분야 팩** (`packs/`) | 수집 항목, 근거 수준, 지표, 화면 구성, 나라·기관 모듈 카드 | 분야가 바뀔 때 |
| **3. 프로젝트 설정** (`project/`) | 제품 목록, 사용할 모듈, 파일 위치, 배포 방식 | 프로젝트마다 |

- Agent 지시문에는 파일 경로나 분야 용어를 직접 쓰지 않음
  → 경로는 설정의 `paths.xxx`, 분야 규칙은 `PACK.md`를 참조
  → 그래서 Core는 그대로 두고 아래 두 층만 바꾸면 됨

## 폴더

```
evidence-hub-kit/
├─ README.md
├─ core/
│  ├─ CHARTER.md            공통 헌장 (모든 Agent가 먼저 읽음)
│  ├─ ORCHESTRATOR.md       총괄 지시문 (프로젝트 CLAUDE.md에 붙여 넣음)
│  └─ agents/               Claude Code 서브에이전트 정의 10개
│     ├─ intake.md               제품 기본 정보
│     ├─ registry-module.md      나라별 등록 DB 조회 (모듈 이름을 받아 동작)
│     ├─ registry-lead.md        보유·별도 품목·미확인 판정
│     ├─ access.md               평가·급여·가격 단계 (모듈 이름을 받아 동작)
│     ├─ evidence.md             논문·시험 등록·그림
│     ├─ appraisal.md            근거 수준·대표 성능·범위 판정
│     ├─ build-release.md        빌드·검증·배포
│     ├─ frontend.md             화면
│     ├─ content.md              요약 문장·브리프·새로 그린 도표
│     └─ qa.md                   원문 대조 검사
├─ packs/
│  ├─ medical-ai/           의료 AI 팩 (MFDS·FDA·CE / NECA·HIRA 모듈, 기준 브리프 포맷)
│  └─ _template/            새 분야용 빈 팩
└─ project/
   ├─ project.config.yaml   설정 템플릿
   └─ examples/mailink.config.yaml   적용 사례
```

## 설치 (Claude Code)

1. 이 폴더를 프로젝트 안에 `.evidence-kit/`라는 이름으로 복사
2. `core/agents/*.md`를 프로젝트의 `.claude/agents/`로 복사
3. `project/project.config.yaml`을 프로젝트 루트에 복사하고 채움
4. `core/ORCHESTRATOR.md`의 "Evidence Hub 총괄 규칙" 아래 내용을 프로젝트 `CLAUDE.md`에 붙여 넣음
5. Claude Code에서 요청
   - 예: "project.config.yaml 기준으로 1단계 조사 시작해줘"
   - 브리프: `packs/{pack}/BRIEF_REQUEST.md`에 제품명·URL을 채워 붙여 넣음

## Orchestrator가 Agent 파일이 아닌 이유
- Claude Code에서 서브에이전트는 다른 서브에이전트를 부를 수 없음
  → 총괄은 메인 세션이 맡음
  → 메인 세션이 실무 Agent 10개를 서브에이전트로 부름

## 흐름

```
조사 (동시에)    Intake · Registry 모듈(나라별) · Access(기관별) · Evidence
   ↓
판정 (차례로)    Registry Lead → Appraisal
   ↓
구축 (차례로)    Build & Release → Frontend → Content
   ↓
검사 (따로)      QA ── 반려 시 해당 Agent로
   ↓
배포             Build & Release
```

## 이렇게 바꿔 씀

| 하고 싶은 것 | 할 일 |
|---|---|
| 나라 추가 (예: 일본) | `packs/{pack}/modules/registry/`에 `PMDA.md` 추가 → 설정 `modules.registry`에 PMDA 추가 |
| 급여 기관 교체 (예: 영국) | `modules/access/`에 `NICE.md` 추가 → 설정 `modules.access` 수정 |
| 새 분야 (예: 의약품) | `packs/_template/` 복사 → `packs/drug/`로 이름 변경 → PACK.md 채움 → 설정 `pack: drug` |
| 파일 위치가 다른 기존 저장소 | 설정의 `paths`만 기존 위치로 맞춤 (`examples/mailink.config.yaml` 참고) |
| 배포 전 확인 받기 | 설정 `deploy.mode: confirm` |

## 모델 배치
- 판정·검사 (Registry Lead, Appraisal, QA): opus
- 수집·구현 (나머지 7개): sonnet
- 바꾸려면 각 Agent 파일 맨 위의 `model:` 값을 수정

## 버전
- v0.1: 역할 분류 초안 (`../archive/evidence-hub-agent-prompt_v0.1.md`)
- v0.2: 최적 조합 확정 (`../archive/evidence-hub-agent-prompt_v0.2.md`)
- v0.3: 3단 구조 키트
- v0.4: 근거 브리프 공통 구성 (이 폴더)
  - 기준 포맷 문서 `packs/medical-ai/BRIEF_FORMAT.md`: 493 Medical Insight-ICH 공개용·내부용 브리프를 장면·요소 단위로 정리 (설정 `brief.format`)
  - 요청서 `packs/medical-ai/BRIEF_REQUEST.md`: 사용자 "Evidence Brief PT 제작 지시서" 원문. 제품명·URL만 채워 메인 세션에 붙여 넣음
    → 요청서의 규칙은 BRIEF_FORMAT·PACK·CHARTER·각 Agent에 나눠 반영 (493에 없는 항목은 "493 확장" 표시)
  - PACK.md "브리프 장면": 8개 장면, 근거 요약표 5컬럼, 연구 묶음, 하위 분석, 논문별 항목 순서, 내부용 추가 항목
  - Content·Frontend: 기준 제품(`brief.reference`) 디자인을 공통 틀(`brief.component`)로 재사용, Q&A 장면 없음
  - Evidence: 그림 역할·그림 단위 라이선스, 검증 성격, 제조사 수치 불일치 기록
  - QA·Build: 공개용·내부용 전체 장면 실행 검사, 회귀 점검, 공개 URL 반영 확인
  - 헌장: "미보고" 구분, 허락 그림 표기, 저자 한계와 검토자 해석 구분, 약어 정식 명칭 병기
  - 헌장(검증 교훈): 쪽 번호 기준, 확인 깊이, 제품명 미기재 자료, 보정값/원값, 유의성 추정 금지, 검증 성격, 막힌 원문 우회 금지, Agent 보고 재확인
  - Core에서 분야 용어 제거 → PACK.md "용어 대응" 표
  - Orchestrator: 브리프 확장 절차, 설정: `style`, `brief.internal_public`, `paths.brief_data`, `paths.redraws`
