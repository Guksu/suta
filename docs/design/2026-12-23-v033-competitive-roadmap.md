# 설계: suta v0.33+ 경쟁 대응 및 제품 UI 엔지니어링 로드맵

| 항목 | 내용 |
|---|---|
| 최종 갱신 | 2026-12-23 |
| 상태 | Phase 0~4 완료 — Phase 4는 커밋·PR 전, 릴리스 버전은 사용자 결정 대기 |
| 기준 버전 | `v0.32.0` (PR #113, 2026-12-23 병합) |
| 근거 조사 | `docs/research/2026-12-23-competitor-landscape.md` |
| 기본 설계 정본 | `docs/design/2026-08-19-fe-skills.md` |
| 실행 방식 | 순차 진행 (Phase 1 → 2 → 3 → 4) · 오케스트레이션 권장 |

이 문서는 `v0.32.0` 이후 `suta`가 순차적으로 구현할 4단계 로드맵의 **단일 계획·결정 정본**이다. Claude Code·Codex·Antigravity·Cursor 등 어느 코딩 에이전트가 다음 세션을 이어받더라도 이 문서 하나만 읽고 맥락·제약·완료 기준을 놓치지 않고 바로 착수할 수 있게 작성한다.

---

## 1. 전략 결정 요약 (Strategic Positioning & Non-Goals)

### 1.1 핵심 포지셔닝

`suta`는 화려한 **마케팅 랜딩 아트디렉션 경쟁**에 뛰어들지 않는다. 대신 **"실무 제품 앱·대시보드·커머스가 AI 슬롭(AI가 만든 티가 나는 과장되거나 조잡한 UI) 없이 편안하고 안 깨지게 만드는 디자인 엔지니어링 키트(Product UI Engineering Kit)"**로 자리를 못 박는다.

다른 디자인 스킬이 "예쁜 시안 한 장을 뽑는 프롬프트 규칙"에 집중할 때, `suta`는 실제 프로덕션에서 깨지는 문제(기존 화면 리모델링 시 기능 유실, 좁은 폭 넘침, 24px 미만 터치, 다크 모드 대비 붕괴, 중간 인터럽트 — 조작이나 애니메이션이 끝나기 전에 다시 누르거나 취소하는 상황 — 오류)를 **코드·실측·문서로 함께 해결**한다.

### 1.2 반드시 지킬 핵심 해자 5가지

1. **58종 검증 코드:** 설명서만 던지는 스킬이 아니라 의존성 0 바닐라 TypeScript 코어 + React 래퍼 + CSS + 1,863개 단위 테스트(Phase 2 병합 뒤 기준, 계획을 세울 때는 1,784개)를 함께 배포한다.
2. **실무 제품·한국형 모바일 관례:** 국내 앱 31곳(1,116장)과 커머스·증권·업무·학습 화면군 4분할 관례, 그리고 화면 바탕 부품(`screen-kit`, CSS 11파일 · 14개 화면 조합)을 실측 근거로 보유한다.
3. **수학적 OKLCH 3-Layer 색상 엔진:** OKLCH(사람 눈이 느끼는 밝기와 채도를 균일하게 다루는 색 공간)와 3-Layer 색상 토큰(바탕·면·글자·상태를 계층화한 변수 체계)으로 4단 표면 단조 증가, 시맨틱 4종(`info`·`success`·`warning`·`danger`), 양방향 브랜드색 파생(`palette.mjs --both`), 440/440 대비 검증을 제공한다.
4. **순수 MIT · 무텔레메트리 · 사용 문제 전용 훅:** 누구나 복사·수정할 수 있는 MIT 라이선스를 지키고, 텔레메트리(외부 서버로 사용 기록을 보내는 기능) 없이 로컬에서만 동작한다. 편집 후 훅은 취향 경고로 디자인을 위축시키지 않고 진짜 사용 문제만 잡는다.
5. **실측 공개 문화:** 같은 요청의 첫 실행 AS-IS/TO-BE 화면 비교를 공개하고, 패배 사례와 한계까지 숨기지 않고 기록한다.

### 1.3 하지 않을 것 (Non-Goals)

아래 다섯 가지는 경쟁 도구가 채택하더라도 `suta`에서는 **명시적으로 하지 않는다**.

- **컴파일된 바이너리 도입 금지:** 배포 스킬(`skills/suta/`)은 사람이 읽고 검증할 수 있는 마크다운·CSS·TypeScript·Node 스크립트로만 구성한다.
- **텔레메트리 및 외부 네트워크 통신 금지:** 설치된 스킬과 훅은 어떤 사용 데이터도 외부로 보내지 않는다.
- **유료 Pro 분기 및 기능 잠금 금지:** 핵심 규칙·패턴·검사 스크립트를 유료 티어로 쪼개지 않는다.
- **수십 종 일회성 마케팅 랜딩 테마 난립 금지:** 일회성 시각 장식 프리셋을 양산하지 않고, 검증된 4종 비주얼 톤 프리셋과 실무 제품 완성도에 집중한다.
- **편집 후 훅의 취향 경고 차단 전환 금지:** `post-edit-hook.mjs`는 읽기·조작·넘침·모션 오류 등 사용 문제 전용 원칙을 고수한다. 스타일·취향 확인은 CLI(명령줄 도구) `audit.mjs`에 남겨 둔다.

---

## 2. 전체 진행 현황 트래커 (Progress Tracker — 에이전트 공용 상태판)

> **갱신 규칙:** 각 Phase를 시작하거나 PR을 올릴 때 반드시 이 표의 `상태`(`대기` → `진행 중` → `완료`), `PR / 커밋`, `비고` 열을 함께 갱신한다. 목표 버전은 릴리스 묶음 정책에 따라 사용자 확인 후 확정한다.

| Phase | 주제 | 목표 범위(예시 버전) | 브랜치 규칙 | 상태 | PR / 커밋 | 비고 |
|---|---|---|---|---|---|---|
| Phase 0 | 경쟁 조사 및 `v0.33+` 로드맵 문서 확정 | `v0.32.0` 기준선 | `docs/v033-competitive-roadmap` | 완료 | PR #114 (`1d781cc`) | 근거 조사(`docs/research/2026-12-23-competitor-landscape.md`) + 이 설계 문서 |
| Phase 1 | 기존 화면 리모델링(Brownfield) 워크플로 + `DESIGN.md` 디자인 메모리 | `v0.33.0` | `feat/brownfield-design-memory` | 완료 | PR #115 (`3f93e6d`) | `references/brownfield.md` + `scripts/preserve.mjs` + `evals/trigger.json` |
| Phase 2 | 배포용 브라우저 실측 CLI + `v0.32` 후속 결함 수정 | `v0.34.0` | `feat/render-audit-cli-desk-fix` | 완료 | PR #116 (`9a35aa4`) | `scripts/audit-render.mjs` + `audit.mjs --url` + `screen-kit-desk.css` 2건 수정 |
| Phase 3 | README 전면 리뉴얼 + 포지셔닝 명확화 (+ 영문 진입 전략 결정) | `v0.34.x` | `docs/readme-repositioning` | 완료 | PR #117 (`71bb90a`) | **사용자 결정(2026-12-23):** 선택지 A + 진입 문서에 언어 한 줄, 맨 위 이미지는 리모델링 전후·새 측정은 "측정한 것" 절(§3 Phase 3 "결정 기록"). 작업 기록 `docs/worklog/2026-12-23-readme-repositioning.md` |
| Phase 4 | 실무 에지 케이스 스트레스 검증 체계 (`stress-check`) | `v0.35.0` | `feat/stress-check-edge-cases` | 완료 | 커밋·PR 전 | `references/stress-check.md`(최악 데이터·인터럽트·레이아웃 이동)를 진입 문서·확인 목록에 연결. 패턴 5종 수정(`bottom-sheet`·`modal-dialog`·`toast-stack`·`loading-button`·`swipe-to-delete`), `tab-indicator`는 결함 없음. 새 테스트 42개(1,821 → 1,863) |

---

## 3. Phase별 상세 설계 · 수정 범위 · 완료 기준 (Acceptance Criteria)

### 3.0 검증된 `v0.32.0` 기준선 (Baseline Snapshot)

Phase 1 착수 시점의 저장소 실측 기준값이다.

- **기준 버전:** `suta v0.32.0` (PR #113, 2026-12-23 병합)
- **패턴 및 테스트:** 패턴 **58종**, 단위 테스트 **1,784개 `it()`** (132파일, 1,906건 실행), `skills/suta` 234파일 `audit.mjs` **0 errors / 0 warnings**
- **진입 문서 예산:** `skills/suta/SKILL.md` 현재 **15,036바이트** (상한: 본문 30,000바이트 · 500줄, 여유 1,000바이트 이상 유지; `description` 1,024바이트 이하 · `": "` 금지)
- **기존 참조 문서 (`skills/suta/references/` 6종):** `catalog.md`, `checklist.md`, `defaults.md`, `design.md`, `detail.md`, `tones.md`
- **기존 배포 스크립트 (`skills/suta/scripts/` 5종):** `audit.mjs`, `auditAll.ts`, `hookCore.ts`, `palette.mjs`, `post-edit-hook.mjs`
- **해결해야 할 `v0.32.0` 후속 결함 2건 (`docs/comparisons.md` · `docs/releases/v0.32.0.md` 기록):**
  1. `skills/suta/patterns/screen-kit/assets/screen-kit-desk.css:393` — `.kit-desk-open` 버튼이 `padding: 0; line-height: 1.35`로 선언돼 행을 덮는 `::after { inset: 0 }`에 의존하면서, 버튼 요소 자체 높이가 약 21px(WCAG 2.5.8 — 웹 접근성 국제 기준의 최소 터치 크기 24px 미만)으로 측정된다.
  2. `skills/suta/patterns/screen-kit/assets/screen-kit-desk.css:624-629` — `.kit-desk-panel` (`inline-size: min(var(--kit-desk-panel, 400px), 100%)`)이 `1280px` 데스크톱 폭에서 `crm-customers` 표의 우측 열을 가린다.

---

### Phase 1: 기존 화면 리모델링(Brownfield) 워크플로 + `DESIGN.md` 디자인 메모리

- **브랜치:** `feat/brownfield-design-memory`
- **목표 및 경쟁 배경:**
  - 실무에서 AI 에이전트에게 가장 자주 떨어지는 일은 새 화면 제작보다 **브라운필드(Brownfield — 이미 동작하는 기존 코드·화면을 다듬는 작업)**다.
  - 경쟁 도구(`Impeccable`, `Unslop`, `Hallmark --before/--kept`, `Interface Design`, `Oil UI Pro`)가 강점을 보인 세 가지 — ① 기존 AI 슬롭 화면 진단·리모델링 절차 ② 고치는 도중 링크·폼·이벤트가 사라지지 않게 지키는 기계적 검증 ③ 세션이 바뀌어도 같은 프로젝트 디자인 결정을 유지하는 `DESIGN.md` 메모리 — 를 순수 MIT·의존성 0 구조로 흡수한다.

#### 산출물 및 수정 대상

| 구분 | 경로 | 상세 내용 |
|---|---|---|
| 신규 | `skills/suta/references/brownfield.md` | **기존 화면 리모델링 정본 문서.** ① 진단 단계(AI 슬롭 증상과 실제 사용 문제를 분리해 목록화) ② 덜어내기·리팩터링 3단계(중복·장식 제거 → 계층·여백·색 정리 → 접근성·반응형 마감) ③ 보존 원칙(기존 `href`·폼 필드·이벤트 핸들러·상태 관리·비즈니스 로직 삭제 금지) ④ 프로젝트 루트 `DESIGN.md` 규격(생성 시점, 기록 항목: 톤/팔레트/토큰/핵심 컴포넌트/예외 결정, 읽기 우선순위, 기존 코드와 충돌 시 해소 규칙). |
| 신규 | `skills/suta/scripts/preserveCore.ts` | **리모델링 보존 판정 순수 로직 (TDD — 테스트 주도 개발).** HTML·JSX·TSX 소스에서 `href`, `input`/`select`/`textarea`의 `name`, `onClick`/`onSubmit`/`action`, `id`, 주요 버튼·헤딩 텍스트를 정규식/경량 파서(외부 의존성 0)로 추출해 스냅샷 객체로 만들고, 리모델링 전후 스냅샷을 비교해 누락 항목 목록을 돌려준다. |
| 신규 | `skills/suta/scripts/preserve.mjs` | **보존 검증 CLI (Node 22, 의존성 0).** `node <스킬 폴더>/scripts/preserve.mjs --snapshot <경로> --out <스냅샷.json>`으로 리모델링 전 기준을 저장하고, `--verify <스냅샷.json> <경로>`로 누락을 검사한다. 누락이 1건 이상이면 파일·항목 목록을 출력하고 종료 코드 `1`로 끝낸다. |
| 수정 | `skills/suta/SKILL.md` | ① "작업 절차"에 **"기존 화면 고치기" 분기** 추가(리모델링 시작 전 `preserve.mjs --snapshot`, 프로젝트 루트 `DESIGN.md` 확인, 완료 후 `--verify`). ② "읽을 문서" 표에 `references/brownfield.md` 행 추가. ③ 본문 30,000바이트 한도(여유 1,000B 이상)·500줄 이하와 핵심 7개 절을 엄수한다. |
| 수정 | `skills/suta/references/defaults.md` | §1 "기존 화면을 다듬을 때 — 덜어내기"가 새 `references/brownfield.md`와 어긋나지 않게 정리하고(예: 옛 "강조색 1개 + 오류 빨강" 문구와 v0.32 시맨틱 4종 기준 정합), 상세 리모델링 절차와 `DESIGN.md`는 `references/brownfield.md`를 가리키도록 단일화한다. |
| 수정 | `evals/trigger.json` | 기존 화면 리모델링·AI 티 제거·기존 기능 유지하며 UI 정리 요청 케이스를 `should`에 추가하고, `shouldNot`과의 균형을 맞춘 뒤 `node scripts/evalSelection.mjs` 전체 통과를 확인한다. |
| 신규 | `demo/src/tests/preserveCore.test.ts` | TDD 단위 테스트(HTML·JSX·TSX별 `href`·폼 `name`·핸들러·`id`·버튼/헤딩 추출, 의도된 스타일 리팩터링 통과, 링크/폼 필드/핸들러 삭제 시 누락 검출, 주석/중복 처리). |
| 수정 | `README.md` · `README.ko.md` | 신규 테스트 추가에 따른 `tests` 배지 수 동기화(`scripts/validateSkills.mjs`가 강제). |

#### 완료 기준 (DoD — Definition of Done, 완료 판정 조건)

- [ ] **4단계 완료 게이트 통과:** `npm run build && npm run lint && npm test && npm run validate` 전부 통과(vitest는 `demo/` 기준 실행 포함).
- [ ] **실증 테스트:** 전형적인 바이브코딩(AI가 즉흥 생성한) 기존 화면 샘플 1~2개를 `references/brownfield.md` 절차로 리모델링해 ① `preserve.mjs --verify` 누락 **0건** ② `audit.mjs` **error 0** ③ `DESIGN.md` 생성·재사용 동작을 확인한다.
- [ ] **전후 캡처 및 워크로그:** 리모델링 샘플의 동일 화면 AS-IS/TO-BE 캡처를 `docs/worklog/assets/YYYY-MM-DD-brownfield-design-memory.jpg`에 남기고 `docs/worklog/YYYY-MM-DD-brownfield-design-memory.md`에 기록한다.
- [ ] **트래커 갱신:** 이 문서 §2 표의 Phase 1 상태를 갱신한다.

---

### Phase 2: 배포용 브라우저 실측 CLI (`audit-render.mjs` / `audit.mjs --url`) + `v0.32` 후속 결함 수정

- **브랜치:** `feat/render-audit-cli-desk-fix` (계획 때의 이름은 `feat/render-audit-cli-and-desk-fix`)
- **목표 및 배경:**
  - `skills/suta/scripts/audit.mjs`는 소스 텍스트만 읽는 정적 검사라, 브라우저가 계산한 실제 명암비·24px 미만 터치 영역·320/390/1280px 넘침·칸 밖 글자 잘림·고정 바/사이드 패널 가림을 잡지 못한다.
  - 저장소 내부의 `scripts/benchmark/measure.mjs`와 `scripts/lib/clipCheck.ts`에 검증된 측정 노하우가 이미 있지만, 이 파일들은 설치된 사용자 프로젝트에 배포되지 않는다. 이를 `skills/suta/scripts/` 안의 **독립 실행형 브라우저 실측 CLI**로 옮겨 설치된 스킬 어디서든 실행할 수 있게 만든다.
  - 동시에 `v0.32.0` 비교에서 기록된 `screen-kit-desk.css` 결함 2건을 수정하고, 새로 만든 브라우저 실측 CLI로 두 결함이 사라졌음을 기계적으로 증명한다.

#### 핵심 설계 제약 (반드시 준수)

1. **`skills/suta/scripts/` 단독 완결성:** 저장소 루트의 `scripts/benchmark/measure.mjs`나 `scripts/lib/clipCheck.ts`를 **절대 import하지 않는다**. 필요한 순수 판정 로직은 `skills/suta/scripts/renderAuditCore.ts`에 자립 구현한다.
2. **브라우저 부재 환경 안전 종료:** 실행 환경에 Playwright(브라우저 자동화 도구)나 Chromium(브라우저 엔진)이 설치되어 있지 않아도 예외 스택으로 크래시하지 않고, 설치 방법 안내 메시지와 명확한 종료 코드로 안전하게 종료한다.
3. **편집 후 훅 분리 유지:** `skills/suta/scripts/post-edit-hook.mjs`는 빠른 정적 검사 전용으로 유지한다. 브라우저 실측은 실행 시간과 외부 브라우저 의존성이 크므로 **절대 편집 후 훅에 연결하지 않는다**.

#### 산출물 및 수정 대상

| 구분 | 경로 | 상세 내용 |
|---|---|---|
| 신규 | `skills/suta/scripts/renderAuditCore.ts` | **브라우저 실측 판정·집계 순수 로직 (TDD).** 브라우저에서 수집한 DOM 좌표·계산 스타일 스냅샷을 입력받아 6종 항목을 판정한다: ① 가로 넘침(`320`·`390`·`1280px`) ② 12px 미만 글자 ③ WCAG 2.5.8(접근성 최소 터치 크기 기준) 24px 미만 터치 영역 ④ 칸 밖 글자 잘림·삐져나옴(말줄임·`sr-only` 제외) ⑤ 하단 고정 바·사이드 패널이 본문이나 표 핵심 열을 가리는 현상 ⑥ 계산된 전경/배경 명암비 4.5:1 미만. |
| 신규 | `skills/suta/scripts/audit-render.mjs` | **배포용 브라우저 실측 CLI.** 로컬 개발 서버 URL(`http://localhost:5173/...`) 또는 로컬 HTML 파일 경로를 받아 `320`·`390`·`1280px` 뷰포트에서 측정하고 사람이 읽는 요약과 `--json` 출력을 지원한다. Playwright/Chrome 탐색 실패 시 설치 안내와 함께 안전 종료한다. |
| 수정 | `skills/suta/scripts/audit.mjs` | `--url <URL\|HTML파일>` 옵션을 추가해 `audit-render.mjs`로 위임한다. 기존 정적 파일/폴더 검사 인자와 종료 코드(`0`/`1`/`2`)는 100% 하위 호환을 유지한다. |
| 수정 | `skills/suta/patterns/screen-kit/assets/screen-kit-desk.css` | **`v0.32.0` 후속 결함 2건 수정:** ① 라인 393 부근 `.kit-desk-open`의 버튼 요소 자체 높이가 `>= 24px`이 되도록 보장(`min-block-size: 24px` 및 세로 정렬 보강, 행 전체를 덮는 `::after { inset: 0 }` 클릭 영역과 포커스 링 유지). ② 라인 624–629 부근 `.kit-desk-panel`이 `1280px` 폭에서 열릴 때 테이블 우측 열을 가리지 않도록 레이아웃을 개선한다(패널 열림 상태에서 본문 영역이 패널 폭만큼 자리를 내주거나, 폭이 부족할 때 패널 폭을 탄력 축소해 우측 열 가림을 제거). |
| 수정 | `skills/suta/SKILL.md` | 작업 절차 6단계("검사하고 확인한다")와 "쓰지 않는 경우·한계" 절에 `node <스킬 폴더>/scripts/audit.mjs --url <URL>`(또는 `audit-render.mjs`) 사용법과 브라우저 필요 조건을 간결하게 반영한다. |
| 신규 | `demo/src/tests/renderAuditCore.test.ts` | `renderAuditCore.ts`의 6종 판정 로직 TDD 단위 테스트 + `screen-kit-desk.css` 두 결함(`.kit-desk-open >= 24px`, 패널 비가림 규칙) 회귀 테스트. |
| 수정 | `README.md` · `README.ko.md` | 신규 테스트 수에 맞춰 `tests` 배지 동기화. |

#### 완료 기준 (DoD)

- [ ] **4단계 완료 게이트 통과:** `npm run build && npm run lint && npm test && npm run validate` 전부 통과(`skills/suta` 전체 `audit.mjs` 0 error / 0 warn 유지).
- [ ] **Chromium 실측 증명:** 실제 Chromium에서 `crm-customers` 스타일 `1280px` 화면과 데모 `#/screen-kit`에 `audit-render.mjs`를 돌려 ① `.kit-desk-open` 높이 `>= 24px` ② 패널 열림 시 테이블 우측 열 비가림 ③ 가로 넘침 0 ④ 12px 미만 글자 0을 수치로 확인한다.
- [ ] **브라우저 미설치 폴백 확인:** Playwright/Chromium이 없는 조건(또는 경로 비활성화 테스트)에서 크래시 없이 설치 안내 메시지와 함께 안전 종료함을 확인한다.
- [ ] **전후 캡처 및 워크로그:** `screen-kit-desk` 수정 전후(AS-IS/TO-BE) 캡처를 `docs/worklog/assets/YYYY-MM-DD-render-audit-cli-and-desk-fix.jpg`에 남기고 워크로그 작성.
- [ ] **트래커 갱신:** 이 문서 §2 표의 Phase 2 상태를 갱신한다.

---

### Phase 3: README 전면 리뉴얼 + 포지셔닝 명확화 (+ 영문 진입 전략 결정)

- **브랜치:** `docs/readme-repositioning`
- **목표:** 저장소 방문자가 첫 5초 안에 `suta`의 현재 가치(`v0.32+` 3-Layer 색상 엔진, 58종 검증 코드, 실무 제품 UI 관례, Brownfield 리모델링·보존 검증, 브라우저 실측 CLI, 순수 MIT·무텔레메트리)를 한눈에 이해하게 개편한다.

#### 착수 전 사용자 확인 포인트 (필수)

> **Phase 3 첫 턴에 아래 결정을 사용자에게 먼저 확인하고 착수한다.**
> - **질문:** 영문 `SKILL.md`를 병행 배포할 것인가?
>   - **선택지 A (권장 기본):** `skills/suta/SKILL.md`는 한국어 정본 하나로 유지하고(단일 `SKILL.md` 구조·예산 유지), 글로벌 유입 문서(`README.md`·`docs/guide.en.md`·`docs/comparisons.en.md`)를 전면 강화한다.
>   - **선택지 B:** 영문 진입 스킬 또는 이중 언어 `SKILL.md`를 병행한다(`scripts/validateSkills.mjs`의 단일 `SKILL.md` 규칙 및 30,000바이트 예산·이중 유지보수 비용을 함께 조정해야 함).

#### 결정 기록 (2026-12-23, 사용자 확인)

- **영문 진입 전략: 선택지 A + 언어 한 줄.** `skills/suta/SKILL.md`는 한국어 정본 하나로 둔다. 영문 유입 문서(`README.md`·`docs/guide.en.md`·`docs/comparisons.en.md`)를 강화하고, 진입 문서 "요청 범위와 사실 정보"에 한 줄을 더한다: 보고·화면 문구·접근 이름은 요청과 프로젝트의 언어를 따르고, 패턴의 한국어 기본 문구는 그 언어로 바꾸며, 한국어 기준(해요체·`word-break: keep-all`)은 한국어 화면에만 적용한다. 같은 뜻을 `patterns/layout-principles/references/copy.md` 머리에도 둔다.
  - 선택지 B를 고르지 않은 이유: 영문 스킬을 따로 두면 두 스킬이 UI 요청에서 경쟁하고, 한 파일에 두 언어를 실으면 매 요청이 읽는 본문이 두 배가 된다. 어느 쪽이든 참조 문서와 `PATTERN.md` 100여 개는 한국어로 남아, 규칙을 고칠 때마다 두 벌을 맞춰야 한다.
- **README 대표 이미지: 새로 측정.** 계획이 예로 든 `docs/assets/v031-v032-as-is-to-be.jpg`는 suta끼리의 버전 비교라, 처음 온 사람에게 suta가 있고 없고의 차이를 보이지 못한다. 저장소에 있던 요청 3개(앱·대시보드·커머스)를 suta 없이와 현재 suta로 한 번씩 만들어 견준다.
- **새 측정의 결과와 이미지 자리(같은 날, 사용자 확인).** 요청 3개를 `claude-opus-5-6`으로 조건마다 한 번씩 만들었다(6번). suta 없이 만든 화면에도 측정한 결함(접근성 위반·가로 넘침·잘린 글자·24px 미만 터치)이 0이었고, 차이는 카드형 상자 수(화면당 6.33 : 0.67)·강조색 글자 비율(13.1% : 6.4%)·12px 미만 글자가 있는 화면(1 : 0) 같은 디자인 선택에 있었다. 이 결과를 맨 위에 두면 처음 온 사람에게 suta가 무엇을 바꾸는지 약하게 보여, README 맨 위에는 Phase 1의 리모델링 전후 캡처(`docs/worklog/assets/2026-12-23-brownfield-design-memory.jpg`, 견본 화면이라고 밝힘)를 두고 새 측정은 "측정한 것" 절에 이미지(`docs/assets/product-as-is-to-be.jpg`)·표·한계와 함께 그대로 싣는다. 전체 기록은 `docs/comparisons.md` 맨 앞 절.

#### 산출물 및 수정 대상

| 구분 | 경로 | 상세 내용 |
|---|---|---|
| 수정 | `README.md` · `README.ko.md` | ① 상단 대표 비교 이미지를 옛 `v0.14` (`docs/assets/benchmark-as-is-to-be.jpg`)에서 최신 실사용 비교 이미지(예: `docs/assets/v031-v032-as-is-to-be.jpg` 또는 최신 비교)로 교체하고 설명을 현행화한다. ② 첫 문단 포지셔닝을 "Product UI Engineering Kit" 중심으로 재정비한다(58종 코드·3-Layer 색상·Brownfield 보존 검증·브라우저 실측·사용 문제 전용 훅). ③ **"언제 `suta`를 쓰고 언제 다른 도구가 맞는지"** 정직한 선택 가이드를 추가한다. ④ 패턴 수·테스트 수 배지를 실제 숫자와 완전 동기화한다. |
| 수정 | `docs/guide.md` · `docs/guide.en.md` | Phase 1(Brownfield 워크플로, `DESIGN.md`, `preserve.mjs`)과 Phase 2(브라우저 실측 CLI `audit.mjs --url` / `audit-render.mjs`)의 설치·사용 안내를 한/영 양쪽에 대칭으로 추가한다. |

#### 완료 기준 (DoD)

- [ ] **사전 결정 반영:** 영문 `SKILL.md` 전략에 대한 사용자 확인 결과를 반영하고 기록한다.
- [ ] **검증 통과:** `npm run validate` 통과(배지 숫자·문서 링크·스킬 구조 검증 포함).
- [ ] **한/영 대칭성 확인:** `README.md`↔`README.ko.md`, `docs/guide.en.md`↔`docs/guide.md` 사이에 빠진 절이나 어긋난 수치가 없는지 교차 확인한다.
- [ ] **워크로그 및 캡처 정책:** 워크로그를 남긴다. 순수 문서 문구 정리뿐이면 `AGENTS.md` 규칙 12에 따라 화면 캡처를 생략한 이유를 한 줄로 적고, 새 비교 이미지를 생성했다면 함께 싣는다.
- [ ] **트래커 갱신:** 이 문서 §2 표의 Phase 3 상태를 갱신한다.

---

### Phase 4: 실무 에지 케이스 스트레스 검증 체계 (`stress-check`)

- **브랜치:** `feat/stress-check-edge-cases`
- **목표:** `Emil Kowalski` 계열 스킬(`break-ui`·`interrupt-ui`)의 핵심 강점인 **"일부러 깨뜨려 보는 검증"**을 `suta` 참조 문서와 핵심 패턴 코드에 흡수한다. 정상 견본 데이터에서는 멀쩡하지만 실제 운영 데이터와 거친 조작에서 무너지는 결함을 사전에 차단한다.

#### 산출물 및 수정 대상

| 구분 | 경로 | 상세 내용 |
|---|---|---|
| 신규 | `skills/suta/references/stress-check.md` | **실무 에지 케이스 스트레스 점검표.** 세 축으로 구성한다: ① **최악 데이터** — 매우 긴 한글·영문·공백 없는 문자열/URL, 목록 0건·1건·999+건, 큰 금액(10억+)·음수·소수점, 브라우저 글자 200% 확대. ② **인터랙션 인터럽트(중간 끼어들기)** — 모달·시트가 닫히는 도중 다시 열기, 스와이프 삭제 중 취소·반대 방향 전환, 제출 버튼 빠른 연타, 느린 응답 도중 화면 이탈·실패 복구. ③ **CLS(누적 레이아웃 이동 — 로딩 중 화면 요소가 갑자기 밀리는 현상)** — 이미지·스켈레톤·비동기 배지의 크기 예약, 스크롤바 유무로 인한 가로 흔들림 방지. |
| 수정 | `skills/suta/SKILL.md` · `skills/suta/references/checklist.md` | `SKILL.md` "읽을 문서" 표에 `references/stress-check.md` 연결 추가(`validateSkills.mjs` 요구). `checklist.md` §2에 에지 케이스·인터럽트 핵심 확인 항목 1~2줄 요약 추가. |
| 점검·수정 | `skills/suta/patterns/{핵심패턴}/assets/*` | `bottom-sheet`, `modal-dialog`, `toast-stack`, `loading-button`, `swipe-to-delete`, `tab-indicator` 등 핵심 패턴에서 인터럽트(닫힘 중 재오픈·연타·포인터 취소) 및 극한 텍스트 취약점을 점검하고 결함이 발견된 패턴을 수정한다. 공유 코어(`@shared-core`) 수정 시 복사본도 함께 동기화한다. |
| 추가 | `demo/src/tests/*.test.ts(x)` | 발견·수정한 에지 케이스와 인터럽트 시나리오에 대한 회귀 단위 테스트를 보강하고 `README.md`·`README.ko.md` 테스트 배지 수를 동기화한다. |

#### 완료 기준 (DoD)

- [ ] **4단계 완료 게이트 통과:** `npm run build && npm run lint && npm test && npm run validate` 전부 통과(패턴 설명 변경 시 `npm run catalog` 포함).
- [ ] **브라우저 스트레스 실확인:** 실제 브라우저에서 핵심 패턴 데모에 최악 데이터(긴 텍스트·200% 확대)와 인터럽트(닫힘 중 재오픈·빠른 연타)를 걸어 동작·포커스·CLS를 확인한다.
- [ ] **전후 캡처 및 워크로그:** 수정한 패턴 또는 스트레스 검증의 AS-IS/TO-BE 캡처를 `docs/worklog/assets/YYYY-MM-DD-stress-check-edge-cases.jpg`에 남기고 워크로그 작성.
- [ ] **트래커 갱신:** 이 문서 §2 표의 Phase 4 상태를 `완료`로 갱신한다.

---

## 4. 다른 에이전트를 위한 인수인계 프로토콜 (Cross-Agent Handoff Guide)

Claude Code·Codex·Antigravity·Cursor 등 어떤 에이전트나 새 세션에서 이 작업을 이어받더라도 아래 순서와 제약을 그대로 따른다.

### 4.1 작업 시작 순서 (필독 4단계)

1. **공통 규칙 읽기:** 저장소 루트의 `AGENTS.md`와 `docs/harness-rules.md`를 먼저 읽는다.
2. **현재 단계 확인:** 이 문서(`docs/design/2026-12-23-v033-competitive-roadmap.md`) §2 트래커에서 다음 `대기` Phase와 목표 브랜치 이름, §3의 수정 범위·완료 기준을 확인한다.
3. **직전 기록 확인:** 직전 완료 Phase의 `docs/worklog/YYYY-MM-DD-*.md`(및 최신 `docs/releases/v*.md`)를 읽어 변경된 맥락과 남은 주의사항을 파악한다.
4. **작업 브랜치 확인:** 현재 브랜치가 보호 브랜치 `main`이 아닌지 확인한다. `main`이라면 파일을 한 줄도 고치기 전에 해당 Phase 브랜치(`feat/...` 또는 `docs/...`)를 만든다.

### 4.2 절대 불변 제약 체크리스트 (8개 항목)

어느 Phase에서도 아래 8가지는 예외 없이 지킨다.

1. **보호 브랜치 `main` 편집 금지:** 모든 편집은 Phase별 작업 브랜치에서만 수행한다.
2. **`skills/suta/` 단독 완결성:** 설치되는 스킬 폴더 안의 문서(`SKILL.md`·`references/`·`PATTERN.md`)와 스크립트(`scripts/`)는 저장소 루트의 `demo/`·`scripts/`·`docs/` 경로를 언급하거나 import하지 않는다. 다른 패턴의 코어가 필요하면 복사하되 첫 줄의 `@shared-core <파일> origin: <패턴>` 헤더를 유지한다.
3. **루트 플러그인 금지 폴더 금지:** 저장소 루트가 곧 플러그인(`source "./"`)이므로 루트에 `commands/`·`agents/`·`hooks/`·`output-styles/`·`.mcp.json`을 절대 만들지 않는다. 사용자 배포 훅은 `.claude-plugin/plugin.json`과 `.codex-plugin/plugin.json` 인라인에만 두고 `skills/suta/scripts/post-edit-hook.mjs` 하나만 가리킨다.
4. **`SKILL.md` 예산·형식 엄수:** 본문은 30,000바이트(여유 1,000바이트 이상 확보)·500줄 이하로 유지하고, 핵심 7개 절(`## 우선순위`·`### 사용 문제와 취향`·`## 요청 범위와 사실 정보`·`## 읽을 문서`·`## 늘 지키는 선`·`## 끝내기 전에`·`## 패턴 색인`)을 지우지 않는다. 프론트매터(문서 맨 위 메타 정보) `description`은 1,024바이트 이하, `": "` 금지, 에이전트 명령문 금지.
5. **신규 참조 문서 연결 의무:** `skills/suta/references/`에 새 `.md` 파일을 추가하면 반드시 `skills/suta/SKILL.md`의 "읽을 문서" 표에 등록한다(`scripts/validateSkills.mjs`가 미등록 문서를 차단한다).
6. **매니페스트 버전 & README 배지 동기화:** 릴리스 시 `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json` 3곳의 `version`을 동일하게 바꾼다. 단위 테스트(`it(`) 수나 패턴 수가 바뀌면 `README.md`와 `README.ko.md`의 배지 숫자를 함께 갱신한다.
7. **git·PR 및 시크릿 규칙:** 사용자가 "커밋해줘 / PR 올려줘"라고 명시 요청했을 때만 커밋·푸시·PR을 수행한다. merge·rebase·force push·브랜치 삭제는 하지 않으며, 커밋 메시지·PR 본문에 AI 작성 표기(`Co-Authored-By` 등)를 절대 넣지 않는다. `.env`·키·시크릿 파일은 읽지도 기록하지도 않는다.
8. **화면 비교 캡처 및 워크로그 의무:** 화면 결과를 바꾸는 모든 Phase는 동일 조건 첫 실행 또는 같은 화면 전후의 AS-IS/TO-BE 이미지를 `docs/worklog/assets/{날짜}-{주제}.jpg`로 만들고(그림 안 문구는 줄 머리 `AS-IS`·`TO-BE`만), `docs/worklog/{날짜}-{주제}.md`(`docs/templates/worklog.md` 형식)와 PR 본문에 싣는다.

### 4.3 선호 협업 방식

복합 변경이 포함된 Phase 1·2·4는 **오케스트레이션 모드**로 진행하는 것을 권장한다.

- **코디네이터(메인 에이전트):** 설계 세부 확정, 작업 분할, Phase 간 정합성 검토, `SKILL.md` 예산·문서 충돌 점검, 최종 게이트 확인과 사용자 보고를 맡는다.
- **서브에이전트:** 순수 로직 + TDD 단위 테스트 작성(`preserveCore.ts`, `renderAuditCore.ts`), CSS 결함 수정 및 회귀 테스트, 브라우저 실측·스크린샷 수집처럼 경계가 뚜렷한 구현·검증 단위를 위임받는다. 서브에이전트는 git 변경 명령을 실행하지 않는다.

### 4.4 매 Phase 공통 검증 명령어 및 릴리스 절차

모든 Phase 작업이 끝나면 저장소 루트에서 아래 게이트를 순서대로 돌려 전부 통과해야 완료로 보고한다.

```bash
# 패턴 문서나 레지스트리가 바뀐 경우에만 선행
npm run catalog

# 게이트 1: 빌드 · 린트 · 단위 테스트 (vitest 단독 실행 시 작업 폴더는 demo/)
npm run build && npm run lint && npm test

# 게이트 2: 진입 스킬·패턴 구조 검증 + 선택 평가 + skills/suta 통합 검사
npm run validate
```

브라우저 실동작(게이트 3)과 모션 리뷰(게이트 4)는 해당 Phase의 완료 기준에 따라 실제 Chromium에서 계산된 스타일과 캡처로 확인한다.

**버전 릴리스 시 추가 절차:**

1. `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`의 `version`을 새 버전으로 맞춘다.
2. `docs/releases/vX.Y.Z.md` 릴리스 노트를 작성한다(직전 `docs/releases/v0.32.0.md` 형식 참고).
3. 위 공통 검증 게이트를 다시 통과시킨 뒤 사용자 승인 하에 PR을 올린다.
4. 사용자가 PR을 `main`에 병합하면 `.github/workflows/release.yml`이 자동으로 전체 검사(`lint`·`test`·`validate`·`build`)를 재실행하고 GitHub 릴리스를 발행한다.
