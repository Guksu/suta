# 앱 홈의 첫 덩어리와 둘째 구역 — 쓰는 법

무엇을 가장 크게 세울지는 `patterns/layout-principles/references/app-first-block.md`에서 먼저 고른다. 이 문서는 고른 꼴의 마크업·변수·React 쓰는 법이다. 파일은 이 패턴의 `assets/`에 있다. 값이나 꼴이 서로 다르면 CSS 파일과 그 머리 주석이 맞다.

| 파일 | 무엇 | 언제 |
|---|---|---|
| `screen-kit-app-first.css` | 첫 덩어리 폰 꼴(map 뺀 여덟) + 머리에 최소 마크업 | 늘 |
| `screen-kit-app-first-map.css` | `map` 꼴(핀·시트·손잡이·내 위치) | 지도가 첫 화면일 때 |
| `screen-kit-app-first-wide.css` | 화면 틀 901 이상의 두 칸 배치와 머리의 글자 메뉴 | 넓은 창에서도 여는 앱. 첫 덩어리 CSS 뒤에 |
| `screen-kit-app-next.css` | 첫 덩어리 아래 둘째 구역(시각 행·날짜 행·사진 줄) | 둘째 구역이 있을 때 |
| `ScreenKitAppFirst.tsx` | React 래퍼 아홉(CSS 다섯을 함께 import) | React |
| `ScreenKitAppNext.tsx` | `NextSection`·`NextRows`·`NextStrip` | React |
| `appFirst.ts` | 순수 판정(의존: `fitText.ts`·`productList.ts`) | 순수 JS도 |

CSS를 부르는 순서: 토큰 둘 → `screen-kit.css` → `screen-kit-app.css` → `-app-first` → `-app-first-map` → `-app-first-wide` → `-app-next`.

## 0. 틀

```html
<main class="kit-screen kit-app">            <!-- 폭 기준(@container kit)은 이 틀이다 -->
  <header class="kit-appbar">…</header>
  <section class="kit-first" data-layout="…">…</section>   <!-- .kit-app의 바로 아래 자식, 한 화면에 하나 -->
  <section class="kit-next" data-edge="band|line">…</section>
</main>
```

- 꼴 고르기(사람이 이 앱을 여는 까닭): `answer` 묻는 값 하나 / `status` 남이 하는 일을 기다린다 / `shelf` 고를 것이 여섯 안팎 / `now` 정해진 때에 할 일이 하루 여러 번 / `thing` 내 것 하나를 돌본다 / `bands` 지금 값으로 견준다 / `slots` 정해진 개수를 없애거나 채운다 / `resume` 하던 것 하나를 잇는다 / `map` 위치가 답이다.
- 덩어리를 카드에 담지 않는다. 사진은 화면 양 끝까지, 모서리 없음. 색 면은 `bands`의 맨 앞 띠 하나뿐.
- `status`·`now`·`thing`은 흰 바탕의 글자 + 그 아래 사진이 기본이다. 사진 위에 얹는 조건은 `app-first-block.md` 4절에 있다.
- 버튼은 `.kit-button`·`.kit-button-outline`·`.kit-button-small`을 그대로 넘긴다. 첫 덩어리 안에서 높이 52.

### 여러 꼴이 함께 쓰는 클래스

| 클래스 | 값 |
|---|---|
| `.kit-first-label` | 14/400 — 무엇의 값인가, 지금 하는 일 |
| `.kit-first-line` | 30/600 문장(빈 상태·답이 문장일 때). 줄은 `<br>`로 뜻이 끊기는 곳에서 |
| `.kit-first-name` | 24/600 이름(thing 28) |
| `.kit-first-sub` | 15/400 보조 한 줄. 강조할 숫자만 `<b>` |
| `.kit-first-who` | 이름·상태·보조를 묶는 상자 |
| `a.kit-first-open` | 눌리는 자리가 칸·띠 전체로 늘어나는 링크(`::after`) |
| `.kit-first-photo` | 화면 폭 사진 390:260 |
| `.kit-first-progress` | 3px 선. `--kit-first-ratio` 0~1. 사진이 없을 때만 |
| `.kit-first-actions` | 버튼 하나나 둘(같은 폭) |
| `.kit-first-texts` > `.kit-first-text` | 주 버튼 밑의 글자 버튼(높이 44), 둘까지 |

### 여러 꼴이 함께 쓰는 CSS 변수

| 변수 | 기본 | 뜻 |
|---|---|---|
| `--kit-inline` | `.kit-app`이면 20 | 좌우 여백. 앱 머리와 같은 선. 사진 격자가 주인공인 홈·목록만 16(`--kit-app-inline`) |
| `--kit-first-em` | `bigEm(글자)` | 큰 글자 한 줄의 폭(em). answer 값·bands 이름에 꼭 준다 |
| `--kit-first-value-size` | 56px | answer 값의 가장 큰 크기 |
| `--kit-first-button` | 52px | 첫 덩어리 안 버튼 높이 |
| `--kit-first-photo-ratio` / `-position` | 390 / 260 · center | status·resume 사진의 비와 자르는 자리 |
| `--kit-first-gap` | 40px | answer의 버튼 위 여백 |
| `--kit-first-bar` / `--kit-first-track` | 강조색 / `--color-line-control` | 3px 선의 색 |

## 1. answer

```html
<section class="kit-first" data-layout="answer" aria-labelledby="t">
  <h2 class="kit-first-label" id="t">지금까지 모은 돈</h2>
  <p class="kit-first-value" style="--kit-first-em: 5.6">3,420,000원</p>
  <p class="kit-first-sub">지난달 이맘때보다 <b>320,000원</b> 많음</p>
  <div class="kit-first-actions"><button class="kit-button">넣기</button><button class="kit-button kit-button-outline">꺼내기</button></div>
</section>
```

`FirstAnswer { label; value?; sentence?: ReactNode; sub?; actions?; className? }` — 값이 아직 없으면 `value` 대신 `sentence`(0을 크게 세우지 않는다).

## 2. status

마크업: `.kit-first-label`(지금 하는 일) → `h2.kit-first-line > a.kit-first-open`(언제 끝나는지) → `img.kit-first-photo` 또는 `.kit-first-progress` → `p.kit-first-left > span + 꺾쇠 20`(남은 수, 높이 52, 16/500).
맡긴 것이 없는 날: `data-state="none"` — (`a.kit-first-done > img + .kit-first-done-text > small + 꺾쇠`) → `.kit-first-line` 물음 → `ul.kit-first-choices > li > button.kit-first-choice[aria-pressed] > img + .kit-first-choice-name + .kit-first-choice-sub` → `.kit-first-actions`. 변수 `--kit-first-choice-ratio`(3 / 4).

- `FirstStatus { doing; when?: ReactNode; value?: string; valueNote?: string; href; onOpen?; photo?: FirstPhoto; photos?: FirstPhoto[]; left?: ReactNode; done?: number; total?: number; actions?: ReactNode; className? }`
  - 답이 문장이면 `when`(30/600), 때 하나면 `value`("18:57", 56까지)와 `valueNote`("에 가져가세요")다. 둘을 함께 주지 않는다.
  - `photos`는 시킨 것이 둘셋일 때 한 판에 모은다. 첫째가 크고 셋까지만 그린다. `actions`는 기다리는 동안 할 일(길 안내·전화) 윤곽선 버튼 둘까지다.
  - `done`·`total`의 선은 사진이 없을 때만 그린다.
- `FirstStatusNone { title; choices: FirstChoice[]; picked: string[]; onPick(id); action: ReactNode; done?: ReactNode; className? }`, `FirstChoice { id; name; sub?; photo? }`
- `FirstDone { href; title; sub?; photo?; onOpen? }` — `FirstStatusNone`의 `done`에 넣는다.
- `FirstPhoto { src; alt? }` — 이름이 글자로 곁에 있으면 `alt`를 비운다.

## 3. shelf

```html
<section class="kit-first" data-layout="shelf" aria-label="오늘 과일">
  <article class="kit-first-lead"><img class="kit-first-scene" src="…" alt="">
    <div class="kit-first-tag"><h2 class="kit-first-tag-name"><a class="kit-first-open" href="…">천도복숭아 1kg</a></h2>
      <p class="kit-first-tag-value">12,900원 <small>6개 안팎</small></p>
      <span class="kit-first-take"><button class="kit-button kit-button-small">담기</button></span></div></article>
  <ul class="kit-first-rest">
    <li class="kit-first-item" data-span="3" data-edge="start">
      <span class="kit-first-stand"><img src="…" alt=""></span><span class="kit-first-tag-name"><a class="kit-first-open" href="…">체리 500g</a></span>
      <span class="kit-first-tag-value">14,800원</span>
      <span class="kit-first-take"><button class="kit-first-add">(plus 18)<span class="kit-sr">체리 500g 담기</span></button></span></li>
    <li class="kit-first-item" data-span="2" data-empty><span class="kit-first-stand"></span><span class="kit-first-tag-name">포도 2kg</span><span class="kit-first-tag-note">비로 못 땀</span></li>
  </ul></section>
```

| 표시 | 뜻 |
|---|---|
| `data-span="2｜3｜6"` | 여섯 칸 가운데 차지하는 칸(`shelfSpans(개수)`) |
| `data-edge="start｜end｜both"` | 줄의 첫 칸·끝 칸(왼쪽은 본문 선, 오른쪽은 화면 끝에서 16) |
| `data-empty` | 다 팔린 자리(벽만 남는다) |
| `data-long` | 값이 여덟 자 이상("124,800원"). 셋이 선 칸에서 담기가 물건 위로 올라간다 |
| `data-open` | 수량 조절이 열린 칸. 폰(429 이하)과 셋이 선 칸에서는 여는 동안 값 자리에 조절이 선다 |

담기 세 모양: `button.kit-first-add`(원 36, 누르는 자리 44) → `span.kit-first-qty[role=group] > button + span[role=status] + button`(100×36, 큰 칸 120×44) → `button.kit-first-add[data-count]`(담은 수가 든 검은 원). 화면 틀 379 이하에서는 셋 모두 물건 위 오른쪽 아래.
담은 것이 하나라도 있으면 큰 칸의 담기는 윤곽선 버튼으로 낮아진다 — 그때의 주 버튼은 하단 주문 바다. 항목이 하나뿐이면(벽 없이 큰 칸만) 넓은 창에서 사진과 이름·값이 두 칸으로 선다.
변수: `--kit-first-scene-ratio`(390 / 220) · `--kit-first-stand`(벽 높이 72) · `--kit-first-stand-wide`(둘이 선 줄 88) · `--kit-first-wall`(벽 색 `--color-surface-subtle`, 단색) · `--kit-first-size`(실물 크기의 차례 0~1).

`FirstShelf { label; items: ShelfItem[]; onAdd?(id); counts?: Record<string, number>; onRemove?(id); words?: Partial<ShelfWords>; outTitle?; outSub?; noPhotoIcon?; fallback?(kind: 'grid'|'rows'|'none'); className? }`
`ShelfItem { id; name; price?; scene?; photo?; size?; note?; href?; soldOut?; reason? }` — 받은 순서에서 팔 수 있고 사진이 있는 첫 항목이 큰 자리에 선다. `scene`은 통사진, `photo`는 배경을 지운 것.
`ShelfWords { add; more; less; quantity(name); picked({ name, count }) }` — 기본 한국어. `picked`에는 보이는 숫자가 들어 있어야 한다.
`counts`를 주면 담은 칸이 수량 조절로 바뀐다(다른 곳을 누르거나 초점이 떠나면 접힌다). 장바구니 배지와 같은 값을 준다.

## 4. now

`ol.kit-first-times > li.kit-first-time[data-state="done｜missed｜now｜next"]`. 접힌 줄은 `.kit-first-when`(열 112) · `.kit-first-what` · `.kit-first-did`(한 때·되돌리기). 펼친 줄(`aria-current="step"`)은 `h2.kit-first-when`(30/600) · `.kit-first-aside` · `ul.kit-first-doses > li.kit-first-dose > img + .kit-first-dose-name + .kit-first-dose-sub` · `.kit-button` · `.kit-first-texts`. 다 끝내면 `section[data-state="rest"] > .kit-first-rested > .kit-first-line + .kit-first-sub`.
변수: `--kit-first-when`(112px) · `--kit-first-dose`(사진 폭 104) · `--kit-first-dose-many`(셋부터 76).
래퍼만 쓰는 표시(직접 달지 않는다): `data-moved`·`data-opened`·`.kit-first-gone`·`--_slide`·`--_dx`·`--_dy`·`--_scale` — 끝낸 순간의 움직임(transform·opacity만, 동작 줄이기에서는 없음).

`FirstNow { label; times: TimeItem[]; now: number; nowText?: ReactNode | (time) => ReactNode; action; onDone(id); extras?: { label; onClick(id) }[]; onUndo?(id); undoLabel?='되돌리기'; missedText?='놓침'; restTitle; restSub?; lead?=30; className? }`
`TimeItem { id; at; when; what; done; doneText?; things: { name; sub?; photo? }[] }` — `at`·`now`는 자정부터 센 분. `extras`는 둘까지. 끝내면 초점이 새로 펼친 때(다 끝났으면 쉬는 글)로 간다.

## 5. thing

`.kit-first-who > .kit-first-name + .kit-first-state(18/600 세는 값) + .kit-first-sub` → `span.kit-first-object > img`(+ 한 뒤의 사진 `img[data-off]`) → `ul.kit-first-tools > li > button.kit-first-tool[data-primary] > .kit-first-tool-icon(원 52, 아이콘 24) + 글자`.
변수: `--kit-first-object`(288px) · `--kit-first-object-shadow`(168px, 바닥 그림자 폭) · `--kit-first-object-shift`(0, 화분 밑동이 가운데가 아닐 때).

`FirstThing { name; condition: ReactNode; sub?; photo?; after?: { src; shown: boolean }; tools: FirstTool[]; className? }`, `FirstTool { label; icon; primary?; onClick?; href? }` — 도구는 넷까지, 맨 앞 `primary` 하나만 칠한다. 누른 뒤 이름을 바꿔도(물 주기 → 되돌리기) 초점이 남는다.

## 6. bands

`ol.kit-first-bands[style="--kit-first-live: 3"] > li.kit-first-band[data-first｜data-ended] > .kit-first-band-name(--kit-first-em) + .kit-first-band-value[data-word] > small + .kit-first-band-to + .kit-first-band-at`. 모두 끝난 때는 `section[data-state="rest"]`에 `h2.kit-first-next`(40/600)과 `.kit-first-sub`.
변수: `--kit-first-band`(띠 높이 118) · `--kit-first-live`(넓은 창에서 가로로 설 띠의 수). 끝난 줄은 56.

`FirstBands { label; bands: Band[]; better?: 'low'|'high'; restTitle?; restSub?; className? }`, `Band { id; name; to?; at?; value: number | null; unit?; word?; href? }` — `value`가 `null`이면 맨 아래 얇은 줄로 가고 `word`("23:40부터")만 남는다. 칠한 띠는 `--color-accent`·`--color-on-accent`.

## 7. slots

`.kit-first-who > .kit-first-line` → `.kit-first-board[data-shape="pill"][data-named][style="--kit-first-columns: 5"]` → (`.kit-first-slot-cols > span`) → `.kit-first-slot-row[data-now] > (.kit-first-slot-label) + .kit-first-slot-cell > .kit-first-slot[data-state="full｜empty"] > img｜span + small.kit-first-slot-note` → `.kit-first-foot` · `.kit-first-actions`. 누르는 판은 `.kit-first-slot`이 `button[aria-pressed]`, 앞날은 `disabled`. 보기만 하는 판은 판에 `role="img"` + `aria-label`.
변수: `--kit-first-columns` · `--kit-first-board`(판 색) · `--kit-first-slot-gap`(12) · `--kit-first-slot-row-gap`(16) · `--kit-first-slot-radius`(원) · `--kit-first-slot-object`(물건 크기 112%, 넘치는 만큼은 위로).

`FirstSlots { title: ReactNode; sub?; slots: readonly boolean[]; perRow; object(index): FirstPhoto; onToggle?(index); slotLabel?(index); boardLabel?; rowLabels?; colLabels?; nowRow?; mark?(index); locked?(index): boolean; note?(index); shape?: 'pill'; style?; foot?; actions?; className? }` — `note`가 한 칸이라도 글을 내면 모든 칸이 그 높이를 비우고, 하나도 없으면 줄이 없다.

## 8. resume

`img.kit-first-photo` → `.kit-first-who > .kit-first-name + .kit-first-amount(28/600) > small + .kit-first-sub` → `.kit-button`. 색 판도 진행 선도 없다.
`FirstResume { name; value?; valueNote?; sub?; photo?; action: ReactNode; className? }` — `value`는 남은 양("5.4km" + "남음"). 하던 것이 없으면 `name`에 물음을, `value`·`photo` 없이.

## 9. map

```html
<section class="kit-first" data-layout="map" aria-label="가까운 충전소">
  <div class="kit-first-map">(지도 — svg·img·canvas가 첫 자식이면 저절로 가득 찬다)
    <button class="kit-first-pin" aria-pressed="true" style="--x: 42%; --y: 38%" aria-label="느티공원 주차장, 빈 자리 3대">3대</button>
    <button class="kit-first-pin" data-group style="--x: 70%; --y: 60%">3곳<span class="kit-sr"> 가까이 보기</span></button>
    <div class="kit-first-map-top">(.kit-search)(.kit-chips)</div>
    <button class="kit-first-locate" aria-label="내 위치">(24)</button></div>
  <div class="kit-first-sheet">
    <button class="kit-first-handle" aria-expanded="false"><span class="kit-sr">자세히</span></button>
    <div aria-live="polite"><h2 class="kit-first-sheet-name">…</h2><p class="kit-first-sub">걸어서 4분</p><div class="kit-first-actions">…</div></div>
    <div class="kit-first-more">…</div></div></section>
```

`data-off`는 지금 못 쓰는 자리(거르기를 끈 때만 보인다).
변수: `--kit-first-map`(지도의 가장 낮은 높이 360, 넓은 창 640) · `--kit-safe-top`(검색칸 위 여백, 기본 `env(safe-area-inset-top)`) · `--kit-first-handle`(손잡이 색).

`FirstMap<T extends FirstPin> { label; map: ReactNode; pins: readonly T[]; picked: string | null; onPick(id); onCluster?(ids); clusterText?: { count(n); hint }; onLocate?; locateLabel?='내 위치'; top?; sheet(pin); more?(pin); moreLabel?='자세히'; empty?; className? }`, `FirstPin { id; x; y; value; label; off? }` — `x`·`y`는 지도의 %(꼬리 끝), `label`에는 보이는 값이 들어 있어야 한다. `onCluster`가 있어야 48px 안의 핀을 묶는다. `more`가 있을 때만 손잡이가 선다(24px 넘게 끌거나 누르면 펼친다).

## 10. 둘째 구역 `.kit-next`

- 구역: `section.kit-next[data-edge] > .kit-next-head > h2.kit-next-title(18/600) + a.kit-next-aside`. `data-edge="band"`(회색 띠 8 — 바로 위가 흰 목록일 때), `"line"`(1px — 짧은 화면), 없음(사진·색 띠·회색 벽 아래 — 여백만).
- 행: `ul.kit-next-rows[data-lead="time｜date"] > li.kit-next-row[data-past] > .kit-next-lead + .kit-next-text > .kit-next-name + small + .kit-next-value`. time 56·시각 16/600, date 64·날짜 14/400.
- 사진 줄: `ul.kit-next-strip > li.kit-next-card > img[data-cut] + .kit-next-name + small + button.kit-next-take`.
- 변수: `--kit-next-title`(18px) · `--kit-next-row`(행 높이) · `--kit-next-lead`(앞자리 폭 56) · `--kit-next-card`(카드 폭 200) · `--kit-next-ratio`(4 / 3) · `--kit-next-radius`(`--radius-media`).
- `NextSection { title; edge?: 'band'|'line'; aside?: { label; href }; children; className? }`
- `NextRows { rows: NextRow[]; lead?: 'time'|'date'|'photo'; style? }`, `NextRow { id; when?; photo?; name; sub?; value?; href?; onOpen?; past? }`. 지난 일은 물건을 사진으로 알아보면 `photo`(사진 48, 날짜는 `sub`), 날짜로 되짚으면 `date`다. 취소는 "12월 12일 취소, 14,700원 환불"처럼 한 줄로 적는다
- `NextStrip { label; cards: NextCard[]; width?=200; ratio?; take?; onTake?(id) }`, `NextCard { id; name; sub?; photo?; cut?; href?; onOpen? }` — 폭은 200(사진)·136(물건)·96(다시 담기).

## 11. 넓은 창(화면 틀 901 이상)

- 머리·첫 덩어리·둘째 구역이 가운데 `--kit-app-max`(1040) 안에 선다. 물건과 글이 두 칸(사이 40), 둘째 구역의 행은 두 열이고 **위에서 아래로** 읽는다. 사진 줄은 칸이 1.7배까지 넓어져 폭을 채운다.
- 머리에 글자 메뉴를 둔다: `<nav class="kit-appbar-menu" aria-label="메뉴"><a aria-current="page">홈</a>…</nav>`. 폰에서는 숨는다. 고른 색은 `--bottom-nav-current`를 따른다.
- 하단 탭 바를 숨기는 줄은 앱이 적는다: `@media (min-width: 901px) { .bottom-nav { display: none } }`.
- 지도 앱은 지도가 폭을 다 쓰고, 머리와 지도 위 판이 24에 맞는다.
- 폰에서만 여는 앱, `.kit-column`(560)으로 감싼 앱에는 이 파일이 필요 없다.

## 12. 순수 함수 `appFirst.ts`

`bigEm(text)` · `timeStates({ times, now, lead })` · `openedAfter({ before, after })` · `moveOf({ from, to })` · `orderBands({ bands, better })` · `bandGroups({ bands, better })` → `{ live, ended }` · `shelfPlan({ items })` → `{ kind, lead, rest }` · `shelfSpans(count)` · `slotRows({ slots, perRow })` · `toggleSlot({ slots, index })` · `slotsLeft(slots)` · `ratioOf({ done, total })` · `pickedPin({ pins, picked })` · `groupPins({ pins, width, height, picked, gap })` → `{ ids, x, y }[]` · `sheetOpen({ open, dy })`. 상수 `TIME_LEAD` 30 · `SHELF_MAX` 6 · `PIN_GAP` 48.
`ScreenKitAppFirst.tsx`가 다시 내보내는 것: `SHELF_MAX` `TIME_LEAD` `bandGroups` `bigEm` `groupPins` `orderBands` `pickedPin` `ratioOf` `shelfPlan` `slotsLeft` `timeStates` `toggleSlot`과 타입 `PinGroup` `ShelfKind` `TimeState`.

## 13. 함정

- `.kit-first`는 `.kit-app`의 바로 아래 자식이다. 넓은 창의 가운데 정렬과 지도가 남은 높이를 채우는 규칙이 이 자리를 본다.
- 큰 값에는 `--kit-first-em`을 꼭 준다. 빠지면 6em으로 셈해 긴 값이 넘친다.
- 상품 이름은 파는 단위까지 적는다("체리 500g"). 낱알 수를 적으면 사진의 수와 어긋난다.
- 큰 자리는 물건이 가득한 통사진(390:220), `status`·`resume`은 390:260이다. 여럿이 나란한 물건은 같은 배율로 같은 크기의 투명 칸에 얹는다. 한 뒤의 사진(`after`)은 앞 사진과 크기와 자리가 같다.
- 어두운 화면에서는 지도 그림도 어두운 것을 넣는다. 부품은 지도의 색을 바꾸지 않는다.
- 순수 JS에서는 `.kit-first-item`의 표시(`data-span`·`data-edge`·`data-long`·`data-open`)를 직접 단다.
- 시트는 손가락을 따라오지 않는다. 24px 넘게 끌고 놓을 때 펼쳐지거나 접힌다. 붙어 움직여야 하면 `bottom-sheet` 패턴을 쓴다.
