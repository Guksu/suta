# 상품이 많은 가게의 목록과 상세 — 쓰는 법

어느 꼴을 세울지는 `patterns/layout-principles/references/catalog-shapes.md`에서 먼저 고른다. 이 문서는 고른 꼴의 파일·props·마크업·변수다(`kit-catalog` 일곱 꼴 · `kit-buy` 세 꼴).

다른 꼴은 문서가 따로 있다. 다 꺼내 놓은 자리와 짚는 상세는 `catalog-scene.md`, 화면 폭이 축인 목록과 감싼 띠 상세는 `catalog-axis.md`, 가게의 머리와 바닥글은 `shop-head.md`다.

파일은 이 패턴의 `assets/`에 있다.

| 화면 | CSS(이 차례로) | React | 로직 |
|---|---|---|---|
| 목록 다섯 꼴 | `screen-kit.css` → `screen-kit-site.css`(머리·바닥글) → `screen-kit-catalog.css` | `ScreenKitCatalog.tsx` | `catalogBuy.ts`(거르기·할인율) |
| 목록 두 꼴(`scale`·`lineup`) | 위 + `screen-kit-catalog-scale.css` | 같은 파일 | `catalogScale.ts`(→ `fitText.ts`) |
| 상세 세 꼴 | `screen-kit.css` → `screen-kit-site.css` → `screen-kit-catalog-buy.css`(아래에 목록 꼴을 더 놓으면 목록 CSS도) | `ScreenKitCatalogBuy.tsx` | `catalogBuy.ts`·`catalogScale.ts` |

- 전부 `.kit-screen`(container: kit) 안에서 선다. 폰은 900 아래, 웹은 901부터다. 화면 폭 `@media`는 없다.
- 머리와 바닥글은 `shop-head.md`에서 고른다. `ScreenKitSite.tsx`의 `SiteHeader`·`SiteFooter`는 그중 하나다. `BuyBar`는 화면 틀의 **마지막 자식**이다(바닥글 다음).
- React 없이 쓰면 아래 HTML을 그대로 쓰고, 진입 스킬의 `scripts/kit-css.mjs 화면.html --tokens`로 쓰는 규칙만 뽑는다(일곱 쪽을 스크립트 없이 열어 확인했다).

## 0. 꼴 고르기 — 한 쪽에 하나

"이 물건은 [ ]로 고른다"를 먼저 적는다.

| 고르는 말 | layout | 그려 본 업종 |
|---|---|---|
| 크기. 모든 상품에 배경을 딴 사진 + 치수 | `scale` + `align="floor"`(세운 것) / `"top"`(매단 것) | 조명 둘 |
| 크기 차이 두 배 안쪽 | `lineup` | 책 |
| 무늬·재질 | `swatchboard` | 천 |
| 색·마감·향 셋 이상 | `swatches` | 화장품 |
| 규격. 사진이 거의 같다 | `specs` | 나사 |
| 조건 다섯 이상 | `facets` | 경첩 |
| 갈래가 먼저 | `shelves` | 화장품 전체 |

| 결정을 만드는 것 | `kit-buy` layout | 견본 |
|---|---|---|
| 사진 여러 장 | `flow` | 천·경첩·틴트 |
| 크기·자리 | `wall`(align floor/top) | 등 둘 |
| 글이 길다 | `columns` | 책 |

**눈금이 서는 꼴은 `scale` 하나다.** 나머지에 자·눈금선을 더하지 않는다.

## 1. 쪽 위 — 길 · 제목 · 갈래 · 개수와 정렬

```html
<section class="kit-catalog" data-layout="swatches" aria-label="입술과 볼">
  <header class="kit-catalog-head">
    <nav class="kit-catalog-path" aria-label="갈래 길"><ol><li><a href>문과 창</a></li></ol></nav>
    <h1 class="kit-catalog-title">경첩</h1>
    <p class="kit-catalog-lead">한 줄</p>                       <!-- 넓은 화면에서는 오른쪽 끝, 제목과 같은 줄 -->
  </header>
  <nav class="kit-catalog-kinds" data-look="words"><ul><li><a href aria-current="page">모두 <small>15</small></a></li>…</ul></nav>
  <div class="kit-catalog-bar">
    <p class="kit-catalog-count" role="status">15가지</p>
    <p class="kit-catalog-legend">숫자는 갓의 지름이에요</p>
    <div class="kit-catalog-pick" role="group" aria-label="쓰는 곳"><button aria-pressed="true">모두</button><button aria-pressed="false">식탁 위 <small>11가지</small></button></div>
    <div class="kit-catalog-applied"><button><span aria-hidden>놋쇠</span><span class="kit-sr">놋쇠 조건 지우기</span><svg/></button><button data-clear>모두 지우기</button></div>
    <label class="kit-catalog-sort"><span class="kit-sr">정렬</span><select>…</select><svg/></label>
  </div>
```

| 컴포넌트 | props |
|---|---|
| `Catalog` | `layout`, `align?: 'floor' \| 'top'`(scale만), `label?`, `className?`, `style?`, `children` |
| `CatalogHead` | `path?: SiteLink[]`(지금 쪽은 넣지 않는다), `pathLabel='갈래 길'`, `title?`(h1), `lead?` |
| `CatalogKinds` | `kinds: { label, href, current?, onClick?, count?, photo?, say?, tone? }[]`, `look='words'`, `label='갈래'` |
| `CatalogBar` | `count`(낭독 영역), `legend?`, `children?`(거르개·고른 조건·정렬 차례) |
| `CatalogPick` | `options: { value, label, count? }[]`, `value`, `onChange`, `label` — 조건 하나. 고른 것은 굵기 + 글자 밑줄 |
| `CatalogSort` | `options: { value, label }[]`, `value`, `onChange`, `label='정렬'` — 첫 값은 그 물건의 축("작은 것부터") |
| `CatalogApplied` | `groups`, `chosen`, `onToggle({ group, value })`, `onClear`, `labels? { clear, remove(label) }` — 고른 것이 없으면 그리지 않는다 |
| `CatalogSearch` | `placeholder`, `label='상품 찾기'`, `row?`, `look?: 'fill' \| 'line'`, `name='q'`, `action?`, `onSearch?(말)` |
| `CatalogMore` | `label`, `onClick` — 서른 개까지는 한 번에 낸다 |

갈래의 네 모습(`data-look`)
- `words` 글자 줄. 고른 것은 2px 밑줄 + 굵기. 한 글자 갈래("시")도 폭 24.
- `titles` 갈래 이름이 쪽 제목이다. 지금 갈래가 `<h1><a aria-current>`. **`CatalogHead`에 title을 주지 않는다.**
- `photos` 갈래 사진 + 이름. 사진은 `<span><img alt=""></span>`.
- `bands` 폭 가득한 띠. `<a><p>창에서 1m</p><b>이름</b><small>14</small></a>`, `li` style `--tone: 0~100`, 55부터 `data-dark`(흰 글자, 고른 띠에는 붙이지 않는다). **48~62는 쓰지 않는다**(어느 글자색도 대비가 모자라다).

검색칸은 두 개를 둔다: `SiteHeader`의 `end`에 `<CatalogSearch>`(폰에서 숨음) + 머리 바로 아래 `<CatalogSearch row>`(폰에만). 각진 벌이나 회색 바탕 쪽이면 `look="line"`.

## 2. 상품 칸 — 사진 · (견본) · 이름 · 셋째 자리 · 값

```html
<ul class="kit-ware-grid">
  <li class="kit-ware" data-wide data-soldout>
    <div class="kit-ware-photo" data-fit="inside" data-blank><img></div>
    <fieldset class="kit-ware-chips" data-look="strip | square | dot"><legend class="kit-sr">물틴트 색</legend>
      <label class="kit-ware-chip" title="마른 장미"><input type="radio" name="tint" aria-label="마른 장미"><i aria-hidden="true" style="background: #b4455a"></i></label>… <span class="kit-ware-more">+4</span></fieldset>
    <div class="kit-ware-text">
      <h2 class="kit-ware-title"><a class="kit-ware-name" href>이름</a></h2>
      <p class="kit-ware-fact">마른 장미, 4.5g</p>
      <p class="kit-ware-price"><em>25%</em> <span>16,000원</span> <s>21,000원</s></p>
      <p class="kit-ware-note">품절, 3월 17일에 들어와요</p>
```

| 컴포넌트 | props |
|---|---|
| `WareItem` | `{ id, name, href, onClick?, photo?, hover?, fit?: 'cover'\|'inside', fact?, price, originalPrice?, discount?, soldOut?, note? }`(이름과 값 모두 형식을 맞춘 글) |
| `Ware` | `item`, `chips?`, `blankIcon?`(사진 없는 칸의 선 아이콘), `wide?`(두 칸), `heading='h2'`(위에 h2가 있으면 `'h3'`), `eager?`(첫 줄) |
| `WareGrid` | `children`, `style?`, `label?` |
| `WareChips` | `colors: { id, label, fill }[]`, `value`, `onChange`, `look='strip'\|'square'\|'dot'`, `label`, `most=8`, `moreLabel?(남은 수)` — 셋째 자리에 고른 색 이름을 함께 적는다 |
| `CatalogScene` | `photo`, `link?`, `board?`(표본판 안), `span?` — 열두 칸마다 한 번 끼우는 쓰는 장면. HTML은 `li.kit-catalog-scene > img + a`(글과 링크는 바로 아래 자식). 4열에서 상품이 4·8개인 묶음에 끼울 때는 `--kit-scene-rows: 2`로 두 줄을 써야 마지막 줄이 찬다 |

칸 전체가 이름의 링크로 눌린다. 견본은 그 위에 있어 따로 눌린다. 셋째 자리(`fact`)는 **모든 칸에 있거나 모든 칸에 없다.**

변수(괄호는 기본값): `--kit-ware-columns`(4)·`-phone`(2) · `--kit-ware-gap`(24)·`-phone`(12) · `--kit-ware-row-gap`(48)·`-phone`(32) · `--kit-ware-ratio`(1) · `--kit-ware-bg`(surface-subtle) · `--kit-ware-inset`(10%, `fit="inside"`의 안쪽 여백) · `--kit-ware-radius`(radius-media) · `--kit-scene-span`(2)·`-phone`(2) · `--kit-catalog-title-size`(30, 폰 24, 표본판 40) · `--kit-catalog-search-size`(clamp 240~420) · `--kit-kind-photo`(200)·`-phone`(104) · `--kit-kind-ratio`(1) · 사이트와 함께 쓰는 `--kit-site-gutter`·`--kit-site-max`(1360)

## 3. 목록 일곱 꼴

### scale — 한 눈금의 벽
```tsx
<Catalog layout="scale" align="top">
  <CatalogKinds look="titles" … /> <CatalogBar … />
  <ScaleWall items={things} align="top" label="매다는 등" />
</Catalog>
```
- `ScaleItem = WareItem & { width, height, size?, base?: { width, center? }, tip?, ghost? }`. 치수 단위는 하나(cm든 mm든). `base.width`는 바닥에 닿는 폭 ÷ 사진 폭(0~1, 그림자가 여기 붙는다), `base.center`·`tip`은 가로 자리(0~1). `ghost`는 배율을 알려 주려고 앞 구역에서 빌려 온 물건이다 — 옅게 서고 링크·값·낭독이 없다.
- `ScaleWall`: `items`, `align='floor'`, `unitLabel='cm'`, `unit?`·`phoneUnit?`(비우면 셈), `block`(가장 큰 물건의 px — 바닥 456, 매단 것 260)·`phoneBlock`(264/130), `zoom=1`, `heading='h2'`, `label?`, `style?`. 목록이 둘로 나뉘면 `unit`을 직접 줘 한 배율로 맞춘다
- `ScaleZoom`: `title`, `note?` — 배율이 바뀌는 자리의 제목("여기부터 2배로 그렸어요"). 배율을 바꾼 구역은 한 쪽에 하나까지.
- HTML: `ol.kit-scale[data-align]`(style `--kit-scale-unit --kit-scale-step`) > `li.kit-scale-item[data-start|data-soldout|data-ghost]`(style `--w --h --base --base-x --tip`) > `.kit-scale-ruler > .kit-scale-tick[data-only=wide|phone]`(style `--at`, `data-start` 칸에만) + `.kit-scale-wall > .kit-scale-thing[data-blank] > img + p.kit-scale-size` + `.kit-scale-text`
- `data-start`(줄의 첫 칸)는 래퍼가 그려진 뒤에 읽어 붙인다. HTML만 쓰면 첫 칸에 직접 붙이고, 줄이 바뀔 때 다시 붙일 스크립트가 없으면 첫 줄에만 눈금 숫자가 선다(선은 모든 줄에 선다).
- 변수: `--kit-scale-unit`(3)·`-step`(20)·`-drop`(매단 줄 56, 폰 28)와 `-phone`, `--kit-scale-bg`·`-rule`·`-floor`·`-cord`, `--kit-catalog-cell`(칸 최소 176), `--kit-catalog-name-lines`(이름 줄 수)·`-phone`
- 일곱 가지를 1440 한 줄에 세우려면 `--kit-catalog-cell: 172px`.
- 사진이 없는 상품은 같은 치수의 회색 면으로 선다. 넷 중 하나를 넘으면 이 꼴을 쓰지 않는다.

### lineup — 같은 축척 진열
- `LineupItem = WareItem & { width, height, blank?, more? }`. `blank`는 사진 없는 면에 앉힐 글(책이면 제목). `more`를 주면 넓은 화면에서 두 칸을 쓰고 한 문단이 옆에 붙는다(한 쪽에 하나).
- `Lineup`: `items`, `columns=4`, `block=400`, `phoneBlock=264`, `heading='h2'`, `label?`, `style?`
- 폰에서 남달리 넓은 것 한둘은 스스로 두 칸을 쓴다(`data-broad`) — 넓은 것 하나 때문에 나머지가 모두 작아지지 않는다.
- HTML: `ol.kit-lineup`(style `--kit-lineup-unit`) > `li.kit-lineup-item[data-wide|data-broad|data-soldout]`(style `--w --h`) > `.kit-lineup-stage > .kit-lineup-thing[data-blank]` + `.kit-lineup-more` / `.kit-lineup-text`
- 변수: `--kit-lineup-unit`(13)·`-phone`(6) · `--kit-lineup-columns`(4)·`-phone`(2) · `--kit-lineup-gap`(24)·`-phone`(12) · `--kit-lineup-floor` · `--kit-lineup-blank`

### swatchboard — 칸선 표본판
```tsx
<Catalog layout="swatchboard"><Swatchboard title={<><CatalogHead …/><CatalogKinds …/><CatalogBar …/></>}>{things.map(…<Ware/>)}<CatalogScene board …/></Swatchboard></Catalog>
```
- `Swatchboard`: `title`(두 칸), `media='cover'\|'inside'`(타일·손잡이처럼 물건이 칸 안에 앉으면 inside. HTML은 `ul.kit-swatchboard[data-media="inside"]` — 빼면 흰 글 상자가 물건의 위쪽을 덮는다), `children`, `style?`
- 열: `--kit-board-columns`(6, 1200부터) · `-mid`(4, 901~1199) · `-phone`(2). 칸 비율은 `--kit-ware-ratio`.
- **빈칸 셈**: 제목 2 + 장면 4씩 + 상품 수가 6의 배수면 마지막 줄이 꽉 찬다(2 + 8 + 26 = 36).
- 폭을 다 쓴다. 1440보다 넓은 화면에서 머리의 로고와 왼쪽 끝을 맞추려면 화면 틀에 `--kit-site-max: 1840px`을 준다.

### swatches — 견본이 칸을 맡는 격자
`WareGrid` + `Ware chips={<WareChips/>}`. 화장품은 `--kit-ware-ratio: 4 / 5`. 견본 줄은 색이 하나뿐인 칸에도 자리를 둔다.

### specs — 규격이 이름인 목록
- `SpecFamily`: `name`(h2), `about?`, `photo?`, `columns: { spec, facts: string[], price }`(모두 여섯까지), `rows: SpecRow[]`, `onAdd?(row)`, `more?: SiteLink`, `labels? { add, added(count), act }`
- `SpecRow = { id, spec, href?, onClick?, facts[], line?, price, soldOut?, added? }`. `line`은 폰의 둘째 줄이다. 열 이름이 없는 자리라 홀로 읽히게 적는다("합판 9mm, 100개, 한 개 24원"). `added`가 있으면 버튼이 "2 담음".
- HTML: `section.kit-spec-family` > `.kit-spec-about`(`.kit-spec-photo`·h2·p) + `table.kit-spec-table`(`th[scope=row]` 안에 `.kit-spec-line`, `td[data-fact]`, `td[data-price]`, `td[data-act]` > `button.kit-spec-add[data-added]`) + `a.kit-spec-more`
- 변수: `--kit-spec-photo`(216, 1119 아래 168)

### facets — 조건 기둥과 격자
```tsx
<Catalog layout="facets">
  <CatalogHead … />
  <FacetTabs open={open} onToggle={…} controls="f" count={고른 수} sort={<CatalogSort …/>} />     {/* 폰에만 */}
  {/* 폰에서는 이 자리에서 펼쳐진다 — 제목보다 앞에 두면 제목 위로 열린다. 넓은 화면의 왼쪽 자리는 CSS가 잡는다 */}
  <FacetPanel id="f" groups={GROUPS} items={all} chosen={chosen} onToggle={(c) => setChosen(toggleFacet({ chosen, ...c }))} open={open} onDone={() => setOpen(false)} left={left.length} />
  <CatalogBar count={`${left.length}가지`}><CatalogApplied …/><CatalogSort …/></CatalogBar>
  <WareGrid>…</WareGrid>  {left.length === 0 && <p className="kit-facets-none">…</p>}
</Catalog>
```
- `groups: { id, label, options: { value, label }[], look?: 'list'|'grid'|'colors', closed?, fills? }[]`, `items: Faceted[]`(`{ facets: Record<묶음, string[]> }` — 값이 하나여도 배열), `chosen: Record<묶음, string[]>`
- 숫자는 "이것을 고르면 남는 수"이고 0이면 잠긴다. 같은 묶음 안은 또는, 묶음끼리는 그리고.
- 변수: `--kit-facet-side`(248, 1119 아래 208) · `--kit-facet-columns`(3, 1119 아래 2) · `--kit-facets-top`(0, 폰의 거르기 줄이 붙는 자리 — 머리가 붙어 있으면 머리 높이)

### shelves — 갈래 선반
`Shelf`: `title`(h2), `note?`, `columns='4'|'lead'|'6'`, `more?`("입술 모두 보기"), `lead?: WareItem`(columns="lead"의 큰 사진), `children`(`<Ware heading="h3">`). 덩어리마다 4 → lead → 6으로 바꾼다. lead의 큰 사진은 옆 상품이 셋이면 한 줄, 넷부터 두 줄 높이다(여섯이 가장 좋다).

## 4. 상세 세 꼴

```tsx
<main>
  <Buy layout="flow | wall | columns" path={[…]}>
    <BuyPhotos … /> 또는 <BuyWall … /> 또는 <BuyCover …/><BuyRead>…</BuyRead>
    <BuyPanel id="buy" name price submitLabel={cartWords({ picked: '42cm', price: 128000 })} when={<><b>3월 9일 화요일</b>에 받아요</>} after={<BuyFacts …/>}>
      <BuyPick … />
    </BuyPanel>
  </Buy>
  <BuyPart title="…">판단하는 도구 하나(Measure나 YearBand나 BuyNear)나 글(BuyRead column={false})</BuyPart>
</main>
<SiteFooter …/>
<BuyBar panelId="buy" photo name sub submitLabel />
```

| 컴포넌트 | props |
|---|---|
| `Buy` | `layout`, `path?`, `pathLabel='갈래 길'`, `children`, `className?`, `style?` |
| `BuyPhotos` | `photos: (SitePhoto & { wide?, fit?: 'cover'\|'inside', caption? })[]`, `columns?: 1\|2`, `label='상품 사진'`, `style?` — 폰은 옆으로 넘기고 다음 장이 12% 보인다 |
| `BuyWall` | `sizes: { value, width, height, photo?, size?, base?, tip? }[]`, `picked`, `idBase`(BuyPick의 idBase와 같은 값 — 벽의 물건을 눌러도 골라진다), `align='floor'\|'top'`, `unitLabel='cm'`, `level?: { at, label }`(견줄 것 하나, 바닥에 선 것만), `block`(500, 매단 것 320), `phoneBlock`(270/200), `style?` |
| `BuyCover` | `photo?`, `caption?`, `children?`(사진 대신 그릴 것), `style?` |
| `BuyRead` | `children`(p·h2·ol), `column=true`(세 기둥의 가운데. BuyPart 안에서는 `false`) |
| `BuyPanel` | `id?`, `kicker?`, `name`(h1), `say?`, `price`, `originalPrice?`, `discount?`, `per?`("한 마"), `children?`(BuyPick들), `when?`(role=status), `stepper?`(quantity-stepper 패턴), `submitLabel`, `disabled?`, `note?`, `after?`(BuyFacts·BuyFold), `onSubmit?` |
| `BuyPick` | `label`, `options: { value, label, fact?, price?, photo?, fill?, soldOut?, disabled? }[]`, `value`, `onChange`, `look='cells'\|'rows'\|'chips'`, `said?`, `idBase?`, `style?` |
| `BuyFacts` | `facts: { label, value }[]`, `look='lines'\|'plain'` |
| `BuyFold` | `title`, `open?`, `children` |
| `BuyPart` | `title?`(h2), `id?`, `style?`, `children` |
| `Measure` | `photo`, `width`, `height`, `unitLabel='cm'`, `box?: { left, top, right, bottom }`(사진 속 물건의 끝, 0~1), `title`(표의 caption), `rows: { label, value }[]` — 폭·높이는 사진에 이미 적히므로 rows에 넣지 않는다 |
| `YearBand` | `rows: { label, words, months: { from, to } \| [], fill? }[]`, `now?`(1~12), `monthLabel?` — 달을 `words`에 글로도 적는다 |
| `BuyNear` | `items: { id, name, href, onClick?, photo, fact, say?, current? }[]`(지금 보는 것 앞뒤로 둘씩 다섯), `currentLabel='지금 보는 것'`, `label='이웃한 단계'`, `style?` — 굵기·볶음·번수·농도처럼 **단계가 있는 물건**. 사진을 모두 같은 거리에서 찍었을 때만 쓴다. `say`는 지금 것에서 옮기면 달라지는 것("0.3mm 가늘고 1분 빨라요") |
| `BuySteps` | `steps: { much, say }[]` — 삶기·우리기·조립처럼 양이나 시간이 답인 두세 단계. 양이 24로 먼저 선다. `SiteSplit` 안(사진 옆)에 둔다 |
| `BuyBar` | `panelId`, `endId?`(비우면 `.kit-site-foot`), `photo?`, `name`, `sub?`, `submitLabel`, `disabled?`, `onSubmit?`(비우면 그 폼을 보낸다), `regionLabel='담기'` |

- 고르는 칸: `cells` 값이 든 단추(다섯까지, 고른 것은 강조색 채움) · `rows` 줄 64(다섯을 넘거나 사진으로 가를 때, 라디오가 보인다) · `chips` 견본 색 44(고른 이름이 라벨 옆에 늘 적힌다).
- 막대 72: 넓은 화면은 담는 버튼이 머리 위로 지나간 뒤부터 바닥글 앞까지 선다. 폰은 버튼이 아직 아래에 있을 때도 선다. 버튼이 보이는 동안에는 서지 않는다.
- HTML: `form.kit-buy-panel > p.kit-buy-kicker · h1.kit-buy-name · p.kit-buy-say · p.kit-buy-price(em·span·s·small) · fieldset.kit-buy-pick[data-look] > legend(>span) + .kit-buy-options > label.kit-buy-option[data-soldout] > input[type=radio] + .kit-buy-face(b·small·em·img·i) · p.kit-buy-when[role=status] · .kit-buy-act > .kit-button · p.kit-buy-note · dl.kit-buy-facts[data-look] > div > dt+dd · details.kit-buy-fold`
  벽: `.kit-buy-wall[data-align] > label.kit-buy-thing[data-picked|data-blank](style --w --h --base --base-x --tip) > img + b(>small)` + `p.kit-buy-level(style --at)` · 사진: `.kit-buy-photos[data-columns] > figure[data-wide][data-fit] > img + figcaption` · 막대: `.kit-buy-bar[data-on] > .kit-buy-bar-in[role=region] > img · p(>small) · .kit-button`
  치수 띠: `.kit-measure > figure.kit-measure-view(style --w --h) > .kit-measure-box(style --box-left·top·right·bottom, --box-x) > img + b[data-side=width|height]` + `table > caption` · 이웃한 단계: `ol.kit-near > li[data-current] > .kit-near-photo > img + .kit-near-text > p.kit-near-name > a[aria-current=page] · p · p.kit-near-say` · 차례: `ol.kit-buy-steps > li > b + span` · 한 해 띠: `.kit-year > .kit-year-months > span[aria-current=date]` + `.kit-year-row > p(>small) + .kit-year-track > i(style --from --span)`

변수(괄호는 기본값): `--kit-buy-side`(사는 칸 폭 — flow 380, wall 428(안쪽 여백 48 포함), columns 280. 1199 아래 320·368·320) · `--kit-buy-top`(88 — 머리 높이 + 12) · `--kit-buy-name-size`(24, 벽은 30) · `--kit-buy-photo-ratio`(4 / 5) · `--kit-buy-photo-wide`(3 / 2) · `--kit-buy-photo-gap`(4) · `--kit-buy-photo-bg` · `--kit-buy-peek`(88%) · `--kit-buy-unit`·`-phone` · `--kit-buy-wall-block`(680)·`-phone`(380) · `--kit-buy-wall-bg` · `--kit-buy-floor`(64)·`-phone`(28) · `--kit-buy-cover`(5fr) · `--kit-buy-cover-block`(620) · `--kit-buy-options-min`(128) · `--kit-measure-bg` · `--kit-measure-block`(460) · `--kit-year-fill` · `--kit-near-peek`(40% — 폰에서 한 칸의 폭) · `--kit-near-lift`(48 — 지금 보는 사진이 위로 더 긴 만큼)

## 5. 셈 — 손으로 적지 않는다

`catalogScale.ts`: `wallUnit({ items, inline, block, perRow, min, gap })` · `packRows` · `rowStarts(tops)` · `rulerStep({ unit, least })` · `rulerTicks({ height, step })` · `zoomFor({ items, unit })` · `splitSmall({ items, unit })`(너무 작아 따로 키워야 하는 것) · `lineupUnit({ items, cell, block })` · `lineupPhone({ items, cell, gap, block })` → `{ unit, broad[] }` · `captionLines({ items, unit })` · `boxInsets(box)` · 상수 `CELL` 176, `GAP` 24, `SMALLEST` 56

`catalogBuy.ts`: `filterByFacets({ items, chosen })` · `facetCounts({ items, groups, chosen })` · `toggleFacet({ chosen, group, value })` · `chosenWords({ groups, chosen })` · `tidyChosen({ groups, chosen })`(주소에서 읽은 값 거르기) · `perPiece({ price, count })` · `unitWords({ price, count, lang })` "한 개 24원" · `salePercent({ price, was })` 내림 · `cartWords({ picked, price, count, lang })` "42cm 128,000원 장바구니에 담기" / "Add 42cm to cart, ₩128,000" · `shipDates({ now, cutoff=14, shipDays=[1..5], closed=[], transit=1, noArrive=[0] })` → `{ ship, arrive }` · `dateWords({ date, lang })` "3월 9일 화요일" · `monthSpans(ranges)` · `buyBarVisible(…)`

`dateWords`·`cartWords`·`unitWords`는 `lang: 'en'`을 받는다. 데모와 테스트에서는 `now`를 고정한 날로 준다.

## 6. 영어로 바꿀 문구(기본값이 한국어인 것)

`pathLabel` · `CatalogKinds label` · `CatalogSort label` · `CatalogSearch label` · `CatalogApplied labels` · `FacetPanel labels` · `FacetTabs label` · `SpecFamily labels` · `BuyPhotos label` · `BuyBar regionLabel` · `YearBand monthLabel` · `BuyNear label`·`currentLabel`

## 7. 함정

- 사진 경로를 CSS 변수에 `url(…)`로 넣지 않는다. CSS 파일 자리에서 풀린다. `fill`·`fills`에 주면 래퍼가 `style.background`로 넣는다(HTML만이면 `style="background: url(…) center / cover"`).
- `Measure`·`ScaleWall`·`BuyWall`의 사진은 배경을 딴 것이어야 한다. 바탕이 있는 사진이면 띠 위에 네모가 뜬다. 여백 없이 자르고, 여백이 있으면 `box`로 알린다.
- 그림자는 부품이 그린다(바닥 폭 92% · 높이 6 · 번짐 4 · 28%). 사진에 그림자를 넣어 오지 않는다. `base`를 주지 않으면 사진 폭 전체에 깔린다.
- `level`의 이름표는 열 자쯤으로 짧게. 길면 물건 위의 숫자에 가까워진다.
- 상세에 h2가 하나도 없으면 바닥글의 h3 때문에 제목 단계가 건너뛴다(axe `heading-order`). 첫 화면 아래에 `BuyPart title`을 하나 둔다.
- `titles` 갈래를 쓰면서 `CatalogHead title`도 주면 h1이 둘이다.
- 구역 제목(h2) 아래의 상품은 `heading="h3"`(`Ware`·`ScaleWall`·`Lineup`). `Shelf`의 `lead`는 스스로 h3다.
- `CatalogPick`은 폰에서 한 줄로 두고 옆으로 넘긴다. 조건의 종류가 둘을 넘으면 거르개를 늘리지 말고 `facets`를 쓴다.
- 표본판의 장면(2×2)은 개수만 맞아서는 안 된다. 2·4·6열 모두에서 구멍이 없는 자리에 끼운다 — 갈래로 거른 여섯 칸이면 상품 둘 뒤, 서른이면 상품 2·8·14·26개 뒤(제목 두 칸 기준).
- 모두 같은 거리에서 찍은 사진은 상세에서도 자르지 않는다 — `--kit-buy-photo-ratio: 1`(사진의 비율 그대로), 사이 없이 붙이려면 `--kit-buy-photo-gap: 0px`.
- 상품을 바꿀 때 상세를 `key`로 새로 그리면 초점이 사라진다. `flushSync`로 그린 뒤 화면 틀에 초점을 준다.
- 부품에 없는 것: 후기 별점 줄, 최근 본 상품, 비교함, 쪽 번호. 요청에 있을 때 만든다.
