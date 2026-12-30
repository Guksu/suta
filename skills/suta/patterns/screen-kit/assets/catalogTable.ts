/* 한 장면에 다 꺼내 놓은 첫 화면(kit-spread)과 치수로 고르는 표(kit-size)의 셈 — screen-kit-catalog-table.css의 짝.
 *
 * 왜 셈이 따로 있는가: 그림 위의 이름표는 글자 폭을 재기 전에는 겹치는지 모르고, 물건 수십 개의 이름표를 손으로 맞추면 상품이 바뀔 때마다 어긋난다.
 * 표의 옆모습은 한 축척이어야 견줄 수 있는데, 눈으로 고른 배율은 가장 큰 상품이 들어오는 날 칸을 넘는다.
 * 화면(DOM)을 건드리지 않는 순수 함수다. */

export type SpreadBox = { x: number; y: number; w: number; h: number; outline?: [number, number][] }

const tidy = (value: number) => Math.round(value * 10) / 10

/** 이름표의 자리 — x는 가운데, y는 아래 끝(px). dx만큼 옆으로 당기고 up만큼 위로 올린다(음수면 내린다). 선은 물건에 남아야 하므로 옮긴 양을 돌려준다 */
export type TagBox = { x: number; y: number; width: number; height: number }

/** 화면 끝을 넘는 이름표를 안으로 당기는 만큼 */
const pullOf = ({ x, width, inline, edge }: { x: number; width: number; inline: number; edge: number }) =>
  width > inline - 2 * edge ? inline / 2 - x : Math.max(width / 2 + edge - x, 0) || Math.min(inline - edge - width / 2 - x, 0)

/** 옮기기 전에 이미 붙어 있는가 — 그러면 값을 떼고 이름만 적는다. 이름표를 밀어 올려 값까지 적으면 긴 선이 먼저 눈에 띈다.
 *  겹치지 않아도 같은 높이에서 사이가 낱말 사이(gap)보다 좁으면 두 이름이 한 문장으로 읽힌다 */
export const crowdedTags = ({ tags, inline, edge = 8, gap = 14 }: { tags: TagBox[]; inline: number; edge?: number; gap?: number }) => {
  const boxes = tags.map(({ x, y, width, height }) => ({ x: x + pullOf({ x, width, inline, edge }), y: y - height / 2, width, height }))
  return boxes.some((a, index) =>
    boxes.slice(index + 1).some((b) => {
      const [apart, drop, tall] = [Math.abs(a.x - b.x) - (a.width + b.width) / 2, Math.abs(a.y - b.y), (a.height + b.height) / 2]
      return (apart < 0 && drop < tall) || (apart < gap && drop < tall / 2)
    }),
  )
}

const STEP = 6
/** 겹침을 피해 옮기는 끝 — 이보다 멀어지면 어느 물건의 이름인지 모른다 */
const FARTHEST = 200

type Settle = { tags: TagBox[]; inline: number; top?: number; edge?: number; gap?: number }

const settleInTurn = ({ tags, inline, top = -Infinity, edge = 8, gap = 6 }: Settle) => {
  const seen: { left: number; right: number; top: number; bottom: number }[] = []
  return tags.map(({ x, y, width, height }) => {
    const half = width / 2
    const pulled = pullOf({ x, width, inline, edge })
    const boxAt = ({ dx, up }: { dx: number; up: number }) => ({ left: x + dx - half, right: x + dx + half, top: y - height - up, bottom: y - up })
    const hits = (move: { dx: number; up: number }) => {
      const box = boxAt(move)
      return seen.find((one) => box.left < one.right + gap && box.right > one.left - gap && box.top < one.bottom + 2 && box.bottom > one.top - 2)
    }
    const highest = Math.min(FARTHEST, y - height - top)
    const rest = { dx: pulled, up: Math.min(0, highest) }
    let move = rest
    const met = hits(move)
    if (met) {
      // 폭의 4분의 1 안에서 옆으로 비킬 수 있으면 같은 높이에 선다 — 올라간 이름표는 선이 길어져 먼저 눈에 띈다
      const centre = x + pulled
      const away = centre >= (met.left + met.right) / 2 ? met.right + gap + half - centre : met.left - gap - half - centre
      const slid = { dx: pulled + away, up: rest.up }
      const { left, right } = boxAt(slid)
      if (Math.abs(away) <= width / 4 && left >= edge && right <= inline - edge && !hits(slid)) move = slid
      else {
        while (move.up + STEP <= highest && hits(move)) move = { ...move, up: move.up + STEP }
        if (hits(move)) move = rest // 위가 막혔다
        while (move.up > -FARTHEST && hits(move)) move = { ...move, up: move.up - STEP }
      }
    }
    seen.push(boxAt(move))
    return move
  })
}

/** 올린 이름표에서 물건까지 내려오는 선이 다른 이름의 글자를 가르는가 */
const cutThrough = ({ tags, moves }: { tags: TagBox[]; moves: { dx: number; up: number }[] }) => {
  const names = tags.map(({ x, y, width, height }, index) => ({ x: x + moves[index].dx, half: width / 2, top: y - height - moves[index].up, bottom: y - moves[index].up }))
  return tags.some(({ x, y }, index) => names.some((name, other) => other !== index && Math.abs(x - name.x) < name.half && name.top < y && name.bottom > y - moves[index].up))
}

/** 받은 차례로 자리를 잡고, 올린 것의 선이 다른 이름을 가르면 거꾸로 잡아 본다.
 * top은 이름표가 넘지 못하는 위 끝(px) — 장면을 자르는 칸의 위. 비우면 막지 않는다 */
export const settleTags = ({ tags, ...room }: Settle) => {
  const moves = settleInTurn({ tags, ...room })
  if (!cutThrough({ tags, moves })) return moves
  const back = settleInTurn({ tags: [...tags].reverse(), ...room }).reverse()
  return cutThrough({ tags, moves: back }) ? moves : back
}

/** 누르는 자리의 한 변(px) — CSS의 .kit-spread-spots a::before와 같다 */
const PRESS = 24
const FARTHEST_PRESS = PRESS / 2 - 1

/** 손톱보다 작은 물건이 붙어 있으면 누르는 자리(24px)끼리 겹쳐 앞의 것만 눌린다 — 서로 밀어낸 거리(px). x·y는 물건의 가운데, inline은 장면의 폭 */
export const pressShifts = ({ inline, boxes }: { inline: number; boxes: { x: number; y: number; width: number; height: number }[] }) => {
  const moves = boxes.map(() => ({ dx: 0, dy: 0 }))
  const small = boxes.flatMap(({ width, height }, index) => (Math.min(width, height) < PRESS ? [index] : []))
  const within = (value: number) => Math.min(FARTHEST_PRESS, Math.max(-FARTHEST_PRESS, value))
  const nudge = ({ index, axis, by }: { index: number; axis: 'dx' | 'dy'; by: number }) => {
    const move = within(moves[index][axis] + by)
    const { x } = boxes[index]
    moves[index][axis] = axis === 'dx' ? Math.min(Math.max(move, Math.min(0, PRESS / 2 - x)), Math.max(0, inline - PRESS / 2 - x)) : move
  }
  for (let round = 0; round < 24; round += 1) {
    let settled = true
    small.forEach((a, order) => {
      for (const b of small.slice(order + 1)) {
        const [x, y] = [boxes[b].x + moves[b].dx - boxes[a].x - moves[a].dx, boxes[b].y + moves[b].dy - boxes[a].y - moves[a].dy]
        const [overX, overY] = [PRESS + 1 - Math.abs(x), PRESS + 1 - Math.abs(y)] // 1px은 아래에서 반올림할 몫
        if (overX <= 0.01 || overY <= 0.01) continue
        settled = false
        const axis = overX <= overY ? 'dx' : 'dy'
        const push = ((axis === 'dx' ? overX : overY) / 2) * ((axis === 'dx' ? x : y) < 0 ? -1 : 1)
        nudge({ index: a, axis, by: -push })
        nudge({ index: b, axis, by: push })
      }
    })
    if (settled) break
  }
  return moves.map(({ dx, dy }) => ({ dx: Math.round(dx) + 0, dy: Math.round(dy) + 0 }))
}

/** 고른 상품마다 이름표를 달 자리 하나 — 같은 상품이 여럿 놓였으면 가장 앞(아래)의 것 */
export const frontSpots = <T extends SpreadBox & { item: string }>({ spots, items }: { spots: T[]; items: string[] }) =>
  items.flatMap((item) => {
    const own = spots.filter((spot) => spot.item === item)
    return own.length > 0 ? [own.reduce((front, spot) => (spot.y + spot.h > front.y + front.h ? spot : front))] : []
  })

/** 장면의 비율(0~1)로 적힌 윤곽 → 자리 안의 좌표(0~100). 윤곽이 없으면 자리의 네모 */
export const outlinePoints = ({ x, y, w, h, outline }: SpreadBox) =>
  outline ? outline.map(([px, py]) => `${tidy(((px - x) / w) * 100)},${tidy(((py - y) / h) * 100)}`).join(' ') : '0,0 100,0 100,100 0,100'

export type SortOrder = 'desc' | 'asc'

/** 견줄 수 없는 값(by가 없는 칸)은 어느 차례에서도 끝에 선다. 같은 값이면 받은 차례를 지킨다 */
export const sortRows = <T extends { cells: Record<string, { by?: number } | undefined> }>({ rows, by, order }: { rows: T[]; by: string; order: SortOrder }) => {
  const valued = rows.filter((row) => row.cells[by]?.by !== undefined)
  const blank = rows.filter((row) => row.cells[by]?.by === undefined)
  const sign = order === 'desc' ? -1 : 1
  return [...valued.sort((a, b) => sign * ((a.cells[by]?.by ?? 0) - (b.cells[by]?.by ?? 0))), ...blank]
}

/** 옆모습의 축척 — 1단위(cm·mm)가 몇 px인가. 가장 넓은 것과 가장 높은 것이 함께 칸에 드는 가장 큰 값 */
export const shapeUnit = ({ shapes, inline, block }: { shapes: { width: number; height: number }[]; inline: number; block: number }) => {
  const widest = Math.max(0, ...shapes.map(({ width }) => width))
  const tallest = Math.max(0, ...shapes.map(({ height }) => height))
  if (!(widest > 0) || !(tallest > 0)) return 0
  return Math.floor(Math.min(inline / widest, block / tallest) * 10 + 1e-6) / 10
}

/** 한 장면에 놓인 물건 아래의 글이 서로 닿지 않는 가장 좁은 줄 폭(px). 글은 물건의 왼쪽 끝에서 시작하고, 마지막이 end면 물건의 오른쪽 끝에 맞춘다.
 * 화면이 이보다 좁으면 줄을 옆으로 넘긴다 — 글을 줄이거나 겹치는 것보다 읽힌다 */
export const rowWidth = ({ items, gap = 16 }: { items: { x: number; w: number; text: number; end?: boolean }[]; gap?: number }) => {
  const spans = items.map(({ x, w, text, end }) => (end ? { at: x + w, before: text, after: 0 } : { at: x, before: 0, after: text }))
  const needs = spans.slice(1).map((span, index) => {
    const last = spans[index]
    const room = span.at - last.at
    return room > 0 ? (last.after + gap + span.before) / room : 0
  })
  const tail = spans.map(({ at, after }) => (after > 0 && at < 1 ? after / (1 - at) : 0))
  return Math.ceil(Math.max(0, ...needs, ...tail))
}
