import { axisPlaces, bandsOf, laidUnit, neighborsOf, shareColumns, gradedRows, slimNames, valueWeight, wallShares } from '@skills/screen-kit/assets/catalogAxis'

/** 드릴 날 — 지름이 40배까지 벌어진다 */
const DRILLS = [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 13, 20]
const STARTS = [0.5, 1.5, 4, 10]

describe('값 → 획의 굵기', () => {
  it('가장 작은 값이 가장 가늘고 가장 큰 값이 가장 굵다', () => {
    expect(valueWeight({ value: 0.5, min: 0.5, max: 20 })).toBe(100)
    expect(valueWeight({ value: 20, min: 0.5, max: 20 })).toBe(900)
  })

  it('값이 몇 배가 되느냐로 굵어진다 — 두 배는 어디서나 같은 차이다', () => {
    const step = (value: number) => valueWeight({ value: value * 2, min: 1, max: 64 }) - valueWeight({ value, min: 1, max: 64 })
    expect(Math.abs(step(1) - step(32))).toBeLessThanOrEqual(1)
  })

  it('작은 글자에는 끝 굵기를 낮춰 쓴다', () => {
    expect(valueWeight({ value: 20, min: 0.5, max: 20, to: 600 })).toBe(600)
  })

  it('범위 밖은 끝값에 붙고, 값이 하나뿐이거나 0부터 시작해도 숫자가 나온다', () => {
    expect(valueWeight({ value: 99, min: 1, max: 10 })).toBe(900)
    expect(valueWeight({ value: 0.1, min: 1, max: 10 })).toBe(100)
    expect(valueWeight({ value: 5, min: 5, max: 5 })).toBe(100)
    expect(valueWeight({ value: 50, min: 0, max: 100 })).toBe(500)
  })
})

describe('값의 구간', () => {
  it('시작 값마다 새 구간이 열리고, 빠지는 것도 두 번 드는 것도 없다', () => {
    const bands = bandsOf({ values: DRILLS, starts: STARTS })
    expect(bands).toEqual([
      { at: 0, count: 4, from: 0.5, to: 1.2 },
      { at: 4, count: 4, from: 1.5, to: 3 },
      { at: 8, count: 4, from: 4, to: 8 },
      { at: 12, count: 3, from: 10, to: 20 },
    ])
  })

  it('물건이 없는 구간은 만들지 않는다', () => {
    expect(bandsOf({ values: [1, 2, 9], starts: [1, 4, 6] })).toEqual([
      { at: 0, count: 2, from: 1, to: 2 },
      { at: 2, count: 1, from: 9, to: 9 },
    ])
  })
})

describe('화면 폭에 실제 비율로 늘어놓기', () => {
  const bands = bandsOf({ values: DRILLS, starts: STARTS })
  const place = (inline: number) => axisPlaces({ values: DRILLS, bands, inline, gutter: 40 })

  it.each([901, 1118, 1440, 1920])('폭 %d — 처음과 끝이 여백에 맞고 물건끼리의 비율이 값의 비율이다', (inline) => {
    const { places, scale } = place(inline)
    expect(places[0].left).toBeCloseTo(40, 1)
    const last = places[places.length - 1]
    expect(last.left + last.size).toBeCloseTo(inline - 40, 1)
    places.forEach(({ size }, at) => expect(size).toBeCloseTo(DRILLS[at] * scale, 5))
  })

  it('가는 것도 누르는 자리는 24px이고 옆자리와 겹치지 않는다', () => {
    const { places } = place(1118)
    places.forEach(({ slot }) => expect(slot).toBeGreaterThanOrEqual(24))
    places.slice(1).forEach(({ slotLeft }, at) => expect(slotLeft).toBeGreaterThanOrEqual(places[at].slotLeft + places[at].slot - 0.01))
    places.forEach(({ left, size, slot, slotLeft }) => expect(left + size / 2).toBeCloseTo(slotLeft + slot / 2, 5))
  })

  it('구간 사이가 구간 안보다 멀다', () => {
    const { places } = place(1440)
    const gap = (at: number) => places[at].slotLeft - places[at - 1].slotLeft - places[at - 1].slot
    expect(gap(1)).toBeCloseTo(0, 5)
    expect(gap(4)).toBeGreaterThan(10)
  })

  it('구간이 제 숫자와 설명보다 좁으면 다음 구간을 그만큼 물린다 — 처음과 끝은 그대로 여백에 맞는다', () => {
    const spans = [150, 150, 150, 0]
    const { places } = axisPlaces({ values: DRILLS, bands, inline: 1440, gutter: 40, spans })
    const starts = bands.map(({ at }) => places[at].left)
    starts.slice(1).forEach((left, at) => expect(left - starts[at]).toBeGreaterThanOrEqual(spans[at] - 0.01))
    expect(places[0].left).toBeCloseTo(40, 1)
    const last = places[places.length - 1]
    expect(last.left + last.size).toBeCloseTo(1400, 1)
  })

  it('끝 구간의 설명도 여백 안에 선다', () => {
    const values = [1, 2, 3]
    const one = bandsOf({ values, starts: [1, 2, 3] })
    const { places } = axisPlaces({ values, bands: one, inline: 600, gutter: 40, spans: [130, 130, 260] })
    expect(places[2].left + 260).toBeLessThanOrEqual(560.01)
  })

  it('설명을 다 세울 수 없으면 고르게 줄이고, 물건은 넘치지 않는다', () => {
    const { places } = axisPlaces({ values: DRILLS, bands, inline: 700, gutter: 40, spans: [300, 300, 300, 300] })
    const last = places[places.length - 1]
    expect(last.left + last.size).toBeLessThanOrEqual(660.01)
    places.slice(1).forEach(({ slotLeft }, at) => expect(slotLeft).toBeGreaterThanOrEqual(places[at].slotLeft + places[at].slot - 0.01))
  })

  it('다 담기에 좁으면 누르는 자리를 줄여서라도 넘치지 않는다', () => {
    const values = Array.from({ length: 60 }, (_, at) => 1 + at / 10)
    const { places } = axisPlaces({ values, bands: [{ at: 0, count: 60 }], inline: 900, gutter: 40 })
    const last = places[places.length - 1]
    expect(last.left + last.size).toBeLessThanOrEqual(860.01)
  })

  it('몇 개뿐이면 물건을 부풀리지 않고 사이를 벌린다 — 처음과 끝은 그대로 여백에 맞고, 구간 사이가 더 멀다', () => {
    const values = [120, 240, 280, 600]
    const few = bandsOf({ values, starts: [120, 200, 600] })
    const { places } = axisPlaces({ values, bands: few, inline: 1440, gutter: 40, most: 260 })
    expect(places[3].size).toBeCloseTo(260, 1)
    expect(places[0].left).toBeCloseTo(40, 1)
    expect(places[3].left + places[3].size).toBeCloseTo(1400, 1)
    const between = (at: number) => places[at].left - places[at - 1].left - places[at - 1].size
    expect(between(1)).toBeGreaterThan(between(2) * 1.5)
  })

  it('하나뿐이어도 화면만 해지지 않는다', () => {
    const { places } = axisPlaces({ values: [5], bands: [{ at: 0, count: 1 }], inline: 1440, gutter: 40, most: 260 })
    expect(places[0]).toMatchObject({ left: 40 })
    expect(places[0].size).toBeCloseTo(260, 1)
  })
})

describe('폰에서 뉘어 놓기', () => {
  it('가장 두꺼운 것이 54px이다', () => {
    expect(laidUnit({ values: DRILLS }) * 20).toBeCloseTo(54, 5)
  })

  it('물건이 많으면 모두 더한 두께를 묶는다 — 축이 두 화면이 되면 목록이 시작되지 않는다', () => {
    const values = Array.from({ length: 44 }, (_, at) => 2 + at * 0.22)
    const sum = values.reduce((total, value) => total + value, 0)
    expect(laidUnit({ values }) * sum).toBeLessThanOrEqual(340.01)
  })

  it('물건이 없어도 숫자가 나온다', () => {
    expect(laidUnit({ values: [] })).toBe(0)
  })
})

describe('값을 따르는 줄', () => {
  const items = DRILLS.map((value) => ({ id: String(value), value }))

  it('구간마다 한 줄이고 아래로 갈수록 높다', () => {
    const rows = gradedRows({ items, starts: STARTS })
    expect(rows.map(({ items: line }) => line.length)).toEqual([4, 4, 4, 3])
    expect(rows[0].height).toBe(140)
    expect(rows[3].height).toBe(480)
    expect(rows.every(({ even }) => !even)).toBe(true)
    rows.slice(1).forEach(({ height }, at) => expect(height).toBeGreaterThan(rows[at].height))
  })

  it('한 구간에 물건이 많으면 줄을 나누고 높이는 그대로다 — 스무 칸이 한 줄에 서면 이름이 들어가지 않는다', () => {
    const many = Array.from({ length: 16 }, (_, at) => ({ id: `${at}`, value: at < 13 ? 1 + at / 100 : 9 }))
    const rows = gradedRows({ items: many, starts: [1, 9] })
    expect(rows.map(({ items: line }) => line.length)).toEqual([5, 4, 4, 3])
    expect(rows.map(({ height }) => height)).toEqual([140, 140, 140, 480])
    expect(rows.every(({ even }) => !even)).toBe(true)
  })

  it('시작 값이 없으면(거르거나 차례를 바꾸면) 같은 폭의 줄이다 — 줄마다 고르게 나눠 끝줄에 빈칸이 없다', () => {
    const rowsOf = (count: number) => gradedRows({ items: items.slice(0, count) })
    const counts = (count: number) => rowsOf(count).map(({ items: line }) => line.length)
    expect(counts(1)).toEqual([1])
    expect(counts(6)).toEqual([6])
    expect(counts(7)).toEqual([4, 3])
    expect(counts(8)).toEqual([4, 4])
    expect(counts(13)).toEqual([5, 4, 4])
    expect(rowsOf(13).flatMap(({ items: line }) => line)).toEqual(items.slice(0, 13))
    expect(rowsOf(6)[0]).toMatchObject({ even: true, height: 420 })
    expect(rowsOf(13)[0]).toMatchObject({ even: true, height: 280 })
    expect(gradedRows({ items: [] })).toEqual([])
  })

  it('칸의 폭은 값에 비례하고, 글이 들어갈 폭 아래로는 줄지 않는다', () => {
    // 첫 칸의 글은 화면 여백에서 시작한다 — 그만큼(20px) 더 넓어야 옆 칸과 같은 자리에서 줄이 바뀐다
    expect(shareColumns({ shares: [3, 6, 9] })).toBe('minmax(min(220px, 28cqi), 1fr) minmax(min(200px, 26cqi), 2fr) minmax(min(200px, 26cqi), 3fr)')
    // fr의 합이 1보다 작으면 그리드가 남는 폭을 비워 둔다 — 0.2와 0.3만 있는 줄이 화면의 반에서 끝난다
    expect(shareColumns({ shares: [0.2, 0.3] })).toContain('1fr) minmax(min(200px, 39cqi), 1.5fr)')
    expect(shareColumns({ shares: [1, 1, 1, 1, 1, 1] })).toContain('min(186px, 13cqi)')
    expect(shareColumns({ shares: [5] })).toBe('minmax(0, 1fr)')
  })
})

describe('전부를 한 줄에', () => {
  it('가장 작은 것도 누를 폭이 남고, 큰 것이 더 넓다', () => {
    const shares = wallShares(DRILLS)
    expect(Math.min(...shares)).toBe(shares[0])
    expect(shares[shares.length - 1] / shares[0]).toBeGreaterThan(2)
    expect(shares[shares.length - 1] / shares[0]).toBeLessThan(4)
  })

  it('칸이 이름보다 좁으면 이름을 세운다', () => {
    expect(slimNames({ shares: wallShares(DRILLS), inline: 1440 })).toBe(true)
    expect(slimNames({ shares: [1, 1, 1, 1, 1], inline: 1440 })).toBe(false)
  })
})

describe('이웃', () => {
  const items = DRILLS.map((value) => ({ id: String(value), value }))
  it('앞과 뒤 하나씩이고, 끝에서는 한쪽이 없다', () => {
    expect(neighborsOf({ items, id: '1' })).toEqual({ before: items[1], after: items[3] })
    expect(neighborsOf({ items, id: '0.5' }).before).toBeUndefined()
    expect(neighborsOf({ items, id: '20' }).after).toBeUndefined()
    expect(neighborsOf({ items, id: '없는 것' })).toEqual({ before: undefined, after: undefined })
  })
})
