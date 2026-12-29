import type { Lang } from '../../../i18n'
import type { Text } from '../siteData'

/* 소프트웨어 소개("소반장부")의 자료 — 성수 국수집이 2026년 11월 16일부터 12월까지 받은 명세서. 화면의 숫자는 모두 여기서 셈한다.
 * 가계부 화면(LedgerScreen)과 같은 가게의 같은 달이다. 그쪽의 "청과 도매 178,000원"은 여기 명세서 두 장을 모아 보낸 돈이라 합이 맞는다(PAID, 테스트가 지킨다) */

export type VendorId = 'sungho' | 'daewon' | 'hanbat' | 'namhae' | 'pureun'
type UnitId = 'dan' | 'mang' | 'gae' | 'kg' | 'bong' | 'box' | 'tong' | 'po'

/** 거래처마다 종이가 다르게 생겼다 — 손으로 쓴 양식 · 도트 프린터 · 계산대 영수증 */
export const VENDORS: Record<VendorId, { name: Text; paper: 'hand' | 'dot' | 'receipt'; seal?: Text; place?: Text }> = {
  sungho: { name: { ko: '성호청과', en: 'Sungho Produce' }, paper: 'hand', seal: { ko: '성호\n청과', en: 'SP' }, place: { ko: '중앙시장 나동 14호', en: 'Jungang Market, B-14' } },
  daewon: { name: { ko: '대원축산', en: 'Daewon Meats' }, paper: 'dot' },
  hanbat: { name: { ko: '한밭제분', en: 'Hanbat Flour' }, paper: 'dot' },
  namhae: { name: { ko: '남해건어물', en: 'Namhae Seafood' }, paper: 'hand', seal: { ko: '남해\n건어', en: 'NS' }, place: { ko: '중앙시장 가동 3호', en: 'Jungang Market, A-3' } },
  pureun: { name: { ko: '푸른식자재', en: 'Pureun Foods' }, paper: 'receipt' },
}

/** pen은 좁은 칸에 손으로 적는 줄임, one은 "대파 한 단"의 뒤쪽 */
export const UNITS: Record<UnitId, { pen: Text; one: string }> = {
  dan: { pen: { ko: '단', en: 'bch' }, one: '한 단' },
  mang: { pen: { ko: '망', en: 'bag' }, one: '한 망' },
  gae: { pen: { ko: '개', en: 'ea' }, one: '한 개' },
  kg: { pen: { ko: 'kg', en: 'kg' }, one: '1kg' },
  bong: { pen: { ko: '봉', en: 'pk' }, one: '한 봉' },
  box: { pen: { ko: '상자', en: 'box' }, one: '한 상자' },
  tong: { pen: { ko: '통', en: 'can' }, one: '한 통' },
  po: { pen: { ko: '포', en: 'sack' }, one: '한 포' },
}

const item = ({ ko, en, unit, one, size = '' }: { ko: string; en: string; unit: UnitId; one: string; size?: string }) => ({ name: { ko, en }, unit, one: { ko: `${ko} ${UNITS[unit].one}`, en: one }, size })

/** size는 영수증에 찍히는 규격이다 */
export const ITEMS = {
  daepa: item({ ko: '대파', en: 'Scallion', unit: 'dan', one: 'A bunch of scallions' }),
  yangpa: item({ ko: '양파', en: 'Onion', unit: 'mang', one: 'A bag of onions' }),
  mu: item({ ko: '무', en: 'Radish', unit: 'gae', one: 'One radish' }),
  jukini: item({ ko: '주키니', en: 'Zucchini', unit: 'gae', one: 'One zucchini' }),
  aehobak: item({ ko: '애호박', en: 'Squash', unit: 'gae', one: 'One squash' }),
  gochu: item({ ko: '청양고추', en: 'Hot chili', unit: 'kg', one: 'A kilo of hot chili' }),
  baechu: item({ ko: '배추', en: 'Cabbage', unit: 'mang', one: 'A bag of cabbage' }),
  kkaennip: item({ ko: '깻잎', en: 'Perilla', unit: 'bong', one: 'A pack of perilla' }),
  jjokpa: item({ ko: '쪽파', en: 'Chives', unit: 'dan', one: 'A bunch of chives' }),
  gamja: item({ ko: '감자', en: 'Potato', unit: 'box', one: 'A box of potatoes' }),
  apdari: item({ ko: '앞다리살', en: 'Pork shoulder', unit: 'kg', one: 'A kilo of pork shoulder' }),
  yangji: item({ ko: '양지', en: 'Beef brisket', unit: 'kg', one: 'A kilo of beef brisket' }),
  sagol: item({ ko: '사골', en: 'Beef bones', unit: 'kg', one: 'A kilo of beef bones' }),
  flour: item({ ko: '중력분', en: 'Plain flour', unit: 'po', one: 'A sack of plain flour', size: '20kg' }),
  myeolchi: item({ ko: '국멸치', en: 'Anchovy', unit: 'box', one: 'A box of anchovies' }),
  dasima: item({ ko: '다시마', en: 'Kelp', unit: 'bong', one: 'A pack of kelp' }),
  dipori: item({ ko: '디포리', en: 'Herring', unit: 'bong', one: 'A pack of dried herring' }),
  oil: item({ ko: '식용유', en: 'Cooking oil', unit: 'tong', one: 'A can of cooking oil', size: '18L' }),
  soy: item({ ko: '진간장', en: 'Soy sauce', unit: 'tong', one: 'A can of soy sauce', size: '13L' }),
  sugar: item({ ko: '설탕', en: 'Sugar', unit: 'po', one: 'A sack of sugar', size: '15kg' }),
  chili: item({ ko: '고춧가루', en: 'Chili flakes', unit: 'bong', one: 'A pack of chili flakes', size: '1kg' }),
  dangmyeon: item({ ko: '당면', en: 'Glass noodles', unit: 'bong', one: 'A pack of glass noodles', size: '1kg' }),
} as const satisfies Record<string, ReturnType<typeof item>>

export type ItemId = keyof typeof ITEMS

/** 가게 사람 셋 — 누가 찍었는지 남는다 */
export const STAFF = {
  jung: { ko: '이정은', en: 'Jung-eun Lee' },
  min: { ko: '박민수', en: 'Min-su Park' },
  oh: { ko: '오세영', en: 'Se-young Oh' },
} satisfies Record<string, Text>

type StaffId = keyof typeof STAFF

/** [거래처, 날, 찍은 때, 찍은 사람, "품목 수량@단가"] */
type Written = [VendorId, number, string, StaffId, string]

/** 11월 — 장부를 16일에 처음 열어 보름치만 있다 */
const NOVEMBER: Written[] = [
  ['daewon', 16, '8:07', 'jung', 'apdari20@12500 yangji7@28000'],
  ['hanbat', 16, '9:11', 'min', 'flour15@27000'],
  ['sungho', 17, '7:42', 'jung', 'daepa5@1900 yangpa1@19200 mu4@2000 aehobak8@1800'],
  ['pureun', 18, '10:26', 'min', 'oil1@49800 soy1@21900'],
  ['sungho', 19, '7:40', 'jung', 'daepa4@1900 baechu2@9200 jukini6@1400 kkaennip3@2200'],
  ['sungho', 21, '7:47', 'oh', 'daepa6@1900 gamja1@32000 gochu1@9500 kkaennip5@2200'],
  ['daewon', 23, '8:05', 'jung', 'apdari15@12800 yangji4@28000'],
  ['sungho', 24, '7:39', 'jung', 'daepa5@2000 yangpa1@19800 mu5@2000 aehobak10@1800'],
  ['pureun', 25, '10:30', 'min', 'chili3@17900 dangmyeon2@6200'],
  ['sungho', 26, '7:41', 'jung', 'daepa6@2000 baechu3@9400 jukini8@1400 gochu1@9500'],
  ['sungho', 28, '7:45', 'oh', 'daepa7@2100 gamja1@32000 aehobak12@1800 kkaennip5@2200 mu2@2000'],
  ['namhae', 30, '9:38', 'jung', 'myeolchi8@32000 dasima3@17000'],
]

const DECEMBER: Written[] = [
  ['sungho', 1, '7:38', 'jung', 'daepa5@2100 yangpa1@19800 mu5@2000 gochu2@9500 aehobak10@1800'],
  ['pureun', 2, '10:24', 'min', 'oil1@49800 soy1@21900'],
  ['sungho', 3, '7:41', 'jung', 'daepa6@2100 aehobak20@1800 baechu2@9400'],
  ['daewon', 3, '8:06', 'jung', 'apdari20@12800 yangji7@28000'],
  ['hanbat', 3, '9:12', 'min', 'flour15@27000'],
  ['namhae', 4, '9:35', 'jung', 'myeolchi11@32000 dasima2@17000'],
  ['sungho', 5, '7:44', 'oh', 'daepa8@2100 gamja1@32000 aehobak16@1800 mu4@2000 jukini8@1400 kkaennip2@2200 baechu1@9400'],
  ['daewon', 7, '8:02', 'jung', 'apdari10@12800 sagol8@4500'],
  ['sungho', 8, '7:40', 'jung', 'daepa5@2200 yangpa1@19800 aehobak10@1800 mu4@2000'],
  ['pureun', 9, '10:31', 'min', 'oil1@49800 chili3@17900'],
  ['sungho', 10, '7:35', 'jung', 'daepa4@2200 gamja1@32000 jukini7@1500 kkaennip5@2200'],
  ['daewon', 10, '8:09', 'jung', 'apdari15@12800 yangji4@28000'],
  ['hanbat', 10, '9:08', 'min', 'flour20@27000'],
  ['namhae', 11, '9:41', 'jung', 'myeolchi11@32000 dasima8@17000 dipori6@24000'],
  ['sungho', 12, '7:50', 'oh', 'daepa6@2200 aehobak20@1800 baechu3@9400 mu4@2000 gochu1@9500'],
  ['daewon', 14, '8:04', 'jung', 'apdari10@12800 yangji5@28000'],
  ['sungho', 15, '7:39', 'jung', 'daepa5@2200 yangpa1@19800 aehobak12@1800 mu7@2000 jukini12@1500'],
  ['pureun', 16, '10:22', 'min', 'oil1@49800 soy1@21900 dangmyeon3@6200'],
  ['sungho', 17, '7:43', 'jung', 'daepa5@2200 gamja1@32000 aehobak12@1800 baechu3@9400 kkaennip4@2200'],
  ['daewon', 17, '8:11', 'jung', 'apdari12@13200 sagol5@4500'],
  ['hanbat', 17, '9:15', 'min', 'flour20@27000'],
  ['sungho', 19, '7:46', 'oh', 'daepa6@2300 yangpa1@19800 mu6@2000 jukini10@1500 gochu2@9500'],
  ['daewon', 21, '8:03', 'jung', 'apdari10@13200 yangji4@28000'],
  ['namhae', 21, '9:37', 'oh', 'myeolchi8@32000 dasima2@17000 dipori3@24000'],
  ['sungho', 22, '7:37', 'jung', 'daepa4@2300 yangpa1@19800 baechu2@9400 kkaennip4@2200'],
  ['pureun', 23, '10:20', 'min', 'oil1@52300 sugar1@19500 chili3@17900'],
  ['sungho', 24, '7:38', 'jung', 'jjokpa7@4500 daepa5@2300 jukini8@1500 mu5@2000'],
  ['daewon', 24, '8:05', 'oh', 'apdari14@13200 yangji6@28500'],
  ['hanbat', 24, '9:10', 'min', 'flour20@27000'],
  ['sungho', 26, '7:42', 'jung', 'daepa5@3100 yangpa1@18500 mu6@1800 jukini10@1700 gochu2@9500 baechu2@9400 kkaennip4@2200'],
]

export type SlipLine = { item: ItemId; qty: number; price: number; sum: number; prev?: number; diff: number }
export type Slip = { id: string; vendor: VendorId; month: number; day: number; weekday: number; time: string; by: StaffId; lines: SlipLine[]; total: number }

export const YEAR = 2026

/** 같은 거래처의 같은 품목을 지난번 단가와 견준다 — 달이 바뀌어도 이어진다 */
const last = new Map<string, number>()

const readBook = ({ month, book }: { month: number; book: Written[] }) =>
  book.map(([vendor, day, time, by, written]): Slip => {
    const lines = written.split(' ').map((text): SlipLine => {
      const [, name, qty, price] = text.match(/^([a-z]+)(\d+)@(\d+)$/)!
      const key = `${vendor}/${name}`
      const prev = last.get(key)
      last.set(key, Number(price))
      return { item: name as ItemId, qty: Number(qty), price: Number(price), sum: Number(qty) * Number(price), prev, diff: prev === undefined ? 0 : Number(price) - prev }
    })
    return { id: `${vendor}-${month}-${day}`, vendor, month, day, weekday: new Date(YEAR, month - 1, day).getDay(), time, by, lines, total: lines.reduce((all, { sum }) => all + sum, 0) }
  })

/** 장부에 쌓인 달 — 앞의 달부터 읽어야 지난번 단가가 이어진다 */
export const MONTHS = [
  { month: 11, slips: readBook({ month: 11, book: NOVEMBER }) },
  { month: 12, slips: readBook({ month: 12, book: DECEMBER }) },
]
/** 이번 달(12월) */
export const SLIPS = MONTHS[1].slips
/** 첫 화면에서 막 찍은 명세서 */
export const NOW = SLIPS[SLIPS.length - 1]

export const slipOn = ({ vendor, day }: { vendor: VendorId; day: number }) => SLIPS.find((slip) => slip.vendor === vendor && slip.day === day)!
export const sumOf = (slips: Slip[]) => slips.reduce((all, { total }) => all + total, 0)
export const monthOf = (vendor: VendorId) => sumOf(SLIPS.filter((slip) => slip.vendor === vendor))
export const upIn = (lines: SlipLine[]) => lines.find(({ diff }) => diff > 0)

/** 가계부(LedgerScreen)에 적힌 도매 지출 — on일에 days의 명세서를 모아 보냈다. month를 적지 않으면 12월이다 */
export const PAID: { place: string; vendor: VendorId; month?: number; on: number; days: number[]; amount: number }[] = [
  { place: 'flour', vendor: 'hanbat', month: 11, on: 16, days: [16], amount: 405000 },
  { place: 'meat', vendor: 'daewon', month: 11, on: 18, days: [16], amount: 446000 },
  { place: 'produce', vendor: 'sungho', month: 11, on: 23, days: [17, 19, 21], amount: 156000 },
  { place: 'produce', vendor: 'sungho', month: 11, on: 28, days: [24, 26, 28], amount: 202000 },
  { place: 'flour', vendor: 'hanbat', on: 4, days: [3], amount: 405000 },
  { place: 'dried', vendor: 'namhae', on: 7, days: [4], amount: 386000 },
  { place: 'meat', vendor: 'daewon', on: 12, days: [3], amount: 452000 },
  { place: 'produce', vendor: 'sungho', on: 14, days: [3, 5], amount: 178000 },
  { place: 'flour', vendor: 'hanbat', on: 11, days: [10], amount: 540000 },
  { place: 'dried', vendor: 'namhae', on: 18, days: [11], amount: 632000 },
  { place: 'produce', vendor: 'sungho', on: 19, days: [8, 10, 12], amount: 214000 },
  { place: 'meat', vendor: 'daewon', on: 21, days: [7, 10], amount: 468000 },
  { place: 'flour', vendor: 'hanbat', on: 23, days: [17], amount: 540000 },
  { place: 'produce', vendor: 'sungho', on: 24, days: [15, 17], amount: 186000 },
]
export const FLOUR = [3, 10, 17, 24]

/** 단가를 고를 수 있는 품목 — 사진이 있는 셋 */
export const PRICE_PICKS = ['daepa', 'jukini', 'yangpa'] as const satisfies ItemId[]
export type PricePick = (typeof PRICE_PICKS)[number]

/** 성호청과의 같은 품목 줄만 지난 여섯 번 */
export const historyOf = ({ item: id, count = 6 }: { item: ItemId; count?: number }) =>
  SLIPS.filter(({ vendor }) => vendor === 'sungho')
    .flatMap((slip) => slip.lines.filter((line) => line.item === id).map((line) => ({ ...line, day: slip.day })))
    .slice(-count)

/** 글씨 확인 — 12월 24일 쪽파의 수량이 1인지 7인지. 금액 칸의 31,500과 곱해 본다 */
export const ASK = { item: 'jjokpa', price: 4500, written: 31500 } as const satisfies { item: ItemId; price: number; written: number }

/** 찾는 말이 거래처면 명세서 전체, 품목이면 그 품목 줄만 */
export const findIn = ({ slips, query, lang }: { slips: Slip[]; query: string; lang: Lang }) => {
  const word = query.trim().toLowerCase()
  return slips.flatMap((slip) => {
    if (!word || VENDORS[slip.vendor].name[lang].toLowerCase().includes(word)) return [{ slip, lines: slip.lines, total: slip.total }]
    const lines = slip.lines.filter((line) => ITEMS[line.item].name[lang].toLowerCase().includes(word))
    return lines.length > 0 ? [{ slip, lines, total: lines.reduce((all, { sum }) => all + sum, 0) }] : []
  })
}
