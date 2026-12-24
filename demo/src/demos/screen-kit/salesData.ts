/* 국수집 본점 판매 현황(웹)의 견본 숫자 — 이 한곳에만 둔다. 지표·그래프·표가 모두 여기서 계산하므로 서로 어긋나지 않는다.
 * 지표와 비교는 끝난 요일(월~목)끼리다. 오늘(금)은 아직 끝나지 않아 합계와 비교에 넣지 않고 그래프에서 옅게 보인다 —
 * 하루가 안 끝난 값을 지난주의 온 하루와 견주면 늘 줄어든 것처럼 보인다 */

/** 요일별 매출(원) — now 이번 주, base 지난주. null은 아직 오지 않은 요일 */
export const DAYS: { now: number | null; base: number }[] = [
  { now: 1872000, base: 1745000 },
  { now: 2146000, base: 1983000 },
  { now: 1964000, base: 2052000 },
  { now: 2318000, base: 2104000 },
  { now: 1504000, base: 2437000 },
  { now: null, base: 2861000 },
  { now: null, base: 2690000 },
]

/** 오늘(금요일)의 자리와 집계 시각 */
export const TODAY = 4
export const TODAY_UNTIL = '14:30'
/** 오늘 들어온 주문 수 — 최근 주문의 첫 번호와 같다 */
export const TODAY_ORDERS = 94

/** 월~목 주문 수와 그중 포장 */
const ORDER_COUNT = { now: 512, base: 492 }
const PICKUP_COUNT = { now: 171, base: 181 }

export type Metric = { now: number; base: number; percent: number }
const metric = ({ now, base }: { now: number; base: number }): Metric => ({ now, base, percent: (now / base - 1) * 100 })

/** 지표 넷 — 매출은 끝난 요일의 합, 주문당 금액은 매출 ÷ 주문 수 */
export const salesSummary = () => {
  const done = DAYS.slice(0, TODAY)
  const sales = { now: done.reduce((sum, day) => sum + (day.now ?? 0), 0), base: done.reduce((sum, day) => sum + day.base, 0) }
  return {
    sales: metric(sales),
    orders: metric(ORDER_COUNT),
    average: metric({ now: Math.round(sales.now / ORDER_COUNT.now), base: Math.round(sales.base / ORDER_COUNT.base) }),
    pickup: metric(PICKUP_COUNT),
  }
}

export type MenuId = 'janchi' | 'bibim' | 'kalguksu' | 'deulkkae' | 'naengmyeon' | 'mandu'
export const PRICE: Record<MenuId, number> = { janchi: 7000, bibim: 8000, kalguksu: 8500, deulkkae: 9500, naengmyeon: 9000, mandu: 7500 }

export type OrderStatus = 'cooking' | 'done' | 'cancel'
/** place — 매장이면 테이블 번호, 포장이면 null */
export type Order = { number: number; time: string; items: [MenuId, number][]; place: number | null; status: OrderStatus }

/** 오늘 주문의 맨 뒤 여덟 건(최신순) */
export const ORDERS: Order[] = [
  { number: 94, time: '14:28', items: [['janchi', 2], ['mandu', 1]], place: 3, status: 'cooking' },
  { number: 93, time: '14:25', items: [['bibim', 1]], place: null, status: 'cooking' },
  { number: 92, time: '14:21', items: [['deulkkae', 2]], place: 7, status: 'cooking' },
  { number: 91, time: '14:16', items: [['kalguksu', 1], ['mandu', 1]], place: null, status: 'cancel' },
  { number: 90, time: '14:09', items: [['janchi', 3]], place: 1, status: 'done' },
  { number: 89, time: '14:02', items: [['naengmyeon', 2]], place: 5, status: 'done' },
  { number: 88, time: '13:54', items: [['bibim', 1], ['mandu', 1]], place: null, status: 'done' },
  { number: 87, time: '13:47', items: [['janchi', 1]], place: 2, status: 'done' },
]

export const orderAmount = ({ items }: { items: [MenuId, number][] }) => items.reduce((sum, [id, count]) => sum + PRICE[id] * count, 0)
