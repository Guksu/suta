import { clearOf, dragTo, keepInside, keyTo, positionOf, roomFor, settle, snapTo, ticksOf, tickPath, valueAt } from '@skills/screen-kit/assets/trackValue'

/* 눈금 위에 선 물건(첫 화면 scale)의 셈 — 자리 ↔ 값, 끌기, 키보드, 이웃, 눈금, 화면 끝 */

describe('positionOf — 값이 눈금의 몇 % 자리인가', () => {
  it('양 끝은 0과 100, 가운데는 50이다', () => {
    expect(positionOf({ value: 0, from: 0, to: 8 })).toBe(0)
    expect(positionOf({ value: 4, from: 0, to: 8 })).toBe(50)
    expect(positionOf({ value: 8, from: 0, to: 8 })).toBe(100)
  })

  it('0에서 시작하지 않는 눈금도 센다', () => {
    expect(positionOf({ value: 13, from: 11, to: 15 })).toBe(50)
  })

  it('범위 밖의 값은 끝에 세운다', () => {
    expect(positionOf({ value: 12, from: 0, to: 8 })).toBe(100)
    expect(positionOf({ value: -3, from: 0, to: 8 })).toBe(0)
  })

  it('길이가 없는 눈금은 0이다(0으로 나누지 않는다)', () => {
    expect(positionOf({ value: 5, from: 5, to: 5 })).toBe(0)
  })
})

describe('snapTo — 걸음에 맞추고 범위 안에 둔다', () => {
  it('가장 가까운 걸음으로 간다', () => {
    expect(snapTo({ value: 2.34, step: 0.5, min: 0, max: 8 })).toBe(2.5)
    expect(snapTo({ value: 2.2, step: 0.5, min: 0, max: 8 })).toBe(2)
  })

  it('소수 걸음이 쌓여도 0.30000000000000004가 되지 않는다', () => {
    expect(snapTo({ value: 0.31, step: 0.1, min: 0, max: 1 })).toBe(0.3)
  })

  it('걸음의 기준은 눈금의 시작이다 — 이웃 때문에 좁아진 min에서 세지 않는다', () => {
    expect(snapTo({ value: 0, step: 5, base: 0, min: 12, max: 60 })).toBe(15)
    expect(snapTo({ value: 99, step: 5, base: 0, min: 0, max: 58 })).toBe(55)
  })

  it('범위 안에 걸음이 하나도 없으면 가까운 끝에 둔다', () => {
    expect(snapTo({ value: 13, step: 10, base: 0, min: 12, max: 14 })).toBe(13)
    expect(snapTo({ value: 40, step: 10, base: 0, min: 12, max: 14 })).toBe(14)
  })

  it('걸음이 0이거나 숫자가 아니면 가두기만 한다', () => {
    expect(snapTo({ value: 3.3, step: 0, min: 0, max: 8 })).toBe(3.3)
    expect(snapTo({ value: 9, step: Number.NaN, min: 0, max: 8 })).toBe(8)
  })
})

describe('valueAt — 자리에서 값으로', () => {
  it('positionOf와 서로 되돌린다', () => {
    for (const value of [0, 1.5, 4, 7.5, 8]) {
      expect(valueAt({ percent: positionOf({ value, from: 0, to: 8 }), from: 0, to: 8, step: 0.5 })).toBe(value)
    }
  })

  it('놓을 수 있는 범위(min·max)가 눈금보다 좁으면 그 안에 둔다', () => {
    expect(valueAt({ percent: 100, from: 0, to: 420, step: 5, min: 30, max: 300 })).toBe(300)
    expect(valueAt({ percent: 0, from: 0, to: 420, step: 5, min: 30, max: 300 })).toBe(30)
  })
})

describe('dragTo — 끈 거리만큼 옮긴다', () => {
  const track = { from: 0, to: 8, step: 0.5 }

  it('잡은 자리가 아니라 처음 값에서 센다 — 물건의 가장자리를 잡아도 튀지 않는다', () => {
    expect(dragTo({ start: 2, delta: 0, width: 800, ...track })).toBe(2)
    expect(dragTo({ start: 2, delta: 200, width: 800, ...track })).toBe(4)
    expect(dragTo({ start: 2, delta: -120, width: 800, ...track })).toBe(1)
  })

  it('폭을 재지 못했으면 움직이지 않는다', () => {
    expect(dragTo({ start: 2, delta: 200, width: 0, ...track })).toBe(2)
  })

  it('끝까지 밀어도 범위 안이다', () => {
    expect(dragTo({ start: 2, delta: 9999, width: 800, ...track, max: 6 })).toBe(6)
  })
})

describe('keyTo — 키보드', () => {
  const at = { value: 4, from: 0, step: 0.5, min: 1, max: 7 }

  it('화살표는 한 걸음, Page Up·Down은 다섯 걸음, Home·End는 놓을 수 있는 끝이다', () => {
    expect(keyTo({ key: 'ArrowRight', ...at })).toBe(4.5)
    expect(keyTo({ key: 'ArrowUp', ...at })).toBe(4.5)
    expect(keyTo({ key: 'ArrowLeft', ...at })).toBe(3.5)
    expect(keyTo({ key: 'ArrowDown', ...at })).toBe(3.5)
    expect(keyTo({ key: 'PageUp', ...at })).toBe(6.5)
    expect(keyTo({ key: 'PageDown', ...at })).toBe(1.5)
    expect(keyTo({ key: 'Home', ...at })).toBe(1)
    expect(keyTo({ key: 'End', ...at })).toBe(7)
  })

  it('끝에서는 그 자리에 머문다', () => {
    expect(keyTo({ key: 'ArrowRight', ...at, value: 7 })).toBe(7)
  })

  it('큰 걸음은 따로 정할 수 있다', () => {
    expect(keyTo({ key: 'PageUp', ...at, page: 1 })).toBe(5)
  })

  it('맡지 않은 키는 null이다 — Tab과 글자 키를 막지 않게', () => {
    expect(keyTo({ key: 'Tab', ...at })).toBeNull()
    expect(keyTo({ key: 'a', ...at })).toBeNull()
  })
})

describe('roomFor — 이웃을 지나치지 않는다', () => {
  const values = [1, 3, 6]

  it('양옆 물건에서 gap만큼 떨어진 곳까지다', () => {
    expect(roomFor({ index: 1, values, min: 0, max: 8, gap: 0.5 })).toEqual({ min: 1.5, max: 5.5 })
  })

  it('맨 끝의 물건은 눈금의 끝까지 간다', () => {
    expect(roomFor({ index: 0, values, min: 0, max: 8, gap: 0.5 })).toEqual({ min: 0, max: 2.5 })
    expect(roomFor({ index: 2, values, min: 0, max: 8, gap: 0.5 })).toEqual({ min: 3.5, max: 8 })
  })

  it('놓인 차례가 순서와 달라도 값으로 이웃을 찾는다', () => {
    expect(roomFor({ index: 0, values: [6, 1, 3], min: 0, max: 8, gap: 0.5 })).toEqual({ min: 3.5, max: 8 })
  })

  it('이미 gap보다 붙어 있으면 지금 자리에서 더 붙지만 않는다 — 건드리지 않은 물건이 튀지 않게', () => {
    expect(roomFor({ index: 1, values: [1, 1.2], min: 0, max: 8, gap: 0.5 })).toEqual({ min: 1.2, max: 8 })
  })

  it('같은 값에 겹쳐 있으면 차례로 앞뒤를 정한다', () => {
    expect(roomFor({ index: 0, values: [2, 2], min: 0, max: 8, gap: 1 })).toEqual({ min: 0, max: 2 })
    expect(roomFor({ index: 1, values: [2, 2], min: 0, max: 8, gap: 1 })).toEqual({ min: 2, max: 8 })
  })
})

describe('roomFor — 이웃마다 다른 간격', () => {
  it('gap에 함수를 주면 이웃의 차례를 받아 저마다 다르게 띄운다', () => {
    const sizes = [2, 1, 4]
    expect(roomFor({ index: 1, values: [1, 4, 9], min: 0, max: 12, gap: (other) => (sizes[1] + sizes[other]) / 2 })).toEqual({ min: 2.5, max: 6.5 })
  })
})

describe('settle — 좁은 화면에서 폰과 옆 물건을 덮지 않게 왼쪽으로 물린다', () => {
  const base = { from: 0, step: 0.1 }

  it('자리가 넉넉하면 받은 값 그대로다', () => {
    expect(settle({ values: [0.6, 1.6, 2.5], sizes: [0.5, 0.5, 0.5], max: 4, ...base })).toEqual([0.6, 1.6, 2.5])
  })

  it('끝을 넘은 물건을 물리고, 그 물건에 닿는 앞 물건도 차례로 물린다', () => {
    expect(settle({ values: [0.6, 1.6, 2.5], sizes: [1, 1, 1], max: 2, ...base })).toEqual([0, 1, 2])
  })

  it('놓인 차례가 값의 차례와 달라도 된다', () => {
    expect(settle({ values: [2.5, 0.6], sizes: [1, 1], max: 2, ...base })).toEqual([2, 0.6])
  })

  it('걸음에 맞춰 물린다', () => {
    expect(settle({ values: [2.5], sizes: [1], max: 2.27, ...base })).toEqual([2.2])
  })

  it('다 들어갈 폭이 없으면 첫 물건을 화면 밖으로 밀지 않고 겹침을 고르게 나눈다', () => {
    expect(settle({ values: [0.6, 1.5, 2.3], sizes: [1.2, 1.2, 1.2], max: 2.2, min: 0.6, ...base })).toEqual([0.6, 1.4, 2.2])
  })

  it('시작 자리도 걸음에 맞춘다 — 0.46 같은 값이 화면에 적히지 않게', () => {
    expect(settle({ values: [0.6, 1.5, 2.3], sizes: [1.2, 1.2, 1.2], max: 2.2, min: 0.46, ...base })[0]).toBe(0.5)
  })

  it('시작 쪽 끝에서 잘릴 물건은 안으로 들이고, 닿는 다음 물건도 차례로 민다', () => {
    expect(settle({ values: [0.2, 3], sizes: [1, 1], max: 4, min: 0.6, ...base })).toEqual([0.6, 3])
    expect(settle({ values: [0.2, 0.8, 3], sizes: [1, 1, 1], max: 4, min: 0.6, ...base })).toEqual([0.6, 1.6, 3])
  })

  it('이웃과 겹쳐 둔 값도 자리가 있으면 떨어뜨린다', () => {
    expect(settle({ values: [1, 1.2], sizes: [1, 1], max: 4, ...base })).toEqual([1, 2])
  })

  it('폭을 재지 못했으면(0) 끝만 지킨다', () => {
    expect(settle({ values: [1, 1.2], sizes: [0, 0], max: 4, ...base })).toEqual([1, 1.2])
  })

  it('물건마다 막는 글이 다르면 저마다의 시작 자리를 지킨다 — 키 큰 물건만 제목 옆으로 민다', () => {
    expect(settle({ values: [1, 2], sizes: [0.5, 0.5], max: 4, min: [0, 2.6], ...base })).toEqual([1, 2.6])
  })

  it('제 시작 자리로 민 물건이 다음 물건에 닿으면 그것도 민다', () => {
    expect(settle({ values: [1, 2], sizes: [1, 1], max: 4, min: [1.6, 0], ...base })).toEqual([1.6, 2.6])
  })

  it('시작 자리가 끝을 넘으면 끝이 이긴다 — 폰을 덮느니 글 곁에 선다', () => {
    expect(settle({ values: [1, 2], sizes: [1, 1], max: 3, min: [0, 5], ...base })).toEqual([1, 3])
  })

  it('저마다의 시작 자리도 걸음에 맞춘다', () => {
    expect(settle({ values: [1, 2], sizes: [0.5, 0.5], max: 4, min: [0, 2.63], ...base })).toEqual([1, 2.7])
  })
})

describe('clearOf — 글과 버튼을 덮지 않고 설 수 있는 가장 왼쪽 자리', () => {
  const title = { right: 620, bottom: 268 }
  const button = { right: 173, bottom: 420 }

  it('높이가 겹치는 글만 막는다 — 제목 아래의 빈자리는 비어 있는 것이다', () => {
    expect(clearOf({ blocks: [title, button], parts: [{ top: 384, half: 100 }], pad: 12 })).toBe(173 + 12 + 100)
  })

  it('제목까지 올라오는 물건은 제목 오른쪽에 선다', () => {
    expect(clearOf({ blocks: [title, button], parts: [{ top: 200, half: 100 }], pad: 12 })).toBe(620 + 12 + 100)
  })

  it('머리 위 글자와 물건은 폭이 다르다 — 좁은 글자만 버튼 옆에 닿으면 그만큼 더 붙는다', () => {
    const parts = [{ top: 380, half: 40 }, { top: 440, half: 110 }]
    expect(clearOf({ blocks: [button], parts, pad: 12 })).toBe(173 + 12 + 40)
  })

  it('띄울 거리 안에 들어와도 막는다', () => {
    expect(clearOf({ blocks: [button], parts: [{ top: 430, half: 50 }], pad: 12 })).toBe(235)
    expect(clearOf({ blocks: [button], parts: [{ top: 433, half: 50 }], pad: 12 })).toBe(-Infinity)
  })

  it('막는 글이 없으면 끝이 없다 — 부르는 쪽이 화면 끝과 견준다', () => {
    expect(clearOf({ blocks: [], parts: [{ top: 0, half: 50 }], pad: 12 })).toBe(-Infinity)
  })
})

describe('ticksOf·tickPath — 눈금', () => {
  it('작은 눈금을 세우고 큰 눈금을 가린다', () => {
    expect(ticksOf({ from: 0, to: 2, minor: 0.5, major: 1 })).toEqual([
      { at: 0, major: true },
      { at: 0.5, major: false },
      { at: 1, major: true },
      { at: 1.5, major: false },
      { at: 2, major: true },
    ])
  })

  it('소수 눈금도 큰 눈금을 놓치지 않는다', () => {
    expect(ticksOf({ from: 0, to: 1, minor: 0.1, major: 0.5 }).filter((tick) => tick.major).map((tick) => tick.at)).toEqual([0, 0.5, 1])
  })

  it('걸음이 잘못되면 빈 목록이다 — 끝없이 돌지 않는다', () => {
    expect(ticksOf({ from: 0, to: 8, minor: 0, major: 1 })).toEqual([])
    expect(ticksOf({ from: 0, to: 8, minor: -1, major: 1 })).toEqual([])
    expect(ticksOf({ from: 8, to: 0, minor: 1, major: 1 })).toEqual([])
  })

  it('선 하나로 잇는 경로 — 큰 눈금이 길다', () => {
    expect(tickPath({ from: 0, to: 2, minor: 1, major: 2, short: 8, long: 22 })).toBe('M0 0V22M1 0V8M2 0V22')
  })

  it('경로의 자리는 눈금의 시작에서 센다(viewBox가 0에서 시작한다)', () => {
    expect(tickPath({ from: 11, to: 12, minor: 1, major: 1, short: 8, long: 22 })).toBe('M0 0V22M1 0V22')
  })
})

describe('keepInside — 값 글자가 화면 끝에서 잘리지 않게 미는 거리', () => {
  it('안에 있으면 0이다', () => {
    expect(keepInside({ center: 400, size: 120, room: 1280, pad: 20 })).toBe(0)
  })

  it('왼쪽으로 넘치면 오른쪽으로, 오른쪽으로 넘치면 왼쪽으로 민다', () => {
    expect(keepInside({ center: 50, size: 120, room: 1280, pad: 20 })).toBe(30)
    expect(keepInside({ center: 1250, size: 120, room: 1280, pad: 20 })).toBe(-50)
  })

  it('화면보다 넓은 글자는 왼쪽 끝을 맞춘다', () => {
    expect(keepInside({ center: 160, size: 400, room: 320, pad: 20 })).toBe(60)
  })
})
