import { dayParts } from '@skills/screen-kit/assets/monthGrid'
import { timeSlots, type SlotRange } from '@skills/screen-kit/assets/slotRange'
import type { Lang } from '../../i18n'
import type { SiteSpotId } from '../../shared/sitePhotos'

/* 소비자용 웹 다섯 화면(가게 홈·메뉴 상세·별실 예약·예약 완료·생면 정기배송)의 사실.
 * 한 가게의 이야기라 값·주소·시간이 화면마다 달라지면 안 된다 — 두 화면 이상에 나오거나 계산에 쓰는 것은 모두 여기에 둔다.
 * 제목과 설명처럼 한 화면에만 나오는 글은 그 화면 파일의 COPY에 둔다.
 * 사진은 주소가 아니라 자리 이름(SITE_SPOTS)으로 가리킨다. 여러 줄 글은 줄마다 나눈 배열이고 siteShell의 <Lines>가 꺾는다. */

export type Text = Record<Lang, string>
export type TextLines = Record<Lang, string[]>

/** 9000 → "9,000원" · "₩9,000" */
export const price = ({ amount, lang }: { amount: number; lang: Lang }) => (lang === 'en' ? `₩${amount.toLocaleString('en-US')}` : `${amount.toLocaleString('ko-KR')}원`)

/** "닭칼국수" → "닭칼국수를", "감자전 3장" → "감자전 3장을" — 끝 글자에 받침이 있으면 을 */
export const withObject = (name: string) => {
  const last = name.charCodeAt(name.length - 1) - 0xac00
  return `${name}${last >= 0 && last <= 11171 && last % 28 > 0 ? '을' : '를'}`
}

/** 옵션에 붙는 추가 금액 — "+1,500원" */
export const addedPrice = ({ amount, lang }: { amount: number; lang: Lang }) => `+${price({ amount, lang })}`

/* ---------------- 가게 ---------------- */

export const SHOP = {
  name: { ko: '성수 국수집', en: 'Seongsu Noodle House' },
  branch: { ko: '성수점', en: 'Seongsu' },
  phone: '02-000-4870',
  address: { ko: '서울 성동구 연무장길 48, 1층', en: '48 Yeonmujang-gil 1F, Seoul' },
  walk: { ko: '성수역 3번 출구에서 걸어서 8분', en: '8 min walk from Seongsu Station, exit 3' },
  hours: { ko: '월–토 11:00–20:30', en: 'Mon–Sat 11:00–20:30' },
  closed: { ko: '일요일은 쉬어요', en: 'Closed on Sundays' },
  owner: { ko: '대표 한지우', en: 'Owner Jiwoo Han' },
  registration: { ko: '사업자등록번호 000-00-00000', en: 'Reg. no. 000-00-00000' },
} as const satisfies Record<string, Text | string>

/** 포장 주문을 받아 가는 때 — 고른 시간은 siteShell의 장바구니가 들고 있어 칩과 상세의 안내가 함께 바뀐다 */
export const PICKUP = {
  times: ['12:40', '13:00', '13:20', '13:40', '14:00', '14:20'],
  until: { ko: '포장 주문은 20:00까지 받아요', en: 'Pickup until 20:00' } as Text,
}

/** 받는 때에서 거꾸로 — "12:40"의 3분 앞은 "12:37" */
export const beforePickup = ({ time, minutes }: { time: string; minutes: number }) => {
  const [hour, minute] = time.split(':').map(Number)
  const at = hour * 60 + minute - minutes
  return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`
}

/** 머리의 칩 */
export const pickupChip = ({ time, lang }: { time: string; lang: Lang }) => (lang === 'en' ? `Pickup ${time}` : `오늘 ${time} 픽업`)

/** 메뉴 상세의 담기 버튼 아래 */
export const pickupNote = ({ time, lang }: { time: string; lang: Lang }) => (lang === 'en' ? `Pick up at the Seongsu shop today at ${time}` : `성수점에서 오늘 ${time}에 받아요`)

/* ---------------- 화면과 주소 ----------------
 * 주소는 실제 사이트처럼 적고, 데모에서는 siteShell이 가로채 같은 쪽의 그 화면으로 옮긴다. 여기에 없는 주소는 제자리에 있다 */

export type SiteScreenId = 'store' | 'dish' | 'room' | 'booked' | 'subscribe'

export const PATH = {
  store: '/',
  /** 홈 화면의 매장 구역 */
  shop: '/#store',
  dish: '/menu/kal',
  room: '/rooms',
  booked: '/bookings/0109-1842',
  subscribe: '/subscribe',
  cart: '/cart',
  orders: '/orders',
  delivery: '/orders/delivery',
  directions: '/directions',
} as const

/** 주소 → 이 데모에 있는 화면 */
export const SCREEN_AT: Record<string, SiteScreenId | undefined> = {
  [PATH.store]: 'store',
  [PATH.dish]: 'dish',
  [PATH.room]: 'room',
  [PATH.booked]: 'booked',
  [PATH.subscribe]: 'subscribe',
}

export type SiteSection = 'menu' | 'rooms' | 'subscribe' | 'shop'

/** 머리의 메뉴 줄 — 다섯 화면이 같다 */
export const NAV: { id: SiteSection; label: Text; href: string }[] = [
  { id: 'menu', label: { ko: '메뉴', en: 'Menu' }, href: PATH.store },
  { id: 'rooms', label: { ko: '별실 예약', en: 'Rooms' }, href: PATH.room },
  { id: 'subscribe', label: { ko: '생면 정기배송', en: 'Delivery' }, href: PATH.subscribe },
  { id: 'shop', label: { ko: '매장 안내', en: 'Visit us' }, href: PATH.shop },
]

type FootColumn = { title: Text; links: { label: Text; href: string }[] }

const LINK = {
  menu: { label: { ko: '메뉴', en: 'Menu' }, href: PATH.store },
  orders: { label: { ko: '주문 내역', en: 'My orders' }, href: PATH.orders },
  catering: { label: { ko: '단체 포장', en: 'Group orders' }, href: '/group-orders' },
  rooms: { label: { ko: '별실 예약', en: 'Private rooms' }, href: PATH.room },
  booking: { label: { ko: '예약 확인', en: 'My booking' }, href: PATH.booked },
  subscribe: { label: { ko: '생면 정기배송', en: 'Noodle delivery' }, href: PATH.subscribe },
  directions: { label: { ko: '오시는 길', en: 'Directions' }, href: PATH.directions },
  origin: { label: { ko: '원산지 표시', en: 'Ingredient origins' }, href: '/origins' },
  allergy: { label: { ko: '알레르기 정보', en: 'Allergens' }, href: '/allergens' },
  refund: { label: { ko: '취소와 환불', en: 'Refund policy' }, href: '/refunds' },
} satisfies Record<string, { label: Text; href: string }>

/** 예약 화면의 머리 오른쪽 글자 링크이기도 하다 */
export const BOOKING_LINK = LINK.booking

/** order — 홈·상세·정기배송, booking — 별실 예약·예약 완료 */
export const FOOT: Record<'order' | 'booking', { note: Text; columns: FootColumn[] }> = {
  order: {
    note: { ko: '별실 예약과 단체 포장은 전화로도 받아요', en: 'You can book rooms and group orders by phone' },
    columns: [
      { title: { ko: '주문', en: 'Order' }, links: [LINK.menu, LINK.orders, LINK.catering] },
      { title: { ko: '매장', en: 'Shop' }, links: [LINK.rooms, LINK.subscribe, LINK.directions] },
      { title: { ko: '안내', en: 'Help' }, links: [LINK.origin, LINK.allergy, LINK.refund] },
    ],
  },
  booking: {
    note: { ko: '월–토 11:00–20:30, 일요일 쉬어요', en: 'Mon–Sat 11:00–20:30, closed on Sundays' },
    columns: [
      { title: { ko: '예약', en: 'Bookings' }, links: [LINK.rooms, LINK.booking, LINK.refund] },
      { title: { ko: '매장', en: 'Shop' }, links: [LINK.menu, LINK.subscribe, LINK.directions] },
    ],
  },
}

/** 홈의 큰 이름 바닥글 — 머리의 메뉴 줄에 있는 곳은 다시 적지 않는다 */
export const END_LINKS = [LINK.orders, LINK.booking, LINK.catering, LINK.directions, LINK.origin, LINK.allergy, LINK.refund]

export const POLICIES: { label: Text; href: string; strong?: boolean }[] = [
  { label: { ko: '이용약관', en: 'Terms' }, href: '/terms' },
  { label: { ko: '개인정보처리방침', en: 'Privacy policy' }, href: '/privacy', strong: true },
]

/* ---------------- 메뉴 ---------------- */

/** 이 가게의 생각 하나 — 주문이 들어오면 그때 삶는다. 메뉴를 나누는 것도, 받는 때를 정하는 것도 이 시간이다.
 * label은 낭독과 상세의 분류 이름, work는 포장 시간표의 말이다. dishes의 첫째가 메뉴판의 큰 사진이다(다 팔린 것은 앞에 두지 않는다).
 * 3분의 첫째는 첫 화면이 담아 둔 잔치국수다 — 첫 화면과 메뉴판의 주인공이 다르면 무엇을 파는 집인지 흐려진다 */
export type BoilMinutes = 3 | 6 | 8

export const BOIL: { minutes: BoilMinutes; label: Text; work: Text; dishes: string[] }[] = [
  { minutes: 3, label: { ko: '3분 삶는 국수', en: 'Noodles, 3 minutes' }, work: { ko: '잔치국수와 비빔국수를 넣어요', en: 'Feast and spicy noodles go in' }, dishes: ['janchi', 'bibim', 'dongchi'] },
  { minutes: 6, label: { ko: '6분 삶는 칼국수', en: 'Knife-cut noodles, 6 minutes' }, work: { ko: '칼국수를 넣어요', en: 'Knife-cut noodles go in' }, dishes: ['kal', 'bajirak', 'haemul'] },
  { minutes: 8, label: { ko: '8분 삶는 만두', en: 'Dumplings, 8 minutes' }, work: { ko: '손만두를 넣어요', en: 'Dumplings go in' }, dishes: ['mandu'] },
]

/** 삶지 않고 부치는 것 — 시간으로 나누지 않는다 */
export const PAN = { label: { ko: '부쳐서 내는 전', en: 'From the pan' } as Text, dishes: ['gamja', 'kimchi'] }

export const boilOf = (id: string) => BOIL.find(({ dishes }) => dishes.includes(id))

export type SiteDish = {
  id: string
  name: Text
  /** 매장과 포장의 값 */
  amount: number
  /** 포장 주문에만 붙는 행사 값 — 별실에서 먹는 값은 amount 그대로다 */
  sale?: number
  spot: SiteSpotId
  note?: Text
  soldOut?: Text
}

export const MENU: SiteDish[] = [
  { id: 'kal', name: { ko: '닭칼국수', en: 'Chicken knife-cut noodles' }, amount: 9000, spot: 'menuKal' },
  { id: 'bajirak', name: { ko: '바지락칼국수', en: 'Clam knife-cut noodles' }, amount: 9500, spot: 'menuBajirak' },
  {
    id: 'bibim',
    name: { ko: '비빔국수', en: 'Spicy mixed noodles' },
    amount: 9000,
    sale: 7200,
   
    spot: 'menuBibim',
    note: { ko: '직접 담근 고추장에 비비고 열무김치와 오이채를 올려요', en: 'Tossed in our own chili paste, with young radish kimchi and cucumber' },
  },
  { id: 'janchi', name: { ko: '잔치국수', en: 'Feast noodles' }, amount: 7000, spot: 'menuJanchi' },
  { id: 'mandu', name: { ko: '손만두 6개', en: 'Handmade dumplings, 6\u00a0pcs' }, amount: 7500, spot: 'menuMandu' },
  { id: 'gamja', name: { ko: '감자전 3장', en: 'Potato pancakes, 3\u00a0pcs' }, amount: 9000, spot: 'menuGamja' },
  { id: 'dongchi', name: { ko: '냉국수', en: 'Chilled broth noodles' }, amount: 8500, spot: 'menuDongchi' },
  { id: 'kimchi', name: { ko: '김치전', en: 'Kimchi pancake' }, amount: 9000, spot: 'menuKimchi' },
  { id: 'haemul', name: { ko: '해물칼국수', en: 'Seafood knife-cut noodles' }, amount: 10500, spot: 'menuHaemul', soldOut: { ko: '오늘은 다 팔렸어요', en: 'Sold out today' } },
]

export const dishOf = (id: string) => MENU.find((dish) => dish.id === id) ?? MENU[0]

/** 손님이 포장으로 낼 값 */
export const payFor = (dish: SiteDish) => dish.sale ?? dish.amount

export const dishPath = (id: string) => `/menu/${id}`

/** 들어왔을 때 담겨 있는 것 — 닭칼국수와 잔치국수 한 그릇씩(16,000원) */
export const CART_START = [dishOf('kal'), dishOf('janchi')].map((dish) => ({ amount: payFor(dish), quantity: 1 }))

/* ---------------- 메뉴 상세 — 닭칼국수 ---------------- */

export const DISH = {
  ...dishOf('kal'),
  max: 20,
  groups: [
    {
      name: 'pack',
      legend: { ko: '포장 방법', en: 'Packing' },
      options: [
        { value: 'apart', label: { ko: '따로 담기', en: 'Packed apart' } },
        { value: 'mixed', label: { ko: '말아서 담기', en: 'In the broth' } },
      ],
    },
    {
      name: 'size',
      legend: { ko: '면 양', en: 'Portion' },
      options: [
        { value: 'regular', label: { ko: '보통', en: 'Regular' }, weight: '600g' },
        { value: 'large', label: { ko: '곱빼기', en: 'Large' }, weight: '850g', amount: 1500 },
      ],
    },
  ] as { name: 'pack' | 'size'; legend: Text; options: { value: string; label: Text; weight?: string; amount?: number }[] }[],
  extras: [
    { value: 'chicken', label: { ko: '닭고기 더', en: 'Extra chicken' }, amount: 2000 },
    { value: 'laver', label: { ko: '김가루 더', en: 'Extra seaweed flakes' }, amount: 500 },
    { value: 'mandu', label: { ko: '손만두 2개', en: 'Handmade dumplings, 2\u00a0pcs' }, amount: 2500 },
  ],
  defaultExtras: ['chicken'],
}

/* ---------------- 별실 ---------------- */

export type RoomId = 'window' | 'inner' | 'attic'
/** 방의 사실 앞에 서는 선 아이콘 */
export type RoomIcon = 'users' | 'bench' | 'chair' | 'baby' | 'clock'

export type SiteRoom = {
  name: Text
  seats: number
  hourly: number
  lead: TextLines
  /** 다른 방 칸의 한 줄 */
  card: Text
  facts: { icon: RoomIcon; title: Text; note: Text }[]
  /** 다섯 장 — 큰 사진, 작은 사진 둘, 모두 보기에서만 나오는 둘 */
  photos: SiteSpotId[]
  /** 예약 완료 화면의 사진 */
  booked: SiteSpotId
}

const BY_THE_HOUR = { icon: 'clock', title: { ko: '1시간부터 4시간까지', en: '1 to 4 hours' }, note: { ko: '한 시간 단위로 빌려요', en: 'Booked by the hour' } } as const
const ASK_FIRST = { ko: '미리 말씀해 주세요', en: 'Let us know in advance' }

export const ROOM_IDS: RoomId[] = ['window', 'inner', 'attic']

export const ROOMS: Record<RoomId, SiteRoom> = {
  window: {
    name: { ko: '창가방', en: 'Window Room' },
    seats: 4,
    hourly: 10000,
    lead: {
      ko: ['가게 맨 앞에 있는 작은 방이에요. 낮에는 식탁까지 볕이 들고,', '문을 닫으면 홀 소리가 거의 들리지 않아요.'],
      en: ['A small room at the very front of the shop. Sunlight reaches the table by day,', 'and with the door closed you hardly hear the dining hall.'],
    },
    card: { ko: '낮에 볕이 드는 작은 방이에요.', en: 'A small room that gets the sun by day.' },
    facts: [
      { icon: 'users', title: { ko: '4명까지', en: 'Up to 4 people' }, note: { ko: '식탁 하나에 앉아요', en: 'Around one table' } },
      { icon: 'bench', title: { ko: '창가 긴 의자', en: 'Bench by the window' }, note: { ko: '맞은편은 의자 두 개예요', en: 'Two chairs across from it' } },
      { icon: 'baby', title: { ko: '아기 의자 하나', en: 'One high chair' }, note: ASK_FIRST },
      BY_THE_HOUR,
    ],
    photos: ['windowA', 'windowB', 'windowC', 'windowD', 'roomMeal'],
    booked: 'bookedWindow',
  },
  inner: {
    name: { ko: '안쪽방', en: 'Inner Room' },
    seats: 8,
    hourly: 20000,
    lead: {
      ko: ['홀을 지나 맨 안쪽에 있어요. 한지를 바른 창이라 낮에도 빛이 부드럽고,', '여덟 분이 한 식탁에서 드실 수 있어요.'],
      en: ['At the far end, past the dining hall. Paper-screen windows keep the light soft all day,', 'and eight people can eat at one table.'],
    },
    card: { ko: '한지 창 옆 긴 식탁에 마주 앉아요.', en: 'A long table beside a paper-screen window.' },
    facts: [
      { icon: 'users', title: { ko: '8명까지', en: 'Up to 8 people' }, note: { ko: '긴 식탁 하나에 앉아요', en: 'Around one long table' } },
      { icon: 'bench', title: { ko: '벽 쪽 긴 의자', en: 'Bench along the wall' }, note: { ko: '맞은편은 의자 네 개예요', en: 'Four chairs across from it' } },
      { icon: 'baby', title: { ko: '아기 의자 두 개', en: 'Two high chairs' }, note: ASK_FIRST },
      BY_THE_HOUR,
    ],
    photos: ['innerA', 'innerB', 'innerC', 'innerD', 'roomMeal'],
    booked: 'bookedInner',
  },
  attic: {
    name: { ko: '다락방', en: 'Attic Room' },
    seats: 12,
    hourly: 30000,
    lead: {
      ko: ['홀에서 계단으로 올라가는 방이에요. 천장 창으로 하늘이 보이고,', '긴 식탁 하나에 열두 분까지 둘러앉아요.'],
      en: ['Up the stairs from the dining hall. You can see the sky through the roof window,', 'and up to twelve people sit around one long table.'],
    },
    card: { ko: '천장 창으로 하늘이 보이는 위층 방이에요.', en: 'An upstairs room with a view of the sky.' },
    facts: [
      { icon: 'users', title: { ko: '12명까지', en: 'Up to 12 people' }, note: { ko: '긴 식탁 하나에 앉아요', en: 'Around one long table' } },
      { icon: 'chair', title: { ko: '의자 열두 개', en: 'Twelve chairs' }, note: { ko: '양쪽에 여섯 개씩 있어요', en: 'Six on each side' } },
      { icon: 'baby', title: { ko: '아기 의자 두 개', en: 'Two high chairs' }, note: ASK_FIRST },
      BY_THE_HOUR,
    ],
    photos: ['atticA', 'atticB', 'atticC', 'atticD', 'roomMeal'],
    booked: 'bookedAttic',
  },
}

/** 별실에서 주문하는 메뉴 — 홀과 같은 값이라 포장 행사 값(sale)을 쓰지 않는다 */
export const ROOM_MEALS = ['kal', 'janchi', 'bibim', 'mandu', 'gamja'].map(dishOf)

/** 이미 찬 날 */
const FULL_DAYS = ['2026-12-31', '2027-01-02', '2027-01-15', '2027-01-16', '2027-01-23', '2027-02-06']
/** 일요일 말고 쉬는 날 */
const DAYS_OFF = ['2027-01-01']
const HOURS = timeSlots({ from: '11:00', to: '20:00', stepMinutes: 60 })

/** 날짜는 모두 'YYYY-MM-DD'. isClosed·isFull은 RoomDays에 그대로 넘긴다 */
export const CALENDAR = {
  today: '2026-12-26',
  min: '2026-12-26',
  max: '2027-02-28',
  hours: HOURS,
  stepMinutes: 60,
  /** 네 칸 = 네 시간 */
  maxSlots: 4,
  isClosed: ({ date, weekday }: { date: string; weekday: number }) => weekday === 0 || DAYS_OFF.includes(date),
  isFull: ({ date }: { date: string }) => FULL_DAYS.includes(date),
  /** 고를 수 없는 칸 — 날마다 두 칸이 예약돼 있고, 견본 날(1월 9일)은 12시와 13시다. 오늘은 이미 지난 시간(12:40 이전에 시작하는 칸)도 막는다 */
  takenOn: (date: string): ReadonlySet<number> => {
    const { month, day } = dayParts(date)
    if (date === BOOKING.date) return new Set([1, 2])
    const start = (day * 7 + (month - 1) * 3) % HOURS.length
    const booked = [start, (start + 1) % HOURS.length]
    const past = date === CALENDAR.today ? HOURS.flatMap((hour, index) => (hour < PICKUP.times[0] ? [index] : [])) : []
    return new Set([...booked, ...past])
  },
}

/** 견본 예약 — 예약 화면의 처음 값이자 예약 완료 화면이 보이는 예약이다 */
export const BOOKING: { room: RoomId; date: string; range: NonNullable<SlotRange>; from: string; to: string; people: number; code: string; guest: Text; guestPhone: string; total: number } = {
  room: 'window',
  date: '2027-01-09',
  // 18:00–20:00 — 칸 번호(0 = 11:00)
  range: { start: 7, end: 8 },
  from: '18:00',
  to: '20:00',
  people: 4,
  code: '0109-1842',
  guest: { ko: '김민서', en: 'Minseo Kim' },
  guestPhone: '010-000-4821',
  total: 20000,
}

/** 이용 안내 — 두 화면이 같은 약속을 적는다 */
export const ROOM_RULES = {
  cancel: { ko: '전날 20:00까지 무료예요. 그 뒤에는 이용료의 절반을 받아요.', en: 'Free until 20:00 the day before. After that we charge half the room fee.' },
  /** 견본 예약의 무료 취소 마감 */
  cancelBooked: { ko: '1월 8일 20:00까지 무료예요.', en: 'Free until 20:00 on Jan 8.' },
  late: { ko: '20분까지 방을 비워 둬요. 더 늦으시면 전화 주세요.', en: 'We hold the room for 20 minutes. Call us if you need longer.' },
  lateBooked: { ko: '20분까지 방을 비워 둬요.', en: 'We hold the room for 20 minutes.' },
  food: { ko: '케이크는 가져오셔도 돼요. 술과 다른 음식은 안 돼요.', en: 'You may bring a cake. Please do not bring alcohol or other food.' },
  pay: { ko: '이용료는 식사하고 나가실 때 함께 내요.', en: 'Pay the room fee with your meal on the way out.' },
  parking: { ko: '매장에는 댈 곳이 없어요.', en: 'There is no parking at the shop.' },
} as const satisfies Record<string, Text>

/** 오시는 길 — 역에서 가게까지 */
export const WAY: TextLines = {
  ko: ['성수역 3번 출구로 나와 큰길을 따라 내려오다가', '연무장길에서 왼쪽으로 꺾으면 보여요. 8분쯤 걸려요.'],
  en: ['Take exit 3 of Seongsu Station and walk down the main road,', 'then turn left onto Yeonmujang-gil. It takes about 8 minutes.'],
}

/* ---------------- 생면 정기배송 ---------------- */

export const SETS = [
  { value: 'two', label: { ko: '2인 세트', en: 'Set for two' }, people: 2, amount: 14900 },
  { value: 'four', label: { ko: '4인 세트', en: 'Set for four' }, people: 4, amount: 26900 },
]

/** 매주 고르는 국수 셋 — pick은 신청 칸의 큰 그림(그 국수의 봉지), thumb는 고르는 작은 사진 자리. 삶는 시간은 boilOf가 안다 */
export const WEEKLY: { value: 'janchi' | 'bibim' | 'kal'; name: Text; pick: SiteSpotId; thumb: SiteSpotId }[] = [
  { value: 'janchi', name: { ko: '잔치국수', en: 'Feast noodles' }, pick: 'pickJanchi', thumb: 'thumbJanchi' },
  { value: 'bibim', name: { ko: '비빔국수', en: 'Spicy mixed noodles' }, pick: 'pickBibim', thumb: 'thumbBibim' },
  { value: 'kal', name: { ko: '칼국수', en: 'Knife-cut noodles' }, pick: 'pickKal', thumb: 'thumbKal' },
]

/** 받는 요일과 첫 배송 — 금요일은 새해 첫날을 쉬어 1월 8일이 처음이다 */
export const ARRIVALS = [
  { value: 'tue', label: { ko: '화요일 새벽', en: 'Tuesday, before dawn' }, first: { ko: '12월 29일 화요일 새벽', en: 'Tue, Dec 29, before dawn' } },
  { value: 'fri', label: { ko: '금요일 새벽', en: 'Friday, before dawn' }, first: { ko: '1월 8일 금요일 새벽', en: 'Fri, Jan 8, before dawn' } },
]

/** 받는 요일 */
export const WEEK = {
  days: [
    { id: 'mon', label: { ko: '월', en: 'Mon' }, full: { ko: '월요일', en: 'Monday' } },
    { id: 'tue', label: { ko: '화', en: 'Tue' }, full: { ko: '화요일', en: 'Tuesday' } },
    { id: 'wed', label: { ko: '수', en: 'Wed' }, full: { ko: '수요일', en: 'Wednesday' } },
    { id: 'thu', label: { ko: '목', en: 'Thu' }, full: { ko: '목요일', en: 'Thursday' } },
    { id: 'fri', label: { ko: '금', en: 'Fri' }, full: { ko: '금요일', en: 'Friday' } },
    { id: 'sat', label: { ko: '토', en: 'Sat' }, full: { ko: '토요일', en: 'Saturday' } },
    { id: 'sun', label: { ko: '일', en: 'Sun' }, full: { ko: '일요일', en: 'Sunday' } },
  ] as { id: string; label: Text; full: Text }[],
  arrive: ['tue', 'fri'],
}

const DAY_MS = 86_400_000
const dayAt = (date: string) => Date.parse(`${date}T00:00:00Z`)
const dateAt = (at: number) => new Date(at).toISOString().slice(0, 10)
/** WEEK.days의 차례(월요일부터) */
const weekIdAt = (at: number) => WEEK.days[(new Date(at).getUTCDay() + 6) % 7]!.id

/** 이번에 오는 그 요일에 신청하면 받는 날 — 마감이 전날 저녁 8시라 받는 날에 신청하면 그다음 배송이다.
 * day는 달력의 배송 요일, off는 그날이 쉬는 날일 때의 날짜, date는 실제로 받는 날이다 */
export const deliveryAfter = (id: string): { day: string; off?: string; date: string } => {
  const today = dayAt(CALENDAR.today)
  const order = [0, 1, 2, 3, 4, 5, 6].map((days) => today + days * DAY_MS).find((at) => weekIdAt(at) === id) ?? today
  const runs = Array.from({ length: 21 }, (_, days) => order + (days + 1) * DAY_MS).filter((at) => WEEK.arrive.includes(weekIdAt(at)))
  const [first] = runs
  const open = runs.find((at) => !DAYS_OFF.includes(dateAt(at))) ?? first!
  return { day: weekIdAt(first!), ...(open !== first && { off: dateAt(first!) }), date: dateAt(open) }
}

export const weekDay = (id: string) => WEEK.days.find((day) => day.id === id) ?? WEEK.days[0]!

/** 상자 하나(2인 세트)에 담기는 것 */
export const BOX: { id: string; name: Text; value: Text; say: Text; spot: SiteSpotId }[] = [
  {
    id: 'noodles',
    name: { ko: '생면', en: 'Fresh noodles' },
    value: { ko: '150g 2봉', en: '2 packs, 150 g' },
    say: { ko: '밤에 뽑아 바로 담아요. 냉장고에서 4일 두고 먹어요.', en: 'Cut at night and packed right away. They keep 4 days in the fridge.' },
    spot: 'boxNoodles',
  },
  {
    id: 'broth',
    name: { ko: '멸치 육수', en: 'Anchovy broth' },
    value: { ko: '400ml 2봉', en: '2 packs, 400 ml' },
    say: { ko: '아침마다 멸치와 다시마로 내요. 비빔국수에는 육수 대신 양념장을 담아요.', en: 'Made each morning from anchovy and kelp. Spicy mixed noodles come with sauce instead.' },
    spot: 'boxBroth',
  },
  {
    id: 'toppings',
    name: { ko: '고명', en: 'Toppings' },
    value: { ko: '2봉', en: '2 packs' },
    say: { ko: '달걀지단, 애호박, 김을 1인분씩 담아요.', en: 'Egg ribbons, zucchini and seaweed, packed one serving at a time.' },
    spot: 'boxTopping',
  },
]

/** 집에서 삶는 순서 — mark는 냄비에 면을 넣은 뒤로 흐른 시간이고, 마지막이 BOIL의 3분이다 */
export const COOK: { mark: string; time: string; note: Text }[] = [
  { mark: '0:00', time: 'PT0M', note: { ko: '물이 끓으면 면을 풀어 넣어요', en: 'Loosen the noodles into boiling water' } },
  { mark: '1:00', time: 'PT1M', note: { ko: '다른 냄비에 육수를 데워요', en: 'Warm the broth in another pot' } },
  { mark: '3:00', time: 'PT3M', note: { ko: '면을 건져 육수를 붓고 고명을 올려요', en: 'Lift them out, add the broth and toppings' } },
]

/** 순서가 달라지는 셋 */
export const COOK_OTHER: { label: Text; value: Text }[] = [
  { label: { ko: '칼국수', en: 'Knife-cut noodles' }, value: { ko: '6:00에 건져요', en: 'Lift out at 6:00' } },
  { label: { ko: '비빔국수', en: 'Spicy mixed noodles' }, value: { ko: '육수 대신 양념장에 비벼요', en: 'Toss in the sauce instead' } },
  { label: { ko: '얼린 면', en: 'From frozen' }, value: { ko: '언 채로 1분 더 삶아요', en: 'One minute longer' } },
]

export const DELIVERY = {
  /** 홈의 세트 한 줄과 정기배송 화면이 같은 말을 쓴다 */
  cadence: { ko: '주 1회, 화요일이나 금요일', en: 'Weekly, on Tuesday or Friday' },
  /** 공지 띠 — webOnly는 넓은 화면에서만 앞에 붙는다 */
  noticeWeb: { ko: '1월 1일 금요일은 배송을 쉬어요.', en: 'No delivery on Friday, Jan 1.' },
  notice: { ko: '새해 첫 배송은 1월 5일 화요일이에요.', en: 'The first delivery of the year is Tuesday, Jan 5.' },
  phone: { ko: '정기배송 문의는 월–토 11:00–20:30에 받아요', en: 'Delivery questions: Mon–Sat 11:00–20:30' },
  fee: { ko: '무료', en: 'Free' },
  skip: { ko: '그 주 배송과 결제를 함께 쉬고, 다음 주부터 다시 받아요.', en: 'We pause that week’s delivery and payment, and start again the week after.' },
  stop: { ko: '내 정기배송에서 언제든 해지할 수 있고 위약금은 없어요.', en: 'Cancel any time from My delivery. There is no fee.' },
} as const satisfies Record<string, Text>

export const DELIVERY_FAQ: { question: Text; answer: Text }[] = [
  { question: { ko: '집을 비우는 주에는 어떻게 하나요?', en: 'What if I’m away for a week?' }, answer: DELIVERY.skip },
  { question: { ko: '언제든 그만둘 수 있나요?', en: 'Can I stop any time?' }, answer: DELIVERY.stop },
  {
    question: { ko: '어디까지 배송하나요?', en: 'Where do you deliver?' },
    answer: { ko: '서울 전 지역과 성남, 하남, 구리까지 새벽에 가져다 드려요. 다른 지역은 아직 준비하고 있어요.', en: 'All of Seoul, plus Seongnam, Hanam and Guri, before dawn. We are still working on other areas.' },
  },
  { question: { ko: '배송비가 있나요?', en: 'Is there a delivery fee?' }, answer: { ko: '없어요. 세트 값에 들어 있어요.', en: 'No. It is included in the price of the set.' } },
  {
    question: { ko: '4일 안에 못 먹으면 어떻게 하나요?', en: 'What if I can’t eat them within 4 days?' },
    answer: { ko: '봉지째 얼리면 한 달까지 괜찮아요. 녹이지 말고 언 채로 1분 더 삶으세요.', en: 'Freeze them in the pack for up to a month. Cook from frozen, one minute longer.' },
  },
]
