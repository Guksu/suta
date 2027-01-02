import { tablePiece } from '../../shared/tableArt'

/* 긴 상 — 120m 상 하나에 국숫집 열두 곳이 나란히 앉는 이틀. 화면 예시를 위해 지어낸 행사다. 언어와 무관한 값만 둔다 */

export const SHOP_IDS = ['alley', 'pepper', 'tide', 'field', 'bean', 'fold', 'perilla', 'ice', 'corn', 'red', 'black', 'island'] as const
export type ShopId = (typeof SHOP_IDS)[number]

export const SHOPS = SHOP_IDS.map((id, index) => ({ id, from: index * 10, src: tablePiece(index) }))

const at = (date: string, time: string) => new Date(`2027-10-${date}T${time}:00+09:00`)

/** 상을 차리는 때 — 하루 네 번, 이틀 */
const SITTINGS = [
  ['11:30', '12:45'],
  ['13:15', '14:30'],
  ['17:00', '18:15'],
  ['18:45', '20:00'],
] as const

export const DAYS = ['16', '17'] as const
export type DayId = (typeof DAYS)[number]

export const SLOTS = DAYS.flatMap((day) => SITTINGS.map(([from, to]) => ({ id: `${day}-${from}`, day, from, to, starts: at(day, from), ends: at(day, to) })))

export const SEATS_PER_SHOP = 20

/** 가게 자리 앞에 남은 수 — 차례는 SLOTS와 같다(토 넷, 일 넷) */
const LEFT: Record<ShopId, number[]> = {
  alley: [6, 0, 2, 9, 11, 4, 8, 14],
  pepper: [3, 0, 0, 5, 7, 2, 6, 12],
  tide: [0, 0, 3, 8, 4, 0, 5, 11],
  field: [7, 2, 4, 12, 9, 6, 10, 15],
  bean: [8, 5, 9, 13, 12, 7, 11, 16],
  fold: [0, 0, 0, 4, 2, 0, 3, 9],
  perilla: [9, 3, 5, 11, 13, 8, 9, 14],
  ice: [2, 0, 6, 10, 6, 1, 7, 13],
  corn: [11, 6, 8, 14, 14, 9, 12, 17],
  red: [10, 4, 2, 7, 12, 6, 4, 10],
  black: [8, 2, 5, 9, 10, 5, 8, 15],
  island: [4, 0, 0, 3, 5, 0, 2, 8],
}

export const leftAt = ({ shop, slot }: { shop: ShopId; slot: string }) => LEFT[shop][SLOTS.findIndex(({ id }) => id === slot)]
export const TOTAL_SEATS = SHOP_IDS.length * SEATS_PER_SHOP * SLOTS.length
export const leftInAll = () => SHOP_IDS.reduce((sum, id) => sum + LEFT[id].reduce((a, b) => a + b, 0), 0)
export const leftInSlot = (slot: string) => SHOP_IDS.reduce((sum, shop) => sum + leftAt({ shop, slot }), 0)

export const PRICE = { adult: 18_000, child: 9_000 }

/** 표를 여는 때와 행사의 처음과 끝 */
export const SPAN = {
  opens: at('01', '00:00'),
  starts: SLOTS[0].starts,
  ends: SLOTS[SLOTS.length - 1].ends,
  days: DAYS.map((day) => ({ starts: at(day, SITTINGS[0][0]), ends: at(day, SITTINGS[SITTINGS.length - 1][1]) })),
}

/** 데모에서 바꿔 보는 세 때 */
export const MOMENTS = { selling: at('05', '10:00'), running: at('16', '13:40'), over: new Date('2027-11-02T10:00:00+09:00') }
export type Moment = keyof typeof MOMENTS

/** 상 옆 세 자리에서 여는 것 — 시각이 서로 어긋나 있어 걸어서 옮겨 다닐 수 있다 */
export const SPOTS = [
  { id: 'head', at: 0, sessions: { '16': [['knead', '12:50', '13:15'], ['clams', '14:35', '15:00'], ['tear', '18:20', '18:40']], '17': [['knead', '12:50', '13:15'], ['knife', '14:40', '15:20']] } },
  { id: 'waist', at: 60, sessions: { '16': [['kimchi', '12:45', '13:25'], ['race', '15:10', '15:40'], ['broth', '16:05', '16:45']], '17': [['kimchi', '12:45', '13:25'], ['race', '15:30', '16:00']] } },
  { id: 'tail', at: 120, sessions: { '16': [['press', '13:20', '14:10'], ['beans', '15:45', '16:25']], '17': [['press', '13:20', '14:10'], ['clear', '20:10', '20:40']] } },
] as const
export type SpotId = (typeof SPOTS)[number]['id']
export type SessionId = (typeof SPOTS)[number]['sessions'][DayId][number][0]

export const timeOf = at

/** 행사장의 점 — 상과 같은 120m 위의 자리 */
export const WAY = [0, 34, 62, 88, 120] as const
