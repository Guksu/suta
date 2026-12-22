# 랜딩·소개 페이지용 `screen-kit` 부품 추가

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-22 |
| 작성 | Antigravity |
| 브랜치 | `feat/screen-kit-landing` |
| 관련 경로 | `skills/suta/patterns/screen-kit/assets/landingPricing.ts`, `screen-kit-landing.css`, `ScreenKitLanding.tsx`, `skills/suta/patterns/screen-kit/PATTERN.md`, `references/markup.md`, `skills/suta/patterns/layout-principles/references/conventions-work.md`, `demo/src/demos/screen-kit/LandingScreen.tsx`, `ScreenKitDemo.tsx`, `screen-kit-demo.css`, `demo/src/demos/index.ts`, `demo/src/tests/screenKitLanding.test.tsx`, `screenKitDesk.test.tsx`, `screenKit.test.tsx`, `README.md`, `README.ko.md` |

## 1. 개요

`conventions-work.md`의 실측 42곳 랜딩·서비스 소개 페이지 관례를 설치해 바로 쓸 수 있도록 `screen-kit` 정본 부품(순수 코어 1종 + CSS 1종 + React 래퍼 7종)과 14번째 한·영 데모를 추가했다. 01·02·03 번호 카드나 색 원 아이콘 격자, 가짜 실적·로고 띠 같은 AI 슬롭 장식을 배제하고, `layout-tokens.css`와 4종 비주얼 톤 프리셋(라이트·다크)에 토큰 사슬로 자동 연동되도록 설계했다.

## 2. 작업내용

![랜딩 screen-kit 라이트 히어로 및 다크 요금제 비교](assets/2026-12-22-screen-kit-landing.jpg)

- **순수 코어 로직 (TDD)**
  - `skills/suta/patterns/screen-kit/assets/landingPricing.ts`: 결제 주기(`monthly`·`annual`), 무료(`0`), 별도 문의(`null`) 플랜에 따라 표시 금액과 월간 대비 절약률(`savingsPercent`), 연간 청구 여부(`billedAnnually`)를 한 번에 판정하는 `resolvePlanPrice`를 작성했다. 연간 단가가 월간 이상이거나 무료·문의 플랜일 때도 음수·`NaN`이 노출되지 않게 방어한다.
  - `demo/src/tests/screenKitLanding.test.tsx`: `resolvePlanPrice` 단위 테스트와 7종 React 래퍼·ARIA·상호작용·토큰 준수 검증 20건을 작성해 통과시켰다.
- **랜딩 스타일시트 (`screen-kit-landing.css`)**
  - `skills/suta/patterns/screen-kit/assets/screen-kit-landing.css`: `.kit-land-*` 7개 구역 스타일을 작성했다. 공개 변수 `--kit-land-*`와 내부 폴백 `--_land-*` 패턴을 적용하고, `@container kit` 기준 `720px`·`960px` 반응형, `prefers-reduced-motion`, `forced-colors`를 지원한다.
  - 모든 색·간격·반경·그림자를 토큰 사슬 100%로 연결해 `demo/src/tests/screenKitDesk.test.tsx`의 `screen-kit` 11개 CSS 합본 `auditAll` 검사에서 경고 0건을 확인했다.
- **React 래퍼 7종 (`ScreenKitLanding.tsx`)**
  - `skills/suta/patterns/screen-kit/assets/ScreenKitLanding.tsx`: `LandingNav`, `LandingHero`, `LandingFeature`, `LandingPricing`, `LandingFaq`, `LandingCtaBand`, `LandingFooter`를 구현했다.
  - 히어로와 기능 구역의 시각물 슬롯에 `role="img"`를 부여해 비인터랙티브 그림 용도를 명확히 했고, FAQ는 네이티브 `<details>`/`<summary>`로 별도 상태 코드 없이 키보드·스크린리더 접근성을 확보했으며, 구역 표면 전환용 `data-surface="soft"|"solid"`를 지원한다.
- **14번째 데모 화면 및 이중 언어 지원**
  - `demo/src/demos/screen-kit/LandingScreen.tsx`, `ScreenKitDemo.tsx`, `screen-kit-demo.css`, `demo/src/demos/index.ts`: 14번째 데모 화면 "성수면옥 정기배송·단체 주문"을 한·영 이중 언어로 추가했다. 4종 비주얼 톤 프리셋·라이트/다크 모드·390px/1280px 뷰포트 전환과 연동된다.
- **문서·테스트 동기화**
  - `skills/suta/patterns/screen-kit/PATTERN.md`, `skills/suta/patterns/screen-kit/references/markup.md`, `skills/suta/patterns/layout-principles/references/conventions-work.md`: 랜딩 부품 목록·마크업 구조·실측 관례 연결을 반영했다.
  - `demo/src/tests/screenKitDesk.test.tsx`, `demo/src/tests/screenKit.test.tsx`, `README.md`, `README.ko.md`: 통합 검사 대상을 확장하고 배지(`1770 passing`)를 갱신했다.
- **검증 결과**
  - `npm run build` · `npm run lint`: 통과.
  - `npm test`: 132파일 1,892건(`it()` 1,770건) 통과.
  - `npm run validate`: 58패턴, 선택 평가 506/506, `audit.mjs --errors-only` 234파일 0 errors 통과.
  - Chromium 실동작: 데스크톱 1152px·모바일 390px에서 월간/연간 토글(`24,000`→`19,200`, 20% 절약), FAQ 열림, 라이트/다크 및 5종 톤 전환, 가로 넘침 0 확인.

## 3. 주의사항

- 기존 `.kit-*` 선택자를 재정의하거나 `--color-*`·`[data-theme="dark"]`를 부품 CSS 안에 직접 선언하지 않도록 유지한다(상위 톤 프리셋·테마 토큰을 상속해야 다크 모드와 프리셋 전환이 깨지지 않는다).
- `LandingHero`와 `LandingFeature`의 `visual`·`mobileVisual` 슬롯은 `role="img"` 그림 영역으로 감싸지므로, 내부에 `<button>`·`<a>`·입력 요소 등 상호작용 요소를 넣지 않는다.
- `@container kit (min-width: 720px)` 반응형 블록에서 `--kit-land-hero-size`·`--kit-land-section-py` 같은 공개 변수를 직접 덮어쓰면 사용자가 바깥에서 지정한 커스텀 변수가 무력화된다. 반응형 기본값 변경은 반드시 내부 폴백 `--_land-*`에서만 수행한다.
