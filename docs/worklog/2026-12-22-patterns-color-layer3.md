# 나머지 26개 UI 패턴 CSS Layer 3 색상 토큰 일제 이행 및 다크 모드 정비

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-22 |
| 작성 | Antigravity |
| 브랜치 | `feat/patterns-color-layer3` |
| 관련 경로 | `skills/suta/patterns/{26종}/assets/*.css`, `demo/src/demos/loading-button/loading-button-demo.css`, `demo/src/tests/patternSurface.test.ts`, `README.md`, `README.ko.md` |

## 1. 개요

PR #111에서 구축한 3-Layer 색상 토큰 체계(표면 4단·선/아이콘 3단·상태·OKLCH 균일 명도 시맨틱 4종)를 기준으로 `layout-principles`·`screen-kit`을 제외한 나머지 51개 UI 패턴 CSS를 전수 감사했다. 그 결과 다크 모드 대비 깨짐, 고정 회색 폴백, 떠 있는 오버레이 경계 누락이 확인된 26개 패턴(핵심 컨트롤·오버레이 A군 21종 + 카드·제스처·보조 B군 5종)을 Layer 3 토큰 사슬로 일제 이행했다. 이를 통해 테마 전환 시 컴포넌트가 루트 토큰과 일관되게 반응하도록 정비했다.

## 2. 작업내용

![나머지 패턴 26종 Layer 3 라이트·다크 검증](assets/2026-12-22-patterns-color-layer3.jpg)

- **그룹 1 — 오버레이·내비게이션 9종 (`bottom-nav`, `bottom-sheet`, `dropdown-menu`, `hamburger-menu`, `long-press-menu`, `modal-dialog`, `toast-stack`, `tooltip`, `celebration`)**
  - 모달·시트·드로어·메뉴·토스트·툴팁·축하 카드 등 떠 있는 표면 패턴을 고도 토큰(`--color-surface-elevated`·`--color-line-elevated` 또는 `--color-line`·`--scrim`·`--shadow-raised`) 사슬로 연결했다.
  - `dropdown-menu`의 호버·포커스 배경은 떠 있는 다크 패널(`--color-surface-elevated`) 위에서 `--color-surface-hover`와 명도가 가까워지는 현상을 Chromium 실측에서 확인하고, `color-mix(in srgb, var(--color-surface-elevated, var(--color-surface, #fff)), var(--color-text, #181818) 8%)`로 보정했다.
  - `bottom-nav`의 기본/활성 글자색과 알림 배지(`--color-danger`·`--color-on-danger`·배경 링 `--color-surface`)를 토큰화해 다크 모드 대비를 확보했다.
- **그룹 2 — 입력·선택 컨트롤 9종 (`checkbox-radio`, `file-upload`, `floating-label`, `otp-input`, `quantity-stepper`, `range-slider`, `search-suggest`, `select`, `switch`)**
  - 컨트롤 테두리는 `--color-line-strong`, 보조 아이콘은 `--color-icon-muted`, 비활성 배경(`--disabled-surface`) 폴백은 `--color-surface-subtle`로 통일했다.
  - 기본 면 위 호버(`file-upload`·`quantity-stepper`)는 `--color-surface-hover`로, 떠 있는 패널 위 하이라이트(`search-suggest`·`select`)는 `dropdown-menu`와 같은 `--color-surface-elevated` 기준 `color-mix(..., 8%)`로 통일해 다크 모드 백화와 저대비를 함께 해소했다.
  - `checkbox-radio` 체크 마크와 `switch` 켜짐 상태 썸(손잡이)의 전경색을 `--color-on-accent`로 연결했고, `range-slider` 손잡이는 `--color-surface` 바탕에 `--color-accent` 테두리 조합으로 정리했다.
- **그룹 3 — 액션·진행·세그먼트·카드/제스처 8종 (`loading-button`, `progress-ring`, `segmented-control`, `swipe-to-delete`, `card-expand`, `card-stack`, `drag-to-reorder`, `edge-swipe-back`)**
  - `loading-button`의 배경·글자·호버·눌림·성공·오류 색을 `--color-accent`/`-hover`/`-active`, `--color-success`/`--color-on-success`, `--color-danger`/`--color-on-danger`에 연결하고, 스피너 색상을 `currentColor` 기반으로 변경했다. 데모 측 `demo/src/demos/loading-button/loading-button-demo.css`도 호버·눌림 공개 변수(`--loading-button-hover`·`--loading-button-active`)를 동기화했다.
  - `segmented-control`은 트랙(`--color-canvas`) 위에 한 단 높은 썸(`--color-surface-elevated` + `--color-line-elevated`)이 놓이는 대칭 계층으로 전환해 다크 모드 백화를 해소했다.
  - `swipe-to-delete`는 3종 톤(`danger`·`accent`·`default`)의 배경·전경 토큰 짝을 분리했고, `progress-ring`은 `--color-accent`, `drag-to-reorder` 손잡이는 `--color-icon-muted`에 연결했다.
- **공용 회귀 테스트 & 배지 (`demo/src/tests/patternSurface.test.ts`, `README.md`, `README.ko.md`)**
  - `patternSurface.test.ts`에 회귀 테스트 4건을 추가했다: ① 오버레이·팝오버 10종 `--color-surface-elevated` 사용 확인, ② 이행된 26종 패턴의 구형 라이트 고정 hex 폴백 금지, ③ 강조·상태 채움 패턴의 전경 대비 토큰(`--color-on-*`) 연결 확인, ④ 기본 면 호버(`--color-surface-hover`)·떠 있는 패널 호버(`--color-surface-elevated` 기준 `color-mix`) 준수 및 컴포넌트 CSS 내 `--color-*:` 직접 선언·`[data-theme="dark"]` 재정의 금지.
  - `README.md`와 `README.ko.md`의 테스트 통과 배지를 `1784 passing`으로 갱신했다.
- **검증**
  - `npm run build`, `npm run lint`, `npm test`(132개 파일 · 1,906건 실행 / `it()` 1,784건 전부 통과) 및 수정 후 `patternSurface`·`dropdownMenu`·`select`·`searchSuggest`(4개 파일 · 63건) 재통과.
  - `npm run validate` 통과(58패턴, 선택 평가 506/506, `skills/suta` 234파일 기준 `audit.mjs` **error 0 · warn 0**).
  - Chromium 실제 브라우저에서 데모 5종(`#/modal-dialog`, `#/select`, `#/loading-button`, `#/toast-stack`, `#/tooltip`, 콘솔 오류 0건)과 `clean-product` 라이트/다크 실 CSS 비교 하네스를 확인했다.

## 3. 주의사항

- 기존 공개 CSS 변수 이름(`--modal-bg`, `--select-border`, `--celebration-surface`, `--swipe-action-bg`, `--reorder-handle-color` 등)을 모두 1순위 폴백 체인에 유지했으므로, 사용자가 공개 변수를 재정의하는 하위 호환성은 100% 보존된다.
- 데모 다크 셸과의 호환성 및 사용자 프로젝트의 글자색 자동 상속을 유지하기 위해, 기존에 `color: inherit`를 쓰던 오버레이·입력 패턴(`modal-dialog`, `bottom-sheet`, `hamburger-menu`, `select`, `floating-label`, `card-expand`, `edge-swipe-back`)은 `color: var(--{패턴}-color, inherit)` 형태를 유지했다.
