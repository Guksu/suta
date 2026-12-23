# Phase 2: 배포용 브라우저 실측 CLI (`audit-render.mjs` · `audit.mjs --url`) 및 `screen-kit-desk.css` 결함 2건 수정

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-23 |
| 작성 | Antigravity |
| 브랜치 | `feat/render-audit-cli-desk-fix` |
| 관련 경로 | `skills/suta/scripts/renderAuditCore.ts`, `skills/suta/scripts/audit-render.mjs`, `skills/suta/scripts/audit.mjs`, `skills/suta/patterns/screen-kit/assets/screen-kit-desk.css`, `skills/suta/patterns/screen-kit/PATTERN.md`, `skills/suta/SKILL.md`, `demo/src/tests/renderAuditCore.test.ts`, `demo/src/tests/screenKitDesk.test.tsx`, `docs/design/2026-12-23-v033-competitive-roadmap.md`, `README.md`, `README.ko.md` |

## 1. 개요

`docs/design/2026-12-23-v033-competitive-roadmap.md`의 Phase 2 계획에 따라, 정적 검사(`audit.mjs <경로>`)만으로는 잡기 어려운 렌더 결함(실제 계산 대비, WCAG 2.5.8 24px 미만 터치 영역, `320`·`390`·`1280px` 가로 넘침, 칸 밖 글자 잘림, 하단 고정 바·부분 옆 패널 가림)을 설치된 스킬에서도 바로 검증할 수 있는 단독 브라우저 실측 CLI(`audit-render.mjs` · `audit.mjs --url`)를 구축했다. 동시에 `v0.32.0` 비교에서 기록된 `screen-kit-desk.css` 결함 2건(`.kit-desk-open` 24px 미만 높이 및 `1280px` `.kit-desk-panel` 표 우측 열 가림)을 수정하고, 새 실측 CLI로 두 결함이 사라졌음을 증명했다.

## 2. 작업내용

![crm-customers 1280px 화면의 screen-kit-desk.css 수정 전 AS-IS와 3열 도킹 분할 패널 적용 TO-BE 비교](assets/2026-12-23-render-audit-cli-and-desk-fix.jpg)

- **배포용 브라우저 실측 순수 코어 · CLI (TDD, `skills/suta/scripts/` 단독 완결):**
  - `demo/src/tests/renderAuditCore.test.ts`: TDD(Red → Green)로 16개 단위 테스트(`it(`)를 선작성했다. CSS Color 4/rgba 파싱과 알파 합성, WCAG 2.1 명암비, URL/로컬 HTML 경로 정규화, 6개 렌더 판정 규칙(`horizontal-overflow`, `tiny-text`, `small-touch-target`, `clipped-text`, `occluded-content`, `low-contrast`) 및 리포트 포맷을 검증한다.
  - `skills/suta/scripts/renderAuditCore.ts`: 저장소 루트(`scripts/benchmark/`, `scripts/lib/`)를 참조하지 않는 완전 자립 순수 로직(Node 22 native strip-types 호환).
  - `skills/suta/scripts/audit-render.mjs`: `--widths`(기본 `320,390,1280`), `--locale`, `--wait`, `--click`, `--json`을 지원하는 배포용 브라우저 실측 CLI. Playwright가 설치돼 있으면 Playwright로, 없으면 시스템 Chrome/Chromium을 Node 22 내장 `WebSocket` CDP로 직접 실행한다. 브라우저가 없거나 `SUTA_RENDER_DISABLE_BROWSER=1` 환경에서는 예외 스택 없이 한국어 설치 안내와 정적 검사 대안을 출력하고 종료 코드 `2`로 안전 종료한다. 모달(`aria-modal="true"`)과 좁은 폭 전체 화면 오버레이(뷰포트 폭 85% 이상)는 의도된 화면 전환으로 보아 부분 옆 패널 가림 오탐에서 제외했다.
  - `skills/suta/scripts/audit.mjs`: `--url <URL|HTML파일>` 인자를 받으면 `audit-render.mjs`에 위임하도록 확장했고, 기존 정적 파일/폴더 검사와 `post-edit-hook.mjs`(빠른 정적 검사 전용)는 그대로 유지했다.
- **`v0.32.0` 후속 결함 2건 수정 (`screen-kit-desk.css` · `PATTERN.md` · 회귀 테스트):**
  - `.kit-desk-open`: `min-block-size: 24px; line-height: 1.72;`를 적용해 `display: block` 말줄임과 `::after { inset: 0 }` 행 전체 클릭 영역을 유지하면서도 버튼 요소 자체 높이를 **`18.89px → 24.08px`**(`>= 24px`, WCAG 2.5.8 충족)로 끌어올렸다.
  - `.kit-desk-panel`: `@container kit (min-width: 1024px)`에서 비고정 패널이 열릴 때(`.kit-desk-shell:has(> .kit-desk-panel:not([data-fixed]))`) `position: static` 3열 도킹 분할 레이아웃으로 전환했다. `1024~1439px`(특히 `1280px`)에서는 옆 메뉴 `200px` · 본문 `760px`(내부 표 `728px`) · 패널 `320px`(패널 내 지표 숫자 `15px`)로 균형을 맞추고, `1440px` 이상에서는 기본 `240px` · `800px`(표 `736px`) · `400px`(지표 숫자 `17px`)을 유지한다. `< 1024px` 전체 폭 오버레이와 `[data-fixed]` 동작은 유지했다.
  - `demo/src/tests/screenKitDesk.test.tsx`: 두 결함의 회귀 테스트 2건을 추가했고, 11개 `screen-kit` + 토큰 2개 병합 `auditAll` `0 error / 0 warn`을 유지했다.
- **실측 증명 (`audit.mjs --url` · Chromium `1280×740`, `1440×800`, `390×844`, `320×844`):**
  - 동일 `crm-customers` 다크(`clean-product`) 마크업에 `HEAD` vs 수정 `screen-kit-desk.css`만 교체해 `audit.mjs --url`로 비교했다.
  - AS-IS(`1280px`, `--click ".kit-desk-open"`): **`error 13`** (`small-touch-target` 12건 — `.kit-desk-open` `18.89px`, `occluded-content` 1건 — `.kit-desk-panel`이 표 우측 **`232px`**, 요소 45개 가림).
  - TO-BE(`320,390,1280px`, `--click ".kit-desk-open"` 및 닫힘 상태, `1440px` 열림 상태 모두): **`error 0, warn 0`** (`.kit-desk-open` `24.08px`, 표–패널 겹침 **`0px`**, 16px/32px 여유 간격, 전 열 잘림 0건).
  - 로컬 HTTP 서버로 띄운 빌드 데모(`#/screen-kit`)에도 `audit.mjs --url`을 실행해 SPA 동작 및 `.kit-desk-open`·패널 가림 `0건`을 확인했다.
- **문서·배지·트래커 동기화:** `skills/suta/SKILL.md` 6단계·한계 절에 `audit.mjs --url`(`audit-render.mjs`) 안내를 반영했고(본문 15,252바이트·126줄), `README.md`·`README.ko.md` 테스트 배지를 `1803 → 1821`로, 로드맵 트래커의 Phase 1(PR #115)·Phase 2 상태를 갱신했다.

## 3. 주의사항

- `audit-render.mjs`는 시각 렌더 지표 6종(가로 넘침·12px 미만 글자·24px 미만 터치·글자 잘림·고정 바/부분 옆 패널 가림·계산 대비)을 자동 측정하지만, 실제 키보드 탭 순서·스크린 리더 낭독·모션 감각은 브라우저나 기기에서 직접 확인해야 한다.
- 빌드 데모 `#/screen-kit` 스모크 검사 중 14개 임베드 화면과 데모 셸 일부 링크(`a.kit-desk-row-title`, `a.kit-cell-link` 등)에서 기존 `small-touch-target` 항목이 관찰됐다. 이는 `screen-kit`의 다른 화면 부품과 데모 셸 영역으로 Phase 2 범위 밖이므로 그대로 기록해 두며, 추후 `screen-kit` 전체 터치 영역 일괄 점검 시 참고한다.
- 다음 단계는 `docs/design/2026-12-23-v033-competitive-roadmap.md`의 **Phase 3 (`docs/readme-repositioning`)**다. 착수 첫 턴에 **영문 `SKILL.md` 병행 배포 여부**를 사용자에게 먼저 확인해야 한다.
