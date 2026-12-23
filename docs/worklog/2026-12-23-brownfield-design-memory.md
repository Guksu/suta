# Phase 1: 기존 화면 리모델링(Brownfield) 워크플로·기능 보존 검사기(`preserve.mjs`)·`DESIGN.md` 메모리 도입

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-23 |
| 작성 | Antigravity |
| 브랜치 | `feat/brownfield-design-memory` |
| 관련 경로 | `skills/suta/references/brownfield.md`, `skills/suta/scripts/preserveCore.ts`, `skills/suta/scripts/preserve.mjs`, `skills/suta/SKILL.md`, `skills/suta/references/defaults.md`, `evals/trigger.json`, `demo/src/tests/preserveCore.test.ts`, `docs/design/2026-12-23-v033-competitive-roadmap.md`, `README.md`, `README.ko.md` |

## 1. 개요

`docs/design/2026-12-23-v033-competitive-roadmap.md`의 Phase 1 계획에 따라, 이미 동작하는 기존 화면(브라운필드)이나 바이브코딩으로 뽑아낸 AI 슬롭 화면을 기능을 깨지 않고 다듬는 전용 워크플로와 기계적 보존 검증 CLI(`preserve.mjs`), 그리고 세션 간 디자인 결정을 고정하는 프로젝트 디자인 메모리(`DESIGN.md`) 규격을 도입했다. 모든 구현은 의존성 0·순수 Node 22·MIT 원칙을 유지하며 `skills/suta/` 단독 완결성 제약을 준수했다.

## 2. 작업내용

![기존 바이브코딩 주문 관리 화면 AS-IS와 brownfield.md 3단계 리모델링 TO-BE 비교](assets/2026-12-23-brownfield-design-memory.jpg)

- **보존 검증 순수 코어 및 CLI (TDD):**
  - `demo/src/tests/preserveCore.test.ts`: TDD(Red → Green)로 19개 단위 테스트(`it(`)를 선작성했다. HTML·JSX·TSX·Vue·Svelte 대상 필터, 중괄호·따옴표 인식 태그 스캔, 주석·`<script>`·`<style>` 제거 시 `https://` URL 및 영문 축약형 보존, 파일 간 교차 ID 참조 판정, 중복 버튼 통합 통과, 필수 계약 누락(`error`)과 문구/미참조 ID 변경(`warn`) 구분, `--ignore` 면제를 검증한다.
  - `skills/suta/scripts/preserveCore.ts`: 의존성 0·Node 22 native strip-types 호환 순수 로직. 필수 계약 4종(링크 `href`·`to`, 폼 필드 `name`, 액션 `form action`·클릭/제출/입력 핸들러, `for`/`htmlFor`/`#id`/`aria-*` 참조 ID)을 `error`로, 참고 항목 3종(미참조 ID, `h1`~`h6` 제목, `<button>` 문구·`aria-label`)을 `warn`으로 분류한다.
  - `skills/suta/scripts/preserve.mjs`: `--snapshot <경로...> [--out <파일.json>]`과 `--verify <스냅샷.json> <경로...> [--json] [--strict] [--ignore <kind:value>]`를 지원하는 CLI(종료 코드: 통과 `0`, 누락·위반 `1`, 인자·경로·JSON 오류 `2`).
- **브라운필드 정본 문서·진입 스킬·트리거 평가:**
  - `skills/suta/references/brownfield.md`: 시작 전 안전장치(`preserve.mjs --snapshot` + `DESIGN.md` 확인), 진단(실제 사용 문제 vs AI 슬롭 분리 + 최소 개입 원칙), 3단계 리모델링 절차(덜어내기 → 위계·색·여백 정리 → 접근성 마감 및 기계 검증), 프로젝트 루트 `DESIGN.md` 6항목 규격·예시 템플릿·충돌 해소 규칙을 정리했다.
  - `skills/suta/references/defaults.md`: §1 색 정리 문구를 `v0.32` 시맨틱 4종(`info`·`success`·`warning`·`danger`) 기준으로 정합화하고 `references/brownfield.md` 포인터와 `palette.mjs --both` 안내를 맞췄다.
  - `skills/suta/SKILL.md`: 우선순위 2번과 작업 절차 1·6단계에 `DESIGN.md` 및 `preserve.mjs` 스냅샷·검증 흐름을 추가하고 "읽을 문서" 표에 `references/brownfield.md`를 연결했다(본문 14,878바이트·126줄, `description` 971바이트로 예산 여유 충분).
  - `evals/trigger.json`: 기존 화면 리모델링·기능 보존·`DESIGN.md` 요청 4건을 `should`에 추가해 선택 평가 `510/510` 통과를 확인했다.
- **실제 바이브코딩 화면 리모델링 실증 및 전후 캡처:**
  - 성수국수 주문 관리 대시보드(보라 그라데이션·카드 3중 중첩·파스텔 배지·중복 버튼·개발 문구·`10px` 글자·`transition: all` 포함, 실동작 링크 4·폼 필드 3·액션 10·참조 ID 5)를 `references/brownfield.md` 절차로 리모델링하고 6항목 `DESIGN.md`를 작성했다.
  - `preserve.mjs --verify`: **`error 0, warn 1`**(필수 계약 100% 보존; `warn 1`은 의도적으로 제거한 `<h1>`의 `(데모)` 개발 문구 정리 확인).
  - `audit.mjs`: AS-IS **`error 4, warn 48`** → TO-BE **`error 0, warn 0`**(예외 주석 0건; 추출 CSS `auditMotion` 기준 `error 8` → `0`).
  - Chromium 실측 가로 넘침: AS-IS(`390px` `+473px`, `320px` `+543px`) → TO-BE(`1280px`·`390px`·`320px` 모두 **`0px`**), 모든 클릭·검색·필터·폼 제출·`aria-controls` 토글 정상 동작 확인.
  - 동일 화면 `1280×820` 전후 비교 이미지를 `docs/worklog/assets/2026-12-23-brownfield-design-memory.jpg`에 저장했다.
- **문서·배지 동기화:** `README.md`·`README.ko.md` 테스트 배지를 `1784 → 1803`으로 갱신하고, `docs/design/2026-12-23-v033-competitive-roadmap.md` §2 트래커에서 Phase 0 완료(PR #114)와 Phase 1 진행 상태를 반영했다.

## 3. 주의사항

- `preserve.mjs`는 소스 텍스트 기반 경량 스캐너다. 동적으로 생성되는 라우트 목록이나 외부 설정 파일에서 주입되는 이벤트 바인딩은 정적 스냅샷만으로 모두 잡히지 않으므로, 리모델링 후 주요 사용자 흐름은 브라우저에서 직접 눌러 확인해야 한다.
- `preserve.mjs --snapshot`으로 만든 `.suta-snapshot.json`은 임시 확인 파일이므로 리모델링 검증을 마친 뒤 작업 폴더에서 삭제해야 한다.
- 다음 단계는 `docs/design/2026-12-23-v033-competitive-roadmap.md`의 **Phase 2 (`feat/render-audit-cli-and-desk-fix` — 배포용 브라우저 실측 CLI `audit-render.mjs`/`audit.mjs --url` + `screen-kit-desk.css` 2건 수정)**다. Phase 1 PR 병합 후 트래커의 Phase 1 상태를 `완료`와 PR 번호로 갱신한다.
