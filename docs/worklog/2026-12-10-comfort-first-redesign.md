# 스킬 경량화 및 편안한 디자인 중심 재편

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-10 |
| 작성 | Antigravity |
| 관련 경로 | `skills/suta/SKILL.md`, `skills/suta/references/tones.md`, `skills/suta/references/defaults.md`, `skills/suta/references/design.md`, `skills/suta/references/detail.md`, `skills/suta/references/checklist.md`, `skills/suta/patterns/layout-principles/assets/tonePresets.ts`, `skills/suta/patterns/layout-principles/assets/tone-presets.css`, `skills/suta/scripts/palette.mjs`, `skills/suta/scripts/hookCore.ts`, `demo/src/demos/layout-principles/TonePresetsShowcase.tsx`, `demo/src/tests/tonePresets.test.ts`, `demo/src/tests/hookCore.test.ts` |

## 1. 개요

기존 `suta`는 접근성·정적 검사 오류를 0으로 만드는 데는 효과가 있었지만, "10명이 봤을 때 5명 이상이 편안함을 느끼는, AI 슬롭 없는 디자인"이라는 본래 목표에서 멀어져 있었다. 진입 문서와 핵심 참조 문서가 130KB를 넘겨 모델이 실제로 읽지 못했고, 브랜드색이 없을 때 무조건 흑백(`#1c1c1c` + `#f3f3f3`)을 강제하면서 사진이 없는 화면이 흑백 와이어프레임처럼 죽어 보였다. 또한 편집 후 훅이 스타일 취향 경고까지 매번 내보내 모델이 방어적으로 위축되는 부작용이 있었다. 기존 58종 패턴과 사용 문제 안전망은 그대로 살리면서, 스킬 문서를 대폭 경량화하고 4가지 편안한 비주얼 톤 프리셋과 사용 문제 중심 훅으로 재편했다.

## 2. 작업내용

![AS-IS · TO-BE: 왼쪽은 사진 없는 화면에 흑백을 강제한 기존 기본값, 오른쪽은 따뜻한 일상 톤 프리셋(warm-everyday)](assets/2026-12-10-comfort-redesign.jpg)

- **편안한 비주얼 톤 프리셋 4종 구축 (TDD)**
  - `skills/suta/patterns/layout-principles/assets/tonePresets.ts` · `tone-presets.css`: 브랜드색이 없는 새 화면에서 흑백에 갇히지 않고 서비스 성격·사진 유무에 맞춰 고를 수 있는 4가지 프리셋(`warm-everyday`, `clean-product`, `editorial-calm`, `crisp-commerce`)을 추가했다.
  - `demo/src/tests/tonePresets.test.ts`: 모든 프리셋의 글자 3단계·강조색 위 글자·선택 바탕 위 글자가 명암비 4.5:1 이상이며 탁한 색(`muddy`)·파스텔이 아님을 단위 테스트 6건으로 검증한다.
  - `skills/suta/scripts/palette.mjs`: `--presets`, `--preset <이름>` 옵션을 추가해 CLI에서 바로 `:root` 토큰 블록을 뽑을 수 있게 했다.
- **편집 후 훅을 사용 문제 중심으로 경량화 (TDD)**
  - `skills/suta/scripts/hookCore.ts` · `demo/src/tests/hookCore.test.ts`: 편집 후 훅(`hookResponse`)이 `error`(차단)와 `USABILITY_WARN_RULES`(사용 문제 warn)만 보고하고, 스타일·취향 warn(`spacing-off-scale`, `radius-variety`, `status-dot` 등)은 편집 중 침묵하게 바꿨다. 취향 검사는 필요할 때 `audit.mjs` CLI로 실행한다.
- **진입 스킬과 핵심 참조 문서 73% 경량화**
  - `skills/suta/references/tones.md` 신규 작성(4.4KB): 4가지 비주얼 톤 프리셋과 편안한 인상을 지키는 5가지 긍정 원칙을 정리했다.
  - `skills/suta/SKILL.md` (30.0KB → 14.3KB, 자동 생성 색인 제외 본문 ~9KB), `defaults.md` (52.8KB → 6.5KB), `checklist.md` (20.5KB → 2.7KB), `design.md` (10.9KB → 3.8KB), `detail.md` (17.6KB → 3.7KB): 과거 벤치마크 히스토리와 예외 누더기를 걷어내고, 실제 생성 시 모델이 끝까지 읽고 따를 수 있는 분량(핵심 지침 합계 131.8KB → 35.6KB)으로 압축했다.
- **데모 비교 체험 추가 및 브라우저 검증**
  - `demo/src/demos/layout-principles/TonePresetsShowcase.tsx` · `tone-presets-showcase.css`: 같은 자리 예약 화면(국수집 테마, 한·영 두 벌)에서 AS-IS(흑백 강제)와 TO-BE(4가지 톤 프리셋)를 전환하며 비교할 수 있는 섹션을 추가하고, 실제 브라우저(1280px·390px)에서 동작과 레이아웃을 검증했다.
  - `demo/src/tests/screenKitApp.test.tsx`: 경량화된 `SKILL.md` 대신 `screen-kit/PATTERN.md`에서 `categoryRow.ts` 연결을 확인하도록 테스트를 갱신했다.
  - `README.md` · `README.ko.md`: 개편 내용 반영 및 테스트 배지(1,739 passing) 동기화.

## 3. 주의사항

- `skills/suta/patterns/layout-principles/references/screen-conventions.md`(134KB)와 `skills/suta/patterns/screen-kit/PATTERN.md`(130KB)는 기존 58종 패턴 자산과 테스트(`screenKit*.test.tsx`)가 참조하므로 이번 단계에서는 보존하고, `SKILL.md`에서 필요한 절만 발췌해 읽도록 안내했다.
- 이번 개편의 실제 생성 화면 효과(일반 Claude vs 개편된 suta)를 정량 비교하려면 별도로 `scripts/benchmark/run.mjs` 실사용 벤치마크를 돌려 확인할 수 있다(실행 비용이 발생하므로 이번 작업에서는 실행하지 않았다).
- 플러그인 버전(현재 `0.29.0`)은 릴리스 시점에 `.claude-plugin/plugin.json`·`.claude-plugin/marketplace.json`·`.codex-plugin/plugin.json`을 함께 올린다.
