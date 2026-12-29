/* 상품의 치수를 화면의 크기로 옮긴다 — screen-kit-catalog.css의 한 눈금의 벽(scale)과 같은 축척 진열(lineup), 상세의 벽(wall)과 치수 띠가 쓴다.
 *
 * 왜 셈이 따로 있는가: 사진을 칸에 꽉 채우면 60cm 등과 9cm 등이 같은 크기로 보인다. 크기로 고르는 물건은 "치수 × 한 배율"로 그려야
 * 이름을 읽기 전에 갈린다. 배율을 눈으로 고르면 상품이 바뀔 때 가장 큰 것이 칸을 넘거나 작은 것이 점이 된다.
 * 그래서 배율 하나를 자료에서 셈하고, 그 배율로는 너무 작은 것이 무엇인지 알려 준다.
 *
 * 치수의 단위는 cm든 mm든 하나면 된다. unit은 "1단위가 몇 px인가"다. 화면(DOM)을 건드리지 않는 순수 함수다. */

import { textEm } from './fitText'

export type Sized = { id: string; width: number; height: number }

/** 칸의 최소 폭과 사이 — 글이 한 낱말씩 꺾이지 않는 폭이다. CSS의 --kit-catalog-cell·--kit-catalog-gap과 같은 값 */
export const CELL = 176
export const GAP = 24
/** 이보다 작게 그려지면 무엇인지 알아보지 못한다 */
export const SMALLEST = 56
const UNIT_STEP = 0.1

const floorStep = (value: number) => Math.floor(value / UNIT_STEP + 1e-6) * UNIT_STEP
const tidy = (value: number) => Math.round(value * 100) / 100
const cellOf = ({ width, unit, min }: { width: number; unit: number; min: number }) => Math.max(min, width * unit)

/** 벽의 배율 — 가장 큰 것이 높이 block 안에 들고, 가장 넓은 perRow개가 한 줄(inline)에 서는 가장 큰 값.
 * 칸은 min보다 좁아지지 않으므로 perRow × min이 이미 넘치면 넓은 것 하나가 줄에 드는 배율까지만 본다 */
export const wallUnit = ({ items, inline, block, perRow = 5, min = CELL, gap = GAP }: { items: Sized[]; inline: number; block: number; perRow?: number; min?: number; gap?: number }) => {
  const tallest = Math.max(0, ...items.map((item) => item.height))
  const widths = items.map((item) => item.width).sort((a, b) => b - a)
  const widest = widths[0] ?? 0
  if (!(tallest > 0) || !(widest > 0) || inline <= 0 || block <= 0) return 0
  const fits = (unit: number) => {
    const row = widths.slice(0, perRow)
    return row.reduce((sum, width) => sum + cellOf({ width, unit, min }), 0) + gap * (row.length - 1) <= inline
  }
  const top = floorStep(Math.min(block / tallest, inline / widest))
  if (widths.slice(0, perRow).length * (min + gap) - gap > inline) return tidy(top)
  let unit = top
  while (unit > UNIT_STEP && !fits(unit)) unit -= UNIT_STEP
  return tidy(unit)
}

export type WallRow<T extends Sized> = { items: T[]; height: number }

/** 줄 나누기 — 차례를 지키며 담을 수 있는 만큼 담는다. CSS의 flex-wrap과 같은 규칙이라, 화면을 재지 않고도 몇 줄이 되는지 안다 */
export const packRows = <T extends Sized>({ items, inline, unit, min = CELL, gap = GAP }: { items: T[]; inline: number; unit: number; min?: number; gap?: number }): WallRow<T>[] => {
  const rows: WallRow<T>[] = []
  let used = 0
  for (const item of items) {
    const cell = cellOf({ width: item.width, unit, min })
    const row = rows.at(-1)
    if (row && used + gap + cell <= inline) {
      row.items.push(item)
      row.height = Math.max(row.height, item.height)
      used += gap + cell
    } else {
      rows.push({ items: [item], height: item.height })
      used = cell
    }
  }
  return rows
}

/** 줄의 첫 칸인가 — 눈금 숫자는 줄마다 한 번, 첫 칸에만 선다. 칸의 offsetTop을 넘긴다(폭이 바뀌면 줄이 달라져 미리 셈하지 않고 읽는다) */
export const rowStarts = (tops: number[]) => tops.map((top, index) => index === 0 || Math.abs(top - (tops[index - 1] ?? top)) > 1)

/** 눈금의 간격 — 1·2·5의 배수 가운데 least(px)보다 벌어지는 가장 작은 값. 촘촘한 눈금은 물건보다 먼저 보인다 */
export const rulerStep = ({ unit, least = 56 }: { unit: number; least?: number }) => {
  if (!(unit > 0)) return 0
  for (let power = 1; power <= 1e6; power *= 10) for (const digit of [1, 2, 5]) if (digit * power * unit >= least) return digit * power
  return 0
}

/** 눈금 숫자 — 바닥(0)은 적지 않는다 */
export const rulerTicks = ({ height, step }: { height: number; step: number }) =>
  step > 0 ? Array.from({ length: Math.floor(height / step + 1e-9) }, (_, index) => (index + 1) * step) : []

/** 이 묶음을 몇 배로 키워야 가장 작은 것도 floor(px)를 넘는가. 정수 배만 쓴다 — "2배로 그렸어요"라고 적을 수 있게 */
export const zoomFor = ({ items, unit, floor = SMALLEST }: { items: Sized[]; unit: number; floor?: number }) => {
  const least = Math.min(...items.map((item) => Math.max(item.width, item.height)))
  if (items.length === 0 || !(least * unit > 0)) return 1
  return Math.max(1, Math.ceil(floor / (least * unit) - 1e-9))
}

/** 한 배율로는 너무 작은 것만 따로 모은다. 작은 묶음은 한 번만 키우고, 화면에 몇 배인지 적는다.
 * 모두 작으면 나누지 않는다 — 배율을 잘못 고른 것이라 wallUnit을 다시 부른다 */
export const splitSmall = <T extends Sized>({ items, unit, floor = SMALLEST }: { items: T[]; unit: number; floor?: number }) => {
  const small = items.filter((item) => Math.max(item.width, item.height) * unit < floor)
  if (small.length === 0 || small.length === items.length) return { rest: items, small: [] as T[], zoom: 1 }
  return { rest: items.filter((item) => !small.includes(item)), small, zoom: zoomFor({ items: small, unit, floor }) }
}

/** 같은 축척 진열의 배율 — 가장 넓은 것이 칸을, 가장 높은 것이 사진 자리를 채운다. 칸 폭의 share(45%)보다 좁게 그려지는 것을 함께 알려 준다.
 * tooSmall이 여럿이면 크기 차이가 이 꼴에 맞지 않는 것이다. 배율을 속이지 말고 다른 꼴(scale·swatches)을 고른다 */
export const lineupUnit = ({ items, cell, block, share = 0.45 }: { items: Sized[]; cell: number; block: number; share?: number }) => {
  const tallest = Math.max(0, ...items.map((item) => item.height))
  const widest = Math.max(0, ...items.map((item) => item.width))
  if (!(tallest > 0) || !(widest > 0)) return { unit: 0, tooSmall: [] as string[] }
  const unit = tidy(floorStep(Math.min(cell / widest, block / tallest)))
  return { unit, tooSmall: items.filter((item) => item.width * unit < cell * share).map((item) => item.id) }
}

/** 폰의 진열 배율 — 넷 가운데 셋 이상이 한 칸에 드는 크기로 맞추고, 그보다 넓은 것은 두 칸을 쓴다(broad). 가장 넓은 하나에 맞추면 나머지가 모두 작아진다 */
export const lineupPhone = ({ items, cell, gap, block }: { items: Sized[]; cell: number; gap: number; block: number }) => {
  const widths = items.map((item) => item.width).sort((a, b) => a - b)
  const most = widths[Math.ceil((widths.length - 1) * 0.75)] ?? 0
  const tallest = Math.max(0, ...items.map((item) => item.height))
  if (!(most > 0) || !(tallest > 0)) return { unit: 0, broad: [] as string[] }
  const unit = tidy(floorStep(Math.min(cell / most, (cell * 2 + gap) / Math.max(...widths), block / tallest)))
  return { unit, broad: items.filter((item) => item.width * unit > cell).map((item) => item.id) }
}

/** 이름이 가장 길 때의 줄 수 — 한 벽에 선 칸들의 글 높이가 다르면 바닥선이 어긋난다. 글자 폭을 어림해 자리를 미리 비운다(서버에서도 같은 값) */
export const captionLines = ({ items, unit, min = CELL, size = 15, most = 3 }: { items: (Sized & { name: string })[]; unit: number; min?: number; size?: number; most?: number }) => {
  const lines = items.map((item) => Math.ceil((textEm({ text: item.name }) * size) / cellOf({ width: item.width, unit, min })))
  return Math.min(most, Math.max(1, ...lines))
}

export type PhotoBox = { left: number; top: number; right: number; bottom: number }

const percent = (value: number) => `${tidy(Math.min(1, Math.max(0, value)) * 100)}%`

/** 사진 속 물건의 바깥 끝(0~1) → 치수선이 물러날 거리. 배경을 딴 뒤 여백 없이 자른 사진이면 비워 둔다 */
export const boxInsets = (box: PhotoBox = { left: 0, top: 0, right: 1, bottom: 1 }) => ({
  left: percent(box.left),
  top: percent(box.top),
  right: percent(1 - box.right),
  bottom: percent(1 - box.bottom),
})
