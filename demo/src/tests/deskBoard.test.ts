import { describe, expect, it } from 'vitest'
import {
  axisRatio,
  clashOf,
  clockOf,
  dayMarks,
  firstGap,
  groupByWait,
  hourMarks,
  laneNow,
  minutesOf,
  nextAfter,
  openGaps,
  orderByWait,
  placeSpans,
  routeProgress,
  seatMove,
  seatRange,
  seatRuns,
  snapTo,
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
