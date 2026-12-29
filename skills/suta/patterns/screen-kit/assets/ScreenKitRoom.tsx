import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import './screen-kit.css'
import './screen-kit-room.css'

import { dayParts, monthDays, monthGrid, monthOf, moveDay, shiftMonth, tabStopDay, type DayRules, type DayState, type MonthDay } from './monthGrid'
import { inSlotRange, pickSlotRange, slotRangeTime, type SlotRange } from './slotRange'

/* screen-kit 방·장소 예약 웹의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다. 모양은 screen-kit-room.css,
 * 날짜 판정은 monthGrid.ts, 이어진 시간 구간은 slotRange.ts가 맡는다. 사이트 머리·바닥글은 여기에 없다(사이트 부품).
 * 화면 하나를 조립한 순서는 screen-kit-room.css의 머리 주석에 있다. 문구는 모두 prop이고 기본은 한국어다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

/** 이 파일의 선 아이콘 — layout-principles 아이콘 한 벌과 같은 24칸·둥근 끝 */
const Line = ({ size = 24, width = 1.75, children }: { size?: number; width?: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

const PrevIcon = () => (
  <Line size={20}>
    <path d="m15 18-6-6 6-6" />
  </Line>
)

const NextIcon = ({ size = 20, width }: { size?: number; width?: number }) => (
  <Line size={size} width={width}>
    <path d="m9 18 6-6-6-6" />
  </Line>
)

/* ---------------- 사진 묶음 ---------------- */

export type RoomPhoto = {
  src: string
  /** 사진에 보이는 것. 옆에 같은 이름이 글자로 있으면 "" */
  alt: string
  width?: number
  height?: number
  /** 잘릴 때 남길 자리(CSS object-position) — "42% 50%" */
  position?: string
}

const Photo = ({ photo, eager = false }: { photo: RoomPhoto; eager?: boolean }) => (
  <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading={eager ? 'eager' : 'lazy'} decoding="async" style={photo.position ? { objectPosition: photo.position } : undefined} />
)

type RoomPhotosProps = {
  /** 묶음의 이름 — "창가방 사진" */
  label: string
  /** 앞의 세 장이 넓은 화면의 첫 화면에 선다(큰 1 + 작은 2). 폰은 모두 옆으로 넘긴다 */
  photos: RoomPhoto[]
  /** 넓은 화면의 "사진 5장 모두 보기" — 사진 창(RoomAlbum을 담은 Modal)을 연다. 없으면 버튼을 두지 않는다 */
  onOpenAll?: () => void
  labels?: Partial<{ openAll: (count: number) => string; position: (at: { index: number; count: number }) => string }>
  className?: string
}

/** 폭 전체 사진 묶음 — 넓은 화면은 큰 한 장 + 작은 두 장, 폰은 한 장씩 옆으로 넘기고 오른쪽 아래에 "1 / 5".
 * 방을 바꾸면 key를 바꿔 첫 사진부터 다시 보인다: <RoomPhotos key={room} … /> */
export const RoomPhotos = ({ label, photos, onOpenAll, labels, className }: RoomPhotosProps) => {
  const text = { openAll: (count: number) => `사진 ${count}장 모두 보기`, position: ({ index, count }: { index: number; count: number }) => `${index} / ${count}`, ...labels }
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(1)
  const [scrolls, setScrolls] = useState(false)

  // 옆으로 넘어갈 때만 Tab이 서게 한다 — 넓은 화면의 사진 묶음은 스크롤되지 않아 멈출 까닭이 없다
  useEffect(function 넘길수있는지보기() {
    const track = trackRef.current
    if (!track || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setScrolls(track.scrollWidth > track.clientWidth + 1))
    observer.observe(track)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={cx('kit-room-photos', className)}>
      <div
        ref={trackRef}
        className="kit-room-photos-track"
        tabIndex={scrolls ? 0 : undefined}
        role="group"
        aria-label={label}
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget
          if (clientWidth > 0) setIndex(Math.round(Math.abs(scrollLeft) / clientWidth) + 1)
        }}
      >
        {photos.map((photo, at) => (
          <Photo key={photo.src} photo={photo} eager={at < 3} />
        ))}
      </div>
      {onOpenAll && (
        <button type="button" className="kit-room-photos-all" onClick={onOpenAll}>
          {text.openAll(photos.length)}
        </button>
      )}
      {photos.length > 1 && <span className="kit-room-photos-count">{text.position({ index, count: photos.length })}</span>}
    </div>
  )
}

type RoomAlbumProps = {
  /** 제목의 id — 창(Modal)의 labelledBy와 같게 */
  titleId: string
  title: ReactNode
  photos: RoomPhoto[]
  onClose: () => void
  closeLabel?: string
}

/** 사진 창의 안쪽. 창 자체는 modal-dialog 패턴이 맡는다(포커스 가두기·Esc·닫은 자리의 두 번째 누름 막기):
 * <Modal open={open} onClose={close} labelledBy="album" className="kit-room-album"><RoomAlbum titleId="album" … /></Modal> */
export const RoomAlbum = ({ titleId, title, photos, onClose, closeLabel = '닫기' }: RoomAlbumProps) => (
  <>
    <div className="kit-room-album-head">
      <h2 id={titleId}>{title}</h2>
      <button type="button" className="kit-room-round" onClick={onClose} aria-label={closeLabel}>
        <Line>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </Line>
      </button>
    </div>
    <div className="kit-room-album-list">
      {photos.map((photo, at) => (
        <Photo key={photo.src} photo={{ ...photo, position: undefined }} eager={at < 2} />
      ))}
    </div>
  </>
)

/* ---------------- 방 고르기·소개·사실 네 칸 ---------------- */

type RoomTabsProps = {
  /** 고르기의 이름 — "방" */
  label: string
  /** 라디오 묶음의 name */
  name: string
  value: string
  onChange: (value: string) => void
  /** meta는 이름 옆 한 토막 — "4인" */
  rooms: { value: string; name: ReactNode; meta?: ReactNode }[]
  className?: string
}

export const RoomTabs = ({ label, name, value, onChange, rooms, className }: RoomTabsProps) => (
  <div className={cx('kit-room-tabs', className)} role="radiogroup" aria-label={label}>
    {rooms.map((room) => (
      <label key={room.value} className="kit-room-tab">
        <input type="radio" name={name} value={room.value} checked={room.value === value} onChange={() => onChange(room.value)} />
        {room.name}
        {room.meta && <small> {room.meta}</small>}
      </label>
    ))}
  </div>
)

type RoomIntroProps = { name: ReactNode; lead?: ReactNode; level?: 1 | 2 }

/** 방 이름(가장 큰 글자)과 두 줄 소개. 소개 안의 <br />은 넓은 화면에서만 듣는다 */
export const RoomIntro = ({ name, lead, level = 1 }: RoomIntroProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className="kit-room-intro">
      <Heading className="kit-room-name">{name}</Heading>
      {lead && <p className="kit-room-lead">{lead}</p>}
    </div>
  )
}

type RoomFactsProps = {
  /** 네 칸이 기준이다(좁은 화면은 두 칸씩). 아이콘은 icons.ts의 24칸 선 아이콘 */
  facts: { icon?: ReactNode; title: ReactNode; note?: ReactNode }[]
  className?: string
}

export const RoomFacts = ({ facts, className }: RoomFactsProps) => (
  <ul className={cx('kit-room-facts', className)}>
    {facts.map((fact, index) => (
      <li key={index}>
        {fact.icon}
        <b>{fact.title}</b>
        {fact.note && <span>{fact.note}</span>}
      </li>
    ))}
  </ul>
)

/* ---------------- 날짜와 시간 ---------------- */

type RoomWhenProps = {
  /** 예약 패널의 날짜·시간 칸이 데려오는 자리 */
  id?: string
  title: ReactNode
  /** RoomDays */
  days: ReactNode
  /** 고른 날의 이름("1월 9일 토요일") — 넓은 화면에서 시간 칸 위에 선다. 폰은 바로 위 날짜 띠가 말한다 */
  dayTitle?: ReactNode
  /** RoomSlots · 도움말(.kit-room-hint) · RoomPeople */
  children: ReactNode
  className?: string
}

export const RoomWhen = ({ id, title, days, dayTitle, children, className }: RoomWhenProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-room-when', className)} aria-labelledby={titleId}>
      <h2 id={titleId} className="kit-room-when-title">
        {title}
      </h2>
      <div className="kit-room-when-grid">
        {days}
        <div className="kit-room-times">
          {dayTitle && <p className="kit-room-sub">{dayTitle}</p>}
          {children}
        </div>
      </div>
    </section>
  )
}

type RoomDaysLabels = {
  /** 달력의 이름 — "2027년 1월" */
  month: (at: { year: number; month: number }) => string
  /** 요일 머리 일요일부터 — 보이는 한 글자 */
  weekdays: string[]
  /** 요일 머리의 온 이름(낭독) */
  weekdaysFull: string[]
  /** 날의 이름에서 보이는 숫자의 앞과 뒤 — "1월 " 9 "일 토요일". 보이는 숫자가 이름 안의 한 낱말이어야 음성 명령으로 누른다(aria-label로 덮지 않는다) */
  day: (at: { month: number; weekday: string }) => { before: string; after: string }
  /** 못 고르는 까닭 — 날의 이름 끝에 붙는다 */
  states: Record<Exclude<DayState, 'open'>, string>
  prev: string
  next: string
  /** 폰 — 달력 펼치기·접기 */
  open: string
  close: string
  /** 폰 날짜 띠의 이름 */
  strip: string
  /** 폰 날짜 띠의 끝 — 다음 달로. 보이는 글자와 낭독 글자 */
  more: (month: number) => { text: string; label: string }
}

const DAYS_LABELS: RoomDaysLabels = {
  month: ({ year, month }) => `${year}년 ${month}월`,
  weekdays: ['일', '월', '화', '수', '목', '금', '토'],
  weekdaysFull: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  day: ({ month, weekday }) => ({ before: `${month}월 `, after: `일 ${weekday}` }),
  states: { past: '지난 날', beyond: '아직 예약을 받지 않아요', closed: '쉬는 날', full: '예약이 찼어요' },
  prev: '이전 달',
  next: '다음 달',
  open: '달력',
  close: '접기',
  strip: '날짜',
  more: (month) => ({ text: `${month}월`, label: '보기' }),
}

type RoomDaysProps = DayRules & {
  /** 고른 날 'YYYY-MM-DD' — 아직이면 null */
  value: string | null
  onChange: (date: string) => void
  /** 오늘 — monthGrid.ts의 calendarDay({ at: new Date(), timeZone: 'Asia/Seoul' }) */
  today?: string
  /** 한 주의 시작 — 0 일요일(기본), 1 월요일 */
  weekStart?: number
  /** 달력 아래 한 줄 — "줄 그은 날은 예약이 찼어요." */
  hint?: ReactNode
  labels?: Partial<RoomDaysLabels>
  className?: string
}

const isRtl = (element: Element) => getComputedStyle(element).direction === 'rtl'

/** 넓은 화면은 한 달 달력, 폰은 옆으로 넘기는 날짜 띠 + "달력"을 누르면 같은 달력이 펼쳐진다 */
export const RoomDays = ({ value, onChange, today, weekStart = 0, hint, labels, className, ...rules }: RoomDaysProps) => {
  const { min, max } = rules
  const text = { ...DAYS_LABELS, ...labels }
  const [month, setMonth] = useState(() => monthOf(value ?? min ?? today ?? calendarFallback()))
  const [focused, setFocused] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  // 다시 그린 뒤 초점을 옮길 자리 — 방향키로 간 날(grid)·날짜 띠에서 고른 날(strip)
  const focusNext = useRef<'grid' | 'strip' | null>(null)

  const { year, month: number } = dayParts(`${month}-01`)
  const nextMonth = shiftMonth({ month, by: 1 })
  const hasPrev = min === undefined || month > monthOf(min)
  const hasNext = max === undefined || month < monthOf(max)
  const stop = tabStopDay({ month, selected: value, focused, min, max })
  const stripDays = monthDays({ month, ...rules }).filter((day) => day.state !== 'past' && day.state !== 'beyond')

  useEffect(
    function 고른날의달보이기() {
      if (value !== null) setMonth(monthOf(value))
    },
    [value],
  )

  useLayoutEffect(function 초점옮기기() {
    const target = focusNext.current
    if (!target) return
    focusNext.current = null
    const query = (selector: string) => rootRef.current?.querySelector<HTMLElement>(selector)
    // 띠에 고른 날이 없으면(다음 달로 넘긴 직후) 고를 수 있는 첫 날에 선다
    const found = target === 'grid' ? query('.kit-room-day[tabindex="0"]') : (query('.kit-room-strip [aria-pressed="true"]') ?? query('.kit-room-strip [data-date]:not(:disabled)'))
    found?.focus({ preventScroll: true })
  })

  // 폰 날짜 띠 — 고른 날의 앞에 이틀쯤 보이게 옮긴다. 넓은 화면에서는 폭이 0이라, 폰 폭이 되는 순간에도 한 번 맞춘다
  useEffect(
    function 고른날보이는자리로() {
      const strip = stripRef.current
      if (!strip || open) return
      const seek = () => {
        const days = [...strip.querySelectorAll<HTMLElement>('[data-date]')]
        const chosen = days.findIndex((day) => day.getAttribute('aria-pressed') === 'true')
        // 양쪽 방향에서 같은 셈 — 오른쪽에서 왼쪽으로 쓰는 화면은 scrollLeft가 음수다
        strip.scrollLeft = chosen < 3 ? 0 : days[chosen - 2].offsetLeft - days[0].offsetLeft
      }
      seek()
      if (typeof ResizeObserver === 'undefined') return
      let shown = strip.clientWidth > 0
      const observer = new ResizeObserver(() => {
        const visible = strip.clientWidth > 0
        if (visible && !shown) seek()
        shown = visible
      })
      observer.observe(strip)
      return () => observer.disconnect()
    },
    // value를 넣지 않는다 — 띠에서 누른 날이 손가락 밑에서 미끄러지면 안 된다
    [month, open],
  )

  const turn = (by: number) => {
    if (by < 0 ? !hasPrev : !hasNext) return
    setFocused(null)
    setMonth(shiftMonth({ month, by }))
  }

  const pick = (day: MonthDay) => {
    if (day.state !== 'open') return
    if (open) focusNext.current = 'strip'
    setOpen(false)
    setFocused(null)
    onChange(day.date)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const next = moveDay({ date: stop, key: event.key, shift: event.shiftKey, rtl: isRtl(event.currentTarget), weekStart, min, max })
    if (next === null) return
    event.preventDefault()
    // 예약을 받는 첫날·마지막 날에서 더 누르면 제자리다. 다시 그리지 않으므로 옮기라는 표시를 남기지 않는다 —
    // 남기면 다음에 시간 칸이나 인원을 눌렀을 때 초점이 달력으로 튄다
    if (next === stop) return
    focusNext.current = 'grid'
    setFocused(next)
    setMonth(monthOf(next))
  }

  const order = Array.from({ length: 7 }, (_, index) => (index + weekStart) % 7)
  const more = text.more(dayParts(`${nextMonth}-01`).month)

  return (
    <div ref={rootRef} className={cx('kit-room-days', className)} data-open={open ? '' : undefined}>
      <div className="kit-room-sub">
        <span className="kit-room-month" aria-live="polite">
          {text.month({ year, month: number })}
        </span>
        <span className="kit-room-turn">
          <button type="button" className="kit-room-round" aria-label={text.prev} aria-disabled={hasPrev ? undefined : true} onClick={() => turn(-1)}>
            <PrevIcon />
          </button>
          <button type="button" className="kit-room-round" aria-label={text.next} aria-disabled={hasNext ? undefined : true} onClick={() => turn(1)}>
            <NextIcon />
          </button>
        </span>
        <button type="button" className="kit-room-quiet kit-room-days-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? text.close : text.open}
        </button>
      </div>

      <div ref={stripRef} className="kit-room-strip" role="group" aria-label={text.strip}>
        {stripDays.map((day) => (
          <button key={day.date} type="button" data-date={day.date} data-state={day.state} aria-pressed={day.date === value} disabled={day.state !== 'open'} onClick={() => pick(day)}>
            <small>{text.weekdays[day.weekday]}</small> <span>{day.day}</span>
            {day.state !== 'open' && <span className="kit-sr"> {text.states[day.state]}</span>}
          </button>
        ))}
        {hasNext && (
          <button
            type="button"
            className="kit-room-strip-more"
            onClick={() => {
              focusNext.current = 'strip'
              turn(1)
            }}
          >
            {more.text}
            <span className="kit-sr"> {more.label}</span>
            <NextIcon size={16} width={2} />
          </button>
        )}
      </div>

      <table className="kit-room-cal" role="grid" aria-label={text.month({ year, month: number })} onKeyDown={handleKeyDown}>
        <thead>
          <tr>
            {order.map((weekday) => (
              <th key={weekday} scope="col" abbr={text.weekdaysFull[weekday]}>
                {text.weekdays[weekday]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid({ month, weekStart, ...rules }).map((week, row) => (
            <tr key={row}>
              {week.map((day, column) => {
                if (!day) return <td key={column} />
                const name = text.day({ month: number, weekday: text.weekdaysFull[day.weekday] })
                return (
                  <td key={column}>
                    {/* 못 고르는 날도 disabled가 아니라 aria-disabled다 — 초점이 서야 왜 못 고르는지 읽힌다 */}
                    <button
                      type="button"
                      className="kit-room-day"
                      data-state={day.state}
                      tabIndex={day.date === stop ? 0 : -1}
                      aria-pressed={day.state === 'open' ? day.date === value : undefined}
                      aria-disabled={day.state === 'open' ? undefined : true}
                      aria-current={day.date === today ? 'date' : undefined}
                      onClick={() => {
                        setFocused(day.date)
                        pick(day)
                      }}
                    >
                      <span className="kit-sr">{name.before}</span>
                      <span className="kit-room-day-number">{day.day}</span>
                      <span className="kit-sr">
                        {name.after}
                        {day.state !== 'open' && `, ${text.states[day.state]}`}
                      </span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {hint && <p className="kit-room-hint">{hint}</p>}
    </div>
  )
}

/** 고른 날도 첫날도 오늘도 받지 못했을 때만 — 기기의 이번 달 */
const calendarFallback = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
}

/* ---------------- 시간 칸 — 이어진 구간이 한 덩어리로 ---------------- */

export type SlotRun = { start: number; end: number; row: number; column: number; span: number }

/** 고른 구간을 줄마다 한 덩어리로 자른다 — 세 칸씩 놓인 격자에서 구간이 줄을 넘으면 덩어리가 둘이 된다 */
export const slotRuns = ({ range, columns }: { range: SlotRange; columns: number }): SlotRun[] => {
  const runs: SlotRun[] = []
  if (range === null) return runs
  for (let start = range.start; start <= range.end; ) {
    const column = start % columns
    const end = Math.min(range.end, start + columns - 1 - column)
    runs.push({ start, end, row: Math.floor(start / columns) + 1, column: column + 1, span: end - start + 1 })
    start = end + 1
  }
  return runs
}

type RoomSlotsLabels = {
  /** 한 덩어리 — "18:00–20:00, 2시간". hours는 분을 60으로 나눈 값 */
  whole: (at: { from: string; to: string; hours: number }) => string
  /** 줄이 바뀔 때 앞 덩어리·뒤 덩어리 */
  start: (at: { from: string }) => string
  end: (at: { to: string; hours: number }) => string
  taken: string
}

const SLOT_LABELS: RoomSlotsLabels = {
  whole: ({ from, to, hours }) => `${from}–${to}, ${hours}시간`,
  start: ({ from }) => `${from}부터`,
  end: ({ to, hours }) => `${to}까지, ${hours}시간`,
  taken: '예약됨',
}

type RoomSlotsProps = {
  /** 묶음의 이름 — "시간" */
  label: string
  /** 칸의 시작 시각 — slotRange.ts의 timeSlots({ from: '11:00', to: '20:00', stepMinutes: 60 }) */
  slots: readonly string[]
  range: SlotRange
  onChange: (range: SlotRange) => void
  /** 이미 예약된 칸 번호 */
  blocked?: ReadonlySet<number>
  /** 한 번에 빌릴 수 있는 칸 수 */
  maxLength?: number
  stepMinutes?: number
  columns?: number
  labels?: Partial<RoomSlotsLabels>
  className?: string
}

const NO_BLOCKED: ReadonlySet<number> = new Set()

/** 칸은 모두 그대로 두고 고른 구간 위에 덩어리를 얹는다 — 칸을 합쳐 버리면 방금 누른 버튼이 사라져 초점을 잃고, 끝 칸을 다시 누를 수 없다 */
export const RoomSlots = ({ label, slots, range, onChange, blocked = NO_BLOCKED, maxLength, stepMinutes = 60, columns = 3, labels, className }: RoomSlotsProps) => {
  const text = { ...SLOT_LABELS, ...labels }
  const runs = slotRuns({ range, columns })
  const time = slotRangeTime({ slots, range, stepMinutes })
  const hours = time ? time.minutes / 60 : 0
  const summary = time ? text.whole({ ...time, hours }) : ''
  const textOf = (at: number) => {
    if (!time || range === null) return ''
    if (runs.length > 1) {
      if (at === 0) return text.start(time)
      return at === runs.length - 1 ? text.end({ ...time, hours }) : ''
    }
    return range.start === range.end ? time.from : summary
  }

  return (
    <div className={cx('kit-room-slots', className)} role="group" aria-label={label} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {slots.map((slot, index) => {
        const pressed = inSlotRange({ range, index })
        const joined = pressed && inSlotRange({ range, index: index + 1 }) && (index + 1) % columns !== 0
        const taken = blocked.has(index)
        return (
          <button
            key={slot}
            type="button"
            className="kit-room-slot"
            style={{ gridColumn: (index % columns) + 1, gridRow: Math.floor(index / columns) + 1 }}
            aria-pressed={pressed}
            data-joined={joined ? '' : undefined}
            disabled={taken}
            onClick={() => onChange(pickSlotRange({ range, index, blocked, maxLength }))}
          >
            <span className={pressed ? 'kit-sr' : undefined}>{slot}</span>
            {taken && <span className="kit-sr"> {text.taken}</span>}
          </button>
        )
      })}
      {runs.map((run, at) => (
        <span key={run.row} className="kit-room-run" aria-hidden="true" style={{ gridColumn: `${run.column} / span ${run.span}`, gridRow: run.row }}>
          {textOf(at)}
        </span>
      ))}
      <span className="kit-sr" role="status">
        {summary}
      </span>
    </div>
  )
}

/* ---------------- 인원 ---------------- */

type RoomPeopleProps = {
  /** 예약 패널의 인원 칸이 데려오는 자리 */
  id?: string
  label: ReactNode
  value: number
  onChange: (value: number) => void
  min?: number
  max: number
  /** 보이는 값 — "4명" */
  format?: (value: number) => string
  labels?: { less: string; more: string }
  className?: string
}

export const RoomPeople = ({ id, label, value, onChange, min = 1, max, format = (count) => `${count}명`, labels = { less: '한 명 줄이기', more: '한 명 늘리기' }, className }: RoomPeopleProps) => {
  // 끝에 닿은 버튼은 disabled가 아니라 aria-disabled — 방금 누른 버튼이 초점을 잃지 않는다
  const step = ({ by, name, children }: { by: number; name: string; children: ReactNode }) => {
    const blocked = value + by < min || value + by > max
    return (
      <button type="button" className="kit-room-step" aria-label={name} aria-disabled={blocked ? true : undefined} onClick={() => !blocked && onChange(value + by)}>
        <Line size={18}>{children}</Line>
      </button>
    )
  }
  return (
    <div id={id} className={cx('kit-room-people', className)}>
      <span>{label}</span>
      {step({ by: -1, name: labels.less, children: <path d="M5 12h14" /> })}
      <output>{format(value)}</output>
      {step({
        by: 1,
        name: labels.more,
        children: (
          <>
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </>
        ),
      })}
    </div>
  )
}

/* ---------------- 예약 패널·머리로 이어 가기·폰 하단 바 ---------------- */

type RoomPanelProps = {
  /** 보조 영역의 이름 — "예약 내용" */
  label: string
  name: ReactNode
  /** 값의 단위 — "1시간 10,000원" */
  rate?: ReactNode
  /** 윤곽선 한 덩어리의 칸. 누르면 고르는 자리(href)로 간다. value가 null이면 placeholder를 옅게 */
  fields: { label: ReactNode; value: ReactNode | null; placeholder?: ReactNode; href: string; wide?: boolean }[]
  /** 아직 고르지 않았으면 넘기지 않는다 — 0원을 보이지 않는다 */
  total?: { label: ReactNode; calc?: ReactNode; value: ReactNode }
  /** 주 버튼 하나(.kit-button). 못 누를 때는 disabled로 두고 할 일을 버튼 글자로 — "시간을 골라 주세요" */
  action: ReactNode
  note?: ReactNode
  ref?: RefObject<HTMLElement | null>
  className?: string
}

export const RoomPanel = ({ label, name, rate, fields, total, action, note, ref, className }: RoomPanelProps) => (
  <aside ref={ref} className={cx('kit-room-panel', className)} aria-label={label}>
    <p className="kit-room-rate">
      <b>{name}</b> {rate && <span>{rate}</span>}
    </p>
    {/* layout-audit-ignore: nested-card — 카드가 아니라 고른 값 세 개를 한 덩어리로 묶은 입력칸이다. 칸마다 테두리를 두르지 않는다 */}
    <div className="kit-room-fields">
      {fields.map((field, index) => (
        <a key={index} href={field.href} data-wide={field.wide ? '' : undefined}>
          <small>{field.label}</small> <b data-empty={field.value === null ? '' : undefined}>{field.value ?? field.placeholder}</b>
        </a>
      ))}
    </div>
    {total && (
      <p className="kit-room-total">
        <span>
          {total.label} {total.calc && <small>{total.calc}</small>}
        </span>{' '}
        <b>{total.value}</b>
      </p>
    )}
    {action}
    {note && <p className="kit-room-note">{note}</p>}
  </aside>
)

/** 요소가 화면 위로 다 지나갔는가 — 예약 패널이 지나가면 사이트 머리에 RoomCarry를 넣어 값과 버튼을 이어받는다.
 * offset은 붙어 있는 머리의 높이 + 여유. 폰처럼 패널이 그려지지 않은 화면에서는 늘 false다 */
export const usePassed = ({ ref, offset = 90 }: { ref: RefObject<HTMLElement | null>; offset?: number }) => {
  const [passed, setPassed] = useState(false)
  useEffect(
    function 지나갔는지보기() {
      const target = ref.current
      if (!target || typeof IntersectionObserver === 'undefined') return
      const observer = new IntersectionObserver((entries) => {
        const last = entries[entries.length - 1]
        setPassed(!last.isIntersecting && last.boundingClientRect.height > 0 && last.boundingClientRect.top < 0)
      }, { rootMargin: `-${offset}px 0px 0px` })
      observer.observe(target)
      return () => observer.disconnect()
    },
    [ref, offset],
  )
  return passed
}

type RoomCarryProps = { when: ReactNode; total?: ReactNode; action: ReactNode; className?: string }

/** 사이트 머리의 오른쪽 끝에 넣는 한 줄 — "창가방, 1월 9일 (토) 18:00–20:00", "20,000원", [예약하기]. 틀 1180 이하에서는 사이트 메뉴와 부딪히지 않게 앞 글을 숨긴다 */
export const RoomCarry = ({ when, total, action, className }: RoomCarryProps) => (
  <div className={cx('kit-room-carry', className)}>
    <span>{when}</span>
    {total && <b>{total}</b>}
    {action}
  </div>
)

type RoomBarProps = {
  /** 합계. 아직이면 단위 값 — "1시간 10,000원" */
  total: ReactNode
  /** 고른 것 또는 할 일 — "시간을 골라 주세요" */
  note?: ReactNode
  action: ReactNode
  /** 본문 밖에 붙는 바라 낭독 목차에 뜰 이름 */
  label?: string
  className?: string
}

/** 폰 하단 바 — 화면 틀(.kit-screen)의 맨 끝(바닥글 뒤)에 둔다. 넓은 화면에서는 예약 패널이 대신하고 이 바는 사라진다 */
export const RoomBar = ({ total, note, action, label = '예약 내용', className }: RoomBarProps) => (
  <div className={cx('kit-room-bar', className)} role="region" aria-label={label}>
    <p>
      <b>{total}</b> {note && <small>{note}</small>}
    </p>
    {action}
  </div>
)

/* ---------------- 안내 줄·식사·다른 방 ---------------- */

export type RoomRow = { label: ReactNode; value: ReactNode }

type RoomRowsProps = { rows: RoomRow[]; className?: string }

/** 이름과 값이 짝인 줄 — 이용 안내·길 안내 */
export const RoomRows = ({ rows, className }: RoomRowsProps) => (
  <dl className={cx('kit-room-rows', className)}>
    {rows.map((row, index) => (
      <div key={index}>
        <dt>{row.label}</dt>
        <dd>{row.value}</dd>
      </div>
    ))}
  </dl>
)

type RoomGuideProps = { title: ReactNode; rows: RoomRow[]; className?: string }

export const RoomGuide = ({ title, rows, className }: RoomGuideProps) => (
  <section className={cx('kit-room-guide', className)}>
    <h2 className="kit-room-heading">{title}</h2>
    <RoomRows rows={rows} />
  </section>
)

type RoomFoodProps = {
  /** 두 줄 제목 — 줄을 나눌 자리에 <br /> */
  title: ReactNode
  lead?: ReactNode
  items: { name: ReactNode; note?: ReactNode; price: ReactNode }[]
  more?: { label: ReactNode; href: string }
  photo: RoomPhoto
  className?: string
}

/** 메뉴 줄 + 오른쪽 끝까지 붙는 사진. 글의 폭은 예약 패널의 폭과 같다 */
export const RoomFood = ({ title, lead, items, more, photo, className }: RoomFoodProps) => (
  <section className={cx('kit-room-food', className)}>
    <div className="kit-room-food-text">
      <h2 className="kit-room-food-title">{title}</h2>
      {lead && <p className="kit-room-food-lead">{lead}</p>}
      <ul className="kit-room-menu">
        {items.map((item, index) => (
          <li key={index}>
            <span>
              {item.name} {item.note && <small>{item.note}</small>}
            </span>
            <b>{item.price}</b>
          </li>
        ))}
      </ul>
      {more && (
        <a className="kit-room-more" href={more.href}>
          {more.label}
          <NextIcon size={18} width={2} />
        </a>
      )}
    </div>
    <Photo photo={photo} />
  </section>
)

type RoomOthersProps = {
  title: ReactNode
  /** 둘이 기준이다 — 큰 방을 앞에 두면 7 : 5로 선다. 셋부터는 같은 폭 */
  rooms: { name: ReactNode; meta?: ReactNode; price: ReactNode; note?: ReactNode; href: string; photo: RoomPhoto; onClick?: () => void }[]
  className?: string
}

export const RoomOthers = ({ title, rooms, className }: RoomOthersProps) => (
  <section className={cx('kit-room-others', className)}>
    <h2 className="kit-room-heading">{title}</h2>
    <ul className="kit-room-pair">
      {rooms.map((room, index) => (
        <li key={index}>
          <a href={room.href} onClick={room.onClick}>
            <Photo photo={room.photo} />
            <span className="kit-room-pair-head">
              <b>
                {room.name}
                {room.meta && <small> {room.meta}</small>}
              </b>{' '}
              <span>{room.price}</span>
            </span>{' '}
            {room.note && <span className="kit-room-pair-note">{room.note}</span>}
          </a>
        </li>
      ))}
    </ul>
  </section>
)

/* ---------------- 예약 완료·길 안내 ---------------- */

const DoneIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <circle cx="12" cy="12" r="10.25" fill="currentColor" />
    <path className="kit-room-done-check" d="m7.6 12.3 3 3 5.8-6.2" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

type RoomDoneProps = {
  /** 끝난 일 한 마디 — "예약했어요". 취소한 뒤에는 비우고 title에 "예약을 취소했어요"를 적는다 — 날짜가 그대로 크면 아직 예약된 화면으로 읽힌다 */
  status?: ReactNode
  /** 화면이 답하는 값 — 날짜와 시간. 줄을 나눌 자리에 <br /> */
  title: ReactNode
  lead?: ReactNode
  /** 네 칸 — 예약번호·방·시간·이용료 */
  facts: { label: ReactNode; value: ReactNode }[]
  /** 윤곽선 버튼 하나 + 글자 버튼(.kit-room-quiet) 하나. 채운 버튼은 두지 않는다 — 할 일은 이미 끝났다(취소한 뒤의 "다시 예약하기"는 새로 할 일이라 채운다) */
  actions?: ReactNode
  photo: RoomPhoto
  icon?: ReactNode
  className?: string
}

export const RoomDone = ({ status, title, lead, facts, actions, photo, icon = <DoneIcon />, className }: RoomDoneProps) => (
  <section className={cx('kit-room-done', className)}>
    <div className="kit-room-done-text">
      {status && (
        <p className="kit-room-done-status">
          {icon}
          {status}
        </p>
      )}
      <h1 className="kit-room-done-title">{title}</h1>
      {lead && <p className="kit-room-done-lead">{lead}</p>}
      <dl className="kit-room-done-facts">
        {facts.map((fact, index) => (
          <div key={index}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      {actions && <div className="kit-room-done-actions">{actions}</div>}
    </div>
    <div className="kit-room-done-photo">
      <Photo photo={photo} eager />
    </div>
  </section>
)

type RoomVisitProps = {
  title: ReactNode
  /** 주소 — 제목 다음으로 큰 글자 */
  address: ReactNode
  /** 어느 출구로 나와 어디서 꺾는지 */
  lead?: ReactNode
  rows?: RoomRow[]
  /** "길 찾기" 버튼(.kit-button) */
  action?: ReactNode
  /** 지도 그림(svg·img·지도 위젯) — 이 부품은 768 : 520(폰 390 : 280) 자리만 잡는다. svg에는 preserveAspectRatio="xMidYMid slice"를 단다(사이 폭에서 옆이 비지 않게) */
  map: ReactNode
  /** 폰(틀 600 이하)에 다른 그림을 쓸 때 — 글자 크기는 두고 길만 줄인 지도 */
  mapPhone?: ReactNode
  /** 그림이면 무엇이 보이는지. 만질 수 있는 지도면 비우고 위젯이 스스로 이름을 갖게 한다 */
  mapLabel?: string
  className?: string
}

export const RoomVisit = ({ title, address, lead, rows = [], action, map, mapPhone, mapLabel, className }: RoomVisitProps) => (
  <section className={cx('kit-room-visit', className)}>
    <div className="kit-room-map" role={mapLabel ? 'img' : undefined} aria-label={mapLabel}>
      <div data-for={mapPhone ? 'wide' : undefined}>{map}</div>
      {mapPhone && <div data-for="phone">{mapPhone}</div>}
    </div>
    <div className="kit-room-visit-text">
      <h2 className="kit-room-heading">{title}</h2>
      <p className="kit-room-address">{address}</p>
      {lead && <p className="kit-room-visit-lead">{lead}</p>}
      {rows.length > 0 && <RoomRows rows={rows} />}
      {action}
    </div>
  </section>
)
