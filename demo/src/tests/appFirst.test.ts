import {
  SHELF_MAX,
  bigEm,
  openedAfter,
  orderBands,
  pickedPin,
  ratioOf,
  shelfColumns,
  shelfPlan,
  slotRows,
  slotsLeft,
  timeStates,
  toggleSlot,
} from '@skills/screen-kit/assets/appFirst'

/* ---------------- now — 정해진 때 ---------------- */

const at = (hour: number, minute = 0) => hour * 60 + minute
const DAY = [
  { at: at(8), done: true },
  { at: at(12, 30), done: false },
  { at: at(19), done: false },
]

describe('timeStates — 하루의 때를 지난 것·지금·다음으로 나눈다', () => {
  it('끝낸 때는 접고, 때가 된 것을 펼치고, 나머지는 다음이다', () => {
    expect(timeStates({ times: DAY, now: at(12, 34) })).toEqual(['done', 'now', 'next'])
  })

  it('때가 되기 30분 전부터 지금으로 친다', () => {
    expect(timeStates({ times: DAY, now: at(12) })).toEqual(['done', 'now', 'next'])
    expect(timeStates({ times: [{ at: at(8), done: false }, { at: at(12, 30), done: false }], now: at(12) })).toEqual(['missed', 'now'])
    expect(timeStates({ times: [{ at: at(8), done: false }, { at: at(12, 30), done: false }], now: at(11, 59) })).toEqual(['now', 'next'])
  })

  it('아직 때가 안 됐어도 다음 하나는 펼쳐 둔다 — 화면에서 가장 큰 덩어리가 비지 않는다', () => {
    expect(timeStates({ times: DAY, now: at(9) })).toEqual(['done', 'now', 'next'])
  })

  it('놓친 때는 다음 때가 되면 한 줄로 접힌다', () => {
    expect(timeStates({ times: DAY, now: at(19, 5) })).toEqual(['done', 'missed', 'now'])
  })

  it('지금 때를 끝내면 다음이 펼쳐지고, 다 끝내면 펼친 것이 없다', () => {
    expect(timeStates({ times: DAY.map((time, i) => ({ ...time, done: i < 2 })), now: at(12, 40) })).toEqual(['done', 'done', 'now'])
    expect(timeStates({ times: DAY.map((time) => ({ ...time, done: true })), now: at(19, 10) })).toEqual(['done', 'done', 'done'])
    expect(timeStates({ times: [], now: 0 })).toEqual([])
  })

  it('자리는 하나만 펼친다 — 순서가 뒤섞여 와도 시각으로 고른다', () => {
    const states = timeStates({ times: [{ at: at(19), done: false }, { at: at(8), done: false }, { at: at(12, 30), done: false }], now: at(12, 30) })
    expect(states).toEqual(['next', 'missed', 'now'])
  })
})

describe('openedAfter — 끝낸 뒤 초점이 갈 자리', () => {
  it('새로 펼친 때의 자리를 준다. 다 끝났으면 -1(쉬는 글)이다', () => {
    expect(openedAfter({ before: ['done', 'now', 'next'], after: ['done', 'done', 'now'] })).toBe(2)
    expect(openedAfter({ before: ['done', 'done', 'now'], after: ['done', 'done', 'done'] })).toBe(-1)
  })

  it('펼친 자리가 그대로면 옮기지 않는다(null)', () => {
    expect(openedAfter({ before: ['done', 'now', 'next'], after: ['done', 'now', 'next'] })).toBeNull()
    expect(openedAfter({ before: ['done', 'done'], after: ['done', 'done'] })).toBeNull()
  })
})

/* ---------------- bands — 지금 값으로 견준다 ---------------- */

describe('orderBands — 값이 작은 것부터, 칠하는 띠는 하나', () => {
  it('이른 것부터 놓고 맨 앞 하나만 first다', () => {
    const ordered = orderBands({ bands: [{ id: 'a', value: 12 }, { id: 'b', value: 3 }, { id: 'c', value: 7 }] })
    expect(ordered.map(({ band, first }) => [band.id, first])).toEqual([['b', true], ['c', false], ['a', false]])
  })

  it('값이 같으면 받은 순서, 칠은 그래도 하나다', () => {
    const ordered = orderBands({ bands: [{ id: 'a', value: 3 }, { id: 'b', value: 3 }] })
    expect(ordered.map(({ band, first }) => [band.id, first])).toEqual([['a', true], ['b', false]])
  })

  it('값이 없는 것(운행 끝·준비 중)은 맨 뒤로 보내고 칠하지 않는다', () => {
    const ordered = orderBands({ bands: [{ id: 'a', value: null }, { id: 'b', value: 9 }, { id: 'c', value: NaN }] })
    expect(ordered.map(({ band, first }) => [band.id, first])).toEqual([['b', true], ['a', false], ['c', false]])
    expect(orderBands({ bands: [{ value: null }] })).toEqual([{ band: { value: null }, first: false }])
  })

  it('클수록 좋은 값(남은 자리)은 거꾸로 놓고, 받은 배열은 건드리지 않는다', () => {
    const bands = [{ id: 'a', value: 1 }, { id: 'b', value: 8 }]
    expect(orderBands({ bands, better: 'high' })[0].band.id).toBe('b')
    expect(bands[0].id).toBe('a')
  })
})

/* ---------------- shelf — 하나는 크게 ---------------- */

const item = (id: string, over: { soldOut?: boolean; photo?: boolean } = {}) => ({ id, soldOut: false, photo: true, ...over })

describe('shelfPlan — 먼저 팔 것 하나를 크게', () => {
  it('첫 항목이 크게 서고 나머지는 한 바닥 위에 선다', () => {
    const plan = shelfPlan({ items: ['a', 'b', 'c', 'd'].map((id) => item(id)) })
    expect(plan.kind).toBe('shelf')
    expect(plan.lead?.id).toBe('a')
    expect(plan.rest.map(({ id }) => id)).toEqual(['b', 'c', 'd'])
  })

  it('다 팔린 것·사진 없는 것은 큰 자리에 서지 않는다', () => {
    const plan = shelfPlan({ items: [item('a', { soldOut: true }), item('b', { photo: false }), item('c'), item('d'), item('e'), item('f')] })
    expect(plan.lead?.id).toBe('c')
    expect(plan.rest.map(({ id }) => id)).toEqual(['a', 'b', 'd', 'e', 'f'])
  })

  it('다 팔린 날은 큰 자리 없이 모두 빈 자리로 남는다', () => {
    const plan = shelfPlan({ items: [item('a', { soldOut: true }), item('b', { soldOut: true })] })
    expect(plan).toMatchObject({ kind: 'shelf', lead: null })
    expect(plan.rest).toHaveLength(2)
  })

  it('여섯을 넘으면 격자, 사진 없는 것이 4개 중 1개를 넘으면 행 목록, 하나도 없으면 none', () => {
    expect(shelfPlan({ items: Array.from({ length: SHELF_MAX + 1 }, (_, i) => item(String(i))) }).kind).toBe('grid')
    expect(shelfPlan({ items: [item('a'), item('b', { photo: false }), item('c', { photo: false })] }).kind).toBe('rows')
    expect(shelfPlan({ items: [] })).toEqual({ kind: 'none', lead: null, rest: [] })
  })

  it('다 팔린 것은 자리를 비워 두니 사진이 없어도 모자란 것으로 세지 않는다', () => {
    expect(shelfPlan({ items: [item('a'), item('b', { soldOut: true, photo: false }), item('c', { soldOut: true, photo: false })] }).kind).toBe('shelf')
  })

  it('작은 칸의 열 수 — 줄이 어중간하게 비지 않는다', () => {
    expect([1, 2, 3, 4, 5, 6].map(shelfColumns)).toEqual([1, 2, 3, 2, 3, 3])
  })
})

/* ---------------- slots — 정해진 개수 ---------------- */

describe('slotRows·toggleSlot·slotsLeft — 판의 칸', () => {
  it('실물의 줄대로 나누고, 판 전체에서의 자리를 함께 준다', () => {
    const rows = slotRows({ slots: [true, true, false, false, false], perRow: 2 })
    expect(rows.map((row) => row.map(({ index, slot }) => [index, slot]))).toEqual([[[0, true], [1, true]], [[2, false], [3, false]], [[4, false]]])
  })

  it('perRow가 0이거나 숫자가 아니어도 멈추지 않는다(한 줄에 한 칸)', () => {
    expect(slotRows({ slots: [true, false], perRow: 0 })).toHaveLength(2)
    expect(slotRows({ slots: [true, false], perRow: NaN })).toHaveLength(2)
  })

  it('누른 칸만 뒤집고 다시 누르면 돌아온다. 없는 자리는 그대로다', () => {
    const slots = [true, true, false]
    const once = toggleSlot({ slots, index: 1 })
    expect(once).toEqual([true, false, false])
    expect(toggleSlot({ slots: once, index: 1 })).toEqual(slots)
    expect(toggleSlot({ slots, index: 9 })).toEqual(slots)
    expect(slots).toEqual([true, true, false])
  })

  it('남은 수는 빈 칸의 수다', () => {
    expect(slotsLeft([true, true, false, false])).toBe(2)
    expect(slotsLeft([])).toBe(0)
  })
})

/* ---------------- map·status·큰 글자 ---------------- */

describe('pickedPin — 시트에 띄울 자리', () => {
  const pins = [{ id: 'a', off: true }, { id: 'b' }, { id: 'c' }]
  it('고른 핀, 없으면 쓸 수 있는 첫 핀, 그것도 없으면 첫 핀, 핀이 없으면 null', () => {
    expect(pickedPin({ pins, picked: 'c' })?.id).toBe('c')
    expect(pickedPin({ pins, picked: 'z' })?.id).toBe('b')
    expect(pickedPin({ pins, picked: null })?.id).toBe('b')
    expect(pickedPin({ pins: [{ id: 'a', off: true }], picked: null })?.id).toBe('a')
    expect(pickedPin({ pins: [], picked: 'a' })).toBeNull()
  })
})

describe('ratioOf — 3px 선의 길이', () => {
  it('0과 1 사이로 묶고, 전체가 0이면 0이다', () => {
    expect(ratioOf({ done: 8, total: 10 })).toBe(0.8)
    expect(ratioOf({ done: 12, total: 10 })).toBe(1)
    expect(ratioOf({ done: -1, total: 10 })).toBe(0)
    expect(ratioOf({ done: 3, total: 0 })).toBe(0)
    expect(ratioOf({ done: NaN, total: 10 })).toBe(0)
  })
})

describe('bigEm — 큰 글자가 폭을 넘지 않게 하는 글자 폭', () => {
  it('자릿수가 늘수록 커진다 — CSS가 폭을 이 값으로 나눠 크기를 정한다', () => {
    expect(bigEm('3,420,000원')).toBeGreaterThan(5)
    expect(bigEm('3,420,000원')).toBeLessThan(6.5)
    expect(bigEm('128,420,000원')).toBeGreaterThan(bigEm('3,420,000원'))
  })

  it('빈 글자도 0이 되지 않는다 — 0으로 나누면 선언이 통째로 버려진다', () => {
    expect(bigEm('')).toBe(1)
  })
})
