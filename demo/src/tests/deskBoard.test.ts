import { describe, expect, it } from 'vitest'
import {
  axisRatio,
  bestInsert,
  bestPlace,
  clashOf,
  clockOf,
  dayMarks,
  firstGap,
  groupByWait,
  growOpen,
  hourMarks,
  insertStop,
  laneNow,
  minutesOf,
  nextAfter,
  openGaps,
  orderByWait,
  packTickets,
  placeSpans,
  routeProgress,
  sayGaps,
  seatMove,
  seatRange,
  seatRuns,
  snapTo,
  ticketsOutside,
  stageStats,
  suggestSeats,
  supplySpan,
  tallyLines,
  usedLength,
  type SeatRow,
} from '@skills/screen-kit/assets/deskBoard'

describe('시각과 축', () => {
  it('시각 글자와 분을 오간다 — 자정을 넘긴 시각은 24를 더한 채로 둔다', () => {
    expect(minutesOf('09:05')).toBe(545)
    expect(minutesOf('9:05')).toBe(545)
    expect(clockOf(545)).toBe('09:05')
    expect(clockOf(minutesOf('25:30'))).toBe('25:30')
    expect(clockOf(554.6)).toBe('09:15')
  })

  it('축의 눈금은 처음과 끝 사이의 정시다', () => {
    expect(hourMarks({ from: 540, to: 720 }).map((mark) => mark.label)).toEqual(['09:00', '10:00', '11:00', '12:00'])
    // 9시 반에 여는 곳 — 눈금은 정시에 서고 첫 눈금 앞에 30분이 남는다
    expect(hourMarks({ from: 570, to: 690 }).map((mark) => mark.at)).toEqual([600, 660])
  })

  it('축 밖의 값은 끝에 붙는다', () => {
    expect(axisRatio({ at: 600, from: 540, to: 660 })).toBe(0.5)
    expect(axisRatio({ at: 500, from: 540, to: 660 })).toBe(0)
    expect(axisRatio({ at: 900, from: 540, to: 660 })).toBe(1)
    expect(axisRatio({ at: 5, from: 5, to: 5 })).toBe(0)
  })

  it('날짜 눈금 — 요일과 쉬는 날, 달이 바뀌는 날을 함께 준다', () => {
    const marks = dayMarks({ from: '2026-10-30', days: 4, closed: [0, 6] })
    expect(marks.map((mark) => mark.date)).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02'])
    expect(marks.map((mark) => mark.closed)).toEqual([false, true, true, false])
    expect(marks.map((mark) => mark.newMonth)).toEqual([false, false, true, false])
    expect(marks[0].weekday).toBe(5)
  })
})

describe('placeSpans — 축 위의 막대 자리', () => {
  it('겹치지 않으면 저마다 폭을 다 쓴다. 맞닿은 것은 겹친 것이 아니다', () => {
    const placed = placeSpans({ items: [{ id: 'a', start: 540, end: 600 }, { id: 'b', start: 600, end: 660 }], from: 540, to: 660 })
    expect(placed).toEqual([
      { id: 'a', offset: 0, size: 0.5, track: 0, tracks: 1, cutStart: false, cutEnd: false },
      { id: 'b', offset: 0.5, size: 0.5, track: 0, tracks: 1, cutStart: false, cutEnd: false },
    ])
  })

  it('겹친 무리만 나란히 선다', () => {
    const placed = placeSpans({
      items: [{ id: 'a', start: 0, end: 60 }, { id: 'b', start: 30, end: 90 }, { id: 'c', start: 60, end: 100 }, { id: 'd', start: 100, end: 120 }],
      from: 0,
      to: 120,
    })
    const of = (id: string) => placed.find((one) => one.id === id)!
    expect([of('a').track, of('b').track, of('c').track]).toEqual([0, 1, 0])
    expect([of('a').tracks, of('b').tracks, of('c').tracks, of('d').tracks]).toEqual([2, 2, 2, 1])
  })

  it('축 밖으로 나간 쪽은 잘렸다고 알리고, 아예 밖인 것은 뺀다', () => {
    const placed = placeSpans({ items: [{ id: 'a', start: 480, end: 600 }, { id: 'b', start: 300, end: 400 }, { id: 'c', start: 640, end: 900 }], from: 540, to: 660 })
    expect(placed.map((one) => one.id)).toEqual(['a', 'c'])
    expect(placed[0]).toMatchObject({ cutStart: true, cutEnd: false, offset: 0, size: 0.5 })
    expect(placed[1]).toMatchObject({ cutStart: false, cutEnd: true })
  })
})

describe('자리 붙이기·겹침·빈 때', () => {
  const items = [
    { id: 'a', start: 540, end: 600 },
    { id: 'lunch', start: 720, end: 780 },
    { id: 'b', start: 780, end: 840 },
  ]

  it('15분에 붙고, 축을 벗어나지 않게 끝에서 멈춘다', () => {
    expect(snapTo({ value: 608, step: 15 })).toBe(615)
    expect(snapTo({ value: 530, step: 15, min: 540, max: 1140, size: 60 })).toBe(540)
    expect(snapTo({ value: 1130, step: 15, min: 540, max: 1140, size: 60 })).toBe(1080)
  })

  it('겹치는 것을 돌려준다 — 옮기는 자신은 빼고, 맞닿은 것은 겹치지 않는다', () => {
    expect(clashOf({ items, start: 700, end: 730 })?.id).toBe('lunch')
    expect(clashOf({ items, start: 600, end: 720 })).toBeNull()
    expect(clashOf({ items, start: 550, end: 600, ignore: 'a' })).toBeNull()
  })

  it('지금 뒤에서 처음으로 들어가는 자리', () => {
    expect(firstGap({ items, need: 60, from: 552, to: 1140 })).toBe(600)
    expect(firstGap({ items, need: 150, from: 552, to: 1140 })).toBe(840)
    expect(firstGap({ items, need: 60, from: 613, to: 1140 })).toBe(615)
    expect(firstGap({ items, need: 400, from: 552, to: 1140 })).toBeNull()
  })

  it('빈 때는 정한 길이보다 긴 것만', () => {
    expect(openGaps({ items, from: 552, to: 900, least: 60 })).toEqual([{ start: 600, end: 720 }, { start: 840, end: 900 }])
    expect(openGaps({ items: [], from: 0, to: 60, least: 60 })).toEqual([{ start: 0, end: 60 }])
  })

  it('쓴 길이는 겹친 때를 두 번 세지 않는다', () => {
    expect(usedLength({ items: [{ start: 0, end: 60 }, { start: 30, end: 90 }, { start: 100, end: 130 }], from: 0, to: 120 })).toBe(110)
  })

  it('지금 안에 있는 것·다음 것·언제 비는지를 준다. 붙어 있는 다음 것까지 이어서 본다', () => {
    const chain = [{ id: 'x', start: 540, end: 620 }, { id: 'y', start: 620, end: 660 }, { id: 'z', start: 720, end: 780 }]
    expect(laneNow({ items: chain, now: 600 })).toEqual({ inside: chain[0], next: chain[1], freeAt: 660 })
    expect(laneNow({ items: chain, now: 690 })).toEqual({ inside: null, next: chain[2], freeAt: 690 })
    // 시간을 넘겨 아직 안에 있으면(end가 지났는데 끝내지 않음) open으로 알린다
    expect(laneNow({ items: [{ id: 'late', start: 500, end: 560, open: true }], now: 600 })).toMatchObject({ inside: { id: 'late' }, freeAt: 600 })
  })
})

describe('단계·줄', () => {
  const cards = [{ id: 'a', since: 600 }, { id: 'b', since: 560 }, { id: 'c', since: 610 }]

  it('단계 머리 — 건수, 가장 오래 머문 시간, 한도를 넘긴 수', () => {
    expect(stageStats({ cards, now: 620, limit: 40 })).toEqual({ count: 3, longest: 60, over: 1 })
    expect(stageStats({ cards: [], now: 620 })).toEqual({ count: 0, longest: 0, over: 0 })
  })

  it('줄 세우기 — 약속을 넘긴 것(많이 넘긴 차례), 약속이 가까운 것, 약속이 없으면 오래 기다린 차례', () => {
    const items = [
      { id: 'new', since: 615 },
      { id: 'soon', since: 600, due: 640 },
      { id: 'over', since: 500, due: 610 },
      { id: 'more', since: 520, due: 580 },
      { id: 'old', since: 400 },
    ]
    expect(orderByWait({ items, now: 620 }).map((item) => item.id)).toEqual(['more', 'over', 'soon', 'old', 'new'])
    expect(items[0].id).toBe('new')
  })

  it('묶음 — 비어 있는 묶음은 빼고, 묶음 안도 줄이 서 있다', () => {
    const groups = groupByWait({
      items: [{ id: 'a', since: 600, due: 605 }, { id: 'b', since: 600, due: 900 }, { id: 'c', since: 590, due: 604 }],
      now: 620,
      groups: [{ key: 'now', within: 0 }, { key: 'soon', within: 60 }, { key: 'later' }],
    })
    expect(groups.map((group) => [group.key, group.items.map((item) => item.id)])).toEqual([['now', ['c', 'a']], ['later', ['b']]])
  })

  it('처리해서 줄에서 빠지면 바로 다음 것이 골라진다. 마지막이면 앞의 것', () => {
    expect(nextAfter({ ids: ['a', 'b', 'c'], gone: 'b' })).toBe('c')
    expect(nextAfter({ ids: ['a', 'b', 'c'], gone: 'c' })).toBe('b')
    expect(nextAfter({ ids: ['a'], gone: 'a' })).toBeNull()
  })
})

describe('전표 — 지금 만들 것 모두', () => {
  it('끝난 줄과 끝난 전표는 빼고, 많은 차례로 센다', () => {
    const tally = tallyLines([
      { lines: [{ name: '떡볶이', qty: 2 }, { name: '순대', qty: 1, done: true }] },
      { lines: [{ name: '김밥', qty: 1 }, { name: '떡볶이', qty: 1 }] },
      { done: true, lines: [{ name: '김밥', qty: 9 }] },
    ])
    expect(tally).toEqual([{ name: '떡볶이', qty: 3 }, { name: '김밥', qty: 1 }])
  })
})

describe('자리 판', () => {
  // 통로(null)가 가운데 있는 두 구역
  const rows: SeatRow[] = [
    { name: '가', seats: ['가1', '가2', '가3', null, '가4', '가5', '가6'] },
    { name: '나', seats: ['나1', '나2', '나3', null, '나4', '나5', '나6'] },
    { name: '다', seats: ['다1', '다2', '다3', null, '다4', '다5', '다6'] },
  ]
  const held: Record<string, string> = { 가1: 'k', 가2: 'k', 나1: 'g', 나2: 'g', 나3: 'g', 다1: 'g', 다2: 'g', 다3: 'g', 가3: 'p', 가4: 'p' }

  it('한 건은 이어진 한 덩어리 — 통로를 건너면 나뉘고, 같은 폭으로 쌓인 줄은 하나로 합친다', () => {
    const runs = seatRuns({ rows, holderOf: (seat) => held[seat] })
    expect(runs.filter((run) => run.holder === 'k')).toEqual([{ holder: 'k', row: 0, rowSpan: 1, col: 0, colSpan: 2, seats: ['가1', '가2'], lead: true }])
    expect(runs.filter((run) => run.holder === 'g')).toEqual([{ holder: 'g', row: 1, rowSpan: 2, col: 0, colSpan: 3, seats: ['나1', '나2', '나3', '다1', '다2', '다3'], lead: true }])
    expect(runs.filter((run) => run.holder === 'p').map((run) => [run.col, run.lead])).toEqual([[2, true], [4, false]])
  })

  it('자리 이름을 한 줄로 — 붙은 번호는 줄이고 줄이 다르면 나눈다', () => {
    expect(seatRange({ rows, seats: ['가1', '가2', '가3'] })).toBe('가 1–3')
    expect(seatRange({ rows, seats: ['가1', '가3'] })).toBe('가 1, 3')
    expect(seatRange({ rows, seats: ['나3', '다1', '다2'] })).toBe('나 3, 다 1–2')
    expect(seatRange({ rows, seats: ['나1', '나2', '다1', '다2'] })).toBe('나·다 1–2')
    expect(seatRange({ rows, seats: [] })).toBe('')
  })

  it('붙은 빈자리를 찾는다 — 통로를 건너지 않고, 점수가 낮은 차례로', () => {
    const free = new Set(['가5', '가6', '나4', '나5', '나6', '다4'])
    const found = suggestSeats({ rows, isFree: (seat) => free.has(seat), need: 2, score: ({ col }) => col })
    expect(found).toEqual([['나4', '나5'], ['가5', '가6'], ['나5', '나6']])
    expect(suggestSeats({ rows, isFree: (seat) => free.has(seat), need: 4 })).toEqual([])
  })

  it('화살표로 옆자리·앞뒷줄로 간다 — 통로는 건너뛰고 끝에서는 멈춘다', () => {
    expect(seatMove({ rows, from: '가3', key: 'ArrowRight' })).toBe('가4')
    expect(seatMove({ rows, from: '가3', key: 'ArrowDown' })).toBe('나3')
    expect(seatMove({ rows, from: '가1', key: 'ArrowLeft' })).toBe('가1')
    expect(seatMove({ rows, from: '다2', key: 'ArrowDown' })).toBe('다2')
    expect(seatMove({ rows, from: '다2', key: 'Enter' })).toBeNull()
  })
})

describe('supplySpan — 모자라기 전에 닿나', () => {
  it('닿기 전에 떨어지면 비는 구간이 생기고, 담은 것은 닿는 날부터 이어진다', () => {
    const span = supplySpan({ have: 30, perDay: 20, arrive: 3, order: 100, days: 14 })
    expect(span.lasts).toBe(1.5)
    expect(span.parts).toEqual([{ kind: 'have', start: 0, end: 1.5 }, { kind: 'gap', start: 1.5, end: 3 }, { kind: 'want', start: 3, end: 8 }])
    expect(span.until).toBe(8)
    expect(span.gap).toBe(1.5)
  })

  it('쉬는 날에는 줄지 않고, 비는 구간의 쉬는 날은 따로 센다', () => {
    const closed = [false, false, true, true, false, false]
    const span = supplySpan({ have: 10, perDay: 10, arrive: 5, days: 6, closed })
    expect(span.parts).toEqual([{ kind: 'have', start: 0, end: 1 }, { kind: 'gap', start: 1, end: 2 }, { kind: 'rest', start: 2, end: 4 }, { kind: 'gap', start: 4, end: 5 }])
    expect(span.gap).toBe(2)
    // 남은 것이 쉬는 날 앞에서 끝나지 않으면 쉬는 날을 지나 이어진다
    expect(supplySpan({ have: 30, perDay: 10, arrive: 0, days: 6, closed }).lasts).toBe(3)
    expect(supplySpan({ have: 30, perDay: 10, arrive: 0, days: 6, closed }).parts).toEqual([{ kind: 'have', start: 0, end: 5 }])
  })

  it('닿을 때 아직 남아 있으면 남은 것 뒤로 이어진다. 축 끝에서 자른다', () => {
    const span = supplySpan({ have: 50, perDay: 10, arrive: 2, order: 400, days: 14 })
    expect(span.gap).toBe(0)
    expect(span.parts).toEqual([{ kind: 'have', start: 0, end: 5 }, { kind: 'want', start: 5, end: 14 }])
    expect(span.until).toBe(45)
  })

  it('나가지 않는 물건은 끝까지 남는다', () => {
    expect(supplySpan({ have: 5, perDay: 0, arrive: 3, days: 14 })).toMatchObject({ lasts: Infinity, parts: [{ kind: 'have', start: 0, end: 14 }], gap: 0 })
    expect(supplySpan({ have: 0, perDay: 4, arrive: 2, days: 14 }).parts).toEqual([{ kind: 'gap', start: 0, end: 2 }])
  })
})

describe('경로', () => {
  it('몇 곳 가운데 몇 곳, 다음 곳, 마지막 도착, 늦는 곳', () => {
    const stops = [
      { id: '1', eta: 560, doneAt: 562 },
      { id: '2', eta: 600, due: 590 },
      { id: '3', eta: 640, due: 660 },
    ]
    expect(routeProgress({ stops })).toEqual({ done: 1, total: 3, next: stops[1], endAt: 640, late: ['2'] })
    expect(routeProgress({ stops: [] })).toEqual({ done: 0, total: 0, next: null, endAt: null, late: [] })
  })
})

describe('권하는 자리가 그 건의 조건을 지키나', () => {
  const items = (...spans: [string, string][]) => spans.map(([a, b]) => ({ start: minutesOf(a), end: minutesOf(b) }))
  const lanes = [
    { id: '1', items: items(['09:40', '11:10'], ['11:30', '12:30']) },
    { id: '2', items: items(['10:30', '11:45'], ['13:30', '14:30']) },
  ]
  const day = { from: minutesOf('10:14'), to: minutesOf('19:00') }

  it('나갈 시각 안에 끝나는 자리가 있으면 그 자리', () => {
    expect(bestPlace({ lanes, need: 45, by: minutesOf('13:00'), ...day })).toEqual({ lane: '2', start: minutesOf('11:45'), end: minutesOf('12:30'), inTime: true })
  })

  it('없으면 가장 빠른 자리를 주되 시각을 넘긴다고 알린다 — 부르는 쪽이 그대로 적는다', () => {
    expect(bestPlace({ lanes, need: 45, by: minutesOf('12:00'), ...day })).toEqual({ lane: '2', start: minutesOf('11:45'), end: minutesOf('12:30'), inTime: false })
    expect(bestPlace({ lanes, need: 600, ...day })).toBeNull()
  })

  it('빈 때의 말은 고른 것이 들어가고 나갈 시각을 지키는 곳에만, 이른 것부터 정한 수까지', () => {
    const gaps = [
      { lane: '1', start: minutesOf('10:50'), end: minutesOf('11:30') },
      { lane: '2', start: minutesOf('11:45'), end: minutesOf('13:30') },
      { lane: '3', start: minutesOf('10:20'), end: minutesOf('12:00') },
      { lane: '4', start: minutesOf('15:00'), end: minutesOf('17:00') },
    ]
    const say = (over: object) => sayGaps({ gaps, need: 45, ...over }).filter((gap) => gap.say).map((gap) => gap.lane)
    expect(say({})).toEqual(['2', '3', '4'])
    expect(say({ by: minutesOf('12:00') })).toEqual(['3'])
    expect(say({ most: 1 })).toEqual(['3'])
    // 손님이 오기 전에는 넣지 않는다 — 13:00에 오는 차에 11:45를 권하면 틀린 답이다
    expect(sayGaps({ gaps, need: 45, after: minutesOf('12:30') }).map((gap) => gap.place)).toEqual([null, minutesOf('12:30'), null, minutesOf('15:00')])
    // 말하지 않는 곳도 들어가면 누를 수는 있다. 시작은 15분에 붙는다
    expect(sayGaps({ gaps, need: 45, by: minutesOf('12:00') }).map((gap) => gap.place)).toEqual([null, minutesOf('11:45'), minutesOf('10:30'), minutesOf('15:00')])
    // 고른 것이 없으면 긴 것부터 말한다
    expect(sayGaps({ gaps, most: 2 }).filter((gap) => gap.say).map((gap) => gap.lane)).toEqual(['2', '4'])
  })
})

describe('growOpen — 끝나지 않은 일은 지금 선까지 자란다', () => {
  it('약속이 지났는데 끝내지 않은 것만 늘리고 원래 끝을 due로 남긴다', () => {
    const now = 614
    const [late, open, done] = growOpen({ now, items: [{ start: 540, end: 600, open: true }, { start: 580, end: 670, open: true }, { start: 540, end: 580 }] })
    expect(late).toEqual({ start: 540, end: 614, due: 600, open: true })
    expect(open.end).toBe(670)
    expect(open).not.toHaveProperty('due')
    expect(done.end).toBe(580)
  })
})

describe('packTickets — 전표를 열에 채운다', () => {
  const slip = (id: string, lines: number) => ({ id, head: 50, lines: Array.from({ length: lines }, () => 36), end: 60 })
  const heights = (parts: ReturnType<typeof packTickets>) => parts.map((part) => [part.id, part.col, part.top, part.from, part.to])

  it('들어가면 같은 열에 이어서 쌓는다', () => {
    expect(heights(packTickets({ tickets: [slip('a', 2), slip('b', 1)], height: 400, gap: 8, again: 40 }))).toEqual([['a', 0, 0, 0, 2], ['b', 0, 190, 0, 1]])
  })

  it('열 높이에 들어가는 전표는 자르지 않고 통째로 다음 열에 보낸다', () => {
    const parts = packTickets({ tickets: [slip('a', 2), slip('b', 5)], height: 400, gap: 8, again: 40 })
    expect(heights(parts)).toEqual([['a', 0, 0, 0, 2], ['b', 1, 0, 0, 5]])
    expect(parts[1]).toMatchObject({ part: 0, of: 1, last: true })
  })

  it('한 열보다 긴 전표만 자른다 — 빈 열에서 시작하고, 쪽마다 모두 몇 쪽인지 안다', () => {
    const tickets = [slip('a', 3), slip('b', 26), slip('c', 6)]
    const parts = packTickets({ tickets, height: 420, gap: 8, again: 40 })
    const cut = parts.filter((part) => part.id === 'b')
    expect(cut[0]).toMatchObject({ col: 1, top: 0, part: 0, last: false })
    expect(cut.reduce((sum, part) => sum + part.to - part.from, 0)).toBe(26)
    expect(cut.map((part) => part.part)).toEqual(cut.map((_, index) => index))
    expect(new Set(cut.map((part) => part.of))).toEqual(new Set([cut.length]))
    for (const part of cut) expect(part.to - part.from).toBeGreaterThanOrEqual(2)
    for (const part of parts) expect(part.top + part.height).toBeLessThanOrEqual(420)
    const byCol = new Map<number, typeof parts>()
    parts.forEach((part) => byCol.set(part.col, [...(byCol.get(part.col) ?? []), part]))
    for (const list of byCol.values()) list.forEach((part, index) => index > 0 && expect(part.top).toBeGreaterThanOrEqual(list[index - 1].top + list[index - 1].height))
  })

  /** 처음 채운 뒤의 열 이름 — 판은 이것을 기억했다가 다음 셈에 넘긴다 */
  const homesOf = (parts: ReturnType<typeof packTickets>, old = new Map<string, number>()) => new Map([...old, ...parts.filter((part) => part.part === 0).map((part) => [part.id, part.home] as const)])
  // 높이 400에 두 장씩: a b | c d | e f
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => slip(id, 2))

  it('전표가 빠지면 그 열의 아래 전표만 올라오고 다른 열은 멈춰 있는다', () => {
    const before = packTickets({ tickets: six, height: 400, gap: 8, again: 40 })
    const after = packTickets({ tickets: six.filter((one) => one.id !== 'a'), height: 400, gap: 8, again: 40, homes: homesOf(before) })
    const spot = (parts: typeof before, id: string) => parts.filter((part) => part.id === id).map((part) => [part.col, part.top])
    expect(spot(after, 'b')).toEqual([[0, 0]])
    for (const id of ['c', 'd', 'e', 'f']) expect(spot(after, id)).toEqual(spot(before, id))
  })

  it('열 하나가 다 비면 오른쪽 열이 통째로 한 칸 온다. 되부르면 비었던 열이 제자리에 다시 선다', () => {
    const before = packTickets({ tickets: six, height: 400, gap: 8, again: 40 })
    const homes = homesOf(before)
    const pulled = packTickets({ tickets: six.slice(2), height: 400, gap: 8, again: 40, homes })
    expect(pulled.map((part) => [part.id, part.col, part.top])).toEqual([['c', 0, 0], ['d', 0, 190], ['e', 1, 0], ['f', 1, 190]])
    const back = packTickets({ tickets: six.slice(1), height: 400, gap: 8, again: 40, homes: homesOf(pulled, homes) })
    expect(back.map((part) => [part.id, part.col, part.top])).toEqual([['b', 0, 0], ['c', 1, 0], ['d', 1, 190], ['e', 2, 0], ['f', 2, 190]])
  })

  it('새 전표는 맨 오른쪽 열의 아래로 온다 — 왼쪽에 빈 데가 있어도 끼어들지 않는다', () => {
    const before = packTickets({ tickets: six.slice(0, 3), height: 400, gap: 8, again: 40 })
    const homes = homesOf(before)
    const after = packTickets({ tickets: [slip('b', 2), slip('c', 2), slip('d', 1), slip('e', 2)], height: 400, gap: 8, again: 40, homes })
    expect(after.map((part) => [part.id, part.col])).toEqual([['b', 0], ['c', 1], ['d', 1], ['e', 2]])
  })

  it('기억한 열에 다 들어가지 않으면(줄이 길어졌거나 창이 낮아졌을 때) 처음부터 다시 채운다', () => {
    const homes = homesOf(packTickets({ tickets: six, height: 400, gap: 8, again: 40 }))
    const after = packTickets({ tickets: six, height: 300, gap: 8, again: 40, homes })
    expect(after.map((part) => [part.id, part.col, part.top])).toEqual(six.map((one, index) => [one.id, index, 0]))
  })

  it('넘겨서 보이지 않는 전표를 쪽마다 센다 — 나뉜 전표는 한 쪽이라도 보이면 센 것이 아니다', () => {
    const parts = [{ id: 'a', col: 0 }, { id: 'b', col: 0 }, { id: 'b', col: 1 }, { id: 'c', col: 2 }, { id: 'd', col: 4 }, { id: 'e', col: 5 }]
    expect(ticketsOutside({ parts, width: 100, left: 100, view: 250 })).toEqual({ before: ['a'], after: ['d', 'e'] })
    expect(ticketsOutside({ parts, width: 100, left: 0, view: 600 })).toEqual({ before: [], after: [] })
  })
})

describe('경로에 한 곳을 넣으면', () => {
  const stops = [
    { id: 'a', eta: 700, doneAt: 700 },
    { id: 'b', eta: 811, due: 800 },
    { id: 'c', eta: 825 },
    { id: 'd', eta: 842, due: 850 },
  ]

  it('뒤의 곳이 얼마나 더 늦어지는지 — 이미 늦은 곳도 "더 늦어요"로 센다', () => {
    const put = insertStop({ stops, at: 1, now: 802, leg: 14 })
    expect(put.eta).toBe(816)
    expect(put.hurts).toEqual([{ id: 'b', eta: 825, by: 14 }, { id: 'd', eta: 856, by: 6 }])
    expect(put.stops.map((stop) => [stop.id, stop.eta])).toEqual([['a', 700], ['b', 825], ['c', 839], ['d', 856]])
  })

  it('늦은 곳 앞에는 권하지 않는다 — 덜 돌아가도 뒤로 보낸다', () => {
    const best = bestInsert({ stops, now: 802, leg: 14, cost: (at) => (at === 1 ? 0 : at) })
    expect(best?.at).toBe(4)
    expect(best?.hurts).toEqual([])
  })

  it('제 약속을 못 지키는 차례는 뒤로 밀리고, 이미 다녀온 곳 앞에는 넣지 않는다', () => {
    const due = bestInsert({ stops, now: 802, leg: 14, due: 830, cost: () => 0 })
    expect(due?.at).toBe(2)
    expect(due?.over).toBe(0)
    expect(bestInsert({ stops: stops.slice(0, 1), now: 802, leg: 14, cost: () => 0 })?.at).toBe(1)
    expect(bestInsert({ stops: [], now: 802, leg: 14, cost: () => 0 })).toMatchObject({ at: 0, eta: 816 })
  })
})

describe('seatRuns — 두 줄에 걸친 한 건', () => {
  it('폭이 달라 합치지 못해도 겹친 칸을 이어 준다 — 두 건으로 읽히지 않게', () => {
    const rows: SeatRow[] = [
      { name: '가', seats: [null, '가1', '가2', '가3'] },
      { name: '나', seats: ['나1', '나2', '나3', '나4'] },
    ]
    const runs = seatRuns({ rows, holderOf: (seat) => (['가1', '가2', '나1', '나2', '나3'].includes(seat) ? 'x' : undefined) })
    expect(runs).toHaveLength(2)
    expect(runs[1].up).toEqual({ col: 1, colSpan: 2 })
    expect(runs[0].up).toBeUndefined()
  })
})
