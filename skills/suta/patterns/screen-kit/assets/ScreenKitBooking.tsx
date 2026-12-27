import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-booking.css'

import { daysBetween } from './deadline'

/* screen-kit 내 예약 부품의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다. 모양은 CSS(screen-kit-booking.css)가 정한다.
 * 상단 바는 ScreenKitApp의 TopBar다. 날짜 칸·앞줄·남은 날 문구는 아래 순수 함수 셋이 만든다 — 순수 JS면 타입 표기만 벗겨 쓴다. */

/* ---------------- 날짜 — 'YYYY-MM-DD'를 글자 그대로 나눠 읽는다 ---------------- */

/** 날짜 칸의 월·일과 요일(0 = 일요일). new Date('2026-12-26')은 UTC 자정이라 시간대에 따라 하루가 밀린다 —
 * 날짜 부분만 나눠 읽고, 요일만 UTC로 세고 UTC로 읽는다(같은 자를 쓰면 밀리지 않는다) */
export const dateParts = (value: string) => {
  const [year, month, date] = value.slice(0, 10).split('-').map(Number)
  return { month, date, weekday: new Date(Date.UTC(year, month - 1, date)).getUTCDay() }
}

export type ClockParts = { period: 'am' | 'pm'; hour: number; minute: string }

/** 'HH:MM' → 오전·오후와 12시간 표기의 시. 자정은 오전 12시, 정오는 오후 12시다 */
export const clockParts = (time: string): ClockParts => {
  const [hour, minute] = time.split(':')
  return { period: Number(hour) < 12 ? 'am' : 'pm', hour: Number(hour) % 12 || 12, minute }
}

export type DaysLeftLabels = { today: string; tomorrow: string; dayAfter: string; later: (days: number) => string }

const DEFAULT_LEFT: DaysLeftLabels = { today: '오늘', tomorrow: '내일', dayAfter: '모레', later: (days) => `${days}일 뒤` }

/** 남은 날 문구 — 오늘·내일·모레·9일 뒤. 지난 날은 null(문구를 두지 않는다) */
export const daysLeftLabel = ({ date, today, labels = DEFAULT_LEFT }: { date: string; today: string; labels?: DaysLeftLabels }): string | null => {
  const days = daysBetween({ from: today, to: date })
  if (days < 0) return null
  return [labels.today, labels.tomorrow, labels.dayAfter][days] ?? labels.later(days)
}

/* ---------------- 예약 하나 ---------------- */

export type BookingState = 'upcoming' | 'past' | 'canceled'

/** 화면 문구 — 기본은 한국어. 다른 언어 화면이면 모두 바꾼다 */
export type BookingLabels = {
  /** 날짜 칸의 월 — "12월" */
  month: (month: number) => string
  /** 앞줄의 낭독 글자(화면에는 날짜 칸으로 보인다) — "12월 26일 " */
  day: (parts: { month: number; date: number }) => string
  /** 앞줄 — "토요일 오후 2:30" */
  when: (parts: ClockParts & { weekday: number }) => string
  left: DaysLeftLabels
  canceled: string
}

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']

const DEFAULT_LABELS: BookingLabels = {
  month: (month) => `${month}월`,
  day: ({ month, date }) => `${month}월 ${date}일 `,
  when: ({ weekday, period, hour, minute }) => `${WEEKDAYS[weekday]} ${period === 'am' ? '오전' : '오후'} ${hour}:${minute}`,
  left: DEFAULT_LEFT,
  canceled: '취소됨',
}

export type BookingAction = {
  label: string
  /** 먼저 권할 하나(시간 변경)만 accent — 테두리와 글자만 강조색이다 */
  tone?: 'accent'
  /** 다른 화면으로 가면 href(링크), 그 자리에서 창을 띄우면 onClick(버튼). 취소는 되묻고 나서 한다 */
  href?: string
  onClick?: () => void
}

type BookingCardProps = {
  /** 'YYYY-MM-DD' */
  date: string
  /** 'HH:MM'(24시간) */
  time: string
  /** 오늘 'YYYY-MM-DD' — 남은 날과 지난 예약 판정에 쓴다. 그 가게의 시간대로 센 날짜를 넘긴다 */
  today: string
  /** 가게·지점 */
  place: ReactNode
  /** 무엇을 예약했는지 — 시술·메뉴·인원 */
  content?: ReactNode
  person?: ReactNode
  /** 형식을 맞춘 금액("90,000원") */
  price?: ReactNode
  /** 기본은 날짜로 정한다(오늘까지는 upcoming, 지났으면 past). 취소된 예약은 canceled */
  state?: BookingState
  /** 취소 사유·환불 한 줄 — 이때 금액 줄은 비운다 */
  note?: ReactNode
  /** 한두 개. 다가오는 예약: 시간 변경·예약 취소, 지난 예약: 다시 예약·후기 쓰기 */
  actions?: BookingAction[]
  /** 제목 단계 — 상단 바의 h1 아래면 2(기본) */
  level?: 2 | 3
  labels?: BookingLabels
  className?: string
}

export const BookingCard = ({ date, time, today, place, content, person, price, state, note, actions = [], level = 2, labels = DEFAULT_LABELS, className }: BookingCardProps) => {
  const whenId = useId()
  const Heading = level === 2 ? 'h2' : 'h3'
  const { month, date: day, weekday } = dateParts(date)
  const left = daysLeftLabel({ date, today, labels: labels.left })
  const status: BookingState = state ?? (left === null ? 'past' : 'upcoming')

  return (
    <article className={className ? `kit-card kit-booking ${className}` : 'kit-card kit-booking'} data-state={status} aria-labelledby={whenId}>
      {/* 날짜 칸은 장식 — 같은 날짜를 앞줄의 낭독 글자가 읽는다 */}
      <div className="kit-booking-date" aria-hidden="true">
        <span className="kit-booking-month">{labels.month(month)}</span>
        <span className="kit-booking-day">{day}</span>
      </div>
      <div className="kit-booking-text">
        <Heading id={whenId} className="kit-booking-when">
          <span className="kit-sr">{labels.day({ month, date: day })}</span>
          <span>{labels.when({ weekday, ...clockParts(time) })}</span>
          {status === 'upcoming' && left && <> <span className="kit-booking-left">{left}</span></>}
          {status === 'canceled' && <> <span className="kit-state" data-tone="danger">{labels.canceled}</span></>}
        </Heading>
        <p className="kit-booking-place">{place}</p>
        {content && <p className="kit-booking-content">{content}</p>}
        {(person || price) && (
          <p className="kit-booking-meta">
            {person && <span className="kit-booking-person">{person}</span>}
            {price && <span className="kit-booking-price"> {price}</span>}
          </p>
        )}
        {note && <p className="kit-booking-note">{note}</p>}
      </div>
      {actions.length > 0 && (
        <div className="kit-actions">
          {actions.map(({ label, tone, href, onClick }) => {
            // 예약마다 같은 이름의 버튼이 되풀이된다 — 어느 예약의 버튼인지 앞줄을 설명으로 잇는다
            const shared = { className: 'kit-button kit-button-outline kit-button-small', 'data-tone': tone, 'aria-describedby': whenId, onClick }
            return href ? (
              <a key={label} href={href} {...shared}>
                {label}
              </a>
            ) : (
              <button key={label} type="button" {...shared}>
                {label}
              </button>
            )
          })}
        </div>
      )}
    </article>
  )
}

/* ---------------- 가장 가까운 예약 — 예약 탭의 첫 덩어리 ---------------- */

type BookingNextProps = {
  /** 남은 날 — daysLeftLabel의 "모레" */
  left: string
  /** 날짜 줄과 시각 줄 — "12월 26일 토요일" / "오후 2:30". 화면에서 가장 큰 글자다 */
  day: string
  time: string
  /** 무엇을 예약했는지 — "손칼국수 면 뽑기 수업" */
  name: string
  /** 예약 상세 — 날짜가 링크이고 덩어리 전체가 눌린다 */
  href: string
  onOpen?: () => void
  /** 그 수업·방·음식의 사진 — 날짜 옆 정사각. 없으면 글자가 폭을 다 쓴다 */
  photo?: { src: string; alt?: string }
  /** 가기 전에 확인하는 것 두세 줄 — 장소·인원·금액 */
  facts: { label: string; value: ReactNode }[]
  /** 가는 날에 쓰는 것 둘(.kit-button-outline) — 길 안내·시간 변경. 물리는 일(취소)을 나란히 두지 않는다 */
  actions?: ReactNode
  /** 예약 취소 — 아래 글자 버튼. 누르면 되묻는다 */
  cancel?: { label: string; onClick: () => void }
  className?: string
}

/** 언제 가면 되는지가 답이다 — 사진은 폭을 채우지 않고 날짜 옆에 선다(주문 화면의 사진 판과 갈린다). 목록의 예약은 BookingCard */
export const BookingNext = ({ left, day, time, name, href, onOpen, photo, facts, actions, cancel, className }: BookingNextProps) => {
  const id = useId()
  return (
    <section className={className ? `kit-first kit-visit ${className}` : 'kit-first kit-visit'} data-layout="visit" aria-labelledby={id}>
      <div className="kit-visit-text">
        <p className="kit-visit-left">{left}</p>
        <h2 className="kit-visit-when" id={id}>
          <a className="kit-visit-open" href={href} onClick={onOpen}>
            {day} <br />
            {time}
          </a>
        </h2>
        <p className="kit-visit-name">
          <span>{name}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </p>
      </div>
      {photo && <img className="kit-visit-photo" src={photo.src} alt={photo.alt ?? ''} />}
      <dl className="kit-visit-facts">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {actions && <div className="kit-visit-actions">{actions}</div>}
      {cancel && (
        <button type="button" className="kit-visit-cancel" aria-describedby={id} onClick={cancel.onClick}>
          {cancel.label}
        </button>
      )}
    </section>
  )
}

/* ---------------- 탭 — 다가오는 예약 | 지난 예약 ---------------- */

type BookingTabsProps = {
  /** 탭 줄의 이름 — "예약" */
  label: string
  /** 두 칸(많아야 셋). 개수는 이름 안에 적는다 — "다가오는 예약 2" */
  tabs: { value: string; label: ReactNode }[]
  value: string
  onChange: (value: string) => void
  /** 고른 탭의 목록 — BookingCard들 또는 BookingEmpty */
  children: ReactNode
}

/** 폭 똑같은 탭과 그 목록. Tab 키는 고른 탭 하나에만 서고, 좌우 화살표·Home·End로 옮기면 바로 고른다 */
export const BookingTabs = ({ label, tabs, value, onChange, children }: BookingTabsProps) => {
  const baseId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const current = tabs.findIndex((tab) => tab.value === value)

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    // Alt+왼쪽은 브라우저의 뒤로 가기다 — 수식 키와 함께 누른 화살표는 받지 않는다
    if (event.altKey || event.ctrlKey || event.metaKey) return
    // 오른쪽에서 왼쪽으로 쓰는 글이면 화살표의 앞뒤가 뒤집힌다
    const forward = getComputedStyle(event.currentTarget).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const backward = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight'
    const next = { [forward]: (current + 1) % tabs.length, [backward]: (current - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChange(tabs[next].value)
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus()
  }

  return (
    <>
      <div ref={listRef} className="kit-tabs" role="tablist" aria-label={label} data-fill="" onKeyDown={move}>
        {tabs.map((tab, index) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`${baseId}-tab-${index}`}
            className="kit-tab"
            aria-selected={index === current}
            aria-controls={`${baseId}-panel`}
            tabIndex={index === current ? 0 : -1}
            onClick={() => onChange(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="kit-bookings" role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${current}`}>
        {children}
      </div>
    </>
  )
}

/* ---------------- 예약 없음 ---------------- */

type BookingEmptyProps = {
  /** 선 아이콘 하나(icons.ts의 calendar-check 40) — aria-hidden */
  icon?: ReactNode
  title: ReactNode
  sub?: ReactNode
  /** 버튼 0~1개 — .kit-button.kit-button-outline */
  action?: ReactNode
  level?: 2 | 3
}

export const BookingEmpty = ({ icon, title, sub, action, level = 2 }: BookingEmptyProps) => {
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <div className="kit-bookings-empty">
      {icon}
      <Heading className="kit-bookings-empty-title">{title}</Heading>
      {sub && <p className="kit-bookings-empty-sub">{sub}</p>}
      {action}
    </div>
  )
}
