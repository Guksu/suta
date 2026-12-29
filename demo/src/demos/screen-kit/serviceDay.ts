import { minutesOf } from '@skills/screen-kit/assets/deskBoard'
import { boilOf, CALENDAR, dishOf, DISH, payFor, ROOMS, ROOM_IDS, type RoomId, type Text } from './siteData'

/* 업무 화면 셋(주문 · 주방 전표 · 별실)이 함께 보는 한 순간 — 12월 18일 금요일 12:24, 점심이 한창인 성수점.
 * 세 화면을 나란히 놓으면 같은 주문 27번이 보인다. 번호·금액·시각을 화면마다 적으면 어긋나므로 모두 여기서 가져간다.
 * 가게 이름·메뉴 값·방의 자리 수는 손님이 보는 웹(siteData.ts)의 것이다. 시각은 자정부터의 분으로 센다. */

export const TODAY = '2026-12-18'
export const NOW = minutesOf('12:24')
/** 홀과 별실은 시킨 때부터 이만큼 안에 낸다(분) */
export const LIMIT = 15

/* ---------------- 주문 ---------------- */

/** h3은 홀 3번 자리 */
export type Place = `h${number}` | RoomId | 'togo'
export type ChangeId = 'large' | 'mild' | 'noScallion' | 'noEgg' | 'apart' | 'chicken' | 'laver'
export type OrderLine = { id: string; count: number; change?: ChangeId; done?: boolean }
export type PayId = 'card' | 'app' | 'cash'
export type Order = {
  no: number
  at: number
  place: Place
  lines: OrderLine[]
  pay: PayId
  /** 주방에서 나간 때 */
  out?: number
  /** 손님에게 건넸나 — 포장은 다 되고도 기다린다. 홀은 나가면 끝이다 */
  handed?: boolean
  /** 포장을 가지러 오는 때 */
  pickup?: number
  /** 솥이나 팬에 하나라도 들어갔나 — 취소를 받아 줄지 여기서 갈린다 */
  started?: boolean
  /** 손님이 취소를 물은 때와 까닭 */
  ask?: { at: number; why: 'branch' }
  /** 주방에 부탁해 새로 정한 때 */
  promised?: number
}

/** 한 그릇에 더 받는 값 — 웹의 메뉴 상세와 같다 */
const EXTRA: Partial<Record<ChangeId, number>> = {
  large: DISH.groups.find((group) => group.name === 'size')!.options.find((option) => option.value === 'large')!.amount,
  chicken: DISH.extras.find((extra) => extra.value === 'chicken')!.amount,
  laver: DISH.extras.find((extra) => extra.value === 'laver')!.amount,
}

/** 메뉴판의 값 — 영수증의 줄은 늘 이 값이다. 같은 메뉴가 주문마다 다른 값으로 보이면 계산대가 잘못 받은 것으로 읽힌다 */
export const listAmount = (line: OrderLine) => (dishOf(line.id).amount + (line.change ? (EXTRA[line.change] ?? 0) : 0)) * line.count
/** 포장이라 깎은 값 — 행사 값은 포장에만 붙는다 */
export const discountOf = ({ lines, place }: Pick<Order, 'lines' | 'place'>) => (place === 'togo' ? lines.reduce((sum, line) => sum + (dishOf(line.id).amount - payFor(dishOf(line.id))) * line.count, 0) : 0)

export const amountOf = (order: Pick<Order, 'lines' | 'place'>) => order.lines.reduce((sum, line) => sum + listAmount(line), 0) - discountOf(order)

/** 벌써 나간 주문 — [시킨 때, 자리, 'kal 2 mandu 1', 걸린 분, 결제]. 번호는 줄의 차례다 */
type Gone = [at: string, place: Place, lines: string, took: number, pay?: PayId]
const linesOf = (text: string): OrderLine[] => {
  const words = text.split(' ')
  return words.flatMap((word, index) => (index % 2 === 0 ? [{ id: word, count: Number(words[index + 1]), done: true }] : []))
}
const gone = ([at, place, lines, took, pay = 'card']: Gone): Omit<Order, 'no'> => ({ at: minutesOf(at), place, lines: linesOf(lines), out: minutesOf(at) + took, pay, handed: true, started: true })

const EARLIER: Gone[] = [
  ['11:02', 'h2', 'janchi 1', 6],
  ['11:05', 'togo', 'kal 1 mandu 1', 11, 'app'],
  ['11:08', 'window', 'kal 1 bajirak 1 gamja 1', 12],
  ['11:11', 'h5', 'bibim 2', 6],
  ['11:14', 'h1', 'kal 1', 8, 'cash'],
  ['11:19', 'h7', 'janchi 2 mandu 1', 11],
  ['11:22', 'togo', 'bibim 3', 7, 'app'],
  ['11:26', 'h3', 'bajirak 2', 9],
  ['11:29', 'h9', 'kal 1 janchi 1', 9],
  ['11:32', 'h4', 'janchi 1', 5, 'cash'],
  ['11:35', 'h6', 'kal 2 gamja 1', 12],
  ['11:38', 'togo', 'mandu 3', 12, 'app'],
  ['11:41', 'h8', 'bibim 1 janchi 1', 6],
  ['11:44', 'h2', 'kal 1', 8],
  ['11:46', 'h10', 'bajirak 1 kimchi 1', 11],
  ['11:49', 'h5', 'janchi 3 mandu 1', 12],
  ['11:52', 'h12', 'kal 2', 9],
  ['11:55', 'togo', 'kal 2 bibim 1', 10, 'app'],
  ['11:57', 'h1', 'dongchi 1', 5],
  ['12:00', 'h11', 'kal 1 janchi 1 gamja 1', 13],
  ['12:01', 'h7', 'bibim 2', 7],
  ['12:02', 'h10', 'janchi 2', 6],
  ['12:03', 'togo', 'janchi 1 mandu 1', 11, 'app'],
  ['12:03', 'h9', 'bajirak 1', 9],
  ['12:04', 'h12', 'kal 2 mandu 1', 14],
  ['12:05', 'h4', 'bibim 1', 6, 'cash'],
]

export const ORDERS: Order[] = [
  ...EARLIER.map(gone),
  // 만두만 남았다 — 8분을 다시 삶아야 해서 늦었다
  { at: minutesOf('12:05'), place: 'h3', lines: [{ id: 'kal', count: 2, done: true }, { id: 'mandu', count: 1 }], pay: 'card', started: true },
  gone(['12:08', 'h8', 'janchi 2', 6]),
  { at: minutesOf('12:10'), place: 'window', lines: [{ id: 'kal', count: 1, done: true }, { id: 'bibim', count: 1, change: 'mild' }, { id: 'janchi', count: 1, done: true }, { id: 'mandu', count: 1 }], pay: 'card', started: true },
  { at: minutesOf('12:11'), place: 'togo', lines: [{ id: 'bibim', count: 2, change: 'mild' }, { id: 'janchi', count: 1, change: 'apart' }], pay: 'app', pickup: minutesOf('12:40'), started: true },
  { at: minutesOf('12:12'), place: 'h6', lines: [{ id: 'janchi', count: 2, done: true }, { id: 'gamja', count: 1 }], pay: 'card', started: true },
  { at: minutesOf('12:13'), place: 'h1', lines: [{ id: 'kal', count: 1, change: 'large' }, { id: 'janchi', count: 1 }], pay: 'card', started: true },
  { at: minutesOf('12:14'), place: 'inner', lines: [{ id: 'kal', count: 3 }, { id: 'bibim', count: 2 }, { id: 'janchi', count: 1, change: 'noEgg' }, { id: 'mandu', count: 2 }, { id: 'gamja', count: 1 }, { id: 'kimchi', count: 1 }], pay: 'card', started: true },
  // 다 됐는데 아직 가지러 오지 않은 포장
  { at: minutesOf('12:15'), place: 'togo', lines: [{ id: 'janchi', count: 2, done: true }], pay: 'app', pickup: minutesOf('12:20'), started: true, out: minutesOf('12:21') },
  { at: minutesOf('12:17'), place: 'h8', lines: [{ id: 'dongchi', count: 1 }, { id: 'bibim', count: 1 }], pay: 'card', started: true },
  { at: minutesOf('12:18'), place: 'h2', lines: [{ id: 'kal', count: 2, change: 'noScallion' }, { id: 'gamja', count: 1 }], pay: 'card', started: true },
  { at: minutesOf('12:19'), place: 'togo', lines: [{ id: 'kal', count: 1, change: 'apart' }, { id: 'mandu', count: 2 }], pay: 'app', pickup: minutesOf('12:40'), started: false, ask: { at: minutesOf('12:22'), why: 'branch' } },
  { at: minutesOf('12:20'), place: 'h5', lines: [{ id: 'janchi', count: 1 }, { id: 'bibim', count: 1 }], pay: 'card', started: false },
  { at: minutesOf('12:21'), place: 'h4', lines: [{ id: 'janchi', count: 3 }, { id: 'kimchi', count: 1 }], pay: 'card', started: false },
  { at: minutesOf('12:22'), place: 'h7', lines: [{ id: 'bajirak', count: 2 }], pay: 'card', started: false },
  { at: minutesOf('12:23'), place: 'h9', lines: [{ id: 'kal', count: 1, change: 'chicken' }, { id: 'mandu', count: 1 }], pay: 'cash', started: false },
].map((order, index) => ({ no: index + 1, ...order }) as Order)

/** 아직 만드는 중인 주문 — 주방의 전표 */
export const inKitchen = (orders: readonly Order[]) => orders.filter((order) => order.out === undefined)
/** 손님 손에 아직 가지 않은 주문 — 판매 화면의 줄 */
export const openOrders = (orders: readonly Order[]) => orders.filter((order) => order.out === undefined || !order.handed)

/** 약속 — 부탁해서 새로 정한 때, 포장은 가지러 오는 때, 나머지는 시킨 때부터 15분 */
export const dueOf = ({ at, pickup, promised }: Pick<Order, 'at' | 'pickup' | 'promised'>) => promised ?? pickup ?? at + LIMIT

export type Stuck = { order: Order; why: 'cancel' | 'late' | 'ready' }

/** 지금 손댈 것 — 취소 요청(주방이 넣기 전에), 약속을 넘긴 것, 다 됐는데 안 가져간 포장 차례 */
export const stuckOf = ({ orders, now }: { orders: readonly Order[]; now: number }): Stuck[] => {
  const open = openOrders(orders)
  const of = (why: Stuck['why'], pick: (order: Order) => boolean) => open.filter(pick).map((order) => ({ order, why }))
  return [
    ...of('cancel', (order) => order.ask !== undefined),
    ...of('late', (order) => order.out === undefined && dueOf(order) < now),
    ...of('ready', (order) => order.out !== undefined),
  ]
}

/* ---------------- 솥과 팬 ---------------- */

/** 이 주방의 조리대는 솥의 시간이다 — 3분 솥, 6분 솥, 8분 솥, 전을 부치는 팬 */
export type PotId = 3 | 6 | 8 | 'pan'
export const POTS: PotId[] = [3, 6, 8, 'pan']
export const potOf = (dish: string): PotId => boilOf(dish)?.minutes ?? 'pan'

/** 솥마다 남은 그릇 — 한 번에 몇을 넣을지가 여기서 나온다 */
export const potTally = (orders: readonly Pick<Order, 'lines' | 'ask'>[]) =>
  POTS.map((pot) => {
    const dishes = new Map<string, number>()
    for (const line of orders.filter((order) => !order.ask).flatMap((order) => order.lines)) if (!line.done && potOf(line.id) === pot) dishes.set(line.id, (dishes.get(line.id) ?? 0) + line.count)
    const list = [...dishes].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count)
    return { pot, count: list.reduce((sum, dish) => sum + dish.count, 0), dishes: list }
  })

/* ---------------- 하루 셈 ---------------- */

/** 지난 금요일(12월 11일) — by는 12시대 가운데 지금(12:24)까지 판 값 */
export const LAST_FRIDAY: { hour: number; amount: number; by?: number }[] = [
  { hour: 11, amount: 312000 },
  { hour: 12, amount: 812000, by: 446500 },
  { hour: 13, amount: 604000 },
  { hour: 14, amount: 214000 },
  { hour: 15, amount: 118500 },
  { hour: 16, amount: 132000 },
  { hour: 17, amount: 318000 },
  { hour: 18, amount: 486000 },
  { hour: 19, amount: 372500 },
  { hour: 20, amount: 96000 },
]

/** 오늘의 시간대별 매출 — 아직 오지 않은 시간은 null */
export const salesByHour = ({ orders, now }: { orders: readonly Order[]; now: number }) =>
  LAST_FRIDAY.map(({ hour }) => ({
    hour,
    amount: hour * 60 > now ? null : orders.filter((order) => Math.floor(order.at / 60) === hour).reduce((sum, order) => sum + amountOf(order), 0),
  }))

/** 같은 때까지 판 값 — 하루가 끝난 지난주와 점심의 오늘을 그대로 견주면 늘 진다 */
export const soldUntil = ({ hours, now }: { hours: typeof LAST_FRIDAY; now: number }) => hours.reduce((sum, { hour, amount, by }) => (hour * 60 + 60 <= now ? sum + amount : hour * 60 <= now ? sum + (by ?? 0) : sum), 0)

/* ---------------- 별실 ---------------- */

export type NoteId = 'highChair' | 'cake' | 'quiet' | 'twoChairs' | 'birthday'
export type Booking = {
  id: string
  room: RoomId
  day: string
  start: number
  end: number
  people: number
  guest: Text
  phone: string
  note?: NoteId
  /** done 나간 손님 · in 방에 있는 손님. 없으면 아직 */
  state?: 'done' | 'in'
  /** 방에서 시킨 주문 번호 */
  order?: number
  /** 전화를 걸어 본 때 — 안 온 손님에게만 */
  called?: number[]
}

/** 고를 수 있는 날 — 일요일은 쉰다 */
export const DAYS = ['2026-12-18', '2026-12-19', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']

type Row = [day: number, room: RoomId, from: number, to: number, people: number, ko: string, en: string, phone: string, more?: Pick<Booking, 'note' | 'state' | 'order' | 'called'>]
const ROWS: Row[] = [
  [18, 'window', 11, 12, 2, '장보람', 'Boram Jang', '3164', { state: 'done', order: 3 }],
  [18, 'window', 12, 13, 3, '이선우', 'Seonu Lee', '7205', { state: 'in', order: 29 }],
  [18, 'window', 15, 16, 2, '문하린', 'Harin Moon', '1938', { note: 'quiet' }],
  [18, 'window', 18, 20, 4, '곽도윤', 'Doyun Kwak', '5571'],
  [18, 'inner', 12, 14, 6, '박서진', 'Seojin Park', '8420', { state: 'in', order: 33 }],
  [18, 'inner', 17, 19, 8, '송민재', 'Minjae Song', '2096'],
  [18, 'attic', 12, 14, 10, '최윤호', 'Yunho Choi', '6613', { called: [minutesOf('12:11'), minutesOf('12:20')] }],
  [18, 'attic', 15, 17, 9, '남기쁨', 'Gippeum Nam', '4387', { note: 'cake' }],
  [19, 'window', 11, 12, 2, '유시온', 'Sion Yu', '9052'],
  [19, 'window', 14, 16, 3, '하태린', 'Taerin Ha', '3719', { note: 'highChair' }],
  [19, 'window', 17, 19, 4, '노은재', 'Eunjae Noh', '6248'],
  [19, 'inner', 11, 13, 7, '배주원', 'Juwon Bae', '1175', { note: 'twoChairs' }],
  [19, 'inner', 13, 15, 8, '민다솔', 'Dasol Min', '7830'],
  [19, 'inner', 18, 20, 6, '고은별', 'Eunbyeol Ko', '5406'],
  [19, 'attic', 12, 15, 12, '강로운', 'Roun Kang', '2961', { note: 'cake' }],
  [19, 'attic', 17, 20, 11, '신가온', 'Gaon Shin', '8347'],
  [21, 'window', 12, 13, 3, '안지호', 'Jiho An', '4029'],
  [21, 'inner', 12, 13, 5, '표한결', 'Hangyeol Pyo', '9318'],
  [21, 'inner', 18, 20, 7, '류세아', 'Sea Ryu', '1650'],
  [21, 'attic', 18, 20, 12, '전우빈', 'Ubin Jeon', '7742'],
  [22, 'window', 12, 14, 4, '구나은', 'Naeun Koo', '3583'],
  [22, 'window', 18, 19, 2, '차은성', 'Eunseong Cha', '6907'],
  [22, 'inner', 12, 14, 8, '백승아', 'Seunga Baek', '2214'],
  [22, 'attic', 12, 14, 9, '심유찬', 'Yuchan Shim', '8176'],
  [22, 'attic', 18, 20, 12, '여진서', 'Jinseo Yeo', '5039'],
  [23, 'window', 11, 13, 4, '탁이든', 'Ideun Tak', '9461'],
  [23, 'window', 17, 19, 3, '변소율', 'Soyul Byun', '1827'],
  [23, 'inner', 12, 14, 6, '함지원', 'Jiwon Ham', '7354'],
  [23, 'inner', 17, 20, 8, '마예준', 'Yejun Ma', '4690'],
  [23, 'attic', 17, 20, 12, '국수현', 'Suhyeon Kook', '3125', { note: 'cake' }],
  [24, 'window', 11, 13, 2, '정다온', 'Daon Jung', '6078'],
  [24, 'window', 13, 15, 4, '도하윤', 'Hayun Do', '8892'],
  [24, 'window', 17, 20, 4, '맹지율', 'Jiyul Maeng', '2543'],
  [24, 'inner', 12, 15, 8, '원서아', 'Seoa Won', '5916'],
  [24, 'inner', 17, 20, 7, '염태오', 'Taeo Yeom', '1402'],
  [24, 'attic', 11, 14, 12, '주아린', 'Arin Joo', '9735', { note: 'cake' }],
  [24, 'attic', 16, 20, 12, '방시우', 'Siu Bang', '4268'],
  [25, 'window', 12, 14, 4, '소유나', 'Yuna So', '7081'],
  [25, 'inner', 12, 14, 6, '길현서', 'Hyeonseo Gil', '3690', { note: 'highChair' }],
  [25, 'inner', 17, 19, 8, '석주하', 'Juha Seok', '8524'],
  [25, 'attic', 13, 16, 11, '편다인', 'Dain Pyeon', '1359'],
]

export const BOOKED: Booking[] = ROWS.map(([day, room, from, to, people, ko, en, phone, more]) => ({ id: `${day}-${room}-${from}`, day: `2026-12-${day}`, room, start: from * 60, end: to * 60, people, guest: { ko, en }, phone: `010-000-${phone}`, ...more }))

/** 전화와 문자로 들어와 아직 방을 잡지 못한 신청 — 가까운 날부터 */
export type Request = { id: string; via: 'text' | 'call'; at: number; day: string; start: number; end: number; people: number; guest: Text; phone: string; note?: NoteId }

export const REQUESTS: Request[] = [
  { id: 'r1', via: 'text', at: minutesOf('12:19'), day: '2026-12-18', start: minutesOf('14:00'), end: minutesOf('16:00'), people: 7, guest: { ko: '오가은', en: 'Gaeun Oh' }, phone: '010-000-2751', note: 'highChair' },
  { id: 'r2', via: 'call', at: minutesOf('11:52'), day: '2026-12-18', start: minutesOf('18:00'), end: minutesOf('20:00'), people: 11, guest: { ko: '서태경', en: 'Taegyeong Seo' }, phone: '010-000-9604' },
  { id: 'r3', via: 'text', at: minutesOf('12:07'), day: '2026-12-19', start: minutesOf('12:00'), end: minutesOf('14:00'), people: 4, guest: { ko: '황보라', en: 'Bora Hwang' }, phone: '010-000-3478', note: 'birthday' },
  { id: 'r4', via: 'text', at: minutesOf('10:41'), day: '2026-12-22', start: minutesOf('17:00'), end: minutesOf('19:00'), people: 10, guest: { ko: '임찬희', en: 'Chanhui Lim' }, phone: '010-000-5180' },
]

export const roomFee = ({ room, start, end }: Pick<Booking, 'room' | 'start' | 'end'>) => (ROOMS[room].hourly * (end - start)) / 60

const OPEN = minutesOf(CALENDAR.hours[0])
export const ROOM_CLOSE = minutesOf(CALENDAR.hours.at(-1)!) + CALENDAR.stepMinutes
export const ROOM_OPEN = OPEN

/** 그 방이 그때 비었나 — 나간 손님의 예약은 자리를 막지 않는다 */
export const roomFree = ({ room, day, start, end, bookings, from = -Infinity }: { room: RoomId; day: string; start: number; end: number; bookings: readonly Booking[]; from?: number }) =>
  start >= Math.max(OPEN, from) && end <= ROOM_CLOSE && !bookings.some((one) => one.room === room && one.day === day && one.state !== 'done' && one.start < end && start < one.end)

/** 권하는 자리 — 바라는 때에 비어 있는 방 가운데 가장 작은 방(큰 방은 큰 모임에 남긴다). 없으면 가장 가까운 다른 때. 들어갈 방이 없으면 null */
export const placeFor = ({ request, bookings, now = -Infinity }: { request: Pick<Request, 'day' | 'start' | 'end' | 'people'>; bookings: readonly Booking[]; now?: number }): { room: RoomId; start: number; exact: boolean } | null => {
  const need = request.end - request.start
  const rooms = ROOM_IDS.filter((room) => ROOMS[room].seats >= request.people)
  const from = request.day === TODAY ? now : -Infinity
  for (let off = 0; off <= ROOM_CLOSE - OPEN; off += 60)
    for (const start of off === 0 ? [request.start] : [request.start - off, request.start + off]) {
      const room = rooms.find((id) => roomFree({ room: id, day: request.day, start, end: start + need, bookings, from }))
      if (room) return { room, start, exact: off === 0 }
    }
  return null
}
