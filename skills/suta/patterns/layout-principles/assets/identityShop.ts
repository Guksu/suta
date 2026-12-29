/**
 * layout-principles — 가게의 머리와 바닥글(의존성 0).
 *
 * 왜: 상품이 많은 가게를 여럿 만들면 파는 것이 달라도 머리는 모두 "왼쪽 이름 · 갈래 · 회색 검색칸 · 가방", 바닥글은 모두 회색 네 칸이었다.
 * 두 가게를 나란히 놓으면 한 회사의 템플릿으로 보인다. 실제 가게 44곳의 데스크톱 머리는 한 줄 20 · 찾는 칸과 갈래가 다른 층에 선 것 13 · 이름이 가운데 9 · 그 밖 2로 갈렸다.
 * 어떻게: 상품 수와 손님이 고르는 법이 쓸 수 있는 모습을 거르고, 남은 것 가운데 서비스 이름이 고른다. 업무 도구의 틀(identityDesk.ts)과 같은 짜임이다.
 * 무엇을 정하지 않나: 색, 상품 목록과 상세의 꼴(catalog-shapes.md가 파는 것에서 고른다). 로고를 받았으면 그 로고를 그대로 쓴다.
 *
 * 명령은 scripts/identity.mjs '이름' --items 240 --by filter, 그리는 것은 screen-kit의 ScreenKitShopHead.tsx·screen-kit-shop-head.css(한 줄 머리와 여러 칸 바닥글은 ScreenKitSite.tsx).
 */
import { drawOf, normalizeName } from './identity.ts'

export type ShopHeadId = 'bar' | 'centre' | 'finder'
export type ShopToolsId = 'word' | 'icon'
export type ShopFootId = 'columns' | 'name' | 'cloth'
/** 손님이 고르는 법 — 눈으로(모양·색) · 한 숫자나 규격으로(지름·굵기·호수) · 조건 여러 개로 거른다(브랜드·상태·용도) */
export type ShopBy = 'eye' | 'number' | 'filter'
export type Shop = { head: ShopHeadId; tools: ShopToolsId; foot: ShopFootId }
/** 가게 하나의 조건 — 쪽마다가 아니라 가게 전체로 한 번 센다 */
export type ShopGoods = { items: number; by: ShopBy }

/** 이보다 많으면 거르는 가게의 찾는 칸이 눌러야 열리는 자리에 있을 수 없다 */
const FILTER_MANY = 40
/** 한 숫자로 고르는 가게는 목록이 이미 줄을 서 있어 더 버틴다 */
const NUMBER_MANY = 100
/** 이만큼은 있어야 고르기 칸이 고를 것보다 적다 */
const FINDER_FROM = 12
/** 눈으로 고르는 가게도 이만큼 많으면 낱말이 길이다 */
const WORDS_FROM = 300
/** 안내와 갈래 링크를 네 칸으로 나눌 만한 가게 */
const COLUMNS_FROM = 100

/** 머리 셋 — 비중과 위의 문턱은 판단값이다. 센 수를 그대로 비중으로 쓰면 다시 한 줄에 몰린다 */
export const SHOP_HEADS: Record<ShopHeadId, { label: string; weight: number; tools: ShopToolsId[]; fits: (goods: ShopGoods) => boolean }> = {
  bar: { label: '한 줄 — 왼쪽 이름 · 갈래 · 검색칸과 가방', weight: 3, tools: ['icon'], fits: () => true },
  centre: {
    label: '이름이 가운데 — 왼쪽 갈래, 오른쪽 찾기와 장바구니. 찾는 칸은 눌러야 열린다',
    weight: 3,
    tools: ['word', 'icon'],
    fits: ({ items, by }) => by === 'eye' || items <= (by === 'number' ? NUMBER_MANY : FILTER_MANY),
  },
  finder: {
    label: '두 층 — 창의 위 끝에 걸린 큰 이름, 아래층에 늘 서 있는 찾는 칸',
    weight: 4,
    tools: ['word', 'icon'],
    fits: ({ items, by }) => items >= (by === 'eye' ? WORDS_FROM : FINDER_FROM),
  },
}

/** 찾기·장바구니의 모습 — 장바구니를 글자로만 쓴 가게는 44곳 가운데 9곳이지만 반씩 준다. 글자는 뜻이 분명하고, 그린 이름 옆에서 덜 붐빈다 */
export const SHOP_TOOLS: Record<ShopToolsId, string> = { word: '글자', icon: '아이콘' }

/** 바닥글 셋 — 비중은 세지 않은 판단값이다. 어느 것이나 사업자 정보와 약관 링크가 든다 */
export const SHOP_FOOTS: Record<ShopFootId, { label: string; weight: number; fits: (goods: ShopGoods) => boolean }> = {
  columns: { label: '여러 칸 링크', weight: 2, fits: ({ items }) => items >= COLUMNS_FROM },
  name: { label: '두 덩이 글 아래 화면 폭을 채우는 이름', weight: 3, fits: () => true },
  cloth: { label: '가까이 찍은 상품 사진 위에 다시 걸린 이름과 전화번호', weight: 3, fits: () => true },
}

/** 그 가게가 쓸 수 있는 머리 — 늘 둘 이상이다 */
export const shopHeadsFor = (goods: ShopGoods) => (Object.keys(SHOP_HEADS) as ShopHeadId[]).filter((id) => SHOP_HEADS[id].fits(goods))
export const shopFootsFor = (goods: ShopGoods) => (Object.keys(SHOP_FOOTS) as ShopFootId[]).filter((id) => SHOP_FOOTS[id].fits(goods))

/** 후보마다 따로 뽑아 차례를 세운다(비중 있는 순위 뽑기) — 후보 하나가 빠져도 나머지의 차례가 그대로라, 상품을 더 들였다고 머리가 바뀌지 않는다 */
const ranked = <T extends string>({ name, axis, options }: { name: string; axis: string; options: Array<[T, number]> }): T[] =>
  options
    .map(([id, weight]) => ({ id, score: Math.log(Math.max(drawOf({ name, axis: `${axis}:${id}` }), Number.EPSILON)) / weight }))
    .sort((a, b) => b.score - a.score)
    .map((one) => one.id)

/** 서비스 이름 + 파는 것의 조건 → 머리·도구·바닥글. 같은 이름과 조건이면 늘 같다. variant를 올리면 머리도 바닥글도 다른 다음 후보다 */
export const pickShop = ({ name, goods, variant = 1, fixed = {} }: { name: string; goods: ShopGoods; variant?: number; fixed?: Partial<Shop> }): Shop => {
  const seed = normalizeName(name)
  const at = <T,>(list: T[]) => list[(variant - 1) % list.length]
  const head = fixed.head ?? at(ranked({ name: seed, axis: 'shop-head', options: shopHeadsFor(goods).map((id) => [id, SHOP_HEADS[id].weight]) }))
  const foot = fixed.foot ?? at(ranked({ name: seed, axis: 'shop-foot', options: shopFootsFor(goods).map((id) => [id, SHOP_FOOTS[id].weight]) }))
  const tools = fixed.tools ?? at(ranked({ name: seed, axis: 'shop-tools', options: SHOP_HEADS[head].tools.map((id) => [id, 1]) }))
  return { head, tools, foot }
}

/** 한 줄 설명 */
export const describeShop = ({ head, tools, foot }: Shop) => `머리는 ${SHOP_HEADS[head].label} · 도구는 ${SHOP_TOOLS[tools]} · 바닥글은 ${SHOP_FOOTS[foot].label}`

/** DESIGN.md에 적을 줄 — 다음 화면이 같은 머리와 바닥글을 이어받게 한다 */
export const formatShopNote = ({ head, tools, foot }: Shop) =>
  [
    `- 가게 머리: ${SHOP_HEADS[head].label}(${head === 'bar' ? 'React는 `<SiteHeader>`' : `\`data-look="${head}"\`, React는 \`<ShopHead look="${head}" tools="${tools}">\``}). 찾기·장바구니는 ${SHOP_TOOLS[tools]}. 모든 쪽이 이 머리다`,
    `- 가게 바닥글: ${SHOP_FOOTS[foot].label}(${foot === 'columns' ? 'React는 `<SiteFooter>`' : `\`data-look="${foot}"\`, React는 \`<ShopFoot look="${foot}">\``})${foot === 'cloth' ? '. 상품을 가까이 찍은 사진이 없으면 `--foot name`' : ''}`,
    '',
  ].join('\n')
