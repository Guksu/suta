import type { Lang } from '../../i18n'
import { price, type Text } from './siteData'

/* 국수대접 — 성수 국수집이 식탁에서 쓰는 그릇을 파는 온라인 가게(목록·상세).
 * 이 가게만의 사실은 물건이 마흔네 점뿐이라는 것이다. 그래서 첫 장면에 전부 꺼내 놓고, 상세는 한 점 한 점이 어떻게 다른지를 짚는다.
 * 두 화면에 함께 나오는 것과 계산에 쓰는 것은 여기에 둔다. 그림 속 자리는 wareScenes.ts, 그림 파일은 shared/warePhotos.ts. */

export const WARE_SHOP = {
  name: { ko: '국수대접', en: 'Bowlful' } as Text,
  fee: 3500,
  freeFrom: 60000,
}

export const WARE_KINDS = [
  { id: 'noodle', label: { ko: '국수 그릇', en: 'Noodle bowls' } },
  { id: 'soup', label: { ko: '국 그릇', en: 'Soup bowls' } },
  { id: 'plate', label: { ko: '접시', en: 'Plates' } },
  { id: 'rest', label: { ko: '수저 받침', en: 'Rests' } },
] as const satisfies { id: string; label: Text }[]
export type WareKind = (typeof WARE_KINDS)[number]['id']

/** 무엇을 담는가 — 첫 장면의 고르는 줄 */
export const WARE_USES: { id: string; label: Text }[] = [
  { id: 'janchi', label: { ko: '잔치국수', en: 'Broth noodles' } },
  { id: 'bibim', label: { ko: '비빔국수', en: 'Mixed noodles' } },
  { id: 'kal', label: { ko: '칼국수', en: 'Knife-cut noodles' } },
  { id: 'manduguk', label: { ko: '만둣국', en: 'Dumpling soup' } },
  { id: 'mandu', label: { ko: '손만두', en: 'Dumplings' } },
  { id: 'gamja', label: { ko: '감자전', en: 'Pancakes' } },
  { id: 'kimchi', label: { ko: '김치', en: 'Kimchi' } },
  { id: 'rest', label: { ko: '수저', en: 'Chopsticks' } },
]

export type Ware = {
  id: string
  name: Text
  kind: WareKind
  /** 지름과 높이(cm) */
  wide: number
  tall: number
  /** 가득 담으면(mL) — 담는 그릇이 아니면 0 */
  holds: number
  /** 무게(g) */
  weight: number
  price: number
  /** 남은 점수 */
  left: number
  uses: string[]
  /** 치수 표의 이름 아래 한 줄 */
  note: Text
  /** 상세의 첫 문장 */
  say: Text
}

export const WARES: Ware[] = [
  { id: 'huin', name: { ko: '흰대접', en: 'White bowl' }, kind: 'noodle', wide: 19.6, tall: 8.4, holds: 1050, weight: 560, price: 58000, left: 3, uses: ['janchi'], note: { ko: '잔치국수 나가는 그릇', en: 'For anchovy-broth noodles' }, say: { ko: '국수집에서 잔치국수가 나가는 그릇이에요. 맑은 국물이 가장 맑아 보여요.', en: 'Our anchovy-broth noodles go out in this one. Clear broth looks clearest on white.' } },
  { id: 'meok', name: { ko: '먹대접', en: 'Ink bowl' }, kind: 'noodle', wide: 19, tall: 8.8, holds: 1080, weight: 610, price: 64000, left: 3, uses: ['kal'], note: { ko: '쇳빛이 도는 입술', en: 'Iron shows at the rim' }, say: { ko: '유약이 얇게 걸린 입술에만 쇳빛이 돌아요.', en: 'Where the glaze runs thin at the rim, the iron shows through.' } },
  { id: 'pureun', name: { ko: '푸른대접', en: 'Celadon bowl' }, kind: 'noodle', wide: 20.6, tall: 7.4, holds: 850, weight: 490, price: 72000, left: 2, uses: ['bibim'], note: { ko: '좁은 바닥, 넓은 입', en: 'Narrow base, wide rim' }, say: { ko: '바닥이 좁고 입이 넓어요. 비빔국수를 담으면 가운데로 소복이 모여요.', en: 'A narrow base and a wide rim, so mixed noodles gather in the middle.' } },
  { id: 'jae', name: { ko: '재대접', en: 'Ash bowl' }, kind: 'noodle', wide: 18.4, tall: 9, holds: 1100, weight: 640, price: 56000, left: 3, uses: ['kal', 'janchi'], note: { ko: '칼국수 곱빼기까지 드는 깊이', en: 'Deep enough for a double' }, say: { ko: '대접 가운데 가장 깊어요. 칼국수 곱빼기도 넘치지 않아요.', en: 'The deepest bowl we have. A double portion of knife-cut noodles fits.' } },
  { id: 'gwiyal', name: { ko: '귀얄대접', en: 'Brushed bowl' }, kind: 'noodle', wide: 21.8, tall: 7.6, holds: 1000, weight: 620, price: 68000, left: 3, uses: ['bibim'], note: { ko: '대접 가운데 가장 넓은 입', en: 'The widest noodle bowl' }, say: { ko: '귀얄은 풀 바르는 거친 붓이에요. 흰 흙물을 묻혀 한 바퀴 돌리고 끝내요.', en: 'One turn of white slip with a coarse paste brush, and then we stop.' } },
  { id: 'guk-huin', name: { ko: '흰국그릇', en: 'White soup bowl' }, kind: 'soup', wide: 13, tall: 6.6, holds: 420, weight: 270, price: 32000, left: 3, uses: ['manduguk'], note: { ko: '곁들이 국물 한 그릇', en: 'One serving of side broth' }, say: { ko: '비빔국수 옆에 곁들이 국물로 나가는 그릇이에요.', en: 'It carries the side broth that comes with our mixed noodles.' } },
  { id: 'guk-meok', name: { ko: '먹국그릇', en: 'Ink soup bowl' }, kind: 'soup', wide: 12.6, tall: 6.8, holds: 410, weight: 290, price: 34000, left: 2, uses: ['manduguk'], note: { ko: '먹대접과 한 벌', en: 'Pairs with the ink bowl' }, say: { ko: '먹대접과 같은 흙, 같은 유약이에요. 나란히 두면 한 벌이 돼요.', en: 'Same clay and glaze as the ink bowl, so the two make a set.' } },
  { id: 'guk-gup', name: { ko: '굽높은국그릇', en: 'Footed soup bowl' }, kind: 'soup', wide: 13.4, tall: 8.2, holds: 400, weight: 300, price: 38000, left: 2, uses: ['manduguk'], note: { ko: '뜨거운 국도 쥐기 좋은 굽', en: 'A foot you can hold when hot' }, say: { ko: '굽이 높아서 뜨거운 만둣국도 손으로 받쳐 들 수 있어요.', en: 'The tall foot stays cool, so you can lift it with hot soup inside.' } },
  { id: 'guk-jae', name: { ko: '재국그릇', en: 'Ash soup bowl' }, kind: 'soup', wide: 12.8, tall: 6.4, holds: 400, weight: 300, price: 31000, left: 2, uses: ['manduguk'], note: { ko: '밥그릇 겸용', en: 'Good for rice too' }, say: { ko: '국그릇으로 만들었는데 밥그릇으로도 많이 사 가세요.', en: 'Made for soup, though many people buy it for rice.' } },
  { id: 'jeon', name: { ko: '전접시', en: 'Pancake plate' }, kind: 'plate', wide: 25.2, tall: 3, holds: 0, weight: 720, price: 62000, left: 3, uses: ['gamja'], note: { ko: '감자전 한 장 크기', en: 'Fits one potato pancake' }, say: { ko: '감자전 한 장이 가장자리를 남기고 딱 놓여요.', en: 'One potato pancake sits on it with a clean edge all around.' } },
  { id: 'mandu', name: { ko: '만두접시', en: 'Dumpling plate' }, kind: 'plate', wide: 21, tall: 3.2, holds: 0, weight: 540, price: 46000, left: 3, uses: ['mandu'], note: { ko: '손만두 여섯 개 자리', en: 'Room for six dumplings' }, say: { ko: '손만두 여섯 개를 둥글게 놓는 자리예요.', en: 'Room for six dumplings in a ring.' } },
  { id: 'kimchi', name: { ko: '김치접시', en: 'Kimchi dish' }, kind: 'plate', wide: 13.2, tall: 3.4, holds: 180, weight: 210, price: 22000, left: 4, uses: ['kimchi'], note: { ko: '김칫국물이 고이는 깊이', en: 'Deep enough for the brine' }, say: { ko: '김칫국물이 밖으로 흐르지 않게 가운데를 깊이 눌렀어요.', en: 'Pressed deeper in the middle, so the brine stays in the dish.' } },
  { id: 'jongji', name: { ko: '양념종지', en: 'Sauce dish' }, kind: 'plate', wide: 8.2, tall: 3.2, holds: 70, weight: 90, price: 14000, left: 2, uses: ['mandu'], note: { ko: '간장 두 숟갈', en: 'Two spoonfuls of soy sauce' }, say: { ko: '간장 두 숟갈이면 알맞게 차요.', en: 'Two spoonfuls of soy sauce fill it nicely.' } },
  { id: 'dol', name: { ko: '조약돌받침', en: 'Pebble rest' }, kind: 'rest', wide: 6.4, tall: 1.5, holds: 0, weight: 38, price: 8000, left: 4, uses: ['rest'], note: { ko: '살짝 꺼진 가운데', en: 'A slight dip in the middle' }, say: { ko: '가운데가 살짝 꺼져서 젓가락이 구르지 않아요.', en: 'A slight dip in the middle keeps chopsticks from rolling.' } },
  { id: 'meokdol', name: { ko: '먹받침', en: 'Ink rest' }, kind: 'rest', wide: 6.8, tall: 1.3, holds: 0, weight: 35, price: 8000, left: 3, uses: ['rest'], note: { ko: '젓가락 한 벌 폭', en: 'One pair of chopsticks' }, say: { ko: '젓가락 한 벌이 나란히 눕는 폭이에요.', en: 'Just wide enough for one pair of chopsticks.' } },
  { id: 'ban', name: { ko: '반달받침', en: 'Crescent rest' }, kind: 'rest', wide: 6.6, tall: 1.6, holds: 0, weight: 36, price: 9000, left: 2, uses: ['rest'], note: { ko: '숟가락이 눕는 자리', en: 'A spoon lies in the curve' }, say: { ko: '휘어진 안쪽에 숟가락이 누워요.', en: 'A spoon lies in the inside of the curve.' } },
]

export const wareOf = (id: string) => WARES.find((ware) => ware.id === id)

export const cm = (value: number) => `${value.toFixed(1)}cm`
export const milli = (value: number) => `${value.toLocaleString('en-US')}mL`

/** 값에 배송비가 붙는가 */
export const shipsFree = (amount: number) => amount >= WARE_SHOP.freeFrom
export const fee = (lang: Lang) => price({ amount: WARE_SHOP.fee, lang })
export const freeFrom = (lang: Lang) => price({ amount: WARE_SHOP.freeFrom, lang })

/** 같은 이름도 한 점씩 다르다 — 골라서 사는 그릇만. 짚을 자리는 그림 속의 비율이다 */
export type WarePiece = {
  no: number
  weight: number
  /** 입술의 두께(mm) */
  lip: number
  /** 붓을 뗀 자리 — 상세의 값, 아래 견줌의 한 줄, 그 점만의 설명 */
  seam: { value: Text; note: Text; text: Text }
}

export const BRUSHED: WarePiece[] = [
  {
    no: 1,
    weight: 620,
    lip: 4,
    seam: {
      value: { ko: '1번은 앞쪽', en: 'No. 1: front' },
      note: { ko: '앞쪽에서 뗐어요', en: 'Ends at the front' },
      text: { ko: '붓을 떼며 생긴 톱니가 앞에 또렷해요. 왼쪽으로 돌며 흙물이 말라 결이 성글어져요.', en: 'The jagged edge is easy to see. The streaks thin out to the left, where the slip ran dry.' },
    },
  },
  {
    no: 2,
    weight: 634,
    lip: 4.2,
    seam: {
      value: { ko: '2번은 왼쪽 앞', en: 'No. 2: front left' },
      note: { ko: '왼쪽 앞에서 뗐어요', en: 'Ends at the front left' },
      text: { ko: '붓이 왼쪽 앞에서 멈췄어요. 톱니 오른쪽부터 새로 묻힌 흙물이라 더 희어요.', en: 'The brush stopped at the front left. To its right the slip is fresh, so it is whiter.' },
    },
  },
  {
    no: 3,
    weight: 598,
    lip: 3.8,
    seam: {
      value: { ko: '3번은 맞은편', en: 'No. 3: far side' },
      note: { ko: '맞은편에서 뗐어요', en: 'Ends on the far side' },
      text: { ko: '맞은편 안쪽에서 뗐어요. 앉은 사람 눈에 톱니가 바로 보이고, 겉은 끊긴 데 없이 돌아가요.', en: 'It ends inside the far wall, where you see it as you eat. The outside runs unbroken.' },
    },
  },
]
