/* screen-kit — 장바구니의 셈(의존성 0): 줄 금액·합계·담은 수·수량 한계·빼기와 되돌리기.
 *
 * 왜 있는가: 줄 금액, 상품 금액, 결제할 금액, 버튼의 담은 수와 금액이 화면 여러 곳에 나온다. 자리마다 따로 셈하면
 * 한 곳이 어긋난다. 담은 줄의 배열 하나를 상태로 두고 보이는 숫자를 모두 여기서 낸다.
 *
 * 뺀 줄은 배열에서 바로 지우지 않고 removed 표시만 한다 — 되돌리면 원래 자리와 원래 수량으로 온다.
 * 되돌릴 수 있는 것은 방금 뺀 하나다. 또 빼면 앞서 뺀 줄은 그때 지운다.
 *
 * 순수 JS면 타입 표기만 벗긴다:
 *   let lines = [{ id: 'janchi', price: 7000, count: 1 }, { id: 'mandu', price: 7500, count: 2, max: 10 }]
 *   lines = setLineCount({ lines, id: 'janchi', count: 2 })
 *   lines = removeLine({ lines, id: 'mandu' })      // 되돌리기: restoreLine({ lines, id: 'mandu' })
 *   cartCount(lines); cartTotal(lines)              // 2, 14000
 * 저장해 둔 장바구니는 화면을 열 때 fitLines에 한 번 통과시킨다 — 그사이 재고가 줄었을 수 있다.
 */

export type CartLineData = {
  id: string
  /** 낱개 가격 — 고른 옵션의 추가 금액과 할인을 더하고 뺀 값 */
  price: number
  count: number
  /** 담을 수 있는 최대 수량(재고·한 번에 살 수 있는 수). 없으면 99 */
  max?: number
  /** 담아 둔 사이 품절 — 행은 남기되 합계와 담은 수에서 뺀다 */
  soldOut?: boolean
  /** 방금 뺀 줄 — 되돌릴 수 있게 자리만 남아 있다 */
  removed?: boolean
}

export const CART_MAX_COUNT = 99

/** 셀 수 없는 값(NaN·무한·음수)은 0 — 화면에 "NaN원"이 나오지 않게 */
const amount = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0)

const isCounted = (line: CartLineData) => !line.removed && !line.soldOut

/** 줄 금액 — 낱개 가격 × 수량 */
export const lineTotal = (line: CartLineData): number => amount(line.price) * Math.floor(amount(line.count))

/** 결제할 상품 금액 — 품절된 줄과 뺀 줄은 넣지 않는다 */
export const cartTotal = (lines: readonly CartLineData[]): number => lines.filter(isCounted).reduce((sum, line) => sum + lineTotal(line), 0)

/** 담은 수 — 가짓수가 아니라 수량의 합. 주문 버튼의 원에 든다 */
export const cartCount = (lines: readonly CartLineData[]): number => lines.filter(isCounted).reduce((sum, line) => sum + Math.floor(amount(line.count)), 0)

/** 하나 빼기·하나 더를 누를 수 있는가. 1에서 멈춘다 — 0개로 만드는 일은 빼기(×)가 맡는다 */
export const lineLimits = (line: CartLineData): { max: number; canDecrease: boolean; canIncrease: boolean } => {
  const max = line.max !== undefined && Number.isFinite(line.max) ? Math.max(1, Math.floor(line.max)) : CART_MAX_COUNT
  return { max, canDecrease: line.count > 1, canIncrease: line.count < max }
}

/** 담아 둔 장바구니를 다시 열 때 — 그사이 최대 수량이 줄어 넘친 줄을 최대로 맞춘다. 넘친 채로 두면 합계와 주문 버튼에 살 수 없는 수량이 들어간다.
 * 줄인 줄은 reduced로 돌려준다: 말없이 줄이지 않고 그 줄에 "재고가 줄어 3개로 바꿨어요"를 적는다. 품절된 줄은 합계에 들지 않으니 그대로 둔다 */
export const fitLines = (lines: readonly CartLineData[]): { lines: CartLineData[]; reduced: { id: string; from: number; to: number }[] } => {
  const reduced: { id: string; from: number; to: number }[] = []
  const fitted = lines.map((line) => {
    const { max } = lineLimits(line)
    if (line.soldOut || !(line.count > max)) return line
    reduced.push({ id: line.id, from: line.count, to: max })
    return { ...line, count: max }
  })
  return { lines: fitted, reduced }
}

/** 그 줄의 수량을 1~최대 안으로 맞춰 바꾼 새 배열 */
export const setLineCount = ({ lines, id, count }: { lines: readonly CartLineData[]; id: string; count: number }): CartLineData[] =>
  lines.map((line) => {
    if (line.id !== id || Number.isNaN(count)) return line
    return { ...line, count: Math.max(1, Math.min(lineLimits(line).max, Math.floor(count))) }
  })

/** 빼기 — 그 줄에 표시만 남기고, 앞서 뺀 줄은 이때 지운다(되돌리기는 하나만) */
export const removeLine = ({ lines, id }: { lines: readonly CartLineData[]; id: string }): CartLineData[] => {
  if (!lines.some((line) => line.id === id)) return [...lines]
  return lines.filter((line) => line.id === id || !line.removed).map((line) => (line.id === id ? { ...line, removed: true } : line))
}

/** 되돌리기 — 원래 자리와 원래 수량으로 */
export const restoreLine = ({ lines, id }: { lines: readonly CartLineData[]; id: string }): CartLineData[] =>
  lines.map((line) => {
    if (line.id !== id || !line.removed) return line
    const restored = { ...line }
    delete restored.removed
    return restored
  })

/** 화면에 보이는 담은 줄(뺀 줄은 뺀다). 주문을 보낼 때도 이 목록에서 품절을 빼고 보낸다 */
export const shownLines = (lines: readonly CartLineData[]): CartLineData[] => lines.filter((line) => !line.removed)

/** 빈 장바구니인가 — 품절된 줄만 남은 것은 비어 있는 것이 아니다(무엇이 품절인지 보여야 한다) */
export const isCartEmpty = (lines: readonly CartLineData[]): boolean => shownLines(lines).length === 0
