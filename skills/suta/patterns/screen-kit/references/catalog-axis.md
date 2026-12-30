# 값 하나로 줄을 서는 가게 — 축 · 띠 · 감싼 띠 · 벽

`patterns/layout-principles/references/catalog-shapes.md`에서 이 꼴을 골랐을 때 읽는다.

파일(이 차례로): `screen-kit.css` → 머리·바닥글(`references/shop-head.md`) → 목록 `screen-kit-catalog-axis.css` · 상세 `screen-kit-catalog-buy.css` + `screen-kit-catalog-wrap.css`. 셈은 `catalogAxis.ts`다. React는 `ScreenKitCatalogAxis.tsx`·`ScreenKitCatalogWrap.tsx`이고, 상세의 고르는 칸은 `ScreenKitCatalogBuy.tsx`의 `BuyPick look="rows"`·`BuyBar`다. HTML 마크업 전체는 두 CSS의 머리 주석에 있다.

## 고르기와 값

**고른다** — 파는 것이 모두 같은 갈래이고, 손님이 **숫자 하나**로 고를 때. 면의 굵기, 만년필의 심, 전구의 지름, 드릴 날, 원두의 분쇄도처럼 "작은 것부터 큰 것까지"가 말이 되고, 그 차이가 **눈에 보여야** 한다. 열둘에서 마흔 개 사이가 맞다.

**쓰지 않는다**
- 갈래가 섞인 가게(옷·그릇·책이 함께). 축이 하나가 아니다.
- 숫자가 겉모습에 드러나지 않을 때(용량·전력). 실제 비율로 세워도 다 같아 보인다.
- 같은 거리에서 찍은 사진이 없을 때. 칸마다 거리가 다르면 가는 것과 굵은 것이 같아 보여 견줄 수 없다.
- 마흔 개가 넘을 때. 벽의 칸은 24px 아래로 줄지 않아 화면을 넘친다.

### 네 꼴을 언제 쓰나

| 꼴 | 자리 | 이럴 때 |
|---|---|---|
| 화면 폭이 축(`AxisRack`) | 목록의 첫 장면 | 배경을 딴 실제 비율 그림이 있을 때. 없으면 띠부터 시작한다 |
| 크기를 따르는 띠(`GradedRow`) | 목록 본문 | 결을 가까이 찍은 사진이 물건마다 있을 때. 거르거나 차례를 바꾸면 같은 폭으로 고르게 선다 |
| 감싼 띠(`Wrap`) | 상세의 첫 장면 | 고른 물건의 결이 화면 폭을 채울 만큼 클 때(1920 이상) |
| 전부의 벽(`WrapAll`) | 상세, 띠 바로 아래 | 옆 것과 바꿔 가며 고를 때. "추천 상품" 줄 대신 쓴다 |

눈금자·선·점은 그리지 않는다. 물건이 실제 비율로 서 있고 숫자의 획이 함께 굵어지면 그것이 자다. 품절은 색을 빼는 대신 **잘린 밑동 사진**과 다시 들어오는 날로 말하고, 밑동 사진이 없으면 사진이 옅어진다.

### 값

| | 1440 | 390 |
|---|---|---|
| 첫 장면 | 물건 높이 20.8cqi(300 안팎), 숫자 80 | 물건을 뉘어 한 화면에 전부, 가장 두꺼운 것 54, 숫자 38, 숫자 칸 132 |
| 고르기 | 마우스가 120ms 머물면 고름, 화살표 키, 누름 | 숫자를 눌러 구간을 열면 줄이 44로 벌어지고 그 안에서 고름 |
| 누르는 자리 | 가는 물건도 24 | 연 구간의 줄 44 |
| 띠의 사진 | 줄마다 140 → 480, 사진 폭은 모두 1080 | 글 184 + 사진, 행 높이 96~154 |
| 거른 목록 | 한 줄 여섯까지 같은 폭, 높이 280(한 줄이면 420) | 그대로 |
| 띠의 숫자 | 44(획 100~900) | 36(획 100~700) |
| 감싼 띠 | 위 결 300 · 띠 · 아래 끝 136, 네 칸 한 줄, 값 208, 이름 44/700 | 위 결 196 · 아래 끝 100, 한 칸씩 아래로, 값 148, 담기 56 |
| 벽 | 한 줄, 높이 260, 고른 것이 위아래로 16 나옴 | 다섯 칸씩 여러 줄, 높이 84, 8 나옴 |

사이 폭: 첫 장면은 1001부터 서고 그 아래는 뉜다. 띠는 1080 아래에서 여섯 칸이면 세 칸씩 두 줄이 된다. 감싼 띠의 네 칸 한 줄은 1080부터이고, 901~1079는 두 줄이다.

### 사진

- 물건마다 두 장: 화면을 채우는 결(가로 1920) 하나, 아래에서 끝나는 밑동 하나. 둘은 같은 폭·같은 거리에서 찍는다.
- 첫 장면의 그림은 모두 한 장에 그려 `AxisCut`으로 잘라 쓴다. 서른 장을 따로 받지 않는다.
- 색은 물건에서만 온다. 바탕은 무채색으로 두고, 강조색 채움은 담는 버튼 하나다.

## 쓰는 법

### 셈 — `catalogAxis.ts` (순수 함수, 물건은 값이 작은 것부터 넘긴다)

| 함수 | 하는 일 |
|---|---|
| `valueWeight({ value, min, max, from = 100, to = 900 })` | 값 → 획의 굵기. 배수로 셈한다. 0에서 시작하는 축은 곧은 비례 |
| `bandsOf({ values, starts })` | 구간 나누기 → `{ at, count, from, to }[]`. 물건이 없는 구간은 만들지 않는다 |
| `axisPlaces({ values, bands, inline, gutter = 40, least = 24, gap = 11, bandGap = 21, spans?, most? })` | 실제 비율로 화면 폭에 놓을 자리 → `{ places: { left, size, slotLeft, slot }[], scale }`. 누르는 자리는 24px부터. `spans`는 구간 설명의 폭, `most`는 물건 하나의 최대 폭이다 |
| `laidUnit({ values, thickest = 54, total = 340 })` | 폰에서 값 1이 몇 px인지 — 물건이 많아도 뉜 축이 한 화면에 든다 |
| `gradedRows({ items, starts?, low = 140, high = 480, most = 6 })` | 목록의 줄 나누기 → `{ items, height, even }[]`. `starts`가 없으면(거른 목록·다른 차례) 같은 폭으로 고르게 |
| `shareColumns({ shares })` | 칸의 폭 → `grid-template-columns` 값. 글이 들어갈 폭은 남긴다 |
| `wallShares(values, most = 3.2)` · `slimNames({ shares, inline = 1120, name = 88 })` | 벽의 칸 몫 · 이름을 세울지 |
| `neighborsOf({ items, id })` | `{ before?, after? }` — 끝에서는 한쪽이 없다 |

### `AxisRack` — 화면 폭이 축인 첫 장면

| prop | 뜻 |
|---|---|
| `items: AxisItem[]` | `WareItem`(id·name·href·price·originalPrice·discount·soldOut·note·fact·photo) + `value`, `mark`("1.2"), `unit?`, `art?`(선 모습), `artLaid?`(폰에서 뉜 모습), `photoEnd?`(품절일 때의 잘린 밑동), `onAdd?` |
| `bands` | `bandsOf` 결과에 `label`("0.6~1mm, 5가지")을 더한 것 |
| `band` · `onBand` | 고른 구간의 차례(없으면 `null`). 같은 숫자를 다시 누르면 `null` |
| `shown?` | 다른 조건까지 걸러 남은 id. 나머지는 옅어지고 고를 수 없다 |
| `pick` · `onPick` | 이름·값·담기가 붙는 하나 |
| `label` · `words?` · `style?` | 구역 이름 · `{ add, addName }`(기본 한국어) · 공개 변수 |

`AxisCut { src, total, at, size, bleed?, axis? }` — 여럿을 한 장에 그린 그림에서 한 조각만 보인다. `art`·`artLaid`에 넣는다.

```html
<section class="kit-axis" aria-label="굵기로 고르기" style="--unit: 1.8">
  <div class="kit-axis-row"><div class="kit-axis-band" data-on style="--gap; --hang; --end">
    <button class="kit-axis-pick" aria-pressed="true"><span class="kit-axis-mark" style="--wt: 100; --wt-small: 100">0.6</span><span class="kit-axis-caption">0.6~1mm, 5가지</span></button>
    <div class="kit-axis-things">
      <label class="kit-axis-thing" style="--v: 1.2; --size: 6.6; --slot: 24"><input type="radio" name="하나"><span class="kit-sr">이름 1.2mm</span><span class="kit-axis-art"><span>선 모습</span></span></label>
      <div class="kit-axis-tag" style="--x: 172"><p><a>이름 1.2mm</a> <span class="kit-axis-cost">4,200원 <button class="kit-axis-add">담기</button></span></p></div>
    </div></div></div>
</section>
```

공개 변수: `--kit-axis-ground`(뒤의 면) · `--kit-axis-backdrop`(걸어 둔 자리의 그림, 넓은 화면만) · `--kit-axis-block`(그림 높이) · `--kit-axis-pull`(고른 것의 transform, 아래로 12px) · `--kit-axis-pull-origin` · `--kit-axis-mark-size`(56~84) · `--kit-axis-laid-start`(폰의 숫자 칸, 가장 좁게 132) · `--kit-axis-tail`(그림 안 물건 아래의 빈 높이 0) · `--kit-axis-between`(폰의 구간 숫자 사이 글자 "~", 영어는 "–")

### `GradedRow` — 크기를 따르는 띠

`line`(`gradedRows`의 한 줄) · `range { min, max }`(가게 전체의 값 — 걸러도 숫자의 굵기가 같다) · `eager?` · `heading?`('h2'|'h3') · `words?` · `label?` · `blankIcon?`(사진 없는 칸의 아이콘). 줄에 사진이 하나도 없으면 사진 자리를 없앤다

```html
<ul class="kit-graded-row" style="--columns: minmax(…, 0.6fr) …; --tall: 140">        <!-- 거른 목록이면 data-even -->
  <li class="kit-graded" data-soldout data-end style="--tall-phone: 98">                <!-- 밑동 사진이 있는 품절이면 data-end -->
    <div class="kit-graded-photo"><img width="1920" height="960"></div>
    <div class="kit-graded-say"><h2 class="kit-graded-title"><a><span class="kit-graded-mark">0.6<small>mm</small></span> 이름</a><span class="kit-graded-fact"> 1분</span></h2>
      <p class="kit-graded-price">6,400원 <button class="kit-axis-add">담기</button></p><p class="kit-graded-note"><em>12%</em> <s>4,800원</s></p></div></li>
</ul>
```

공개 변수: `--kit-graded-distance`(사진의 폭 1080 — 모든 칸이 같은 거리)·`-phone`(620) · `--kit-graded-at`(30%) · `--kit-graded-cut`(품절 사진 아래에 남는 면 24%) · `--kit-graded-mark-size`(40~44)·`-phone`(36) · `--kit-graded-gap`(60) · `--kit-graded-lead-phone`(184~260)

### `ShareStrip` — 폭이 개수를 따르는 사진 줄(띠 사이에 하나)

`title` · `items { id, name, note?, share, photo, onClick }[]` · `className?`. 공개 변수: `--kit-share-block`(460)·`-phone`(210부터 폭을 따라) · `--kit-share-title-size`(40~48)·`-phone`(30~40)

### 상세 — `Wrap` 안에 `WrapMark` · `WrapSay` · `BuyPick look="rows"` · `WrapPay`

| 부품 | props |
|---|---|
| `Wrap` | `id?`(BuyBar의 panelId) · `photo`(화면을 채우는 결) · `end?`(아래 끝 — 같은 폭·같은 거리) · `label` · `children` · `onSubmit?` · `style?` |
| `WrapMark` | `value` · `range` · `mark` · `unit?` · `before?` · `after?`(`SiteLink` + `name`) · `label` |
| `WrapSay` | `name`(h1, 바뀌면 읽어 준다) · `say?` · `fact?` |
| `WrapPay` | `price` · `originalPrice?` · `discount?` · `when?`(받는 날, `role="status"`) · `children`(수량 + 담는 버튼) · `note?` |
| `WrapAll` | `title` · `items`(전부) · `current` — 전부의 벽. 지금 것은 `aria-current`. 둘 미만이면 그리지 않는다 |

```html
<section class="kit-wrap" data-end aria-label="중면 한 봉지">
  <img class="kit-wrap-photo" width="1920" height="960"><img class="kit-wrap-end" alt="">
  <form class="kit-wrap-band">
    <div class="kit-wrap-value"><p class="kit-wrap-mark" style="--wt: 241">1.2<small>mm</small></p><nav class="kit-wrap-steps">…</nav></div>
    <div class="kit-wrap-say"><h1 aria-live="polite">이름</h1><p>한두 문장</p><p class="kit-wrap-fact">쓰는 데 드는 것</p></div>
    <fieldset class="kit-buy-pick" data-look="rows">…</fieldset>
    <div class="kit-wrap-pay">…</div>
  </form></section>
<section class="kit-wrap-all"><h2>…</h2><ul data-slim><li style="--share: 1.2"><a aria-current="true">…</a></li></ul></section>
```

공개 변수: `--kit-wrap-ground` · `--kit-wrap-top`(띠 위 결 300)·`-phone`(196) · `--kit-wrap-under`(띠 아래 136)·`-phone`(100) · `--kit-wrap-photo-phone`(960) · `--kit-wrap-shade`(양옆 그늘 1, 말린 묶음이 아니면 0) · `--kit-wrap-paper` · `--kit-wrap-mark-size`(150~208)·`-phone`(148) · `--kit-wrap-all-block`(260)·`-phone`(84) · `--kit-wrap-all-lift`(16)·`-phone`(8) · `--kit-wrap-all-photo`(760)·`-phone`(480)

쪽을 새로 열지 않고 제자리에서 바꾼다면 두 가지를 화면이 맡는다. 끝에 닿아 누른 화살표가 사라지면 초점을 남은 화살표로 옮기고, 묶음과 수량은 처음으로 되돌린다.
