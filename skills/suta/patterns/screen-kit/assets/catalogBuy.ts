/* 고른 것에 따라 바뀌는 답을 셈한다 — screen-kit-catalog.css의 조건 기둥(facets)·규격 목록(specs)과 screen-kit-catalog-buy.css의 사는 칸이 쓴다.
 *
 * 왜 셈이 따로 있는가: 목록의 개수, 묶음의 한 개 값, 받는 날을 손으로 적으면 상품이 바뀔 때 한쪽만 바뀐다.
 * "2~3일 걸려요"보다 "3월 11일 목요일에 받아요"가 사는 사람의 물음에 답한다. 화면(DOM)을 건드리지 않는 순수 함수다. */

/* ================ 조건 ================ */

export type FacetOption = { value: string; label: string }
export type FacetGroup = { id: string; label: string; options: FacetOption[] }
/** 묶음 이름 → 고른 값들. 고르지 않은 묶음은 들어 있지 않다 */
export type Chosen = Record<string, string[]>
/** 상품이 가진 조건 — 한 상품이 여러 값에 들 수 있다(다는 곳: 방문·상자) */
export type Faceted = { facets: Record<string, string[]> }

const matches = ({ item, chosen, except }: { item: Faceted; chosen: Chosen; except?: string }) =>
  Object.entries(chosen).every(([group, values]) => group === except || values.length === 0 || values.some((value) => item.facets[group]?.includes(value)))

/** 한 묶음 안에서는 어느 하나, 묶음끼리는 모두 */
export const filterByFacets = <T extends Faceted>({ items, chosen }: { items: T[]; chosen: Chosen }) => items.filter((item) => matches({ item, chosen }))

/** 값 옆의 개수 — "이것을 고르면 몇 개가 남는가". 같은 묶음에서 이미 고른 것은 빼고 센다(빼지 않으면 옆 값이 모두 0이 된다) */
export const facetCounts = ({ items, groups, chosen }: { items: Faceted[]; groups: FacetGroup[]; chosen: Chosen }) =>
  Object.fromEntries(
    groups.map((group) => {
      const left = items.filter((item) => matches({ item, chosen, except: group.id }))
      return [group.id, Object.fromEntries(group.options.map((option) => [option.value, left.filter((item) => item.facets[group.id]?.includes(option.value)).length]))]
    }),
  ) as Record<string, Record<string, number>>

export const toggleFacet = ({ chosen, group, value }: { chosen: Chosen; group: string; value: string }): Chosen => {
  const now = chosen[group] ?? []
  const next = now.includes(value) ? now.filter((each) => each !== value) : [...now, value]
  const { [group]: _dropped, ...rest } = chosen
  return next.length > 0 ? { ...rest, [group]: next } : rest
}

/** 고른 조건을 지울 수 있는 글자 줄로 — 고른 차례가 아니라 기둥에 보이는 차례다 */
export const chosenWords = ({ groups, chosen }: { groups: FacetGroup[]; chosen: Chosen }) =>
  groups.flatMap((group) => group.options.filter((option) => chosen[group.id]?.includes(option.value)).map((option) => ({ group: group.id, groupLabel: group.label, ...option })))

/** 주소에서 읽은 조건 가운데 지금 없는 묶음·값을 치운다 — 오래된 링크가 0개짜리 목록을 열지 않게 */
export const tidyChosen = ({ groups, chosen }: { groups: FacetGroup[]; chosen: Chosen }): Chosen =>
  Object.fromEntries(
    groups
      .map((group) => [group.id, (chosen[group.id] ?? []).filter((value) => group.options.some((option) => option.value === value))] as const)
      .filter(([, values]) => values.length > 0),
  )

/* ================ 값 ================ */

export type CatalogLang = 'ko' | 'en'

/** 묶음의 한 개 값. 10원보다 싸면 한 자리까지 — 나사는 7.8원과 8.2원이 갈린다 */
export const perPiece = ({ price, count }: { price: number; count: number }) => {
  if (!(count > 0)) return price
  const each = price / count
  return each < 10 ? Math.round(each * 10) / 10 : Math.round(each)
}

/** "한 개 25원". 하나짜리 묶음은 값과 같은 말이라 비운다 */
export const unitWords = ({ price, count, lang = 'ko' }: { price: number; count: number; lang?: CatalogLang }) => {
  if (count <= 1) return ''
  const each = perPiece({ price, count }).toLocaleString('en-US')
  return lang === 'ko' ? `한 개 ${each}원` : `₩${each} each`
}

/** 할인율 — 두 값에서 셈하고 내림한다(17.5%를 18%라고 적지 않는다). 할인이 아니면 0 */
export const salePercent = ({ price, was }: { price: number; was?: number }) => (was && was > price ? Math.floor(((was - price) / was) * 100 + 1e-9) : 0)

/** 담는 버튼의 말 — "62cm 39,000원 장바구니에 담기". 고르는 칸이 화면 밖에 있어도 버튼만 보고 무엇을 얼마에 담는지 안다 */
export const cartWords = ({ picked = [], price, count = 1, lang = 'ko' }: { picked?: string | string[]; price: number; count?: number; lang?: CatalogLang }) => {
  const names = [picked].flat().filter(Boolean).join(' ')
  const total = (price * count).toLocaleString('en-US')
  if (lang === 'en') return `Add ${[names, count > 1 ? `× ${count}` : ''].filter(Boolean).join(' ')}${names || count > 1 ? ' ' : ''}to cart, ₩${total}`
  return [names, count > 1 ? `${count}개` : '', `${total}원 장바구니에 담기`].filter(Boolean).join(' ')
}

/* ================ 날짜 ================ */

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']
const keyOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
/** 낮 12시로 맞춰 옮긴다 — 자정을 쓰면 서머타임이 있는 곳에서 하루가 밀린다 */
const plusDays = ({ date, days }: { date: Date; days: number }) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12)
/** 보내는 날을 찾는 끝 — 요일이 하나도 없거나 쉬는 날이 길어도 여기서 멈춘다 */
const FAR = 60

export type ShipRule = {
  now: Date
  /** 이 시(0~24)부터는 다음 날로 넘어간다. 24면 그날 안 */
  cutoff?: number
  /** 보내는 요일 — 0이 일요일 */
  shipDays?: number[]
  /** 쉬는 날 — "2027-03-01" */
  closed?: string[]
  /** 보낸 날부터 받는 날까지 */
  transit?: number
  /** 받지 못하는 요일 — 0이 일요일 */
  noArrive?: number[]
}

/** 지금 사면 언제 보내고 언제 받는가 */
export const shipDates = ({ now, cutoff = 14, shipDays = [1, 2, 3, 4, 5], closed = [], transit = 1, noArrive = [0] }: ShipRule) => {
  const today = plusDays({ date: now, days: 0 })
  const start = now.getHours() < cutoff ? 0 : 1
  const next = ({ from, days, ok }: { from: Date; days: number; ok: (date: Date) => boolean }) => {
    for (let step = days; step < days + FAR; step += 1) {
      const date = plusDays({ date: from, days: step })
      if (ok(date)) return date
    }
    return from
  }
  const ship = next({ from: today, days: start, ok: (date) => shipDays.includes(date.getDay()) && !closed.includes(keyOf(date)) })
  return { ship, arrive: next({ from: ship, days: transit, ok: (date) => !noArrive.includes(date.getDay()) }) }
}

/** "3월 11일 목요일" */
export const dateWords = ({ date, lang = 'ko' }: { date: Date; lang?: CatalogLang }) =>
  lang === 'ko'
    ? `${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]}`
    : date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

/* ================ 한 해 띠 ================ */

export type MonthRange = { from: number; to: number }

/** 달의 범위 → 열두 칸 위의 토막. 11월~2월처럼 해를 넘기면 두 토막이다 */
export const monthSpans = (ranges: MonthRange | MonthRange[]) =>
  [ranges]
    .flat()
    .flatMap(({ from, to }) => (from <= to ? [{ start: from, span: to - from + 1 }] : [{ start: 1, span: to }, { start: from, span: 13 - from }]))
    .sort((a, b) => a.start - b.start)

/* ================ 지나친 뒤의 막대 ================ */

export type Edges = { top: number; bottom: number }

/** 담는 버튼이 머리(head) 위로 지나간 뒤부터 바닥글(end) 앞까지만 막대가 선다 — 같은 버튼이 한 화면에 둘이 되지 않게.
 * early면 버튼이 아직 아래에 있을 때도 선다(폰 — 사진 아래의 버튼까지 내려가지 않아도 담을 수 있다) */
export const buyBarVisible = ({ button, end, view, head = 0, early = false }: { button: Edges; end?: { top: number }; view: Edges; head?: number; early?: boolean }) => {
  if (end && end.top < view.bottom) return false
  const passed = button.bottom <= view.top + head
  return passed || (early && button.top >= view.bottom)
}
