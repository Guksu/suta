/* 눈금 위에 선 물건의 셈 — 자리(%)와 값을 오가고, 끌기·키보드·이웃·눈금을 정한다. 첫 화면 scale(screen-kit-landing-scale-board.css)이 쓴다.
 *
 * 왜 따로 두는가: 자·시간 축 위의 물건은 그림이 아니라 조절 손잡이다. 끌면 가까운 걸음에 서고, 옆 물건을 지나치지 않고,
 * 화살표 키로도 같은 값에 닿아야 한다. 이 셈이 화면 코드에 흩어지면 0.30000000000000004가 적히거나 물건끼리 자리를 바꾼다.
 *
 * 화면(DOM)을 건드리지 않는 순수 함수라 서버에서도 테스트에서도 그대로 돈다. */

/** 눈금의 양 끝 */
type Track = { from: number; to: number }

/** 놓을 수 있는 범위 — 없으면 눈금의 양 끝이다 */
type Room = { min: number; max: number }

const clamp = ({ value, min, max }: Room & { value: number }) => Math.min(Math.max(value, min), Math.max(min, max))

const decimalsOf = (value: number) => (String(value).split('.')[1] ?? '').length

/** 소수 걸음을 더하며 쌓인 오차를 걸음의 자릿수로 끊는다 */
const tidy = ({ value, like }: { value: number; like: number[] }) => Number(value.toFixed(Math.max(...like.map(decimalsOf))))

/** 값이 눈금의 몇 % 자리인가. 범위 밖의 값은 끝에 세운다 */
export const positionOf = ({ value, from, to }: Track & { value: number }) => (to === from ? 0 : clamp({ value: ((value - from) / (to - from)) * 100, min: 0, max: 100 }))

/** 가장 가까운 걸음에 맞추고 min~max 안에 둔다. 걸음은 base(눈금의 시작)에서 센다 — 이웃 때문에 좁아진 min에서 세면 어중간한 값이 나온다.
 * 범위가 한 걸음보다 좁아 맞출 자리가 없으면 가두기만 한다 */
export const snapTo = ({ value, step, base, min, max }: Room & { value: number; step: number; base?: number }) => {
  if (!(step > 0)) return clamp({ value, min, max })
  const origin = base ?? min
  // 소수의 나눗셈이 0.9999…로 나와 끝 걸음을 놓치지 않게 아주 조금 넉넉히 본다
  const first = Math.ceil((min - origin) / step - 1e-9)
  const last = Math.floor((max - origin) / step + 1e-9)
  if (first > last) return clamp({ value, min, max })
  const index = clamp({ value: Math.round((value - origin) / step), min: first, max: last })
  return tidy({ value: origin + index * step, like: [step, origin] })
}

/** 눈금 위의 자리(%)에서 값으로 */
export const valueAt = ({ percent, from, to, step, min = from, max = to }: Track & Partial<Room> & { percent: number; step: number }) =>
  snapTo({ value: from + ((to - from) * percent) / 100, step, base: from, min, max })

/** 끈 거리(px)만큼 옮긴 값. 잡은 자리가 아니라 잡을 때의 값에서 센다 — 물건의 가장자리를 잡아도 튀지 않는다 */
export const dragTo = ({ start, delta, width, from, to, step, min = from, max = to }: Track & Partial<Room> & { start: number; delta: number; width: number; step: number }) =>
  width > 0 && delta !== 0 ? snapTo({ value: start + (delta / width) * (to - from), step, base: from, min, max }) : start

/** 키보드로 옮긴 값. 맡지 않은 키는 null — 부르는 쪽은 null이 아닐 때만 기본 동작을 막는다 */
export const keyTo = ({ key, value, from, step, page = step * 5, min, max }: Room & { key: string; value: number; from: number; step: number; page?: number }) => {
  if (key === 'Home') return snapTo({ value: min, step, base: from, min, max })
  if (key === 'End') return snapTo({ value: max, step, base: from, min, max })
  const move = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: page, PageDown: -page }[key]
  return move === undefined ? null : snapTo({ value: value + move, step, base: from, min, max })
}

/** 이 물건이 갈 수 있는 범위 — 양옆 물건에서 gap만큼 떨어진 곳까지. 이미 그보다 붙어 있으면 지금 자리까지만이다.
 * 물건마다 폭이 다르면 gap에 (이웃의 차례) => 띄울 값을 준다 */
export const roomFor = ({ index, values, min, max, gap = 0 }: Room & { index: number; values: readonly number[]; gap?: number | ((other: number) => number) }): Room => {
  const own = values[index]
  const spaceTo = typeof gap === 'function' ? gap : () => gap
  const others = values.map((value, at) => ({ value, at })).filter(({ at }) => at !== index)
  // 값이 같으면 목록의 차례로 앞뒤를 정한다
  const before = others.filter(({ value, at }) => value < own || (value === own && at < index)).map(({ value, at }) => value + spaceTo(at))
  const after = others.filter(({ value, at }) => value > own || (value === own && at > index)).map(({ value, at }) => value - spaceTo(at))
  return {
    min: before.length ? Math.max(min, Math.min(Math.max(...before), own)) : min,
    max: after.length ? Math.min(max, Math.max(Math.min(...after), own)) : max,
  }
}

type Settling = Room & { values: readonly number[]; sizes: readonly number[]; from: number; step: number }

/** 받은 값대로 세우되, 양 끝(min·max — 화면 끝이나 폰)과 옆 물건을 덮으면 물린다. sizes는 물건이 저마다 지켜야 할 폭(값의 단위 — 머리 위 결과 글자의 폭이면 물건끼리는 조금 겹쳐 설 수 있다).
 * min을 물건마다 주면(목록) 키 큰 물건만 글 옆으로 민다. 다 들어갈 폭이 없으면 띄울 거리를 고르게 줄인다 — 한쪽만 화면 밖으로 잘리지 않게 */
export const settle = ({ values, sizes, from, step, max, min = from }: Omit<Settling, 'min'> & { min?: number | readonly number[] }): number[] => {
  const order = values.map((_, index) => index).sort((a, b) => values[a] - values[b] || a - b)
  const onStep = ({ value, to }: { value: number; to: 'floor' | 'ceil' }) => {
    const slack = to === 'floor' ? 1e-9 : -1e-9
    return tidy({ value: from + Math[to]((value - from) / step + slack) * step, like: [step, from] })
  }
  const startOf = (index: number) => Math.min(onStep({ value: typeof min === 'number' ? min : min[index], to: 'ceil' }), max)
  const start = order.length ? startOf(order[0]) : from
  const spaceAfter = (turn: number) => (sizes[order[turn]] + sizes[order[turn + 1]]) / 2

  // 오른쪽 끝에서부터 물건마다 더 갈 수 없는 자리를 센다. 걸음보다 아래로 맞춘다 — 가까운 걸음으로 올리면 막은 자리를 넘는다
  const limitsWith = (share: number) => {
    const limits = [onStep({ value: max, to: 'floor' })]
    for (let turn = order.length - 2; turn >= 0; turn -= 1) limits.unshift(onStep({ value: limits[0] - spaceAfter(turn) * share, to: 'floor' }))
    return limits
  }
  const full = limitsWith(1)
  const share = full[0] < start && max > start ? (max - start) / (max - full[0]) : 1
  const limits = share < 1 ? limitsWith(share) : full

  // 왼쪽부터 받은 값에 세우고, 앞 물건에 닿으면 그만큼 민다
  const placed = [...values]
  let floor = start
  for (const [turn, index] of order.entries()) {
    placed[index] = Math.max(start, Math.min(Math.max(values[index], floor, startOf(index)), limits[turn]))
    if (turn < order.length - 1) floor = onStep({ value: placed[index] + spaceAfter(turn) * share, to: 'ceil' })
  }
  return placed
}

type ClearOf = {
  /** 막는 것 — 제목·설명·버튼의 오른쪽 끝과 아래 끝(px) */
  blocks: readonly { right: number; bottom: number }[]
  /** 물건의 부분 — 위 끝(px)과 폭의 절반(px). 머리 위 글자와 물건은 폭이 달라 따로 준다 */
  parts: readonly { top: number; half: number }[]
  pad: number
}

/** 글과 버튼을 덮지 않고 설 수 있는 가장 왼쪽 자리(가운데, px). 높이가 겹치는 것만 막는다 —
 * 글 전체를 상자 하나로 보면 짧은 줄 옆의 빈자리까지 막아 물건이 제자리에 묶인다. 막는 것이 없으면 -Infinity */
export const clearOf = ({ blocks, parts, pad }: ClearOf) =>
  Math.max(-Infinity, ...parts.flatMap(({ top, half }) => blocks.filter(({ bottom }) => bottom + pad > top).map(({ right }) => right + pad + half)))

export type Tick = { at: number; major: boolean }

/** 눈금의 목록. 걸음이 0 이하이거나 끝이 시작보다 앞이면 비어 있다 */
export const ticksOf = ({ from, to, minor, major }: Track & { minor: number; major: number }): Tick[] => {
  if (!(minor > 0) || !(to >= from)) return []
  const count = Math.floor((to - from) / minor + 1e-9)
  return Array.from({ length: count + 1 }, (_, index) => {
    const at = tidy({ value: from + index * minor, like: [minor, from] })
    const turns = (at - from) / major
    return { at, major: Math.abs(turns - Math.round(turns)) < 1e-6 }
  })
}

/** 눈금을 선 하나로 잇는 SVG 경로. 가로는 값(시작이 0), 세로는 px이라 viewBox="0 0 {to-from} {긴 눈금}" + preserveAspectRatio="none"에 그린다 */
export const tickPath = ({ short, long, ...track }: Track & { minor: number; major: number; short: number; long: number }) =>
  ticksOf(track)
    .map(({ at, major }) => `M${tidy({ value: at - track.from, like: [track.minor, track.from] })} 0V${major ? long : short}`)
    .join('')

/** 가운데가 center인 글자가 화면 끝에서 잘리지 않게 밀 거리(px). 화면보다 넓으면 왼쪽 끝을 맞춘다 */
export const keepInside = ({ center, size, room, pad }: { center: number; size: number; room: number; pad: number }) => {
  const start = center - size / 2
  const end = center + size / 2
  if (start < pad || size > room - 2 * pad) return pad - start
  return end > room - pad ? room - pad - end : 0
}
