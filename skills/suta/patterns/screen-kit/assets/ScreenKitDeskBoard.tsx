/* 업무 화면의 판 — screen-kit-desk-board.css의 React 래퍼 다섯 꼴(LanesBoard · StagesBoard · TicketsBoard · QueueBoard · CaseBoard).
 * 자리(SeatsBoard)·날짜 막대(SpanBoard)·경로(RouteBoard)는 ScreenKitDeskBoardMap.tsx, 바깥 틀·되돌리기·처리 버튼은 ScreenKitDeskFrame.tsx.
 * 마크업·접근성·끌기만 갖는다. 줄의 상태와 처리는 쓰는 쪽이 useUndo로 갖고, 셈은 deskBoard.ts가 한다. */
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react'
import { axisRatio, clashOf, clockOf, hourMarks, openGaps, placeSpans, snapTo } from './deskBoard'
import type { AxisMark } from './deskBoard'
import { useFollow, useShowNow, vars } from './ScreenKitDeskFrame'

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
  state: 'done' | 'now' | 'booked' | 'late' | 'shut' | 'want'
  /** 부르는 번호가 먼저 */
  code?: string
  what?: string
  /** 셋째 줄 — 없으면 시작–끝 */
  when?: string
  /** 약속을 넘겼을 때의 말 — "25분 넘김" */
  late?: string
  movable?: boolean
  /** want인데 겹칠 때 */
  clash?: boolean
  /** 찾기·거르기에 걸리지 않은 것 — 자리는 남기고 옅어진다(빼면 빈 때로 읽힌다) */
  quiet?: boolean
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
  /** 빈 때 — least(분)보다 길면 글로 말한다. need가 있으면 그만큼 들어가는 곳만 누를 수 있다 */
  gaps?: { least: number; text: (minutes: number) => string; need?: number; /** 누를 수 있는 빈 때의 말 — 들어가는 첫 시각을 받는다 */ placeText?: (start: number) => string; onPlace?: (to: { lane: string; start: number }) => void }
  /** 방금 처리한 것 — 이것 하나만 움직인다 */
  fresh?: string | null
  tabsLabel?: string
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
  stateText = { done: '끝남', now: '안에 있음', booked: '약속' },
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
    return { clash: clashOf({ items: items.filter((one) => one.lane === toLane && one.state !== 'done'), start, end, ignore: item.id }), past: now !== undefined && start < now }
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
  useShowNow({ ref: boxRef, at: rows ? nowAt : undefined, axis })

  return (
    <section
      ref={boxRef}
      className="kit-board"
      data-layout="lanes"
      data-axis={rows ? 'rows' : undefined}
      aria-label={label}
      style={vars({ '--kit-lanes': lanes.length, '--kit-board-hours': (to - from) / 60, '--kit-board-now': nowAt })}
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
          const mine = items.filter((item) => item.lane === one.id).sort((a, b) => a.start - b.start)
          const placed = new Map(placeSpans({ items: mine.filter((item) => item.state !== 'want'), from, to }).map((spot) => [spot.id, spot]))
          const open = gaps ? openGaps({ items: mine, from: Math.max(from, now ?? from), to, least: gaps.least }) : []
          return (
            <div key={one.id} className="kit-lane" data-shown={one.id === lane || undefined} role="group" aria-label={`${one.no}${typeof one.name === 'string' ? ` ${one.name}` : ''}`} style={vars({ '--kit-lane-no': laneAt })}>
              <div className="kit-lane-head">
                <p className="kit-lane-name" data-free={one.free || undefined}>
                  <b>{one.no}</b>
                  {one.name && <span>{one.name}</span>}
                  {one.until && <span>{one.until}</span>}
                </p>
                {one.facts && (
                  <dl className="kit-lane-who">
                    {one.facts.map(([term, value]) => (
                      <div key={term}>
                        <dt>{term}</dt>
                        <dd data-none={value === null || undefined}>{value ?? '없음'}</dd>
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
                    const start = Math.ceil(gap.start / step) * step
                    const place = vars({ '--kit-at': ratio(gap.start), '--kit-size': ratio(gap.end) - ratio(gap.start) })
                    if (gaps.need !== undefined && gaps.onPlace && start + gaps.need <= gap.end)
                      return (
                        <button key={`gap-${gap.start}`} type="button" className="kit-lane-gap" style={place} onClick={() => gaps.onPlace!({ lane: one.id, start })}>
                          <span>{gaps.placeText?.(start) ?? gaps.text(gap.end - gap.start)}</span>
                        </button>
                      )
                    return (
                      <span key={`gap-${gap.start}`} className="kit-lane-gap" style={place}>
                        <span>{gaps.text(gap.end - gap.start)}</span>
                      </span>
                    )
                  })}
                {mine.map((item) => {
                  const spot = placed.get(item.id)
                  const style = vars({
                    '--kit-at': spot?.offset ?? ratio(item.start),
                    '--kit-size': spot?.size ?? ratio(item.end) - ratio(item.start),
                    '--kit-track': spot && spot.tracks > 1 ? spot.track : undefined,
                    '--kit-tracks': spot && spot.tracks > 1 ? spot.tracks : undefined,
                  })
                  const when = item.when ?? `${format(item.start)}–${format(item.end)}`
                  const inner = (
                    <span className="kit-lane-in">
                      {item.code && <b className="kit-lane-code">{item.code}</b>}{' '}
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
        {now !== undefined && now > from && now < to && <span className="kit-lanes-now" aria-hidden="true" />}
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
  noneText?: string
  countUnit?: string
  fresh?: string | null
}

export const StagesBoard = ({ label, stages, picked, onPick, onStep, onFold, noneText = '없음', countUnit = '건', fresh }: StagesBoardProps) => {
  const boxRef = useRef<HTMLElement>(null)
  useFollow({ ref: boxRef, current: picked })
  return (
    <section ref={boxRef} className="kit-board" data-layout="stages" aria-label={label}>
      {stages.map((stage) => {
        const total = stage.total ?? stage.cards.length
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
                {stage.cards.map((card) => (
                  <li key={card.id}>
                    <button
                      type="button"
                      className="kit-stage-card"
                      data-id={card.id}
                      data-over={card.over || undefined}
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
  /** first 지금 할 전표(채운 버튼) · late 정한 시간을 넘긴 전표(머리 빨강) · done 막 끝낸 전표(되부르기). 나머지는 비운다 */
  state?: 'late' | 'done'
  first?: boolean
  lines: TicketItem[]
}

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
  /** 채운 버튼 안의 쇠 */
  doneKey?: ReactNode
  /** 오른쪽 밖에 있는 전표 수 */
  moreText?: (count: number) => string
  /** 열린 전표가 없을 때 — 옆 띠(되부르기)는 남는다 */
  none?: ReactNode
  /** 방금 한 일 — 화면에는 전표가 물러난 것으로 보이므로 낭독으로만 알린다 */
  result?: string | null
}

export const TicketsBoard = ({ label, tickets, rail, onLine, onDone, onRecall, doneText = '완료', recallText = '되부르기', doneKey, moreText = (count) => `오른쪽에 ${count}장 더`, none, result }: TicketsBoardProps) => {
  const flowRef = useRef<HTMLDivElement>(null)
  const [hidden, setHidden] = useState(0)

  // 열이 창 밖으로 흐르면 전표가 잘린 줄도 모른다 — 오른쪽 밖의 수를 센다
  useEffect(
    function 밖의전표세기() {
      const flow = flowRef.current
      if (!flow) return
      const count = () => {
        const edge = flow.getBoundingClientRect().right
        setHidden([...flow.children].filter((one) => one.getBoundingClientRect().left >= edge - 24).length)
      }
      count()
      flow.addEventListener('scroll', count, { passive: true })
      const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(count)
      watch?.observe(flow)
      return () => {
        flow.removeEventListener('scroll', count)
        watch?.disconnect()
      }
    },
    [tickets],
  )

  return (
    <section className="kit-board" data-layout="tickets" aria-label={label}>
      {rail && <div className="kit-ticket-rail">{rail}</div>}
      <div className="kit-tickets-box">
        <p className="kit-sr" role="status">
          {result}
        </p>
        {tickets.length === 0 && <p className="kit-queue-none">{none}</p>}
        <div ref={flowRef} className="kit-tickets">
          {tickets.map((ticket) => {
            const gone = ticket.state === 'done'
            return (
              <article key={ticket.id} className="kit-ticket" data-state={ticket.state} aria-label={`${ticket.no} ${ticket.where}`}>
                <header className="kit-ticket-head">
                  <b className="kit-ticket-no">{ticket.no}</b>
                  <span className="kit-ticket-where">{ticket.where}</span>
                  <span className="kit-ticket-wait">{ticket.wait}</span>
                  {ticket.note && <p className="kit-ticket-note">{ticket.note}</p>}
                </header>
                <ul className="kit-ticket-lines">
                  {ticket.lines.map((line, index) => (
                    <li key={index}>
                      <button type="button" className="kit-ticket-line" aria-pressed={line.done ?? false} disabled={gone} onClick={() => onLine({ id: ticket.id, index })}>
                        <b>{line.qty}</b>
                        <span>
                          {line.name}
                          {line.change && <small>{line.change}</small>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="kit-ticket-end">
                  <button
                    type="button"
                    className={ticket.first && !gone ? 'kit-button' : 'kit-button kit-button-outline'}
                    onClick={() => (gone ? onRecall(ticket.id) : onDone(ticket.id))}
                  >
                    <span className="kit-sr">{ticket.no} </span>
                    {gone ? recallText : doneText}
                    {ticket.first && !gone && doneKey}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
        {hidden > 0 && (
          <button type="button" className="kit-tickets-more" onClick={() => flowRef.current?.scrollBy({ left: flowRef.current.clientWidth })}>
            {moreText(hidden)}
          </button>
        )}
      </div>
    </section>
  )
}

/* ---------------- queue — 급한 차례 줄 | 펼친 첫 건 ---------------- */

export type QueueItem = { id: string; wait: ReactNode; /** 아래 줄 — "약속 10:00" */ waitSub?: ReactNode; what: ReactNode; why: ReactNode; over?: boolean }

type QueueBoardProps = {
  label: string
  listLabel: string
  groups: { key: string; title: ReactNode; end?: ReactNode; items: QueueItem[] }[]
  current?: string | null
  onPick: (id: string) => void
  /** 새로 온 것 — 줄을 밀지 않고 띠로 모인다 */
  arrived?: { text: string; onShow: () => void } | null
  none?: ReactNode
  fresh?: string | null
  /** 펼친 건 — QueueHead · Talk · ReplyBox */
  children?: ReactNode
  openLabel?: string
  /** 좁은 화면에서 보이는 쪽 — 줄을 누르면 'open', back을 누르면 'list'. 없으면 줄 아래에 이어 보인다 */
  view?: 'list' | 'open'
  back?: ReactNode
}

export const QueueBoard = ({ label, listLabel, groups, current, onPick, arrived, none, fresh, children, openLabel, view, back }: QueueBoardProps) => {
  const listRef = useRef<HTMLDivElement>(null)
  useFollow({ ref: listRef, current })
  return (
    <section className="kit-board" data-layout="queue" data-view={view} aria-label={label}>
      <div ref={listRef} className="kit-queue-list" role="group" aria-label={listLabel}>
        {arrived && (
          <button type="button" className="kit-queue-new" onClick={arrived.onShow}>
            {arrived.text}
          </button>
        )}
        {groups.map((group) => (
          <section key={group.key} aria-label={typeof group.title === 'string' ? group.title : undefined}>
            <h2 className="kit-queue-group">
              <span>{group.title}</span>
              <span>{group.end ?? group.items.length}</span>
            </h2>
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                className="kit-queue-row"
                data-id={item.id}
                data-over={item.over || undefined}
                data-fresh={fresh === item.id || undefined}
                data-hotkey-through={current === item.id || undefined}
                aria-current={current === item.id ? 'true' : undefined}
                onClick={() => onPick(item.id)}
              >
                <span className="kit-queue-wait">
                  {item.wait}
                  {item.waitSub && <small>{item.waitSub}</small>}
                </span>
                <span style={{ minInlineSize: 0 }}>
                  <span className="kit-queue-what">{item.what}</span>
                  <span className="kit-queue-why">{item.why}</span>
                </span>
              </button>
            ))}
          </section>
        ))}
        {groups.length === 0 && <p className="kit-queue-none">{none}</p>}
      </div>
      {children && (
        <article className="kit-queue-open" aria-label={openLabel}>
          {back && <div className="kit-queue-back">{back}</div>}
          {children}
        </article>
      )}
    </section>
  )
}

export const QueueHead = ({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) => (
  <header className="kit-queue-head">
    <div>
      <h2 className="kit-queue-title">{title}</h2>
      {sub && <p className="kit-queue-sub">{sub}</p>}
    </div>
    {children}
  </header>
)

export type TalkLine = { id: string; from: 'them' | 'us' | 'note'; who: string; when: string; text: ReactNode; /** 사진·파일 */ file?: ReactNode }

/** 주고받은 말 — 열면 마지막 말이 보인다(답할 말은 늘 끝에 있다) */
export const Talk = ({ lines, label }: { lines: TalkLine[]; label: string }) => {
  const listRef = useRef<HTMLOListElement>(null)
  const last = lines[lines.length - 1]?.id
  const first = lines[0]?.when + lines[0]?.who
  useEffect(
    function 마지막말보이기() {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
    },
    [last, first],
  )
  return (
    <ol ref={listRef} className="kit-talk" aria-label={label} tabIndex={0}>
      {lines.map((line) => (
        <li key={line.id} data-from={line.from}>
          <small>
            {line.who} {line.when}
          </small>
          <p>{line.text}</p>
          {line.file && <div className="kit-talk-file">{line.file}</div>}
        </li>
      ))}
    </ol>
  )
}

type ReplyBoxProps = { label: string; value: string; onChange: (value: string) => void; placeholder?: string; onSend: () => void; /** 자주 쓰는 답 — 입력칸 위 */ quick?: ReactNode; /** 보내기 버튼 — 오른쪽 끝에 채운 것 하나 */ children: ReactNode; inputRef?: RefObject<HTMLTextAreaElement | null> }

/** 답장 칸 — 늘 바닥. quick에 자주 쓰는 답, children에 보내기 버튼(type="submit"). Ctrl+Enter로도 보낸다 */
export const ReplyBox = ({ label, value, onChange, placeholder, onSend, quick, children, inputRef }: ReplyBoxProps) => (
  <form
    className="kit-reply"
    onSubmit={(event: FormEvent) => {
      event.preventDefault()
      onSend()
    }}
  >
    {quick && <div className="kit-reply-quick">{quick}</div>}
    <textarea
      ref={inputRef}
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.repeat || event.nativeEvent.isComposing) return
        event.preventDefault()
        onSend()
      }}
    />
    <div className="kit-reply-acts">{children}</div>
  </form>
)

/* ---------------- case — 줄 | 본문 | 사실과 처리 ---------------- */

type CaseBoardProps = {
  label: string
  /** 줄 — SideBlock과 DeskLine으로 */
  list: ReactNode
  listLabel: string
  /** 본문 — .kit-paper 종이와 .kit-case-lines 표 */
  children: ReactNode
  bodyLabel: string
  /** 사실과 처리(DeskFacts · DeskActions) */
  side: ReactNode
  sideLabel: string
  /** 좁은 화면에서 보이는 쪽 — 줄을 누르면 'case', 돌아가기를 누르면 'list' */
  view?: 'list' | 'case'
  back?: ReactNode
  current?: string | null
}

export const CaseBoard = ({ label, list, listLabel, children, bodyLabel, side, sideLabel, view = 'case', back, current }: CaseBoardProps) => {
  const listRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLElement>(null)
  useFollow({ ref: listRef, current })
  // 다음 건은 맨 위부터 읽는다
  useEffect(
    function 본문맨위로() {
      if (bodyRef.current) bodyRef.current.scrollTop = 0
    },
    [current],
  )
  return (
    <section className="kit-board" data-layout="case" data-view={view} aria-label={label}>
      <div ref={listRef} className="kit-case-list" role="group" aria-label={listLabel}>
        {list}
      </div>
      <article ref={bodyRef} className="kit-case-body" aria-label={bodyLabel} tabIndex={0}>
        {back && <div className="kit-case-back">{back}</div>}
        {children}
      </article>
      <div className="kit-case-side" role="group" aria-label={sideLabel}>
        {side}
      </div>
    </section>
  )
}
