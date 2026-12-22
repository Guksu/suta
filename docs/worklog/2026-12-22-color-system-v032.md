# Google M3 · Apple HIG · Toss TDS 기준 `v0.32.0` 색상 시스템 전면 개편 (안 A 확정)

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-22 |
| 작성 | Antigravity |
| 브랜치 | `feat/color-system-v032` |
| 관련 경로 | `skills/suta/patterns/layout-principles/assets/layout-tokens.css`, `layoutTokens.ts`, `tonePresets.ts`, `tone-presets.css`, `palette.ts`, `skills/suta/patterns/layout-audit/assets/layoutTokens.ts`, `auditLayout.ts`, `skills/suta/scripts/palette.mjs`, `skills/suta/patterns/screen-kit/assets/screen-kit*.css` (11종), `skills/suta/SKILL.md`, `skills/suta/references/tones.md`, `skills/suta/patterns/layout-principles/references/tone.md`, `demo/src/demos/layout-principles/TonePresetsShowcase.tsx`, `tone-presets-showcase.css`, `demo/src/tests/*.ts(x)`, `README.md`, `README.ko.md` |

## 1. 개요

기존 색상 체계는 2단 표면(`surface`·`canvas`), 1단 선(`line`), 2종 상태색(`danger`·`success`)으로 구성되어 깊이 표현이 제한적이었고, `screen-kit` 다크 모드에서 하드코딩 회색과 호버 백화(1.07:1), `.kit-count` 대비 붕괴(2.79:1), `palette.ts` 브랜드색 암화 문제가 발생했다. 이를 해결하기 위해 Google M3(Tonal Surface · State Layer — 표면 톤 단계화와 상호작용 상태 레이어), Apple HIG(Base/Elevated Dark Surface · Semantic Colors — 다크 모드 고도 기반 표면과 시맨틱 색 체계), Toss TDS(2025 OKLCH 균일 명도 · 3-Layer 토큰 · 절제된 면적) 원칙을 반영하여 색상 시스템을 `v0.32.0` 기준으로 전면 개편했다.

## 2. 작업내용

![v0.32.0 색상 시스템 라이트·다크 프리셋 쇼케이스 및 screen-kit 다크 검증](assets/2026-12-22-color-system-v032.jpg)

- **Wave 1A — 3-Layer 토큰·4프리셋·OKLCH 양방향 `palette.ts`**
  - `skills/suta/patterns/layout-principles/assets/layout-tokens.css` · `layoutTokens.ts` (`skills/suta/patterns/layout-audit/assets/layoutTokens.ts` `@shared-core` 동기화): 4단 표면(`canvas` < `surface` < `surface-elevated` < `surface-subtle`), 3단 선·아이콘(`line`·`line-elevated`·`line-strong`, `icon-muted`), 상태 토큰(`surface-hover`·`accent-hover`·`accent-active`), 시맨틱 4종(`info`·`success`·`warning`·`danger` × `ink`/`soft`/`on-*`, OKLCH 균일 명도 라이트 L≈0.502 / 다크 L≈0.740), 다크 모드 `rise`·`fall` 보정(6.48:1 이상), 기본 `[data-theme="dark"]` 블록을 추가했다.
  - `skills/suta/patterns/layout-principles/assets/tonePresets.ts` · `tone-presets.css`: 4프리셋 × 라이트/다크 440쌍의 명암비를 전수 검증해 통과(440/440)시켰다. 안 A를 확정 적용하여 `clean-product` 강조색을 `#1d68e0`으로 조정해 전 영역 AA 대비(5.11:1)를 확보하고, `.kit-count` 통합 토큰에 `--color-danger` + `--color-on-danger`(7.65:1)를 적용했다.
  - `skills/suta/patterns/layout-principles/assets/palette.ts` · `skills/suta/scripts/palette.mjs`: 배경 위 글자 대비를 계산해 `on-accent` 색을 선택(`#03c75a`·`#ff6f0f` 등 브랜드 원본 유지)하고, `hover`·`active` 명도 방향 가드와 양방향 다크 파생(`buildPaletteTheme`, `palette.mjs '<hex>' --both` / `--dark`)을 구현했다.
- **Wave 1B — `auditLayout.ts` 정교화**
  - `skills/suta/patterns/layout-audit/assets/auditLayout.ts`: `tinted-surface` 검사의 비배경 변수 오탐을 수정하고 시맨틱 `-soft` 배경을 허용했다. `hue-count`는 시맨틱 상태색을 예외 처리하고 따뜻한 회색 균형을 반영했으며, `muddy-accent`는 극저명도 다크 잉크(`L < 0.28`)를 제외했다. `accent-contrast`에 블록 스코프 다크 모드 검증을 추가하고, `cvd-pair`에 다크 `--color-on-*`·`-soft` 예외를 더해 `skills/suta` 234개 파일 기준 `audit.mjs` **error 0, warn 0**을 달성했다.
- **Wave 2A — `screen-kit` 11개 CSS Layer 3 이행**
  - `skills/suta/patterns/screen-kit/assets/screen-kit*.css` (11종): 다크 모드 호버 백화(`#f8f8f8`·`#e8e8e8`)를 제거하고 `.kit-button:hover`·`:active`를 상태 토큰에 연결했다. `.kit-count`·`.kit-cell-add > .kit-count` 다크 대비 문제를 해결(7.65:1 / 15.36:1)하고, 하드코딩 회색 8종을 전량 토큰화했으며, 카드 내부 칩·배지·입력칸 배경을 `--color-surface-subtle`로 전환해 다크 모드에서 표면과 구분되지 않던 구멍 현상을 해소했다. 11개 CSS 합본 `auditAll` 검사에서 경고 0건을 확인했다.
- **Wave 2B — 문서·데모·테스트 동기화**
  - `skills/suta/references/tones.md` · `skills/suta/patterns/layout-principles/references/tone.md` · `skills/suta/SKILL.md`: 강조색 3~8% 면적 원칙, 상단 요약 카드 전체를 진한 강조색으로 채우는 패턴 금지, 시맨틱 4종의 글자·아이콘 동반 사용 원칙을 반영했다.
  - `demo/src/demos/layout-principles/TonePresetsShowcase.tsx` · `tone-presets-showcase.css`: 4단 표면, 시맨틱 4종, 호버 상태 시연을 한·영 이중 언어로 추가했다.
  - `demo/src/tests/` (`layoutTokens.test.ts`, `tonePresets.test.ts`, `palette.test.ts`, `auditLayout.test.ts`, `screenKitDesk.test.tsx`, `screenKitLearnCommunity.test.tsx`) · `README.md` · `README.ko.md`: 단위·통합 테스트를 보강하고 통과 수 배지(`1780 passing`)를 갱신했다.
- **검증 결과**
  - `npm run build` · `npm run lint` · `npm test`: 통과.
  - `npm run validate`: 58패턴, 선택 평가 506/506, `audit.mjs` **234파일 error 0, warn 0** 통과.
  - Chromium 실동작: `#/layout-principles`와 `#/screen-kit` 라이트/다크 모드 전환 및 토큰·대비 렌더링 확인.

## 3. 주의사항

- 시맨틱 4종(`info`·`success`·`warning`·`danger`)은 OKLCH 균일 명도로 설계되어 색각 이상(`cvdPairCheck`, 색각 이상 사용자용 명도 차이 검사)에서 명도 단서가 줄어들므로 **반드시 글자 또는 아이콘과 함께 사용**해야 한다.
- `skills/suta/patterns/layout-principles/assets/layoutTokens.ts`를 수정할 때는 `@shared-core` 사본(`skills/suta/patterns/layout-audit/assets/layoutTokens.ts`)을 반드시 함께 동기화해야 `validateSkills.mjs`의 바이트 단위 해시 검사를 통과한다.
