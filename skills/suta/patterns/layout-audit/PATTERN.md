---
name: layout-audit
description: CSS·JSX·HTML에서 AI가 흔히 만드는 레이아웃 문제를 file:line으로 찾는 정적 검사 도구(layout audit)다. 11px 미만 글자, 카드 안 카드, 효과 남발, 굵은 글자 과다, 크기·굵기·반경 종류 과다, 척도 밖 간격, 문단 가운데 정렬, 늘어난 사진, 옅은 색 면, 색 계열 과다, 탁한 색 짝, 이모지 아이콘, 데모 문구·말투 섞임, 웹뷰의 100vh·입력칸 확대·확대 막기를 잡는다. "레이아웃 검사해줘, 디자인 규칙 점검, 카드 안 카드 잡아줘, 스타일 코드 리뷰, layout lint" 요청에 쓴다.
---

# layout-audit — 레이아웃 검사

라이브 데모: https://guksu.github.io/suta/#/layout-audit

## 언제 쓰는가

화면을 만들거나 고친 뒤의 마무리 점검. 그리고 "디자인이 AI 같다", "스타일 코드를 리뷰해 달라"는 요청. `layout-principles`의 원칙 12개 중 코드만 읽고 판정할 수 있는 것을 규칙으로 바꿨다. 스크립트 한 번으로 빠뜨림 없이 찾는다. 소스만 읽으므로 빌드 없이 어디서나 돈다.

반박: 레이아웃이 좋은지는 대부분 사람이 판단한다. 무엇을 먼저 보일지(P1), 관례를 따르는지(P11)는 코드에 드러나지 않는다. 그래서 이 패턴은 **화면을 쓸 수 없게 만드는 것**만 error로 잡는다 — 읽히지 않는 글자(11px 미만), 그림 안으로 들어가는 Tab, 렌더하면 세로로 쌓이는 아이콘 버튼, 화면보다 넓어지는 grid 틀, 스크롤 칸 밖으로 새는 숨김 글자다. 나머지는 warn이다.

warn은 두 종류다. 아래 규칙표의 "종류" 열이 그 구분이다.

- **사용 문제** — 읽기·조작·넘침을 해친다. 프로젝트에 디자인 체계가 있어도 고친다. 고칠 때는 그 값 하나만 바꾸고 범위를 알린다.
- **취향** — 카드·색 수·간격 척도·이모지처럼 디자인 기준이 없는 화면의 기본값이다. 프로젝트 체계의 값에서 났으면 그대로 둔다. 기준이 없는 화면에서만 원칙을 보고 고친다.

대비·터치 영역·좁은 폭 넘침의 대부분은 렌더가 필요해 범위 밖이다. 브라우저 개발자 도구로 잰다.

**기술 선택:** 순수 함수(`auditLayout`)와 얇은 CLI다. 브라우저와 Node에서 같은 함수를 쓰므로 데모(붙여 넣기 검사)와 CLI(폴더 검사)의 결과가 같다. 파서 없이 CSS는 선택자 블록 단위로, JSX·HTML은 태그 단위로 잘라 읽는다. 의존성을 두지 않기 위해서다.

| 파일 | 층 | 복사 대상 |
|------|-----|----------|
| `assets/auditLayout.ts` | 코어 — 규칙 35개, `auditLayout(sources)` → `Finding[]`, `formatFindings`, `summarize` | 모든 프로젝트 |
| `assets/auditCore.ts` | 공통 코어 — 결과 형식, CSS 블록 자르기, 예외 주석 | 함께 복사 |
| `assets/layoutTokens.ts` | 간격 척도·글자 하한 — `layout-principles`와 같은 파일 | 함께 복사 |
| `assets/cvd.ts` | 색각 이상 시뮬레이션과 색 짝 거리(`cvd-pair`) — `layout-principles`와 같은 파일 | 함께 복사 |
| `assets/tokenNames.ts` | suta 토큰의 이름 목록과 없는 이름을 가려내는 판단(`unknown-token`) | 함께 복사 |
| `assets/projectTokens.mjs` | 검사 범위 밖의 파일에서 토큰 선언을 찾는다(`unknown-token`). CLI와 편집 후 훅만 쓴다 | Node 22.18+ |
| `assets/audit.mjs` | CLI — 폴더 재귀, `--json`, `--warn-only`, error가 있으면 exit 1 | Node 22.18+ |

## 사용 방법

1. `assets/` 일곱 파일을 프로젝트(예: `tools/layout-audit/`)에 복사한다.
2. 검사한다. 한 번에 넘긴 파일끼리는 클래스를 공유한다. CSS의 `.card`가 상자이면 TSX의 `className="card"`도 상자로 안다.

```bash
node tools/layout-audit/audit.mjs src/
```

3. 출력을 위에서부터 고친다. 줄마다 `file:line`, 규칙, 이유, 고치는 법(원칙 번호)이 붙는다.

```text
src/components/OrderCard.tsx:14 [warn] nested-card — 상자 안에 상자 — 바깥 상자(9줄) 안에 테두리·배경·그림자가 있는 상자가 또 있다
    → 안쪽 상자를 걷어 내고 간격·얇은 선·정렬로 나눈다. 카드는 독립 단위에 한 겹만 (P5)
src/styles/menu.css:41 [error] tiny-text — 글자 10px — 읽히지 않는다(하한 12px)
    → 보조 글자도 12px(--text-caption) 이상. 자리가 모자라면 글자가 아니라 요소·열을 줄인다(P7)
src/styles/menu.css:3 [warn] spacing-off-scale — 4px 격자 밖 간격 5곳(3·8·12·20·31줄)
    → 척도(4·8·12·16·24·32·48·64)로 — 10px → 8px, 6px → 4px (P4·P10)

검사한 파일 23개 — error 1, warn 2
```

4. error가 0이 될 때까지 반복한다. warn은 원칙을 보고 판단한다. 남길 때는 이유를 주석으로 적는다(아래 의도적 예외).
5. CI에 넣으려면 `package.json`에 `"audit:layout": "node tools/layout-audit/audit.mjs src/"`를 추가한다.

```ts
// 프로그램에서 쓰기 — 예: 커밋 훅, 에디터 확장, 브라우저
import { auditLayout, formatFindings } from './auditLayout'

const findings = auditLayout([
  { file: 'menu.css', text: cssSource },
  { file: 'Menu.tsx', text: tsxSource },
])
console.log(formatFindings(findings))
```

## 규칙

| 규칙 | 심각도·종류 | 잡는 것 | 원칙 |
|------|--------|---------|------|
| `tiny-text` | 11px 미만 error, 11px대 warn · 사용 | CSS `font-size`·`font`, Tailwind `text-[10px]`, 인라인 스타일 `fontSize`. 화면 낭독기 전용(`sr-only`)과 아이콘 글꼴(`icon`·`fa-`·`material-icons` 등)은 뺀다 | P7 |
| `nested-card` | warn · 취향 | 둥근 모서리 + 테두리·그림자·배경을 가진 요소 안의 같은 요소. JSX·HTML 태그 중첩(Tailwind 클래스, CSS가 상자로 정의한 클래스, `Card` 컴포넌트)과 CSS 자손 선택자·중첩으로 판정한다. 자손 선택자(`.seg span`·`dialog .rows`)는 그 자리에서만 상자로 친다. 조작은 상자가 아니다 — 입력칸·버튼·셀렉트·링크·배지, 조작 역할(`role="button"`·`tab`·`option` 등)을 단 요소, `button`·`label` 안의 면, 입력칸만 감싼 테두리(검색칸·입력칸 묶음. 제목·목록·사진이 있으면 카드로 본다), 위아래 여백이 12px 이하인 `inline-flex` 칩, 높이 56px 이하에 `cursor: pointer`인 칸. 위에 뜬 것(`position: absolute`·`fixed`, `dialog`)은 다른 층이라 빼고, 그 안의 상자는 센다. 안이 빈 모양(그래프 막대)도 뺀다. 높이 28px 이하의 작은 표시(개수 배지·꼬리표·순위 칩·상태 칩, 글자 옆에 놓인 `inline-flex`는 최소 높이로도 본다, Tailwind `h-7`까지)와 반경이 짧은 변의 절반 이상인 알약 모양(칩 안 글자 면)도 상자가 아니다 — 주문 바 버튼 안의 개수 배지를 상자 안 상자로 세던 오탐(0.25 시험 실행). 버튼·칩·분류 아이콘의 반경 역할(`--radius-button`·`-button-small`·`-cta`·`-chip`·`-mark`)로 둥글린 요소도 누르는 것·표식이라 뺀다 — 각진 벌에서는 칩도 4px라 모양만으로는 상자와 가를 수 없다. `role="img"`·`aria-hidden="true"` 안(제품 화면을 본뜬 그림)은 세지 않는다 | P5 |
| `effect-overuse` | warn · 취향 | 색 그라데이션·`backdrop-filter`·큰 그림자(흐림 16px 이상)가 한 파일에 3곳 이상. 검은 스크림·흰 반짝임, 전이의 시작 상태(`blur(0)`·완전히 투명한 그림자)는 세지 않는다 | P3 |
| `gradient-text` | warn · 취향 | `background-clip: text`·`bg-clip-text`. 사진(`url()`)만으로 채운 글자는 뺀다 | P3 |
| `glow-shadow` | warn · 취향 | 유채색이 번지는 바깥 그림자 — `box-shadow`·그림자 변수(`--*shadow*`)·`filter: drop-shadow()`의 흐림 8px 이상 + 채도(OKLCH) 0.08 이상, Tailwind `shadow-blue-500/50`·`shadow-[…]`. 높이가 아니라 빛나는 효과로 읽힌다. 포커스 링(흐림 0)·안쪽 그림자·투명한 시작 상태·푸른 회색 그림자는 뺀다 | `elevation.md` |
| `shadow-variety` | warn · 취향 | 한 파일의 바깥 그림자 값 4종 이상 — `box-shadow`와 그림자 변수 정의에서 센다. 링·안쪽 그림자·투명한 시작 상태·토큰 참조(`var(--shadow-raised)`)는 뺀다. 그림자는 세 단계다 | `elevation.md`·P10 |
| `font-size-variety` | warn · 취향 | 한 파일의 글자 크기 9종 이상이고 그중 토큰(12·13·14·15·16·17·18·20·24·30·40) 밖 값이 2종 이상. 토큰 값만 쓰거나 토큰 밖 값이 하나뿐이면 조용하다. 56px 이상은 첫 장면의 제목이라 토큰 밖으로 세지 않는다. 지표 칸의 값 22도 정해 둔 크기라 토큰 밖으로 세지 않는다 — 부품 파일을 한 파일에 이어 붙여도 나지 않는다. 토큰 사슬(`var(--x, var(--text-body, 16px))`)·대체값 없는 토큰 참조(`var(--text-body)`)·같은 블록의 내부 변수(`--_size`)는 값으로 풀고, 값을 알 수 없는 변수는 세지 않는다 | P2·P10 |
| `font-weight-variety` | warn · 취향 | 굵기 4종 이상. 앱·업무 화면은 세 단계다 — 바탕 400, 이름·보조 버튼 500, 제목·금액·주 버튼·고른 것 600(승인된 초안, 2026-12-24). 700·800을 40px 이상 큰 제목(랜딩·매체, `clamp()`는 가장 큰 값)에만 쓰면 종류로 세지 않는다. `var(--weight-medium)`처럼 토큰을 거친 값은 그 값으로 센다 | P2 |
| `bold-overuse` | warn · 취향 | 글자 규칙(글자 크기나 굵기를 적은 선택자 하나, Tailwind는 요소 하나)이 8개 이상인 파일에서 ① 60% 이상이 굵기 600 이상이고 700 이상이 38%·2곳 이상이거나 ② 75% 이상이 600 이상일 때. 이름·값·버튼이 모두 굵으면 아무것도 앞에 서지 않는다. 40px 이상 큰 제목의 700·800, 아이콘 글꼴, 크기 없이 굵기만 400·500으로 되돌린 규칙, 넓은 화면에서 같은 선택자를 다시 적은 것은 빼고 센다. **규칙 수만 보므로 실제 글자 비율과 다를 수 있다**(아래 "굵은 글자 과다의 문턱") | P2 |
| `radius-variety` | warn · 취향 | 모서리 반경 4종 이상이고 그중 토큰(6·8·12·16·24) 밖 값이 있을 때. 각진·둥근 벌을 통째로 선언한 화면은 벌 밖 값 하나부터. 토큰 값만 쓰면 다섯 종이어도 조용하다. 역할과 기본값은 꼬리표 `tag` 6, 입력칸 `control` 8, 한 줄 버튼·검색칸 `button` 8, 스테퍼·업무 화면 버튼 `button-small` 6, 하단 큰 주 버튼 `cta` 12, 상품·장소 사진 `media` 6, 회색 상자·넓은 화면의 카드 `card` 12, 업무 화면의 흰 카드·표 `panel` 8, 채운 덩어리·모달 `surface` 16, 시트 `sheet` 24, 거르개 칩 `chip`과 분류 아이콘 `mark`는 알약이다. **서비스의 꼴**(각진 벌·둥근 벌)이 이 역할 이름(`--radius-{이름}`)을 선언했으면 그 값이 토큰이다(아래 "서비스의 꼴과 반경"). 그래프 막대(이름에 bar·slice·segment)나 높이 16 이하 막대의 4px 이하 모서리는 데이터 표식의 모양이라 세지 않는다. 0·원(50%)·알약(999px)·반경이 짧은 변의 절반 이상인 알약 모양(높이 36의 18)·`inherit`·파생값(`calc()`, 토큰을 누른 `min(var(--radius-media), 12px)`)은 뺀다. 토큰 사슬(`var(--x, var(--radius-button, var(--radius-control, 8px)))`)과 같은 파일에서 정의한 변수는 값으로 읽는다. 고칠 방법은 가까운 토큰(10px → 8px)과 역할 이름이다 | P10 |
| `spacing-off-scale` | warn · 취향 | 4px 격자 밖 margin·padding·gap(1·2px 선 두께는 허용). 파일마다 한 번 요약하고 가까운 척도를 제안한다 | P4·P10 |
| `centered-text-block` | warn · 취향 | 문단의 가운데 정렬 — CSS는 문단·설명류 선택자, JSX·HTML은 `text-center` 안에서 글자로 적힌 부분이 40자 이상인 `<p>`(`{설명}` 같은 식은 길이를 몰라 세지 않는다) | P6 |
| `image-distort` | warn · 사용 | `object-fit: fill`·`object-fill` | P9 |
| `tinted-surface` | warn · 취향 | 옅은 유채색 바탕(연노랑·살구·연분홍·연민트·연파랑) — CSS `background`·변수 정의, Tailwind `bg-{색}-50~200`, 인라인 스타일. 반투명 색은 흰 면 위에 얹은 색으로 판정한다. OKLCH 밝기 0.9 이상 + 채도 0.012 이상 0.13 미만이 기준이다. slate 같은 푸른 회색은 회색으로, 카카오 노랑 같은 채운 색(채도 0.13 이상)은 버튼 색으로 둔다. 강조색의 선택 바탕 변수(`--color-accent-soft` 등)는 허용한 자리라 세지 않는다. 파일마다 한 번 요약 | P5·`tone.md` |
| `hue-count` | warn · 취향 | 한 파일의 유채색 계열(빨강·주황·노랑·초록·청록·파랑·보라·분홍) 3종 이상 — 모든 색 속성·변수 정의·Tailwind 색 이름에서 센다. 다크 모드의 같은 계열은 하나로 센다. 시세의 등락 색 변수(`--color-rise`·`--color-fall`처럼 이름에 rise·fall·up·down)와 보상 색 변수(`--color-reward`·잉크 `--color-reward-ink`처럼 이름에 reward·medal·trophy·coin·gold·silver·bronze·flame·streak — 메달·트로피·코인·순위 1~3위 표시·축하의 보상 그림·연속 학습 불꽃)는 빼고 센다. 분류 색 변수(`--chart-1`~`--chart-7`처럼 이름에 chart·category·series — 지출·시간의 몫을 보이는 막대·원·범례)도 뺀다. 단 분류 색을 글자색이나 버튼 바탕에 쓰면 그 자리는 센다. 따로 세는 변수를 읽는 자리(`var(--color-reward, #ffc233)`)의 대체값도 세지 않는다 | `tone.md` |
| `emoji-icon` | warn · 취향 | JSX·HTML에 그림으로 그려지는 이모지(🏠 🛒 ❤️). 아이콘·사진 자리의 이모지는 기기마다 모양이 달라 AI가 만든 화면의 표시다. ★ ✓ × → © 같은 글자 기호와 주석은 뺀다. 파일마다 한 번 요약 | `tone.md` |
| `viewport-height` | warn · 사용 | `height`·`min-height`·`max-height: 100vh`와 Tailwind `h-screen`·`min-h-screen` — 같은 블록·요소에 `dvh`·`svh` 짝이 없을 때. 모바일 브라우저·웹뷰에서 아래가 잘린다 | 웹뷰 |
| `input-zoom` | warn · 사용 | 글자 입력칸(`input`·`textarea`·`select`, 이름이 `input`·`textarea`로 끝나는 클래스, Tailwind `text-sm`을 단 입력칸)의 16px 미만 글자. iOS는 초점이 갈 때 화면을 확대한다. 체크·라디오·버튼 입력, placeholder, `@media (pointer: fine)`·넓은 화면 묶음은 뺀다 | 웹뷰 |
| `zoom-disabled` | warn · 사용 | viewport 메타의 `user-scalable=no`·`maximum-scale=1` — 글자를 키워 읽어야 하는 사람이 읽을 수 없다(WCAG 1.4.4) | 접근성 |
| `muddy-accent` | warn · 취향 | 어둡고 탁한 강조색 — 이름이 `accent`·`primary`·`brand`·`point`·`main`인 CSS 변수와 JS 토큰 객체(`accent: '#…'`)의 값이 OKLCH 밝기 0.55 미만 + 채도 0.03\~0.12. 거의 검정처럼 읽힌다(잘 만든 앱 31곳 중 1곳, suta 0.6\~0.11 산출물 19개 중 12개). `scripts/palette.mjs`가 제안값을 낸다 | `tone.md` |
| `neutral-temperature` | warn · 취향 | 강조색과 온도가 반대인 무채색. ① 따뜻한 강조색(빨강·주황·노랑) 옆의 푸른 회색 — 글자·면·선 변수(`--color-text`·`--canvas`·`--gray-*` 등)가 색상각 220~290·채도 0.005 이상이거나, Tailwind `bg-orange-500` 같은 채움과 `text-slate-*`·`text-gray-*`가 한 파일에 있을 때. ② 초록·청록·파랑 강조색 옆의 베이지 바탕 — 바탕 변수(`--color-canvas`·`--bg`·`--surface-*`·`--paper` 등)가 밝기 0.9 이상·색상각 40~110·채도 0.0045 이상일 때. 실제 앱 화면 46장에 베이지 바탕은 없었고, 보존 산출물 57개 중 이 짝은 6개였다. 베이지 바탕만으로는 알리지 않는다 — 따뜻한 강조색이나 거의 검정과 함께면 받은 브랜드의 종이색일 수 있다. 파일마다 한 번 요약 | `tone.md` |
| `accent-contrast` | warn · 사용 | 한 파일에 함께 정의된 강조색과 그 위 글자(`--color-accent`↔`--color-on-accent`), 강조 글자와 바탕(`--color-accent-text`↔`--color-surface`·`--color-canvas`·`--color-accent-soft`)의 대비가 4.5:1 미만. 반올림하지 않고 잰다(4.495:1은 실패 — axe가 4.49로 본다). 짝이 없거나 반투명이면 건너뛴다 | `tone.md` |
| `unknown-token` | warn · 사용 | suta 토큰의 앞머리(`--space-`·`--radius-`·`--text-`·`--color-`·`--motion-`·`--shadow-`·`--z-`·`--weight-` 등)를 단 이름을 대체값 없이 썼는데(`padding: var(--space-10)`) 토큰 파일에도, 프로젝트의 어느 선언에도 없다. 브라우저가 그 선언을 통째로 버려 여백은 0이 되고 색은 물려받은 값이 된다. 가까운 이름을 권한다(`--space-10` → `--space-8`이나 `--space-12`, `--color-border` → `--color-line`). 이름마다 파일에 한 번 알린다. 판단 기준은 아래 "없는 토큰" | 토큰 |
| `meta-copy` | warn · 사실 정보 | 화면에 남은 개발·데모 문구 — `(데모)`·`테스트 계정`·`예시 데이터`·`가상의 데이터`·`Lorem ipsum`·`미리보기:`. 주석은 뺀다. 실제 서비스 화면이면 지운다. 명시적 가상 목업에서 지어낸 실적을 알리는 표시라면 화면에 남기고 예외 주석으로 이유를 적는다 — 그 구분을 README·주석에만 두지 않는다 | `copy.md` |
| `mixed-tone` | warn · 취향 | 짧은 UI 문구(40자 이하)에 해요체와 합쇼체가 둘 이상씩 섞였다. 약관·개인정보 문장과 `<code>`·`<strong>`으로 끊긴 설명 문단은 세지 않는다. 적은 쪽의 줄을 알린다 | `copy.md` |
| `numbered-markers` | warn · 취향 | 기능 목록의 01·02·03 번호 표식 — 화면 글자나 문자열이 `01`·`02`·`03`(뒤에 마침표 허용)인 것이 셋 이상. 시중 SaaS·서비스 랜딩 42곳 중 3곳만 이렇게 보였고, suta 0.6\~0.13 랜딩은 6번 모두 그랬다. 01\~09가 7개 이상이면 월·시 고르기 목록이라 뺀다. 파일마다 한 번 요약 | `screen-conventions.md` 랜딩 |
| `interactive-in-picture` | error · 사용 | `role="img"` 그림이나 `aria-hidden="true"` 영역 안의 키보드가 닿는 컨트롤(`button`·`a href`·`input`·`select`·`textarea`·`role=button` 등, `tabindex="-1"`은 뺀다). 스크린 리더는 그림을 설명 한 줄로 읽는데 Tab은 안으로 들어간다(axe `nested-interactive`·`aria-hidden-focus`). 제품 화면 그림 안의 버튼은 `span`으로 모양만 그린다 | 접근성·`screen-conventions.md` 랜딩 |
| `stacked-icon-buttons` | error · 사용 | 아이콘 버튼(안에 글자 없이 아이콘만 있는 `button`·`a`) 둘 이상을 나란히 두었는데, 버튼은 `display: grid`·`flex`·`block`이고 부모는 flex·grid가 아니다. 렌더하면 머리의 알림·설정이 세로로 쌓인다(suta 0.15 첫 판의 은행 홈 2번 모두). 같은 파일·묶음의 CSS 규칙, 인라인 스타일, Tailwind 클래스로 판정하고, 부모에 걸릴 수 있는 flex·grid 규칙이 하나라도 있으면 잡지 않는다 | 렌더 |
| `grid-blowout` | error · 사용 | 행을 둘 이상 두고 하나를 `fr`로 채운 grid 틀(화면 높이 틀)에 열(`grid-template-columns`)이 없다. 열이 `auto`라 입력칸(textarea) 기본 폭이나 줄임표 글자(`white-space: nowrap`)가 틀 전체를 화면보다 넓게 민다(suta 0.15 채팅방 3번이 390px에서 413\~458px로 넘쳤다). 같은 선택자의 다른 블록이나 `grid-template`·`grid` 단축 속성이 열을 적으면 잡지 않는다. 행 하나(`0fr → 1fr` 높이 전이)는 틀이 아니다 | 렌더 |
| `hidden-text-escape` | error · 사용 | 화면 높이 틀(`height: 100dvh`, Tailwind `h-dvh`·`h-screen`)이 있는 파일에서 숨김 글자(`.sr-only`·`.visually-hidden`, `position: absolute`)를 쓰는데, 세로 스크롤 칸(`overflow-y: auto`)에 `position`·`contain`이 없다. 숨김 글자가 스크롤 칸이 아니라 페이지 기준으로 놓여 칸 밖으로 새고, 페이지가 길어져 입력 줄 아래가 빈다(suta 0.15 채팅방 3번). HTML이면 그 칸의 마크업 자식이나 행을 그려 넣는 스크립트에 숨김 글자가 있을 때만 잡는다. 벤치 산출물 383개 중 4개를 잡았고 그중 3개가 실제로 샜다 | 렌더 |
| `legend-on-border` | error · 사용 | 위쪽에만 테두리(구역 사이 띠·구분선)를 준 `fieldset` 안에 `legend`가 있다. 브라우저는 `legend`를 `fieldset`의 테두리 선 위에 그려서 제목이 띠에 걸쳐 겹쳐 보인다. 같은 파일 묶음의 CSS에서 `fieldset`이나 그 클래스에 `border-top`·`border-block(-start)`이 있고 네 변 테두리는 없을 때, Tailwind는 `border-t`가 있고 `border`가 없을 때 알린다. `legend`를 떼어 낸 경우(`float`, `position: absolute`, `display: contents`, `sr-only`)와 네 변 테두리(묶음 상자)는 뺀다 | `fieldset`은 `border: 0; margin: 0; padding: 0; min-width: 0`으로 걷고 띠·구분선은 바깥 요소나 `fieldset::before`에 둔다. 또는 `legend`에 `float: left; width: 100%`를 주고 다음 요소에 `clear: both`를 준다. 묶음 이름을 낭독기에 전하는 태그라 `div`로 바꾸지 않는다 |
| `table-squeeze` | warn · 사용 | 열이 4개 이상인 표(`table`)에 좁은 화면 규칙이 없다. 표의 CSS가 검사 범위에 있는데, 미디어·컨테이너 쿼리 안에서 표의 `display`를 바꾸는 규칙도 없고 옆으로 넘기는 장치(표 자신의 `min-width` 400px 이상이나 `width: max-content` + 넘기는 칸 `overflow-x: auto`)도 없을 때 알린다. 390px에서 열이 그대로 좁아져 이름이 두세 줄로 꺾이고 행 높이가 들쭉날쭉해진다. 표의 CSS가 보이지 않으면(다른 파일을 함께 검사하지 않았거나 유틸리티 클래스만 쓴 경우) 판단하지 않는다 | 좁은 화면에서 행마다 "이름 + 핵심 값 / 나머지 값 한 줄"로 다시 놓는다. `@media`에서 `table`·`tbody`를 `display: block`, `tr`을 `display: grid`로 두고 머리 행은 숨김 글자로 남긴다. 값은 빼지 않는다. 옆으로 넘기려면 표에 `min-width`를 주고 감싼 칸에 `overflow-x: auto`를 주되 이름·핵심 값 열이 첫 화면 안에 있어야 한다 |
| `cvd-pair` | warn · 사용 | 뜻이 반대인 색 짝(오류 ↔ 완료, 상승 ↔ 하락, 금·은·동)이 색각 이상에서 가까워진다. 짝은 이름으로만 짓는다 — 변수 이름(`--color-danger`·`--color-success`·`--color-rise`·`--color-fall`·`--color-reward*`, 흔한 이름 `error`·`positive`·`negative`·`up`·`down`·`gold`·`silver`·`bronze`)이나 선택자의 뜻 단어(`.dot.is-ok`·`.dot.is-error`). 이름으로 짝을 못 지으면 판단하지 않는다. 두 가지를 잡는다. ① 한 블록에 함께 정의된 같은 틀의 짝(`--color-reward`·`--color-reward-bronze`)이 정상 시각에서도 OKLab 거리 0.1 미만. ② 한 요소의 두 상태(선택자에서 뜻 단어만 다르다)를 면·선·그림 색(`background`·`border`·`fill`·`stroke`·`outline`·`box-shadow`)으로 가르는데, 적색·녹색 계열(Viénot 1999)이나 청색 계열(Brettel 1997) 시뮬레이션에서 거리 0.12 미만이고 밝기 차 0.1 미만. 정의만 있는 토큰 파일은 색각 이상 쪽으로는 알리지 않는다(suta 토큰의 오류 ↔ 완료 0.11은 "색만으로 쓰지 않는다"는 약속으로 쓴다). 글자 색(`color`)과 글자를 담는 요소(버튼·배지·칩·토스트)는 상태 글자가 함께 바뀌어 세지 않는다. 옅은 바탕 짝(밝기 0.9 이상)도 뺀다. 이름에 `ink`가 든 변수(`--color-reward-ink` 등 보상 원판 위 아이콘·숫자의 잉크)는 정의 짝에서도, 그 변수로 칠한 쓰임에서도 뺀다 — 1~3위는 원판 채움이 가르고 잉크는 그 위 글자색이다. 문턱은 판단값이다. 정적 검사라 점 옆의 글자·아이콘은 보지 못한다 — 다른 신호가 있으면 예외 주석. 고치는 법은 색을 바꾸기보다 다른 신호(아이콘 모양·글자·부호·선 모양·위치)를 함께 두거나 밝기 차를 벌리는 것이다(WCAG 1.4.1, `layout-principles/references/tone.md` 2절) |
| `status-dot` | warn · 취향 | 글자 앞의 작은 유채색 원으로 상태를 표시했다(● 배달 완료). 꼴은 가로·세로 4~10px + 둥근 모서리(50%·알약·크기의 절반 이상) + 유채색이나 값을 모르는 변수의 채움이다. `::before`·`::after`면 그 자리에서, 빈 요소(`<span class="dot"></span>배송 완료`)면 바로 뒤에 글자·식(`{status}`)·글자를 담은 인라인 태그가 올 때 마크업 줄에서 알린다. 모양(`.dot`)과 색(`.dot--ok`)이 다른 규칙에 나뉘어 있어도 함께 본다. Tailwind는 `w-2 h-2`(또는 `size-1.5`) + `rounded-full` + `bg-{색}-{n}`. CSS만 있고 쓰는 곳을 모르면 이름에 status·state가 든 점만 본다. 빼는 것: 무채색 점(가운뎃점), 12px 이상(아이콘·아바타), `position: absolute·fixed`(아이콘 위 개수 배지·아바타 위 접속 표시), 이름이나 조상 이름이 캐러셀·페이지·안 읽음·배지·알림·스위치·라디오·체크·손잡이·슬라이더·진행·단계·타임라인·범례·차트·글머리·로딩인 것, 뒤에 글자가 아니라 블록·버튼이 오는 것. 취향으로 둔 이유: 글자가 뜻을 전하므로 읽기·조작을 해치지 않는다 — 사용자가 "글자 옆 동그라미는 전형적인 AI 슬롭"이라고 거절한 꼴이라 기준이 없는 화면에서만 고친다 | 상태는 옅은 회색 작은 칩(+ 글자 12/500, 취소·오류만 빨강 글자)이나 큰 상태 글자(20/600) + 진행 단계 막대(`screen-kit` `.kit-state`·`.kit-steps`). 지도 노선·차트 범례처럼 색이 곧 뜻이면 무시 주석에 이유를 적는다 |
| `filled-status` | warn · 취향 | 상태·등급 같은 데이터 값을 강조색이나 거의 검정으로 채우고 흰 글자를 얹었다(목록 행의 상태 선택 "진행 중", VIP 등급 칩). 이름과 값이 함께 있을 때만 본다 — 선택자 마지막 요소의 클래스 낱말(붙임표·밑줄·대문자로 나눔)이 status·state·grade·tier·level·vip·membership이거나 `select`이고, 같은 규칙이 배경을 거의 검정(OKLCH 밝기 0.4 미만·채도 0.05 미만)이나 강조색 변수(accent·primary·brand·point·main — 파일 안 정의를 따라간다)로 칠하고 글자를 흰색(밝기 0.9 초과)이나 강조색 위 글자 변수로 둔다. 빼는 것: 고른 것(`aria-pressed`·`aria-selected`·`aria-current`·`:checked`·`.is-active`·`.selected` 등), `::before`·`::after`, 이름이 상태가 아닌 것(버튼·순위·개수 배지 — 채움이 맞는 자리), 채움만 있고 글자 색이 없는 막대. CSS(`<style>` 포함)만 보고 Tailwind 클래스는 보지 않는다. 취향으로 둔 이유: 글자가 뜻을 전하므로 읽기·조작을 해치지 않지만, 행동과 값이 같은 무게로 읽혀 화면의 위계가 무너진다 — 커머스 밖 진단(2026-12-01)의 두 화면에서 잡히고 보존 산출물 42개의 나머지에서는 0건 | 강조색 채움은 주 행동 버튼·고른 것(칩·탭·날짜·켜진 스위치)·순위·개수 표식에만. 상태·등급은 글자(굵기)·옅은 회색 칩·윤곽선, 행 안의 상태 선택은 윤곽선 꼴. 관리 표·긴 목록은 정상 값은 글자, 예외 값(연체·휴면·실패)만 칩·빨강 글자(`screen-kit` `.kit-state`·`.kit-status`). 브랜드 가이드가 채움을 정했으면 무시 주석에 이유를 적는다 |

**굵은 글자 과다의 문턱:** 보존한 산출물 57개와 승인된 초안 6개를 390px로 렌더해 굵은 글자(600 이상)의 실제 비율을 재고, 그 값과 가장 잘 맞는 셈을 골랐다.

- 굵기 선언만 세면 거의 맞지 않았다. 바탕 글자는 굵기를 적지 않으므로 어느 화면이나 굵은 선언이 절반을 넘는다. 그래서 글자 크기를 적은 규칙까지 분모에 넣는다.
- 실제로 글자의 절반 이상이 굵던 화면 27개 중 20개를 잡았다. 고치기 전 장바구니·예약·홈·대시보드·가계부 다섯 화면이 모두 들어 있다.
- 실제 비율이 40% 이하인 화면 25개 중 1개(설정 화면, 25%)를 잘못 알렸다. 40~50% 사이의 11개는 2개만 알린다. 승인된 초안 6개는 모두 조용하다.
- 놓치는 쪽과 잘못 알리는 쪽이 모두 있는 까닭: 규칙 하나가 글자 두 개에 쓰이는지 이백 개에 쓰이는지 코드로는 모른다. `h1`·`strong`의 브라우저 기본 굵기와 스크립트가 그려 넣는 글자도 세지 못한다. 조용해도 렌더한 화면에서 굵은 글자가 절반을 넘지 않는지 본다.

**없는 토큰(`unknown-token`)의 판단:** 틀린 이름 하나를 놓치는 것보다, 다른 곳에 있는 이름을 없다고 하는 쪽이 나쁘다. 그래서 있을 수 있으면 조용하다.

- 선언은 `--이름:`(CSS·인라인 스타일·템플릿 문자열), 따옴표로 적은 이름(`setProperty('--이름', …)`·style 객체·next/font의 `variable`), `@property`에서 찾는다. 이어 붙인 이름(`` `--space-${n}` ``)은 그 앞부분으로 시작하는 이름을 모두 있는 것으로 친다.
- 검사한 파일에 선언이 없으면 CLI와 편집 후 훅은 프로젝트(저장소 맨 위, 없으면 `package.json`이 있는 폴더)의 스타일·마크업 파일과 화면 코드 폴더의 스크립트에서 찾아본다. 1.5초나 파일 3,000개를 넘기면 거기서 멈추고, 토큰 파일이 보일 때만 알린다. 함수 `auditLayout(sources)`만 쓰면 넘긴 파일이 전부다.
- 같은 앞머리를 프로젝트가 따로 쓰면 말하지 않는다. 그 앞머리로 선언한 이름 가운데 suta의 이름이 셋 이상이고 절반 이상일 때만 suta의 앞머리로 본다. 토큰 파일을 통째로 옮겼으면(목록의 70% 이상) 제 이름을 얼마나 더했든 그렇다. 제 이름이 더 많은 체계에서는 빠진 이름이 npm 패키지나 빌드 결과에 있을 수 있고, 가릴 근거가 없다.
- 선언이 보이지 않으면(토큰을 다른 곳에서 불러온다) 화면이 쓰는 이름으로 정한다. suta에만 있는 이름(`--color-text-tertiary`·`--text-meta` 등)을 셋 이상 쓰고, 목록에 없는 이름이 있는 이름의 3분의 1 이하일 때만 목록과 견준다.
- Tailwind를 쓰면 Tailwind가 넣는 이름(`--color-red-500`·`--text-sm` 등)은 뺀다.
- 목록에 있는 이름은 알리지 않는다. 토큰 파일을 아예 불러오지 않은 화면은 소스만으로 가릴 수 없다(다른 곳에서 불러올 수 있다). 렌더 검사(`audit.mjs --url`)의 `missing-token`이 브라우저에서 값이 있는지 보고 잡는다.

**콘텐츠 그림:** `.art`·`.art--장면` 선택자(`layout-principles/assets/content-art.css`의 그림)와 `--art-*` 변수는 사진처럼 내용이다. 색(`hue-count`·`tinted-surface`)·효과(`effect-overuse`)·반경(`radius-variety`)·상자(`nested-card`)로 세지 않는다. 글자 크기·간격은 그대로 본다.

**서비스의 꼴과 반경:** 진입 스킬의 `scripts/identity.mjs`가 내는 각진 벌(2·4·8)이나 둥근 벌(8·12·20·24·28·알약)을 쓰는 화면은 `radius-variety`가 그 벌로 판정한다.

- 알려진 역할 이름만 본다 — `tag`·`control`·`card`·`surface`·`sheet`·`button`·`button-small`·`cta`·`media`·`panel`·`chip`·`mark`. `--radius-foo`나 `--my-radius`로 옮겨 적은 눈대중 값은 그대로 알린다.
- 바탕 다섯(`tag`·`control`·`card`·`surface`·`sheet`)을 모두 선언했으면 그 벌의 값만 토큰이다. 기본값 6·16이나 눈대중 10·14를 섞으면 하나부터 알리고, 그 벌에서 가장 가까운 값을 권한다. 각진 벌은 값이 셋뿐이고 둥근 벌은 버튼·칩이 알약이라, 기본 문턱(4종)으로는 섞인 값을 놓친다. 일부만 선언했으면 선언한 값과 기본 토큰을 함께 인정한다.
- 벌을 따로 둔 파일(`identity.css`)은 함께 검사할 때만 보인다. 폴더째 넘긴다. 역할 이름(`var(--radius-card)`)만 쓰는 파일은 혼자 검사해도 조용하다.
- 토큰 파일과 벌이 함께 있으면 기본값에서 바뀐 쪽을 쓴다. 토큰과 부품을 한 파일에 두고 벌만 따로 두어도 같다. 순서를 거꾸로 불러와 벌이 지는 것은 잡지 못한다 — 렌더한 화면에서 본다.
- 획이 가는 글꼴(SUIT)의 벌은 굵기 토큰을 한 단계 올린다(500 → 600, 600 → 700). 한 파일에 그 값이 선언돼 있으면 `bold-overuse`와 `font-weight-variety`는 원래 단계로 센다.

**React Native:** `.ts·.tsx·.js·.jsx`의 `StyleSheet.create({…})` 안 숫자·문자열 값을 CSS로 옮겨 위 규칙으로 본다 — `fontSize`·`fontWeight`(tiny-text·종류 수·bold-overuse), `padding*`·`margin*`·`gap`(spacing-off-scale), `border*Radius`(radius-variety), `color`·`backgroundColor`·`border*Color`(hue-count·tinted-surface, 스타일 이름의 뜻 단어로 짝을 지은 cvd-pair — `dotUp`·`dotDown`), `shadowRadius` 16 이상(effect-overuse). 줄 번호는 RN 코드의 그 줄이다. 토큰 참조(`space.lg`·`colors.accent`)·스프레드·조건식은 값을 모르니 세지 않는다(`layout-principles/references/react-native.md`).

## 의도적 예외

규칙이 틀린 게 아니라 이 자리에서는 감수하는 게 맞을 때가 있다. 차트 축 눈금의 작은 글자, 유리 효과가 목적인 컴포넌트, 외부 서비스 고유 색(카카오 노랑 버튼), 콘텐츠 색(사진 자리·카드 테마), 가상 목업의 예시 표시가 그 예다. 프로젝트 디자인 체계의 값에서 난 취향 warn도 그렇다. 그 줄이나 바로 앞 줄에 이유를 붙여 예외를 선언한다.

```css
.axis-tick {
  /* layout-audit-ignore: tiny-text — 차트 축 눈금, 값은 툴팁으로도 읽힌다 */
  font-size: 10px;
}
```

파일 전체에서 한 규칙을 끄려면 파일 아무 곳에나 적는다.

```css
/* layout-audit-ignore-file: effect-overuse — 유리 효과가 이 컴포넌트의 목적이다 */
```

JSX는 `{/* layout-audit-ignore: nested-card — 이유 */}`로 적는다. 이유가 없는 예외는 두지 마라. 다음 사람이 규칙을 되살릴지 판단할 근거가 없어진다.

## 커스터마이즈 포인트

| 대상 | 방법 |
|------|------|
| 기준값 | `auditLayout.ts` 위쪽 상수 — `TINY_ERROR_PX`(11), `SIZE_VARIETY`(9), `SIZE_OFF_SCALE`(2), `WEIGHT_VARIETY`(4), `BOLD_SHARE`(0.6), `HEAVY_SHARE`(0.38), `FLAT_BOLD_SHARE`(0.75), `BOLD_MIN_RULES`(8), `RADIUS_VARIETY`(4), `EFFECT_LIMIT`(3), `LONG_TEXT_CHARS`(40) |
| 토큰 이름 | `tokenNames.ts`의 `FAMILIES`(앞머리마다 있는 이름)·`SAME_ROLE`(다른 체계의 이름 → 권할 이름) — 프로젝트의 토큰 체계로 바꾸면 그 이름으로 검사한다 |
| 간격 척도 | `layoutTokens.ts`의 `SPACE`·`isOnGrid` — 프로젝트가 8px 격자면 `isOnGrid`를 8의 배수로 |
| 상자에서 뺄 요소 | `EXCLUDED_NAME`·`EXCLUDED_CLASS` 정규식에 프로젝트의 컨트롤 이름을 더한다 |
| 검사 확장자·제외 폴더 | `audit.mjs`의 `EXT`·`SKIP` |

## 주의사항

- **CSS 파서가 아니다.** 선택자 블록을 중괄호로 세어 자르고, JSX는 태그를 직접 센다. `@mixin` 안의 선언이나 런타임에 조합하는 클래스(`cn(cond && 'rounded-xl')`의 조건)는 정확히 읽지 못한다. 컴파일된 CSS나 렌더 결과로 다시 확인할 수 있다.
- **TSX 안의 여러 줄 템플릿 문자열은 마크업으로 읽지 않는다.** 예시 코드나 HTML 문자열을 담은 `` `<div …>…` `` 는 JSX가 아니기 때문이다. 한 줄짜리 ``className={`…`}``는 그대로 읽는다.
- **상자 판정은 같은 실행에 넘긴 파일만 본다.** CSS 모듈(`styles.card`)처럼 클래스 이름이 코드에 문자열로 없으면 상자로 알 수 없다. 폴더 전체를 한 번에 넘기면 CSS 파일의 클래스를 TSX에서 찾는다.
- **warn은 판단의 여지가 있다.** 대시보드는 숫자 크기가 많아 `font-size-variety`가 날 수 있다. 화면을 컴포넌트로 나눴는지 먼저 보고, 그래도 필요하면 이유를 적고 남긴다.
- **`em` 글자 크기는 판정하지 않는다.** 부모 크기를 몰라서다. `px`·`rem`만 본다. `rem`은 함께 넘긴 파일의 `html`·`:root` 글자 크기로 바꾼다(`62.5%`면 1rem = 10px, 없으면 16px).
- 코어는 Node가 바로 실행하도록 `.ts` 확장자를 붙여 import한다. 앱의 tsconfig가 이 폴더를 포함하면 `allowImportingTsExtensions`를 켜거나 이 폴더를 제외한다.
- Node 22.18 미만에서는 CLI가 `.ts`를 못 읽는다. `node --experimental-strip-types audit.mjs …`로 실행한다.
