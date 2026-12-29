/* screen-kit — 한 달 달력의 순수 로직(의존성 0). 프레임워크와 상관없이 그대로 쓴다. 순수 JS면 타입 표기만 벗긴다.
 *
 * 왜 따로 두는가: 예약 달력은 틀리면 다른 날이 예약된다. 날짜를 Date 객체의 시각으로 세면 시간대와 서머타임에 따라 하루가 밀리고
 * (한국 자정의 1월 9일이 UTC로는 8일), toISOString()으로 글자를 만들면 같은 일이 난다. 그래서 날짜는 늘 'YYYY-MM-DD' 글자,
 * 달은 'YYYY-MM' 글자이고, 계산은 UTC로 세고 UTC로 읽는다(같은 자를 쓰면 밀리지 않는다).
 * 오늘은 calendarDay로 한 번만 만든다 — 손님의 시계가 아니라 가게의 시간대로.
 *
 * - monthGrid: 줄(주)마다 일곱 칸. 다른 달의 날은 섞지 않고 null이다(이웃 달 숫자를 흐리게 깔면 잠긴 날과 구별되지 않는다).
 * - monthDays: 같은 날들을 한 줄로 — 폰의 날짜 띠.
 * - 하루의 상태: open(고를 수 있음) · past(지난 날) · beyond(아직 받지 않는 먼 날) · closed(쉬는 날) · full(예약이 참).
 * - moveDay: 방향키(하루·한 주)·Home/End(그 주의 처음·끝)·PageUp/Down(달, Shift와 함께면 해).
 * - tabStopDay: Tab으로 들어올 때 서는 날 하나(나머지 날은 방향키로 옮긴다). */

const DAY = 24 * 60 * 60 * 1000

const two = (value: number) => String(value).padStart(2, '0')

const toUtc = (date: string) => {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

const fromUtc = (time: number) => {
  const at = new Date(time)
  return `${at.getUTCFullYear()}-${two(at.getUTCMonth() + 1)}-${two(at.getUTCDate())}`
}

/** 날짜 글자를 년·월·일·요일(0 = 일요일)로 */
export const dayParts = (date: string) => {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number)
  return { year, month, day, weekday: new Date(toUtc(date)).getUTCDay() }
}

/** 어떤 순간이 그 시간대의 달력에서 며칠인가 — 오늘을 만들 때 쓴다. timeZone을 비우면 기기의 시간대다 */
export const calendarDay = ({ at, timeZone }: { at: Date; timeZone?: string }) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

/** 'YYYY-MM' */
export const monthOf = (date: string) => date.slice(0, 7)

export const shiftMonth = ({ month, by }: { month: string; by: number }) => {
  const [year, number] = month.split('-').map(Number)
  return monthOf(fromUtc(Date.UTC(year, number - 1 + by, 1)))
}

export const addDays = ({ date, days }: { date: string; days: number }) => fromUtc(toUtc(date) + days * DAY)

const daysIn = (month: string) => {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number, 0)).getUTCDate()
}

/** 달을 옮긴다. 그 달에 없는 날짜(1월 31일의 한 달 뒤)는 마지막 날로 */
export const addMonths = ({ date, months }: { date: string; months: number }) => {
  const month = shiftMonth({ month: monthOf(date), by: months })
  return `${month}-${two(Math.min(dayParts(date).day, daysIn(month)))}`
}

export type DayState = 'open' | 'past' | 'beyond' | 'closed' | 'full'

export type MonthDay = { date: string; day: number; weekday: number; state: DayState }

type DayFacts = Omit<MonthDay, 'state'>

export type DayRules = {
  /** 예약을 받는 첫날(대개 오늘) — 앞은 past */
  min?: string
  /** 예약을 받는 마지막 날 — 뒤는 beyond */
  max?: string
  /** 쉬는 날인가 — 요일(weekday)이나 날짜(date)로 */
  isClosed?: (day: DayFacts) => boolean
  /** 예약이 다 찼는가 */
  isFull?: (day: DayFacts) => boolean
}

// 'YYYY-MM-DD'는 자릿수가 같아 글자 순서가 곧 날짜 순서다. 까닭이 겹치면 더 앞선 것 하나만 — 지난 일요일은 "쉬는 날"이 아니라 "지난 날"이다
const stateOf = ({ day, min, max, isClosed, isFull }: { day: DayFacts } & DayRules): DayState => {
  if (min !== undefined && day.date < min) return 'past'
  if (max !== undefined && day.date > max) return 'beyond'
  if (isClosed?.(day)) return 'closed'
  return isFull?.(day) ? 'full' : 'open'
}

/** 그 달의 날을 1일부터 */
export const monthDays = ({ month, ...rules }: { month: string } & DayRules): MonthDay[] =>
  Array.from({ length: daysIn(month) }, (_, index) => {
    const date = `${month}-${two(index + 1)}`
    const day = { date, day: index + 1, weekday: dayParts(date).weekday }
    return { ...day, state: stateOf({ day, ...rules }) }
  })

/** 한 주씩 자른 표 — 앞뒤 빈칸은 null */
export const monthGrid = ({ month, weekStart = 0, ...rules }: { month: string; weekStart?: number } & DayRules): (MonthDay | null)[][] => {
  const days = monthDays({ month, ...rules })
  const lead = (days[0].weekday - weekStart + 7) % 7
  const cells: (MonthDay | null)[] = [...Array.from({ length: lead }, () => null), ...days]
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

const clampDay = ({ date, min, max }: { date: string; min?: string; max?: string }) => {
  if (min !== undefined && date < min) return min
  if (max !== undefined && date > max) return max
  return date
}

/** 누른 키가 데려가는 날. 달력이 쓰지 않는 키면 null(기본 동작을 막지 않는다).
 * 고를 수 없는 날에도 선다 — 건너뛰면 왜 못 고르는지(쉬는 날·예약이 참) 들을 길이 없다 */
export const moveDay = ({
  date,
  key,
  shift = false,
  rtl = false,
  weekStart = 0,
  min,
  max,
}: {
  date: string
  key: string
  shift?: boolean
  /** 오른쪽에서 왼쪽으로 쓰는 화면 — 좌우 방향키가 뒤집힌다 */
  rtl?: boolean
  weekStart?: number
  min?: string
  max?: string
}): string | null => {
  const inWeek = (dayParts(date).weekday - weekStart + 7) % 7
  const forward = rtl ? -1 : 1
  const steps: Record<string, number> = { ArrowLeft: -forward, ArrowRight: forward, ArrowUp: -7, ArrowDown: 7, Home: -inWeek, End: 6 - inWeek }
  const months: Record<string, number> = { PageUp: shift ? -12 : -1, PageDown: shift ? 12 : 1 }
  if (Object.hasOwn(months, key)) return clampDay({ date: addMonths({ date, months: months[key] }), min, max })
  if (!Object.hasOwn(steps, key)) return null
  return clampDay({ date: addDays({ date, days: steps[key] }), min, max })
}

/** 보이는 달에서 Tab이 서는 날 하나 — 방향키로 옮긴 날 > 고른 날 > 예약을 받는 첫날 */
export const tabStopDay = ({ month, selected, focused, min, max }: { month: string; selected?: string | null; focused?: string | null; min?: string; max?: string }) => {
  const shown = [focused, selected].find((date) => date != null && monthOf(date) === month)
  return shown ?? clampDay({ date: `${month}-01`, min, max })
}
