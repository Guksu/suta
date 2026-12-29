import { crowdedTags, frontSpots, outlinePoints, pressShifts, rowWidth, settleTags, shapeUnit, sortRows } from '@skills/screen-kit/assets/catalogTable'

const tag = (x: number, y: number, width = 100, height = 20) => ({ x, y, width, height })

describe('settleTags — 그림 위의 이름표가 서로와 화면 끝을 피한다', () => {
  it('자리가 있으면 그대로 둔다', () => {
    expect(settleTags({ tags: [tag(200, 100), tag(500, 100)], inline: 800 })).toEqual([
      { dx: 0, up: 0 },
      { dx: 0, up: 0 },
    ])
  })

  it('화면 끝을 넘는 이름표는 안으로 당기고, 당긴 만큼을 알려 준다 — 선은 물건에 남는다', () => {
    const [left, right] = settleTags({ tags: [tag(20, 100), tag(790, 300)], inline: 800, edge: 8 })
    expect(left).toEqual({ dx: 38, up: 0 })
    expect(right).toEqual({ dx: -48, up: 0 })
  })

  it('겹치면 뒤에 온 것이 앞의 것 위로 올라간다', () => {
    const [first, second] = settleTags({ tags: [tag(300, 100), tag(340, 104)], inline: 800 })
    expect(first.up).toBe(0)
    // 두 번째의 아래 끝(104)이 첫째의 위 끝(80)보다 위로 온다
    expect(104 - second.up).toBeLessThanOrEqual(80)
  })

  it('조금만 겹치면 옆으로 비켜 같은 높이에 선다', () => {
    const [, right] = settleTags({ tags: [tag(300, 100), tag(390, 100)], inline: 800, gap: 6 })
    expect(right).toEqual({ dx: 16, up: 0 })
    const [, left] = settleTags({ tags: [tag(300, 100), tag(210, 100)], inline: 800, gap: 6 })
    expect(left).toEqual({ dx: -16, up: 0 })
  })

  it('비킬 자리가 화면 밖이면 위로 올라간다', () => {
    const [, second] = settleTags({ tags: [tag(300, 100), tag(390, 100)], inline: 445, edge: 5 })
    expect(second.up).toBeGreaterThan(0)
  })

  it('당긴 뒤의 자리로 겹침을 본다', () => {
    const [, second] = settleTags({ tags: [tag(10, 100), tag(110, 100)], inline: 800 })
    expect(second.up).toBeGreaterThan(0)
  })

  it('장면의 위 끝을 넘으면 안으로 내려온다 — 잘린 이름은 읽을 수 없다', () => {
    expect(settleTags({ tags: [tag(200, 12)], inline: 800, top: 0 })[0].up).toBe(-8)
    expect(settleTags({ tags: [tag(200, 12)], inline: 800, top: -30 })[0].up).toBe(0) // 장면을 내려 앉힌 만큼은 쓸 수 있다
  })

  it('위 끝에 막히면 겹친 이름표는 아래로 비킨다', () => {
    const [first, second] = settleTags({ tags: [tag(300, 24), tag(330, 24)], inline: 800, top: 0 })
    expect(first.up).toBe(0)
    expect(24 - second.up - 20).toBeGreaterThanOrEqual(24)
  })

  it('화면이 이름표보다 좁으면 가운데에 둔다', () => {
    expect(settleTags({ tags: [tag(20, 100, 300)], inline: 200 })[0].dx).toBe(80)
  })
})

describe('settleTags — 올린 이름표의 선', () => {
  it('선이 다른 이름을 가로지르지 않게, 긴 이름이 위로 간다', () => {
    // 긴 이름이 오른쪽 물건의 바로 위까지 뻗었다. 짧은 이름을 올리면 그 선이 긴 이름의 글자를 가른다
    const [long, short] = settleTags({
      tags: [
        { x: 80, y: 100, width: 230, height: 20 },
        { x: 190, y: 100, width: 90, height: 20 },
      ],
      inline: 320,
    })
    expect(short.up).toBe(0)
    expect(long.up).toBeGreaterThan(0)
  })
})

describe('crowdedTags — 값까지 적을 자리가 있는가', () => {
  it('서로 떨어져 서면 넉넉하다', () => {
    expect(crowdedTags({ tags: [tag(200, 100), tag(400, 100)], inline: 800 })).toBe(false)
    expect(crowdedTags({ tags: [tag(200, 100), tag(210, 200)], inline: 800 })).toBe(false) // 높이가 다르다
  })

  it('겹치지 않아도 한 문장처럼 붙어 읽히면 좁다', () => {
    expect(crowdedTags({ tags: [tag(200, 100), tag(306, 102)], inline: 800 })).toBe(true)
  })

  it('한 줄쯤 어긋나 서면 가까워도 따로 읽힌다 — 겹칠 때만 좁다', () => {
    expect(crowdedTags({ tags: [tag(200, 100), tag(306, 116)], inline: 800 })).toBe(false)
    expect(crowdedTags({ tags: [tag(200, 100), tag(290, 116)], inline: 800 })).toBe(true)
  })

  it('화면 끝에서 안으로 당긴 뒤의 자리로 본다', () => {
    expect(crowdedTags({ tags: [tag(10, 100), tag(130, 100)], inline: 800 })).toBe(true)
  })
})

describe('pressShifts — 붙어 놓인 작은 물건의 누르는 자리가 서로를 가리지 않는다', () => {
  const box = (x: number, y: number, width = 14, height = 10) => ({ x, y, width, height })

  it('나란한 셋은 가운데를 두고 양끝이 물러난다', () => {
    const boxes = [box(100, 50), box(117, 50), box(134, 50)]
    const [left, middle, right] = pressShifts({ inline: 400, boxes })
    expect(middle).toEqual({ dx: 0, dy: 0 })
    expect(117 - (100 + left.dx)).toBeGreaterThanOrEqual(24)
    expect(134 + right.dx - 117).toBeGreaterThanOrEqual(24)
    expect([left.dy, right.dy]).toEqual([0, 0])
  })

  it('위아래로 붙은 것은 위아래로 비킨다', () => {
    const [above, below] = pressShifts({ inline: 400, boxes: [box(100, 50), box(104, 66)] })
    expect(66 + below.dy - (50 + above.dy)).toBeGreaterThanOrEqual(24)
    expect(above.dx).toBe(0)
  })

  it('떨어져 있거나 이미 큰 것은 그대로 둔다', () => {
    expect(pressShifts({ inline: 400, boxes: [box(100, 50), box(140, 50)] })).toEqual([{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }])
    expect(pressShifts({ inline: 400, boxes: [box(100, 50, 60, 48), box(110, 50)] })).toEqual([{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }])
  })

  it('화면 끝에 놓인 것은 밖으로 나가지 않고 이웃이 더 비킨다', () => {
    const [edge, next] = pressShifts({ inline: 400, boxes: [box(13, 50), box(29, 50)] })
    expect(13 + edge.dx).toBeGreaterThanOrEqual(12)
    expect(29 + next.dx - (13 + edge.dx)).toBeGreaterThanOrEqual(24)
  })

  it('물건의 가운데를 벗어날 만큼은 밀지 않는다', () => {
    for (const { dx, dy } of pressShifts({ inline: 400, boxes: [box(100, 50), box(101, 50), box(102, 50), box(103, 50)] })) {
      expect(Math.abs(dx)).toBeLessThanOrEqual(11)
      expect(Math.abs(dy)).toBeLessThanOrEqual(11)
    }
  })
})

describe('frontSpots — 고른 것마다 이름표 하나', () => {
  const spots = [
    { id: 'a1', item: 'a', x: 0, y: 0.1, w: 0.1, h: 0.1 },
    { id: 'a2', item: 'a', x: 0.4, y: 0.6, w: 0.1, h: 0.1 },
    { id: 'b1', item: 'b', x: 0.2, y: 0.3, w: 0.1, h: 0.1 },
  ]
  it('종류마다 가장 앞(아래)에 놓인 자리를 고른다', () => {
    expect(frontSpots({ spots, items: ['b', 'a'] }).map(({ id }) => id)).toEqual(['b1', 'a2'])
  })
  it('그림에 없는 것은 건너뛴다', () => {
    expect(frontSpots({ spots, items: ['z'] })).toEqual([])
  })
})

describe('outlinePoints — 장면 비율의 윤곽을 자리 안의 좌표로', () => {
  it('자리의 네 귀퉁이가 0과 100이 된다', () => {
    const spot = { x: 0.2, y: 0.4, w: 0.1, h: 0.2, outline: [[0.2, 0.4], [0.3, 0.4], [0.25, 0.6]] as [number, number][] }
    expect(outlinePoints(spot)).toBe('0,0 100,0 50,100')
  })
  it('윤곽이 없으면 네모다', () => {
    expect(outlinePoints({ x: 0, y: 0, w: 1, h: 1 })).toBe('0,0 100,0 100,100 0,100')
  })
})

describe('sortRows — 열 머리로 차례를 바꾼다', () => {
  const rows = [
    { id: 'low', cells: { d: { by: 25 }, ml: {} } },
    { id: 'deep', cells: { d: { by: 18 }, ml: { by: 1100 } } },
    { id: 'wide', cells: { d: { by: 21 }, ml: { by: 1000 } } },
    { id: 'twin', cells: { d: { by: 21 }, ml: { by: 400 } } },
  ]
  const ids = (list: { id: string }[]) => list.map(({ id }) => id)
  it('큰 것부터와 작은 것부터', () => {
    expect(ids(sortRows({ rows, by: 'd', order: 'desc' }))).toEqual(['low', 'wide', 'twin', 'deep'])
    expect(ids(sortRows({ rows, by: 'd', order: 'asc' }))).toEqual(['deep', 'wide', 'twin', 'low'])
  })
  it('값이 없는 줄은 어느 차례에서도 끝이다', () => {
    expect(ids(sortRows({ rows, by: 'ml', order: 'desc' })).at(-1)).toBe('low')
    expect(ids(sortRows({ rows, by: 'ml', order: 'asc' })).at(-1)).toBe('low')
  })
  it('받은 자료를 바꾸지 않는다', () => {
    const before = ids(rows)
    sortRows({ rows, by: 'd', order: 'asc' })
    expect(ids(rows)).toEqual(before)
  })
})

describe('shapeUnit — 옆모습의 한 축척', () => {
  it('가장 넓은 것과 가장 높은 것이 함께 칸에 드는 값', () => {
    const shapes = [{ width: 25, height: 3 }, { width: 18, height: 9 }]
    expect(shapeUnit({ shapes, inline: 176, block: 63 })).toBe(7)
    expect(shapeUnit({ shapes, inline: 176, block: 45 })).toBe(5)
  })
  it('자료가 없으면 0', () => {
    expect(shapeUnit({ shapes: [], inline: 100, block: 50 })).toBe(0)
  })
})

describe('rowWidth — 한 줄에 선 물건 아래의 글이 닿지 않는 폭', () => {
  it('가장 좁은 사이가 줄의 폭을 정한다', () => {
    // 0.2 사이에 글 100 + 여백 20 → 600
    expect(rowWidth({ items: [{ x: 0, w: 0.1, text: 100 }, { x: 0.2, w: 0.1, text: 100 }, { x: 0.6, w: 0.1, text: 100 }], gap: 20 })).toBe(600)
  })
  it('끝에 맞춘 마지막 글은 앞의 글과 마주 온다', () => {
    // 0.5에서 시작한 100과 1에서 끝나는 100 사이에 20 → 440
    expect(rowWidth({ items: [{ x: 0.5, w: 0.1, text: 100 }, { x: 0.9, w: 0.1, text: 100, end: true }], gap: 20 })).toBe(440)
  })
  it('마지막 글이 줄의 끝을 넘지 않는다', () => {
    expect(rowWidth({ items: [{ x: 0.75, w: 0.1, text: 100 }] })).toBe(400)
  })
})
