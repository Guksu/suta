# 가게의 머리와 바닥글 — 쓰는 법

상품이 많은 가게가 모두 "왼쪽 이름 · 회색 검색칸 · 가방 아이콘"과 회색 네 칸 바닥글로 서면 가게마다 같은 회사로 보인다. 머리 셋과 바닥글 셋 가운데 하나씩 고른다. 고르는 명령은 진입 스킬의 `scripts/identity.mjs '<가게 이름>' --items <상품 수> --by eye|number|filter`다.

파일: `screen-kit.css` → `screen-kit-site.css` → `screen-kit-site-sections.css` → `screen-kit-shop-head.css` · `ScreenKitShopHead.tsx`(→ `ScreenKitSite.tsx`·`ScreenKitSiteSections.tsx`). `bar` 머리와 `columns` 바닥글은 `ScreenKitSite.tsx`의 `SiteHeader`·`SiteFooter`다.

## 고르기

### 가게의 머리 — 셋 가운데 하나

모든 쪽이 같은 머리다. 새로 만드는 가게면 `identity.mjs --items --by`로 고르고, 받은 로고나 기존 머리가 있으면 그것을 따른다.

| 모습 | 고른다 | 쓰지 않는다 |
|---|---|---|
| `bar` (`SiteHeader`) | 갈래가 많거나 매장·픽업·계정까지 머리에 있어야 할 때 | 늘 이것만 고르지 않는다. 가게마다 같은 머리가 된다 |
| `centre` | 모양을 보고 고르는 가게(상품 수와 상관없다), 규격으로 고르면 100개까지, 조건으로 거르면 40개까지. 갈래는 다섯 안팎의 짧은 말 | 거르는 조건과 상품이 함께 많을 때 — 찾는 칸이 눌러야 열린다 |
| `finder` | 굵기·지름·브랜드처럼 정해진 값으로 찾는 가게, 상품 12개부터. 눈으로 고르는 가게는 300개부터 | 고를 것이 열 안팎일 때. 고르기 칸은 실제로 거르는 값만, 셋까지 |

문턱과 비중은 판단값이다. 실제 가게 44곳의 데스크톱 머리를 세면 한 줄 20 · 찾는 칸과 갈래가 다른 층 13 · 이름이 가운데 9 · 그 밖 2였다. 장바구니를 글자로만 쓴 곳은 9곳이다.

| 값 | 1440 | 390 |
|---|---|---|
| centre 높이 / 이름 높이 | 84 / 38 | 60 / 30 |
| centre 자리 | 갈래 · 이름 · 찾기와 장바구니, 16/500, 사이 26 | 찾기 · 이름 · 장바구니. 갈래는 찾는 칸 안에 20/600, 행 48 |
| centre 찾는 칸 | 낱말 64/600, 밑줄 하나, 결과 16/500 + 값 14 | 낱말 36/600 |
| finder 높이 / 이름 높이 | 116 / 100, 창의 위 끝에 붙는다 | 139 / 62 (고르기 칸이 셋이면 198) |
| finder 찾는 줄 | 고르기 칸 210씩 + 낱말 칸이 나머지, 18/600, 밑줄 1.5 | 이름표 13 위, 값 16/600 |
| 좌우 여백 | 40 | 20 |

두 머리 모두 붙어 내려가지 않는다. 담은 알림만 창 위에 붙어 보인다. 바탕은 `--kit-shop-ground`로 첫 장면과 같은 색을 주면 머리와 장면이 한 면이 된다.

### 가게의 바닥글 — 셋 가운데 하나

| 모습 | 고른다 | 쓰지 않는다 |
|---|---|---|
| `columns` (`SiteFooter`) | 안내와 갈래 링크를 여러 칸으로 나눌 만큼 큰 가게(상품 100개부터) | 실을 링크가 열 개를 못 채울 때 — 명령이 주었어도 `--foot name`이나 `--foot cloth`로 바꾼다 |
| `name` | 이름이 짧고(두 자~여섯 자) 그린 로고가 있을 때. 이름이 쪽의 마지막 획이 된다 | 이름이 길어 폭을 채워도 낮은 띠가 될 때 |
| `cloth` | 파는 것을 가까이 찍어 무늬가 되는 사진이 있을 때(천·나무·종이·금속의 결) | 그런 사진이 없을 때 — `name`으로 바꾼다. 사람이나 글자가 든 사진은 깔지 않는다 |

| 값 | 1440 | 390 |
|---|---|---|
| 위 구역과의 사이 | 128 | 88 |
| name | 글 15 두 덩이, 이름이 여백 안 폭 전체, 쪽 바닥에 닿는다 | 글은 한 줄씩 아래로 |
| cloth 이름 / 큰 말 / 전화 | 190 / 40·600 / 40·300 | 120 / 26·600 / 32·300 |

어느 쪽이든 사업자 정보와 약관 링크가 들어간다. 사업자 정보는 받은 것만 쓰고, 없으면 견본임을 알 수 있게 적는다.

## 쓰는 법

### 불러오기

```tsx
import { ShopHead, ShopFindWords, ShopFinder, ShopFoot } from './ScreenKitShopHead'
// 타입: ShopLogo, ShopHeadLabels, ShopHit, ShopField
```
TSX가 `screen-kit-shop-head.css`와 사이트 CSS(`ScreenKitSite`·`ScreenKitSiteSections`가 가져오는 것)를 함께 불러온다. `ShopHead`는 화면 틀 `.kit-screen`의 **바로 아래**에 둔다. 담은 알림이 틀을 따라 붙어 내려가기 때문이다.

### ShopHead

| prop | 타입 | 뜻 |
|---|---|---|
| `look` | `'centre' \| 'finder'` | 이름이 가운데 / 큰 이름과 두 층. 'bar'는 `SiteHeader`를 쓴다 |
| `logo` | `{ name: string; art?: ReactNode; href?: string }` | `art`는 `<svg>`. 없으면 `name`이 글자로 선다. `href` 기본 `/` |
| `links` | `SiteLink[]` = `{ label, href, current?, onClick? }` | 갈래. 폰에서는 centre는 찾기 칸 안, finder는 메뉴 안에 선다 |
| `find` | `ReactNode` | centre → `<ShopFindWords>`, finder → `<ShopFinder>` |
| `tools` | `'word' \| 'icon'` (기본 word) | 찾기·장바구니·폰 메뉴 단추의 모습. finder의 "찾기" 보내기 단추는 늘 글자다 |
| `cart` | `{ href, count?, onClick? }` | "장바구니 2" + 낭독 글자 "개" |
| `added` / `onAddedClose` | `SiteHeader`와 같다(`{ key, name, detail, photo? } \| null`) | 쓰는 화면은 처음부터 `null`을 넘긴다. `cart`가 있어야 보인다 |
| `labels` | `Partial<ShopHeadLabels>` | `nav '상품 갈래'` · `find '찾기'` · `close '닫기'` · `menu '메뉴'` · `cart '장바구니'` · `cartUnit(count) => '개'` · `viewCart '장바구니 보기'` |
| `className` | string | |

접힌 갈래의 낭독 이름은 `nav` + `menu`("상품 갈래 메뉴")다. 한 쪽에 가게 머리가 둘 서면 `nav`를 서로 다르게 준다.

영어판 예: `labels={{ nav: 'Categories', find: 'Search', close: 'Close', menu: 'Menu', cart: 'Bag', cartUnit: () => ' items', viewCart: 'View bag' }}`

**그린 이름(svg)**: `viewBox`가 글자에 꼭 맞고, 색은 `currentColor`, `width`·`height`·`class` 속성은 빼고 준다. 그림은 `aria-hidden`이 되고 `name`이 읽힌다. finder는 글자의 위 끝이 viewBox의 위 끝에 닿아야 창에 걸려 보인다. 폭이 높이의 네 배를 넘으면 `preserveAspectRatio="xMinYMin"`도 준다.

### ShopFindWords (centre의 find)

`label` · `placeholder?` · `name? = 'q'` · `value` · `onChange(value)` · `hits?: { name, note?, href, onClick? }[]` · `none?` · `onSubmit?`

거르는 일은 쓰는 쪽이 한다. Enter는 `onSubmit`이 없으면 첫 결과의 링크를 누른다. 찾기를 누르면 이 칸으로 초점이 가고, Esc·밖 누르기·결과 누르기로 닫힌다. Esc는 단추로 초점을 돌려준다.

### ShopFinder (finder의 find)

`fields?: { name, label, options: { value, label }[], value, onChange(value) }[]` (0~3) · `words: { label, placeholder?, name?, value, onChange(value) }` · `label? = '상품 찾기'`(낭독) · `submit? = '찾기'` · `onSubmit?()`

폰에서는 보내기 단추가 없다. 자판의 찾기로 보낸다(낱말 칸이 하나라 단추 없이도 폼이 보내진다). 칸이 셋이면 폰에서 낱말 칸이 아래 줄로 간다.

```tsx
<ShopHead look="finder" logo={{ name: '곧은 공구', art: <Logo /> }} links={links} cart={{ href: '#bag', count }} added={added} onAddedClose={() => setAdded(null)}
  find={<ShopFinder fields={[{ name: 'size', label: '지름', options, value: size, onChange: setSize }]} words={{ label: '이름', placeholder: '드릴 날', value: words, onChange: setWords }} />} />
```

### ShopFoot

| prop | 타입 | 뜻 |
|---|---|---|
| `look` | `'name' \| 'cloth'` | |
| `logo` | `ShopLogo` | 머리와 같은 것 |
| `say` | ReactNode | name은 두세 문장, cloth는 큰 말. 문자열의 `\n`은 줄바꿈 |
| `phone?` / `phoneLabel? = '전화'` | string | `tel:`은 숫자만 뽑아 만든다 |
| `photo` | `SitePhoto` (cloth에서 필수) | 파는 것을 가까이 찍은 사진. 꾸밈이면 `alt: ''` |
| `legal` (필수) | ReactNode | 상호·대표·사업자등록번호·주소. 번호가 줄에서 끊기면 그 부분만 `white-space: nowrap`인 span으로 준다 |
| `policies` (필수) | `{ label, href, strong?, onClick? }[]` | 개인정보처리방침에 `strong` |
| `policiesLabel? = '약관'` · `className?` | string | |

name에 `art`가 없으면 `SiteEndFooter`(획의 폭을 재어 이름을 폭에 맞추는 기존 부품)가 대신 그린다. 이때 사업자 정보와 약관은 이름 아래에 선다.

### HTML 마크업 (전문은 screen-kit-shop-head.css 머리 주석)

```html
<header class="kit-shop-head" data-look="centre" data-tools="word">
  <a class="kit-shop-logo" href="/"><span class="kit-shop-logo-art" aria-hidden="true"><svg viewBox="…" fill="currentColor">…</svg></span><span class="kit-sr">저녁 조명</span></a>
  <nav class="kit-shop-nav" aria-label="상품 갈래"><ul><li><a class="kit-shop-link" href aria-current="page">펜던트</a></li></ul></nav>
  <div class="kit-shop-tools">
    <button class="kit-shop-tool kit-shop-find-open" aria-expanded="false" aria-controls="find">찾기</button>
    <a class="kit-shop-tool kit-shop-cart" href><span>장바구니 2<span class="kit-sr">개</span></span></a>
  </div>
  <div id="find" class="kit-shop-panel" hidden>
    <form class="kit-shop-words" role="search"><label for="q">이름이나 지름</label><input id="q" type="search"><ul class="kit-shop-hits"><li><a href><span>낮은 갓</span> <small>지름 32cm</small></a></li></ul><p role="status" class="kit-shop-none"></p></form>
    <nav class="kit-shop-panel-nav" aria-label="상품 갈래 메뉴"><ul>…</ul></nav>
  </div>
</header>
<div class="kit-shop-notice"><div role="status"></div></div>

<header class="kit-shop-head" data-look="finder" data-tools="word">(이름)(갈래)
  <div class="kit-shop-tools">(장바구니)<button class="kit-shop-tool kit-shop-menu-open" aria-expanded="false" aria-controls="menu">메뉴</button></div>
  <form class="kit-shop-finder" role="search" aria-label="상품 찾기" data-fields="2">
    <label class="kit-shop-field"><span>지름</span><select>…</select><svg/></label>
    <label class="kit-shop-field" data-words><span>이름</span><input type="search"></label>
    <button class="kit-shop-go">찾기</button></form>
  <nav id="menu" class="kit-shop-panel" aria-label="상품 갈래 메뉴" hidden><ul>…</ul></nav>
</header>

<footer class="kit-shop-foot" data-look="name"><div class="kit-shop-foot-main"><div><p class="kit-shop-foot-say">…</p><a class="kit-shop-foot-tel" href="tel:">…</a></div><div><p class="kit-shop-foot-legal">…</p><nav aria-label="약관"><ul class="kit-shop-foot-links"><li><a href data-strong>개인정보처리방침</a></li></ul></nav></div></div>(이름)</footer>
<footer class="kit-shop-foot" data-look="cloth"><picture class="kit-site-photo">…</picture>(이름)<div class="kit-shop-foot-main"><p class="kit-shop-foot-say">…</p><a class="kit-shop-foot-tel">…</a></div>(약관)(사업자 정보)</footer>
```

### 공개 변수

| 변수 | 기본 | 뜻 |
|---|---|---|
| `--kit-shop-ground` | `--color-surface` | 머리와 펼친 칸의 바탕. 첫 장면의 벽과 같은 색을 주면 이어진다. 글자가 `--color-text`라 밝은 색만 준다. 사진의 바탕이 거의 모두 검은 가게(돌·보석·유리)는 화면 틀에 `data-theme="dark"`를 붙이면 글자까지 함께 바뀐다 |
| `--kit-shop-logo-height` / `-phone` | centre 38 / 30, finder 100 / 62 | 그린 이름의 높이 |
| `--kit-shop-logo-size` / `-phone` | centre 30 / 24, finder 60 / 36 | 글자로 선 이름의 크기 |
| `--kit-shop-foot-logo-height` / `-phone` | 190 / 120 | cloth의 이름 높이 |
| `--kit-shop-foot-drop` | 0 | cloth의 이름을 위 끝에서 내리는 거리. ㅎ처럼 꼭지가 떨어진 이름은 위 끝에 붙이면 잘린 것으로 보인다(48~72) |
| `--kit-shop-shade` | 62% | cloth 사진 위의 검은 막. 사진이 이미 어두우면 0%로 두고 대비를 잰다 |
| `--kit-shop-on-photo-sub` | 흰색 88% | cloth의 작은 글자색 |
| `--kit-shop-foot-gap` / `-phone` | 128 / 88 | 위 구역과의 사이 |
| `--kit-site-gutter` · `--kit-site-max` · `--kit-site-brand-font` · `--kit-site-brand-weight` | 사이트 부품과 같다 | |
