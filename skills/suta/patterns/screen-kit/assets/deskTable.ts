/* 업무 화면의 표에 시간 축을 세우는 셈 — 의존성 0(날짜 차이만 deadline.ts). React 래퍼는 ScreenKitDeskTable.tsx.
 *
 * 왜 있는가: "마지막 주문 11월 1일"만 적힌 표는 늦은 것인지 그 사람의 보통인지 말하지 못한다.
 * 지난 때들의 사이에서 보통 간격을 셈하면 누구에게 먼저 전화할지가 줄의 차례가 된다.
 *
 * - rhythmOf: 보통 간격(가운데 값)·다음 때·얼마나 지났나. 두 번이 안 되면 다음 때를 지어내지 않는다.
 * - axisAt·axisMonths: 축 위의 자리(0~1)와 달 눈금.
 * - dayLoads: 날마다 찬 시간과 한도를 넘긴 만큼. */
import { daysBetween } from './deadline'

const DAY = 86400000

/** 'YYYY-MM-DD'에서 days만큼 옮긴 날 */
export const addDays = (iso: string, days: number) => {
  const [year, month, date] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, date) + days * DAY).toISOString().slice(0, 10)
}

export type Rhythm = {
  /** 보통 며칠마다 — 사이의 가운데 값. 평균은 방학이나 휴가 한 번에 끌려간다 */
  usual: number | null
  last: string | null
  /** 마지막 뒤로 지난 날 */
  gone: number | null
  next: string | null
  /** 다음 때를 지난 날 수. 아직이면 0보다 작다(남은 날) */
  late: number | null
}

export const rhythmOf = ({ dates, today }: { dates: readonly string[]; today: string }): Rhythm => {
  const sorted = [...dates].sort()
  const last = sorted.at(-1) ?? null
  const gone = last === null ? null : daysBetween({ from: last, to: today })
  if (last === null || sorted.length < 2) return { usual: null, last, gone, next: null, late: null }
  const gaps = sorted.slice(1).map((date, index) => daysBetween({ from: sorted[index], to: date })).sort((a, b) => a - b)
  const middle = gaps.length / 2
  const usual = Number.isInteger(middle) ? Math.round((gaps[middle - 1] + gaps[middle]) / 2) : gaps[Math.floor(middle)]
  const next = addDays(last, usual)
  return { usual, last, gone, next, late: daysBetween({ from: next, to: today }) }
}

export type DayAxis = { from: string; to: string }

/** 축 위의 자리(0~1) — 밖으로 나간 때는 끝에 멈춘다 */
export const axisAt = ({ date, from, to }: DayAxis & { date: string }) => Math.min(1, Math.max(0, daysBetween({ from, to: date }) / daysBetween({ from, to })))

/** 달의 첫날마다 눈금 하나 */
export const axisMonths = ({ from, to }: DayAxis) => {
  const [year, month] = from.split('-').map(Number)
  const span = Math.ceil(daysBetween({ from, to }) / 28) + 1
  return Array.from({ length: span }, (_, index) => new Date(Date.UTC(year, month - 1 + index, 1)).toISOString().slice(0, 10))
    .filter((first) => daysBetween({ from, to: first }) >= 0 && daysBetween({ from: first, to }) > 0)
    .map((first) => ({ first, month: Number(first.slice(5, 7)), at: axisAt({ date: first, from, to }) }))
}

export type DayLoad = { day: string; minutes: number; over: number; free: number; ids: string[] }

/** 날마다 찬 시간 — "5시간 20분 / 6시간"과 옮길 수 있는 날을 같은 셈으로 */
export const dayLoads = ({ items, days, limit }: { items: readonly { id: string; day: string | null; minutes: number }[]; days: readonly string[]; limit: number }): DayLoad[] =>
  days.map((day) => {
    const mine = items.filter((item) => item.day === day)
    const minutes = mine.reduce((sum, item) => sum + item.minutes, 0)
    return { day, minutes, over: Math.max(0, minutes - limit), free: Math.max(0, limit - minutes), ids: mine.map((item) => item.id) }
  })
