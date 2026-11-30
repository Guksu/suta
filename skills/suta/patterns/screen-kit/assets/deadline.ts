/* screen-kit — 마감 칸·작업 묶음의 날짜 판정(의존성 0).
 *
 * 왜 있는가: 로고·사진이 없는 목록 행(채용 공고·작업·예약)의 시각 닻은 지어낸 로고(회사 첫 글자 칸)가 아니라 그 행의 실제 값이다
 * (사용자 결정 2026-12-01 — 채용 목록은 왼쪽 마감 칸: D-day와 날짜, 3일 이하는 빨강). 날짜 차이를 Date 객체의 시각으로 세면
 * 시간대에 따라 하루가 밀린다(한국 자정의 11월 30일이 UTC로는 29일). 그래서 'YYYY-MM-DD' 날짜 부분만 UTC 자정으로 셈한다.
 *
 * - deadlineOf: 마감 칸의 글자와 임박 — D-day·D-2(3일 이하 'soon', 빨강), 그보다 멀면 'normal', 지났으면 'closed', 없으면 'always'(상시).
 * - overdueDays: 작업의 "N일 지남"(빨강 글자는 이 칸에만).
 * - dueGroup: 내 작업의 묶음 — 밀림·오늘·이번 주(월~일, 일요일까지)·나중.
 * 순수 JS면 타입 표기만 벗긴다. */

const DAY = 24 * 60 * 60 * 1000

/** 'YYYY-MM-DD…'의 날짜 부분을 UTC 자정의 수로 — 시각·시간대는 보지 않는다 */
const dayNumber = (value: string) => {
  const [year, month, date] = value.slice(0, 10).split('-').map(Number)
  return Date.UTC(year, month - 1, date) / DAY
}

/** to − from (날 수). 같은 날 0, to가 뒤면 양수 */
export const daysBetween = ({ from, to }: { from: string; to: string }) => Math.round(dayNumber(to) - dayNumber(from))

export type Deadline =
  | { kind: 'soon' | 'normal'; days: number; label: string }
  | { kind: 'closed'; days: number; label: null }
  | { kind: 'always'; days: null; label: null }

/** 마감 칸 — 오늘이면 D-day, soon일(기본 3) 이하면 임박(빨강), 지났으면 closed, 마감이 없으면 always(상시) */
export const deadlineOf = ({ due, today, soon = 3 }: { due: string | null; today: string; soon?: number }): Deadline => {
  if (due == null) return { kind: 'always', days: null, label: null }
  const days = daysBetween({ from: today, to: due })
  if (days < 0) return { kind: 'closed', days, label: null }
  return { kind: days <= soon ? 'soon' : 'normal', days, label: days === 0 ? 'D-day' : `D-${days}` }
}

/** 마감을 지난 날 수 — 지나지 않았으면 0 */
export const overdueDays = ({ due, today }: { due: string; today: string }) => Math.max(0, -daysBetween({ from: today, to: due }))

export type DueGroup = 'overdue' | 'today' | 'week' | 'later'

/** 내 작업의 묶음 — 밀림·오늘·이번 주(내일부터 이번 주 일요일까지)·나중(마감 없음 포함). 주는 월요일에 시작한다 */
export const dueGroup = ({ due, today }: { due: string | null; today: string }): DueGroup => {
  if (due == null) return 'later'
  const days = daysBetween({ from: today, to: due })
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  // 오늘의 요일(UTC 자정 기준, 0 = 일요일) → 이번 주 일요일까지 남은 날
  const weekday = new Date(dayNumber(today) * DAY).getUTCDay()
  const untilSunday = (7 - weekday) % 7
  return days <= untilSunday ? 'week' : 'later'
}
