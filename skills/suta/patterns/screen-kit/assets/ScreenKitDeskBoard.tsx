/* 업무 화면의 판 — screen-kit-desk-board.css의 React 래퍼 세 꼴(LanesBoard · StagesBoard · TicketsBoard).
 * 줄과 한 건(QueueBoard · CaseBoard)은 ScreenKitDeskBoardList.tsx, 자리·날짜 막대·경로(SeatsBoard · SpanBoard · RouteBoard)는 ScreenKitDeskBoardMap.tsx, 바깥 틀·되돌리기·처리 버튼은 ScreenKitDeskFrame.tsx.
 * 마크업·접근성·끌기만 갖는다. 줄의 상태와 처리는 쓰는 쪽이 useUndo로 갖고, 셈은 deskBoard.ts가 한다. */
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode, Ref } from 'react'
import { axisRatio, clashOf, clockOf, growOpen, hourMarks, openGaps, packTickets, placeSpans, sayGaps, snapTo, ticketsOutside } from './deskBoard'
import type { AxisMark, TicketPart, TicketSize } from './deskBoard'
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
  const rows = axis === 'rows'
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
              <div className="kit-lane-head">
                <p className="kit-lane-name" data-free={one.free || undefined}>
                  <b>{one.no}</b>
                  {one.name && <span data-kind="">{one.name}</span>}
                  {one.until && <span>{one.until}</span>}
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
                        <button key={`gap-${gap.start}`} type="button" {...shared} aria-label={`${one.no} ${gaps.placeText?.(place) ?? format(place)}, ${length}`} onClick={() => gaps.onPlace!({ lane: one.id, start: place })}>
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
                  const style = vars({
                    '--kit-due': missed,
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
                  const shared = { className: 'kit-lane-item', 'data-id': item.id, 'data-state': item.state, 'data-clash': item.clash || undefined, 'data-fresh': fresh === item.id || undefined, style }
                  if (!onPick || item.state === 'shut' || item.state === 'want')
                    return (
                      <div key={item.id} {...shared}>
                        {inner}
                      </div>
                    )
                  return (
                    <button
                      key={item.id}
                      type="button"
                      {...shared}
                      data-movable={(item.movable && onMove !== undefined) || undefined}
                      data-dragging={drag?.id === item.id || undefined}
                      data-quiet={item.quiet || undefined}
                      data-hotkey-through={picked === item.id || undefined}
                      aria-pressed={picked === item.id}
                      aria-label={[item.code, item.late ?? item.what, when, item.late && item.what, stateText[item.state]].filter(Boolean).join(' ')}
                      onClick={() => {
                        if (!justDragged.current) onPick(item.id)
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

/* ---------------- tickets — 전표가 열로 흐른다 ---------------- */

export type TicketItem = { name: string; qty: number; done?: boolean; /** 바꿀 말 — "− 파 빼고"·"+ 치즈" */ change?: string }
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
  /** 다음 열로 이어진 전표의 머리 — 번호 뒤에 붙는다 */
  againText?: string
  /** 열린 전표가 없을 때 — 옆 띠(되부르기)는 남는다 */
  none?: ReactNode
  /** 방금 한 일 — 화면에는 전표가 물러난 것으로 보이므로 낭독으로만 알린다 */
  result?: string | null
  boardRef?: Ref<TicketsHandle>
}

type Packed = { parts: TicketPart[]; wide: number; high: number }

const TICKET_GAP = 12
const AGAIN = 32

/** 판 안의 전표를 재서 열에 채운다 — 전표마다 높이가 달라 그려 봐야 안다. 열의 폭은 채우기 전후가 같으므로 한 번에 멎는다 */
const packBoard = (flow: HTMLElement): Packed | null => {
  const look = getComputedStyle(flow)
  // 좁은 화면은 전표가 아래로 흐른다(CSS columns) — 채우는 폭에서만 1
  if (look.getPropertyValue('--_pack').trim() !== '1' || flow.clientHeight === 0) return null
  const least = parseFloat(look.getPropertyValue('--kit-ticket')) || 256
  const room = flow.clientWidth - TICKET_GAP * 2
  const count = Math.max(1, Math.floor((room + TICKET_GAP) / (least + TICKET_GAP)))
  const wide = (room + TICKET_GAP) / count - TICKET_GAP
  const tickets = new Map<string, TicketSize>()
  for (const slip of flow.querySelectorAll<HTMLElement>('.kit-ticket')) {
    const id = slip.dataset.id!
    const seen = tickets.get(id) ?? { id, head: 0, lines: [], end: 0 }
    const head = slip.querySelector<HTMLElement>('.kit-ticket-head:not([data-again])')
    // 줄 목록의 위아래 여백 8은 머리에 얹는다
    if (head) seen.head = head.offsetHeight + 8
    tickets.set(id, { ...seen, lines: [...seen.lines, ...[...slip.querySelectorAll<HTMLElement>('.kit-ticket-lines > li')].map((line) => line.offsetHeight)], end: seen.end || (slip.querySelector<HTMLElement>('.kit-ticket-end')?.offsetHeight ?? 0) })
  }
  const fill = (high: number) => ({ parts: packTickets({ tickets: [...tickets.values()], height: high, gap: TICKET_GAP, again: AGAIN + 8 }), wide, high })
  const full = fill(flow.clientHeight - TICKET_GAP * 2)
  // 넘치면 "왼쪽에 2장"이 전표를 덮지 않게 바닥을 비운다
  return Math.max(-1, ...full.parts.map((part) => part.col)) >= count ? fill(full.high - 56) : full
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
  againText = '이어서',
  none,
  result,
  boardRef,
}: TicketsBoardProps) => {
  const flowRef = useRef<HTMLDivElement>(null)
  const [packed, setPacked] = useState<Packed | null>(null)
  const [out, setOut] = useState<{ before: string[]; after: string[] }>({ before: [], after: [] })

  const look = () => {
    const flow = flowRef.current
    if (!flow) return null
    const next = packBoard(flow)
    setPacked((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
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

  const whole = (ticket: Ticket): TicketPart => ({ id: ticket.id, part: 0, from: 0, to: ticket.lines.length, last: true, col: 0, top: 0, height: 0 })
  const slips = tickets.flatMap((ticket) => {
    const parts = packed?.parts.filter((part) => part.id === ticket.id) ?? []
    // 새로 온 전표나 줄 수가 바뀐 전표는 한 번 통째로 그려서 잰다
    return (parts.at(-1)?.to === ticket.lines.length ? parts : [whole(ticket)]).map((part) => ({ ticket, part }))
  })
  const more = (['before', 'after'] as const).filter((side) => out[side].length > 0)

  return (
    <section className="kit-desk-board" data-layout="tickets" aria-label={label}>
      {rail && <div className="kit-ticket-rail">{rail}</div>}
      <div className="kit-tickets-box">
        <p className="kit-sr" role="status">
          {result}
        </p>
        {tickets.length === 0 && <p className="kit-desk-board-none">{none}</p>}
        <div ref={flowRef} className="kit-tickets" data-packed={packed ? true : undefined} style={vars({ '--kit-ticket-wide': packed ? `${packed.wide}px` : undefined })}>
          {slips.map(({ ticket, part }) => {
            const gone = ticket.state === 'done'
            return (
              <article
                key={`${ticket.id}-${part.part}`}
                className="kit-ticket"
                data-id={ticket.id}
                data-state={ticket.state}
                data-cut={!part.last || undefined}
                aria-label={`${ticket.no} ${part.part > 0 ? againText : ticket.where}`}
                style={packed ? vars({ '--kit-col': part.col, '--kit-top': `${part.top}px` }) : undefined}
              >
                {part.part > 0 ? (
                  <header className="kit-ticket-head" data-again>
                    <b>{ticket.no}</b> {againText}
                  </header>
                ) : (
                  <header className="kit-ticket-head">
                    <b className="kit-ticket-no">{ticket.no}</b>
                    <span className="kit-ticket-where">{ticket.where}</span>
                    <span className="kit-ticket-wait">{ticket.wait}</span>
                    {ticket.note && <p className="kit-ticket-note">{ticket.note}</p>}
                  </header>
                )}
                <ul className="kit-ticket-lines">
                  {ticket.lines.slice(part.from, part.to).map((line, at) => (
                    <li key={part.from + at}>
                      <button type="button" className="kit-ticket-line" aria-pressed={line.done ?? false} disabled={gone} onClick={() => onLine({ id: ticket.id, index: part.from + at })}>
                        <b>{line.qty}</b>
                        <span>
                          {line.name}
                          {line.change && <small>{line.change}</small>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {part.last && (
                  <div className="kit-ticket-end">
                    <button type="button" className={ticket.first && !gone ? 'kit-button' : 'kit-button kit-button-outline'} disabled={ticket.state === 'hold'} onClick={() => (gone ? onRecall(ticket.id) : onDone(ticket.id))}>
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
