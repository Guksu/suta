/* 큰 물건 하나에서 선을 뽑아 자리마다 사실을 적는 첫 장면(kit-point)의 셈 — screen-kit-catalog-point.css의 짝.
 *
 * 왜 셈이 따로 있는가: 선의 끝(물건)은 자료의 비율 좌표로 정해지지만 선의 처음(글)은 글이 몇 줄이 되는지에 달렸다.
 * 상품이 바뀌거나 영어로 바뀌면 글의 높이가 달라져, 눈으로 맞춘 자리는 겹치거나 선이 엉킨다.
 * 좌표는 모두 첫 장면의 왼쪽 위에서 잰 px이다. 화면(DOM)을 건드리지 않는 순수 함수다. */

export type PointSide = 'start' | 'end'
export type Spot = { x: number; y: number }

const tidy = (value: number) => Math.round(value * 10) / 10

/** 글이 설 쪽 — 자료가 정하지 않았으면 점에서 가까운 쪽. 선이 물건을 가로지르지 않는다 */
export const pointSide = ({ x, side }: { x: number; side?: PointSide }): PointSide => side ?? (x < 0.5 ? 'start' : 'end')

type Stack = { floor: number; ceiling: number; gap: number; lead: number }

const byHeight = (notes: { y: number }[]) => notes.map((_, index) => index).sort((a, b) => notes[a].y - notes[b].y)

/** 한쪽에 쌓는 글의 위 끝(px). 첫 줄의 가운데(lead)가 점의 높이에 오는 자리가 먼저고, 겹치면 아래로, 아래 끝을 넘으면 다시 위로 민다.
 * 모두 들지 않으면 겹치지 않는 쪽을 지키고 아래로 넘친다 */
export const stackNotes = ({ notes, floor, ceiling, gap, lead, order = byHeight(notes) }: Stack & { notes: { y: number; height: number }[]; order?: number[] }) => {
  const tops = new Array<number>(notes.length)
  let from = floor
  for (const index of order) {
    tops[index] = Math.max(notes[index].y - lead, from)
    from = tops[index] + notes[index].height + gap
  }
  let until = ceiling
  for (const index of [...order].reverse()) {
    tops[index] = Math.min(tops[index], until - notes[index].height)
    until = tops[index] - gap
  }
  from = floor
  for (const index of order) {
    tops[index] = tidy(Math.max(tops[index], from))
    from = tops[index] + notes[index].height + gap
  }
  return tops
}

/** 곧게 긋는 어긋남(px) — 이만큼은 글 첫 줄의 높이 안이라 점의 높이로 그어도 그 줄에서 나온 선으로 읽힌다 */
const SLIGHT = 8

/** 글의 가장자리(from)에서 점(to)까지 선이 지나는 자리 — 수평으로 가다가 점 앞에서 45도로 한 번 꺾는다. 조금 어긋난 것은 꺾지 않는다 */
const wireSpots = ({ from, to }: { from: Spot; to: Spot }): Spot[] => {
  const [x, y, toX, toY] = [from.x, from.y, to.x, to.y].map(tidy)
  const rise = Math.abs(toY - y)
  if (rise <= SLIGHT) return [{ x, y: toY }, { x: toX, y: toY }]
  const bend = rise >= Math.abs(toX - x) ? [] : [{ x: tidy(toX > x ? toX - rise : toX + rise), y }]
  return [{ x, y }, ...bend, { x: toX, y: toY }]
}

export const wirePath = (ends: { from: Spot; to: Spot }) =>
  wireSpots(ends)
    .map(({ x, y }, index, spots) => (index === 0 ? `M${x} ${y}` : y === spots[index - 1].y ? `H${x}` : `L${x} ${y}`))
    .join('')

const turn = (a: Spot, b: Spot, c: Spot) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
/** 두 선이 엇갈리는가 */
const crossed = (one: Spot[], other: Spot[]) =>
  one.slice(1).some((b, i) => other.slice(1).some((d, j) => turn(one[i], b, other[j]) * turn(one[i], b, d) < 0 && turn(other[j], d, one[i]) * turn(other[j], d, b) < 0))

const permute = (list: number[]): number[][] => (list.length < 2 ? [list] : list.flatMap((head, index) => permute(list.filter((_, other) => other !== index)).map((rest) => [head, ...rest])))

/** 한쪽 글의 위 끝(px) — 점의 높이 순서로 쌓되, 제목에 밀려 선끼리 엇갈리면 덜 엇갈리는 차례를 고른다. x는 글에서 선이 나오는 자리, spot은 짚는 점.
 * 한쪽의 글은 많아야 다섯이라 차례를 모두 견준다 */
export const placeNotes = ({ notes, ...stack }: Stack & { notes: { y: number; height: number; x: number; spot: Spot }[] }) => {
  const tried = (order: number[]) => {
    const tops = stackNotes({ notes, order, ...stack })
    const wires = notes.map(({ x, spot }, index) => wireSpots({ from: { x, y: tops[index] + stack.lead }, to: spot }))
    const knots = wires.reduce((sum, wire, index) => sum + wires.slice(index + 1).filter((other) => crossed(wire, other)).length, 0)
    return { tops, knots }
  }
  const natural = tried(byHeight(notes))
  if (natural.knots === 0 || notes.length > 5) return natural.tops
  return permute(byHeight(notes)).map(tried).reduce((best, one) => (one.knots < best.knots ? one : best), natural).tops
}

/** 폰의 이름표 높이와 점에서 떨어지는 거리(px) */
export const PHONE_LABEL = 24
const REACH: [number, number] = [38, 34]

/** 폰의 짧은 이름표가 설 가운데 자리 — 물건의 가운데에서 바깥으로. 화면 끝에서 멈추고, 앞의 이름표와 겹치면 바깥으로 더 간다. move는 자료가 정한 거리 */
export const phoneLabels = ({ points, centre, inline, block, edge = 8 }: { points: { x: number; y: number; width: number; move?: [number, number] }[]; centre: Spot; inline: number; block: number; edge?: number }) => {
  const seen: { x: number; y: number; width: number }[] = []
  const clamp = ({ value, low, high }: { value: number; low: number; high: number }) => Math.min(Math.max(value, low), Math.max(low, high))
  return points.map(({ x, y, width, move }) => {
    const [dx, dy] = move ?? [x < centre.x ? -REACH[0] : REACH[0], y < centre.y ? -REACH[1] : REACH[1]]
    const at = {
      x: clamp({ value: x + dx, low: edge + width / 2, high: inline - edge - width / 2 }),
      y: clamp({ value: y + dy, low: PHONE_LABEL / 2, high: block - PHONE_LABEL / 2 }),
    }
    const hits = () => seen.some((one) => Math.abs(one.x - at.x) < (one.width + width) / 2 + 4 && Math.abs(one.y - at.y) < PHONE_LABEL + 4)
    for (let step = 0; step < 40 && hits(); step += 1) at.y += Math.sign(dy || 1) * 4
    seen.push({ ...at, width })
    return { x: tidy(at.x), y: tidy(at.y) }
  })
}
