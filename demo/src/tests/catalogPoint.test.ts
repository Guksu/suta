import { phoneLabels, placeNotes, pointSide, stackNotes, wirePath } from '@skills/screen-kit/assets/catalogPoint'

describe('pointSide — 글이 설 쪽', () => {
  it('자료가 정한 쪽이 먼저고, 없으면 가까운 쪽이다', () => {
    expect(pointSide({ x: 0.2, side: 'end' })).toBe('end')
    expect(pointSide({ x: 0.2 })).toBe('start')
    expect(pointSide({ x: 0.6 })).toBe('end')
  })
})

describe('stackNotes — 한쪽에 쌓는 글', () => {
  const note = (y: number, height = 100) => ({ y, height })

  it('자리가 있으면 글의 첫 줄이 점과 같은 높이에 선다 — 선이 수평이 된다', () => {
    expect(stackNotes({ notes: [note(200), note(500)], floor: 0, ceiling: 800, gap: 30, lead: 13 })).toEqual([187, 487])
  })

  it('겹치면 아래 글이 밀려 내려간다', () => {
    expect(stackNotes({ notes: [note(200), note(250)], floor: 0, ceiling: 800, gap: 30, lead: 13 })).toEqual([187, 317])
  })

  it('제목이 있는 쪽은 바닥값보다 위로 올라가지 않는다', () => {
    expect(stackNotes({ notes: [note(100)], floor: 190, ceiling: 800, gap: 30, lead: 13 })).toEqual([190])
  })

  it('아래 끝을 넘으면 위로 되밀고, 위의 글도 함께 올라간다', () => {
    const tops = stackNotes({ notes: [note(400), note(480)], floor: 0, ceiling: 600, gap: 20, lead: 0 })
    expect(tops).toEqual([380, 500])
  })

  it('모두 들지 않으면 위에서부터 차례로 쌓는다 — 겹치는 것보다 넘치는 편이 읽힌다', () => {
    expect(stackNotes({ notes: [note(10, 300), note(20, 300)], floor: 50, ceiling: 400, gap: 20, lead: 0 })).toEqual([50, 370])
  })

  it('받은 차례가 섞여도 점의 높이 순서로 쌓고, 돌려줄 때는 받은 차례다', () => {
    expect(stackNotes({ notes: [note(500), note(200)], floor: 0, ceiling: 800, gap: 30, lead: 13 })).toEqual([487, 187])
  })
})

describe('placeNotes — 선이 엉키지 않는 차례', () => {
  const place = (notes: { y: number; height: number; spot: { x: number; y: number } }[], floor = 0) =>
    placeNotes({ notes: notes.map((note) => ({ ...note, x: 280 })), floor, ceiling: 800, gap: 28, lead: 13 })

  it('엉키지 않으면 점의 높이 순서 그대로다', () => {
    const notes = [
      { y: 200, height: 80, spot: { x: 340, y: 200 } },
      { y: 400, height: 80, spot: { x: 600, y: 400 } },
    ]
    expect(place(notes)).toEqual(stackNotes({ notes, floor: 0, ceiling: 800, gap: 28, lead: 13 }))
  })

  it('긴 제목에 밀려 모두 점보다 아래에 서면, 바깥(글 쪽)의 점이 위로 온다 — 높이 순서대로면 선 둘이 엇갈린다', () => {
    const [far, near] = place(
      [
        { y: 290, height: 90, spot: { x: 450, y: 290 } }, // 클립 — 조금 높고 안쪽
        { y: 310, height: 60, spot: { x: 350, y: 310 } }, // 꼬리 — 조금 낮고 바깥쪽
      ],
      390,
    )
    expect(near).toBe(390)
    expect(far).toBe(390 + 60 + 28)
  })
})

describe('wirePath — 글에서 점까지', () => {
  it('높이가 같으면 곧은 선', () => {
    expect(wirePath({ from: { x: 280, y: 200 }, to: { x: 340, y: 200 } })).toBe('M280 200H340')
  })
  it('조금 어긋난 것은 꺾지 않고 점의 높이로 긋는다 — 몇 px의 꺾임은 잘못 그은 선으로 보인다', () => {
    expect(wirePath({ from: { x: 280, y: 200 }, to: { x: 340, y: 207 } })).toBe('M280 207H340')
    expect(wirePath({ from: { x: 280, y: 200 }, to: { x: 340, y: 212 } })).toBe('M280 200H328L340 212')
  })
  it('어긋나면 점 앞에서 45도로 꺾는다', () => {
    expect(wirePath({ from: { x: 280, y: 200 }, to: { x: 400, y: 230 } })).toBe('M280 200H370L400 230')
    expect(wirePath({ from: { x: 1100, y: 240 }, to: { x: 800, y: 220 } })).toBe('M1100 240H820L800 220')
  })
  it('가로보다 세로가 멀면 글 바로 앞에서 꺾는다 — 선이 글을 지나 되돌아오지 않게', () => {
    expect(wirePath({ from: { x: 280, y: 100 }, to: { x: 300, y: 400 } })).toBe('M280 100L300 400')
  })
})

describe('phoneLabels — 폰의 짧은 이름표', () => {
  const place = (points: { x: number; y: number; width: number; move?: [number, number] }[]) => phoneLabels({ points, centre: { x: 195, y: 150 }, inline: 390, block: 320 })
  const box = (at: { x: number; y: number }, width: number) => ({ left: at.x - width / 2, right: at.x + width / 2, top: at.y - 12, bottom: at.y + 12 })

  it('물건의 가운데에서 바깥으로 선다', () => {
    const [left, right] = place([
      { x: 120, y: 80, width: 40 },
      { x: 270, y: 220, width: 40 },
    ])
    expect(left.x).toBeLessThan(120)
    expect(left.y).toBeLessThan(80)
    expect(right.x).toBeGreaterThan(270)
    expect(right.y).toBeGreaterThan(220)
  })

  it('자료가 정한 자리가 먼저다', () => {
    expect(place([{ x: 100, y: 100, width: 40, move: [20, -46] }])[0]).toEqual({ x: 120, y: 54 })
  })

  it('화면 끝을 넘지 않는다', () => {
    const [at] = place([{ x: 4, y: 10, width: 60 }])
    expect(box(at, 60).left).toBeGreaterThanOrEqual(8)
    expect(box(at, 60).top).toBeGreaterThanOrEqual(0)
  })

  it('이름표끼리 겹치지 않는다', () => {
    const [a, b] = place([
      { x: 250, y: 200, width: 60 },
      { x: 254, y: 204, width: 60 },
    ])
    const [one, two] = [box(a, 60), box(b, 60)]
    expect(one.right <= two.left || two.right <= one.left || one.bottom <= two.top || two.bottom <= one.top).toBe(true)
  })
})
