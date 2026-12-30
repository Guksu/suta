# 눈과 치수로 고르는 가게 — 다 꺼내 놓은 자리 · 치수 표 · 짚는 상세

`patterns/layout-principles/references/catalog-shapes.md`에서 이 꼴을 골랐을 때 읽는다. 그릇·조명·만년필처럼 모양과 크기로 고르는 물건이 열에서 마흔 점쯤일 때 선다. 배경을 딴(오린) 사진이 있어야 한다.

파일(이 차례로): `screen-kit.css` → 머리·바닥글(`references/shop-head.md`) → 목록 `screen-kit-catalog-table.css` · 상세 `screen-kit-catalog-point.css`. 폰은 900 아래, 웹은 901부터다.

## 고르기와 값

### 목록: 다 꺼내 놓은 자리 + 치수 표

**고른다**
- 파는 물건이 열에서 마흔 점쯤이라 한 장면에 다 보일 수 있다.
- 손님이 생김새와 크기로 고른다(그릇·조명·만년필·손공구).
- 물건을 한 빛 아래 한 장으로 찍었거나, 같은 축척으로 맞춰 놓을 수 있는 오린 사진이 있다.

**쓰지 않는다**
- 백 점이 넘거나 계속 늘어나는 가게, 사진의 바탕과 각도가 제각각인 가게는 `screen-kit-catalog.css`의 꼴을 쓴다.
- 치수를 모르면 표를 만들지 않는다. 지어낸 치수로 옆모습을 그리지 않는다.

**장면을 만들 때**
- 왼쪽 위(폭 35%, 높이 20%)를 비운다. 제목이 거기 선다.
- 바탕은 투명하거나 쪽의 바탕과 같은 색으로 하고, `--kit-spread-ground`에도 그 색을 준다.
- 폰 장면은 세로로 길게 따로 놓는다. 넓은 장면을 줄이면 물건이 손톱만 해진다.
- 처음부터 이름표를 다는 물건은 예닐곱이면 충분하다. 나머지는 가리키거나 고를 때 나온다.
- 3D 장면이 없으면 오린 사진을 `spots`마다 준다. 넓은 화면은 줄을 어긋나게, 폰은 세 개씩 놓으면 선다.

**1440**: 제목 68/700, 좌우 여백 40, 이름표 14, 표의 행 76, 이름 18, 옆모습 칸 `clamp(196px, 18cqi, 260px)`, 담기 36 높이, 구역 사이 96

**390**: 제목 44/700, 좌우 여백 20, 물건마다 24px 이상 눌림, 쓰임 줄은 옆으로 넘김, 표의 행 64(이름·고른 차례의 값 하나·옆모습·값·담기), 차례는 고르는 칸과 "큰 것부터" 버튼, 구역 사이 72. 360과 320보다 좁아지면 옆모습과 담기가 함께 준다

### 상세: 짚는 꼴

**고른다**
- 만든 자리(이음매·끝·바닥·재료가 바뀌는 데)가 값을 설명하는 물건이다.
- 짚을 자리가 셋에서 다섯이고, 물건 폭 700px 이상의 오린 사진이 있다.
- 한 점 한 점이 달라 고르는 것에 따라 값이 바뀌면 특히 잘 맞는다.

**쓰지 않는다**
- 입거나 놓인 모습이 결정을 만들면 `screen-kit-catalog-buy.css`의 flow·wall, 읽을 글이 길면 columns를 쓴다.
- 짚을 자리가 없으면 선을 지어내지 않는다. `points`를 비우고 `size`를 주면 같은 틀에 큰 그림과 치수선만 선다.

**1440**: 이름 72/700(왼쪽 위), 물건 폭 740, 자리의 값 32, 글 폭 226, 선 1px과 점 지름 7. 사는 줄은 아래에 고르는 그림·값·버튼(220×56)으로 오른쪽에 모인다

**390**: 이름 44, 물건 폭 92cqi(치수선이 서면 68cqi), 그림 위에는 짧은 이름표 넷(짙은 표 24 높이)과 선만, 사실은 아래 글로. 순서는 고르는 그림 → 치수 → 받는 날 → 값과 버튼(56)

**함께 쓰는 구역**
- 뒤집은 바닥처럼 오린 물건 하나와 말이면 `PointHalf`
- 고르는 것을 다른 방향에서 견주면 `PointCompare`. 고르면 첫 장면으로 옮겨 준다
- 실제로 쓰는 장면이면 `SceneTags`, 같이 쓰는 물건이면 `SceneRow`, 관리와 배송은 `SideList`

## 쓰는 법

### 목록 — `ScreenKitCatalogTable.tsx` + `screen-kit-catalog-table.css` + `catalogTable.ts`

함께 불러온다: `screen-kit.css`. 자리와 크기는 모두 사진의 비율(0~1)로 적는다. 파일 머리 주석에 순수 HTML 마크업 전체가 있다.

**`Spread`** — 가진 물건을 모두 한 장면에 놓은 첫 화면과, 쓰임으로 고르는 줄

| prop | 뜻 |
|---|---|
| `title` · `lead?` | 왼쪽 위에 서는 큰 제목과 한 줄 |
| `wide` · `phone?` | 장면 `{ width, height, photo?, spots, names? }`. `phone`이 없으면 폰에서 넓은 장면을 옆으로 넘긴다 |
| `items` | `{ id, name, price, href, uses }[]` |
| `uses` · `onUse?` | 고르는 줄 `{ id, label }[]`. 고르면 맞는 것만 남고 나머지는 물러나 눌리지 않는다(`inert`) |
| `labels?` | `ask` `hint` `count(n)` `numbered({ name, no })` `skip` |

- `spots`: `{ id, item, no?, x, y, w, h, outline?, photo? }[]`. `item`은 상품 id이고 같은 상품이 여러 번 놓여도 된다. 장면이 한 장이면 `outline`(윤곽 점의 비율 좌표), 낱개로 오린 사진이면 `view.photo`를 비우고 자리마다 `photo`를 준다.
- `names`: 처음부터 적어 둘 이름표 `{ spot, at: 'up' | 'in' | 'down' }[]`. 빈 바닥이 있는 쪽을 고른다.
- 이름표는 서로와 화면 끝, 장면의 위 끝을 스스로 피한다(`settleTags`). 폰에서 작아진 물건도 24px로 눌리고, 붙어 있으면 자리를 서로 밀어낸다(`pressShifts`).

```html
<section class="kit-spread"><div class="kit-spread-say"><h1>…</h1><p>…</p></div>
  <a class="kit-spread-skip" href="#ask">그림 건너뛰고 고르기</a>
  <div class="kit-spread-stage"><div class="kit-spread-view" data-for="wide" style="--kit-spread-ratio: 2160 / 1144">
    <img class="kit-spread-photo">
    <ul class="kit-spread-spots"><li style="--x: .08; --y: .12; --w: .09; --h: .14"><a href><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="…"/></svg><span class="kit-sr">흰 갓 2번, 58,000원</span></a></li></ul>
    <div class="kit-spread-tags" aria-hidden="true"><span data-look="up" style="--x; --y; --w"><b>흰 갓</b> <span>58,000원</span></span></div></div></div>
  <div id="ask" class="kit-spread-ask" role="group" tabindex="-1"><h2>어디에 쓰세요?</h2><ul><li><button aria-pressed="false">식탁 위</button></li></ul><p role="status">고르면 맞는 것만 남아요</p></div></section>
```

**`SceneRow`** — 한 갈래를 같은 축척으로 한 줄에. `id?` `title` `lead?` `photo` `items{ id, name, href, price, note?, added?, x, y, w, h }[]` `layout: 'full' | 'side'` `onAdd?` `labels?`. 낱개로 오린 사진이면 이미 있는 `ScreenKitCatalog`의 `Lineup`을 쓴다.

**`SceneTags`** — 쓰는 장면과 이름표. `title?` `photo` `tags{ id, name, note?, href, x, y }[]`. `x·y`는 이름표의 왼쪽 위다. 폰은 이름만 보이고, 화면 오른쪽 끝을 넘으면 스스로 당겨진다. `PointHalf`의 `media`에도 넣는다.

**`SizeTable`** — 옆모습이 같은 축척으로 선 치수 표. `id?` `title` `columns{ id, label, keep? }[]` `rows{ id, name, href, note?, shape, cells, added? }[]` `initial?{ by, order }` `onAdd?` `labels?`
- `shape`: `{ width, height, path, view }`(윤곽 SVG) 또는 `{ width, height, src }`(여백 없이 자른 오린 사진을 검은 그림자로). 단위는 cm든 mm든 하나로 통일한다.
- `cells`: `Record<열 id, { text, by? }>`. `by`가 차례를 정한다. 견줄 수 없는 값은 `by`를 비우며, 어느 차례에서도 끝에 선다.
- `keep`은 폰에서도 늘 서는 칸 하나(값).

**`SideList`** — 왼쪽 큰 말, 오른쪽 짧은 답. `id?` `title` `items{ label, value }[]`

공개 변수

| 변수 | 기본 |
|---|---|
| `--kit-spread-ground` | 물러난 물건을 덮는 색. `--color-surface`(쪽의 바탕과 같아야 한다) |
| `--kit-spread-shift` · `--kit-spread-cut` (`-phone`) | 장면을 내리고 접는 만큼 0 |
| `--kit-spread-title-size` · `-phone` | `clamp(46px, 4.72cqi, 76px)` · `clamp(38px, 11.3cqi, 52px)` |
| `--kit-spread-say` · `--kit-spread-least` | 제목 아래 글의 폭 · 폰 장면이 없을 때의 폭 960px |
| `--kit-along-phone` · `--kit-along-side` | 폰의 줄 폭(비우면 셈) · side의 줄 폭 53cqi |
| `--kit-scene-lift` · `--kit-scene-zoom-phone` · `--kit-scene-shift-phone` | 0 · 100% · 0% |
| `--kit-size-unit` · `-phone` | 1단위가 몇 px인가. 비우면 가장 큰 것이 칸에 들게 셈한다 |
| `--kit-table-space` · `-phone` · `--kit-site-gutter` | 96px · 72px · 좌우 40(폰 20) |

React가 화면에 뜬 뒤 재서 붙이는 것 — 손으로 마크업을 옮기면 직접 준다.

- `.kit-spread-tags[data-tight]`: 이름표끼리 닿으면 값을 숨기고 이름만 남긴다
- `.kit-spread-ask[data-long]`: 고르는 말이 한 줄에 못 서면 물음과 안내를 윗줄에 둔다
- `.kit-along-scroll`의 `--_least`: 이름의 실제 폭으로 잰 줄의 가장 좁은 폭. 재기 전에는 `--kit-along-least`
- `.kit-size`의 `--widest`: 가장 넓은 물건의 폭(없으면 25로 셈한다)

클래스는 `SceneRow`가 `.kit-along*`, `SideList`가 `.kit-answers`다.

순수 함수(`catalogTable.ts`): `settleTags` `crowdedTags` `pressShifts` `frontSpots` `outlinePoints` `sortRows` `shapeUnit` `rowWidth`

### 상세 — `ScreenKitCatalogPoint.tsx` + `screen-kit-catalog-point.css` + `catalogPoint.ts` + `catalogPointDraw.ts`

**`PointStage`** — 큰 물건 하나에서 선을 뽑아 자리마다 사실을 적는다. `id?` `title` `lead?` `views` `value` `children`(=`PointBuy`)
- `views`: 고르는 것마다 하나 `{ id, photo, points?, size? }`. 그림의 틀(카메라)이 같아야 바꿀 때 물건이 튀지 않는다.
- `photo`: `{ src, width, height, alt, box? }`. `box`는 사진 속 물건의 바깥 끝(비율).
- `points`: `{ id, x, y, side?, name, short?, value?, text?, at?, phone? }[]`. `x·y`는 사진 속 점, `side`는 글이 설 쪽(`start`·`end`, 비우면 가까운 쪽), `short`는 폰의 짧은 이름표, `at`은 선이 물건의 잘 보이는 데를 가로지를 때만 글의 높이, `phone`은 폰 이름표를 옮기는 거리.
- `size`: 짚을 자리가 없는 물건의 치수선 `{ width, height, level? }`

**`PointBuy`** — 사는 자리 한 줄. `facts?` `legend?` `picks?{ id, label, note?, photo? }[]` `value?` `onChange?` `when?` `price` `action{ label, onClick, added?, disabled? }`. 고르는 그림은 라디오라 화살표 키로 움직인다.

**`PointHalf`** — 오린 물건과 말. `id?` `title` `lead?` `media` `flip?` `children?`. 바탕이 있는 사진은 `SiteSplit`을 쓴다.

**`PointCompare`** — 고르는 것들을 크게 나란히. `title` `items{ id, label, note?, photo }[]`(둘에서 넷) `value` `onPick`

```html
<section class="kit-point"><div class="kit-point-say"><h1>…</h1><p>…</p></div>
  <div class="kit-point-scene" style="--bw; --bx; --by; --photo; --thing"><img class="kit-point-photo" data-on></div>
  <svg class="kit-point-wires" aria-hidden="true"><g><path d="M280 200H340"/><circle r="3.5"/></g></svg>
  <div class="kit-point-tags" aria-hidden="true"><span style="--x: 36px; --y: 254px">입술</span></div>
  <div class="kit-point-buy"><p class="kit-point-facts"><span>…</span></p>
    <fieldset class="kit-point-picks"><legend class="kit-sr">세 점 가운데 고르기</legend><label><input type="radio" checked><img alt=""><span><b>1번</b> 620g</span></label></fieldset>
    <div class="kit-point-pay"><p class="kit-point-when">…</p><p class="kit-point-price">68,000원</p><button class="kit-button">1번 담기</button></div></div>
  <dl class="kit-point-notes"><div class="kit-point-note" data-point="lip" data-side="start" style="--top: 190px"><dt>입술</dt><dd class="kit-point-value">4.0mm</dd><dd>…</dd></div></dl></section>
```

React가 아니면 선은 비워 두고(`<svg class="kit-point-wires" aria-hidden="true"></svg>`) `createPointLines`가 긋게 한다. 글의 자리와 폰의 이름표도 함께 놓고, 폭이나 글꼴이 바뀌면 다시 잰다.

```js
import { createPointLines } from './catalogPointDraw.js' // catalogPoint.ts와 함께 옮긴다

const lines = createPointLines({ root: document.querySelector('.kit-point') })
// x·y는 사진 속 점(비율), thing은 사진 속 물건의 바깥 끝(비율)
lines.show({ points: [{ id: 'lip', x: 0.21, y: 0.34 }, { id: 'foot', x: 0.62, y: 0.8 }], thing: { left: 0.2, top: 0.24, right: 0.73, bottom: 0.57 } })
// 다른 것을 고르면 사진의 data-on과 글을 바꾼 뒤 show를 다시 부른다. 화면을 떠날 때 lines.stop()
```

공개 변수

| 변수 | 기본 |
|---|---|
| `--kit-point-size` · `-phone` | 물건의 폭 `min(51.4cqi, 740px)` · 92cqi. 치수선이 서면 `min(42cqi, 600px)` · 68cqi |
| `--kit-point-block` · `-phone` | 물건의 가장 큰 높이 `min(33.4cqi, 480px)` · 320px. 세로로 긴 물건은 이 값이 정한다 |
| `--kit-point-top` · `--kit-point-foot` | 물건 위 76px · 아래 사는 줄 자리 260px |
| `--kit-point-note` | 글 폭 `clamp(172px, 15.7cqi, 226px)` |
| `--kit-point-space` · `-phone` · `--kit-site-gutter` | 96px · 72px · 좌우 40(폰 20) |

`--push`·`--more`는 React가 넣는다(긴 제목 아래로 물건을 내리는 만큼, 장면을 늘리는 만큼).

순수 함수(`catalogPoint.ts`): `pointSide` `placeNotes`(선이 엇갈리지 않게 글의 차례를 정한다) `stackNotes`(겹치면 아래로, 바닥을 넘으면 다시 위로) `wirePath`(수평으로 가다 45도로 한 번 꺾고, 8px 이하로 어긋나면 곧게) `phoneLabels`
