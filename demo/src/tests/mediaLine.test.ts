import {
  crestIn,
  faceKind,
  issueCover,
  legMarks,
  lineScale,
  linePath,
  linePoints,
  lineSlice,
  lineYAt,
  readAmount,
  readShare,
  splitFaces,
  type CoverShot,
  type CoverSpot,
} from '@skills/screen-kit/assets/mediaLine'

const tide = [1.1, 3.9, 7.2, 5.1, 1.4, 3.6, 6.9, 4.2, 1.2]
const neap = [3.6, 3.9, 4.6, 4.3, 3.7, 3.8, 4.5, 4.2, 3.7]

describe('lineScale — 여러 선이 함께 쓰는 축척', () => {
  it('가장 낮은 값과 높은 값, 가장 먼 자리를 모든 선에서 찾는다', () => {
    expect(lineScale([{ values: [3, 5] }, { values: [1, 4, 2], at: [0, 2, 6] }])).toEqual({ low: 1, high: 5, end: 6 })
  })

  it('자리를 주지 않으면 값의 차례가 자리다', () => {
    expect(lineScale([{ values: [3, 5, 4] }]).end).toBe(2)
  })

  it('값이 모두 같거나 없어도 0으로 나누지 않는다', () => {
    const scale = lineScale([{ values: [4, 4, 4] }])
    const points = linePoints({ values: [4, 4, 4], scale, width: 100, height: 50 })
    expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true)
    expect(lineScale([])).toEqual({ low: 0, high: 0, end: 0 })
    expect(linePoints({ values: [], width: 100, height: 50 })).toEqual([])
  })
})

describe('linePoints — 값 배열이 선의 점이 된다', () => {
  it('가장 높은 값이 위 끝, 가장 낮은 값이 아래 끝에 닿는다', () => {
    const points = linePoints({ values: tide, width: 800, height: 200 })
    expect(points[2].y).toBe(0)
    expect(points[0]).toEqual({ x: 0, y: 200 })
    expect(points.at(-1)?.x).toBe(800)
  })

  it('같은 축척이면 밋밋한 달은 밋밋하게 남는다 — 저마다 늘리면 조금도 사리처럼 보인다', () => {
    const scale = lineScale([{ values: tide }, { values: neap }])
    const span = (values: number[]) => {
      const ys = linePoints({ values, scale, width: 800, height: 200 }).map(({ y }) => y)
      return Math.max(...ys) - Math.min(...ys)
    }
    expect(span(tide)).toBeCloseTo(200)
    expect(span(neap)).toBeLessThan(40)
  })

  it('짧은 길은 폭도 짧다', () => {
    const scale = lineScale([{ values: [0, 1], at: [0, 5.2] }, { values: [0, 1], at: [0, 1.9] }])
    expect(linePoints({ values: [0, 1], at: [0, 1.9], scale, width: 520, height: 40 }).at(-1)?.x).toBeCloseTo(190)
  })
})

describe('linePath·lineYAt — 부드러운 선이 값을 넘지 않는다', () => {
  it('점이 둘이면 곧은 선, 하나 이하면 빈 글자다', () => {
    expect(linePath([{ x: 0, y: 10 }, { x: 20, y: 0 }])).toBe('M0 10L20 0')
    expect(linePath([{ x: 0, y: 10 }])).toBe('')
  })

  it('점 사이의 굽이가 이웃한 두 값의 밖으로 나가지 않는다', () => {
    const points = linePoints({ values: [0, 0, 10, 10, 0], width: 400, height: 100 })
    for (let x = 0; x <= 400; x += 5) {
      const y = lineYAt({ points, x })
      expect(y).toBeGreaterThanOrEqual(-0.001)
      expect(y).toBeLessThanOrEqual(100.001)
    }
    expect(lineYAt({ points, x: 200 })).toBeCloseTo(0)
  })

  it('선의 밖에서는 끝 값이 이어진다', () => {
    const points = [{ x: 0, y: 30 }, { x: 100, y: 10 }]
    expect(lineYAt({ points, x: -50 })).toBe(30)
    expect(lineYAt({ points, x: 150 })).toBe(10)
  })
})

describe('crestIn — 사진이 올라설 가장 높은 곳', () => {
  it('두 점 사이의 봉우리도 찾는다', () => {
    const points = linePoints({ values: [0, 10, 0], width: 200, height: 100 })
    expect(crestIn({ points, from: 60, to: 140 })).toBeCloseTo(0)
    expect(crestIn({ points, from: 0, to: 20 })).toBeGreaterThan(60)
  })
})

describe('linePath down · lineSlice', () => {
  it('아래로 흐르는 선은 자리가 아래로, 높은 값이 오른쪽으로 간다', () => {
    expect(linePath([{ x: 0, y: -20 }, { x: 300, y: -124 }], { down: true })).toBe('M20 0L124 300')
  })

  it('토막은 원래 선 위를 지나고 양 끝을 넘지 않는다', () => {
    const points = linePoints({ values: tide, width: 800, height: 200 })
    const slice = lineSlice({ points, from: 120, to: 260 })
    expect(slice[0].x).toBe(120)
    expect(slice.at(-1)?.x).toBe(260)
    for (const { x, y } of slice) expect(y).toBeCloseTo(lineYAt({ points, x }))
    expect(lineSlice({ points, from: 900, to: 950 })).toEqual([])
    expect(lineSlice({ points: [], from: 0, to: 10 })).toEqual([])
  })
})

describe('issueCover — 사진이 값의 자리에 걸린다', () => {
  const wide = { width: 1440, height: 891 }
  const tall = { width: 1080, height: 1921 }
  const hours = tide.map((_, index) => index * 3)
  const shared = lineScale([{ values: tide }, { values: neap }])
  const three = [
    { at: 3, photo: tall },
    { at: 11, photo: wide, lead: true },
    { at: 20, photo: wide },
  ]
  const cover = (values: number[], shots: CoverShot[] = three) => issueCover({ series: { values, at: hours }, scale: shared, shots })
  const right = (spot: CoverSpot) => spot.left + spot.width
  const seat = (values: number[], spot: CoverSpot, rise = 1) => rise * crestIn({ points: linePoints({ values, at: hours, scale: { ...shared, end: 24 }, width: 1328, height: 1 }), from: spot.left, to: right(spot) })

  it.each([
    ['대표가 가운데', three],
    ['대표가 맨 앞', [{ at: 1, photo: wide, lead: true }, ...three.slice(1).map((shot) => ({ ...shot, lead: false }))]],
    ['대표가 맨 뒤', [three[0], { at: 9, photo: wide }, { at: 22, photo: wide, lead: true }]],
    ['둘', three.slice(0, 2)],
    ['하나', [three[1]]],
    ['넷', [...three, { at: 23, photo: tall }]],
    ['같은 자리에 몰린 셋', three.map((shot) => ({ ...shot, at: 12 }))],
  ])('%s — 겹치지 않고, 판을 벗어나지 않고, 어느 변도 200보다 작지 않다', (_, shots) => {
    for (const values of [tide, neap]) {
      const { shots: put, width, height } = cover(values, shots)
      const line = [...put].sort((a, b) => a.left - b.left)
      expect(put).toHaveLength(shots.length)
      line.forEach((spot, index) => {
        expect(spot.left).toBeGreaterThanOrEqual(0)
        expect(right(spot)).toBeLessThanOrEqual(width + 0.001)
        expect(spot.top + spot.height).toBeLessThan(height)
        // 화면 끝까지 가는 사진은 여백 56만큼 더 넓다
        expect(spot.width + (spot.bleed ? 56 : 0)).toBeGreaterThanOrEqual(200)
        expect(spot.height).toBeGreaterThanOrEqual(200)
        if (index > 0) expect(spot.left).toBeGreaterThanOrEqual(right(line[index - 1]) + 11.9)
      })
    }
  })

  it('밋밋한 달에는 사진이 줄지 않고 길어진다', () => {
    const [rough, flat] = [cover(tide), cover(neap)]
    expect(Math.min(...flat.shots.map((spot) => spot.height))).toBeGreaterThanOrEqual(Math.min(...rough.shots.map((spot) => spot.height)))
    const bottoms = flat.shots.map((spot) => spot.top + spot.height)
    expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThan(40)
  })

  it('높은 값의 사진이 더 높은 데서 끝난다', () => {
    const { shots } = cover(tide)
    const seats = shots.map((spot) => seat(tide, spot))
    const [low, high] = [seats.indexOf(Math.max(...seats)), seats.indexOf(Math.min(...seats))]
    expect(shots[high].top + shots[high].height).toBeLessThan(shots[low].top + shots[low].height)
  })

  it('제목이 내려앉을 자리를 비운다 — 제목 아래의 사진은 그만큼 낮게 시작한다', () => {
    const { side, drop, shots } = cover(tide)
    expect(side).toBe('start')
    expect(drop).toBeGreaterThanOrEqual(280)
    expect(shots[1].left).toBeGreaterThanOrEqual(480)
    expect(shots[0].top).toBeGreaterThan(drop)
    expect(cover(tide, [{ at: 1, photo: wide, lead: true }, three[2]]).side).toBe('end')
    expect(cover(tide, [...three, { at: 23, photo: tall }]).drop).toBe(0)
  })

  it('이름은 겹치면 하나만 남기고 선은 모두 긋는다', () => {
    const { marks, labels, phone } = issueCover({ series: { values: tide, at: hours }, shots: three, marks: [{ from: 4, to: 6 }, { from: 5.2, to: 6 }, { from: 14, to: 18 }] })
    expect(marks.every((d) => d.startsWith('M'))).toBe(true)
    expect(labels.map(Boolean)).toEqual([true, false, true])
    expect(phone.marks).toHaveLength(3)
  })

  it('폰 — 선은 아래로 흐르고 사진은 그 오른쪽에서 화면 끝까지 간다', () => {
    for (const shots of [three, [three[1]], [...three, { at: 23, photo: tall }], three.map((shot) => ({ ...shot, at: 12 }))]) {
      const { phone } = cover(tide, shots)
      const line = [...phone.shots].sort((a, b) => a.top - b.top)
      line.forEach((spot, index) => {
        expect(right(spot)).toBeCloseTo(390)
        expect(spot.width).toBeGreaterThanOrEqual(200)
        expect(spot.top + spot.height).toBeLessThanOrEqual(phone.height)
        if (index > 0) expect(spot.top - 26).toBeGreaterThan(line[index - 1].top + line[index - 1].height)
      })
      expect(phone.line).not.toContain('NaN')
    }
  })

  it('사진이나 값이 없어도 무너지지 않는다', () => {
    expect(cover(tide, []).shots).toEqual([])
    expect(issueCover({ series: { values: [] }, shots: [] }).line).toBe('')
    expect(issueCover({ series: { values: [3, 3] }, shots: [{ at: 0, photo: {} }] }).shots[0].height).toBeGreaterThan(300)
  })
})

describe('legMarks·readAmount — 구간의 셈', () => {
  const marks = legMarks([{ amount: 0.4 }, { amount: 0.5 }, { amount: 0.6 }])

  it('앞 구간을 더한 값이 다음 구간의 시작이다 — 소수의 찌꺼기를 남기지 않는다', () => {
    expect(marks).toEqual([
      { from: 0, to: 0.4 },
      { from: 0.4, to: 0.9 },
      { from: 0.9, to: 1.5 },
    ])
  })

  it('읽는 줄이 구간의 어디인지로 지금까지의 양을 센다', () => {
    const tops = [100, 300, 700]
    const read = (at: number) => readAmount({ marks, tops, bottom: 1000, at })
    expect(read(0)).toBe(0)
    expect(read(200)).toBeCloseTo(0.2)
    expect(read(300)).toBeCloseTo(0.4)
    expect(read(850)).toBeCloseTo(1.2)
    expect(read(5000)).toBeCloseTo(1.5)
  })

  it('구간이 없거나 잴 수 없으면 0이다', () => {
    expect(readAmount({ marks: [], tops: [], bottom: 0, at: 100 })).toBe(0)
    expect(readAmount({ marks, tops: [0, 0, 0], bottom: 0, at: 0 })).toBe(0)
  })
})

describe('readShare — 지나온 만큼의 선', () => {
  it('선의 끝에 견준 비율이고 0과 1을 벗어나지 않는다', () => {
    expect(readShare({ amount: 0.9, end: 1.5 })).toBeCloseTo(0.6)
    expect(readShare({ amount: 9, end: 1.5 })).toBe(1)
    expect(readShare({ amount: 1, end: 0 })).toBe(0)
  })
})

describe('기사마다 자기 면', () => {
  it('여섯 편까지 면이고 일곱째부터는 행이다', () => {
    const items = Array.from({ length: 30 }, (_, index) => index)
    expect(splitFaces(items).faces).toHaveLength(6)
    expect(splitFaces(items).rows).toHaveLength(24)
    expect(splitFaces([1]).rows).toEqual([])
  })

  it('사진이 없으면 글만, 세로 사진은 곁에, 가로 사진은 첫 편과 셋째마다 상자가 파고든다', () => {
    const wide = { width: 1600, height: 900 }
    expect(faceKind({ index: 0, photo: wide })).toBe('box')
    expect(faceKind({ index: 1, photo: wide })).toBe('side')
    expect(faceKind({ index: 2, photo: wide })).toBe('flip')
    expect(faceKind({ index: 3, photo: wide })).toBe('box')
    expect(faceKind({ index: 0, photo: { width: 900, height: 1200 } })).toBe('side')
    expect(faceKind({ index: 0 })).toBe('text')
  })
})
