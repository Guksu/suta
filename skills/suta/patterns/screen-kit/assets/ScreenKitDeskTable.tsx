/* 판이 표나 목록인 업무 화면의 축 — screen-kit-desk-table.css의 React 래퍼. 셈은 deskTable.ts(보통 간격·축의 자리·날마다 찬 시간).
 * 표·정렬·체크·행 메뉴·쪽 넘김은 ScreenKitDesk.tsx, 틀과 처리 버튼은 ScreenKitDeskFrame.tsx의 것을 그대로 쓴다. */
import { useId } from 'react'
import type { ReactNode } from 'react'
import './screen-kit-desk-table.css'
import { axisAt, axisMonths, type DayAxis } from './deskTable'
import { vars } from './ScreenKitDeskFrame'

/* ---------------- 때 띠 — 한 줄에 지난 여섯 달 ---------------- */

type WhenAxisProps = DayAxis & {
  /** 달 숫자의 글자 — (12) => '12월'. 자리가 좁으면 숫자만 */
  monthText: (month: number) => ReactNode
  /** 몇 달마다 적나 — 여섯 달 축이면 2, 열두 달이면 3(계절마다). 달마다 적으면 숫자끼리 붙는다 */
  every?: number
  /** 오늘 선이 무엇인지 머리에 적는다 — { date, label: '오늘' }. 그 자리에 가까운 달 숫자는 비켜 준다 */
  today?: { date: string; label: string }
}

/** 표 머리에 서는 달 눈금 — <th className="kit-when-cell"> 안에. 낭독은 열 이름이 맡으므로 aria-hidden */
export const WhenAxis = ({ from, to, monthText, every = 3, today }: WhenAxisProps) => {
  const now = today && axisAt({ date: today.date, from, to })
  return (
    <span className="kit-when" data-axis="" aria-hidden="true">
      {axisMonths({ from, to })
        .filter(({ at }, index) => index % every === 0 && (now === undefined || Math.abs(now - at) > 0.1))
        .map(({ first, month, at }) => (
          <span key={first} className="kit-when-month" style={vars({ '--kit-at': at, '--kit-room': now !== undefined && at < now ? now - at : undefined })}>
            {monthText(month)}
          </span>
        ))}
      {today && (
        <span className="kit-when-month" data-now="" style={vars({ '--kit-at': now ?? 1 })}>
          {today.label}
        </span>
      )}
    </span>
  )
}

type WhenStripProps = DayAxis & {
  today: string
  /** 온 때와 그때의 크기(0~1, 가장 큰 것이 1) */
  marks: { date: string; size: number }[]
  /** 다음 예상 — 보통 간격으로 셈한 날(rhythmOf). 셈할 수 없으면 null. 오늘이거나 지났으면 점선 상자와 늦은 만큼의 옅은 면, 아직이면 눈금 하나다
   * — 상자가 줄마다 서면 손댈 줄이 묻힌다 */
  next?: string | null
  /** 낭독 문장 — "지난 1년 24번, 마지막 11월 13일, 다음 예상 11월 27일". 막대는 숨긴다 */
  label: string
}

/** 축보다 앞선 때(from 앞)는 그리지 않는다. 오늘 뒤의 때는 이미 받아 둔 것 — 마지막 한 번은 오늘까지에서 찾는다 */
export const WhenStrip = ({ from, to, today, marks, next, label }: WhenStripProps) => {
  const at = (date: string) => axisAt({ date, from, to })
  const last = marks.filter((mark) => mark.date <= today).at(-1)?.date
  const late = Boolean(next && next <= today)
  return (
    <>
      <span className="kit-sr">{label}</span>
      <span className="kit-when" aria-hidden="true">
        {next && late && <i data-over="" style={vars({ '--kit-at': at(next), '--kit-span': at(today) - at(next) })} />}
        {last && <i data-gone="" style={vars({ '--kit-at': at(last), '--kit-span': at(today) - at(last) })} />}
        {marks
          .filter((mark) => mark.date >= from)
          .map((mark, index) => (
            <i key={`${mark.date}-${index}`} data-last={mark.date === last || undefined} data-ahead={mark.date > today || undefined} style={vars({ '--kit-at': at(mark.date), '--kit-size': mark.size })} />
          ))}
        {next && <i data-next="" data-late={late || undefined} style={vars({ '--kit-at': at(next) })} />}
        <i data-now="" style={vars({ '--kit-at': at(today) })} />
      </span>
    </>
  )
}

/* ---------------- 할 수 있는 일 — 사람 × 권한 ---------------- */

/** yes 역할의 기본(체크) · added 역할보다 더 준 것(채움) · brief 잠깐 연 것(테두리와 "한 번") · shut 역할은 되지만 이 사람만 막은 것(빗금) · asked 달라고 한 것(점선) · no 없음(빈 칸) */
export type Can = 'yes' | 'no' | 'added' | 'brief' | 'shut' | 'asked'

type CanCellProps = {
  can: Can
  /** "서민철, 환불, 달라고 했어요" — 값까지 넣는다. brief면 term의 말을 그대로 넣는다("서민철, 환불, 한 번 열어 줌") */
  label: string
  onToggle?: () => void
  /** 잠깐 연 것이 언제까지인지 — "한 번"·"오늘". 계속 연 것과 똑같이 칠하면 닫을 것을 잊는다 */
  term?: string
  /** 아직 들어오지 않은 사람 — 들어오면 생길 권한이라 체크가 옅다 */
  soon?: boolean
  /** 고른 줄의 칸만 Tab이 멈춘다. 스무 줄 × 여섯 칸을 모두 지나게 하지 않는다 */
  reachable?: boolean
  /** 좁은 화면에는 표 머리가 없다 — 칸 안에 적을 짧은 이름("환불") */
  short?: string
}

/** <td className="kit-can-cell"> 안에 */
export const CanCell = ({ can, label, onToggle, term, soon, reachable = false, short }: CanCellProps) => (
  <button
    type="button"
    className="kit-can"
    data-can={can}
    data-short={short}
    data-soon={(soon && can !== 'no') || undefined}
    aria-label={label}
    aria-pressed={can === 'yes' || can === 'added' || can === 'brief'}
    tabIndex={reachable && onToggle ? 0 : -1}
    disabled={!onToggle}
    onClick={onToggle}
  >
    {(can === 'yes' || can === 'added') && <CanCheck />}
    {can === 'brief' && <span>{term}</span>}
  </button>
)

/** 할 수 있음 — 칸의 체크이자 바닥 줄의 견본(LegendItem의 icon) */
export const CanCheck = () => (
  <svg className="kit-can-check" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="m3 8.4 3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/* ---------------- 날마다 찬 시간 ---------------- */

export type LoadItem = {
  id: string
  /** 조각에 적는 짧은 이름 */
  name: string
  minutes: number
  /** 낭독에서 이름 뒤에 붙는 말 — "1시간 30분" */
  time: string
  late?: boolean
  done?: boolean
  /** 올려 두면 뜨는 온 이름 — "팥칼국수 시식 의견 반영하기, 1시간 30분" */
  label: string
}
export type LoadDay = {
  id: string
  /** "월 30" */
  title: ReactNode
  /** "2시간 30분 남음" · "1시간 넘침" — 더 받을 수 있는 시간. 옆 칸의 옮길 날(DayPick)도 같은 셈이라야 두 수가 어긋나지 않는다 */
  sum: ReactNode
  over?: boolean
  today?: boolean
  /** 하루가 아니라 묶음(다음 주) — 한도 선이 없다 */
  open?: boolean
  items: LoadItem[]
}

type LoadWeekProps = {
  label: string
  days: LoadDay[]
  current?: string | null
  /** 방금 옮긴 조각 — 이것만 움직인다 */
  moved?: string | null
  /** 하루 한도(시간)와 그 위로 보일 여유 */
  limit: number
  room?: number
  onSelect: (id: string) => void
}

/** 삼십 분짜리도 이름이 읽히게 18까지 키우고, 키운 만큼은 그날의 다른 조각이 나눠 줄인다 — 쌓인 높이는 그날의 합 그대로라 한도 선과 어긋나지 않는다.
 * 조각을 누르면 그 일이 골라진다. 옮기는 것은 옆 칸의 날 고르기(DayPick)나 쇠(← →)로 — 끌기가 유일한 길이 아니다 */
export const LoadWeek = ({ label, days, current, moved, limit, room = limit + 2, onSelect }: LoadWeekProps) => (
  <ul className="kit-load" aria-label={label} style={vars({ '--kit-load-days': days.filter((day) => !day.open).length, '--kit-load-limit': limit, '--kit-load-room': room })}>
    {days.map((day) => (
      <li key={day.id} className="kit-load-day" data-today={day.today || undefined}>
        <p className="kit-load-head" style={{ marginBlock: 0 }}>
          <b>{day.title}</b> <span className={day.over ? 'kit-over' : undefined}>{day.sum}</span>
        </p>
        <ul className="kit-load-stack" data-open={day.open || undefined} style={vars({ '--kit-load-sum': day.items.reduce((sum, item) => sum + item.minutes, 0) / 60 })}>
          {day.items.map((item) => (
            <li key={item.id} style={{ display: 'contents' }}>
              <button
                type="button"
                className="kit-load-item"
                data-late={item.late || undefined}
                data-done={item.done || undefined}
                data-moved={item.id === moved || undefined}
                aria-current={item.id === current ? 'true' : undefined}
                title={item.label}
                style={vars({ '--kit-hours': item.minutes / 60 })}
                onClick={() => onSelect(item.id)}
              >
                {/* 보이는 글자를 그대로 이름으로 읽고 뒤에 시간만 덧붙인다 — 말로 부르는 이름이 화면과 같다 */}
                {item.name}
                <span className="kit-sr"> {item.time}</span>
              </button>
            </li>
          ))}
        </ul>
      </li>
    ))}
  </ul>
)

export type DayRoom = {
  id: string
  /** "화 1" */
  title: ReactNode
  /** 칸에 적는 짧은 값 — "2.5시간". 칸이 44라 "2시간 30분"은 들어가지 않는다 */
  room: ReactNode
  /** 낭독에서 값 뒤에 붙는 말 — "남음". 한도를 넘긴 날은 room에 바로 "넘침"을 적는다(남은 시간들 사이의 "1시간"은 남은 것으로 읽힌다) */
  said?: string
  /** 이미 한도를 넘긴 날 */
  over?: boolean
  /** 이 일이 다 들어가지 않는 날 — 흐리게만 하고 고를 수는 있다 */
  tight?: boolean
}

/** 옮길 날 고르기 — 옆 칸에 한 줄(높이 44). 날마다 줄을 세우면 여섯 줄이 옆 칸의 절반을 먹는다 */
export const DayPick = ({ label, days, current, onSelect }: { label: string; days: DayRoom[]; current?: string | null; onSelect: (id: string) => void }) => (
  <div className="kit-day-pick" role="group" aria-label={label} style={vars({ '--kit-day-count': days.length })}>
    {days.map((day) => (
      <button key={day.id} type="button" aria-pressed={day.id === current} data-over={day.over || undefined} data-tight={day.tight || undefined} onClick={() => onSelect(day.id)}>
        <b>{day.title}</b> <span>{day.room}</span>
        {day.said && <span className="kit-sr"> {day.said}</span>}
      </button>
    ))}
  </div>
)

/* ---------------- 줄 × 단계의 수 ---------------- */

export type TallyStep = {
  id: string
  /** 단계의 이름 — 낭독에서 수 앞에 붙는다("새 지원 3 4일째"). 열 이름 줄이 있는 폭(1024 이상)에서는 숨기고, 그 아래에서는 칸마다 수 위에 보인다 */
  label: string
  count: ReactNode
  sub?: ReactNode
  none?: boolean
  /** 지금 사람이 기다린다 */
  wait?: boolean
  /** 정한 날을 넘겼다 */
  over?: boolean
  onSelect?: () => void
  current?: boolean
}

export const Tally = ({ label, steps, reachable }: { label: string; steps: TallyStep[]; reachable?: boolean }) => (
  <ul className="kit-tally" aria-label={label} style={vars({ '--kit-tally-steps': steps.length })}>
    {steps.map((step) => (
      <li key={step.id}>
        <button
          type="button"
          className="kit-tally-count"
          data-none={step.none || undefined}
          data-wait={step.wait || undefined}
          data-over={step.over || undefined}
          aria-current={step.current ? 'true' : undefined}
          disabled={step.none}
          tabIndex={reachable ? 0 : -1}
          onClick={step.onSelect}
        >
          <span className="kit-tally-name">{step.label} </span>
          <span>{step.count}</span> {step.sub && <small>{step.sub}</small>}
        </button>
      </li>
    ))}
  </ul>
)

/* ---------------- 하나 고르기 — 처리 버튼 위의 작은 갈래 ---------------- */

type DeskChoiceProps<T extends string> = {
  label: string
  /** 이미 일어난 일(통화 결과·확인한 상태)은 null로 비워 둔다 — 미리 골라 두면 하지 않은 일이 Enter 한 번에 적힌다 */
  value: T | null
  options: { value: T; label: string; disabled?: boolean }[]
  onChange: (value: T) => void
}

/** 라디오라서 화살표로 옮기고, Enter는 아래 처리 버튼으로 간다(useHotkeys가 라디오의 Enter를 판에 넘긴다) */
export const DeskChoice = <T extends string>({ label, value, options, onChange }: DeskChoiceProps<T>) => {
  const name = useId()
  return (
    <div className="kit-desk-choice" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value}>
          <input type="radio" name={name} value={option.value} checked={option.value === value} disabled={option.disabled} onChange={() => onChange(option.value)} />
          {option.label}
        </label>
      ))}
    </div>
  )
}
