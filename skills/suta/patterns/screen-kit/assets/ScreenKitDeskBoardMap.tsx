/* 업무 화면의 판 가운데 실물을 닮은 세 꼴 — screen-kit-desk-board-map.css의 React 래퍼(SeatsBoard · SpanBoard · RouteBoard).
 * 셈(예매 덩어리·추천 자리·막대·진행)은 deskBoard.ts, 바깥 틀과 처리 버튼은 ScreenKitDeskFrame.tsx. */
import { useRef } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { axisRatio, clockOf, hourMarks, routeProgress, seatMove, seatRange, seatRuns } from './deskBoard'
import type { DayMark, SeatRow, SupplyPart } from './deskBoard'
import { useFollow, useShowNow, vars } from './ScreenKitDeskFrame'

/* ---------------- seats — 자리 판 ---------------- */

type SeatsBoardProps = {
  label: string
  /** 무대·화면·입구 — 자리가 바라보는 쪽 */
  front?: ReactNode
  rows: SeatRow[]
  /** 이 자리를 가진 예매 — 없으면 빈자리이거나 막아 둔 자리 */
  holderOf: (seat: string) => string | undefined
  /** 덩어리에 적을 것 — 이름과 (넓으면) 아래에 붙일 수. in이면 이미 들어온 사람 */
  holder: (id: string) => { name: string; in?: boolean }
  /** 팔 수 없는 자리(shut)와 잡아 둔 자리(held) */
  stateOf?: (seat: string) => 'shut' | 'held' | undefined
  /** 지금 옮기는 예매 */
  mine?: string | null
  /** 앉힐 자리 — 점선 */
  want?: readonly string[]
  onSeat: (seat: string) => void
  onHolder?: (id: string) => void
  /** 자리가 아닌 것 — 출입구·기둥. row·col은 격자의 칸(0부터) */
  notes?: { row: number; col: number; span?: number; text: ReactNode }[]
  texts?: { free: string; held: string; shut: string; want: string }
}

/** 자리 판 — 화살표로 자리 사이를 옮겨 다니고 Enter·스페이스로 고른다. Tab은 판에 한 번만 멈춘다 */
export const SeatsBoard = ({
  label,
  front,
  rows,
  holderOf,
  holder,
  stateOf = () => undefined,
  mine,
  want = [],
  onSeat,
  onHolder,
  notes = [],
  texts = { free: '빈자리', held: '잡아 둔 자리', shut: '못 쓰는 자리', want: '앉힐 자리' },
}: SeatsBoardProps) => {
  const boxRef = useRef<HTMLDivElement>(null)
  const cols = Math.max(...rows.map((row) => row.seats.length))
  const runs = seatRuns({ rows, holderOf })
  const seats = rows.flatMap((row, rowAt) => row.seats.flatMap((seat, col) => (seat === null || holderOf(seat) ? [] : [{ seat, rowAt, col, no: seat.slice(row.name.length) }])))
  const home = want[0] ?? seats.find((one) => !stateOf(one.seat))?.seat ?? runs[0]?.seats[0]

  const elementOf = (seat: string) => boxRef.current?.querySelector<HTMLElement>(`[data-seats~="${CSS.escape(seat)}"]`)
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const here = (event.target as HTMLElement).closest<HTMLElement>('[data-seats]')
    if (!here || event.shiftKey || !event.key.startsWith('Arrow')) return
    event.preventDefault()
    const list = here.dataset.seats!.split(' ')
    let from = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? list[list.length - 1] : list[0]
    for (;;) {
      const next = seatMove({ rows, from, key: event.key })
      if (!next || next === from) return
      const element = elementOf(next)
      if (element && element !== here) {
        boxRef.current?.querySelectorAll('[data-seats]').forEach((one) => one.setAttribute('tabindex', '-1'))
        element.setAttribute('tabindex', '0')
        element.focus()
        return
      }
      from = next
    }
  }

  return (
    <section className="kit-board" data-layout="seats" aria-label={label} style={vars({ '--kit-seat-cols': cols, '--kit-seat-rows': rows.length })}>
      {front && <p className="kit-seats-stage">{front}</p>}
      <div ref={boxRef} className="kit-seats" role="group" aria-label={label} onKeyDown={onKeyDown}>
        {rows.map((row, at) =>
          row.name ? (
            <span key={`${row.name}-${at}`} className="kit-seat-row" aria-hidden="true" style={vars({ '--kit-row': at + 1, '--kit-col': 1 })}>
              {row.name}
            </span>
          ) : null,
        )}
        {seats.map(({ seat, rowAt, col, no }) => {
          const wanted = want.includes(seat)
          const state = wanted ? 'want' : (stateOf(seat) ?? 'free')
          const place = vars({ '--kit-row': rowAt + 1, '--kit-col': col + 2 })
          if (state === 'shut') return <span key={seat} className="kit-seat" data-state="shut" role="img" aria-label={`${rows[rowAt].name} ${no} ${texts.shut}`} style={place} />
          return (
            <button
              key={seat}
              type="button"
              className="kit-seat"
              data-seats={seat}
              data-state={state}
              data-hotkey-through={wanted || undefined}
              aria-pressed={wanted}
              aria-label={`${rows[rowAt].name} ${no} ${wanted ? texts.want : state === 'held' ? texts.held : texts.free}`}
              tabIndex={seat === home ? 0 : -1}
              style={place}
              onClick={() => onSeat(seat)}
            >
              {no}
            </button>
          )
        })}
        {runs.map((run) => {
          const who = holder(run.holder)
          const count = runs.filter((one) => one.holder === run.holder).reduce((sum, one) => sum + one.seats.length, 0)
          return (
            <button
              key={`${run.holder}-${run.seats[0]}`}
              type="button"
              className="kit-seat-run"
              data-seats={run.seats.join(' ')}
              data-mine={mine === run.holder || undefined}
              data-in={who.in || undefined}
              data-one={run.colSpan === 1 || undefined}
              aria-label={`${who.name}${run.lead && run.seats.length > 1 ? ` ${count}` : ''}, ${seatRange({ rows, seats: run.seats })}`}
              title={who.name}
              tabIndex={run.seats[0] === home ? 0 : -1}
              style={vars({ '--kit-row': run.row + 1, '--kit-col': run.col + 2, '--kit-span': run.colSpan, '--kit-tall': run.rowSpan })}
              onClick={() => onHolder?.(run.holder)}
            >
              <b>{who.name}</b> {run.lead && run.seats.length > 1 && count}
            </button>
          )
        })}
        {notes.map((note) => (
          <span key={`${note.row}-${note.col}`} className="kit-seats-note" style={vars({ '--kit-row': note.row + 1, '--kit-col': note.col + 2, '--kit-span': note.span })}>
            {note.text}
          </span>
        ))}
      </div>
    </section>
  )
}

/* ---------------- span — 줄마다 같은 날짜 축 ---------------- */

/** 쉬는 날의 옅은 면 — 모든 줄이 함께 쓰는 배경 한 장 */
const shutDays = (days: readonly DayMark[]) => {
  const stops = days.flatMap((day, index) => {
    if (!day.closed) return []
    const [start, end] = [index, index + 1].map((at) => `${((at / days.length) * 100).toFixed(3)}%`)
    return [`transparent ${start}`, `var(--_past) ${start} ${end}`, `transparent ${end}`]
  })
  return stops.length > 0 ? `linear-gradient(to right, ${stops.join(', ')})` : 'none'
}

type SpanBoardProps = {
  label: string
  days: DayMark[]
  /** 닿는 날 — 축 위의 날 수(0은 오늘 아침). 모든 줄을 가로지르는 선 */
  arrive?: number
  style?: CSSProperties
  /** <colgroup> <thead> <tbody> — 축 머리 칸은 <SpanDays>, 줄 칸은 <SpanBar> */
  children: ReactNode
}

export const SpanBoard = ({ label, days, arrive, style, children }: SpanBoardProps) => (
  <section className="kit-board" data-layout="span" aria-label={label}>
    <table className="kit-span-table" style={{ ...vars({ '--kit-span-days': days.length, '--kit-span-arrive': arrive === undefined ? undefined : arrive / days.length, '--kit-span-shut': shutDays(days) }), ...style }}>
      {children}
    </table>
  </section>
)

/** 축의 머리 칸 — th 하나. 날짜(12)와 요일, 오늘만 진하게 */
export const SpanDays = ({ days, label, weekdays = ['일', '월', '화', '수', '목', '금', '토'] }: { days: DayMark[]; label: string; weekdays?: string[] }) => (
  <th scope="col" className="kit-span-axis">
    <span className="kit-sr">{label}</span>
    <span className="kit-span-days" aria-hidden="true">
      {days.map((day, index) => (
        <span key={day.date} data-closed={day.closed || undefined} data-today={index === 0 || undefined}>
          {(index === 0 || day.newMonth) && <i className="kit-span-month">{day.month}/</i>}
          {day.day}
          <small>{weekdays[day.weekday]}</small>
        </span>
      ))}
    </span>
  </th>
)

export type SpanPart = { kind: SupplyPart['kind'] | 'added' | 'booked'; start: number; end: number; /** 이미 담았거나 급하지 않은 비는 날 — 테두리만 */ quiet?: boolean }

/** 한 줄의 막대 — parts의 start·end는 날 수. label이 막대가 말하는 것을 글로("목요일에 떨어져 하루 비어요") */
export const SpanBar = ({ parts, days, label }: { parts: SpanPart[]; days: number; label: string }) => (
  <span className="kit-span-bar" role="img" aria-label={label}>
    {parts.map((part) => (
      <i key={`${part.kind}-${part.start}`} className="kit-span-part" data-kind={part.kind} data-quiet={part.quiet || undefined} style={vars({ '--kit-at': part.start / days, '--kit-size': (part.end - part.start) / days })} />
    ))}
  </span>
)

/* ---------------- route — 경로 목록 | 지도 + 시간 띠 ---------------- */

export type RouteStop = {
  id: string
  name: string
  sub?: string
  eta: number
  /** 약속 — 넘기면 그 시각만 빨강 */
  due?: number
  doneAt?: number
  /** 지도 그림 위의 비율 0~1 */
  x: number
  y: number
}
export type Route = {
  id: string
  name: string
  vehicle?: string
  stops: RouteStop[]
  /** 쉬는 때 — 시간 띠의 빗금 */
  rests?: { start: number; end: number }[]
}

type RouteBoardProps = {
  label: string
  listLabel: string
  routes: Route[]
  picked: string
  onPick: (route: string) => void
  stop?: string | null
  onStop: (stop: string) => void
  /** 지도 그림(svg·img) — 고른 경로의 선도 이 안에 그린다. ratio는 그림의 가로÷세로 */
  map: ReactNode
  ratio?: number
  from: number
  to: number
  now?: number
  /** 경로가 없는 곳 — 지도에 점선 원, 목록 위의 묶음(children)으로 */
  unset?: { id: string; name: string; x: number; y: number }[]
  /** 목록 맨 위 — 경로 없는 곳 묶음 */
  children?: ReactNode
  texts?: { of: (done: number, total: number) => string; end: (clock: string) => string; done: (clock: string) => string; due: (clock: string) => string; late: string }
}

export const RouteBoard = ({
  label,
  listLabel,
  routes,
  picked,
  onPick,
  stop,
  onStop,
  map,
  ratio = 1.6,
  from,
  to,
  now,
  unset = [],
  children,
  texts = { of: (done, total) => `${done} / ${total}곳`, end: (clock) => `${clock} 끝`, done: (clock) => `${clock} 전달`, due: (clock) => `약속 ${clock}`, late: '늦어요' },
}: RouteBoardProps) => {
  const listRef = useRef<HTMLDivElement>(null)
  const timesRef = useRef<HTMLDivElement>(null)
  useFollow({ ref: listRef, current: stop })
  const at = (minutes: number) => axisRatio({ at: minutes, from, to })
  const nowAt = now === undefined ? undefined : at(now)
  useShowNow({ ref: timesRef, at: nowAt })

  return (
    <section className="kit-board" data-layout="route" aria-label={label} style={vars({ '--kit-board-now': nowAt, '--kit-map-ratio': ratio })}>
      <div ref={listRef} className="kit-route-list" role="group" aria-label={listLabel}>
        {children}
        {routes.map((route) => {
          const progress = routeProgress({ stops: route.stops })
          const open = route.id === picked
          return (
            <div key={route.id} className="kit-route" data-picked={open || undefined}>
              <button type="button" className="kit-route-head" aria-expanded={open} data-hotkey-through={open || undefined} onClick={() => onPick(route.id)}>
                <b>{route.name}</b>
                <span>{texts.of(progress.done, progress.total)}</span>
                <small>{route.vehicle}</small>
                <small className={progress.late.length > 0 ? 'kit-over' : undefined}>{progress.endAt === null ? '' : texts.end(clockOf(progress.endAt))}</small>
              </button>
              {open && (
                <ol className="kit-route-stops">
                  {route.stops.map((one, index) => {
                    const done = one.doneAt !== undefined
                    const late = !done && one.due !== undefined && one.eta > one.due
                    return (
                      <li key={one.id}>
                        <button type="button" className="kit-route-stop" data-id={one.id} data-state={done ? 'done' : undefined} data-hotkey-through={stop === one.id || undefined} aria-current={stop === one.id ? 'true' : undefined} onClick={() => onStop(one.id)}>
                          <span className="kit-route-no">{index + 1}</span>
                          <span>
                            {one.name}
                            {one.sub && <small>{one.sub}</small>}
                          </span>
                          <span className="kit-route-eta">
                            {done ? texts.done(clockOf(one.doneAt!)) : <span className={late ? 'kit-over' : undefined}>{clockOf(one.eta)}</span>}
                            {!done && one.due !== undefined && <small>{texts.due(clockOf(one.due))}</small>}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          )
        })}
      </div>
      <div className="kit-route-map" role="group" aria-label={`${label} 지도`}>
        <div className="kit-route-canvas">
          {map}
          {routes
            .filter((route) => route.id !== picked)
            .flatMap((route) => route.stops.filter((one) => one.doneAt === undefined).map((one) => ({ route, one })))
            .map(({ route, one }) => (
              <button key={one.id} type="button" className="kit-route-pin" data-quiet tabIndex={-1} aria-label={`${route.name} ${one.name}`} style={vars({ '--kit-x': one.x, '--kit-y': one.y })} onClick={() => onPick(route.id)} />
            ))}
          {unset.map((one) => (
            <button key={one.id} type="button" className="kit-route-pin" data-unset data-id={one.id} aria-current={stop === one.id ? 'true' : undefined} aria-label={one.name} style={vars({ '--kit-x': one.x, '--kit-y': one.y })} onClick={() => onStop(one.id)}>
              ?
            </button>
          ))}
          {routes
            .find((route) => route.id === picked)
            ?.stops.map((one, index) => (
              <button
                key={one.id}
                type="button"
                className="kit-route-pin"
                data-state={one.doneAt !== undefined ? 'done' : undefined}
                data-late={(one.doneAt === undefined && one.due !== undefined && one.eta > one.due) || undefined}
                data-hotkey-through={stop === one.id || undefined}
                aria-current={stop === one.id ? 'true' : undefined}
                aria-label={`${index + 1} ${one.name}`}
                style={vars({ '--kit-x': one.x, '--kit-y': one.y })}
                onClick={() => onStop(one.id)}
              >
                {index + 1}
              </button>
            ))}
        </div>
      </div>
      <div ref={timesRef} className="kit-route-times" role="group" aria-label={`${label} 시간`}>
        <div className="kit-route-axis" aria-hidden="true">
          {hourMarks({ from, to }).map((mark) =>
            nowAt !== undefined && Math.abs(at(mark.at) - nowAt) < 0.03 ? null : (
              <span key={mark.at} data-end={at(mark.at) > 0.97 || undefined} style={vars({ '--kit-at': at(mark.at) })}>
                {mark.label}
              </span>
            ),
          )}
          {now !== undefined && <b style={vars({ '--kit-at': nowAt })}>{clockOf(now)}</b>}
        </div>
        {routes.map((route) => (
          <RouteTimes key={route.id} route={route} picked={route.id === picked} onPick={() => onPick(route.id)} at={at} lateText={texts.late} />
        ))}
      </div>
    </section>
  )
}

const RouteTimes = ({ route, picked, onPick, at, lateText }: { route: Route; picked: boolean; onPick: () => void; at: (minutes: number) => number; lateText: string }) => (
  <>
    <button type="button" className="kit-route-name" aria-pressed={picked} onClick={onPick}>
      {route.name}
    </button>
    <div className="kit-route-track" data-picked={picked || undefined}>
      {route.rests?.map((rest) => <i key={rest.start} className="kit-route-tick" data-kind="rest" style={vars({ '--kit-at': at(rest.start), '--kit-size': at(rest.end) - at(rest.start) })} />)}
      {route.stops.map((one, index) => {
        const done = one.doneAt !== undefined
        const late = !done && one.due !== undefined && one.eta > one.due
        return <i key={one.id} className="kit-route-tick" data-state={done ? 'done' : undefined} data-late={late || undefined} title={`${index + 1} ${one.name} ${clockOf(one.doneAt ?? one.eta)}${late ? ` ${lateText}` : ''}`} style={vars({ '--kit-at': at(one.doneAt ?? one.eta) })} />
      })}
    </div>
  </>
)
