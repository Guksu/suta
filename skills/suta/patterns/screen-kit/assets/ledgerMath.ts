/* screen-kit — 가계부·장부의 숫자와 날짜 판정(의존성 0).
 *
 * 왜 있는가: 장부 화면은 같은 돈을 여러 번 말한다 — 큰 숫자, "지난달 이맘때보다", 예산 막대, 분류 행, 누적 막대, 답이 되는 제목.
 * 따로 적으면 하나씩 어긋난다(분류 합이 총액과 다르다, 몫이 101%다, "예산의 100%"인데 넘었다고 한다). 그래서 내역 하나에서 모두 센다.
 *
 * - categoryRows: 분류별 합계(큰 순서) — 색 자리(slot)는 순위가 아니라 분류에 붙고, 여덟 번째 분류부터는 "기타" 하나로 접는다
 * - shares: 몫 % — 반올림해도 합이 100
 * - budgetState: 예산 대비 — 남음(under)·딱 맞음(exact)·넘음(over)·예산 없음(none)
 * - budgetedSpent: 예산을 정한 분류에 쓴 돈 — 예산 막대는 쓴 돈 전체가 아니라 이것과 견준다
 * - answerOf: 구역 제목이 말할 답 — 넘은 분류 / 모두 예산 안(일부 분류만 예산이 있으면 withinSome) / 가장 많이 쓴 분류 / 쓴 돈 없음
 * - compareLastMonth: 이번 달은 지난달 "같은 날까지", 지난 달은 한 달 전체끼리
 * - groupByDay·dayLabel·firstDays: 날짜 묶음(오늘·어제·12월 19일 목요일)
 * - shiftMonth·monthNav·monthLabel: 달 옮기기(1월 ↔ 12월, 이번 달 뒤와 첫 기록 달 앞은 없음)
 * 날짜는 'YYYY-MM-DD'의 날짜 부분만 UTC 자정으로 센다 — 시각·시간대로 세면 하루가 밀린다(deadline.ts와 같은 방식).
 * 순수 JS면 타입 표기만 벗긴다. */

const DAY = 24 * 60 * 60 * 1000

/** 내역 하나 — category가 null이면 번 돈(매출·월급), 아니면 그 분류에 쓴 돈이다. 금액은 양수이고, 돌려받은 돈(환불)만 음수 */
export type LedgerEntry = { date: string; category: string | null; amount: number }

const dayNumber = (value: string) => {
  const [year, month, date] = value.slice(0, 10).split('-').map(Number)
  return Date.UTC(year, month - 1, date) / DAY
}

const monthOf = (date: string) => date.slice(0, 7)
const dayOf = (date: string) => Number(date.slice(8, 10))

/* ---------------- 한 달의 합 ---------------- */

/** 그달에 쓴 돈 — untilDay를 주면 그날까지만(지난달 이맘때) */
export const spentIn = ({ entries, month, untilDay = 31 }: { entries: LedgerEntry[]; month: string; untilDay?: number }) =>
  entries.reduce((sum, entry) => (entry.category != null && monthOf(entry.date) === month && dayOf(entry.date) <= untilDay ? sum + entry.amount : sum), 0)

/** 그달에 번 돈 */
export const earnedIn = ({ entries, month }: { entries: LedgerEntry[]; month: string }) =>
  entries.reduce((sum, entry) => (entry.category == null && monthOf(entry.date) === month ? sum + entry.amount : sum), 0)

export type MonthCompare = { kind: 'more' | 'less' | 'same'; diff: number; basis: 'sofar' | 'month' }

/** 지난달과의 차이. 이번 달(today가 든 달)은 지난달의 같은 날까지와 견준다 — 달이 덜 지났는데 한 달 치와 견주면 늘 덜 쓴 것이 된다.
 * 지난달에 쓴 기록이 없거나 지난달 중간에 쓰기 시작했으면(startedOn) null — 견줄 말을 지어내지 않는다 */
export const compareLastMonth = ({ entries, month, today, startedOn }: { entries: LedgerEntry[]; month: string; today: string; startedOn?: string }): MonthCompare | null => {
  const last = shiftMonth({ month, by: -1 })
  if (startedOn && startedOn.slice(0, 10) > `${last}-01`) return null
  if (!entries.some((entry) => entry.category != null && monthOf(entry.date) === last)) return null
  const basis = monthOf(today) === month ? 'sofar' : 'month'
  const untilDay = basis === 'sofar' ? dayOf(today) : 31
  const diff = spentIn({ entries, month, untilDay }) - spentIn({ entries, month: last, untilDay })
  return { kind: diff > 0 ? 'more' : diff < 0 ? 'less' : 'same', diff: Math.abs(diff), basis }
}

/* ---------------- 예산 ---------------- */

export type BudgetState =
  | { kind: 'none'; diff: 0; percent: null; fill: 0 }
  | { kind: 'under' | 'exact' | 'over'; diff: number; percent: number; fill: number }

/** 예산 대비. diff는 남은 돈(under)·넘은 돈(over), percent는 보이는 "예산의 96%", fill은 막대 값(0~1)이다 —
 * 넘지 않았으면 쓴 만큼, 넘었으면 예산이 끝나는 자리(예산 ÷ 쓴 돈)라 그 뒤가 넘은 몫이다.
 * 반올림이 상태를 거짓으로 만들지 않는다: 남았으면 99%까지, 넘었으면 101%부터, 조금이라도 썼으면 1%부터. 예산이 없거나 0이면 none */
export const budgetState = ({ spent, budget }: { spent: number; budget: number | null | undefined }): BudgetState => {
  if (budget == null || !(budget > 0)) return { kind: 'none', diff: 0, percent: null, fill: 0 }
  const used = Math.max(0, spent)
  if (used === budget) return { kind: 'exact', diff: 0, percent: 100, fill: 1 }
  const rounded = Math.round((used / budget) * 100)
  if (used > budget) return { kind: 'over', diff: used - budget, percent: Math.max(101, rounded), fill: budget / used }
  return { kind: 'under', diff: budget - used, percent: used === 0 ? 0 : Math.min(99, Math.max(1, rounded)), fill: used / budget }
}

/** 분류 예산의 합 — 하나도 정하지 않았으면 null */
export const totalBudget = (budgets: Record<string, number> | undefined) => {
  const values = Object.values(budgets ?? {}).filter((value) => value > 0)
  return values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0)
}

const hasBudget = ({ id, budgets }: { id: string; budgets: Record<string, number> | undefined }) => (budgets?.[id] ?? 0) > 0

/** 예산을 정한 분류에 쓴 돈 — 예산 막대와 "예산의 N%"가 쓴다. 쓴 돈 전체를 넣으면 예산 없는 월세까지 세어,
 * 막대는 "넘었어요"인데 분류는 모두 예산 안인 화면이 된다. entries는 보이는 달의 것만 넘긴다 */
export const budgetedSpent = ({ entries, budgets }: { entries: LedgerEntry[]; budgets: Record<string, number> | undefined }) =>
  entries.reduce((sum, { category, amount }) => (category != null && hasBudget({ id: category, budgets }) ? sum + amount : sum), 0)

/* ---------------- 분류 ---------------- */

/** 분류 색 자리 — 1~7은 --chart-1..7, other는 --chart-other */
export type CategorySlot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 'other'

const SLOTS = 7

/** 색 자리는 순위가 아니라 분류의 정해 둔 순서(order)에 붙는다 — 달마다 순위가 바뀌어도 같은 분류는 같은 색이다.
 * order는 처음 한 번 정해 저장한다(보통 많이 쓰는 순서). 여덟 번째부터와 모르는 분류는 other */
export const slotOf = ({ id, order, otherId = 'other' }: { id: string; order: string[]; otherId?: string }): CategorySlot => {
  if (id === otherId) return 'other'
  const index = order.filter((name) => name !== otherId).indexOf(id)
  return index >= 0 && index < SLOTS ? ((index + 1) as CategorySlot) : 'other'
}

export type CategoryRow = {
  id: string
  slot: CategorySlot
  amount: number
  /** 이 행에 든 분류 — 기타로 접히면 여럿 */
  members: string[]
  /** 이 행에서 가장 크게 쓴 분류 — 접히지 않은 행이면 그 분류다 */
  top: { id: string; amount: number }
  /** 이 행의 분류가 모두 예산을 정했는가 */
  allBudgeted: boolean
  budget: number | null
  /** 예산을 정한 분류의 돈만 예산과 견준 결과 */
  state: BudgetState
}

type CategoryRowsOptions = { entries: LedgerEntry[]; order: string[]; budgets?: Record<string, number>; otherId?: string }

/** 분류별 쓴 돈 — 큰 순서, 0원은 빠진다. 돌려받은 돈이 더 많은 분류는 음수 행으로 남는다(숨기면 행의 합이 쓴 돈과 어긋난다). 기타는 여러 분류를 모은 것이라 한 분류와 크기를 겨루지 않고 늘 맨 뒤다.
 * entries는 보이는 달의 것만 넘긴다(entries.filter((entry) => entry.date.startsWith(month))) */
export const categoryRows = ({ entries, order, budgets, otherId = 'other' }: CategoryRowsOptions): CategoryRow[] => {
  const sums = new Map<string, number>()
  for (const { category, amount } of entries) if (category != null) sums.set(category, (sums.get(category) ?? 0) + amount)

  const rows = new Map<string, { slot: CategorySlot; amount: number; members: string[] }>()
  const place = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length)
  for (const id of [...sums.keys()].sort((a, b) => place(a) - place(b))) {
    const slot = slotOf({ id, order, otherId })
    const key = slot === 'other' ? otherId : id
    const row = rows.get(key) ?? { slot, amount: 0, members: [] }
    rows.set(key, { slot, amount: row.amount + (sums.get(id) ?? 0), members: [...row.members, id] })
  }

  return [...rows]
    .filter(([, row]) => row.amount !== 0)
    .map(([id, row]) => {
      const amountOf = (member: string) => sums.get(member) ?? 0
      const budgeted = row.members.filter((member) => hasBudget({ id: member, budgets }))
      const budget = totalBudget(Object.fromEntries(budgeted.map((member) => [member, budgets?.[member] ?? 0])))
      const spent = budgeted.reduce((sum, member) => sum + amountOf(member), 0)
      const topId = row.members.reduce((top, member) => (amountOf(member) > amountOf(top) ? member : top))
      return { id, ...row, top: { id: topId, amount: amountOf(topId) }, allBudgeted: budgeted.length === row.members.length, budget, state: budgetState({ spent, budget }) }
    })
    .sort((a, b) => Number(a.slot === 'other') - Number(b.slot === 'other') || b.amount - a.amount)
}

/** 몫 % — 내림한 뒤 남은 몫을 나머지가 큰 것부터 1씩 나눠 합을 100으로 맞춘다. 음수는 0, 모두 0이면 0 */
export const shares = (amounts: number[]) => {
  const safe = amounts.map((amount) => Math.max(0, amount))
  const total = safe.reduce((sum, amount) => sum + amount, 0)
  if (total === 0) return safe.map(() => 0)
  const exact = safe.map((amount) => (amount / total) * 100)
  const result = exact.map(Math.floor)
  const left = 100 - result.reduce((sum, value) => sum + value, 0)
  const byRest = exact.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest || a.index - b.index)
  for (const { index } of byRest.slice(0, left)) result[index] += 1
  return result
}

/** 구역 제목이 말할 답 — 넘은 분류(큰 순서) → 모두 예산 안(예산 없는 분류가 있으면 withinSome — "예산 정한 분류는 모두 예산 안이에요")
 * → 예산이 없으면 가장 많이 쓴 분류 → 쓴 돈 없음. 가장 많이 쓴 분류는 기타로 접힌 것 가운데서도 나온다 */
export const answerOf = (rows: CategoryRow[]): { kind: 'over' | 'within' | 'withinSome' | 'most' | 'empty'; ids: string[] } => {
  const over = rows.filter((row) => row.state.kind === 'over').map((row) => row.id)
  if (over.length > 0) return { kind: 'over', ids: over }
  if (rows.some((row) => row.state.kind !== 'none')) return { kind: rows.every((row) => row.allBudgeted) ? 'within' : 'withinSome', ids: [] }
  const spent = rows.filter((row) => row.top.amount > 0)
  if (spent.length === 0) return { kind: 'empty', ids: [] }
  return { kind: 'most', ids: [spent.reduce((most, row) => (row.top.amount > most.top.amount ? row : most)).top.id] }
}

const overBy = ({ state }: CategoryRow) => (state.kind === 'over' ? state.diff : 0)

/** 예산을 넘은 분류를 앞으로 — 넘은 돈이 큰 순서. 나머지는 넘겨받은 순서 그대로다. 제목이 말한 분류가 목록에서도 맨 먼저 보이게 */
export const overFirst = (rows: CategoryRow[]) => [...rows].sort((a, b) => overBy(b) - overBy(a))

/** 넘은 돈의 합 — 덜 쓴 분류로 메우지 않는다(그건 남은 예산이 말한다) */
export const overTotal = (rows: CategoryRow[]) => rows.reduce((sum, row) => sum + overBy(row), 0)

/** 받침에 맞는 조사 — 분류 이름은 쓰는 사람이 정하므로 "재료비가"·"카페·간식이"를 미리 적어 둘 수 없다.
 * pair는 [받침 있을 때, 없을 때]. 끝이 한글이 아니면 "OTT이(가)"처럼 둘 다 적는다 */
export const withParticle = ({ word, pair: [closed, open] }: { word: string; pair: [string, string] }) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (!(code >= 0 && code <= 11171)) return `${word}${closed}(${open})`
  return `${word}${code % 28 === 0 ? open : closed}`
}

/* ---------------- 날짜 묶음 ---------------- */

export type LedgerDay<Entry extends LedgerEntry> = { date: string; entries: Entry[] }

/** 새 날짜가 위로. 같은 날 안의 순서는 받은 그대로 */
export const groupByDay = <Entry extends LedgerEntry>(entries: Entry[]): LedgerDay<Entry>[] => {
  const days = new Map<string, Entry[]>()
  for (const entry of entries) {
    const date = entry.date.slice(0, 10)
    days.set(date, [...(days.get(date) ?? []), entry])
  }
  return [...days].map(([date, list]) => ({ date, entries: list })).sort((a, b) => (a.date < b.date ? 1 : -1))
}

/** 앞에서부터 내역이 count개 될 때까지의 날 — 하루를 중간에서 자르지 않는다 */
export const firstDays = <Day extends { entries: unknown[] }>({ days, count }: { days: Day[]; count: number }): Day[] => {
  const result: Day[] = []
  let shown = 0
  for (const day of days) {
    if (shown >= count) break
    result.push(day)
    shown += day.entries.length
  }
  return result
}

type DayLabelOptions = { date: string; today: string; locale?: string; words?: { today: string; yesterday: string } }

/** 오늘·어제·12월 19일 목요일. 다른 해면 해까지 */
export const dayLabel = ({ date, today, locale = 'ko-KR', words = { today: '오늘', yesterday: '어제' } }: DayLabelOptions) => {
  const ago = dayNumber(today) - dayNumber(date)
  if (ago === 0) return words.today
  if (ago === 1) return words.yesterday
  const year = date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric'
  return new Intl.DateTimeFormat(locale, { year, month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(dayNumber(date) * DAY)
}

/* ---------------- 달 옮기기 ---------------- */

/** 'YYYY-MM'에서 by달 — 1월 앞은 지난해 12월 */
export const shiftMonth = ({ month, by }: { month: string; by: number }) => {
  const [year, number] = month.split('-').map(Number)
  const index = year * 12 + (number - 1) + by
  return `${Math.floor(index / 12)}-${String((((index % 12) + 12) % 12) + 1).padStart(2, '0')}`
}

/** 앞뒤로 갈 수 있는 달 — 없으면 null(버튼을 잠근다). first는 첫 내역의 날짜 */
export const monthNav = ({ month, today, first }: { month: string; today: string; first: string | null }) => ({
  prev: first && month > monthOf(first) ? shiftMonth({ month, by: -1 }) : null,
  next: month < monthOf(today) ? shiftMonth({ month, by: 1 }) : null,
})

/** "12월" — 오늘과 다른 해면 "2025년 12월" */
export const monthLabel = ({ month, today, locale = 'ko-KR' }: { month: string; today: string; locale?: string }) => {
  const year = month.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric'
  return new Intl.DateTimeFormat(locale, { year, month: 'long', timeZone: 'UTC' }).format(dayNumber(`${month}-01`) * DAY)
}
