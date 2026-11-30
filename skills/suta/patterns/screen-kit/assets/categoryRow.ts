/* screen-kit — 사진 분류 줄을 쓸지, 채운 칩 줄로 그릴지 정한다. 프레임워크 무관, 의존성 0.
 *
 * 사진 분류 줄(.kit-categories)은 칸 폭 66 고정 + 이름 13px 한 줄이다. 그래서 세 경우에는 칩 줄(.kit-chips)이 맞다.
 *   1. 받은 사진이 하나도 없다 — 회색 원 + 아이콘만 늘어선 줄은 칩 줄보다 정보가 적다.
 *      사진이 없는 분류가 몇 개 섞인 것은 괜찮다 — 그 칸만 회색 원 + 선 아이콘으로 채운다(줄 전체를 바꾸지 않는다).
 *   2. 이름 하나라도 66 칸의 한 줄을 넘는다 — 한글 다섯 자까지. 말줄임으로 자르면 분류 이름을 읽을 수 없다.
 *   3. 분류가 10개를 넘는다 — 한 화면에 다섯 칸 남짓이라 넘겨서 찾기 어렵다.
 * 분류가 아니라 거르는 조건(맵기·1인분)인지는 글자로 알 수 없다 — 그것은 화면을 만드는 쪽이 정한다(칩 줄).
 * 칩 줄로 그리면 채운 고름이 그 줄이 되므로, 정렬은 칩 줄이 아니라 목록 머리의 글자 버튼(.kit-list-sort)으로 내린다. */

/** 이름이 한 줄에 드는 폭 — 66px 칸 ÷ 13px 글자 ≈ 5.07em. 한글 다섯 자까지 */
export const CATEGORY_LABEL_MAX_EM = 5

/** 사진 분류 줄로 그리는 분류 수의 한도("전체"는 세지 않는다) */
export const CATEGORY_MAX_COUNT = 10

export type CategoryRowKind = 'photo' | 'chips'

/* 글자 한 자의 폭(글자 크기 배수) — 굵게(700) 고른 상태에서 잰 값을 반올림 위로 어림했다.
 * 한글·한자·가나·전각은 1em, 라틴 대문자·숫자 0.65, 소문자 0.56, 빈칸·가운뎃점·붙임표 같은 좁은 기호 0.3 */
const NARROW = /[\s·・.,\-–'’&/()]/
const WIDE = /[ᄀ-ᇿ⺀-鿿가-힯豈-﫿＀-￯]/
const UPPER_OR_DIGIT = /[A-Z0-9%#@]/

/** 이름이 차지할 폭의 어림(em). 실제 글꼴마다 조금씩 다르다 — 한도 근처의 이름은 화면에서 확인한다 */
export const categoryLabelEm = (label: string): number => {
  let em = 0
  for (const char of label.trim()) {
    if (WIDE.test(char)) em += 1
    else if (NARROW.test(char)) em += 0.3
    else if (UPPER_OR_DIGIT.test(char)) em += 0.65
    else em += 0.56
  }
  return Math.round(em * 100) / 100
}

/** 분류("전체" 빼고)의 이름·사진으로 줄의 꼴을 고른다. 칸을 넓혀 쓰면 maxLabelEm을 바꿔 준다 */
export const categoryRowKind = ({
  categories,
  maxLabelEm = CATEGORY_LABEL_MAX_EM,
  maxCount = CATEGORY_MAX_COUNT,
}: {
  categories: ReadonlyArray<{ label: string; photo?: string | null }>
  maxLabelEm?: number
  maxCount?: number
}): CategoryRowKind => {
  if (categories.length === 0 || categories.length > maxCount) return 'chips'
  if (!categories.some((category) => (category.photo ?? '').trim() !== '')) return 'chips'
  if (categories.some((category) => categoryLabelEm(category.label) > maxLabelEm)) return 'chips'
  return 'photo'
}

/* ---------------- 넘기는 줄의 끝 칸 ----------------
 * 칸 폭은 고정(66)이라, 줄의 폭에 따라 끝 칸이 거의 다 보이거나(넘길 것이 없어 보인다) 거의 안 보인다.
 * 끝 칸이 반쯤 보여야 손님이 옆으로 넘길 수 있다는 것을 안다 — 칸 폭은 두고 간격만 조금 벌려 맞춘다.
 * 390 화면(앞 여백 16)은 기본 간격 2만으로 여섯째 칸이 반쯤 보인다. 칸이 줄에 다 들어가면 간격은 기본 그대로다. */

/** 끝 칸이 이만큼 보이면 그대로 둔다(칸 폭의 비율) */
const FRACTION_MIN = 0.35
const FRACTION_MAX = 0.65
/** 맞출 때 겨누는 비율 */
const FRACTION_TARGET = 0.5

/** 끝 칸이 반쯤 보이게 하는 간격(px). available은 줄의 보이는 폭에서 앞 여백을 뺀 값 */
export const categoryRowGap = ({
  available,
  count,
  cell = 66,
  minGap = 2,
  maxGap = 24,
}: {
  available: number
  count: number
  cell?: number
  minGap?: number
  maxGap?: number
}): number => {
  if (count * cell + (count - 1) * minGap <= available || available < cell) return minGap
  const step = cell + minGap
  const whole = Math.floor(available / step)
  const fraction = (available - whole * step) / cell
  if (fraction >= FRACTION_MIN && fraction <= FRACTION_MAX) return minGap
  // 많이 보이면 그 칸을, 거의 안 보이면 하나 앞 칸을 반쯤 걸치게 한다
  const shown = fraction > FRACTION_MAX ? whole : whole - 1
  if (shown < 1) return minGap
  const gap = (available - FRACTION_TARGET * cell) / shown - cell
  return Math.round(Math.min(maxGap, Math.max(minGap, gap)) * 10) / 10
}

/** 사진 분류 줄(.kit-categories)에 붙인다 — 폭이 바뀌거나 칸을 다시 그릴 때마다 끝 칸 간격을 맞추고(--_kit-category-fit-gap),
 * 키보드로 옮긴 칸이 줄 끝에 걸려 있으면 줄을 넘겨 칸 전체를 보인다. 떼는 함수를 돌려준다.
 * JS가 없으면 목록 CSS의 폭 구간 규칙이 같은 식으로 어림한다(구간 밖은 기본 간격 2).
 *
 * 순수 JS(타입 표기만 벗겨 categoryRow.js로 둔다):
 *   import { fitCategoryRow } from './categoryRow.js'
 *   for (const row of document.querySelectorAll('.kit-categories')) fitCategoryRow(row)
 * 칸을 JS로 나중에 그려도 된다 — 줄의 자식이 바뀌면 다시 잰다 */
export const fitCategoryRow = (row: HTMLElement): (() => void) => {
  const update = () => {
    const cells = row.querySelectorAll<HTMLElement>('.kit-category')
    if (cells.length === 0) return
    const style = getComputedStyle(row)
    const start = parseFloat(style.paddingInlineStart) || 0
    const minGap = parseFloat(style.getPropertyValue('--kit-category-gap')) || 2
    const gap = categoryRowGap({ available: row.clientWidth - start, count: cells.length, cell: cells[0].offsetWidth, minGap })
    row.style.setProperty('--_kit-category-fit-gap', `${gap}px`)
  }
  // 브라우저는 반쯤 보이는 요소에 포커스가 가면 넘기지 않는다 — 걸친 칸이면 가장 가까운 쪽으로 넘긴다
  const reveal = (event: FocusEvent) => {
    const cell = event.target instanceof Element ? event.target.closest<HTMLElement>('.kit-category') : null
    if (!cell) return
    const cellBox = cell.getBoundingClientRect()
    const rowBox = row.getBoundingClientRect()
    if (cellBox.left < rowBox.left || cellBox.right > rowBox.right) cell.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
  observer?.observe(row)
  // 단독 HTML은 분류 칸을 데이터에서 JS로 그린다 — 칸이 없을 때 붙이면 폭이 바뀌기 전까지 간격을 맞추지 못한다
  const cellsChanged = typeof MutationObserver === 'undefined' ? null : new MutationObserver(update)
  cellsChanged?.observe(row, { childList: true })
  update()
  row.addEventListener('focusin', reveal)
  return () => {
    observer?.disconnect()
    cellsChanged?.disconnect()
    row.removeEventListener('focusin', reveal)
    row.style.removeProperty('--_kit-category-fit-gap')
  }
}
