# 업무 화면의 판 — 쓰는 법

어느 꼴을 가장 크게 세울지는 `patterns/layout-principles/references/desk-boards.md`에서 먼저 고른다. 이 문서는 고른 꼴의 파일·props·마크업·변수다. 파일은 이 패턴의 `assets/`에 있다. 바깥 틀 일곱과 부속의 꼴 넷, 일하는 자리(도구 줄·옆 칸·아래 띠·바닥 줄·처리 버튼), 가운데 판 여덟 꼴과 표의 축 넷, 의존성 0인 셈(`deskBoard.ts`)과 단축키(`deskKeys.ts`)로 나뉜다. 값이나 꼴이 서로 다르면 CSS 파일과 그 머리 주석이 맞다.

## 1. 파일과 부르는 차례

| 차례 | CSS | 무엇 |
|---|---|---|
| 1 | `layout-tokens.css` → `screen-kit.css` → `screen-kit-app.css` → `screen-kit-desk.css` | 토큰, 버튼·탭·제목, 찾기 칸·칩, 메뉴 줄·아이콘 버튼·이름-값·고르는 버튼·체크 |
| 2 | `screen-kit-desk-frame.css` | 바깥 틀의 공통과 side·top·rail·dark-top |
| 3 | `screen-kit-desk-work.css` | 도구 줄·옆 칸·아래 띠·바닥 줄·처리 버튼·되돌리기·견본·줄 목록·좁은 화면의 지금 할 일 |
| 4 | `screen-kit-desk-work-look.css` | 틀 spine·panel·dock과 부속의 꼴(`data-suta-desk`) |
| 5 | `screen-kit-desk-board.css` | 판의 공통 + lanes·stages·tickets |
| 6 | `screen-kit-desk-board-list.css` | queue·case를 쓸 때만 |
| 6 | `screen-kit-desk-board-map.css` | seats·span·route를 쓸 때만 |
| 6 | `screen-kit-desk-table.css` | 판이 표나 목록일 때(때 띠·권한·날마다 찬 시간·단계마다의 수) |

1~4는 늘 함께, 5는 판이 여덟 꼴일 때, 6은 쓰는 것만. React 래퍼는 이 차례로 스스로 부른다. 차례를 바꾸면 버튼 높이와 찾기 칸 폭이 틀어진다. 빌드 도구 없이 HTML 한 장으로 만들 때는 파일을 하나씩 부르지 않고 진입 스킬의 `scripts/kit-css.mjs`로 추린다. 클래스를 붙이는 JS 파일도 함께 넘긴다(`node kit-css.mjs first.html app.js --tokens > kit.css`). **틀과 꼴의 속성(`data-frame`·`data-suta-desk`)을 화면에 먼저 붙이고 추린다** — 붙은 값의 규칙만 나온다.

**변수는 틀 바깥에 적는다.** 판의 색(`--kit-desk-board-*`)은 `.kit-desk-frame`에서 한 번 풀린다. 판이나 `.kit-work`에 적으면 듣지 않으니 `.kit-screen`에 적는다. 가로로 누운 판의 줄 높이를 못박으려면 `--kit-lane-row`와 `--kit-lane-row-max`를 같은 값으로 함께 준다.

| TSX | 내보내는 것 |
|---|---|
| `ScreenKitDeskFrame.tsx` | `DeskFrame` `FramePass` `DeskWork` `DeskNow` `SideBlock` `DeskFacts` `DeskActions` `ActAfter` `DeskDeck` `DeskLine` `BoardFoot` `DeskLegend` `UndoButton` `Kbd` `vars` + 훅 `useUndo` `usePressGate` `useHotkeys` `useFollow` `useShowNow` `useBrief` |
| `ScreenKitDeskBoard.tsx` | `LanesBoard` `StagesBoard` `TicketsBoard` |
| `ScreenKitDeskBoardList.tsx` | `QueueBoard` `QueueHead` `Talk` `ReplyBox` `CaseBoard` `CaseSpread` |
| `ScreenKitDeskBoardMap.tsx` | `SeatsBoard` `AccessIcon` `SpanBoard` `SpanDays` `SpanGroup` `SpanBar` `RouteBoard` `RouteLate` |
| `ScreenKitDeskTable.tsx` | `WhenAxis` `WhenStrip` `CanCell` `CanCheck` `LoadWeek` `DayPick` `Tally` `DeskChoice` |

이미 있던 것에서 함께 쓴다: `ChoiceMenu`·`DeskCheck`(`ScreenKitDesk.tsx`), `SearchField`(`ScreenKitApp.tsx`), `Icon`(layout-principles). 폭 전환은 모두 화면 틀의 컨테이너 쿼리(`@container kit`)다.

이름 주의: `.kit-board`·`.kit-board-full`은 판매 대시보드(`screen-kit-dashboard.css`)의 것이다. 이 판은 `.kit-desk-board`, 변수는 `--kit-desk-board-*`.

## 2. 뼈대

```tsx
<div className="kit-screen kit-desk" data-suta-tone="clean-product">
  <DeskFrame kind="rail" brand="모루 정비소" place="가람점" nav={…} lead={…} clock={{ time: '10:14' }} user={{ seat: '접수대', name: '노은결' }} settings={…} menu={…}>
    <DeskWork title="오늘 차" count="19대" now={<DeskNow …/>} tools={…} side={…} sideLabel="고른 차" foot={<BoardFoot …/>}>
      <LanesBoard … />
    </DeskWork>
  </DeskFrame>
</div>
```

1024 이상은 창 높이에 맞추고 안쪽만 넘긴다. 1024 미만은 세로로 흐르고 `DeskNow`(지금 할 일 하나)가 맨 위에 붙는다.

## 3. 바깥 틀 — `DeskFrame`

메뉴 수로 고르지 않는다. 일의 조건으로 거르고 서비스 이름이 고른다 — `node <스킬 폴더>/scripts/identity.mjs '이름' --menus 2 --side`. 고르는 표와 이유는 `desk-boards.md` 3절.

| 꼴 `kind` | 쓸 수 있는 때 | 찾기 | 시각 | 사람·설정 |
|---|---|---|---|---|
| `side` | 메뉴 일곱 이상. 옆 메뉴 224, 위 막대 없음 | 메뉴의 이름 아래 | 메뉴 바닥 | 메뉴 바닥 |
| `top` | 여섯 이하. 위 줄 48에 글자 메뉴 | 메뉴 옆 | 오른쪽 끝 | 오른쪽 끝 |
| `rail` | 셋에서 여섯. 위 48 + 왼쪽 56 | 위 막대 왼쪽 | 위 막대 오른쪽 18/600 | 아이콘 줄 바닥(아이콘 + 이름 12) |
| `spine` | 여덟 이하. 왼쪽 띠 72, 위 막대 없음 | 도구 줄의 제목 24 옆 | 띠 바닥 20/600 + 날짜 | 띠 바닥 |
| `panel` | 넷 이하 + 화면마다 `side`. 옆 칸의 머리에 이름 18·글자 메뉴, 위 막대 없음 | 메뉴 아래 한 줄 | 이름 아래 줄, 날짜 곁 | 이름 오른쪽 |
| `dock` | 다섯 이하. 위 줄 56 + 아래 띠 56 | 위 오른쪽 | 위 가운데 20/600, 날짜와 나란히 | 아래 띠 오른쪽 |
| `dark-top` | 어두운 곳이나 오늘의 회차·지점. 띠 64, 회차가 두 줄이면 88 | 띠 안 | 오른쪽 끝 18/600 | 오른쪽 끝 |

부속의 자리는 틀이 정한다. 쓰는 쪽은 자리를 넘기지 않는다.

- `rail`·`spine`·`dock`은 `nav`마다 `icon`이 있어야 한다.
- `spine`의 `lead`는 위 막대가 아니라 `DeskWork`의 도구 줄에 그려진다. `bare`인 화면도 `lead`가 있으면 도구 줄이 선다. 날짜 옮기기(`.kit-desk-frame-day`)도 `lead`에 함께 넘긴다.
- `panel`은 옆 칸이 늘 왼쪽이다(`sideAt`을 보지 않는다). 옆 칸이 없는 화면은 머리만 240 폭으로 선다. 관리 표(`fit="table"`)는 본문 최대 840을 지키고 옆 칸이 남는 폭을 받는다. `DeskWork`를 `DeskFrame` 바로 안에 둔다 — 사이에 상자를 끼우면 머리와 옆 칸의 폭이 어긋난다.
- `dock`의 메뉴는 보이는 자리만 아래다. 낭독과 Tab은 메뉴가 먼저다.
- 1024 미만은 일곱 틀이 모두 위 줄과 메뉴 버튼으로 접힌다.

**부속의 꼴 — `data-suta-desk="edge | ring | tab"`.** `data-suta-tone`을 붙인 요소에 함께 붙인다. 없으면 지금 모습(옅은 면)이다. 고른 메뉴와 줄, 찾기 칸, 지금 시각, 처리 버튼의 짜임, 쇠 표시, 되돌리기, 판의 머리와 바닥 줄이 한 벌로 바뀐다. 마크업과 props는 그대로다.

| | `edge` 막대 | `ring` 테두리 | `tab` 이어지는 면 |
|---|---|---|---|
| 고른 줄 | 왼쪽 3px 잉크 막대 + 회색 면 | 안쪽 2px 강조색 테두리, 이름 600 | 회색 면 |
| 고른 메뉴 | 3px 잉크 막대(띠면 옆, 줄이면 밑) | 1.5px 테두리 상자 | 회색 띠에서 흰 면으로 판과 이어진다 |
| 처리 버튼 | 회색 띠 오른쪽 끝, 다른 길은 왼쪽 | 제 폭으로 나란히 | 다른 길이 위, 주 버튼 44가 맨 아래 |
| 버튼 안의 쇠 | 테두리 없이 글자만 | 숨는다 — 바닥 줄의 `keys`가 맨 앞에 선다 | 버튼 오른쪽 끝의 채운 칸 |
| 지금 시각 | 축 폭 가득한 네모 + 2px 선 | 점 + 글자 | 윤곽 꼬리표 |

- `ring`을 쓰는 화면은 `BoardFoot keys`나 `DeskFrame keys`에 쇠를 적는다. 둘 다 없으면 단축키가 어디에도 보이지 않는다.
- 색은 바꾸지 않는다. 채운 강조색과 빨강의 뜻은 네 꼴에서 같다.

| prop | 형 | 뜻 |
|---|---|---|
| `kind` | `'side' \| 'top' \| 'rail' \| 'spine' \| 'panel' \| 'dock' \| 'dark-top'` | 위 표 |
| `brand` · `place?` | ReactNode | 이름, 지점 |
| `nav` | `{ label, icon?, href?, count?, current?, onSelect? }[]` | `href`가 있으면 링크, 없으면 버튼 |
| `navLabel?` | `'메뉴'` | 메뉴의 낭독 이름 |
| `navUnder?` | ReactNode | side에서 메뉴 아래(오늘 답한 수처럼 그 일의 것) |
| `lead?` | ReactNode | `SearchField`, 날짜 옮기기(`.kit-desk-frame-day`), 판에 도구 줄이 없을 때의 거르기·되돌리기 |
| `passes?` | `<FramePass anchor name sub? strong? current? onSelect? />` 여럿 | dark-top의 회차. 있으면 메뉴는 버튼 안으로. 이름이 곧 답이면("비빔 7, 잔치 7") `strong` — 17/600이고 모자라면 두 줄로 내려간다 |
| `clock?` | `{ date?, time }` | 시각이 답인 일이면 |
| `user` | `{ seat, name, icon?, onSelect? }` | 자리와 사람 |
| `settings` | `{ label, icon, onSelect? }` | |
| `keys?` · `keysLabel?` | `[쇠, 일][]` · `'단축키'` | "?" 버튼과 `?` 쇠가 여는 목록. 바닥 줄에 쇠 안내가 **없는** 판에만 |
| `menu` | `{ label, icon }` | 좁은 화면의 메뉴 버튼 |
| `mainAs?` | `'main' \| 'div'` | 바깥에 이미 `<main>`이 있으면 `div` |

## 4. 일하는 자리

**`DeskWork`** `{ now?, title, count?, bare?, tools?, side?, sideLabel?, sideAt?='end', fit?: 'table', narrow?: { open, onBack, backLabel }, deck?, foot?, style?, children }`
- 메뉴에 지금 화면의 이름(과 수)이 같은 말로 서 있으면 제목은 낭독으로만 남는다(`data-told`). 같은 말을 두 번 보이지 않는다.
- `tools`의 오른쪽 끝 버튼들은 `<span className="kit-work-end">`로 묶는다. 묶음째 다음 줄로 내려간다. (`.kit-push`는 버튼 하나일 때)
- `bare`는 도구 줄이 없다. 되돌리기는 `lead`나 판 안에 둔다.
- `side`(옆 칸 320)와 `deck`(아래 띠) 가운데 하나만.
- `fit="table"`은 표가 840(`--kit-work-fit`)에서 멈추고 남는 폭을 옆 칸이 받는다. `narrow`는 줄이 많은 판의 좁은 화면 — 줄을 누르면 옆 칸이 한 화면이 되고 `backLabel` 버튼으로 돌아온다.

**`DeskNow`** `{ label, title, sub?, children? }` — 1024 미만에서만 보인다.

**`SideBlock`** `{ title, end?, children, flush?, bottom? }` — 옆 칸의 묶음. `flush`면 줄 목록이 칸 끝까지. `bottom`이면 1024 이상에서 옆 칸 바닥에 붙는다(고른 것이 바뀌어도 그래프가 오르내리지 않는다).

**`DeskFacts`** `{ items: [이름, 값, 줄 수?][], ...dl }` — 처리 버튼 위에 두는 값이 건마다 한 줄이었다 두 줄이었다 하면 셋째 자리에 줄 수를 적는다. 버튼이 오르내리지 않는다.

**`DeskActions`** `{ why?, main, confirm?, more?, result?, hint? }`
- `why`는 늘 두 줄 자리. `main`은 채운 버튼 하나. `more`는 윤곽선 둘까지.
- `confirm`: 노드면 `<label>`(체크 + 글)이고 켜기 전에는 `main`을 `disabled`로 둔다. 글자만 넘기면 `<p>`로 자리만 지킨다("깎은 항목이 없어요.").
- `result`는 버튼 아래 정해진 한 줄에 5초, 그 뒤 `hint`로 돌아간다.

**`DeskDeck`** `{ name, sub?, nameWidth?=292, facts: { label, value, width?, strong? }[], result?, hint?, children }` — 아래 띠 77px. 어느 건이든 같은 `facts`를 같은 차례로 넘긴다(없는 값은 비운다). `width`가 없는 칸이 남는 폭을 나눈다. `sub`가 있으면 이름은 한 줄, 없으면 두 줄까지. 채운 버튼은 `children`의 맨 끝.

**`DeskLine`** `{ id?, anchor?, name, sub?, end?, done?, current?, lit?, onSelect?, through?, acts? }` — `<ul className="kit-lines">` 안에. `acts`(줄 오른쪽의 처리)를 누르면 400ms 동안 그 줄을 고르지 않는다. 끝난 줄은 `current`를 주지 말고 `through`를 준다 — Enter는 늘 채운 버튼의 것이다. `lit`은 다른 자리의 말이 가리키는 줄. `through`는 고른 줄에 초점이 있어도 Enter가 판의 처리로 가게. `anchor`에 `.kit-line-thumb`(36×48)을 넣으면 서류 그림.

**`BoardFoot`** `{ totals?: { label, value, of? }[], legend?: LegendItem[], keys?, children? }` — 견본이 필요하거나 만들 것·합계를 세는 판에만. 쇠 안내는 1360 이상에서만 보인다.
- `LegendItem` `{ mark?, label, round?, icon? }`
- `mark`: `past busy have gap open free shut rest want added picked mine in unset now arrive`. `round`는 판에서 원으로 그린 것, `icon`은 그림으로 선 것(`<AccessIcon />`).

**`UndoButton`** `{ onUndo, count, last?, label?='되돌리기' }` — 늘 보이고, 되돌릴 것이 없으면 자리를 지킨 채 잠겨 보인다.

작은 클래스: `.kit-pick-name`(고른 것의 이름 18/600, 곁말은 `<small>` — 이름과 `<small>` 사이에 **빈칸을 넣는다**, 낭독이 붙는다) · `.kit-fact-picks`(고르는 버튼 묶음) · `.kit-over`(한도를 넘긴 값, 화면에서 셋까지) · `.kit-work-note` · `.kit-desk-board-none`(빈 판: `<b>`까닭`</b>` + 다음에 할 일) · `Kbd` · 윤곽선 버튼의 `data-tone="accent"`.

## 5. 훅과 단축키

| 훅 | 쓰임 |
|---|---|
| `useUndo(처음, limit=20)` | `{ state, act(이름, 다음, id?), undo(), patch(다음), count, last, undone }`. 되돌릴 일은 `act`, 고른 줄·시간의 흐름은 `patch`. 상태는 늘 새 객체. `undo()`는 `{ label, id }`를 돌려주므로 그 줄을 다시 고른다 |
| `usePressGate(400)` | `press(() => 처리())`. 버튼과 단축키가 **같은** `press`를 쓴다 |
| `useHotkeys({ Enter, 'Ctrl+Z', ArrowDown, '1', L, 'Ctrl+K' … })` | 화면을 열자마자 듣는다. 글자 칸에서는 `Ctrl+K`·`Escape`만, 다른 버튼에 초점이 있으면 Enter·스페이스는 그 버튼의 것. **체크 상자와 라디오의 Enter는 판이 듣는다**(확인을 켜고 바로 Enter). 고른 줄에는 `data-hotkey-through` |
| `useFollow({ ref, current })` | 고른 줄(`data-id`)을 보이는 자리로, 초점이 목록 안에 있었으면 초점도 |
| `useShowNow({ ref, at, axis? })` | 옆으로 넘기는 시간판을 지금부터 보이게 |
| `useBrief(글자, 5000)` | 결과 한 줄을 잠깐만. 같은 말을 연달아 보이려면 사이에 `null` |

`deskKeys.ts`: `keyName` `ignoresHotkey({ name, tag, type?, editable?, through? })` `pressAllowed({ last, now, hold? })` `undoPush` `undoPop` `listMove`. 쇠 이름은 `'Enter'` `'2'` `'H'` `'Ctrl+Z'` `'Shift+ArrowDown'`이고 한글 자판에서도 자판의 자리로 읽는다. 맥의 Command도 `Ctrl+`.

## 6. 판 여덟 꼴

### lanes — 누가·어디가 언제 비나
`LanesBoard` `{ label, lanes, items, from, to, now?, axis?='columns'|'rows', narrowList?, marks?, step?=15, format?, picked?, onPick?, onMove?({ id, lane, start }), onBlocked?({ id, with }), moveText?({ start, end, clash, past }), gaps?, fresh?, tabsLabel?, stateText? }`
- `Lane` `{ id, no, name?, until?, free?, facts?: [이름, 값|null][], action?, foot? }`
- `LaneItem` `{ id, lane, start, end, state: 'done'|'now'|'booked'|'late'|'shut'|'want', code?, what?, when?, late?, movable?, clash?, quiet?, acts? }`. `late`는 지금 선까지 자라고 약속 뒤의 부분만 빨간 테두리와 빗금. 찾기에 안 걸린 것은 빼지 말고 `quiet`. `acts`는 막대 안 오른쪽에서 바로 하는 처리(작은 버튼 하나둘) — 글이 비켜설 폭을 `--kit-lane-acts-width`(200px)로 맞춘다. 1200 미만에서는 마지막 버튼만 남는다.
- 지금 선은 판 끝에서 끝까지 막대 위를 지나는 1px 한 줄이다. 막대마다 따로 그리지 않는다. 선이 지나는 막대는 `data-through`와 `--kit-now`(막대 안의 비율)를 받아 글이 선 아래 6px로 내려간다(높이 48 미만의 막대는 1~2px).
- 줄이 240 이상으로 넓으면 `action`이 이름 줄 오른쪽 끝에 선다(112~140 × 36). 쇠 번호는 글자 앞에(`<Kbd>1</Kbd>나갔어요`) — 뒤에 서면 수로 읽힌다.
- `narrowList`(rows)면 600 미만에서 막대 대신 48 높이의 줄 목록이다.
- `LaneGaps` `{ least, text(분), need?, by?, after?, most?=6, placeText?(시작), onPlace?({ lane, start }) }`. 고른 것이 들어가고 나갈 시각을 지키는 빈 때에만 말한다. 말이 없는 빈 때도 누를 수 있다.
- 권하는 자리는 `state: 'want'` 막대로 먼저 보인다. 셈은 `bestPlace`.
- 여덟을 넘거나 여러 날이면 `axis="rows"`. 1024 미만은 자원 하나씩 탭.

### stages — 지금 어느 단계에 몇이
`StagesBoard` `{ label, stages, picked?, onPick, onStep?({ id, by }), onFold?, firstText?='먼저 볼 것', noneText?='없음', countUnit?='건', fresh? }`
- `Stage` `{ id, name, longest?, cards, folded?, total? }`, `StageCard` `{ id, no, name?, who?, why?, wait, over?, first? }`
- `first`는 온 차례와 상관없이 열 맨 위 묶음으로 올라가고 까닭이 14/500 본문색이 된다. 빨강은 쓰지 않는다. `over`는 시간 글자만 빨강, 테두리는 단계마다 가장 오래된 하나에만.

### tickets — 지금 무엇을 만드나
`TicketsBoard` `{ label, tickets, rail?, onLine({ id, index }), onDone(id), onRecall(id), doneText?='완료', recallText?='되부르기', doneKey?, moreText?({ side, count, late? }), view?, none?, result?, boardRef? }`
- `Ticket` `{ id, no, where, wait, note?, state?: 'late'|'done', first?, lines: { name, qty, done?, change?, skip? }[] }`. `skip`은 넣지 않는 것("파 빼고") — 꼬리표가 뒤집힌다. 다른 꼬리표까지 뒤집지 않는다.
- 전표는 통째로 열에 선다. 열보다 긴 전표만 나누고 두 조각 모두 "33 안쪽방 1/2"로 적는다. 다 안 들어가면 줄 34·버튼 48로 한 번 조인다. 완료 버튼은 끝 쪽에만.
- 한 번 선 열은 바뀌지 않는다. 끝난 전표가 빠지면 그 열의 아래만 올라오고, 열이 다 비면 오른쪽 열을 통째로 당긴다. 옮긴 뒤 400ms는 누름을 받지 않는다. 거르기가 바뀌면 `view`에 새 이름을 준다(자리를 처음부터 다시 잡는다).
- `boardRef.current.show(id)`가 `true`면 전표가 밖에 있어 데려온 것이다. 그 누름은 거기서 끝낸다: `if (!board.current?.show(first.id)) done(first.id)`

### queue — 다음은 누구인가
`QueueBoard` `{ label, listLabel, groups: { key, title, end?, items: { id, wait, waitSub?, what, why, over? }[] }[], current?, onPick, arrived?: { text, onShow }|null, none?, fresh?, children?, openLabel?, view?: 'list'|'open', back? }`
- `QueueHead` `{ title, sub?, children? }` · `Talk` `{ label, lines: { id, from: 'them'|'us'|'note', who, when, text, file? }[] }`
- `ReplyBox` `{ label, value, onChange, placeholder?, onSend, quick?, children, result?, hint?, inputRef? }`. 결과는 버튼 왼쪽 같은 줄에, 칸이 440보다 좁으면 버튼 위의 정해진 한 줄에.

### case — 이 한 건을 어떻게 할까
`CaseBoard` `{ label, list, listLabel, children, bodyLabel, side, sideLabel, view?='case'|'list', back?, current? }`
- `CaseSpread` `{ source, caption?, sourceLabel, children, linesLabel, view?: 'lines'|'source', onView? }` — 받은 그림 280 옆에 옮겨 적은 표와 함께 낸 서류. 본문이 744보다 좁으면 탭(표가 먼저). `view`·`onView`는 서류 줄을 누르면 그림 쪽으로 바꿀 때.
- 종이는 `section.kit-paper` > `.kit-paper-head`(`.kit-paper-title` `.kit-paper-sub`) + `table.kit-case-lines`(숫자 칸 `data-num`, 봐야 할 줄 `tr[data-check]`, 고치는 칸 `.kit-case-input`).
- 까닭 안의 누를 수 있는 말은 `button.kit-case-ref[aria-pressed]`. 누르면 `DeskLine lit`이 켜지고 옆 칸에서 보이는 자리로 온다.

### seats — 어디에 앉히나
`SeatsBoard` `{ label, front?, rows: { name, seats: (string|null)[] }[], holderOf(seat), holder(id) → { name, in?, fixed? }, isShut?, isAccess?, mine?, want?, onSeat, onHolder?, notes?: { row, col, span?, text }[], texts?: { free, shut, want, access } }`
- 모든 줄의 `seats` 길이가 같아야 한다. 통로·빈 데는 `null`. 자리 이름은 줄 이름으로 시작한다(`가1`).
- `fixed`는 초대석처럼 누를 수 없고 이름만 있는 묶음. `isAccess`를 쓰면 바닥 줄 견본에 `<AccessIcon />`.
- 화살표로 옮기고 Enter·스페이스로 고른다. Tab은 판에 한 번만 멈춘다.

### span — 언제 떨어지나
`SpanBoard` `{ label, days: DayMark[], arrive?, style?, children }` 안에 진짜 표를 쓴다.
- `<colgroup>`으로 열 폭을 정한다. 날짜 열만 폭을 비운다.
- 머리: `<SpanDays days label weekdays? />`. 묶음: `<tbody>` 하나에 `<SpanGroup name end? cols />`를 첫 줄로.
- 줄: `tr[data-open][data-done]` > `td.kit-span-pick`(체크) · `td.kit-span-sub[data-wide]`(좁으면 숨김) · `button.kit-span-open`(이름) · `td.kit-span-cell > <SpanBar parts days label />` · `button.kit-span-act`(줄의 처리, 고른 줄이 아니면 `tabIndex={-1}`).
- `SpanPart` `{ kind: 'have'|'gap'|'rest'|'want'|'added'|'booked', start, end, quiet? }`. `want`는 고른 줄의 권하는 양(점선), `added`는 담은 것(실선), `booked`는 이미 시켜 둔 것(옅은 회색), 하루 안 되게 비는 날은 `quiet`(흰 칸).
- 옆 칸의 큰 막대는 `div.kit-span-large`에 `--kit-span-days`·`--kit-span-arrive`.

### route — 어떤 차례로 도나
`RouteBoard` `{ label, listLabel, routes, picked, onPick, stop?, onStop, map, ratio?=1.6, from, to, now?, unset?: { id, name, x, y }[], children?, texts?: { of, end, done, due, late, gone, draft } }`
- `Route` `{ id, name, vehicle?, stops, rests?: { start, end }[] }`, `RouteStop` `{ id, name, sub?, eta, due?, doneAt?, draft?, x, y }`(x·y는 지도 그림 위 0~1)
- `RouteLate` `{ id, name, sub, current?, onSelect, children? }`를 `children` 맨 위에. 늦는 분만 `.kit-over`, 할 수 있는 일은 윤곽선 버튼 둘까지.
- 권하는 자리는 넣은 뒤의 차례로 셈해(`bestInsert` → `stops`) `draft: true`로 넘긴다. 목록·지도·시간 띠가 점선으로 먼저 보이고, 누르면 실선으로만 바뀐다.

### 표의 축 — 판이 표나 목록일 때

`screen-kit-desk-table.css`와 `ScreenKitDeskTable.tsx`. 회원·고객·작업·공고처럼 줄마다 칸이 많은 화면이다. `DeskWork fit="table"`에 `.kit-work-scroll > table.kit-table.kit-desk-table`을 넣고, 한 열을 그 일이 답하는 축으로 넓힌다. 네 꼴 가운데 하나만 고른다.

| 축 | 부품 | 지킬 값 |
|---|---|---|
| 때 띠 — 언제 왔고 다음은 언제인가 | `WhenAxis` `WhenStrip` | 축은 여섯 달. 14일이 16px을 넘게, 띠의 폭은 160 이상. 점선 상자는 때가 지난 줄에만 서고 나머지 다음 예상은 1px 눈금이다. 띠의 열에는 `--kit-desk-col`을 적지 않아 남는 폭을 모두 받게 한다 |
| 권한 — 누가 무엇을 할 수 있나 | `CanCell` `CanCheck` | 역할의 기본은 체크 16, 못 하는 것은 빈칸, 채움은 역할보다 더 준 칸에만. 칸 44×24, 사이 20 이상. 잠깐 연 것은 `can="brief"`에 `term`("한 번"·"오늘")을 적고 채우지 않는다. 열리지 않은 줄의 칸은 그 줄을 열기만 한다 |
| 날마다 찬 시간 — 어디로 옮기나 | `LoadWeek` `DayPick` | 30분 조각도 높이 18에 이름. 끝낸 일은 보조 글자색까지만 흐리게 한다(더 옅으면 4.5:1이 안 된다). 넘친 날은 `DayPick`의 `room`에 "넘침"이라고 적는다 — "1시간"은 남은 시간으로 읽힌다 |
| 단계마다의 수 — 어디서 기다리나 | `Tally` | 600 미만에는 표 머리가 없다. 칸마다 `label`이 12/400으로 서고 높이 60이다 |

- **이미 일어난 일은 비워 둔다.** `DeskChoice value={null}`로 시작하고, 채운 버튼은 결과를 만드는 행동("전화하기")으로 시작한다. 권하는 범위("이번 한 번")는 미리 골라도 된다.
- **차례는 `keepOrder({ items, order })`로 지킨다**(`deskKeys.ts`). 정렬을 누를 때만 `order`를 새로 세운다. 다음 것은 `nextInLine({ line, from, later })`.
- **좁을 때 먼저 빠지는 열**은 `col`·`th`·`td` 세 곳에 `data-spare`(한 단 먼저면 `"early"`)를 짝으로 단다. `SortHeader spare`, `DeskTableHead spare={열 수} spareEarly`도 함께. 하나라도 빠지면 표 오른쪽이 빈다.
- 체크한 줄(`data-selected`)은 옅은 강조색 면, 옆 칸에 열린 줄(`data-open`)은 흰 바탕과 왼쪽 3px 띠다.

## 7. 셈 — `deskBoard.ts`

- 시각·축: `minutesOf('09:05')` `clockOf(545)` `hourMarks({ from, to, step? })` `dayMarks({ from, days, closed? })` `axisRatio({ at, from, to })` `snapTo({ value, step, min?, max?, size? })`
- 시간판: `placeSpans` `clashOf({ items, start, end, ignore? })` `openGaps({ items, from, to, least? })` `firstGap({ items, need, from, to, step? })` `bestPlace({ lanes, need, from, to, by?, step? }) → { lane, start, end, inTime }|null` `sayGaps({ gaps, need?, by?, after?, most?, step? })` `growOpen({ items, now })` `usedLength({ items, from, to })` `laneNow({ items, now }) → { inside, next, freeAt }`
- 줄: `stageStats({ cards, now, limit? })` `orderByWait({ items, now })` `groupByWait({ items, now, groups })` `nextAfter({ ids, gone })`
- 전표: `tallyLines(tickets)` `packTickets({ tickets, height, gap?, again?, least? })` `ticketsOutside({ parts, width, left, view, slack? })`
- 자리: `seatRuns({ rows, holderOf })` `seatRange({ rows, seats }) → '다 1–2'` `suggestSeats({ rows, isFree, need, score? })` `seatMove({ rows, from, key })`
- 표의 축(`deskTable.ts`): `rhythmOf({ dates, today }) → { usual, last, gone, next, late }` `axisAt` `axisMonths` `dayLoads({ items, days, limit })` `addDays`
- 재고: `supplySpan({ have, perDay, arrive, order?, days, closed? }) → { lasts, until, gap, parts }`
- 경로: `routeProgress({ stops }) → { done, total, next, endAt, late }` `insertStop({ stops, at, now, leg, detour?, due? }) → { at, eta, stops, hurts, over }` `bestInsert({ stops, now, leg, detour?, due?, cost(at) })`. "뒤에 늦어지는 곳 없음"은 `hurts`가 빈 배열일 때만 적는다.

## 8. CSS 변수(기본값)

- 틀: `--kit-desk-frame-height`(100dvh) `--kit-desk-frame-side`(224px) `--kit-desk-frame-spine`(72px) `--kit-desk-frame-search`(260px) `--kit-desk-frame-dark`(#1f2227)
- 판의 면: `--kit-desk-board-past` `--kit-desk-board-busy` `--kit-desk-board-have` `--kit-desk-board-edge`(모두 테두리·바탕 토큰에서 섞음)
- 일하는 자리: `--kit-work-side`(320px, 1024~1360은 296, 1200 미만 272) `--kit-line`(44px) `--kit-line-anchor`(auto) `--kit-line-inline`(16px) `--kit-deck-name`(292px)
- lanes: `--kit-lane-hour`(60px) `--kit-lanes-axis`(52px) `--kit-lanes-head`(200px) `--kit-lanes-min`(720px) `--kit-lane-min`(0) `--kit-lane-row`(48px) `--kit-lane-row-max` `--kit-lane-head-pad`(12px) `--kit-lane-action`(112px, 넓은 줄 머리의 버튼 폭) `--kit-lane-acts-width`(200px)
- stages `--kit-stage-min`(184px) · tickets `--kit-ticket`(256px) `--kit-tickets-bg`
- queue `--kit-queue-list`(384px) `--kit-queue-anchor`(64px) · case `--kit-case-list`(264px) `--kit-case-side`(320px) `--kit-case-source`(280px) `--kit-paper`(680px)
- seats `--kit-seat`(36px) `--kit-seat-max`(64px) `--kit-seats-bg` `--kit-seat-sold` · span `--kit-span-row`(36px) · route `--kit-route-list`(384px) `--kit-route-name`(88px) `--kit-route-row`(32px) `--kit-route-min`(640px)
- 부품이 스스로 넣는 값(순수 마크업에서는 직접): `--kit-at` `--kit-size`(0~1) `--kit-track` `--kit-tracks` `--kit-lanes` `--kit-lane-no` `--kit-desk-board-hours` `--kit-desk-board-now` `--kit-due` `--kit-now` `--kit-row` `--kit-col` `--kit-span` `--kit-tall` `--kit-seat-cols` `--kit-seat-rows` `--kit-join` `--kit-join-span` `--kit-span-days` `--kit-span-arrive` `--kit-span-shut` `--kit-map-ratio` `--kit-x` `--kit-y` `--kit-lines`

## 9. 순수 HTML

마크업은 CSS 파일의 머리 주석에 꼴마다 있다. 상태는 `data-*`다.

- 틀 `data-frame="side|top|rail|spine|panel|dock|dark-top"`, 메뉴를 연 것 `data-nav-open`, 부속의 꼴 `data-suta-desk="edge|ring|tab"`(톤 속성 곁)
- `nav`는 `header` 바로 뒤 형제다. `spine`은 찾기(`.kit-desk-frame-lead`)를 `.kit-work-tools`의 제목 뒤에, 시각(`.kit-desk-frame-when`, 날짜는 `<span>`으로 감싼다)을 `.kit-desk-frame-self` 맨 앞에 둔다. `panel`은 `.kit-desk-frame` › `.kit-desk-frame-main` › `.kit-work` › `.kit-work-side`가 바로 이어져야 한다
- 판 `section.kit-desk-board[data-layout="lanes|stages|tickets|queue|case|seats|span|route"]`, 가로 시간판 `data-axis="rows"`
- 막대 `data-state="done|now|booked|late|shut|want"` + `data-quiet` `data-clash`
- 카드 `data-over`(글자만 빨강) `data-over="oldest"`(테두리), 먼저 볼 묶음 `li[data-first]`
- 전표 `data-state="late|done"`, 이어진 머리 `data-again`, 나뉜 쪽의 아래 `data-cut` · 자리 `data-state="free|want|shut"`, 덩어리 `data-in` `data-mine` `data-fixed`, 팔린 자리의 번호는 `span.kit-seat-no[data-no="2"]`(글자는 CSS가 그린다)
- 막대 조각 `data-kind="have|gap|rest|want|added|booked"` + `data-quiet`
- 고른 것은 `aria-pressed="true"`나 `aria-current="true"`

전표를 열에 채우는 일과 끌어 옮기기는 JS가 한다. CSS만 쓰면 전표는 `columns`로 흐르고 나뉘지 않는다.

## 10. 지킬 것과 함정

- 채운 강조색 버튼은 화면에 하나. 판에 채운 버튼이 있으면(올리기 2) 옆 칸 버튼은 `kit-button-outline` + `data-tone="accent"`.
- 빨강은 한도를 넘긴 것에만, 화면에서 셋까지.
- 버튼이 권하는 것은 판에 점선으로 먼저 보인다. 자리가 없으면 없다고 적고 가장 빠른 것을 적는다.
- 끝나지 않은 막대는 지금 선까지. 약속 시각에서 끊으면 뒤가 빈자리로 읽힌다.
- 돈이 나가는 일은 확인(`confirm`)을 두고, 큰 돈은 `Ctrl+Enter`. 막혔으면 결과 줄에 까닭을 적는다("깎은 까닭을 먼저 확인해 주세요").
- **처리 뒤의 초점을 정한다.** 줄에 남으면 `useFollow`로 다음 줄에 옮기고, 라디오에 남으면 다음 건의 주 버튼으로 옮긴다. 라디오에 남은 초점은 화살표를 값 바꾸기로 쓴다.
- Enter 표시가 붙은 버튼과 Enter가 듣는 줄은 **같은 변수**에서 나온다. 고른 줄을 따로 보면 끝난 줄을 골랐을 때 Enter가 죽는다.
- `DeskLine acts={null}`은 빈 처리 칸을 남긴다(호버 바탕이 오른쪽 16px 앞에서 끊긴다). 없으면 넘기지 않는다.
- 줄지 않아야 하는 글에는 `min-inline-size: min-content`를 준다. 격자 칸의 `minmax(0, auto)`와 `min-inline-size: 0`은 부모의 `min-content`를 무너뜨린다.
- `--kit-lane-acts-width`는 버튼의 말 길이에 맞춘다(한국어 180, 영어 160 안팎). 틀 768~1199에서는 `acts`의 마지막 버튼만 보인다 — 가장 급한 처리를 마지막에 두고, 나머지는 고른 것의 칸에도 둔다.
- 이 화면에만 쓰는 클래스를 더할 때는 부품 CSS에 같은 이름이 있는지 먼저 찾는다(`.kit-desk-note`는 이미 회색 상자다).
- 단축키 안내는 한 곳에만: 바닥 줄이 있으면 `BoardFoot keys`, 없으면 `DeskFrame keys`.
- 다크는 부품이 따르지만 지도 그림과 서류 그림은 쓰는 쪽이 바꾼다.
- `press`는 버튼과 단축키가 하나를 함께 쓴다. 따로 만들면 두 번 누름이 막히지 않는다.
- 이름 뒤 "와/과" 같은 조사 고르기는 부품에 없다. 쓰는 쪽이 만든다.
- 1024 `top` 틀에서는 찾기 칸이 좁아 안내 글자가 잘린다. 안내 글자를 짧게 쓴다.
- 받은 서류의 그림은 실제로는 `<img>`다. 지도 그림도 쓰는 쪽이 준다.
