import { clockOf, minutesOf } from '@skills/screen-kit/assets/deskBoard'
import { BOOKED, DAYS, LAST_FRIDAY, LIMIT, NOW, ORDERS, REQUESTS, amountOf, dueOf, inKitchen, openOrders, placeFor, potTally, roomFee, salesByHour, soldUntil, stuckOf, type Booking } from '../demos/screen-kit/serviceDay'
import { CALENDAR, ROOMS, SHOP, dishOf } from '../demos/screen-kit/siteData'

/* 업무 화면 셋(주문·주방 전표·별실)이 한 가게의 한 순간을 본다 — 번호·금액·시각은 모두 serviceDay.ts에서 온다 */

describe('한 순간의 주문', () => {
  it('번호는 1부터 빠짐없이 들어온 차례다. 지금보다 늦은 주문은 없다', () => {
    expect(ORDERS.map((order) => order.no)).toEqual(ORDERS.map((_, index) => index + 1))
    ORDERS.slice(1).forEach((order, index) => expect(order.at).toBeGreaterThanOrEqual(ORDERS[index].at))
    expect(Math.max(...ORDERS.map((order) => order.at))).toBeLessThanOrEqual(NOW)
    expect(Math.min(...ORDERS.map((order) => order.at))).toBeGreaterThanOrEqual(minutesOf('11:00'))
  })

  it('금액은 메뉴판의 값이다 — 행사 값은 포장에만, 곱빼기와 더한 것은 한 그릇마다', () => {
    const { amount, sale } = dishOf('bibim')
    expect(amountOf({ place: 'h1', lines: [{ id: 'bibim', count: 2 }] })).toBe(amount * 2)
    expect(amountOf({ place: 'togo', lines: [{ id: 'bibim', count: 2 }] })).toBe(sale! * 2)
    expect(amountOf({ place: 'h1', lines: [{ id: 'kal', count: 2, change: 'large' }] })).toBe((dishOf('kal').amount + 1500) * 2)
  })

  it('다 팔린 메뉴는 주문에 없고, 홀 자리 하나에 열린 주문은 하나다', () => {
    expect(ORDERS.flatMap((order) => order.lines).some((line) => dishOf(line.id).soldOut)).toBe(false)
    const seats = openOrders(ORDERS).filter((order) => order.place !== 'togo').map((order) => order.place)
    expect(new Set(seats).size).toBe(seats.length)
  })

  it('주방의 전표는 아직 나가지 않은 주문이고, 판매 화면은 다 됐는데 안 가져간 포장까지 센다', () => {
    const open = openOrders(ORDERS)
    const kitchen = inKitchen(ORDERS)
    expect(kitchen.every((order) => open.includes(order))).toBe(true)
    expect(open.filter((order) => !kitchen.includes(order)).map((order) => order.place)).toEqual(['togo'])
  })

  it('약속은 홀 15분, 포장은 가지러 오는 때다. 넘긴 것은 하나뿐이다', () => {
    const late = inKitchen(ORDERS).filter((order) => dueOf(order) < NOW)
    expect(late).toHaveLength(1)
    expect(NOW - late[0].at).toBeGreaterThan(LIMIT)
    // 주방에 부탁하면 새로 정한 때가 약속이 된다
    expect(dueOf({ ...late[0], promised: NOW + 5 })).toBe(NOW + 5)
    expect(stuckOf({ orders: ORDERS.map((order) => (order.no === late[0].no ? { ...order, promised: NOW + 5 } : order)), now: NOW }).some((one) => one.why === 'late')).toBe(false)
  })

  it('손댈 것은 취소 요청, 늦은 것, 다 된 포장 차례다', () => {
    expect(stuckOf({ orders: ORDERS, now: NOW }).map((one) => one.why)).toEqual(['cancel', 'late', 'ready'])
    // 취소를 물은 주문은 아직 만들지 않은 것이다 — 그래서 지금 답하면 재료를 쓰지 않는다
    const ask = ORDERS.find((order) => order.ask)!
    expect(ask.started).toBe(false)
    expect(ask.lines.some((line) => line.done)).toBe(false)
  })
})

describe('솥마다 만들 것', () => {
  it('끝낸 줄은 빼고, 삶는 시간이 같은 국수끼리 센다', () => {
    const pots = potTally([
      { lines: [{ id: 'kal', count: 2, done: true }, { id: 'mandu', count: 1 }] },
      { lines: [{ id: 'janchi', count: 2 }, { id: 'bibim', count: 1 }, { id: 'gamja', count: 1 }] },
      { lines: [{ id: 'janchi', count: 3 }] },
    ])
    expect(pots.map((pot) => [pot.pot, pot.count])).toEqual([[3, 6], [6, 0], [8, 1], ['pan', 1]])
    expect(pots[0].dishes).toEqual([{ id: 'janchi', count: 5 }, { id: 'bibim', count: 1 }])
  })

  it('취소를 물은 주문은 답이 올 때까지 솥의 셈에서 뺀다', () => {
    const asked = ORDERS.find((order) => order.ask)!
    const without = potTally(inKitchen(ORDERS).filter((order) => order.no !== asked.no))
    expect(potTally(inKitchen(ORDERS))).toEqual(without)
  })
})

describe('하루 셈', () => {
  it('시간대별 합이 오늘 매출이고, 아직 오지 않은 시간은 비어 있다', () => {
    const hours = salesByHour({ orders: ORDERS, now: NOW })
    expect(hours.map((hour) => hour.hour)).toEqual(LAST_FRIDAY.map((hour) => hour.hour))
    expect(hours.reduce((sum, hour) => sum + (hour.amount ?? 0), 0)).toBe(ORDERS.reduce((sum, order) => sum + amountOf(order), 0))
    expect(hours.filter((hour) => hour.amount === null).map((hour) => hour.hour)).toEqual([13, 14, 15, 16, 17, 18, 19, 20])
  })

  it('지난 금요일은 같은 때까지만 견준다 — 하루 합과 견주면 늘 진다', () => {
    const same = soldUntil({ hours: LAST_FRIDAY, now: NOW })
    expect(same).toBe(LAST_FRIDAY[0].amount + LAST_FRIDAY[1].by!)
    expect(same).toBeLessThan(LAST_FRIDAY.reduce((sum, hour) => sum + hour.amount, 0))
  })
})

describe('별실', () => {
  const clash = (a: Booking, b: Booking) => a.room === b.room && a.day === b.day && a.start < b.end && b.start < a.end

  it('예약은 한 시간 단위로 1~4시간, 방의 자리 수 안이고 서로 겹치지 않는다', () => {
    for (const booking of BOOKED) {
      expect(booking.start % 60).toBe(0)
      expect(booking.end - booking.start).toBeGreaterThanOrEqual(60)
      expect(booking.end - booking.start).toBeLessThanOrEqual(240)
      expect(booking.start).toBeGreaterThanOrEqual(minutesOf(CALENDAR.hours[0]))
      expect(booking.end).toBeLessThanOrEqual(minutesOf('20:00'))
      expect(booking.people).toBeLessThanOrEqual(ROOMS[booking.room].seats)
      expect(BOOKED.filter((other) => other !== booking && clash(booking, other))).toEqual([])
    }
  })

  it('쉬는 일요일은 고를 날에 없다', () => {
    expect(SHOP.closed.ko).toContain('일요일')
    expect(DAYS.some((day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 0)).toBe(false)
  })

  it('지금 별실에 든 손님의 주문이 주문 목록에 같은 방으로 있다', () => {
    for (const booking of BOOKED.filter((one) => one.order)) {
      const order = ORDERS[booking.order! - 1]
      expect(order.place).toBe(booking.room)
      expect(order.at).toBeGreaterThanOrEqual(booking.start)
      expect(order.at).toBeLessThan(booking.end)
    }
  })

  it('권하는 방은 들어가는 방 가운데 가장 작은 방이고, 바라는 때가 차 있으면 가장 가까운 때다', () => {
    const [first] = REQUESTS
    const spot = placeFor({ request: first, bookings: BOOKED })!
    expect(ROOMS[spot.room].seats).toBeGreaterThanOrEqual(first.people)
    expect(spot).toMatchObject({ room: 'inner', start: first.start, exact: true })
    const moved = REQUESTS.map((request) => ({ request, spot: placeFor({ request, bookings: BOOKED })! })).filter(({ spot: one }) => !one.exact)
    expect(moved).toHaveLength(1)
    expect(Math.abs(moved[0].spot.start - moved[0].request.start)).toBe(60)
    // 사람 수가 어느 방보다 많으면 없다고 말한다
    expect(placeFor({ request: { ...first, people: 13 }, bookings: BOOKED })).toBeNull()
  })

  it('이용료는 시간당 값에 시간을 곱한 것이다', () => {
    expect(roomFee({ room: 'inner', start: minutesOf('14:00'), end: minutesOf('16:00') })).toBe(ROOMS.inner.hourly * 2)
    expect(clockOf(NOW)).toBe('12:24')
  })
})
