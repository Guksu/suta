import {
  crestIn,
  faceKind,
  issueShots,
  legMarks,
  lineScale,
  linePath,
  linePoints,
  lineYAt,
  readAmount,
  readShare,
  shotSize,
  splitFaces,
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

describe('issueShots — 사진이 값의 자리에 선다', () => {
  const shots = [
    { at: 0.1, width: 300, height: 300 },
    { at: 0.25, width: 620, height: 414 },
    { at: 0.9, width: 280, height: 420 },
  ]
  const placed = (values: number[], scale = lineScale([{ values: tide }, { values: neap }])) =>
    issueShots({ shots, points: linePoints({ values, scale, width: 1328, height: 200 }), width: 1328 })

  it('서로 겹치지 않고 판 밖으로 나가지 않는다', () => {
    const { shots: put } = placed(tide)
    expect(put[0].left).toBeGreaterThanOrEqual(0)
    expect(put[2].left + put[2].width).toBeLessThanOrEqual(1328.001)
    for (let i = 1; i < put.length; i += 1) expect(put[i].left).toBeGreaterThanOrEqual(put[i - 1].left + put[i - 1].width + 11.9)
  })

  it('사진은 선에 닿지 않고 그 자리의 선 위에 선다', () => {
    const { shots: put, line } = placed(tide)
    const points = linePoints({ values: tide, scale: lineScale([{ values: tide }, { values: neap }]), width: 1328, height: 200 })
    for (const shot of put) expect(shot.top + shot.height).toBeLessThan(line + crestIn({ points, from: shot.left, to: shot.left + shot.width }))
  })

  it('밋밋한 달에도 가장 큰 사진과 작은 사진의 차이가 남고, 판이 비지 않는다', () => {
    const { shots: put, height } = placed(neap)
    expect(Math.max(...put.map((shot) => shot.width)) / Math.min(...put.map((shot) => shot.width))).toBeGreaterThan(2)
    expect(height).toBeGreaterThan(400)
  })

  it('넷을 걸면 함께 줄이되 200보다 작게 하지 않는다', () => {
    const four = [...shots, { at: 0.95, width: 300, height: 300 }]
    const { shots: put } = issueShots({ shots: four, points: linePoints({ values: tide, width: 1328, height: 200 }), width: 1328 })
    expect(Math.min(...put.map((shot) => shot.width))).toBeGreaterThanOrEqual(200)
    expect(put[3].left + put[3].width).toBeLessThanOrEqual(1328.001)
  })

  it('제목이 내려앉을 빈 자리를 왼쪽과 오른쪽에서 재어 넓은 쪽을 고른다', () => {
    const { room } = placed(tide)
    expect(Math.max(room.start, room.end)).toBeGreaterThan(0)
    expect(room[room.side]).toBeGreaterThanOrEqual(Math.max(room.start, room.end) - 80)
    const low = issueShots({ shots: [{ at: 0.05, width: 620, height: 414 }, { at: 0.95, width: 280, height: 200 }], points: [{ x: 0, y: 0 }, { x: 1328, y: 0 }], width: 1328 })
    expect(low.room.side).toBe('end')
  })

  it('사진이 없으면 빈 판이다', () => {
    expect(issueShots({ shots: [], points: linePoints({ values: tide, width: 1328, height: 200 }), width: 1328 }).shots).toEqual([])
  })
})

describe('shotSize — 사진의 비율이 크기를 정한다', () => {
  it('대표는 620, 세로 사진은 280, 나머지는 300이고 어느 변도 200보다 작지 않다', () => {
    expect(shotSize({ photo: { width: 1200, height: 800 }, lead: true })).toEqual({ width: 620, height: 413 })
    expect(shotSize({ photo: { width: 1080, height: 1921 } })).toEqual({ width: 280, height: 420 })
    expect(shotSize({ photo: { width: 1200, height: 645 } }).height).toBeGreaterThanOrEqual(200)
    expect(shotSize({ photo: {} })).toEqual({ width: 300, height: 300 })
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
