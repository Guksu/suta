import {
  cartCount,
  cartTotal,
  fitLines,
  isCartEmpty,
  lineLimits,
  lineTotal,
  removeLine,
  restoreLine,
  setLineCount,
  shownLines,
  type CartLineData,
} from '@skills/screen-kit/assets/cartLines'

/* 장바구니의 셈 — 화면에 보이는 모든 금액과 개수가 이 한 곳에서 나온다 */

const LINES: CartLineData[] = [
  { id: 'janchi', price: 8000, count: 1 },
  { id: 'bibim', price: 6500, count: 2 },
  { id: 'mandu', price: 13000, count: 1, max: 3 },
]

describe('lineTotal — 줄 금액', () => {
  it('낱개 가격 × 수량이다', () => {
    expect(lineTotal({ id: 'a', price: 6500, count: 2 })).toBe(13000)
    expect(lineTotal({ id: 'a', price: 1234000, count: 99 })).toBe(122166000)
  })

  it('숫자가 아닌 값·음수는 0으로 세고, 수량은 정수로 자른다 — 화면에 NaN원이 나오지 않게', () => {
    expect(lineTotal({ id: 'a', price: Number.NaN, count: 2 })).toBe(0)
    expect(lineTotal({ id: 'a', price: -500, count: 2 })).toBe(0)
    expect(lineTotal({ id: 'a', price: 1000, count: Number.POSITIVE_INFINITY })).toBe(0)
    expect(lineTotal({ id: 'a', price: 1000, count: 2.7 })).toBe(2000)
  })
})

describe('cartTotal·cartCount — 합계와 담은 수', () => {
  it('줄 금액의 합과 수량의 합이다(가짓수가 아니라 개수)', () => {
    expect(cartTotal(LINES)).toBe(34000)
    expect(cartCount(LINES)).toBe(4)
  })

  it('품절된 줄과 뺀 줄은 합계와 담은 수에서 뺀다', () => {
    const lines: CartLineData[] = [{ ...LINES[0], soldOut: true }, LINES[1], { ...LINES[2], removed: true }]
    expect(cartTotal(lines)).toBe(13000)
    expect(cartCount(lines)).toBe(2)
  })

  it('빈 장바구니는 0이다', () => {
    expect(cartTotal([])).toBe(0)
    expect(cartCount([])).toBe(0)
  })
})

describe('fitLines — 담아 둔 장바구니를 다시 열 때', () => {
  it('담아 둔 사이 최대 수량이 줄었으면 최대로 맞추고, 줄인 줄을 알려 준다 — 넘친 수량이 합계와 주문 버튼에 들어가지 않게', () => {
    const saved: CartLineData[] = [LINES[0], { id: 'mandu', price: 7500, count: 5, max: 3 }]
    const { lines, reduced } = fitLines(saved)
    expect(lines.map((line) => line.count)).toEqual([1, 3])
    expect(cartTotal(lines)).toBe(8000 + 22500)
    expect(reduced).toEqual([{ id: 'mandu', from: 5, to: 3 }])
    expect(saved[1].count).toBe(5)
  })

  it('넘치지 않은 줄과 품절된 줄은 그대로 두고 알리지 않는다', () => {
    const saved: CartLineData[] = [...LINES, { id: 'memil', price: 9000, count: 5, max: 3, soldOut: true }]
    expect(fitLines(saved)).toEqual({ lines: saved, reduced: [] })
  })
})

describe('setLineCount — 수량 바꾸기', () => {
  it('그 줄만 바꾸고 원래 배열은 그대로 둔다', () => {
    const next = setLineCount({ lines: LINES, id: 'janchi', count: 3 })
    expect(next.map((line) => line.count)).toEqual([3, 2, 1])
    expect(LINES[0].count).toBe(1)
  })

  it('1보다 아래로 내려가지 않는다 — 0개는 빼기(×)가 맡는다', () => {
    expect(setLineCount({ lines: LINES, id: 'bibim', count: 0 })[1].count).toBe(1)
    expect(setLineCount({ lines: LINES, id: 'bibim', count: -4 })[1].count).toBe(1)
    expect(setLineCount({ lines: LINES, id: 'bibim', count: Number.NaN })[1].count).toBe(2)
  })

  it('최대 수량을 넘지 않는다 — 줄에 max가 없으면 99', () => {
    expect(setLineCount({ lines: LINES, id: 'mandu', count: 10 })[2].count).toBe(3)
    expect(setLineCount({ lines: LINES, id: 'janchi', count: 1000 })[0].count).toBe(99)
  })

  it('없는 id면 그대로다', () => {
    expect(setLineCount({ lines: LINES, id: 'none', count: 5 })).toEqual(LINES)
  })
})

describe('lineLimits — 하나 빼기·하나 더를 누를 수 있는가', () => {
  it('1개면 더 줄일 수 없고, 최대 수량이면 더 늘릴 수 없다', () => {
    expect(lineLimits({ id: 'a', price: 1, count: 1 })).toEqual({ max: 99, canDecrease: false, canIncrease: true })
    expect(lineLimits({ id: 'a', price: 1, count: 2, max: 3 })).toEqual({ max: 3, canDecrease: true, canIncrease: true })
    expect(lineLimits({ id: 'a', price: 1, count: 3, max: 3 })).toEqual({ max: 3, canDecrease: true, canIncrease: false })
  })

  it('재고가 줄어 담은 수가 최대를 넘으면 줄이기만 된다', () => {
    expect(lineLimits({ id: 'a', price: 1, count: 5, max: 3 })).toEqual({ max: 3, canDecrease: true, canIncrease: false })
  })

  it('max가 0이거나 숫자가 아니면 1·99로 본다 — 한 개도 담을 수 없는 것은 품절(soldOut)이다', () => {
    expect(lineLimits({ id: 'a', price: 1, count: 1, max: 0 }).max).toBe(1)
    expect(lineLimits({ id: 'a', price: 1, count: 1, max: Number.NaN }).max).toBe(99)
  })
})

describe('removeLine·restoreLine — 빼기와 되돌리기', () => {
  it('뺀 줄은 배열에 표시만 남아, 되돌리면 원래 자리와 원래 수량으로 온다', () => {
    const removed = removeLine({ lines: LINES, id: 'bibim' })
    expect(shownLines(removed).map((line) => line.id)).toEqual(['janchi', 'mandu'])
    expect(removed.map((line) => line.id)).toEqual(['janchi', 'bibim', 'mandu'])
    expect(restoreLine({ lines: removed, id: 'bibim' })).toEqual(LINES)
  })

  it('되돌릴 수 있는 것은 방금 뺀 하나다 — 또 빼면 앞서 뺀 줄은 완전히 사라진다', () => {
    const first = removeLine({ lines: LINES, id: 'janchi' })
    const second = removeLine({ lines: first, id: 'mandu' })
    expect(second.map((line) => [line.id, line.removed ?? false])).toEqual([
      ['bibim', false],
      ['mandu', true],
    ])
    expect(restoreLine({ lines: second, id: 'janchi' })).toEqual(second)
  })

  it('없는 id를 빼면 아무것도 바뀌지 않는다(앞서 뺀 줄도 그대로 되돌릴 수 있다)', () => {
    const first = removeLine({ lines: LINES, id: 'janchi' })
    expect(removeLine({ lines: first, id: 'none' })).toEqual(first)
  })

  it('이미 뺀 줄을 다시 빼도 되돌릴 수 있다(빠르게 두 번 누름)', () => {
    const first = removeLine({ lines: LINES, id: 'janchi' })
    const twice = removeLine({ lines: first, id: 'janchi' })
    expect(restoreLine({ lines: twice, id: 'janchi' })).toEqual(LINES)
  })
})

describe('isCartEmpty — 빈 장바구니', () => {
  it('보이는 줄이 하나도 없으면 비었다 — 방금 뺀 줄은 세지 않는다', () => {
    expect(isCartEmpty([])).toBe(true)
    expect(isCartEmpty(LINES)).toBe(false)
    expect(isCartEmpty(removeLine({ lines: [LINES[0]], id: 'janchi' }))).toBe(true)
  })

  it('모두 품절이면 비어 있지 않다 — 줄이 남아 있어 무엇이 품절인지 보여야 한다(주문 버튼만 잠근다)', () => {
    const lines = [{ ...LINES[0], soldOut: true }]
    expect(isCartEmpty(lines)).toBe(false)
    expect(cartCount(lines)).toBe(0)
  })
})
