/* 판이 표나 목록인 업무 화면의 축 — screen-kit-desk-table.css의 React 래퍼. 셈은 deskTable.ts(보통 간격·축의 자리·날마다 찬 시간).
 * 표·정렬·체크·행 메뉴·쪽 넘김은 ScreenKitDesk.tsx, 틀과 처리 버튼은 ScreenKitDeskFrame.tsx의 것을 그대로 쓴다. */
import { useId } from 'react'
import type { ReactNode } from 'react'
import './screen-kit-desk-table.css'
import { axisAt, axisMonths, type DayAxis } from './deskTable'
import { vars } from './ScreenKitDeskFrame'

/* ---------------- 때 띠 — 한 줄에 지난 열두 달 ---------------- */

type WhenAxisProps = DayAxis & {
  /** 달 숫자의 글자 — (12) => '12월'. 자리가 좁으면 숫자만 */
  monthText: (month: number) => ReactNode
  /** 몇 달마다 적나 — 띠가 200보다 좁으면 3(계절마다). 달마다 적으면 숫자끼리 붙는다 */
  every?: number
}

/** 표 머리에 서는 달 눈금 — <th className="kit-when-cell"> 안에. 낭독은 열 이름이 맡으므로 aria-hidden */
export const WhenAxis = ({ from, to, monthText, every = 3 }: WhenAxisProps) => (
  <span className="kit-when" data-axis="" aria-hidden="true">
    {axisMonths({ from, to })
      .filter((_, index) => index % every === 0)
      .map(({ first, month, at }) => (
        <span key={first} className="kit-when-month" style={vars({ '--kit-at': at })}>
          {monthText(month)}
        </span>
      ))}
  </span>
)

type WhenStripProps = DayAxis & {
  today: string
  /** 온 때와 그때의 크기(0~1, 가장 큰 것이 1) */
  marks: { date: string; size: number }[]
  /** 다음 예상 — 보통 간격으로 셈한 날(rhythmOf). 셈할 수 없으면 null */
  next?: string | null
  /** 낭독 문장 — "지난 1년 24번, 마지막 11월 13일, 다음 예상 11월 27일". 막대는 숨긴다 */
  label: string
}

export const WhenStrip = ({ from, to, today, marks, next, label }: WhenStripProps) => {
  const at = (date: string) => axisAt({ date, from, to })
  const last = marks.at(-1)?.date
  return (
    <>
      <span className="kit-sr">{label}</span>
      <span className="kit-when" aria-hidden="true">
        {last && <i data-gone="" style={vars({ '--kit-at': at(last), '--kit-span': at(today) - at(last) })} />}
        {marks.map((mark, index) => (
          <i key={`${mark.date}-${index}`} data-last={index === marks.length - 1 || undefined} style={vars({ '--kit-at': at(mark.date), '--kit-size': mark.size })} />
        ))}
        {next && <i data-next="" style={vars({ '--kit-at': at(next) })} />}
        <i data-now="" style={vars({ '--kit-at': at(today) })} />
      </span>
    </>
  )
}

/* ---------------- 할 수 있는 일 — 사람 × 권한 ---------------- */

/** yes 역할의 기본 · added 역할보다 더 준 것 · shut 역할은 되지만 이 사람만 막은 것 · asked 달라고 한 것 · no 없음 */
export type Can = 'yes' | 'no' | 'added' | 'shut' | 'asked'

type CanCellProps = {
  can: Can
  /** "서민철, 환불, 달라고 했어요" — 값까지 넣는다 */
  label: string
  onToggle?: () => void
  /** 아직 들어오지 않은 사람 — 들어오면 생길 권한이라 테두리만 */
  soon?: boolean
  /** 고른 줄의 칸만 Tab이 멈춘다. 스무 줄 × 여섯 칸을 모두 지나게 하지 않는다 */
  reachable?: boolean
  /** 좁은 화면에는 표 머리가 없다 — 칸 안에 적을 짧은 이름("환불") */
  short?: string
}

/** <td className="kit-can-cell"> 안에 */
export const CanCell = ({ can, label, onToggle, soon, reachable = false, short }: CanCellProps) => (
  <button
    type="button"
    className="kit-can"
    data-can={can}
    data-short={short}
    data-soon={(soon && can !== 'no') || undefined}
    aria-label={label}
    aria-pressed={can === 'yes' || can === 'added'}
    tabIndex={reachable && onToggle ? 0 : -1}
    disabled={!onToggle}
    onClick={onToggle}
  />
)

/* ---------------- 날마다 찬 시간 ---------------- */

export type LoadItem = { id: string; name: string; minutes: number; late?: boolean; done?: boolean; label: string }
export type LoadDay = {
  id: string
  /** "월 30" */
  title: ReactNode
  /** "5시간 20분" — 한도는 띠의 이름이나 점선이 말한다 */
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

/** 한 시간이 안 되는 조각은 글자가 잘리므로 이름을 적지 않는다(title과 낭독 이름에는 있다). 조각을 누르면 그 일이 골라진다. 옮기는 것은 옆 칸의 날 고르기나 쇠(← →)로 — 끌기가 유일한 길이 아니다 */
export const LoadWeek = ({ label, days, current, moved, limit, room = limit + 2, onSelect }: LoadWeekProps) => (
  <ul className="kit-load" aria-label={label} style={vars({ '--kit-load-days': days.filter((day) => !day.open).length, '--kit-load-limit': limit, '--kit-load-room': room })}>
    {days.map((day) => (
      <li key={day.id} className="kit-load-day" data-today={day.today || undefined}>
        <p className="kit-load-head" style={{ marginBlock: 0 }}>
          <b>{day.title}</b> <span className={day.over ? 'kit-over' : undefined}>{day.sum}</span>
        </p>
        <ul className="kit-load-stack" data-open={day.open || undefined}>
          {day.items.map((item) => (
            <li key={item.id} style={{ display: 'contents' }}>
              <button
                type="button"
                className="kit-load-item"
                data-late={item.late || undefined}
                data-done={item.done || undefined}
                data-moved={item.id === moved || undefined}
                aria-current={item.id === current ? 'true' : undefined}
                aria-label={item.label}
                title={item.label}
                style={vars({ '--kit-hours': item.minutes / 60 })}
                onClick={() => onSelect(item.id)}
              >
                {item.minutes >= 50 && item.name}
              </button>
            </li>
          ))}
        </ul>
      </li>
    ))}
  </ul>
)

/* ---------------- 줄 × 단계의 수 ---------------- */

export type TallyStep = {
  id: string
  /** 낭독 — "새 지원 3명, 가장 오래 4일" */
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
          aria-label={step.label}
          aria-current={step.current ? 'true' : undefined}
          disabled={step.none}
          tabIndex={reachable ? 0 : -1}
          onClick={step.onSelect}
        >
          {step.count}
          {step.sub && <small>{step.sub}</small>}
        </button>
      </li>
    ))}
  </ul>
)

/* ---------------- 하나 고르기 — 처리 버튼 위의 작은 갈래 ---------------- */

type DeskChoiceProps<T extends string> = { label: string; value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (value: T) => void }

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
