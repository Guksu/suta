/* 업무 화면의 판(kit-board) 여덟 꼴의 셈 — 의존성 0. 축은 분이든 날이든 숫자 하나로 센다(시각이면 자정부터의 분).
 * 마크업은 ScreenKitDeskBoard.tsx·ScreenKitDeskBoardMap.tsx, 단축키와 되돌리기는 deskKeys.ts. 순수 JS 프로젝트는 이 파일과 CSS만 복사한다. */

/* ---------------- 시각과 축 ---------------- */

/** '09:05' → 545. 자정을 넘기는 일은 '25:30'처럼 24를 더해 적는다 */
export const minutesOf = (clock: string) => {
  const [hour, minute = 0] = clock.split(':').map(Number)
  return hour * 60 + minute
}

/** 545 → '09:05'. 네 자리로 맞춰 세로로 줄이 선다 */
export const clockOf = (minutes: number) => {
  const whole = Math.round(minutes)
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

export type AxisMark = { at: number; label: string }

/** 축의 눈금 — 처음과 끝 사이의 정시(step 60). 9시 반에 열면 첫 눈금은 10:00이다 */
export const hourMarks = ({ from, to, step = 60 }: { from: number; to: number; step?: number }): AxisMark[] => {
  const marks: AxisMark[] = []
  for (let at = Math.ceil(from / step) * step; at <= to; at += step) marks.push({ at, label: clockOf(at) })
  return marks
}

export type DayMark = { date: string; day: number; month: number; weekday: number; closed: boolean; newMonth: boolean }

/** 날짜 축 — closed에는 쉬는 요일(0 일요일)이나 'YYYY-MM-DD'를 적는다 */
export const dayMarks = ({ from, days, closed = [] }: { from: string; days: number; closed?: readonly (number | string)[] }): DayMark[] => {
  const [year, month, day] = from.split('-').map(Number)
  return Array.from({ length: days }, (_, index) => {
    const at = new Date(Date.UTC(year, month - 1, day + index))
    const date = at.toISOString().slice(0, 10)
    return {
      date,
      day: at.getUTCDate(),
      month: at.getUTCMonth() + 1,
      weekday: at.getUTCDay(),
      closed: closed.includes(at.getUTCDay()) || closed.includes(date),
      newMonth: index > 0 && at.getUTCDate() === 1,
    }
  })
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** 축 위의 자리 0~1. 밖은 끝에 붙는다 */
export const axisRatio = ({ at, from, to }: { at: number; from: number; to: number }) => (to <= from ? 0 : clamp((at - from) / (to - from), 0, 1))

/* ---------------- 막대의 자리 ---------------- */

export type SpanItem = { id: string; start: number; end: number }
export type PlacedSpan = { id: string; offset: number; size: number; track: number; tracks: number; cutStart: boolean; cutEnd: boolean }

/** 막대마다 축 위의 자리(0~1)와, 겹친 무리 안에서 몇째 줄인지. 맞닿은 것(앞의 끝 = 뒤의 시작)은 겹치지 않는다 */
export const placeSpans = ({ items, from, to }: { items: readonly SpanItem[]; from: number; to: number }): PlacedSpan[] => {
  const seen = items.filter((item) => item.end > from && item.start < to).sort((a, b) => a.start - b.start || a.end - b.end)
  const placed: PlacedSpan[] = []
  let group: PlacedSpan[] = []
  let ends: number[] = []
  const close = () => {
    group.forEach((one) => (one.tracks = ends.length))
    group = []
    ends = []
  }
  for (const item of seen) {
    if (ends.length > 0 && ends.every((end) => end <= item.start)) close()
    const open = ends.findIndex((end) => end <= item.start)
    const track = open === -1 ? ends.length : open
    ends[track] = item.end
    const offset = axisRatio({ at: item.start, from, to })
    const one = { id: item.id, offset, size: axisRatio({ at: item.end, from, to }) - offset, track, tracks: 1, cutStart: item.start < from, cutEnd: item.end > to }
    group.push(one)
    placed.push(one)
  }
  close()
  return placed
}

/** 15분처럼 정한 간격에 붙인다. size를 주면 막대의 끝이 축을 넘지 않게 멈춘다 */
export const snapTo = ({ value, step, min = -Infinity, max = Infinity, size = 0 }: { value: number; step: number; min?: number; max?: number; size?: number }) =>
  clamp(Math.round(value / step) * step, min, Math.max(min, max - size))

type Range = { start: number; end: number }

/** 이 때에 이미 있는 것 — 놓기 전에 까닭을 말할 때 쓴다. 옮기는 자신은 ignore로 뺀다 */
export const clashOf = <T extends Range & { id?: string }>({ items, start, end, ignore }: { items: readonly T[]; start: number; end: number; ignore?: string }): T | null =>
  items.find((item) => (ignore === undefined || item.id !== ignore) && item.start < end && item.end > start) ?? null

const inOrder = <T extends Range>(items: readonly T[]) => [...items].sort((a, b) => a.start - b.start)

/** 비어 있는 때(least보다 긴 것만) — 빈 칸도 말을 하게 */
export const openGaps = ({ items, from, to, least = 0 }: { items: readonly Range[]; from: number; to: number; least?: number }): Range[] => {
  const gaps: Range[] = []
  let at = from
  for (const item of inOrder(items)) {
    if (item.start > at) gaps.push({ start: at, end: Math.min(item.start, to) })
    at = Math.max(at, item.end)
    if (at >= to) break
  }
  if (at < to) gaps.push({ start: at, end: to })
  return gaps.filter((gap) => gap.end - gap.start >= least && gap.end > gap.start)
}

/** need만큼 들어가는 첫 자리의 시작. 없으면 null */
export const firstGap = ({ items, need, from, to, step = 15 }: { items: readonly Range[]; need: number; from: number; to: number; step?: number }): number | null => {
  for (const gap of openGaps({ items, from, to })) {
    const start = Math.ceil(gap.start / step) * step
    if (start + need <= gap.end) return start
  }
  return null
}

/** 쓴 길이의 합 — 겹친 때는 한 번만 센다(바닥 합계 "7시간 20분 / 10시간") */
export const usedLength = ({ items, from, to }: { items: readonly Range[]; from: number; to: number }) =>
  to - from - openGaps({ items, from, to }).reduce((sum, gap) => sum + gap.end - gap.start, 0)

/** 지금 안에 있는 것 · 다음 것 · 언제 비는지. 뒤에 바로 붙은 것까지 이어서 센다. open은 시간이 지났는데 아직 끝내지 않은 것 */
export const laneNow = <T extends Range & { open?: boolean }>({ items, now }: { items: readonly T[]; now: number }): { inside: T | null; next: T | null; freeAt: number } => {
  const list = inOrder(items)
  const inside = list.find((item) => item.start <= now && (item.end > now || item.open)) ?? null
  const next = list.find((item) => item !== inside && item.start >= (inside ? inside.start : now) && (item.end > now || item.start > now)) ?? null
  let freeAt = inside ? Math.max(inside.end, now) : now
  if (inside) for (const item of list) if (item !== inside && item.start <= freeAt && item.end > freeAt) freeAt = item.end
  return { inside, next, freeAt }
}

/* ---------------- 단계와 줄 ---------------- */

/** 단계 머리 — 건수, 가장 오래 머문 시간, 한도(limit)를 넘긴 수 */
export const stageStats = ({ cards, now, limit = Infinity }: { cards: readonly { since: number }[]; now: number; limit?: number }) => {
  const stays = cards.map((card) => now - card.since)
  return { count: cards.length, longest: Math.max(0, ...stays), over: stays.filter((stay) => stay > limit).length }
}

export type Waiting = { since: number; due?: number }

/** 급한 차례 — 약속(due)을 많이 넘긴 것, 약속이 가까운 것, 약속이 없으면 오래 기다린 것. 원래 배열은 그대로 둔다 */
export const orderByWait = <T extends Waiting>({ items, now }: { items: readonly T[]; now: number }): T[] => {
  const rank = (item: T) => (item.due === undefined ? 2 : item.due <= now ? 0 : 1)
  return [...items].sort((a, b) => rank(a) - rank(b) || (a.due ?? 0) - (b.due ?? 0) || a.since - b.since)
}

/** 줄의 묶음 — within은 "약속까지 남은 분이 이만큼 안". 없는 묶음은 나머지를 받는다. 빈 묶음은 뺀다 */
export const groupByWait = <T extends Waiting>({ items, now, groups }: { items: readonly T[]; now: number; groups: readonly { key: string; within?: number }[] }): { key: string; items: T[] }[] => {
  const out = groups.map((group) => ({ key: group.key, items: [] as T[] }))
  for (const item of orderByWait({ items, now })) {
    const left = item.due === undefined ? Infinity : item.due - now
    const at = groups.findIndex((group) => group.within === undefined || left <= group.within)
    if (at !== -1) out[at].items.push(item)
  }
  return out.filter((group) => group.items.length > 0)
}

/** 처리해서 줄에서 빠진 뒤 고를 것 — 바로 다음, 마지막이었으면 앞의 것 */
export const nextAfter = ({ ids, gone }: { ids: readonly string[]; gone: string }): string | null => {
  const at = ids.indexOf(gone)
  return ids[at + 1] ?? ids[at - 1] ?? null
}

/* ---------------- 전표 ---------------- */

export type TicketLine = { name: string; qty: number; done?: boolean }

/** 열려 있는 전표를 모두 더한 만들 것 — 같은 이름끼리, 많은 차례 */
export const tallyLines = (tickets: readonly { done?: boolean; lines: readonly TicketLine[] }[]): { name: string; qty: number }[] => {
  const sums = new Map<string, number>()
  for (const ticket of tickets) if (!ticket.done) for (const line of ticket.lines) if (!line.done) sums.set(line.name, (sums.get(line.name) ?? 0) + line.qty)
  return [...sums].map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty)
}

/* ---------------- 자리 판 ---------------- */

/** 한 줄의 자리 — 이름(가1)이나 통로·빈 데(null). 모든 줄의 길이가 같아야 세로로 맞는다 */
export type SeatRow = { name: string; seats: readonly (string | null)[] }
export type SeatRun = { holder: string; row: number; rowSpan: number; col: number; colSpan: number; seats: string[]; lead: boolean }

/** 예매 한 건을 이어진 덩어리로 — 통로를 건너면 나뉘고, 같은 폭으로 바로 아래에 쌓인 줄은 하나로 합친다. 이름은 첫 덩어리(lead)에만 적는다 */
export const seatRuns = ({ rows, holderOf }: { rows: readonly SeatRow[]; holderOf: (seat: string) => string | undefined }): SeatRun[] => {
  const runs: SeatRun[] = []
  const named = new Set<string>()
  rows.forEach((row, rowAt) => {
    for (let col = 0; col < row.seats.length; ) {
      const seat = row.seats[col]
      const holder = seat === null ? undefined : holderOf(seat)
      if (!holder) {
        col += 1
        continue
      }
      const seats: string[] = []
      while (col + seats.length < row.seats.length) {
        const next = row.seats[col + seats.length]
        if (next === null || holderOf(next) !== holder) break
        seats.push(next)
      }
      const above = runs.find((run) => run.holder === holder && run.col === col && run.colSpan === seats.length && run.row + run.rowSpan === rowAt)
      if (above) {
        above.rowSpan += 1
        above.seats.push(...seats)
      } else {
        runs.push({ holder, row: rowAt, rowSpan: 1, col, colSpan: seats.length, seats, lead: !named.has(holder) })
        named.add(holder)
      }
      col += seats.length
    }
  })
  return runs
}

const whereIs = (rows: readonly SeatRow[]) => new Map(rows.flatMap((row, rowAt) => row.seats.flatMap((seat, col) => (seat === null ? [] : [[seat, { row: rowAt, col }] as const]))))

/** 자리 이름 한 줄 — '다 1–2', 떨어지면 '가 1, 3', 같은 번호로 쌓이면 '나·다 1–2'. 자리 이름에서 줄 이름을 뗀 나머지가 번호다 */
export const seatRange = ({ rows, seats }: { rows: readonly SeatRow[]; seats: readonly string[] }): string => {
  const places = whereIs(rows)
  const byRow = new Map<number, string[]>()
  for (const seat of [...seats].sort((a, b) => (places.get(a)?.col ?? 0) - (places.get(b)?.col ?? 0))) {
    const at = places.get(seat)
    if (at) byRow.set(at.row, [...(byRow.get(at.row) ?? []), seat.slice(rows[at.row].name.length)])
  }
  const numbers = (list: string[]) => {
    const parts: string[][] = []
    for (const number of list) {
      const last = parts.at(-1)
      if (last && Number(number) === Number(last.at(-1)) + 1) last.push(number)
      else parts.push([number])
    }
    return parts.map((part) => (part.length > 1 ? `${part[0]}–${part.at(-1)}` : part[0])).join(', ')
  }
  const lines: { names: string[]; text: string }[] = []
  for (const [row, list] of [...byRow].sort((a, b) => a[0] - b[0])) {
    const text = numbers(list)
    const last = lines.at(-1)
    if (last?.text === text) last.names.push(rows[row].name)
    else lines.push({ names: [rows[row].name], text })
  }
  return lines.map((line) => `${line.names.join('·')} ${line.text}`).join(', ')
}

type SeatChoice = { row: number; col: number; seats: string[] }

/** 붙은 빈자리 need개 — 통로를 건너지 않는다. score가 낮은 차례(기본은 앞줄부터) */
export const suggestSeats = ({ rows, isFree, need, score }: { rows: readonly SeatRow[]; isFree: (seat: string) => boolean; need: number; score?: (choice: SeatChoice) => number }): string[][] => {
  const found: SeatChoice[] = []
  rows.forEach((row, rowAt) => {
    for (let col = 0; col + need <= row.seats.length; col += 1) {
      const seats = row.seats.slice(col, col + need)
      if (seats.every((seat): seat is string => seat !== null && isFree(seat))) found.push({ row: rowAt, col, seats })
    }
  })
  const by = score ?? ((choice: SeatChoice) => choice.row * 1000 + choice.col)
  return found.sort((a, b) => by(a) - by(b)).map((choice) => choice.seats)
}

/** 화살표로 갈 자리 — 통로는 건너뛰고 끝에서는 그대로. 화살표가 아니면 null */
export const seatMove = ({ rows, from, key }: { rows: readonly SeatRow[]; from: string; key: string }): string | null => {
  const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[key]
  if (!step) return null
  const at = whereIs(rows).get(from)
  if (!at) return from
  let { row, col } = at
  for (;;) {
    row += step[0]
    col += step[1]
    if (!rows[row] || col < 0 || col >= rows[row].seats.length) return from
    const seat = rows[row].seats[col]
    if (seat !== null) return seat
  }
}

/* ---------------- 날짜 막대 — 모자라기 전에 닿나 ---------------- */

export type SupplyPart = { kind: 'have' | 'gap' | 'rest' | 'want'; start: number; end: number }

/** 남은 수(have)를 하루에 나가는 수(perDay)로 나눠 막대로 — 단위는 날, 0은 오늘 아침.
 * have 있는 것 · gap 비는 날(파는 날) · rest 비는 구간의 쉬는 날 · want 담은 것이 닿은 뒤. lasts는 파는 날로 며칠 치, until은 다시 떨어지는 날, gap은 비는 날 수 */
export const supplySpan = ({ have, perDay, arrive, order = 0, days, closed = [] }: { have: number; perDay: number; arrive: number; order?: number; days: number; closed?: readonly boolean[] }) => {
  /** at에서 시작해 파는 날로 length만큼 쓰면 끝나는 때 */
  const spend = (at: number, length: number) => {
    let left = length
    let day = at
    while (left > 1e-9) {
      if (day >= days) return day + left // 축 밖은 쉬는 날을 모르니 곧게 잇는다
      const until = Math.floor(day + 1e-9) + 1
      if (!closed[Math.floor(day + 1e-9)]) {
        const use = Math.min(until - day, left)
        left -= use
        day += use
      } else day = until
    }
    return day
  }
  const cut = (parts: SupplyPart[]) => parts.map((part) => ({ ...part, end: Math.min(part.end, days) })).filter((part) => part.end > part.start)

  const lasts = perDay > 0 ? have / perDay : Infinity
  if (!Number.isFinite(lasts)) return { lasts, until: Infinity, gap: 0, parts: cut([{ kind: 'have', start: 0, end: days }]) }

  const out = spend(0, lasts)
  const parts: SupplyPart[] = [{ kind: 'have', start: 0, end: out }]
  let gap = 0
  for (let at = out; at < arrive - 1e-9; ) {
    const until = Math.min(Math.floor(at + 1e-9) + 1, arrive)
    const kind = closed[Math.floor(at + 1e-9)] ? 'rest' : 'gap'
    if (kind === 'gap') gap += until - at
    const last = parts.at(-1)
    if (last && last.kind === kind) last.end = until
    else parts.push({ kind, start: at, end: until })
    at = until
  }
  const from = Math.max(out, arrive)
  const until = order > 0 ? spend(from, order / perDay) : out
  if (order > 0) parts.push({ kind: 'want', start: from, end: until })
  return { lasts, until, gap, parts: cut(parts) }
}

/* ---------------- 경로 ---------------- */

export type RouteStopTime = { id: string; eta: number; due?: number; doneAt?: number }

/** 몇 곳 가운데 몇 곳, 다음 곳, 끝나는 때, 약속보다 늦을 곳 */
export const routeProgress = <T extends RouteStopTime>({ stops }: { stops: readonly T[] }) => {
  const left = stops.filter((stop) => stop.doneAt === undefined)
  return {
    done: stops.length - left.length,
    total: stops.length,
    next: left[0] ?? null,
    endAt: stops.length > 0 ? (stops.at(-1)!.doneAt ?? stops.at(-1)!.eta) : null,
    late: left.filter((stop) => stop.due !== undefined && stop.eta > stop.due).map((stop) => stop.id),
  }
}
