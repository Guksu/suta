# screen-kit 부품에 편안한 톤 프리셋 토큰 연결

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-10 |
| 작성 | Antigravity |
| 관련 경로 | `skills/suta/patterns/screen-kit/assets/screen-kit.css`, `screen-kit-app.css`, `screen-kit-dashboard.css`, `screen-kit-detail.css`, `screen-kit-learn.css`, `screen-kit-list.css`, `screen-kit-desk.css`, `demo/src/demos/screen-kit/ScreenKitDemo.tsx`, `demo/src/demos/screen-kit/screen-kit-demo.css`, `demo/src/tests/tonePresets.test.ts`, `README.md`, `README.ko.md` |

## 1. 개요

앞선 작업에서 4가지 편안한 비주얼 톤 프리셋(`warm-everyday`·`clean-product`·`editorial-calm`·`crisp-commerce`)을 도입했지만, `screen-kit` CSS 곳곳의 선택·진행·강조 부품이 `--color-accent` 대신 `--color-text`(검정 `#1c1c1c`)나 고정 회색에 묶여 있어 프리셋을 붙여도 주 버튼 외 요소가 검정 덩어리로 남았다. 7개 `screen-kit` CSS 파일의 강조 토큰 11곳을 `--color-accent`·`--color-on-accent`·`--color-accent-text`·`--color-accent-soft` 사슬로 연결하고, `screen-kit` 데모 13개 전체 화면에서 톤 프리셋을 전환해 볼 수 있게 개선했다.

## 2. 작업내용

![AS-IS · TO-BE: 왼쪽은 기존 흑백 기본값의 학습 홈, 오른쪽은 차분한 읽기·학습 프리셋(editorial-calm)이 적용된 학습 홈](assets/2026-12-10-screen-kit-tones.jpg)

- **`screen-kit` CSS 7개 파일 강조 토큰 연결 (TDD)**
  - `demo/src/tests/tonePresets.test.ts`: 7개 `screen-kit` CSS의 선택·진행·강조 부품이 `--color-accent` 토큰 사슬을 따르는지 검증하는 단위 테스트를 먼저 추가했다(Red → Green).
  - `screen-kit.css`: 현재 탭(`.kit-tab[aria-selected='true']` 등) 글자·밑줄을 `--color-accent-text` → `--color-accent`로 연결.
  - `screen-kit-app.css`: 선택 칩(`.kit-chip`) 배경·글자를 `--color-accent` / `--color-on-accent`로, 진행 단계 막대(`.kit-step`) 채움을 `--color-accent`로 연결.
  - `screen-kit-dashboard.css`: 목표 막대(`.kit-goal-bar::before`)와 강조 막대(`.kit-chart-col[data-emphasis]`)를 `--color-accent`로 연결.
  - `screen-kit-detail.css`: 단일 선택 옵션(`.kit-pick-input:checked`)과 체크박스(`.kit-check-input:checked`)를 `--color-accent` / `--color-on-accent`로 연결.
  - `screen-kit-learn.css`: 오늘 목표 링(`.kit-learn-ring-value`)과 강의 진도 막대(`.kit-learn-bar::before`)를 `--color-accent`로 연결하고, 이어서 하기 카드 보조 글자(`--_sub`) 투명도를 70%에서 92%로 높여 유채 톤(테라코타·그린·블루)에서도 대비 4.5:1 이상을 확보했다.
  - `screen-kit-list.css`: 선택된 사진 분류 고리(`.kit-category-ring`)를 `--color-accent`로 연결.
  - `screen-kit-desk.css`: 선택된 표 행 바탕(`--kit-desk-row-selected`)을 `--color-accent-soft`로 연결.
- **`screen-kit` 데모 13개 화면에 톤 프리셋 전환기 추가**
  - `demo/src/demos/screen-kit/ScreenKitDemo.tsx` · `screen-kit-demo.css`: `.skd-frame`의 하드코딩 `--color-accent: #1c1c1c`를 걷어내고 `data-suta-tone`으로 4가지 프리셋과 `화면별 추천 톤`(사진 중심 홈·상세는 `crisp-commerce`, 주문·예약·설정·커뮤니티는 `warm-everyday`, 대시보드·업무 도구 3종은 `clean-product`, 학습·코스는 `editorial-calm`)을 전환할 수 있게 했다.
  - `README.md` · `README.ko.md`: 테스트 배지를 `1740 passing`으로 동기화했다.

## 3. 주의사항

- `crisp-commerce` 프리셋과 `layout-tokens.css` 기본값은 `--color-accent` 자체가 `#1c1c1c`이므로, 톤 프리셋을 쓰지 않는 기존 프로젝트에서는 모양이 그대로 유지된다.
- 이번 작업 브랜치(`feat/screen-kit-tone-presets`)는 PR #103(`refactor/comfort-first-skill`) 위에서 분기했다. PR #103이 머지된 뒤 이 브랜치를 이어서 머지하거나, PR 베이스를 조정하면 된다.
