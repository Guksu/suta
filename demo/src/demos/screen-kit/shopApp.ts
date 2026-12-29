import { boilOf, dishOf, payFor, PAN, type Text } from './siteData'
import type { Lang } from '../../i18n'

/* 국수집 손님 앱 다섯 화면이 함께 쓰는 자료 — 다섯 화면은 한 주문의 이야기다.
 * 상세에서 바지락칼국수 두 그릇을 담고 → 장바구니에서 36,500원을 내고 → 홈과 주문 내역에서 18:57을 기다린다.
 * 메뉴·값·사진·삶는 시간은 웹 데모(siteData.ts)와 같은 것을 쓴다. 금액은 어디에서도 손으로 적지 않고 여기서 센다 */

/** 데모 안에서는 이동하지 않는다 — 링크는 모두 이 쪽에 머문다 */
export const HERE = '#/screen-kit'

/** 가져갈 때와 지금 — 만두는 8분을 삶으니 18:49에 넣었고, 지금은 18:50이다 */
export const PICKUP_AT = '18:57'
export const MINUTES_LEFT = 7
/** 지금 솥에 든 것 */
export const IN_POT = 'mandu'

export type OrderLine = { id: string; count: number; /** 고른 옵션까지 더한 한 개 값 */ each: number }

/** 다섯 화면의 주인공 — 상세에서 고르고, 장바구니와 주문 사진의 맨 앞에 선다 */
export const MAIN = 'bajirak'
/** 김가루를 더 골랐다 */
export const LAVER = 500

export const ORDER: OrderLine[] = [
  { id: MAIN, count: 2, each: payFor(dishOf(MAIN)) + LAVER },
  { id: 'mandu', count: 1, each: payFor(dishOf('mandu')) },
  { id: 'gamja', count: 1, each: payFor(dishOf('gamja')) },
]

export const totalOf = (lines: readonly OrderLine[]) => lines.reduce((sum, { count, each }) => sum + count * each, 0)

/** 개수 앞에 오는 짧은 이름 — "손만두 6개 1"처럼 두 수가 붙지 않게 파는 단위를 뗀다 */
export const shortName = ({ id, lang }: { id: string; lang: Lang }) => dishOf(id).name[lang].replace(lang === 'en' ? /, \d+\s*pcs$/ : / \d+[개장]$/, '')

/** "바지락칼국수 2, 손만두 1, 감자전 1" — 개수만 아랫줄로 떨어지지 않게 붙임 빈칸 */
export const namesOf = ({ lines, lang }: { lines: readonly { id: string; count: number }[]; lang: Lang }) => lines.map(({ id, count }) => `${shortName({ id, lang })}\u00a0${count}`).join(', ')

/** 메뉴마다 다른 사실 하나 — 이 가게는 주문을 받고 나서 삶고 부친다. 그 시간이 메뉴의 단위다 */
export const cookNote = ({ id, lang }: { id: string; lang: Lang }) => {
  const minutes = boilOf(id)?.minutes
  if (minutes) return lang === 'en' ? `Boiled ${minutes} min` : `${minutes}분 삶음`
  if (PAN.dishes.includes(id)) return lang === 'en' ? 'Fried to order' : '주문 뒤 부침'
  return undefined
}

export const SHOP_LINE: Text = { ko: '성수역 3번 출구에서 8분', en: '8 min from Seongsu Station' }
