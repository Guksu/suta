/* 업무 화면의 판(kit-desk-board) 여덟 꼴의 셈 — 의존성 0. 축은 분이든 날이든 숫자 하나로 센다(시각이면 자정부터의 분).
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

/** 권하는 자리 — 자원마다 처음 들어가는 때 가운데 가장 이른 것. by(나갈 시각)를 넘기면 inTime이 false다:
 * 버튼 위에 "12시까지 들어갈 자리가 없어요. 가장 빠른 건 12:30에 끝나요"를 적는다. from에는 지금과 손님이 오는 때 가운데 늦은 것. 넣을 데가 아예 없으면 null */
export const bestPlace = ({ lanes, need, from, to, by, step = 15 }: { lanes: readonly { id: string; items: readonly Range[] }[]; need: number; from: number; to: number; by?: number; step?: number }): { lane: string; start: number; end: number; inTime: boolean } | null => {
  let best: { lane: string; start: number } | null = null
  for (const lane of lanes) {
    const start = firstGap({ items: lane.items, need, from, to, step })
    if (start !== null && (!best || start < best.start)) best = { lane: lane.id, start }
  }
  return best && { ...best, end: best.start + need, inTime: by === undefined || best.start + need <= by }
}

/** 빈 때마다 말을 할지(say)와 누르면 놓일 시작(place). 고른 것(need)이 들어가고 나갈 시각(by)을 지키는 곳에만, 이른 것부터 most까지 말한다. after는 손님이 오는 때 — 그 앞에는 놓지 않는다
 * — 빈 때 열셋이 모두 "비어요"라고 하면 무늬다. 고른 것이 없으면 긴 것부터 */
export const sayGaps = <T extends Range>({ gaps, need, by, after = -Infinity, most = 6, step = 15 }: { gaps: readonly T[]; need?: number; by?: number; after?: number; most?: number; step?: number }): (T & { say: boolean; place: number | null })[] => {
  const spots = gaps.map((gap) => {
    const start = Math.ceil(Math.max(gap.start, after) / step) * step
    return { gap, place: need !== undefined && start + need <= gap.end ? start : null }
  })
  const worth = need === undefined ? [...spots].sort((a, b) => b.gap.end - b.gap.start - (a.gap.end - a.gap.start)) : spots.filter((spot) => spot.place !== null && (by === undefined || spot.place + need <= by)).sort((a, b) => a.place! - b.place!)
  const said = new Set(worth.slice(0, most))
  return spots.map((spot) => ({ ...spot.gap, say: said.has(spot), place: spot.place }))
}

/** 아직 끝나지 않은 일(open)은 지금 선까지 자란다 — 약속 시각에서 끝난 막대는 뒤가 빈자리로 읽힌다. 원래 끝은 due로 남겨 넘긴 부분을 따로 그린다 */
export const growOpen = <T extends Range & { open?: boolean }>({ items, now }: { items: readonly T[]; now: number }): (T & { due?: number })[] => items.map((item) => (item.open && item.end < now ? { ...item, end: now, due: item.end } : item))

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

export type TicketSize = { id: string; /** 머리(표 위의 여백까지) */ head: number; lines: readonly number[]; /** 완료 버튼 칸 */ end: number }
/** 전표의 한 쪽 — lines의 from부터 to 앞까지. of는 모두 몇 쪽인지(1이면 안 잘린 전표), last에만 완료 버튼.
 * home은 이 전표가 처음 선 열의 이름이고(지워지지 않는다), col은 지금 왼쪽에서 몇째 열인지다 */
export type TicketPart = { id: string; part: number; of: number; from: number; to: number; last: boolean; home: number; col: number; top: number; height: number }

type PackTickets = {
  tickets: readonly TicketSize[]
  /** 열의 높이(px) */
  height: number
  gap?: number
  /** 이어진 쪽의 머리 */
  again?: number
  /** 자를 때 쪽마다 남기는 줄 */
  least?: number
  /** 전표가 처음 선 열 — 지난 셈의 home을 모아 넘긴다. 나간 전표의 것도 지우지 않아야 되불렀을 때 제 열로 온다 */
  homes?: ReadonlyMap<string, number>
}

/** 전표를 열에 채운다. 열보다 긴 전표만 자르고, 들어가는 전표는 통째로 다음 열에 보낸다.
 * homes가 있으면 전표는 처음 선 열에 붙박인다 — 하나가 빠지면 그 열의 아래 전표만 올라오고, 열이 다 비었을 때만 오른쪽 열이 통째로 온다.
 * 만드는 사람은 전표의 자리를 외우고 있다. 빈 데를 메우려고 다시 채우면 하나를 끝낼 때마다 판 전체가 손 밑에서 움직인다 */
export const packTickets = ({ tickets, height, gap = 8, again = 32, least = 2, homes }: PackTickets): TicketPart[] => {
  const parts: Omit<TicketPart, 'col'>[] = []
  const sum = (list: readonly number[]) => list.reduce((all, one) => all + one, 0)
  const filled = new Map<number, number>()
  const wholeOf = (ticket: TicketSize) => ticket.head + sum(ticket.lines) + ticket.end

  /** 한 열에 다 못 들어가는 전표를 빈 열부터 잘라 이어 놓는다 */
  const cut = (ticket: TicketSize, home: number) => {
    const made: Omit<TicketPart, 'col' | 'of'>[] = []
    const count = ticket.lines.length
    let from = 0
    while (from < count || made.length === 0) {
      const part = made.length
      const head = part === 0 ? ticket.head : again
      const rest = head + sum(ticket.lines.slice(from)) + ticket.end
      let to = from
      let tall = head
      while (to < count && tall + ticket.lines[to] <= height) tall += ticket.lines[to++]
      while (to > from && count - to < least) tall -= ticket.lines[--to]
      // 남은 것이 다 들어가거나, 빈 열에도 두 줄이 안 들어가는 낮은 창 — 더 자르지 않는다
      const last = rest <= height || to - from < least
      made.push({ id: ticket.id, part, from, to: last ? count : to, last, home: home + part, top: 0, height: last ? rest : tall })
      if (last) break
      from = to
    }
    for (const one of made) {
      parts.push({ ...one, of: made.length })
      filled.set(one.home, one.height + gap)
    }
  }
  const put = (ticket: TicketSize, home: number) => {
    const top = filled.get(home) ?? 0
    const whole = wholeOf(ticket)
    parts.push({ id: ticket.id, part: 0, of: 1, from: 0, to: ticket.lines.length, last: true, home, top, height: whole })
    filled.set(home, top + whole + gap)
  }

  for (const ticket of tickets) {
    const home = homes?.get(ticket.id)
    if (home === undefined) continue
    const top = filled.get(home) ?? 0
    const long = wholeOf(ticket) > height
    // 기억한 열에 다 못 들어간다(줄이 길어졌거나 창이 낮아졌다) — 붙박아 두면 넘치므로 처음부터 다시 채운다
    if (long ? top > 0 : top + wholeOf(ticket) > height) return packTickets({ tickets, height, gap, again, least })
    if (long) cut(ticket, home)
    else put(ticket, home)
  }
  // 새로 온 전표는 맨 오른쪽 열의 아래로, 자리가 없으면 새 열로
  let end = Math.max(-1, ...filled.keys())
  let fresh = Math.max(end, ...(homes?.values() ?? [])) + 1
  for (const ticket of tickets) {
    if (homes?.has(ticket.id)) continue
    const long = wholeOf(ticket) > height
    if (end < 0 || long || (filled.get(end) ?? 0) + wholeOf(ticket) > height) end = fresh
    if (long) cut(ticket, end)
    else put(ticket, end)
    end = Math.max(...filled.keys())
    fresh = Math.max(fresh, end + 1)
  }

  // 빈 열은 세지 않는다 — 이름(home)은 그대로 두고 지금 몇째인지만 다시 센다
  const order = [...filled.keys()].sort((a, b) => a - b)
  const at = new Map(tickets.map((ticket, index) => [ticket.id, index]))
  return parts.map((part) => ({ ...part, col: order.indexOf(part.home) })).sort((a, b) => at.get(a.id)! - at.get(b.id)! || a.part - b.part)
}

/** 옆으로 넘겨서 보이지 않는 전표 — 앞(before)과 뒤(after). width는 열 하나와 사이, left는 넘긴 만큼, view는 보이는 폭. 한 쪽이라도 보이면 뺀다 */
export const ticketsOutside = ({ parts, width, left, view, slack = 24 }: { parts: readonly { id: string; col: number }[]; width: number; left: number; view: number; slack?: number }): { before: string[]; after: string[] } => {
  const seen = new Set(parts.filter((part) => (part.col + 1) * width > left + slack && part.col * width < left + view - slack).map((part) => part.id))
  const out = (test: (col: number) => boolean) => [...new Set(parts.filter((part) => !seen.has(part.id) && test(part.col)).map((part) => part.id))]
  return { before: out((col) => col * width < left), after: out((col) => col * width >= left) }
}

/* ---------------- 자리 판 ---------------- */

/** 한 줄의 자리 — 이름(가1)이나 통로·빈 데(null). 모든 줄의 길이가 같아야 세로로 맞는다 */
export type SeatRow = { name: string; seats: readonly (string | null)[] }
export type SeatRun = { holder: string; row: number; rowSpan: number; col: number; colSpan: number; seats: string[]; lead: boolean; /** 바로 윗줄에 같은 건이 있는 칸 — 폭이 달라 합치지 못한 두 줄 사이를 채운다 */ up?: { col: number; colSpan: number } }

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
        const over = runs.find((run) => run.holder === holder && run.row + run.rowSpan === rowAt && run.col < col + seats.length && run.col + run.colSpan > col)
        const left = over && Math.max(over.col, col)
        runs.push({
          holder,
          row: rowAt,
          rowSpan: 1,
          col,
          colSpan: seats.length,
          seats,
          lead: !named.has(holder),
          ...(over && left !== undefined && { up: { col: left, colSpan: Math.min(over.col + over.colSpan, col + seats.length) - left } }),
        })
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

type RouteHurt = { id: string; eta: number; /** 이 곳을 넣어서 더 늦어지는 분 — 이미 늦은 곳은 지금보다 몇 분 더 */ by: number }

/** 경로의 at번째에 한 곳을 넣으면 — 닿는 때(eta), 밀린 뒤의 시각, 약속을 (더) 넘기게 되는 곳(hurts), 이 곳의 약속을 넘기는 분(over).
 * "뒤에 늦어지는 곳 없음"은 이 셈이 빈 배열일 때만 적는다. leg는 앞 곳에서 이 곳까지, detour는 뒤가 밀리는 분 */
export const insertStop = <T extends RouteStopTime>({ stops, at, now, leg, detour = leg, due }: { stops: readonly T[]; at: number; now: number; leg: number; detour?: number; due?: number }) => {
  const prev = stops[at - 1]
  const eta = Math.max(prev?.doneAt ?? prev?.eta ?? now, now) + leg
  const moved = stops.map((stop, index) => (index >= at && stop.doneAt === undefined ? { ...stop, eta: stop.eta + detour } : stop))
  const hurts: RouteHurt[] = moved.flatMap((stop, index) => (index >= at && stop.doneAt === undefined && stop.due !== undefined && stop.eta > stop.due ? [{ id: stop.id, eta: stop.eta, by: stop.eta - Math.max(stop.due, stops[index].eta) }] : []))
  return { at, eta, stops: moved, hurts, over: due === undefined ? 0 : Math.max(0, eta - due) }
}

/** 넣을 차례를 고른다 — 제 약속을 지키고, 뒤를 덜 늦게 하고, 덜 돌아가는(cost) 차례로. 이미 다녀온 곳 앞에는 넣지 않는다 */
export const bestInsert = <T extends RouteStopTime>({ stops, now, leg, detour, due, cost }: { stops: readonly T[]; now: number; leg: number; detour?: number; due?: number; cost: (at: number) => number }) => {
  const first = stops.filter((stop) => stop.doneAt !== undefined).length
  const ways = Array.from({ length: stops.length - first + 1 }, (_, index) => ({ ...insertStop({ stops, at: first + index, now, leg, detour, due }), cost: cost(first + index) }))
  const harm = (way: (typeof ways)[number]) => way.hurts.reduce((all, one) => all + one.by, 0)
  return ways.sort((a, b) => a.over - b.over || harm(a) - harm(b) || a.cost - b.cost)[0] ?? null
}
