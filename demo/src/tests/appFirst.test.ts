import {
  PIN_GAP,
  SHELF_MAX,
  bandGroups,
  bigEm,
  groupPins,
  moveOf,
  openedAfter,
  orderBands,
  pickedPin,
  ratioOf,
  sheetOpen,
  shelfPlan,
  shelfSpans,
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

describe('bandGroups — 탈 수 있는 띠와 끝난 줄을 나눈다', () => {
  it('값이 있는 것은 이른 순서의 띠, 없는 것은 받은 순서의 얇은 줄이다', () => {
    const { live, ended } = bandGroups({ bands: [{ id: 'a', value: null }, { id: 'b', value: 9 }, { id: 'c', value: 2 }, { id: 'd', value: null }] })
    expect(live.map(({ id }) => id)).toEqual(['c', 'b'])
    expect(ended.map(({ id }) => id)).toEqual(['a', 'd'])
  })

  it('모두 끝났으면 띠가 없다', () => {
    expect(bandGroups({ bands: [{ id: 'a', value: null }] })).toEqual({ live: [], ended: [{ id: 'a', value: null }] })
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

  it('통사진(scene)만 있어도 큰 자리에 서고, 모자란 것으로 세지 않는다', () => {
    const plan = shelfPlan({ items: [{ id: 'a', scene: '/box.webp' }, { id: 'b', photo: '/b.webp' }] })
    expect(plan.kind).toBe('shelf')
    expect(plan.lead?.id).toBe('a')
  })

  it('작은 칸의 줄 — 아래로 갈수록 작아지고, 어느 줄도 비지 않는다(여섯 칸 가운데 차지하는 칸)', () => {
    expect(shelfSpans(5)).toEqual([3, 3, 2, 2, 2])
    expect(shelfSpans(4)).toEqual([3, 3, 3, 3])
    expect(shelfSpans(3)).toEqual([2, 2, 2])
    expect(shelfSpans(2)).toEqual([3, 3])
    expect(shelfSpans(1)).toEqual([6])
    expect(shelfSpans(6)).toEqual([2, 2, 2, 2, 2, 2])
    expect(shelfSpans(0)).toEqual([])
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

describe('groupPins — 겹치는 핀을 한 묶음으로', () => {
  const size = { width: 390, height: 500 }
  const pin = (id: string, x: number, y: number) => ({ id, x, y })

  it('48px 안에 든 핀은 하나로 묶고, 자리는 그 가운데다', () => {
    const groups = groupPins({ pins: [pin('a', 20, 20), pin('b', 26, 24), pin('c', 80, 70)], ...size })
    expect(groups.map(({ ids }) => ids)).toEqual([['a', 'b'], ['c']])
    expect(groups[0]).toMatchObject({ x: 23, y: 22 })
    expect(PIN_GAP).toBe(48)
  })

  it('고른 핀은 묶이지 않는다 — 시트에 뜬 자리가 지도에서 사라지면 안 된다', () => {
    const groups = groupPins({ pins: [pin('a', 20, 20), pin('b', 24, 20), pin('c', 28, 20)], ...size, picked: 'b' })
    expect(groups.map(({ ids }) => ids)).toEqual([['a', 'c'], ['b']])
  })

  it('지도의 크기를 아직 모르면(0) 묶지 않고, 넓은 지도에서는 풀린다', () => {
    const pins = [pin('a', 20, 20), pin('b', 26, 24)]
    expect(groupPins({ pins, width: 0, height: 0 })).toHaveLength(2)
    expect(groupPins({ pins, width: 1280, height: 700 })).toHaveLength(2)
    expect(groupPins({ pins: [], ...size })).toEqual([])
  })
})

describe('sheetOpen — 손잡이를 끈 만큼 시트를 펼치거나 접는다', () => {
  it('24px 넘게 위로 끌면 펼치고 아래로 끌면 접는다. 그보다 짧으면 누른 것이라 뒤집는다', () => {
    expect(sheetOpen({ open: false, dy: -40 })).toBe(true)
    expect(sheetOpen({ open: true, dy: 40 })).toBe(false)
    expect(sheetOpen({ open: false, dy: 40 })).toBe(false)
    expect(sheetOpen({ open: false, dy: 2 })).toBe(true)
    expect(sheetOpen({ open: true, dy: -3 })).toBe(false)
  })
})

describe('moveOf — 끝낸 때의 제목이 제자리로 옮겨 가는 거리', () => {
  const place = ({ row, left, top, size }: { row: number; left: number; top: number; size: number }) => ({ row: { top: row }, when: { left, top, size } })

  it('줄이 밀린 거리와, 줄 안에서 제목이 옮기고 줄어든 만큼을 따로 준다', () => {
    // 펼쳤던 때가 한 줄로 접힌다 — 줄은 그 자리, 제목만 30에서 15로
    expect(moveOf({ from: place({ row: 100, left: 20, top: 116, size: 30 }), to: place({ row: 100, left: 20, top: 115, size: 15 }) })).toEqual({ slide: 0, dx: 0, dy: 1, scale: 2 })
    // 다음 때가 위로 올라오며 펼쳐진다
    expect(moveOf({ from: place({ row: 400, left: 20, top: 415, size: 15 }), to: place({ row: 152, left: 20, top: 168, size: 30 }) })).toEqual({ slide: 248, dx: 0, dy: -1, scale: 0.5 })
  })

  it('크기를 잴 수 없으면(숨은 화면) 움직이지 않는다', () => {
    const none = place({ row: 0, left: 0, top: 0, size: NaN })
    expect(moveOf({ from: none, to: none })).toEqual({ slide: 0, dx: 0, dy: 0, scale: 1 })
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

  it('Pretendard 600으로 잰 폭(5.58em)보다 좁게 잡지 않는다 — 좁으면 320 화면에서 값이 여백 밖으로 나간다', () => {
    expect(bigEm('3,420,000원')).toBeGreaterThanOrEqual(5.58)
  })

  it('원화 기호는 숫자보다 훨씬 넓다 — 라틴 대문자 폭으로 어림하면 "₩1,284,000"이 320 화면의 여백을 14px 넘는다', () => {
    // 크롬에서 굵기 600으로 잰 폭: 292.19px ÷ 51.10px = 5.72em
    expect(bigEm('₩1,284,000')).toBeGreaterThanOrEqual(5.72)
  })

  it('빈 글자도 0이 되지 않는다 — 0으로 나누면 선언이 통째로 버려진다', () => {
    expect(bigEm('')).toBe(1)
  })
})
