# 58종 패턴 핵심/특수 정리 및 v0.30.0 릴리스 준비

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-12 |
| 작성 | Antigravity |
| 관련 경로 | `demo/src/demos/index.ts`, `scripts/lib/catalog.ts`, `skills/suta/SKILL.md`, `skills/suta/references/catalog.md`, `demo/src/App.tsx`, `demo/src/i18n.ts`, `demo/src/styles.css`, `demo/src/tests/catalog.test.ts`, `demo/src/tests/home.test.tsx`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`, `docs/releases/v0.30.0.md`, `docs/guide.md`, `docs/guide.en.md`, `README.md`, `README.ko.md` |

## 1. 개요

진입 스킬(`SKILL.md`) 색인과 카탈로그(`references/catalog.md`), 데모 첫 화면에 58종 패턴이 평면으로 나열되어 있어 에이전트가 일반 화면에도 `cart-fly`·`celebration`·`glass-surface` 같은 연출·특수 패턴을 기본 부품처럼 끌어다 쓸 여지가 있었다. 단일 출처인 `demo/src/demos/index.ts`에 `tier: 'core' | 'specialty'` 구분을 도입해 **핵심 패턴 24종**(일상 화면의 기본 부품·컨트롤·원칙)과 **특수 패턴 34종**(요청에 있을 때만 선택)으로 자동 분리하고, 앞선 편안한 디자인 개편(PR #103·PR #105)을 묶어 **v0.30.0** 릴리스를 준비했다.

## 2. 작업내용

![TO-BE: 데모 첫 화면에 핵심 24종·특수 34종 필터 바와 핵심 배지가 적용된 모습](assets/2026-12-12-pattern-tiers-v030.jpg)

- **단일 출처 계층 구분 및 카탈로그 생성기 확장 (TDD)**
  - `demo/src/tests/catalog.test.ts`: `parseRegistry`의 선택적 `tier` 파싱과 `renderIndex`·`renderCatalog`의 핵심/특수 2단 분리 테스트 3건을 먼저 작성했다(Red → Green).
  - `scripts/lib/catalog.ts`: `PatternTier` 타입을 추가하고, 레지스트리에 `tier`가 있으면 `SKILL.md` 색인은 `### 핵심 패턴 (24)` / `### 특수 패턴 — 요청할 때만 (34)`로, `references/catalog.md`는 `## 핵심 패턴 (24)` / `## 특수 패턴 — 요청할 때만 (34)`로 자동 생성하게 했다.
  - `demo/src/demos/index.ts`: 58종 전체에 `tier: 'core'`(24종) 또는 `tier: 'specialty'`(34종)를 등록하고 `npm run catalog`로 `SKILL.md`와 `references/catalog.md`를 재생성했다.
- **데모 첫 화면 핵심/특수 필터 및 0.30.0 문구 반영**
  - `demo/src/App.tsx` · `demo/src/i18n.ts` · `demo/src/styles.css`: `전체 58` / `핵심 24` / `특수 34`(영문 `All 58` / `Core 24` / `Specialty 34`) 필터 버튼과 핵심 패턴 카드 배지를 추가했다. 브라우저 캡처 검토 중 다크 셸의 밝은 파랑(`--accent #6ea8fe`) 위 선택 버튼 글자 대비가 약한 점과 한 줄 안내 문구 끝 단어 떨어짐을 바로 발견해 `color: var(--bg)`(7.6:1 대비)와 한 줄 문구로 다듬었다.
  - `demo/src/tests/home.test.tsx`: 핵심/특수 필터 전환 단위 테스트를 추가했다.
- **하위 참조 문서 옛 흑백 충돌 제거 및 `screen-conventions.md` 4분할**
  - `patterns/layout-principles/references/tone.md` · `principles.md` · `layout-principles/PATTERN.md` · `screen-kit/PATTERN.md` · `switch/PATTERN.md` · `screen-kit-*.css` · `switch.css`: 남아 있던 "브랜드색이 없으면 무조건 거의 검정(`#1c1c1c`)", "링·진도 막대는 주 글자색", "고른 것 검정 채움" 문장을 모두 4종 비주얼 톤 프리셋(`tones.md`)과 `--color-accent` · `ContinueCard surface="soft"` 기준으로 통일했다.
  - `patterns/layout-principles/references/screen-conventions.md`: 134.2KB 단일 파일을 공통 기준 + 26종 안내 표(`screen-conventions.md` 23.6KB, 82% 축소)와 4개 화면군 파일(`conventions-commerce.md` 28.3KB · `conventions-app.md` 30.3KB · `conventions-work.md` 35.9KB · `conventions-learn.md` 15.9KB)로 분할하고, `SKILL.md`·`references/design.md`·`layout-principles/PATTERN.md`에서 바로 가리키게 했다.
  - `demo/src/tests/tonePresets.test.ts`: 옛 흑백 강제 문장 재유입 금지와 4분할 파일 용량·링크 무결성 회귀 테스트 2건을 추가했다.
- **v0.30.0 릴리스 준비 및 가이드 동기화**
  - `.claude-plugin/plugin.json` · `.claude-plugin/marketplace.json` · `.codex-plugin/plugin.json`: 버전을 모두 `0.30.0`으로 맞췄다.
  - `docs/releases/v0.30.0.md`: 4종 비주얼 톤 프리셋, 사용 문제 중심 훅, 문서 73% 경량화, 하위 문서 충돌 제거·4분할, `screen-kit` 토큰 연결·`ContinueCard` 연한 틴트 옵션, 24/34 패턴 계층 정리를 담은 릴리스 노트를 작성했다.
  - `docs/guide.md` · `docs/guide.en.md`: 취향 warn의 훅 미출력 동작과 `references/tones.md` 경로, 핵심 24종·특수 34종 구분을 반영했다.
  - `README.md` · `README.ko.md`: 테스트 배지를 `1747 passing`으로 동기화했다.

## 3. 주의사항

- `scripts/lib/catalog.ts`의 `tier`는 선택 필드이므로 기존 테스트 픽스처나 외부 호출부 호환성이 유지된다. 새 패턴을 추가할 때는 `demo/src/demos/index.ts`에 `tier: 'core' | 'specialty'`를 함께 적고 `npm run catalog`를 실행한다.
- `v0.30.0` 태그 생성과 GitHub Release 발행은 이 PR이 `main`에 병합된 뒤 사용자가 직접 진행한다.
