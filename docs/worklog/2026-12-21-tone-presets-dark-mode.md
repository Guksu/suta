# 4종 비주얼 톤 프리셋 다크 모드 지원 및 데모 전환기 추가

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-21 |
| 작성 | Antigravity |
| 관련 경로 | `skills/suta/patterns/layout-principles/assets/tonePresets.ts`, `tone-presets.css`, `skills/suta/scripts/palette.mjs`, `skills/suta/patterns/screen-kit/assets/screen-kit-desk.css`, `screen-kit-dashboard.css`, `demo/src/demos/layout-principles/TonePresetsShowcase.tsx`, `tone-presets-showcase.css`, `demo/src/demos/screen-kit/ScreenKitDemo.tsx`, `screen-kit-demo.css`, `demo/src/tests/tonePresets.test.ts`, `skills/suta/SKILL.md`, `skills/suta/references/tones.md`, `skills/suta/patterns/layout-principles/references/tone.md`, `README.md`, `README.ko.md` |

## 1. 개요

기존 4종 편안한 비주얼 톤 프리셋(`warm-everyday`·`clean-product`·`editorial-calm`·`crisp-commerce`)은 라이트 모드만 지원해, 다크 모드 화면 요청 시 AI가 순수 검정(`#000000`)과 형광 보라 글로우 같은 AI 슬롭 다크 화면으로 흐르기 쉬웠다. 4종 프리셋 각각에 명암비 4.5:1 이상을 통과하는 눈이 편한 다크 모드 팔레트(`data-theme="dark"`)를 추가하고, `palette.mjs --dark`·`--both` CLI와 `screen-kit` 다크 호환성, 데모 라이트/다크 전환기를 함께 갖췄다.

## 2. 작업내용

![AS-IS · TO-BE: 왼쪽은 라이트 모드 학습 홈(editorial-calm), 오른쪽은 같은 화면에 data-theme="dark"가 적용된 다크 모드 학습 홈](assets/2026-12-21-tone-presets-dark-mode.jpg)

- **4종 비주얼 톤 프리셋 다크 팔레트 및 CLI 확장 (TDD)**
  - `demo/src/tests/tonePresets.test.ts`: 4종 `darkTokens`의 `surface > canvas` 밝기 순서, 글자 3단계·강조색 짝·연한 선택 바탕·오류/완료·잠김 색 12개 명암비 짝(최소 4.88:1 이상), `tone-presets.css` 선택자 동기화, `formatPresetBlock` 출력 테스트 3건을 먼저 작성했다(Red → Green).
  - `tonePresets.ts` · `tone-presets.css`: 각 프리셋에 `darkTokens` 14종(`--color-surface`·`--color-canvas`·`--color-line`·`--color-text*`·`--color-accent*`·`--color-danger`·`--color-success`·`--disabled-*`)과 `color-scheme: dark`를 추가했다. 같은 요소(`[data-suta-tone="..."][data-theme="dark"]`)와 조상 요소(`[data-theme="dark"] [data-suta-tone="..."]`)를 모두 매칭해 `theme-toggle` 패턴(`<html data-theme="dark">`)과 바로 맞물리게 했다.
  - `scripts/palette.mjs`: `--preset <이름> --dark`(다크 블록)·`--both`(라이트+다크 블록) 옵션을 지원한다.
- **`screen-kit` 다크 모드 호환성 보강**
  - `screen-kit-desk.css` · `screen-kit-dashboard.css`: 밝은 회색으로 고정돼 있던 데스크톱 사이드바(`#fafafa`), 활성 메뉴(`#ececec`), 행 호버(`#f7f7f7`), 강한 테두리(`#d4d4d4`), 차트 기본 막대(`#dcdcdc`) 폴백을 `--color-canvas`·`--color-line`·`color-mix` 토큰 사슬로 연결했다.
- **데모 라이트/다크 전환기 및 문서 동기화**
  - `TonePresetsShowcase.tsx` · `tone-presets-showcase.css` · `ScreenKitDemo.tsx` · `screen-kit-demo.css`: `#/layout-principles`와 `#/screen-kit` 13개 전체 화면에 한·영 라이트/다크 전환 버튼을 추가했다.
  - `references/tones.md` · `SKILL.md` · `patterns/layout-principles/references/tone.md` · `README.md` · `README.ko.md`: 다크 팔레트 표·적용법·CLI 옵션과 테스트 배지(`1750 passing`)를 동기화했다.

## 3. 주의사항

- `formatPresetCss(id)`는 기존과 동일하게 라이트 `:root` 블록을 반환하므로 하위 호환이 유지된다. 라이트/다크 선택 출력은 `formatPresetBlock({ id, theme })`을 쓴다.
- 다크 모드에서 오류·완료·잠김 색(`--color-danger`·`--color-success`·`--disabled-*`)도 어두운 면 위 4.5:1 이상으로 함께 재선언되므로, 커스텀 다크 색을 덮어쓸 때 이 네 토큰의 대비도 함께 확인한다.
