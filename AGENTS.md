# MAI-EVIDENCE HUB — 작업자 공통 안내 (AI 종류·접속 환경 무관)

이 문서는 어떤 AI(Artificial Intelligence, 인공지능) 도구나 사람이, 어떤 접속 환경에서 이 저장소를 받더라도 같은 방식으로 업무를 이어받도록 하기 위한 진입 문서임. (2027-01-02 사용자 결정, 이 프로젝트 한정)

- 특정 AI 전용 파일(`CLAUDE.md`, `.claude/agents/`)은 이 문서의 내용을 해당 도구 형식으로 옮긴 것임. 내용이 다르면 이 문서와 `docs/HANDOVER_2027-01-02.md` 2장을 따르고, 다른 점을 사용자에게 알릴 것
- 이 문서를 자동으로 읽지 않는 도구를 쓸 때는 첫 지시문에 "저장소의 `AGENTS.md`를 먼저 읽을 것"을 넣을 것

## 1. 이식성 원칙

1. 업무 재개에 필요한 정보는 모두 이 공개 저장소 안에 둠. 대화 기록, 특정 AI의 기억 기능, 특정 PC의 폴더, 비공개 저장소를 알아야만 이어갈 수 있는 상태를 만들지 않음
2. 규칙과 절차는 특정 AI의 기능(하위 작업자, 전용 명령, 전용 설정 파일) 없이도 수행할 수 있게 적음. 전용 기능은 있으면 쓰는 선택 사항임
3. 요청을 처리할 때마다 인수인계 문서(`docs/HANDOVER_2027-01-02.md` 또는 그 뒤 날짜의 문서)를 갱신해 저장소에 올림. 다음 작업자는 그 문서만으로 이어받음
4. 실행하지 못한 단계(빌드, 검증, 원문 확인, 화면 확인, 배포)는 실행한 것처럼 적지 않음. 무엇을 왜 못 했는지 보고와 인수인계 문서에 남김
5. 접근 토큰, 비밀번호, 개인 정보는 저장소에 적지 않음. 공개 저장소임
6. 규칙이나 절차를 바꾸면 이 문서, `CLAUDE.md`, 인수인계 문서 2장을 함께 고침

## 2. 읽는 순서

1. 이 문서
2. `docs/HANDOVER_2027-01-02.md`: 현재 상태, 규칙(2장), 남은 일과 결정 대기 항목(6장), 미확인 사항(7장). 더 뒤 날짜의 `docs/HANDOVER_*.md`가 있으면 그것이 우선
3. `docs/HANDOVER.md`: 폴더·파일 구조와 자주 하는 작업
4. `project.config.yaml`: 경로, 빌드 명령, 배포 방식
5. 작업 종류에 맞는 `prompts/`의 프롬프트 (인수인계 문서 5장)

저장소를 내려받을 수 없고 웹 열람만 되는 환경에서는 아래 주소로 같은 파일을 읽음

- `https://raw.githubusercontent.com/srleeinkorea/mailink-ai-spec/main/AGENTS.md`
- `https://raw.githubusercontent.com/srleeinkorea/mailink-ai-spec/main/docs/HANDOVER_2027-01-02.md`
- 그 밖의 파일도 `https://raw.githubusercontent.com/srleeinkorea/mailink-ai-spec/main/{경로}` 형식

## 3. 지켜야 할 규칙

규칙의 원문은 `docs/HANDOVER_2027-01-02.md` 2장임. 요지는 다음과 같음

- 보고와 안내는 한국어. 화면과 문서는 "-함/-음/-임"체, 안내 문구는 "~ 바람", "~할 것"
- 약어는 정식 명칭(영문, 한국어 뜻)을 함께 적음
- 사용자 지시는 재확인 없이 먼저 실행하고 나중에 보고함. 범위를 임의로 바꾸지 않음
- 인력 대체를 암시하는 표현 금지. 판독 방식의 비교로 씀
- 학술 문헌에서 확인된 표준 용어 사용 (recall = 소환, breast density = 유방 치밀도, interval cancer = 간격암, DCIS = 관상피내암)
- 생성 파일(`products.json`, README 비교표, `docs/products/*.md`, `brief/{id}.html`)은 직접 고치지 않음. 원천 데이터를 고치고 빌드함
- 수치는 지어내지 않음. 확인하지 못한 칸은 비우거나 "확인 필요". 전문 확인과 초록만 확인을 구분해 적음
- 653·655·656은 "의료기기 비해당"으로 표기하고 "식약처가 판정함"이라고 쓰지 않음

## 4. 환경별 수행 방법

작업을 시작할 때 자기 환경이 아래 어디에 해당하는지 먼저 확인하고, 할 수 없는 단계는 다음 작업자 몫으로 인수인계 문서에 남김

| 환경 | 할 수 있는 일 | 할 것 |
|---|---|---|
| 저장소 쓰기 + Python 실행 가능 | 전부 | 5장 절차대로 수정 → 빌드·검증 → `main`에 올림 |
| 저장소 읽기 + Python 실행 가능, 쓰기 불가 | 수정과 검증까지 | 변경 내용을 패치(diff) 또는 파일 전체로 사용자에게 전달. 사용자가 올리거나 쓰기 권한을 연결함 |
| 저장소 쓰기 가능, Python 실행 불가 | 원천 데이터·화면 코드·문서 수정 | 생성 파일은 손대지 않음. 원천 데이터를 고쳤으면 "빌드 미실행"을 인수인계 문서에 적음. 올린 뒤 GitHub Actions의 "Validate evidence data" 결과를 확인함 |
| 웹 열람만 가능(대화형 AI) | 읽기, 검토, 초안 작성 | 고칠 파일 경로, 고칠 줄, 바꿀 내용을 그대로 붙여 넣을 수 있는 형태로 사용자에게 줌 |
| 외부 인터넷 접속 불가 | 저장소 안의 자료로 하는 작업 | 원문 대조가 필요한 값은 고치지 않고 "확인 필요"로 둠 |

- 하위 작업자 기능이 없는 AI: `CLAUDE.md`의 진행 순서(조사 → 판정 → 구축 → 검사 → 배포)를 혼자 차례로 수행함. 역할별 지시서는 `prompts/evidence-hub-kit/core/agents/*.md`에 있음. 검사(qa)는 만든 작업과 분리해 처음부터 다시 읽는 방식으로 함
- `project.config.yaml`의 `models`(judge, worker)는 특정 AI의 모델 이름임. 다른 AI에서는 판정에 가장 성능이 높은 모델을, 반복 작업에 일반 모델을 쓰는 뜻으로 읽음
- 비공개 저장소(`srlee-pc-archive`)와 PC 폴더(`C:\SRLEE\...`)의 자료는 참고용임. 접근할 수 없어도 업무를 이어갈 수 있어야 하며, 접근을 전제로 작업하지 않음

## 5. 공통 작업 절차

```
git clone https://github.com/srleeinkorea/mailink-ai-spec.git
cd mailink-ai-spec
pip install pyyaml
python scripts/build.py
python scripts/validate_data.py
python scripts/test_knowledge.py
python -m http.server 8766
```

- 필요한 것: Git, Python 3.12 안팎, PyYAML. 그 밖의 설치는 필요 없음. `python` 명령이 없으면 `python3`를 씀
- 한글 깨짐 방지: Python 실행 시 환경 변수 `PYTHONIOENCODING=utf-8`을 둠
- 배포: `git fetch` → `origin/main` 위에서 수정 → 빌드·검증 → 커밋 → `git push origin HEAD:main`. `project.config.yaml`의 `deploy.mode`가 `auto`이면 확인 없이 올리고, `confirm`이면 사용자에게 먼저 물음
- 여러 작업자가 같은 `main`에 올리므로 푸시 직전에 다시 `git fetch`할 것
- 화면 코드나 데이터를 바꾸면 `index.html`과 `kt.js`의 캐시 버전 문자열(`?v=...`)을 올림. 현재 값은 인수인계 문서 3장 참조
- 올린 뒤 1~3분 지나 `https://srleeinkorea.github.io/mailink-ai-spec/`에서 반영을 확인함. 확인하지 못했으면 그렇게 보고함

### 운영체제 차이 주의 (줄바꿈)

- 저장소의 일부 파일은 줄바꿈이 CRLF(Windows 방식)로 들어가 있음: `products.json`, `data/knowledge_graph.json`, `docs/products/256.md`, `docs/products/768.md` 등 16개 (`git ls-files --eol`로 확인)
- Linux·macOS에서 빌드하면 내용이 같아도 이 파일들이 통째로 바뀐 것으로 나옴. 커밋 전에 아래로 확인함

```
git diff --ignore-cr-at-eol --stat
```

- 위 명령에 나오지 않는 생성 파일은 줄바꿈만 바뀐 것이므로 `git checkout -- {파일}`로 되돌리고 커밋에 넣지 않음. 위 명령에 나오는 파일은 실제 내용이 바뀐 것이므로 그대로 커밋함
- 파일을 직접 고칠 때는 그 파일의 기존 줄바꿈과 인코딩(UTF-8)을 유지함

## 6. 인수인계 문서에 남길 것

- 한 일, 커밋 번호, 바뀐 캐시 버전
- 실행한 검증과 결과, 실행하지 못한 검증과 이유
- 사용자 결정 대기 항목, 새로 발견한 문제
- 작업 환경의 제약으로 하지 못한 일(다음 작업자가 이어서 할 일)
