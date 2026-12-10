/* screen-kit — 학습 홈의 진행 판정(의존성 0, 링 기하는 같은 폴더의 ringGeometry.ts — progress-ring에서 복사한 공유 코어).
 *
 * 왜 있는가: 학습 홈의 숫자는 서로 맞아야 한다 — 링의 "12분 / 20분"과 "8분 더 하면 오늘 목표", 요일 줄의 체크 수와 "연속 23일째",
 * "오늘 목표를 채우면 24일", 이어서 하기 카드의 칸 막대와 "레슨 3/5", 코스 상세의 "46%"와 "레슨 13개 중 6개 끝냄".
 * 지어낸 견본이라도 어긋나면 판정 모델이 바로 짚는다(화면 관례 "게이미피케이션 — 숫자끼리 맞춘다"). 그래서 한 값에서 모두 센다.
 *
 * - goalProgress: 오늘 목표 링의 진행률(0~1, 넘치면 over)과 남은 양(올려 센다 — "7.5분 했으면 13분 더")
 * - ringStroke: 링 SVG의 반지름·둘레·stroke-dashoffset
 * - lessonSegments: 이어서 하기 카드의 칸 막대(레슨 수만큼 done·now·todo)
 * - percentOf: 강의 진도 %(내림 — 다 끝내기 전에는 100%가 나오지 않는다)
 * - streakOf: 연속 기록(오늘을 아직 안 했으면 어제까지 — 자정 전까지 기록이 살아 있다)·오늘 하면 며칠·최장
 * - weekRow: 이번 주 요일 줄(월요일 시작) — 한 날·놓친 날·오늘·앞으로의 날
 * - curriculum: 단원·레슨 상태(차례대로 듣는 코스 — 지금 단원 뒤는 잠김)
 * - goalLineShare: 주간 막대의 목표선 높이(목표가 가장 큰 값보다 크면 축을 목표까지 늘린다)
 * 날짜는 'YYYY-MM-DD'의 날짜 부분만 UTC 자정으로 센다 — 시각·시간대로 세면 하루가 밀린다(deadline.ts와 같은 방식).
 * 순수 JS면 타입 표기만 벗긴다. */

import { circumference, clampProgress, dashOffset } from './ringGeometry'

const DAY = 24 * 60 * 60 * 1000

/** 'YYYY-MM-DD…'의 날짜 부분 → UTC 자정의 날 번호 */
const dayNumber = (value: string) => {
  const [year, month, date] = value.slice(0, 10).split('-').map(Number)
  return Date.UTC(year, month - 1, date) / DAY
}

const dateOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10)

/* ---------------- 오늘 목표 ---------------- */

export type GoalProgress = { progress: number; over: boolean; remaining: number; reached: boolean }

/** 오늘 한 양(done)과 목표(goal) — 링의 진행률과 "N분 더 하면"의 N. 목표가 0 이하면 아무것도 세지 않는다 */
export const goalProgress = ({ done, goal }: { done: number; goal: number }): GoalProgress => {
  const { progress, over } = clampProgress({ value: done, max: goal })
  if (!(goal > 0)) return { progress, over, remaining: 0, reached: false }
  const safe = Number.isFinite(done) ? Math.max(0, done) : 0
  return { progress, over, remaining: Math.max(0, Math.ceil(goal - safe)), reached: safe >= goal }
}

/** 링 SVG — size는 바깥 지름, stroke는 선 두께. 반지름은 선의 가운데(바깥 절반이 잘리지 않게) */
export const ringStroke = ({ size, stroke, progress }: { size: number; stroke: number; progress: number }) => {
  const radius = size / 2 - stroke / 2
  return { radius, circumference: circumference({ radius }), offset: dashOffset({ radius, progress }) }
}

/* ---------------- 이어서 하기 — 칸 막대 ---------------- */

export type SegmentState = 'done' | 'now' | 'todo'

/** 레슨 수만큼 칸 — current(0부터)가 지금 레슨. current가 count 이상이면 모두 지남, 음수면 모두 남음 */
export const lessonSegments = ({ count, current }: { count: number; current: number }): SegmentState[] =>
  Array.from({ length: Math.max(0, Math.floor(count)) }, (_, index) => (index < current ? 'done' : index === current ? 'now' : 'todo'))

/** 진도 % — 내림. 13개 중 6개 46%, 200개 중 199개 99%(100%는 다 끝냈을 때만) */
export const percentOf = ({ done, total }: { done: number; total: number }) => {
  if (!(total > 0)) return 0
  return Math.floor(Math.min(1, Math.max(0, done / total)) * 100)
}

/* ---------------- 연속 기록·요일 줄 ---------------- */

const daySet = (dates: string[]) => new Set(dates.map(dayNumber))

/** 연속 기록. current는 오늘(했으면)이나 어제(아직이면)에서 거꾸로 이어진 날 수, ifTodayDone은 오늘 하면 며칠째인지,
 * longest는 기록 전체에서 가장 긴 연속 */
export const streakOf = ({ today, doneDates }: { today: string; doneDates: string[] }) => {
  const days = daySet(doneDates)
  const now = dayNumber(today)
  const todayDone = days.has(now)
  let current = 0
  for (let day = todayDone ? now : now - 1; days.has(day); day -= 1) current += 1
  let longest = 0
  for (const day of days) {
    if (days.has(day - 1)) continue // 묶음의 첫날에서만 센다
    let length = 1
    while (days.has(day + length)) length += 1
    longest = Math.max(longest, length)
  }
  return { current, todayDone, ifTodayDone: todayDone ? current : current + 1, longest }
}

export type DayState = 'done' | 'missed' | 'today' | 'future'
export type WeekDay = { date: string; weekday: number; state: DayState; today: boolean }

/** 오늘이 든 주(월~일)의 7칸. 한 날은 done(오늘이어도 — 오늘 표시는 today로 따로), 지난 빈 날은 missed,
 * 아직 안 한 오늘은 today, 그 뒤는 future. weekday는 0 = 일요일 — 요일 글자는 부르는 쪽 언어로 쓴다 */
export const weekRow = ({ today, doneDates }: { today: string; doneDates: string[] }): WeekDay[] => {
  const days = daySet(doneDates)
  const now = dayNumber(today)
  const weekday = new Date(now * DAY).getUTCDay()
  const monday = now - ((weekday + 6) % 7)
  return Array.from({ length: 7 }, (_, index) => {
    const day = monday + index
    const state: DayState = days.has(day) ? 'done' : day < now ? 'missed' : day === now ? 'today' : 'future'
    return { date: dateOf(day), weekday: (index + 1) % 7, state, today: day === now }
  })
}

/* ---------------- 코스 상세 — 단원과 레슨 ---------------- */

export type LessonState = 'done' | 'now' | 'todo' | 'locked'
export type UnitState = 'done' | 'current' | 'todo' | 'locked'

/** 차례대로 듣는 코스 — units는 단원마다 레슨 수, doneCount는 앞에서부터 끝낸 레슨 수.
 * 지금 레슨(첫 번째 안 끝낸 레슨)이 든 단원이 current, 그 뒤 단원은 lockUnits면 잠김(앞 단원을 끝내야 열린다).
 * current는 지금 레슨의 자리(단원·단원 안 순번, 0부터) — 다 끝냈으면 null */
export const curriculum = ({ units, doneCount, lockUnits = true }: { units: number[]; doneCount: number; lockUnits?: boolean }) => {
  const total = units.reduce((sum, count) => sum + Math.max(0, count), 0)
  const done = Math.min(total, Math.max(0, Math.floor(doneCount)))
  let start = 0
  let current: { unit: number; lesson: number } | null = null
  const result = units.map((rawCount, unitIndex) => {
    const count = Math.max(0, rawCount)
    const end = start + count
    const state: UnitState = done >= end ? 'done' : done >= start ? 'current' : lockUnits ? 'locked' : 'todo'
    const lessons = Array.from({ length: count }, (_, index): LessonState => {
      const order = start + index
      if (order < done) return 'done'
      if (order === done) return 'now'
      return state === 'locked' ? 'locked' : 'todo'
    })
    if (state === 'current') current = { unit: unitIndex, lesson: done - start }
    start = end
    return { state, lessons }
  })
  return { units: result, current: current as { unit: number; lesson: number } | null }
}

/* ---------------- 주간 막대의 목표선 ---------------- */

/** 막대 축의 위 끝(max — BarChart의 max로 넘긴다)과 목표선의 높이 비율(0~1) */
export const goalLineShare = ({ values, goal }: { values: (number | null)[]; goal: number }) => {
  const top = Math.max(0, ...values.map((value) => (value === null || Number.isNaN(value) ? 0 : value)))
  const max = Math.max(top, goal > 0 ? goal : 0)
  return { max, share: max > 0 && goal > 0 ? goal / max : 0 }
}
