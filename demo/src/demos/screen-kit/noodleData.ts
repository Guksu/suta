import { bandsOf, neighborsOf } from '@skills/screen-kit/assets/catalogAxis'
import { dateWords, shipDates } from '@skills/screen-kit/assets/catalogBuy'
import type { Text } from './siteData'
import type { Lang } from '../../i18n'

/* 서른가락 — 성수 국수집이 말린 면만 파는 가게. 목록(noodles)과 상세(noodle)가 함께 쓰는 사실과 셈이다.
 *
 * 이 가게의 사실
 *   1. 면은 서른 가지가 전부다. 새로 하나를 들이면 하나를 뺀다.
 *   2. 가장 가는 것이 0.6mm, 가장 넓은 것이 30mm — 쉰 배 차이다.
 *   3. 굵을수록 오래 삶는다. 1분에서 12분까지.
 *   4. 한 봉지는 모두 400g, 네 그릇이다. 봉지 값을 그대로 견줄 수 있다.
 *   5. 상자는 주문을 받은 뒤 사흘 말려 보낸다.
 * 고른 것: 면은 봉에 걸려 마른다. 그래서 목록은 서른 가닥이 봉에 실제 굵기로 걸린 장면에서 시작하고,
 * 상세는 고른 면이 화면을 채운 뒤 종이 띠 하나로 묶인다. 눈금이나 자는 그리지 않는다 — 옆에 걸린 면이 자다.
 * 숫자의 획도 면의 굵기를 따른다(0.6은 가장 가늘고 30은 가장 굵다). */

export const NOODLE_SHOP = {
  name: { ko: '서른가락', en: 'Thirty Strands' },
  phone: '02-000-4871',
  freeFrom: 30000,
  shipping: 3000,
  taste: 6500,
} as const

export type KindId = 'clear' | 'thick' | 'mixed' | 'cold' | 'fry'

export type Noodle = {
  id: string
  name: Text
  /** 폭과 두께(mm) */
  width: number
  deep: number
  /** 삶는 시간(분) */
  minutes: number
  /** 한 봉지(400g) 값 */
  price: number
  was?: number
  kind: KindId
  say: Text
  made: Text
  /** plain — 면에 간이 있어 소금 없이 삶는다 */
  boil?: 'plain'
  /** 삶기 전에 불리는 시간과 하는 일 */
  soak?: { much: Text; say: Text }
  /** 품절이면 들어오는 날 */
  back?: [month: number, date: number]
  isNew?: boolean
}

/** 어떻게 먹는가 — title은 거른 목록의 제목("비벼 먹는 면 아홉 가지"), cook은 상세의 삶는 구역 제목 */
export const KINDS: { id: KindId; label: Text; title: Text; cook: Text }[] = [
  { id: 'clear', label: { ko: '맑은 국물', en: 'Clear broth' }, title: { ko: '맑은 국물에 마는', en: 'for clear broth' }, cook: { ko: '맑은 국물에 말 때', en: 'In clear broth' } },
  { id: 'thick', label: { ko: '진한 국물', en: 'Thick broth' }, title: { ko: '진한 국물에 끓이는', en: 'for thick broth' }, cook: { ko: '진한 국물에 끓일 때', en: 'In thick broth' } },
  { id: 'mixed', label: { ko: '비빔', en: 'Tossed' }, title: { ko: '비벼 먹는', en: 'to toss in sauce' }, cook: { ko: '비벼 먹을 때', en: 'Tossed in sauce' } },
  { id: 'cold', label: { ko: '차게', en: 'Cold' }, title: { ko: '차게 먹는', en: 'to eat cold' }, cook: { ko: '차게 먹을 때', en: 'Served cold' } },
  { id: 'fry', label: { ko: '볶음·전골', en: 'Stir-fried' }, title: { ko: '볶거나 끓이는', en: 'for the pan' }, cook: { ko: '볶아 먹을 때', en: 'From the pan' } },
]

/** 두 가지로 먹는 면 — 으뜸 갈래(kind) 말고 하나 더. 그래서 갈래의 개수를 더하면 서른을 넘는다 */
const ALSO: Partial<Record<string, KindId>> = { somyeon: 'mixed', naeng: 'mixed', memil: 'mixed', jung: 'clear', udon: 'fry', ssal: 'fry' }

const wheat = (more?: Text): Text => ({ ko: ['밀가루', more?.ko, '소금'].filter(Boolean).join(', '), en: ['Wheat flour', more?.en, 'salt'].filter(Boolean).join(', ') })

/** 가는 것부터 — 차례가 곧 목록의 처음 차례다 */
export const NOODLES: Noodle[] = [
  { id: 'sil', name: { ko: '실면', en: 'Hair-thin wheat' }, width: 0.6, deep: 0.6, minutes: 1, price: 6400, kind: 'clear', made: wheat(), say: { ko: '가장 가늘어요. 1분이면 다 익으니 그릇부터 꺼내 두세요.', en: 'Our thinnest. It cooks in a minute, so set the bowls out first.' } },
  { id: 'somyeon', name: { ko: '소면', en: 'Thin wheat' }, width: 0.9, deep: 0.9, minutes: 3, price: 4200, kind: 'clear', made: wheat(), say: { ko: '멸치국물에 말아 먹는 그 면이에요. 국수집에서 잔치국수에 쓰는 것과 같아요.', en: 'The one for anchovy broth. Our noodle house uses it for feast noodles.' } },
  { id: 'ssuk', name: { ko: '쑥소면', en: 'Mugwort' }, width: 0.9, deep: 0.9, minutes: 3, price: 5800, kind: 'clear', made: wheat({ ko: '쑥 5%', en: 'mugwort 5%' }), say: { ko: '봄에 뜯어 말린 쑥이 들어가요. 맑은 국물에 말면 향이 먼저 올라와요.', en: 'Made with dried spring mugwort. In clear broth, the scent reaches you first.' } },
  { id: 'naeng', name: { ko: '냉면사리', en: 'Naengmyeon' }, width: 1, deep: 1, minutes: 1, price: 6200, kind: 'cold', made: { ko: '메밀가루, 고구마전분, 밀가루, 소금', en: 'Buckwheat flour, sweet potato starch, wheat flour, salt' }, say: { ko: '가위 없이도 끊기게 전분을 줄였어요. 찬물에 세 번 헹구면 가장 쫄깃해요.', en: 'Less starch, so you won’t need scissors. Rinse three times in cold water for the best chew.' } },
  { id: 'beet', name: { ko: '비트면', en: 'Beet' }, width: 1, deep: 1, minutes: 3, price: 5800, kind: 'mixed', isNew: true, made: wheat({ ko: '비트즙 8%', en: 'beet juice 8%' }), say: { ko: '비트즙으로 반죽했어요. 고추장 양념에 비비면 색이 한 번 더 진해져요.', en: 'Kneaded with beet juice. A gochujang sauce turns it a shade deeper.' } },
  { id: 'jung', name: { ko: '중면', en: 'Medium wheat' }, width: 1.2, deep: 1.1, minutes: 4, price: 4200, was: 4800, kind: 'mixed', made: wheat(), say: { ko: '소면보다 조금 굵어서 양념이 묻어도 면 맛이 남아요. 비빔국수는 이걸로 하세요.', en: 'A little wider than the thin one, so you still taste noodle under the sauce. Use this for spicy mixed noodles.' } },
  { id: 'heukmi', name: { ko: '흑미면', en: 'Black rice' }, width: 1.4, deep: 1.1, minutes: 4, price: 6600, kind: 'cold', back: [12, 14], made: wheat({ ko: '흑미 20%', en: 'black rice 20%' }), say: { ko: '흑미를 껍질째 갈아 넣었어요. 콩국에 말면 구수해요.', en: 'Black rice, milled with the bran. Good in cold soy milk.' } },
  { id: 'memil', name: { ko: '메밀면', en: 'Buckwheat' }, width: 1.5, deep: 1.2, minutes: 4, price: 7200, kind: 'cold', made: { ko: '메밀가루 70%, 밀가루, 소금', en: 'Buckwheat flour 70%, wheat flour, salt' }, say: { ko: '메밀이 70%라 잘 끊겨요. 젓지 말고 한 번만 뒤집어 주세요.', en: '70% buckwheat, so it breaks easily. Turn it once instead of stirring.' } },
  { id: 'tongmil', name: { ko: '통밀면', en: 'Whole wheat' }, width: 1.6, deep: 1.2, minutes: 6, price: 5400, kind: 'clear', made: { ko: '통밀가루, 소금', en: 'Whole wheat flour, salt' }, say: { ko: '씹을수록 고소해요. 소면이 심심하게 느껴질 때 바꿔 보세요.', en: 'Nuttier the longer you chew. Try it when thin noodles feel plain.' } },
  { id: 'oksu', name: { ko: '옥수수면', en: 'Corn' }, width: 1.8, deep: 1.4, minutes: 5, price: 6000, kind: 'cold', made: { ko: '옥수수가루, 감자전분, 소금', en: 'Corn flour, potato starch, salt' }, say: { ko: '밀가루가 없어요. 차게 헹구면 탱글하고, 뜨거운 국물에서는 빨리 풀어져요.', en: 'No wheat. Springy when rinsed cold, but it softens fast in hot broth.' } },
  { id: 'dangmyeon', name: { ko: '당면', en: 'Glass noodles' }, width: 1.9, deep: 1.9, minutes: 6, price: 5200, kind: 'fry', soak: { much: { ko: '30분', en: '30 min' }, say: { ko: '찬물에 불려요', en: 'Soak in cold water' } }, made: { ko: '고구마전분 100%', en: 'Sweet potato starch 100%' }, say: { ko: '불렸다가 볶으면 간장이 속까지 들어가요. 잡채는 이걸로 하세요.', en: 'Soak, then stir-fry, and the soy sauce goes all the way through. The one for japchae.' } },
  { id: 'dotori', name: { ko: '도토리면', en: 'Acorn' }, width: 2, deep: 1.3, minutes: 5, price: 6800, kind: 'mixed', made: wheat({ ko: '도토리가루 20%', en: 'acorn flour 20%' }), say: { ko: '끝맛이 살짝 쌉싸래해요. 묵은지를 썰어 넣고 비비면 잘 맞아요.', en: 'Slightly bitter at the end. Toss it with chopped aged kimchi.' } },
  { id: 'gamja', name: { ko: '감자면', en: 'Potato' }, width: 2.2, deep: 2.2, minutes: 5, price: 6200, kind: 'cold', made: { ko: '감자전분 85%, 고구마전분, 소금', en: 'Potato starch 85%, sweet potato starch, salt' }, say: { ko: '삶으면 속이 비칠 만큼 맑아져요. 얼음 띄운 국물에 어울려요.', en: 'It cooks almost clear. Made for broth with ice in it.' } },
  { id: 'jjol', name: { ko: '쫄면', en: 'Jjolmyeon' }, width: 2.4, deep: 2.4, minutes: 4, price: 4800, kind: 'mixed', made: wheat({ ko: '감자전분', en: 'potato starch' }), say: { ko: '질겨요. 그래서 찾는 면이에요. 콩나물을 넉넉히 넣으세요.', en: 'It is very chewy, and that is why people buy it. Add plenty of bean sprouts.' } },
  { id: 'chik', name: { ko: '칡면', en: 'Arrowroot' }, width: 2.6, deep: 1.5, minutes: 5, price: 7000, kind: 'cold', made: { ko: '칡전분 30%, 고구마전분, 밀가루, 소금', en: 'Arrowroot starch 30%, sweet potato starch, wheat flour, salt' }, say: { ko: '식을수록 탄력이 살아나요. 국물은 평소보다 조금 진하게 잡으세요.', en: 'It gets springier as it cools. Make the broth a little stronger than usual.' } },
  { id: 'udon', name: { ko: '우동면', en: 'Udon' }, width: 3, deep: 2.8, minutes: 10, price: 5400, kind: 'clear', made: wheat(), say: { ko: '10분 삶고 5분 뜸 들이세요. 겉은 부드럽고 속은 단단하게 남아요.', en: 'Boil for 10 minutes and rest for 5. Soft outside, firm in the middle.' } },
  { id: 'memilkal', name: { ko: '메밀칼국수', en: 'Wide buckwheat' }, width: 3.5, deep: 1.3, minutes: 6, price: 7400, kind: 'thick', made: { ko: '메밀가루 50%, 밀가루, 소금', en: 'Buckwheat flour 50%, wheat flour, salt' }, say: { ko: '메밀을 칼국수 폭으로 썰었어요. 들깨국물에 넣어 드시는 분이 많아요.', en: 'Buckwheat cut to a wider ribbon. Many people cook it in perilla broth.' } },
  { id: 'kal', name: { ko: '칼국수면', en: 'Knife-cut wheat' }, width: 4, deep: 1.4, minutes: 7, price: 4800, kind: 'thick', made: wheat(), say: { ko: '겉에 묻은 밀가루를 털지 말고 그대로 넣으세요. 국물이 저절로 걸쭉해져요.', en: 'Don’t shake off the flour. It thickens the broth by itself.' } },
  { id: 'sigeumchi', name: { ko: '시금치칼국수', en: 'Spinach' }, width: 4, deep: 1.4, minutes: 7, price: 5800, kind: 'thick', made: wheat({ ko: '시금치 12%', en: 'spinach 12%' }), say: { ko: '데친 시금치를 갈아 반죽했어요. 맵지 않은 국물이면 아이들도 잘 먹어요.', en: 'Blanched spinach, ground into the dough. In a mild broth, kids finish it too.' } },
  { id: 'hobak', name: { ko: '단호박면', en: 'Pumpkin' }, width: 4.5, deep: 1.4, minutes: 7, price: 6000, was: 7500, kind: 'fry', made: wheat({ ko: '단호박 15%', en: 'pumpkin 15%' }), say: { ko: '단호박이 들어가 조금 달아요. 버터와 간장으로 볶아 보세요.', en: 'Pumpkin makes it a little sweet. Fry it in butter and soy sauce.' } },
  { id: 'ssal', name: { ko: '쌀국수면', en: 'Flat rice' }, width: 5, deep: 1, minutes: 3, price: 5600, kind: 'clear', soak: { much: { ko: '20분', en: '20 min' }, say: { ko: '미지근한 물에 불려요', en: 'Soak in lukewarm water' } }, made: { ko: '쌀가루 90%, 타피오카전분, 소금', en: 'Rice flour 90%, tapioca starch, salt' }, say: { ko: '밀가루가 없어요. 불려 두면 3분 만에 익어요.', en: 'No wheat. Once soaked, it cooks in three minutes.' } },
  { id: 'tongkal', name: { ko: '통밀칼국수', en: 'Wide whole wheat' }, width: 5, deep: 1.4, minutes: 8, price: 5600, kind: 'thick', made: { ko: '통밀가루, 소금', en: 'Whole wheat flour, salt' }, say: { ko: '껍질째 간 밀이라 8분을 삶아도 힘이 있어요. 된장국물에 넣어 보세요.', en: 'It keeps its bite after eight minutes. Try it in doenjang broth.' } },
  { id: 'meokmul', name: { ko: '먹물면', en: 'Squid ink' }, width: 6, deep: 1.4, minutes: 8, price: 7800, kind: 'fry', boil: 'plain', made: wheat({ ko: '오징어먹물 3%', en: 'squid ink 3%' }), say: { ko: '면에 간이 있어 소금 없이 삶아요. 마늘과 조개만 넣고 볶으면 돼요.', en: 'Already salted, so leave salt out of the water. Garlic and clams are all it needs.' } },
  { id: 'napjak', name: { ko: '납작면', en: 'Flat wheat' }, width: 7, deep: 1.3, minutes: 8, price: 5000, kind: 'fry', made: wheat(), say: { ko: '넓적해서 볶아도 서로 엉키지 않아요. 센 불에 2분이면 돼요.', en: 'Flat enough not to tangle in the pan. Two minutes over high heat.' } },
  { id: 'tot', name: { ko: '톳면', en: 'Hijiki seaweed' }, width: 8, deep: 1.4, minutes: 8, price: 7200, kind: 'thick', back: [12, 9], made: wheat({ ko: '톳 6%', en: 'hijiki 6%' }), say: { ko: '말린 톳을 잘게 부수어 넣었어요. 바지락국물에 끓이면 바다 냄새가 나요.', en: 'Dried hijiki, crushed into the dough. In clam broth it smells of the sea.' } },
  { id: 'neolbeun', name: { ko: '넓은면', en: 'Wide wheat' }, width: 10, deep: 1.4, minutes: 9, price: 5200, kind: 'mixed', made: wheat(), say: { ko: '넓은 쪽에 양념이 붙어 와요. 고추기름과 식초만으로 비벼도 충분해요.', en: 'The sauce sticks to the wide side. Chili oil and vinegar are enough.' } },
  { id: 'gochu', name: { ko: '고추면', en: 'Chili' }, width: 12, deep: 1.4, minutes: 9, price: 6400, kind: 'fry', isNew: true, made: wheat({ ko: '청양고추 4%', en: 'Cheongyang chili 4%' }), say: { ko: '면만 먹어도 매워요. 크림소스에 볶으면 알맞아요.', en: 'Hot even on its own. A cream sauce brings it down to just right.' } },
  { id: 'neoldang', name: { ko: '납작당면', en: 'Flat glass noodles' }, width: 15, deep: 1.2, minutes: 8, price: 6400, kind: 'fry', soak: { much: { ko: '2시간', en: '2 hours' }, say: { ko: '찬물에 불려요', en: 'Soak in cold water' } }, made: { ko: '고구마전분 100%', en: 'Sweet potato starch 100%' }, say: { ko: '닭볶음탕이나 떡볶이에 넣는 당면이에요. 두 시간은 불려야 속까지 익어요.', en: 'For braised chicken and tteokbokki. It needs the full two hours of soaking.' } },
  { id: 'mulgyeol', name: { ko: '물결면', en: 'Ruffled' }, width: 18, deep: 1.3, minutes: 10, price: 6800, kind: 'thick', made: wheat(), say: { ko: '양쪽 물결에 국물이 고여요. 한 가닥이면 한 입이에요.', en: 'Broth pools along the ruffled edges. One strand, one bite.' } },
  { id: 'belt', name: { ko: '띠면', en: 'Belt' }, width: 30, deep: 1.5, minutes: 12, price: 6000, kind: 'mixed', made: wheat(), say: { ko: '가장 넓어요. 일곱 가닥이면 한 그릇이라 젓가락보다 집게가 편해요.', en: 'Our widest. Seven strands fill a bowl, and tongs work better than chopsticks.' } },
]

export const noodleOf = (id: string) => NOODLES.find((noodle) => noodle.id === id) ?? NOODLES[0]
export const kindOf = (id: KindId) => KINDS.find((kind) => kind.id === id) ?? KINDS[0]

/* ---------------- 목록 ---------------- */

/** 굵기의 여섯 구간이 시작하는 폭(mm) */
export const BAND_STARTS = [0.6, 1.2, 2, 3.5, 6, 12]
export const BANDS = bandsOf({ values: NOODLES.map(({ width }) => width), starts: BAND_STARTS })
/** 숫자의 획을 정하는 양 끝 */
export const WIDTHS = { min: NOODLES[0].width, max: NOODLES[NOODLES.length - 1].width }

export const bandWords = ({ band, lang }: { band: number; lang: Lang }) => `${BANDS[band].from}${lang === 'en' ? '–' : '~'}${BANDS[band].to}mm`

export type KindFilter = KindId | 'all'
export const eatenAs = ({ noodle, kind }: { noodle: Noodle; kind: KindFilter }) => kind === 'all' || noodle.kind === kind || ALSO[noodle.id] === kind

/** 구간과 먹는 법으로 거른다 — 차례는 늘 가는 것부터다 */
export const listOf = ({ kind = 'all', band = null }: { kind?: KindFilter; band?: number | null }) =>
  NOODLES.filter((noodle, at) => eatenAs({ noodle, kind }) && (band === null || (at >= BANDS[band].at && at < BANDS[band].at + BANDS[band].count)))

/** 이름·재료·폭("1.2mm")에서 찾는다. 두 언어를 함께 본다 — 화면의 언어와 다르게 적어도 나온다 */
export const findNoodles = ({ items, words }: { items: Noodle[]; words: string }) => {
  const query = words.trim().toLowerCase()
  if (!query) return items
  return items.filter(({ name, made, width }) => [name.ko, name.en, made.ko, made.en, `${width}mm`].some((text) => text.toLowerCase().includes(query)))
}

export type SortId = 'thin' | 'wide' | 'fast' | 'cheap'
export const sortNoodles = ({ items, by }: { items: Noodle[]; by: SortId }) => {
  const order: Record<SortId, (a: Noodle, b: Noodle) => number> = {
    thin: (a, b) => a.width - b.width,
    wide: (a, b) => b.width - a.width,
    fast: (a, b) => a.minutes - b.minutes || a.width - b.width,
    cheap: (a, b) => a.price - b.price || a.width - b.width,
  }
  return [...items].sort(order[by])
}

const COUNTS = {
  ko: ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'],
  en: ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'],
}

/** 목록의 제목 — 무엇으로 걸러 몇 가지가 남았는지 한 문장 */
export const listTitle = ({ kind, band, words, count, lang }: { kind: KindFilter; band: number | null; words: string; count: number; lang: Lang }) => {
  const query = words.trim()
  const kindTitle = kind === 'all' ? '' : kindOf(kind).title[lang]
  const width = band === null ? '' : bandWords({ band, lang })
  if (lang === 'en') {
    if (!count) return 'No noodle matches'
    const much = count === NOODLES.length ? 'Thirty' : (COUNTS.en[count] ?? `${count}`)
    return [`${much} ${count === 1 ? 'noodle' : 'noodles'}`, kindTitle, width && `at ${width}`, query && `matching “${query}”`].filter(Boolean).join(' ')
  }
  if (!count) return '맞는 면이 없어요'
  const much = count === NOODLES.length ? '서른 가지' : COUNTS.ko[count] ? `${COUNTS.ko[count]} 가지` : `${count}가지`
  return [width, kindTitle, query && `‘${query}’ 찾은`, '면', much].filter(Boolean).join(' ')
}

/* ---------------- 상세 ---------------- */

export type PackId = 'one' | 'three' | 'box'
const hundred = (value: number) => Math.round(value / 100) * 100

/** 봉지 묶음 — 한 봉지가 네 그릇이다 */
export const packsOf = ({ price }: Noodle): { id: PackId; label: Text; bowls: number; price: number }[] => [
  { id: 'one', label: { ko: '1봉지', en: '1 bag' }, bowls: 4, price },
  { id: 'three', label: { ko: '3봉지', en: '3 bags' }, bowls: 12, price: hundred(price * 3 * 0.94) },
  { id: 'box', label: { ko: '10봉지', en: '10 bags' }, bowls: 40, price: hundred(price * 10 * 0.85) },
]

/** 데모의 지금 — 수요일 오전. 주문을 받는 오후 2시 전이다 */
export const NOW = new Date(2026, 11, 2, 11, 20)
/** 상자는 주문을 받은 뒤 말린다 */
const DRY_DAYS = 3

export const whenOf = ({ pack, lang }: { pack: PackId; lang: Lang }) => {
  const now = pack === 'box' ? new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + DRY_DAYS, NOW.getHours()) : NOW
  return dateWords({ date: shipDates({ now }).arrive, lang })
}

export const backOf = ({ back, lang }: { back: [number, number]; lang: Lang }) => dateWords({ date: new Date(NOW.getFullYear(), back[0] - 1, back[1]), lang })
/** 목록의 품절 줄에 적는 짧은 날 — 요일은 상세에 있다 */
export const backShort = ({ back: [month, date], lang }: { back: [number, number]; lang: Lang }) =>
  lang === 'en' ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(NOW.getFullYear(), month - 1, date)) : `${month}월 ${date}일`

/** 바로 옆 굵기 — 하나 가는 것과 하나 굵은 것 */
export const besideOf = (id: string) => neighborsOf({ items: NOODLES, id })
