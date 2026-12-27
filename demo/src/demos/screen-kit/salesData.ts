import { amountOf, dueOf, NOW, openOrders, ORDERS, salesByHour, stuckOf, type Order, type Stuck } from './serviceDay'

/* 주문 화면(SalesScreen)의 상태 — 주문은 serviceDay.ts의 한 순간에서 시작하고, 이 화면에서 한 일(환불·부탁·건넴)이 셈에 바로 이어진다 */

/** 밖으로 나가는 것(환불·알림)은 이만큼 뒤에 한꺼번에 보낸다(분) — 그 사이에는 되돌리기가 진짜로 되돌린다 */
export const SEND_AFTER = 5
/** 주방에 부탁하면 새로 정하는 약속(분) */
export const PROMISE = 5

export type RejectWhy = 'started' | 'late'
/** 손댈 줄 하나 — 끝내도 줄은 제자리에 흐리게 남는다. 줄이 빠지면 아래의 시간표가 통째로 올라와 다음 누름이 다른 것에 닿는다 */
export type TodoRow = { no: number; why: Stuck['why']; did?: 'refunded' | RejectWhy | 'asked' | 'handed' }
export type SalesDesk = { orders: Order[]; closed: Record<number, 'canceled' | 'handed'>; rows: TodoRow[] }

/** 손댈 줄의 시계는 까닭마다 다르게 간다 — 물어본 때, 다 된 때, 시킨 때부터 */
export const sinceOf = ({ order, why }: Stuck) => (why === 'cancel' ? order.ask!.at : why === 'ready' ? order.out! : order.at)

/** 오래 멈춘 것이 위에 — 앞 칸의 숫자가 곧 차례라 왜 이 순서인지 묻지 않는다 */
export const salesStart = (): SalesDesk => ({
  orders: ORDERS,
  closed: {},
  rows: stuckOf({ orders: ORDERS, now: NOW }).sort((a, b) => sinceOf(a) - sinceOf(b)).map(({ order, why }) => ({ no: order.no, why })),
})

export const settle = ({ desk, no, did }: { desk: SalesDesk; no: number; did: NonNullable<TodoRow['did']> }): SalesDesk => ({
  orders: did === 'asked' ? desk.orders.map((order) => (order.no === no ? { ...order, promised: NOW + PROMISE } : order)) : desk.orders,
  closed: did === 'refunded' ? { ...desk.closed, [no]: 'canceled' } : did === 'handed' ? { ...desk.closed, [no]: 'handed' } : desk.closed,
  rows: desk.rows.map((row) => (row.no === no ? { ...row, did } : row)),
})

/** 시간표의 줄 — 처음 열었을 때의 약속 차례 그대로다. 부탁해서 약속이 바뀌어도 줄은 움직이지 않는다 */
export const TIMELINE = [...openOrders(ORDERS)].sort((a, b) => dueOf(a) - dueOf(b)).map((order) => order.no)

export type Kind = 'all' | 'hall' | 'togo' | 'room'
export const kindOf = ({ place }: Pick<Order, 'place'>): Exclude<Kind, 'all'> => (place === 'togo' ? 'togo' : place.startsWith('h') ? 'hall' : 'room')

/** 하루 셈 — 환불한 주문은 매출에서도 건수에서도 뺀다 */
export const daySums = ({ orders, closed }: Pick<SalesDesk, 'orders' | 'closed'>) => {
  const sold = orders.filter((order) => closed[order.no] !== 'canceled')
  const out = sold.filter((order) => order.out !== undefined)
  const total = sold.reduce((sum, order) => sum + amountOf(order), 0)
  return { total, count: sold.length, average: Math.round(total / Math.max(sold.length, 1) / 10) * 10, took: Math.round(out.reduce((sum, order) => sum + order.out! - order.at, 0) / Math.max(out.length, 1)), hours: salesByHour({ orders: sold, now: NOW }) }
}
