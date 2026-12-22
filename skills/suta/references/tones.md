# 비주얼 톤 프리셋 — 사진이 없어도 편안한 화면

디자인 기준(브랜드 가이드·토큰)이 없는 새 화면에서 AI는 두 극단으로 빠지기 쉽다.
한쪽은 **과잉 AI 슬롭**(인디고·보라 그라데이션, 카드 안 카드, 연노랑·민트 배지 남발)이고, 다른 한쪽은 **죽은 와이어프레임**(모든 화면을 흑백 `#181818` + `#f4f4f4`로 밀어 온기와 중심이 사라짐)이다.

사람이 봤을 때 편안한 화면은 그 중간에 있다. **눈이 편한 4단계 표면, 맑고 절제된 강조색 1개, 뚜렷한 글자 위계, 넉넉한 여백 리듬**으로 만든다.

## 1. 브랜드색이 있을 때 vs 없을 때

- **프로젝트에 디자인 체계·브랜드색이 있다:** 그 색을 그대로 쓴다. 커스텀 브랜드색 하나에서 대비 4.5:1을 지키는 라이트·다크 팔레트 한 벌을 함께 생성하려면 `node scripts/palette.mjs '#3182f6' --both` (다크만 필요하면 `--dark`, 무채색을 강조색 쪽으로 살짝 기울이려면 `--tint`)를 실행한다.
- **브랜드색이 없다:** 무조건 흑백으로 통일하지 않고, 화면의 성격과 사진 유무에 맞는 아래 **4가지 검증된 톤 프리셋** 중 하나를 고른다.

## 2. 4가지 편안한 비주얼 톤 프리셋

정본 CSS는 `patterns/layout-principles/assets/tone-presets.css`, TypeScript 정본은 `patterns/layout-principles/assets/tonePresets.ts`에 있다. CLI로 바로 뽑을 수 있다: `node scripts/palette.mjs --preset <이름> --both` (라이트만은 생략, 다크만은 `--dark`).

### 라이트 모드 (기본)

| 프리셋 (`data-suta-tone`) | 언제 고르는가 | 바탕 · 면 · 서브틀 · 주 글자 | 강조색 · 호버 · 선택 바탕 | 분위기 |
|---|---|---|---|---|
| `warm-everyday` (따뜻한 일상) | 예약 · 생활 · 동네 커뮤니티 · 가계부 · 건강처럼 사진이 적고 친근해야 하는 앱 | `#f5f2ed` · `#ffffff` · `#f0ece4` · `#1f1c18` | `#008451` · `#007246` · `#e6f4ec` | 린넨 톤 바탕과 따뜻한 먹색으로 사진 없이도 온기가 돈다 |
| `clean-product` (깔끔한 업무 도구) | SaaS · 대시보드 · 관리 표 · 작업 목록 · 채용처럼 정보 밀도와 신뢰가 중요한 도구 | `#f2f4f6` · `#ffffff` · `#eef1f4` · `#191f28` | `#1d68e0` · `#185bc8` · `#e7f0fe` | AI 기본 남보라가 아닌 맑고 정돈된 프로덕트 톤 |
| `editorial-calm` (차분한 읽기 · 학습) | 기사 · 리뷰 · 문서 · 어학 학습 · 코스처럼 오래 읽고 집중하는 화면 | `#f4f6f8` · `#ffffff` · `#eef2f5` · `#181d24` | `#0078c8` · `#0067ad` · `#e7f3fc` | AI 티 없는 산뜻한 블루와 연한 선택 면(`#e7f3fc`)으로 집중하기 좋다 |
| `crisp-commerce` (사진이 주인공) | 음식 주문 · 커머스 · 숙소 · 갤러리처럼 **실제 사진이 화면의 색을 채우는** 화면 | `#f4f4f4` · `#ffffff` · `#efefef` · `#181818` | `#181818` · `#2e2e2e` · `#eaeaea` | UI가 한 발 물러나 사진과 할인 색을 주인공으로 세운다 |

> 모든 프리셋은 라이트·다크 모두 글자 3단계(`text`·`secondary`·`tertiary`)가 4단 표면(`surface`·`canvas`·`surface-subtle`·`surface-elevated`)과 `surface-hover`·`accent-soft`에서 명암비 4.5:1 이상이며, 강조색(`accent`·`accent-hover`·`accent-active`·`accent-text`), 시맨틱 4종, 등락, 잠김 색까지 모두 기준 대비를 통과한다.

### 다크 모드 (`data-theme="dark"`)

다크 모드에서 순수 검정(`#000000`) + 형광 보라 글로우로 가지 않는다. **`--color-canvas` < `--color-surface` < `--color-surface-elevated` < `--color-surface-subtle` 순서로 밝기가 단조 증가**해 카드 안 칩·입력칸이 어두운 구멍처럼 꺼지지 않는다. 강조색은 어두운 면 위에서 맑게 읽히는 밝은 톤 + 어두운 잉크(`--color-on-accent`) 짝을 쓴다.

| 프리셋 (`data-theme="dark"`) | 바탕 · 면 · 떠 있는 면 · 서브틀 · 주 글자 | 강조색 · 호버 · 위 글자 · 선택 바탕 |
|---|---|---|
| `warm-everyday` | `#141210` · `#1e1b18` · `#26221e` · `#2c2722` · `#f3efe9` | `#49c892` · `#60d4a2` · `#0a1b13` · `#173025` |
| `clean-product` | `#111419` · `#1b1f27` · `#232833` · `#272d38` · `#f2f4f8` | `#68a2ff` · `#7fb0ff` · `#071224` · `#1a2b44` |
| `editorial-calm` | `#111418` · `#1a1f26` · `#212730` · `#262d36` · `#f0f4f8` | `#5cb5f5` · `#73c2f8` · `#071622` · `#162939` |
| `crisp-commerce` | `#121212` · `#1c1c1c` · `#242424` · `#292929` · `#f3f3f3` | `#f0f0f0` · `#dcdcdc` · `#141414` · `#2e2e2e` |

## 3. 표면 4단계 · 선/아이콘 3단계 · 상호작용 상태 토큰

`layout-tokens.css`와 `tone-presets.css`가 함께 정의하는 역할 토큰이다. 다크 모드에서 표면은 계단처럼 단조 증가하고, 선·아이콘은 용도별 대비 기준(헤어라인 vs WCAG 1.4.11 비텍스트 3:1)으로 나뉜다.

| 분류 | 토큰 | 역할 |
|---|---|---|
| 표면 4단계 | `--color-canvas` | 가장 낮은 바탕 · 구역 사이 띠 · 흰 카드 뒤 페이지 바탕 |
| | `--color-surface` | 기본 면 · 카드 · 콘텐츠가 놓이는 면 |
| | `--color-surface-elevated` | 떠 있는 면 · 모달 · 바텀시트 · 팝오버 · 드롭다운 |
| | `--color-surface-subtle` | 카드 안 칩 · 입력칸 · 요약 칸(라이트는 살짝 가라앉고 다크는 `surface`보다 밝아 단조 증가) |
| 선 · 아이콘 3단계 | `--color-line` | 얇은 선 · 행 구분(저대비 헤어라인) |
| | `--color-line-elevated` | 떠 있는 면의 외곽선(라이트는 `transparent`, 다크는 `rgb(255 255 255 / 0.12)` 반투명 림) |
| | `--color-line-strong` | 강한 선 · 윤곽선 버튼 · 입력칸 · 체크박스 테두리(3:1 이상) |
| | `--color-icon-muted` | 보조 아이콘 · 꺾쇠 · 빈 상태 아이콘(3:1 이상) |
| 상호작용 상태 | `--color-surface-hover` | 면 위 호버 상태(State Layer) |
| | `--color-accent-hover` | 주 버튼 호버 면(위 글자 대비 4.5:1 이상 유지) |
| | `--color-accent-active` | 주 버튼 눌림 면(위 글자 대비 4.5:1 이상 유지) |

## 4. 시맨틱 상태색 4종과 등락 색

임의의 파스텔 상태 상자 대신 OKLCH 균일 명도(라이트 `L ≈ 0.502`, 다크 `L ≈ 0.740`)로 시각 무게를 맞춘 시맨틱 4종을 제공한다. 균일 명도에서는 색각 이상 시 밝기 단서가 줄어드므로 **반드시 글자·아이콘과 함께 사용**한다(색 점·단색 배지 단독 표시 금지).

| 역할 | 라이트 (`ink` / `soft` / `on-*`) | 다크 (`ink` / `soft` / `on-*`) | 쓰임 |
|---|---|---|---|
| `info` (`--color-info`) | `#0061bf` / `#e7f1ff` / `#ffffff` | `#6dadff` / `#1a2b42` / `#081321` | 중립 안내 · 도움말 · 참고 배지 |
| `success` (`--color-success`) | `#007749` / `#e4f5ea` / `#ffffff` | `#6cbf91` / `#182f23` / `#07170e` | 완료 · 정상 · 영업/접수 가능 |
| `warning` (`--color-warning`) | `#8c5600` / `#ffedda` / `#ffffff` | `#e19a3d` / `#342412` / `#1c1205` | 주의 · 혼잡 · 마감 임박 |
| `danger` (`--color-danger`) | `#b61e2a` / `#ffebe9` / `#ffffff` | `#ff7e79` / `#3b1f1e` / `#240808` | 오류 · 취소 · 되돌릴 수 없는 행동 |

- 다크 시맨틱은 단일 HEX로 흰 글자와 어두운 표면을 동시에 4.5:1로 채울 수 없으므로 채움 위 글자(`--color-on-*`)에 짙은 잉크를 둔다.
- **시세 등락 색 (`--color-rise` · `--color-fall`):** 라이트 `#bc0021` / `#005dcb`, 다크 `#ff7974` / `#74acff`. 반드시 부호(`+`·`−`)나 `▲`·`▼`와 함께 쓴다.

## 5. 적용 방법

```css
@import './layout-tokens.css';
@import './tone-presets.css';
```

루트나 화면 틀에 `data-suta-tone`을 붙인다. 다크 모드는 같은 요소나 조상(`html`)에 `data-theme="dark"`를 붙이면 자동으로 전환된다(`theme-toggle` 패턴과 그대로 맞물린다).

```html
<!-- 라이트 -->
<main class="kit-screen" data-suta-tone="warm-everyday">…</main>
<!-- 다크 -->
<main class="kit-screen" data-suta-tone="editorial-calm" data-theme="dark">…</main>
```

## 6. 강조색 면적 · 비중 원칙과 5가지 감각

Google Material 3 · Apple HIG · Toss TDS 관례에 따라 화면 면적의 비중을 지킨다: **중립 면(`--color-canvas`·`--color-surface`) 85~90% / 보조 면(`--color-surface-subtle`·`--color-accent-soft`) 8~12% / 강조색 채움(`--color-accent`) 3~8% 이내**.

1. **상단 요약·히어로 카드 전체를 진한 `--color-accent` 단색으로 덮지 않는다.** 특히 유채 프리셋(`warm-everyday`·`clean-product`·`editorial-calm`)에서 큰 요약 카드나 헤더 전체를 진한 초록·파랑으로 채우면 화면이 과하게 무거워진다. 흰 `--color-surface` 또는 연한 `--color-accent-soft` 위에 **주 CTA·선택 상태·진행 막대만** `--color-accent`로 강조한다.
2. **바탕과 면의 4단계로 덩어리를 나눈다.** 옅은 바탕(`--color-canvas`) 위에 카드(`--color-surface`), 떠 있는 층(`--color-surface-elevated`), 안쪽 칩·입력칸(`--color-surface-subtle`)을 올려 테두리·그림자 남발 없이도 계층이 읽히게 한다.
3. **사진이 없는 화면은 리듬과 밀도로 살린다.** 실제 사진이 없으면 회색 빈 상자를 억지로 채우지 말고, 깔끔한 행 목록·핵심 숫자 카드·진행 막대·여백 리듬으로 완성도를 만든다.
4. **상태 색은 예외에만 아껴 쓰고, 글자·아이콘을 동반한다.** 정상 상태는 담백한 중립 글자로 두고, 안내·완료·주의·오류처럼 사용자가 바로 봐야 하는 상태만 시맨틱 4종(`-soft` + 잉크 색 + 아이콘)으로 띄운다.
5. **유채색은 강조색 1개 + 시맨틱 4종까지.** 시세 등락 색(`--color-rise`·`--color-fall`)과 보상 금·은·동(`--color-reward*`)은 의미 색으로 따로 센다.

