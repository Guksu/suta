/* 업무 화면의 판 가운데 실물을 닮은 세 꼴 — screen-kit-desk-board-map.css의 React 래퍼(SeatsBoard · SpanBoard · RouteBoard).
 * 셈(예매 덩어리·추천 자리·막대·진행)은 deskBoard.ts, 바깥 틀과 처리 버튼은 ScreenKitDeskFrame.tsx. */
import { useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { axisRatio, clockOf, hourMarks, routeProgress, seatMove, seatRange, seatRuns } from './deskBoard'
import type { DayMark, SeatRow, SupplyPart } from './deskBoard'
import { useFollow, useShowNow, vars } from './ScreenKitDeskFrame'
import './screen-kit-desk-board.css'
import './screen-kit-desk-board-map.css'

/* ---------------- seats — 자리 판 ---------------- */

type SeatsBoardProps = {
  label: string
  /** 무대·화면·입구 — 자리가 바라보는 쪽 */
  front?: ReactNode
  rows: SeatRow[]
  /** 이 자리를 가진 예매 — 없으면 빈자리이거나 막아 둔 자리 */
  holderOf: (seat: string) => string | undefined
  /** 덩어리에 적을 것 — in이면 이미 들어온 사람, fixed면 누를 수 없는 것(초대석처럼 이름만 있는 묶음 — 빈자리와 색으로 가르지 말고 이름을 적는다) */
  holder: (id: string) => { name: string; in?: boolean; fixed?: boolean }
  /** 팔 수 없는 자리 — 빗금 */
  isShut?: (seat: string) => boolean
  /** 휠체어 자리 — 번호 곁에 그림. 바닥 줄 견본에도 AccessIcon을 넣는다 */
  isAccess?: (seat: string) => boolean
  /** 지금 옮기는 예매 — 2px 강조색 테두리 */
  mine?: string | null
  /** 앉힐 자리 — 판에서 혼자 강조색으로 채운다 */
  want?: readonly string[]
  onSeat: (seat: string) => void
  onHolder?: (id: string) => void
  /** 자리가 아닌 것 — 출입구·기둥. row·col은 격자의 칸(0부터) */
  notes?: { row: number; col: number; span?: number; text: ReactNode }[]
  texts?: { free: string; shut: string; want: string; access: string }
}

/** 휠체어 자리 — 판의 칸과 바닥 줄의 견본이 같은 그림을 쓴다(Lucide accessibility, ISC) */
export const AccessIcon = () => (
  <svg className="kit-seat-access" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="16" cy="4" r="1" />
    <path d="m18 19 1-7-6 1M5 8l3-3 5.5 3-2.36 3.5M4.24 14.5a5 5 0 0 0 6.88 6M13.76 17.5a5 5 0 0 0-6.88-6" />
  </svg>
)

/** 자리 판 — 화살표로 자리 사이를 옮겨 다니고 Enter·스페이스로 고른다. Tab은 판에 한 번만 멈춘다 */
export const SeatsBoard = ({
  label,
  front,
  rows,
  holderOf,
  holder,
  isShut = () => false,
  isAccess = () => false,
  mine,
  want = [],
  onSeat,
  onHolder,
  notes = [],
  texts = { free: '빈자리', shut: '못 쓰는 자리', want: '앉힐 자리', access: '휠체어 자리' },
}: SeatsBoardProps) => {
  const boxRef = useRef<HTMLDivElement>(null)
  const cols = Math.max(...rows.map((row) => row.seats.length))
  const runs = seatRuns({ rows, holderOf })
  const seats = rows.flatMap((row, rowAt) => row.seats.flatMap((seat, col) => (seat === null || holderOf(seat) ? [] : [{ seat, rowAt, col, no: seat.slice(row.name.length) }])))
  const home = want[0] ?? seats.find((one) => !isShut(one.seat))?.seat ?? runs[0]?.seats[0]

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
    <section className="kit-desk-board" data-layout="seats" aria-label={label} style={vars({ '--kit-seat-cols': cols, '--kit-seat-rows': rows.length })}>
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
          const access = isAccess(seat)
          const place = vars({ '--kit-row': rowAt + 1, '--kit-col': col + 2 })
          if (isShut(seat)) return <span key={seat} className="kit-seat" data-state="shut" role="img" aria-label={`${rows[rowAt].name} ${no} ${texts.shut}`} style={place} />
          return (
            <button
              key={seat}
              type="button"
              className="kit-seat"
              data-seats={seat}
              data-state={wanted ? 'want' : 'free'}
              data-hotkey-through={wanted || undefined}
              aria-pressed={wanted}
              aria-label={`${rows[rowAt].name} ${no} ${wanted ? texts.want : texts.free}${access ? `, ${texts.access}` : ''}`}
              tabIndex={seat === home ? 0 : -1}
              style={place}
              onClick={() => onSeat(seat)}
            >
              {no}
              {access && <AccessIcon />}
            </button>
          )
        })}
        {runs.map((run) => {
          const who = holder(run.holder)
          const count = runs.filter((one) => one.holder === run.holder).reduce((sum, one) => sum + one.seats.length, 0)
          const shared = {
            className: 'kit-seat-run',
            'data-in': who.in || undefined,
            'data-fixed': who.fixed || undefined,
            'data-one': run.colSpan === 1 || undefined,
            title: who.name,
            'aria-label': `${who.name}${run.lead && run.seats.length > 1 ? ` ${count}` : ''}, ${seatRange({ rows, seats: run.seats })}`,
            style: vars({ '--kit-row': run.row + 1, '--kit-col': run.col + 2, '--kit-span': run.colSpan, '--kit-tall': run.rowSpan }),
          }
          const inner = (
            <>
              {run.up && <i className="kit-seat-join" style={vars({ '--kit-join': run.up.col - run.col, '--kit-join-span': run.up.colSpan })} />}
              {/* 팔린 자리도 번호를 갖는다 — "다 5번이 어디예요"에 답하고, 덩어리가 몇 칸인지 센다. 이름(aria-label)이 이미 "가 3–4"로 말하므로 글자는 CSS가 그린다(data-no) */}
              {run.seats.map((seat, at) => (
                <span key={seat} className="kit-seat-no" aria-hidden="true" data-no={seat.slice(rows[run.row + Math.floor(at / run.colSpan)].name.length)} style={vars({ '--kit-row': Math.floor(at / run.colSpan) + 1, '--kit-col': (at % run.colSpan) + 1 })}>
                  {isAccess(seat) && <AccessIcon />}
                </span>
              ))}
              {!run.up && (
                <span className="kit-seat-who">
                  <b>{who.name}</b> {run.lead && run.seats.length > 1 && count}
                </span>
              )}
            </>
          )
          if (who.fixed)
            return (
              <span key={`${run.holder}-${run.seats[0]}`} role="img" {...shared}>
                {inner}
              </span>
            )
          return (
            <button key={`${run.holder}-${run.seats[0]}`} type="button" {...shared} data-seats={run.seats.join(' ')} data-mine={mine === run.holder || undefined} tabIndex={run.seats[0] === home ? 0 : -1} onClick={() => onHolder?.(run.holder)}>
              {inner}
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
  <section className="kit-desk-board" data-layout="span" aria-label={label}>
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

type SpanGroupProps = { name: ReactNode; /** 오른쪽 끝 — "2가지, 545,000원"처럼 그 묶음의 답 */ end?: ReactNode; /** 표의 열 수 */ cols: number }

/** 묶음 머리 — 거래처처럼 한꺼번에 처리할 것끼리. 묶음마다 <tbody>를 하나씩 두고 첫 줄에 넣는다 */
export const SpanGroup = ({ name, end, cols }: SpanGroupProps) => (
  <tr>
    <th scope="rowgroup" colSpan={cols} className="kit-span-group">
      <span>
        <b>{name}</b>
        <span>{end}</span>
      </span>
    </th>
  </tr>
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
  /** 아직 넣지 않은 곳 — 버튼이 권하는 자리를 목록·지도·시간 띠가 점선으로 먼저 보인다. 넣은 뒤의 차례와 시각으로 셈해서 넘기면(deskBoard.ts의 insertStop),
   * 누른 뒤에는 이 표시만 떼면 된다: 점선이 실선으로만 바뀌고 번호는 그대로다 */
  draft?: boolean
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

const isLate = (stop: RouteStop) => stop.doneAt === undefined && stop.due !== undefined && stop.eta > stop.due

type RouteLateProps = { id: string; name: ReactNode; /** 어느 경로의 몇 번째인지와 얼마나 늦는지 — 늦는 분만 kit-over로 */ sub: ReactNode; current?: boolean; onSelect: () => void; /** 할 수 있는 일 — 윤곽선 버튼 둘까지 */ children?: ReactNode }

/** 약속을 넘길 곳 한 줄 — 목록 맨 위. 늦는다는 말만 있고 할 일이 없으면 그 줄은 읽고 지나친다 */
export const RouteLate = ({ id, name, sub, current, onSelect, children }: RouteLateProps) => (
  <div className="kit-route-late" data-current={current || undefined}>
    <button type="button" data-id={id} aria-current={current ? 'true' : undefined} onClick={onSelect}>
      <span>{name}</span>
      <small>{sub}</small>
    </button>
    {children}
  </div>
)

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
  /** 목록 맨 위 — 늦는 곳(RouteLate)이 먼저, 경로 없는 곳 묶음이 다음 */
  children?: ReactNode
  texts?: { of: (done: number, total: number) => string; end: (clock: string) => string; done: (clock: string) => string; due: (clock: string) => string; late: string; gone: (count: number) => string; draft: string }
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
  texts = { of: (done, total) => `${done} / ${total}곳`, end: (clock) => `${clock} 끝`, done: (clock) => `${clock} 전달`, due: (clock) => `약속 ${clock}`, late: '늦어요', gone: (count) => `전달한 ${count}곳`, draft: '여기' },
}: RouteBoardProps) => {
  const listRef = useRef<HTMLDivElement>(null)
  const timesRef = useRef<HTMLDivElement>(null)
  const [opened, setOpened] = useState<string | null>(null)
  const draft = routes.find((route) => route.id === picked)?.stops.find((one) => one.draft)
  useFollow({ ref: listRef, current: draft ? `draft-${draft.id}` : stop })
  const at = (minutes: number) => axisRatio({ at: minutes, from, to })
  const nowAt = now === undefined ? undefined : at(now)
  useShowNow({ ref: timesRef, at: nowAt })

  return (
    <section className="kit-desk-board" data-layout="route" aria-label={label} style={vars({ '--kit-desk-board-now': nowAt, '--kit-map-ratio': ratio })}>
      <div ref={listRef} className="kit-route-list" role="group" aria-label={listLabel}>
        {children}
        {routes.map((route) => {
          const progress = routeProgress({ stops: route.stops })
          const total = route.stops.filter((one) => !one.draft).length
          const open = route.id === picked
          // 다녀온 곳은 한 줄로 접는다 — 오후가 되면 목록의 반이 지난 일이라 갈 곳이 밀려난다
          const folded = open && progress.done > 1 && opened !== route.id && !route.stops.some((one) => one.doneAt !== undefined && one.id === stop)
          const last = folded ? route.stops.filter((one) => one.doneAt !== undefined).at(-1) : undefined
          return (
            <div key={route.id} className="kit-route" data-picked={open || undefined}>
              <button type="button" className="kit-route-head" aria-expanded={open} data-hotkey-through={open || undefined} onClick={() => onPick(route.id)}>
                <b>{route.name}</b>
                <span>{texts.of(progress.done, total)}</span>
                <small>{route.vehicle}</small>
                <small>{progress.endAt === null ? '' : texts.end(clockOf(progress.endAt))}</small>
              </button>
              {open && (
                <ol className="kit-route-stops">
                  {last && (
                    <li>
                      <button type="button" className="kit-route-fold" aria-expanded={false} onClick={() => setOpened(route.id)}>
                        <span>{texts.gone(progress.done)}</span>
                        <span>{texts.done(clockOf(last.doneAt!))}</span>
                      </button>
                    </li>
                  )}
                  {route.stops.map((one, index) => {
                    const done = one.doneAt !== undefined
                    const late = isLate(one)
                    if (done && folded) return null
                    if (one.draft)
                      return (
                        <li key={one.id} className="kit-route-draft" data-id={`draft-${one.id}`}>
                          <span className="kit-route-no" data-draft>
                            {index + 1}
                          </span>
                          <span>{texts.draft}</span>
                          <span className={late ? 'kit-route-eta kit-over' : 'kit-route-eta'}>{clockOf(one.eta)}</span>
                        </li>
                      )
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
            .flatMap((route) => route.stops.filter((one) => one.doneAt === undefined && !one.draft).map((one) => ({ route, one })))
            .map(({ route, one }) => (
              <button key={one.id} type="button" className="kit-route-pin" data-quiet data-late={isLate(one) || undefined} tabIndex={-1} aria-label={`${route.name} ${one.name}`} style={vars({ '--kit-x': one.x, '--kit-y': one.y })} onClick={() => onPick(route.id)} />
            ))}
          {unset.map((one) => (
            <button key={one.id} type="button" className="kit-route-pin" data-unset data-id={one.id} aria-current={stop === one.id ? 'true' : undefined} aria-label={one.name} style={vars({ '--kit-x': one.x, '--kit-y': one.y })} onClick={() => onStop(one.id)}>
              ?
            </button>
          ))}
          {routes
            .find((route) => route.id === picked)
            ?.stops.map((one, index) => one.draft ? (
              <span key={one.id} className="kit-route-pin" data-draft style={vars({ '--kit-x': one.x, '--kit-y': one.y })}>
                {index + 1}
              </span>
            ) : (
              <button
                key={one.id}
                type="button"
                className="kit-route-pin"
                data-state={one.doneAt !== undefined ? 'done' : undefined}
                data-late={isLate(one) || undefined}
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
        const late = isLate(one)
        return <i key={one.id} className="kit-route-tick" data-state={done ? 'done' : undefined} data-draft={one.draft || undefined} data-late={late || undefined} title={`${index + 1} ${one.name} ${clockOf(one.doneAt ?? one.eta)}${late ? ` ${lateText}` : ''}`} style={vars({ '--kit-at': at(one.doneAt ?? one.eta) })} />
      })}
    </div>
  </>
)
