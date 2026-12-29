/* 업무 화면의 판 — screen-kit-desk-board.css의 React 래퍼 세 꼴(LanesBoard · StagesBoard · TicketsBoard).
 * 줄과 한 건(QueueBoard · CaseBoard)은 ScreenKitDeskBoardList.tsx, 자리·날짜 막대·경로(SeatsBoard · SpanBoard · RouteBoard)는 ScreenKitDeskBoardMap.tsx, 바깥 틀·되돌리기·처리 버튼은 ScreenKitDeskFrame.tsx.
 * 마크업·접근성·끌기만 갖는다. 줄의 상태와 처리는 쓰는 쪽이 useUndo로 갖고, 셈은 deskBoard.ts가 한다. */
import { Fragment, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode, Ref } from 'react'
import { axisRatio, clashOf, clockOf, growOpen, hourMarks, openGaps, packTickets, placeSpans, sayGaps, snapTo, ticketsOutside } from './deskBoard'
import type { AxisMark, TicketPart, TicketSize } from './deskBoard'
import { pressAllowed } from './deskKeys'
import { useFollow, useShowNow, vars } from './ScreenKitDeskFrame'
import './screen-kit-desk-board.css'

/* ---------------- lanes — 자원이 열, 시각이 세로 ---------------- */

export type Lane = {
  id: string
  /** 부르는 번호 — 1, 2, 진료실 3 */
  no: ReactNode
  name?: ReactNode
  /** 오른쪽 끝 — "11:05에 비어요". free면 강조색 */
  until?: ReactNode
  free?: boolean
  /** 머리의 두세 줄 — [['안에', '52가 1834'], ['다음', '11:30 31나 7702']]. 없는 값은 null(옅은 "없음") */
  facts?: [string, ReactNode][]
  /** 이 자원의 행동 하나 — 채운 버튼은 화면에 하나뿐이다 */
  action?: ReactNode
  /** 바닥 합계 — <><b>7시간 20분</b> / 10시간</> */
  foot?: ReactNode
}

export type LaneItem = {
  id: string
  lane: string
  start: number
  end: number
  /** missing — 올 때가 지났는데 아직 안 온 약속. 시작부터 지금 선까지만 빨간 빗금이고 끝은 약속 그대로다(late는 안에 있는데 약속을 넘긴 것) */
  state: 'done' | 'now' | 'booked' | 'late' | 'missing' | 'shut' | 'want'
  /** 부르는 번호가 먼저 */
  code?: string
  what?: string
  /** 셋째 줄 — 없으면 시작–끝 */
  when?: string
  /** 약속을 넘겼을 때의 말 — "25분 넘김". state가 late이면 막대는 지금 선까지 자라고, 약속(end) 뒤의 부분만 빨간 테두리와 빗금이다 */
  late?: string
  movable?: boolean
  /** want인데 겹칠 때 */
  clash?: boolean
  /** 찾기·거르기에 걸리지 않은 것 — 자리는 남기고 옅어진다(빼면 빈 때로 읽힌다) */
  quiet?: boolean
  /** 막대 안 오른쪽에서 바로 하는 처리 — kit-button-small 하나둘(안 온 손님에게 전화하기·방 비우기). 줄 머리의 버튼은 이름에서 멀다 */
  acts?: ReactNode
}

/** 빈 때 — "1시간 30분 빔". need가 있으면 고른 것이 들어가고 by(나갈 시각)를 지키는 곳에만 적는다. 들어가는 곳은 말이 없어도 누를 수 있다 */
export type LaneGaps = {
  /** 이보다(분) 짧은 빈 때는 빈 때로 치지 않는다 */
  least: number
  text: (minutes: number) => string
  need?: number
  by?: number
  /** 손님이 오는 때 — 그 앞에는 놓지 않는다 */
  after?: number
  /** 한 화면에서 말하는 수(6) */
  most?: number
  /** 버튼의 낭독 이름 — 들어가는 첫 시각을 받는다("11:45에 넣기") */
  placeText?: (start: number) => string
  onPlace?: (to: { lane: string; start: number }) => void
  /** 고른 것이 들어가지 않는 자원(일곱 명과 4인 방)은 false — 비어 있어도 말하지 않고 누를 수 없다 */
  fits?: (lane: string) => boolean
}

type LanesBoardProps = {
  label: string
  lanes: Lane[]
  items: LaneItem[]
  from: number
  to: number
  now?: number
  /** columns 자원이 열(여덟까지) · rows 자원이 줄(여덟을 넘거나 여러 날) */
  axis?: 'columns' | 'rows'
  /** rows일 때 폭 600 미만에서 막대 대신 줄 목록으로 — 폰에서는 시각의 폭이 200도 안 남아 막대가 아무것도 말하지 못한다 */
  narrowList?: boolean
  /** 축의 눈금 — 없으면 정시 */
  marks?: AxisMark[]
  /** 끌 때 붙는 간격(분) */
  step?: number
  /** 축의 값을 글자로 — 날짜 축이면 바꾼다 */
  format?: (at: number) => string
  picked?: string | null
  onPick?: (id: string) => void
  /** 끌거나 Shift+화살표로 옮겼을 때. 겹치는 자리와 지난 때에는 부르지 않는다 */
  onMove?: (to: { id: string; lane: string; start: number }) => void
  /** 옮기지 못한 까닭 — "31나 7702와 겹쳐요"를 만들어 결과 줄에 보이게 */
  onBlocked?: (why: { id: string; with: LaneItem | null }) => void
  /** 끄는 동안 점선 막대에 적을 말 */
  moveText?: (to: { start: number; end: number; clash: LaneItem | null; past: boolean }) => string
  gaps?: LaneGaps
  /** 방금 처리한 것 — 이것 하나만 움직인다 */
  fresh?: string | null
  tabsLabel?: string
  /** 머리의 빈 값 — "없음" */
  noneText?: string
  /** 색으로만 보이는 상태를 낭독으로 — 막대 이름의 끝에 붙는다 */
  stateText?: Partial<Record<LaneItem['state'], string>>
}

type Drag = { id: string; lane: string; start: number; size: number; clash: LaneItem | null; past: boolean }

export const LanesBoard = ({
  label,
  lanes,
  items,
  from,
  to,
  now,
  axis = 'columns',
  narrowList,
  marks,
  step = 15,
  format = clockOf,
  picked,
  onPick,
  onMove,
  onBlocked,
  moveText = ({ start, end }) => `${format(start)}–${format(end)}`,
  gaps,
  fresh,
  tabsLabel = '볼 자리',
  noneText = '없음',
  stateText = { done: '끝남', now: '안에 있음', booked: '약속', missing: '아직 안 옴' },
}: LanesBoardProps) => {
  const boxRef = useRef<HTMLElement>(null)
  const tracks = useRef(new Map<string, HTMLElement>())
  // 좁은 화면은 자원 하나씩 — 넣을 자리나 고른 막대가 있는 자원을 먼저 보인다. 탭으로 고르면 다음에 고를 때까지 그쪽
  const aim = (items.find((item) => item.state === 'want') ?? items.find((item) => item.id === picked))?.lane
  const [chosen, setChosen] = useState<{ lane: string; aim?: string } | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragging = useRef<{ id: string; x: number; y: number; grab: number; live: boolean } | null>(null)
  const justDragged = useRef(false)
  const refocus = useRef<string | null>(null)
  const acted = useRef<number | null>(null)
  const rows = axis === 'rows'
  // 막대나 줄 머리의 처리를 누른 뒤 400ms는 고르지 않는다 — 처리한 막대가 사라진 자리로 온 두 번째 누름이 뒤의 것을 고른다
  const stamp = () => {
    acted.current = performance.now()
  }
  const calm = (run: () => void) => pressAllowed({ last: acted.current, now: performance.now() }) && run()
  const shown = chosen && chosen.aim === aim ? chosen.lane : aim
  const lane = lanes.some((one) => one.id === shown) ? shown : lanes[0]?.id
  const ratio = (at: number) => axisRatio({ at, from, to })

  // 열이 바뀌면 같은 막대라도 다른 부모 아래에 새로 그려져 초점을 잃는다 — 쇠로 옮긴 뒤 돌려준다
  useEffect(function 옮긴막대초점() {
    if (!refocus.current) return
    boxRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(refocus.current)}"]`)?.focus()
    refocus.current = null
  }, [items])

  const tryAt = ({ item, toLane, start }: { item: LaneItem; toLane: string; start: number }) => {
    const end = start + item.end - item.start
    return { clash: clashOf({ items: drawn.filter((one) => one.lane === toLane && one.state !== 'done'), start, end, ignore: item.id }), past: now !== undefined && start < now }
  }

  const follow = (event: ReactPointerEvent, item: LaneItem) => {
    const held = dragging.current
    if (!held || held.id !== item.id) return
    if (!held.live && Math.hypot(event.clientX - held.x, event.clientY - held.y) < 5) return
    held.live = true
    const over = lanes.find((one) => {
      const box = tracks.current.get(one.id)?.getBoundingClientRect()
      return box && (rows ? event.clientY >= box.top && event.clientY < box.bottom : event.clientX >= box.left && event.clientX < box.right)
    })
    const toLane = over?.id ?? drag?.lane ?? item.lane
    const box = tracks.current.get(toLane)?.getBoundingClientRect()
    if (!box) return
    const along = rows ? (event.clientX - box.left) / box.width : (event.clientY - box.top) / box.height
    const size = item.end - item.start
    const start = snapTo({ value: from + along * (to - from) - held.grab, step, min: from, max: to, size })
    setDrag({ id: item.id, lane: toLane, start, size, ...tryAt({ item, toLane, start }) })
  }

  const letGo = (item: LaneItem, keep: boolean) => {
    const held = dragging.current
    dragging.current = null
    if (!held?.live) return
    justDragged.current = true
    setTimeout(() => (justDragged.current = false), 0)
    setDrag(null)
    if (!keep || !drag || (drag.lane === item.lane && drag.start === item.start)) return
    if (drag.clash || drag.past) onBlocked?.({ id: item.id, with: drag.clash })
    else onMove?.({ id: item.id, lane: drag.lane, start: drag.start })
  }

  /** Shift+화살표 — 축을 따라서는 겹치지 않는 다음 자리까지, 옆으로는 같은 때의 옆 자원으로 */
  const nudge = (item: LaneItem, key: string) => {
    const along = rows ? { ArrowLeft: -1, ArrowRight: 1 }[key] : { ArrowUp: -1, ArrowDown: 1 }[key]
    const across = rows ? { ArrowUp: -1, ArrowDown: 1 }[key] : { ArrowLeft: -1, ArrowRight: 1 }[key]
    if (!along && !across) return false
    let toLane = item.lane
    let start = item.start
    let hit: LaneItem | null = null
    for (;;) {
      if (along) start += along * step
      else {
        const next = lanes[lanes.findIndex((one) => one.id === toLane) + across!]
        if (!next) break
        toLane = next.id
      }
      if (start < from || start + item.end - item.start > to) break
      const tried = tryAt({ item, toLane, start })
      if (tried.past) break
      if (!tried.clash) {
        refocus.current = item.id
        onMove?.({ id: item.id, lane: toLane, start })
        return true
      }
      hit = hit ?? tried.clash
    }
    onBlocked?.({ id: item.id, with: hit })
    return true
  }

  const axisMarks = marks ?? hourMarks({ from, to })
  const nowAt = now === undefined ? undefined : ratio(now)
  // 넘긴 막대는 지금 선까지 — 약속 시각에서 끝나면 그 뒤가 빈자리로 읽힌다
  const drawn: (LaneItem & { due?: number })[] = now === undefined ? items : growOpen({ items: items.map((item) => ({ ...item, open: item.state === 'late' })), now })
  const open = gaps
    ? sayGaps({
        ...gaps,
        gaps: lanes.filter((one) => gaps.fits?.(one.id) ?? true).flatMap((one) => openGaps({ items: drawn.filter((item) => item.lane === one.id), from: Math.max(from, now ?? from), to, least: gaps.least }).map((gap) => ({ ...gap, lane: one.id }))),
        step,
      })
    : []
  /** 빈 때의 말이 정시 선에 줄 그이지 않게 — 바로 아래에 선이 지나면 그 선 밑에서 시작한다 */
  const skipOf = (gap: { start: number; end: number }) => {
    const line = axisMarks.find((mark) => mark.at > gap.start && ratio(mark.at) - ratio(gap.start) < 0.034)
    return line && !rows ? (line.at - gap.start) / (gap.end - gap.start) : undefined
  }
  useShowNow({ ref: boxRef, at: rows ? nowAt : undefined, axis })

  return (
    <section
      ref={boxRef}
      className="kit-desk-board"
      data-layout="lanes"
      data-axis={rows ? 'rows' : undefined}
      data-now={(now !== undefined && now > from && now < to) || undefined}
      data-narrow-list={(rows && narrowList) || undefined}
      aria-label={label}
      style={vars({ '--kit-lanes': lanes.length, '--kit-desk-board-hours': (to - from) / 60, '--kit-desk-board-now': nowAt })}
    >
      {!rows && (
        <div className="kit-tabs kit-lane-tabs" role="group" aria-label={tabsLabel}>
          {lanes.map((one) => (
            <button key={one.id} type="button" className="kit-tab" aria-current={one.id === lane ? 'true' : undefined} onClick={() => setChosen({ lane: one.id, aim })}>
              {one.no}
            </button>
          ))}
        </div>
      )}
      <div className="kit-lanes">
        <div className="kit-lanes-axis" aria-hidden="true">
          {axisMarks.map((mark) => {
            const at = ratio(mark.at)
            if (nowAt !== undefined && Math.abs(at - nowAt) < (rows ? 0.035 : 0.042)) return null
            return (
              <span key={mark.at} data-edge={rows ? (at < 0.01 ? 'start' : at > 0.99 ? 'end' : undefined) : undefined} style={vars({ '--kit-at': at })}>
                {mark.label}
              </span>
            )
          })}
          {now !== undefined && now > from && now < to && <b style={vars({ '--kit-at': nowAt })}>{format(now)}</b>}
        </div>
        <div className="kit-lanes-rules" aria-hidden="true">
          {now !== undefined && <span className="kit-lanes-past" />}
          {axisMarks.map((mark) => (
            <span key={mark.at} className="kit-rule" style={vars({ '--kit-at': ratio(mark.at) })} />
          ))}
        </div>
        {lanes.map((one, laneAt) => {
          const mine = drawn.filter((item) => item.lane === one.id).sort((a, b) => a.start - b.start)
          const placed = new Map(placeSpans({ items: mine.filter((item) => item.state !== 'want'), from, to }).map((spot) => [spot.id, spot]))
          return (
            <div key={one.id} className="kit-lane" data-shown={one.id === lane || undefined} role="group" aria-label={`${one.no}${typeof one.name === 'string' ? ` ${one.name}` : ''}`} style={vars({ '--kit-lane-no': laneAt })}>
              <div className="kit-lane-head" onClickCapture={stamp}>
                <p className="kit-lane-name" data-free={one.free || undefined}>
                  <b>{one.no}</b> {one.name && <span data-kind="">{one.name}</span>} {one.until && <span>{one.until}</span>}
                </p>
                {one.facts && (
                  <dl className="kit-lane-who">
                    {one.facts.map(([term, value]) => (
                      <div key={term}>
                        <dt>{term}</dt>
                        <dd data-none={value === null || undefined}>{value ?? noneText}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {one.action}
              </div>
              <div
                className="kit-lane-track"
                ref={(element) => {
                  if (element) tracks.current.set(one.id, element)
                  else tracks.current.delete(one.id)
                }}
              >
                {gaps &&
                  open.map((gap) => {
                    if (gap.lane !== one.id) return null
                    const { place, say } = gap
                    const length = gaps.text(gap.end - gap.start)
                    const shared = { className: 'kit-lane-gap', style: vars({ '--kit-at': ratio(gap.start), '--kit-size': ratio(gap.end) - ratio(gap.start), '--kit-gap-skip': skipOf(gap) }) }
                    if (place !== null && gaps.onPlace)
                      return (
                        <button key={`gap-${gap.start}`} type="button" {...shared} aria-label={`${one.no} ${gaps.placeText?.(place) ?? format(place)}, ${length}`} onClick={() => calm(() => gaps.onPlace!({ lane: one.id, start: place }))}>
                          {say && <span>{length}</span>}
                        </button>
                      )
                    return say ? (
                      <span key={`gap-${gap.start}`} {...shared}>
                        <span>{length}</span>
                      </span>
                    ) : null
                  })}
                {mine.map((item) => {
                  const spot = placed.get(item.id)
                  // 안 온 약속은 시작부터 지금까지를 빗금으로 — 글자는 그 아래에서 시작한다
                  const missed = item.state === 'missing' && now !== undefined ? Math.min(1, Math.max(0, (now - item.start) / (item.end - item.start))) : undefined
                  // 지금 선이 막대의 어디를 지나나 — 글이 선에 닿지 않게 비킨다. 가로판은 선의 앞뒤 가운데 넓은 쪽에 글을 세운다
                  const starts = Math.max(item.start, from)
                  const through = now !== undefined && item.state !== 'missing' && starts < now && now < item.end ? (now - starts) / (Math.min(item.end, to) - starts) : undefined
                  const style = vars({
                    '--kit-due': missed,
                    '--kit-now': through,
                    '--kit-at': spot?.offset ?? ratio(item.start),
                    '--kit-size': spot?.size ?? ratio(item.end) - ratio(item.start),
                    '--kit-track': spot && spot.tracks > 1 ? spot.track : undefined,
                    '--kit-tracks': spot && spot.tracks > 1 ? spot.tracks : undefined,
                  })
                  const when = item.when ?? `${format(item.start)}–${format(item.due ?? item.end)}`
                  const cut = item.code?.lastIndexOf(' ') ?? -1
                  const inner = (
                    <span className="kit-lane-in">
                      {missed !== undefined && <i className="kit-lane-over" data-part="start" />}
                      {item.due !== undefined && <i className="kit-lane-over" style={vars({ '--kit-due': (item.due - Math.max(item.start, from)) / (item.end - Math.max(item.start, from)) })} />}
                      {item.code && (
                        <b className="kit-lane-code">
                          {cut > 0 ? (
                            <>
                              {item.code.slice(0, cut)} <span>{item.code.slice(cut + 1)}</span>
                            </>
                          ) : (
                            item.code
                          )}
                        </b>
                      )}{' '}
                      {(item.late ?? item.what) && <span className={item.late ? 'kit-lane-what kit-lane-late' : 'kit-lane-what'}>{item.late ?? item.what}</span>}{' '}
                      <span className="kit-lane-when">{when}</span>
                    </span>
                  )
                  const shared = { className: 'kit-lane-item', 'data-id': item.id, 'data-state': item.state, 'data-clash': item.clash || undefined, 'data-fresh': fresh === item.id || undefined, 'data-through': through === undefined ? undefined : !rows ? '' : through < 0.5 ? 'after' : 'before', 'data-acts': item.acts ? '' : undefined, style }
                  if (!onPick || item.state === 'shut' || item.state === 'want')
                    return (
                      <div key={item.id} {...shared}>
                        {inner}
                      </div>
                    )
                  return (
                    <Fragment key={item.id}>
                    <button
                      type="button"
                      {...shared}
                      data-movable={(item.movable && onMove !== undefined) || undefined}
                      data-dragging={drag?.id === item.id || undefined}
                      data-quiet={item.quiet || undefined}
                      data-hotkey-through={picked === item.id || undefined}
                      aria-pressed={picked === item.id}
                      aria-label={[item.code, item.late ?? item.what, when, item.late && item.what, stateText[item.state]].filter(Boolean).join(' ')}
                      onClick={() => {
                        if (!justDragged.current) calm(() => onPick(item.id))
                      }}
                      onKeyDown={(event) => {
                        if (!item.movable || !onMove || !event.shiftKey) return
                        if (nudge(item, event.key)) event.preventDefault()
                      }}
                      onPointerDown={(event) => {
                        if (!item.movable || !onMove || event.button !== 0 || event.pointerType === 'touch') return
                        const box = tracks.current.get(one.id)?.getBoundingClientRect()
                        if (!box) return
                        const along = rows ? (event.clientX - box.left) / box.width : (event.clientY - box.top) / box.height
                        dragging.current = { id: item.id, x: event.clientX, y: event.clientY, grab: from + along * (to - from) - item.start, live: false }
                        event.currentTarget.setPointerCapture(event.pointerId)
                      }}
                      onPointerMove={(event) => follow(event, item)}
                      onPointerUp={() => letGo(item, true)}
                      onPointerCancel={() => letGo(item, false)}
                    >
                      {inner}
                    </button>
                    {item.acts && (
                      <div className="kit-lane-acts" style={style} onClickCapture={stamp}>
                        {item.acts}
                      </div>
                    )}
                    </Fragment>
                  )
                })}
                {drag?.lane === one.id && (
                  <div className="kit-lane-item" data-state="want" data-clash={drag.clash || drag.past || undefined} style={vars({ '--kit-at': ratio(drag.start), '--kit-size': drag.size / (to - from) })}>
                    <span className="kit-lane-in">
                      <b className="kit-lane-code">{moveText({ start: drag.start, end: drag.start + drag.size, clash: drag.clash, past: drag.past })}</b>
                    </span>
                  </div>
                )}
              </div>
              {one.foot && <p className="kit-lane-foot">{one.foot}</p>}
            </div>
          )
        })}
      </div>
      {rows && narrowList && (
        <ul className="kit-lanes-list">
          {lanes.map((one) => {
            const item = drawn.find((each) => each.lane === one.id)
            return (
              <li key={one.id}>
                <button type="button" className="kit-lanes-row" data-state={item?.state} data-quiet={item?.quiet || undefined} aria-pressed={item !== undefined && item.id === picked} disabled={!item || !onPick} onClick={() => item && calm(() => onPick?.(item.id))}>
                  <span className="kit-lanes-row-no">
                    <b>{one.no}</b> {one.name}
                  </span>{' '}
                  <span className="kit-lanes-row-what">{item?.late ?? item?.what}</span> <span className="kit-lanes-row-until">{one.until}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/* ---------------- stages — 단계가 열 ---------------- */

export type StageCard = {
  id: string
  /** 부르는 번호 — 이름보다 앞 */
  no: ReactNode
  name?: ReactNode
  who?: ReactNode
  why?: ReactNode
  wait: ReactNode
  /** 정한 시간을 넘김 — 이 카드만 빨강 */
  over?: boolean
  /** 온 차례와 상관없이 먼저 볼 것(피가 남·숨이 가쁨) — 열 맨 위의 묶음으로 올라가고 까닭이 본문 글자로 커진다. 빨강은 시간을 넘긴 카드의 것이라 쓰지 않는다 */
  first?: boolean
}
export type Stage = {
  id: string
  name: string
  /** "가장 오래 42분 / 한도 30분" */
  longest?: ReactNode
  cards: StageCard[]
  /** 끝난 칸 — 이름과 수만 남긴 한 줄 */
  folded?: boolean
  /** 접은 칸의 수(오늘 모두) — 없으면 카드 수 */
  total?: number
}

type StagesBoardProps = {
  label: string
  stages: Stage[]
  picked?: string | null
  onPick: (id: string) => void
  /** Shift+←→ — 앞뒤 단계로 */
  onStep?: (to: { id: string; by: -1 | 1 }) => void
  onFold?: (stage: string) => void
  /** 먼저 볼 묶음의 이름 — "먼저 볼 동물" */
  firstText?: string
  noneText?: string
  countUnit?: string
  fresh?: string | null
}

export const StagesBoard = ({ label, stages, picked, onPick, onStep, onFold, firstText = '먼저 볼 것', noneText = '없음', countUnit = '건', fresh }: StagesBoardProps) => {
  const boxRef = useRef<HTMLElement>(null)
  useFollow({ ref: boxRef, current: picked })
  return (
    <section ref={boxRef} className="kit-desk-board" data-layout="stages" aria-label={label}>
      {stages.map((stage) => {
        const total = stage.total ?? stage.cards.length
        const urgent = stage.cards.filter((card) => card.first)
        const cards = [...urgent, ...stage.cards.filter((card) => !card.first)]
        // 빨간 테두리는 가장 오래 넘긴 한 장만 — 숫자는 넘긴 카드 모두
        const oldest = cards.find((card) => card.over)
        if (stage.folded)
          return (
            <div key={stage.id} className="kit-stage" data-folded>
              <button type="button" className="kit-stage-fold" aria-expanded={false} onClick={() => onFold?.(stage.id)}>
                {stage.name} <b>{total}</b>
                <span className="kit-sr">{countUnit}</span>
              </button>
            </div>
          )
        return (
          <div key={stage.id} className="kit-stage" role="group" aria-label={`${stage.name} ${total}${countUnit}`}>
            <header className="kit-stage-head">
              <h2 className="kit-stage-name">{stage.name}</h2>
              <span className="kit-stage-count">{total}</span>
              <p className="kit-stage-long">{stage.longest}</p>
            </header>
            {stage.cards.length === 0 ? (
              <p className="kit-stage-none">{noneText}</p>
            ) : (
              <ul className="kit-stage-list">
                {cards.map((card, at) => (
                  <li key={card.id} data-first={card.first || undefined} data-last={at === urgent.length - 1 || undefined}>
                    {at === 0 && card.first && <p className="kit-stage-first">{firstText}</p>}
                    <button
                      type="button"
                      className="kit-stage-card"
                      data-id={card.id}
                      data-over={card.over ? (card === oldest ? 'oldest' : '') : undefined}
                      data-fresh={fresh === card.id || undefined}
                      data-hotkey-through={picked === card.id || undefined}
                      aria-pressed={picked === card.id}
                      onClick={() => onPick(card.id)}
                      onKeyDown={(event) => {
                        if (!onStep || !event.shiftKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
                        event.preventDefault()
                        onStep({ id: card.id, by: event.key === 'ArrowLeft' ? -1 : 1 })
                      }}
                    >
                      <span className="kit-stage-key">
                        {card.no} {card.name && <span>{card.name}</span>}
                      </span>
                      <span className="kit-stage-wait">{card.wait}</span>
                      {card.who && <span className="kit-stage-who">{card.who}</span>}
                      {card.why && <span className="kit-stage-why">{card.why}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </section>
  )
}

/** 손가락이나 마우스로 누른 전표 버튼에 초점이 남아도 Enter는 판의 것(맨 앞 전표의 완료)이다 — 안 그러면 방금 끝낸 전표의 "되부르기"가 눌린다. Tab으로 온 초점은 그대로 그 버튼의 것 */
const byHand = ({ currentTarget }: { currentTarget: HTMLElement }) => currentTarget.setAttribute('data-hotkey-through', '')
const byKey = ({ currentTarget }: { currentTarget: HTMLElement }) => currentTarget.removeAttribute('data-hotkey-through')

/* ---------------- tickets — 전표가 열로 흐른다 ---------------- */

export type TicketItem = { name: string; qty: number; done?: boolean; /** 바꿀 말 — "파 빼고"·"곱빼기" */ change?: string; /** 넣지 않는 것("파 빼고") — 꼬리표가 검정으로 뒤집힌다. 넣고 나면 되돌릴 수 없는 말이라 나머지와 같은 회색이면 놓친다 */ skip?: boolean }
export type Ticket = {
  id: string
  no: ReactNode
  where: ReactNode
  wait: ReactNode
  note?: ReactNode
  /** first 지금 할 전표(채운 버튼) · late 정한 시간을 넘긴 전표(머리 빨강) · done 막 끝낸 전표(되부르기) · hold 답을 기다려 아직 끝낼 수 없는 전표. 나머지는 비운다 */
  state?: 'late' | 'done' | 'hold'
  first?: boolean
  lines: TicketItem[]
}

type MoreTickets = { side: 'before' | 'after'; count: number; /** 밖에 있는 전표 가운데 정한 시간을 넘긴 첫 장 */ late?: Ticket }
/** Enter가 화면 밖의 전표를 끝내지 않게 — show(id)는 그 전표가 밖에 있으면 데려오고 true를 준다. true면 이번 누름은 거기서 끝낸다 */
export type TicketsHandle = { show: (id: string) => boolean }

type TicketsBoardProps = {
  label: string
  tickets: Ticket[]
  /** 왼쪽 띠 — <p>열린 전표<b>9</b></p> 여럿과 되부르기 버튼 */
  rail?: ReactNode
  onLine: (to: { id: string; index: number }) => void
  onDone: (id: string) => void
  onRecall: (id: string) => void
  doneText?: string
  recallText?: string
  /** 끝낼 수 없는 전표(hold)의 버튼 글자 */
  holdText?: string
  /** 채운 버튼 안의 쇠 */
  doneKey?: ReactNode
  /** 옆으로 넘겨서 안 보이는 전표 — 정한 시간을 넘긴 것이 있으면 버튼이 빨강이 된다 */
  moreText?: (more: MoreTickets) => ReactNode
  /** 거르기(솥·창구)를 바꿔 보이는 전표의 뜻이 달라질 때 바뀌는 이름. 이 값이 같은 동안 전표는 처음 선 열에 붙박이고, 바뀌면 다시 채운다 */
  view?: string
  /** 열린 전표가 없을 때 — 옆 띠(되부르기)는 남는다 */
  none?: ReactNode
  /** 방금 한 일 — 화면에는 전표가 물러난 것으로 보이므로 낭독으로만 알린다 */
  result?: string | null
  boardRef?: Ref<TicketsHandle>
}

/** stay — 앞 셈에도 있던 전표. 자리가 바뀌면 200ms로 옮겨 간다(새로 온 것은 바로 제자리에 선다) */
type Packed = { parts: TicketPart[]; wide: number; tight: boolean; stay: string[] }
/** 붙박은 자리 — key(거르기·창 높이·열 수)가 같은 동안 전표마다 처음 선 열을 기억한다 */
type Kept = { key: string; tight: boolean; high: number; homes: Map<string, number> }

const TICKET_GAP = 12
/** 이어진 쪽의 머리 48과 줄 목록의 위아래 여백 8 */
const AGAIN = 56
/** 조인 전표가 덜 쓰는 높이 — CSS의 [data-tight]와 같은 값(줄 36 → 34, 완료 버튼 56 → 48) */
const TIGHT = { line: 2, end: 8 }

/** 판 안의 전표를 재서 열에 채운다 — 전표마다 높이가 달라 그려 봐야 안다. 열의 폭은 채우기 전후가 같으므로 한 번에 멎는다 */
const packBoard = ({ flow, kept, view }: { flow: HTMLElement; kept: Kept | null; view: string }): { parts: TicketPart[]; wide: number; kept: Kept } | null => {
  const look = getComputedStyle(flow)
  // 좁은 화면은 전표가 아래로 흐른다(CSS columns) — 채우는 폭에서만 1
  if (look.getPropertyValue('--_pack').trim() !== '1' || flow.clientHeight === 0) return null
  const least = parseFloat(look.getPropertyValue('--kit-ticket')) || 256
  const room = flow.clientWidth - TICKET_GAP * 2
  const count = Math.max(1, Math.floor((room + TICKET_GAP) / (least + TICKET_GAP)))
  const wide = Math.floor((room + TICKET_GAP) / count - TICKET_GAP) // 정수라야 옮긴 전표의 글자가 흐려지지 않는다
  const now = flow.hasAttribute('data-tight') ? TIGHT : { line: 0, end: 0 }
  const tickets = new Map<string, TicketSize>()
  for (const slip of flow.querySelectorAll<HTMLElement>('.kit-ticket')) {
    const id = slip.dataset.id!
    const seen = tickets.get(id) ?? { id, head: 0, lines: [], end: 0 }
    const head = slip.querySelector<HTMLElement>('.kit-ticket-head:not([data-again])')
    // 줄 목록의 위아래 여백 8은 머리에 얹는다
    if (head) seen.head = head.offsetHeight + 8
    tickets.set(id, { ...seen, lines: [...seen.lines, ...[...slip.querySelectorAll<HTMLElement>('.kit-ticket-lines > li')].map((line) => line.offsetHeight + now.line)], end: seen.end || (slip.querySelector<HTMLElement>('.kit-ticket-end')?.offsetHeight ?? -now.end) + now.end })
  }
  const loose = [...tickets.values()]
  const close = loose.map((ticket) => ({ ...ticket, lines: ticket.lines.map((line) => line - TIGHT.line), end: ticket.end - TIGHT.end }))
  const fill = ({ tight, high, homes }: Pick<Kept, 'tight' | 'high'> & { homes?: Kept['homes'] }) => packTickets({ tickets: tight ? close : loose, height: high, gap: TICKET_GAP, again: AGAIN, homes })
  const over = (parts: TicketPart[]) => parts.some((part) => part.col >= count)
  const columns = (parts: TicketPart[]) => Math.max(0, ...parts.map((part) => part.col))
  const homesOf = (parts: TicketPart[]) => parts.filter((part) => part.part === 0).map((part) => [part.id, part.home] as const)

  const full = flow.clientHeight - TICKET_GAP * 2
  const key = `${view}|${full}|${count}`
  if (kept?.key === key) {
    const parts = fill(kept)
    // 옆으로 넘치기 시작하면 한 번은 다시 채운다 — "오른쪽에 2장" 버튼이 끝 열의 완료 버튼을 덮는다
    if (!over(parts) || kept.high < full) {
      const same = parts.every((part) => part.part > 0 || (kept.homes.get(part.id) ?? part.home) === part.home)
      return { parts, wide, kept: { ...kept, homes: new Map([...(same ? kept.homes : []), ...homesOf(parts)]) } }
    }
  }
  const made = ({ tight, high }: Pick<Kept, 'tight' | 'high'>) => {
    const parts = fill({ tight, high })
    return { parts, wide, kept: { key, tight, high, homes: new Map(homesOf(parts)) } }
  }
  const first = made({ tight: false, high: full })
  if (!over(first.parts)) return first
  // 다 안 보이면 줄과 완료 버튼을 조금 조여 본다. 그래도 넘치면 바닥을 비우고 옆으로 넘긴다
  const second = made({ tight: true, high: full })
  if (!over(second.parts)) return second
  const [wideOne, slimOne] = [made({ tight: false, high: full - 56 }), made({ tight: true, high: full - 56 })]
  return columns(slimOne.parts) < columns(wideOne.parts) ? slimOne : wideOne
}

export const TicketsBoard = ({
  label,
  tickets,
  rail,
  onLine,
  onDone,
  onRecall,
  doneText = '완료',
  holdText = '기다리는 중',
  recallText = '되부르기',
  doneKey,
  moreText = ({ side, count, late }) => `${side === 'before' ? '왼쪽' : '오른쪽'}에 ${count}장${late ? `, ${late.wait} 지남` : ' 더'}`,
  view = '',
  none,
  result,
  boardRef,
}: TicketsBoardProps) => {
  const flowRef = useRef<HTMLDivElement>(null)
  const [packed, setPacked] = useState<Packed | null>(null)
  const kept = useRef<Kept | null>(null)
  /** 지금 그려져 있는 자리와 마지막으로 전표가 옮겨 간 때 */
  const shown = useRef<Packed | null>(null)
  const moved = useRef<number | null>(null)
  const [out, setOut] = useState<{ before: string[]; after: string[] }>({ before: [], after: [] })

  const look = () => {
    const flow = flowRef.current
    if (!flow) return null
    const next = packBoard({ flow, kept: kept.current, view })
    const old = shown.current
    // 붙박은 자리가 이어질 때만 옮겨 가는 것으로 보인다 — 거르기나 창 크기가 바뀌면 바로 새 자리에 선다
    const goesOn = next !== null && old !== null && kept.current?.key === next.kept.key && kept.current.high === next.kept.high
    kept.current = next?.kept ?? null
    if (JSON.stringify([old?.parts, old?.wide, old?.tight]) !== JSON.stringify([next?.parts, next?.wide, next?.kept.tight])) {
      const spot = (parts: TicketPart[], id: string) => parts.filter((part) => part.id === id).map((part) => `${part.col} ${part.top}`).join()
      const stay = goesOn ? [...new Set(old.parts.map((part) => part.id))] : []
      if (next && stay.some((id) => spot(next.parts, id) && spot(next.parts, id) !== spot(old!.parts, id))) moved.current = performance.now()
      shown.current = next && { parts: next.parts, wide: next.wide, tight: next.kept.tight, stay }
      setPacked(shown.current)
    }
    const outside = next ? ticketsOutside({ parts: next.parts, width: next.wide + TICKET_GAP, left: flow.scrollLeft, view: flow.clientWidth }) : { before: [], after: [] }
    setOut((old) => (String(old.before) === String(outside.before) && String(old.after) === String(outside.after) ? old : outside))
    return next && { ...next, outside }
  }
  const latest = useRef(look)
  useLayoutEffect(function 전표채우기() {
    latest.current = look
    look()
  })
  useEffect(function 크기와넘김지켜보기() {
    const flow = flowRef.current
    if (!flow) return
    const again = () => void latest.current()
    flow.addEventListener('scroll', again, { passive: true })
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(again)
    watch?.observe(flow)
    // 글꼴이 늦게 오면 줄 높이가 바뀐다
    void document.fonts?.ready.then(again)
    return () => {
      flow.removeEventListener('scroll', again)
      watch?.disconnect()
    }
  }, [])
  useImperativeHandle(boardRef, () => ({
    show: (id) => {
      const now = latest.current()
      const part = now?.parts.find((one) => one.id === id)
      if (!now || !part || ![...now.outside.before, ...now.outside.after].includes(id)) return false
      flowRef.current!.scrollLeft = part.col * (now.wide + TICKET_GAP)
      return true
    },
  }))

  /** 보이는 열 수만큼 넘긴다 — 열이 반쯤 걸치지 않게. 손으로 눌렀으면 초점을 놓는다: 이어서 친 Enter가 완료 쇠이지 한 번 더 넘기기가 아니다 */
  const flip = ({ side, button }: { side: 'before' | 'after'; button: HTMLElement | null }) => {
    const flow = flowRef.current
    if (!flow) return
    const column = (packed?.wide ?? flow.clientWidth) + TICKET_GAP
    flow.scrollBy({ left: (side === 'before' ? -1 : 1) * Math.max(1, Math.floor(flow.clientWidth / column)) * column })
    button?.blur()
  }

  const whole = (ticket: Ticket): TicketPart => ({ id: ticket.id, part: 0, of: 1, from: 0, to: ticket.lines.length, last: true, home: 0, col: 0, top: 0, height: 0 })
  const slips = tickets.flatMap((ticket) => {
    const parts = packed?.parts.filter((part) => part.id === ticket.id) ?? []
    // 새로 온 전표나 줄 수가 바뀐 전표는 한 번 통째로 그려서 잰다
    return (parts.at(-1)?.to === ticket.lines.length ? parts : [whole(ticket)]).map((part) => ({ ticket, part }))
  })
  const more = (['before', 'after'] as const).filter((side) => out[side].length > 0)
  /** 전표가 옮겨 간 뒤 400ms는 누름을 받지 않는다 — 두 번째 누름이 그 자리로 온 다른 전표에 닿는다 */
  const tap = (run: () => void) => pressAllowed({ last: moved.current, now: performance.now() }) && run()

  return (
    <section className="kit-desk-board" data-layout="tickets" aria-label={label}>
      {rail && <div className="kit-ticket-rail">{rail}</div>}
      <div className="kit-tickets-box">
        <p className="kit-sr" role="status">
          {result}
        </p>
        {tickets.length === 0 && <p className="kit-desk-board-none">{none}</p>}
        <div ref={flowRef} className="kit-tickets" data-packed={packed ? true : undefined} data-tight={packed?.tight || undefined} style={vars({ '--kit-ticket-wide': packed ? `${packed.wide}px` : undefined })}>
          {slips.map(({ ticket, part }) => {
            const gone = ticket.state === 'done'
            const page = part.of > 1 ? `${part.part + 1}/${part.of}` : null
            return (
              <article
                key={`${ticket.id}-${part.part}`}
                className="kit-ticket"
                data-id={ticket.id}
                data-state={ticket.state}
                data-cut={!part.last || undefined}
                data-stay={packed?.stay.includes(ticket.id) || undefined}
                aria-label={[ticket.no, ticket.where, page].filter(Boolean).join(' ')}
                style={packed ? vars({ '--kit-col': part.col, '--kit-top': `${part.top}px` }) : undefined}
              >
                {/* 잘린 전표는 쪽마다 같은 크기로 번호·자리·몇째 쪽인지 — 이어진 쪽만 보고도 누구 것인지 안다 */}
                <header className="kit-ticket-head" data-page={page ? '' : undefined} data-again={part.part > 0 || undefined}>
                  <b className="kit-ticket-no">{ticket.no}</b> <span className="kit-ticket-where">{ticket.where}</span>
                  {page && <b className="kit-ticket-page">{page}</b>}
                  {part.part === 0 && <span className="kit-ticket-wait">{ticket.wait}</span>}
                  {part.part === 0 && ticket.note && <p className="kit-ticket-note">{ticket.note}</p>}
                </header>
                <ul className="kit-ticket-lines">
                  {ticket.lines.slice(part.from, part.to).map((line, at) => (
                    <li key={part.from + at}>
                      <button type="button" className="kit-ticket-line" aria-pressed={line.done ?? false} disabled={gone} onClick={() => tap(() => onLine({ id: ticket.id, index: part.from + at }))}>
                        <b>{line.qty}</b>
                        <span>
                          {line.name}
                          {line.change && <small data-skip={line.skip || undefined}>{line.change}</small>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {part.last && (
                  <div className="kit-ticket-end">
                    <button type="button" className={ticket.first && !gone ? 'kit-button' : 'kit-button kit-button-outline'} disabled={ticket.state === 'hold'} onPointerDown={byHand} onBlur={byKey} onClick={() => tap(() => (gone ? onRecall(ticket.id) : onDone(ticket.id)))}>
                      <span className="kit-sr">{ticket.no} </span>
                      {gone ? recallText : ticket.state === 'hold' ? holdText : doneText}
                      {ticket.first && !gone && doneKey}
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
        {more.map((side) => {
          const late = tickets.find((ticket) => ticket.state === 'late' && out[side].includes(ticket.id))
          return (
            <button key={side} type="button" className="kit-tickets-more" data-side={side} data-late={late ? true : undefined} onClick={(event) => flip({ side, button: event.detail > 0 ? event.currentTarget : null })}>
              {moreText({ side, count: out[side].length, late })}
            </button>
          )
        })}
      </div>
    </section>
  )
}
