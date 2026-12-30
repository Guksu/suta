/* 값 하나로 줄을 서는 가게의 셈 — 굵기·지름·심·분쇄도처럼 "작은 것부터 큰 것까지"가 고르는 기준인 물건.
 * 글자의 굵기, 화면 폭의 어디에 놓을지, 어느 구간에 드는지, 줄과 칸의 폭을 여기서만 정한다. 화면(ScreenKitCatalogAxis·ScreenKitCatalogWrap)은 받아 그리기만 한다.
 * 물건은 값이 작은 것부터 넘긴다. */

type Weigh = {
  value: number
  min: number
  max: number
  /** 가장 작은 값의 굵기 */
  from?: number
  /** 가장 큰 값의 굵기. 40px보다 작은 글자에는 600~700으로 낮춘다 — 작은 글자의 900은 속이 메워진다 */
  to?: number
}

const clamp = ({ value, low, high }: { value: number; low: number; high: number }) => Math.min(Math.max(value, low), high)

/** 값 → 획의 굵기. 몇 배 차이인지로 셈한다 — 0.6과 1.2의 차이가 15와 30의 차이만큼 보인다 */
export const valueWeight = ({ value, min, max, from = 100, to = 900 }: Weigh) => {
  if (max <= min) return from
  const at = clamp({ value, low: min, high: max })
  // 0에서 시작하는 축(분쇄도 0~10)은 배수가 없다 — 곧은 비례로 셈한다
  const share = min > 0 ? Math.log(at / min) / Math.log(max / min) : (at - min) / (max - min)
  return Math.round(from + (to - from) * share)
}

export type AxisBand = { /** 몇 번째부터 */ at: number; count: number; from: number; to: number }

/** 값의 구간 — starts의 값마다 새 구간이 열린다. 물건이 없는 구간은 만들지 않는다 */
export const bandsOf = ({ values, starts }: { values: number[]; starts: number[] }): AxisBand[] => {
  const lows = [...starts].sort((a, b) => a - b)
  const groupOf = (value: number) => lows.filter((low) => low <= value).length
  return values.reduce<AxisBand[]>((bands, value, at) => {
    if (at > 0 && groupOf(value) === groupOf(values[at - 1])) {
      const last = bands[bands.length - 1]
      last.count += 1
      last.to = value
      return bands
    }
    return [...bands, { at, count: 1, from: value, to: value }]
  }, [])
}

export type AxisPlace = { /** 물건의 왼쪽과 폭 */ left: number; size: number; /** 누르는 자리의 왼쪽과 폭 */ slotLeft: number; slot: number }

type Place = {
  values: number[]
  bands: Pick<AxisBand, 'at' | 'count'>[]
  /** 늘어놓을 화면의 폭(px) */
  inline: number
  /** 양옆 여백 — 첫 물건의 왼쪽과 끝 물건의 오른쪽이 여기에 맞는다 */
  gutter?: number
  /** 누르는 자리의 가장 좁은 폭 */
  least?: number
  /** 물건 사이 */
  gap?: number
  /** 구간 사이에 더 벌리는 폭 */
  bandGap?: number
  /** 구간마다 그 아래의 숫자와 설명이 차지하는 폭 — 물건이 하나뿐인 구간도 설명이 옆 구간을 덮지 않게 */
  spans?: number[]
  /** 물건 하나의 가장 큰 폭(px) — 몇 개뿐인 가게에서 물건이 화면만 해지지 않게. 남는 폭은 사이로 간다 */
  most?: number
}

/** 설명에 자리를 내주느라 물건이 이 몫보다 작아지지는 않는다 */
const KEEP = 0.6

/** 가장 큰 값을 찾는다 — ok가 참인 동안은 키운다 */
const largest = ({ high, ok }: { high: number; ok: (value: number) => boolean }) => {
  let [from, to] = [0, high]
  if (ok(high)) return high
  for (let turn = 0; turn < 50; turn += 1) {
    const middle = (from + to) / 2
    if (ok(middle)) from = middle
    else to = middle
  }
  return from
}

/** 물건을 실제 비율로 화면 폭에 늘어놓는다. 값 1이 몇 px인지는 폭에서 거꾸로 찾는다 —
 * 가는 것은 누르는 자리(24px)가 물건보다 넓어서, 폭을 값의 합으로 나누는 셈으로는 맞지 않는다 */
export const axisPlaces = ({ values, bands, inline, gutter = 40, least = 24, gap = 11, bandGap = 21, spans = [], most = Infinity }: Place): { places: AxisPlace[]; scale: number } => {
  if (!values.length) return { places: [], scale: 0 }
  const room = Math.max(inline - gutter * 2, 0)
  const breaks = Math.max(bands.length - 1, 0) * bandGap
  // 물건이 너무 많으면 누르는 자리를 줄인다. 넘쳐서 끝 물건이 잘리는 것보다 낫다
  const floor = Math.min(least, Math.max((room - breaks) / values.length, 1))
  const between = Math.min(gap, floor / 2)
  const starts = new Map(bands.map(({ at }, band) => [at, band]))

  type Fit = { scale: number; /** 설명에 내주는 자리의 몫 */ give: number; /** 사이를 벌리는 배수 */ loose?: number }
  const walk = ({ scale, give, loose = 1 }: Fit) => {
    let slotLeft = 0
    let bandLeft = 0
    const places = values.map((value, at) => {
      const size = value * scale
      const slot = Math.max(floor, size + between * loose)
      const hang = (slot - size) / 2
      // 처음과 끝은 물건이 여백에 닿고, 누르는 자리만 여백으로 넘어간다
      if (!at) slotLeft = gutter - hang
      const band = starts.get(at)
      if (at && band) slotLeft = Math.max(slotLeft + bandGap * loose, bandLeft + (spans[band - 1] ?? 0) * give - hang)
      const place = { left: slotLeft + hang, size, slotLeft, slot }
      if (band !== undefined) bandLeft = place.left
      slotLeft += slot
      return place
    })
    const last = places[places.length - 1]
    return { places, end: Math.max(last.left + last.size, bandLeft + (spans[bands.length - 1] ?? 0) * give) }
  }

  const fits = (at: Fit) => walk(at).end <= inline - gutter
  const high = Math.min(room, most) / Math.max(...values)
  const free = largest({ high, ok: (scale) => fits({ scale, give: 0 }) })
  const beside = spans.length ? largest({ high: free, ok: (scale) => fits({ scale, give: 1 }) }) : free
  const scale = Math.max(beside, free * KEEP)
  const give = beside >= scale ? 1 : largest({ high: 1, ok: (share) => fits({ scale, give: share }) })
  // 가장 큰 폭에 걸렸으면 자리가 남는다 — 사이를 벌려 처음과 끝을 여백에 맞춘다
  const loose = scale === high && values.length > 1 ? Math.max(1, largest({ high: room, ok: (loose) => fits({ scale, give, loose }) })) : 1
  return { places: walk({ scale, give, loose }).places, scale }
}

/** 폰에서 값 1이 몇 px인가 — 가장 두꺼운 것이 thickest를, 모두 더한 두께가 total을 넘지 않는다 */
export const laidUnit = ({ values, thickest = 54, total = 340 }: { values: number[]; thickest?: number; total?: number }) => {
  const sum = values.reduce((all, value) => all + value, 0)
  return sum > 0 ? Math.min(thickest / Math.max(...values), total / sum) : 0
}

export type GradedLine<T> = { items: T[]; /** 넓은 화면에서 사진의 높이(px) */ height: number; /** 칸의 폭이 모두 같은가 */ even: boolean }

type Rows<T> = {
  items: T[]
  /** 구간의 시작 값. 주지 않으면 거른 목록이나 다른 차례로 보고 같은 폭으로 나눈다 */
  starts?: number[]
  /** 첫 줄과 끝줄의 높이 */
  low?: number
  high?: number
  /** 한 줄의 가장 많은 칸 */
  most?: number
}

/** 줄마다 고르게 — 일곱이면 넷과 셋이다. 끝줄에 하나만 남지 않는다 */
const evenly = <T>({ items, most }: { items: T[]; most: number }) => {
  const count = Math.ceil(items.length / most)
  const size = Math.floor(items.length / count)
  const longer = items.length % count
  return Array.from({ length: count }, (_, row) => {
    const at = row * size + Math.min(row, longer)
    return items.slice(at, at + size + (row < longer ? 1 : 0))
  })
}

/** 목록을 줄로 나눈다 — 구간마다 한 줄이고 아래로 갈수록 높아진다. 큰 물건일수록 자리가 넓다 */
export const gradedRows = <T extends { value: number }>({ items, starts, low = 140, high = 480, most = 6 }: Rows<T>): GradedLine<T>[] => {
  if (!items.length) return []
  if (starts) {
    const bands = bandsOf({ values: items.map(({ value }) => value), starts })
    const step = bands.length > 1 ? (high - low) / (bands.length - 1) : 0
    return bands.flatMap(({ at, count }, band) => evenly({ items: items.slice(at, at + count), most }).map((line) => ({ items: line, height: Math.round(low + step * band), even: false })))
  }
  const lines = evenly({ items, most })
  return lines.map((line) => ({ items: line, height: lines.length > 1 ? 280 : 420, even: true }))
}

/** 칸의 폭 — 몫을 따르되 글이 들어갈 폭은 남긴다. grid-template-columns에 그대로 넣는다 */
export const shareColumns = ({ shares }: { shares: number[] }) => {
  if (shares.length < 2) return 'minmax(0, 1fr)'
  const wide = shares.length > 5 ? 186 : 200
  const slim = Math.round(780 / shares.length) / 10
  // fr의 합이 1보다 작으면 그리드가 남는 폭을 비워 둔다 — 가장 작은 몫을 1로 놓는다
  const unit = Math.min(...shares.filter((share) => share > 0))
  // 첫 칸의 글은 사진 끝이 아니라 화면 여백에서 시작한다 — 그만큼 더 준다
  return shares.map((share, at) => `minmax(min(${wide + (at ? 0 : 20)}px, ${slim + (at ? 0 : 2)}cqi), ${Math.round((1000 * share) / unit) / 1000}fr)`).join(' ')
}

/** 전부를 한 줄에 세울 때 칸의 몫 — 큰 것이 넓되, 가장 작은 것의 세 배 남짓에서 멈춘다. 그대로 비례하면 작은 것을 누를 수 없다 */
export const wallShares = (values: number[], most = 3.2) => {
  const min = Math.min(...values)
  const max = Math.max(...values)
  return values.map((value) => Math.round((1 + (max > min ? ((value - min) / (max - min)) * (most - 1) : 0)) * 1000) / 1000)
}

/** 가장 좁은 칸에 이름을 눕혀 쓸 수 없으면 모두 세운다 */
export const slimNames = ({ shares, inline = 1120, name = 88 }: { shares: number[]; inline?: number; name?: number }) => {
  if (!shares.length) return false
  const sum = shares.reduce((total, share) => total + share, 0)
  return (Math.min(...shares) / sum) * inline < name
}

/** 지금 것의 앞과 뒤 — 끝에서는 한쪽이 없다 */
export const neighborsOf = <T extends { id: string }>({ items, id }: { items: T[]; id: string }): { before?: T; after?: T } => {
  const at = items.findIndex((item) => item.id === id)
  return at < 0 ? { before: undefined, after: undefined } : { before: items[at - 1], after: items[at + 1] }
}
