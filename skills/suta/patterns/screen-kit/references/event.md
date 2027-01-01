# 행사 웹 부품 쓰는 법

꼴은 `patterns/layout-principles/references/event-shapes.md`에서 먼저 고른다. 이 부품은 그 가운데 "늘어선 차례가 첫 화면"과, 어느 꼴에나 쓰는 머리·사실 줄·값표·방이 열인 시간표·한 줄로 놓인 오시는 길이다. 나머지 꼴은 문서의 값으로 짠다.

파일: `screen-kit.css` + `screen-kit-event.css`, React면 `ScreenKitEvent.tsx`, 때를 셈하는 `eventPhase.ts`. 회차 고르기는 `screen-kit-form.css`의 `.kit-slot`, 사람 수는 `quantity-stepper`.

```tsx
import { EventBar, EventFacts, EventPrices, EventWay, LongLine, PlaceProgram } from './ScreenKitEvent'
import { eventPhase, nextSlot, slotState } from './eventPhase'

const phase = eventPhase({ now: new Date(), opens, starts, ends, days, left }) // 'soon' | 'selling' | 'soldout' | 'running' | 'between' | 'over'

<div className="kit-screen" style={{ '--kit-event-plane': '#ff5326', '--kit-event-on-plane': '#181818' }}>
  <EventBar
    brand={<>긴 상 <time dateTime="2027-10-16">10.16–17</time></>}
    navLabel="행사 메뉴" nav={[{ label: '자리와 값', href: '#ticket' }]}
    buy={phase === 'over' ? <p className="kit-event-buy">내년에 만나요</p> : <a className="kit-event-buy" href="#ticket">자리 잡기</a>}
  />
  <main>
    <div className="kit-event-top">
      <h1 className="kit-event-name">긴 상</h1>
      <EventFacts facts={[{ term: '날짜', value: '10월 16–17일', note: '하루에 네 번' } /* 넷까지 */]} />
      <LongLine label="국숫집 열두 곳, 상에 앉은 차례" size={{ width: 600, height: 820 }} moveLabels={{ start: '앞 가게 보기', end: '다음 가게 보기' }}
        stops={[{ id: 'a', at: '0–10 m', name: '골목 국수', note: '잔치국수', src: '/table/01.webp' } /* … */]} value={shop} onPick={setShop} />
    </div>
    <EventPrices prices={[{ name: '어른', who: '중학생부터', price: '18,000원' }]} />
    <PlaceProgram nowText="지금 하고 있어요" overText="끝남" places={[{ id: 'head', name: '상 머리', at: '0 m',
      sessions: [{ id: 'knead', time: '12:50', title: '반죽 밟기', note: '빚는 집', state: slotState({ now, starts, ends }) }] }]} />
    <EventWay label="오시는 길" points={[{ at: 0, mark: '0 m', name: '표 받는 곳' }, { at: 1, mark: '120 m', name: '화장실' }]} />
  </main>
</div>
```

## 순수 HTML

마크업은 `screen-kit-event.css`의 머리 주석에 있다. 넘기는 두 버튼은 `.kit-longline` 안, 목록 뒤에 둔다. 스크립트는 이만큼이다.

```html
<button type="button" class="kit-longline-move" data-to="start" aria-label="앞 가게 보기" hidden>(chevron-left 24)</button>
<button type="button" class="kit-longline-move" data-to="end" aria-label="다음 가게 보기">(chevron-right 24)</button>
<script type="module">
  const track = document.querySelector('.kit-longline-track')
  const [back, forth] = document.querySelectorAll('.kit-longline-move')
  const look = () => {
    const gone = Math.abs(track.scrollLeft)
    back.hidden = gone < 2
    forth.hidden = gone + track.clientWidth > track.scrollWidth - 2
  }
  const move = (to) => track.scrollBy({ left: to * track.clientWidth * 0.7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  back.onclick = () => move(-1)
  forth.onclick = () => move(1)
  track.addEventListener('scroll', look, { passive: true })
  new ResizeObserver(look).observe(track)
</script>
```

## 바꾸는 값

| 변수 | 기본 | 무엇 |
|---|---|---|
| `--kit-event-plane` · `--kit-event-on-plane` | 흰 면 · 본문 글자색 | 첫 화면과 머리의 색 면, 그 위의 글자. 그림 속 바닥의 색을 잰다. 대비 4.5:1 이상 |
| `--kit-event-edge` | 20~56px | 머리와 첫 화면의 좌우 여백. 화면 틀(`.kit-screen`)에 한 번 적고 아래 구역의 `padding-inline`에도 같은 변수를 쓴다 |
| `--kit-longline-ratio` | 0.7317 | 조각 그림의 폭 ÷ 높이. 그림이 600×820이 아니면 꼭 바꾼다 |
| `--kit-longline-step` | 144px | 폰에서 한 조각의 높이. 스무 개를 넘으면 84까지 줄이고 열두 개 뒤는 "더 보기"로 접는다 |
| `--kit-longline-height` | 창 높이의 46% | 웹에서 한 줄의 높이. 한 칸의 폭(높이 × 비율)이 180보다 좁으면 이름이 꺾인다 — 좁은 조각이면 높이를 `max(46%, 180px ÷ 비율)`로 준다 |
| `--kit-event-height` | 100dvh | 미리보기 틀처럼 창이 아닌 자리의 높이 |
| `--kit-event-way-length` | 480px | 폰에서 세로로 선 길의 길이 |

## 주의

- **조각 그림의 이음새.** 한 장면을 똑바로 내려다보거나 똑바로 마주 본 그림이어야 이어진다. 폰에서는 90도 돌려 쓰므로, 위에서 내려다본 그림이 아니면 폰용 세로 그림을 따로 두고 회전을 끈다(`.kit-longline-art > img { transform: translate(-50%, -50%) }`).
- `onPick`이 없으면 고를 수 없는 목록이 된다. 끝난 뒤의 화면에 쓴다. 이때는 넘기는 칸 자체가 키보드 초점을 받는다.
- 이틀 넘게 열면 `days`를 준다. 주지 않으면 첫날 밤에도 `running`이다. `between`에는 다음에 여는 때를 적는다.
- `kit-event-name`에 그린 글자(svg나 img)를 넣으면 이름을 `.kit-sr`로 함께 적는다.
- 머리는 창 위에 붙는다. 머리 아래 구역에 `scroll-margin-block-start`를 머리 높이만큼 준다.
- `EventWay`의 이름은 다음 점까지의 폭 안에서 꺾인다. 점이 전체의 12%보다 가까우면 한 점으로 묶는다.
- `PlaceProgram`의 `time` 자리에는 걸리는 시간("15분")도 들어간다. 사람마다 맡는 일이 다른 행사(대장장이 셋)에 맞는다.
- 표를 잡은 뒤 버튼이 사라지면 초점을 그 칸으로 옮긴다.
- `eventPhase`의 시각에는 시간대를 적는다(`2027-10-16T11:30:00+09:00`). 적지 않으면 보는 사람의 시간대로 셈한다.
