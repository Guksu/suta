/* 매체의 홈과 기사가 쓰는 셈 — 의존성 0, 화면 없이 테스트한다.
 *
 * 값 배열이 선이 되고(표지·위 띠·지난 호 줄이 같은 축척을 나눠 쓴다), 사진이 그 값의 자리에 서고,
 * 읽은 만큼 선이 진해진다. 선을 눈대중으로 그리면 글의 숫자와 어긋나므로 좌표는 늘 여기서 낸다.
 * React는 ScreenKitMedia.tsx·ScreenKitMediaArticle.tsx, 꼴은 screen-kit-media.css·screen-kit-media-article.css. */

export type MediaPoint = { x: number; y: number }

/** 선 하나의 값. at은 값마다의 자리(km·시각·쪽) — 없으면 고르게 놓는다 */
export type MediaSeries = { values: number[]; at?: number[] }

/** 여러 선이 함께 쓰는 축척 */
export type LineScale = { low: number; high: number; end: number }

/** 견줄 선을 모두 넣는다. 선마다 따로 늘리면 밋밋한 달도 험한 달처럼 보인다 */
export const lineScale = (series: MediaSeries[]): LineScale => {
  const values = series.flatMap((line) => line.values)
  if (values.length === 0) return { low: 0, high: 0, end: 0 }
  const ends = series.map((line) => (line.at ? Math.max(0, ...line.at) : line.values.length - 1))
  return { low: Math.min(...values), high: Math.max(...values), end: Math.max(...ends) }
}

type LinePointsInput = MediaSeries & { width: number; height: number; scale?: LineScale }

/** 값 → 점. 높은 값이 위(y 0)다. 값이 모두 같으면 가운데에 곧은 선이 된다 */
export const linePoints = ({ values, at, width, height, scale = lineScale([{ values, at }]) }: LinePointsInput): MediaPoint[] => {
  const span = scale.high - scale.low
  return values.map((value, index) => ({
    x: scale.end > 0 ? ((at?.[index] ?? index) / scale.end) * width : 0,
    y: span > 0 ? (1 - (value - scale.low) / span) * height : height / 2,
  }))
}

/** 점마다의 기울기 — 봉우리와 골에서는 0이라 굽이가 실제 값보다 높거나 낮게 부풀지 않는다(Fritsch–Carlson) */
const slopes = (points: MediaPoint[]) => {
  const steps = points.slice(1).map((point, index) => {
    const run = point.x - points[index].x
    return run > 0 ? (point.y - points[index].y) / run : 0
  })
  return points.map((_, index) => {
    const before = steps[index - 1]
    const after = steps[index]
    if (before === undefined) return after ?? 0
    if (after === undefined) return before
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })
}

const round = (value: number) => Math.round(value * 100) / 100

/** SVG path의 d. down을 주면 아래로 흐르는 선이다 — 자리(x)가 아래로 가고, 높은 값(y가 작은 쪽)이 오른쪽으로 나온다(폰의 표지) */
export const linePath = (points: MediaPoint[], { down = false }: { down?: boolean } = {}) => {
  if (points.length < 2) return ''
  const at = (x: number, y: number) => (down ? `${round(-y)} ${round(x)}` : `${round(x)} ${round(y)}`)
  const [first] = points
  if (points.length === 2) return `M${at(first.x, first.y)}L${at(points[1].x, points[1].y)}`
  const lean = slopes(points)
  const curves = points.slice(1).map((point, index) => {
    const from = points[index]
    const third = (point.x - from.x) / 3
    return `C${at(from.x + third, from.y + lean[index] * third)} ${at(point.x - third, point.y - lean[index + 1] * third)} ${at(point.x, point.y)}`
  })
  return `M${at(first.x, first.y)}${curves.join('')}`
}

/** 그린 선의 높이. 선의 밖에서는 끝 값이 이어진다 */
export const lineYAt = ({ points, x }: { points: MediaPoint[]; x: number }): number => {
  if (points.length === 0) return 0
  if (x <= points[0].x) return points[0].y
  const index = points.findIndex((point) => point.x >= x)
  if (index < 1) return points[points.length - 1].y
  const [from, to] = [points[index - 1], points[index]]
  const run = to.x - from.x
  if (run <= 0) return to.y
  const lean = points.length === 2 ? [(to.y - from.y) / run, (to.y - from.y) / run] : slopes(points).slice(index - 1, index + 1)
  const t = (x - from.x) / run
  const [t2, t3] = [t * t, t * t * t]
  return (2 * t3 - 3 * t2 + 1) * from.y + (t3 - 2 * t2 + t) * run * lean[0] + (3 * t2 - 2 * t3) * to.y + (t3 - t2) * run * lean[1]
}

/** from~to 사이에서 선이 가장 높이 올라간 곳(y가 가장 작은 값). 굽이가 값을 넘지 않으므로 양 끝과 사이의 점만 보면 된다 */
export const crestIn = ({ points, from, to }: { points: MediaPoint[]; from: number; to: number }) =>
  Math.min(lineYAt({ points, x: from }), lineYAt({ points, x: to }), ...points.filter(({ x }) => x > from && x < to).map(({ y }) => y))

/** 선의 한 토막 — 계단·밀물처럼 값이 적히는 구간을 같은 선 위에 굵게 덧그린다. 촘촘히 떠서 원래 굽이를 그대로 따른다 */
export const lineSlice = ({ points, from, to, steps = 12 }: { points: MediaPoint[]; from: number; to: number; steps?: number }): MediaPoint[] => {
  if (points.length < 2) return []
  const start = Math.max(points[0].x, Math.min(from, to))
  const end = Math.min(points[points.length - 1].x, Math.max(from, to))
  if (end <= start) return []
  const xs = [...Array.from({ length: steps + 1 }, (_, index) => start + ((end - start) * index) / steps), ...points.map(({ x }) => x).filter((x) => x > start && x < end)]
  return [...new Set(xs)].sort((a, b) => a - b).map((x) => ({ x, y: lineYAt({ points, x }) }))
}

/* ---- 값이 자리를 정하는 표지 ---- */

/** 웹의 판 — 본문 폭 1328, 가장 낮은 값이 서는 높이 744, 선 아래 이름이 앉을 자리 34 */
export const COVER = { width: 1328, base: 744, height: 778 }
/** 폰의 판 — 폭 390. 높이는 사진이 정한다 */
export const COVER_PHONE = 390
/** 사진 위 설명 한 줄 */
const CAPTION = 26
const RISE = 184
const GAP = 16
/** 여백 56까지 — 오른쪽 끝 사진은 화면 끝에 닿는다 */
const EDGE = 56

export type CoverShot = {
  /** 선에서의 자리 — series.at과 같은 단위. at이 없는 선이면 값의 차례(0부터) */
  at: number
  photo: { width?: number; height?: number }
  /** 가장 큰 사진. 없으면 첫 사진 */
  lead?: boolean
}
/** 선 위에 굵게 그을 구간 */
export type CoverMark = { from: number; to: number }

export type CoverSpot = { left: number; top: number; width: number; height: number }
export type CoverLabel = { left: number; top: number; /** 이름이 선의 왼쪽에 선다 */ before: boolean }

type IssueCoverInput = {
  series: MediaSeries
  scale?: LineScale
  shots: CoverShot[]
  marks?: CoverMark[]
  /** 제목 칸의 폭과 높이 — 제목 두 줄 + 앞글 세 줄 + 밑줄 글자 */
  title?: { width: number; height: number }
}

/** 위가 아래보다 작으면 아래가 이긴다 */
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
const ratioOf = ({ width, height }: { width?: number; height?: number }) => (width && height ? width / height : 1)

/** 표지의 모든 자리. 사진의 위 끝은 정해져 있고 아래 끝만 선을 따른다 —
 * 그래서 값이 밋밋한 달에는 사진이 길어져 한 줄로 서고, 험한 달에는 높낮이가 난다. 어느 쪽이든 사진이 우표만 해지지 않는다.
 * left·top·width는 판에 견준 비율로 바꿔 쓴다(IssueProfile이 한다) */
export const issueCover = ({ series, scale: shared, shots, marks = [], title = { width: 440, height: 290 } }: IssueCoverInput) => {
  // 높낮이는 지난 호와 같은 잣대로 재지만, 표지의 선은 늘 판의 폭을 채운다
  const own = lineScale([series])
  const scale = { ...(shared ?? own), end: own.end }
  const place = (at: number) => (scale.end > 0 ? clamp(at / scale.end, 0, 1) : 0.5)
  const order = shots.map((shot, index) => ({ ...shot, index, part: place(shot.at) })).sort((a, b) => a.part - b.part || a.index - b.index)
  const leadIndex = Math.max(0, shots.findIndex((shot) => shot.lead))
  const leadAt = order.findIndex((shot) => shot.index === leadIndex)
  const [before, after] = [order.slice(0, Math.max(0, leadAt)), order.slice(leadAt + 1)]
  return { ...webCover({ series, scale, order, before, after, lead: order[leadAt], marks, title, place }), phone: phoneCover({ series, scale, order, leadIndex, marks, place }) }
}

type Placed = CoverShot & { index: number; part: number }
type PartInput = { series: MediaSeries; scale: LineScale; order: Placed[]; marks: CoverMark[]; place: (at: number) => number }

const webCover = ({ series, scale, order, before, after, lead, marks, title, place }: PartInput & { before: Placed[]; after: Placed[]; lead?: Placed; title: { width: number; height: number } }) => {
  const { width, base } = COVER
  const many = order.length > 3
  // 제목은 대표 사진의 반대쪽 위에 앉는다. 넷이 넘으면 자리가 없어 판 위로 올라간다
  const side: 'start' | 'end' = before.length === 0 && after.length > 0 ? 'end' : 'start'
  const wide = (shot: Placed) => (many ? 230 : ratioOf(shot.photo) < 0.9 ? 280 : 300)
  const leadWidth = !lead ? 0 : many ? 560 : ratioOf(lead.photo) < 0.9 ? 460 : 620
  const need = (list: Placed[], least: number) => list.length * (least + GAP)
  const tail = Math.max(0, need(after, 208) - (after.length > 0 ? EDGE : 0))
  const leadLeft = lead
    ? clamp(lead.part * width - leadWidth / 2, Math.max(many || side === 'end' ? 0 : title.width + 40, need(before, 208)), Math.max(0, Math.min(width - leadWidth - tail, !many && side === 'end' ? width - title.width - 40 - leadWidth : width)))
    : 0

  const spots: CoverSpot[] = []
  const put = (shot: Placed, left: number, w: number, top: number) => {
    spots[shot.index] = { left, top, width: w, height: 0 }
  }
  const under = CAPTION + title.height + 24
  // 앞의 사진들 — 대표의 왼쪽 안에서 값의 자리에 가깝게
  const line = (list: Placed[], from: number, to: number, topOf: (left: number, w: number, at: number) => number) => {
    if (list.length === 0) return
    const w = Math.min(...list.map(wide), (to - from - GAP * (list.length - 1)) / list.length)
    let edge = from
    list.forEach((shot, at) => {
      const left = clamp(shot.part * width - w / 2, edge, to - (list.length - at) * w - (list.length - at - 1) * GAP)
      put(shot, left, w, topOf(left, w, at))
      edge = left + w + GAP
    })
  }
  const inTitle = (left: number, w: number) => !many && (side === 'start' ? left < title.width + GAP : left + w > width - title.width - GAP)
  const topOf = (left: number, w: number, at: number) => (inTitle(left, w) ? under : at % 2 === 0 ? CAPTION + 208 : CAPTION + 104)
  line(before, 0, leadLeft - GAP, topOf)
  line(after, leadLeft + leadWidth + GAP, width + EDGE, topOf)
  if (lead) put(lead, leadLeft, leadWidth, CAPTION)

  // 굽이의 세기 — 사진이 가장 작은 높이를 지킬 만큼만 올린다
  const flat = linePoints({ ...series, scale, width, height: 1 })
  const highs = spots.map(({ left, width: w }) => 1 - crestIn({ points: flat, from: left, to: left + w }))
  const least = (shot: number) => (shot === lead?.index ? 400 : 240)
  const rise = Math.max(0, Math.min(RISE, ...spots.map((spot, index) => (highs[index] > 0 ? (base - 14 - spot.top - least(index)) / highs[index] : RISE))))
  const points = flat.map(({ x, y }) => ({ x, y: base - (1 - y) * rise }))
  spots.forEach((spot, index) => {
    spot.height = base - highs[index] * rise - 14 - spot.top
  })

  const labels: (CoverLabel | null)[] = []
  let last = -Infinity
  const slices = marks.map(({ from, to }, index) => {
    const [a, b] = [place(from) * width, place(to) * width]
    const slice = lineSlice({ points, from: a, to: b })
    const middle = (a + b) / 2
    const fall = lineYAt({ points, x: b }) > lineYAt({ points, x: a }) + 1
    // 이웃한 이름이 겹치면 선만 남긴다
    labels[index] = middle - last < 64 ? null : { left: clamp(middle + (fall ? -12 : 12), 0, width), top: lineYAt({ points, x: middle }) + 10, before: fall || middle > width - 80 }
    if (labels[index]) last = middle
    return linePath(slice)
  })
  return {
    width,
    height: COVER.height,
    side,
    /** 제목이 판 위로 겹쳐 내려앉는 높이. 0이면 제목이 판보다 위에 따로 선다 */
    drop: many || order.length === 0 ? 0 : spots.length === 1 ? title.height : Math.min(title.height, ...spots.filter((spot, index) => index !== lead?.index && inTitle(spot.left, spot.width)).map((spot) => spot.top - CAPTION - 24)),
    line: linePath(points),
    shots: spots.map((spot) => ({ ...spot, bleed: spot.left + spot.width > width + 1, width: Math.min(spot.width, width - spot.left) })),
    marks: slices,
    labels,
  }
}

const phoneCover = ({ series, scale, order, leadIndex, marks, place }: PartInput & { leadIndex: number }) => {
  const REACH = 104 // 가장 높은 값이 왼쪽 여백 20에서 나오는 폭
  const flat = linePoints({ ...series, scale, width: 1, height: 1 })
  const spots: CoverSpot[] = order.map(() => ({ left: 132, top: 0, width: COVER_PHONE - 132, height: 260 }))
  let points: MediaPoint[] = []
  let height = 0
  // 사진의 폭이 선에 달렸고 선의 길이가 사진의 높이에 달렸다 — 몇 번 되풀이하면 멎는다
  for (let round = 0; round < 5; round += 1) {
    let top = 40
    order.forEach(({ index, photo }, at) => {
      const spot = spots[at]
      const share = clamp(1 / ratioOf(photo), 0.9, index === leadIndex ? 1.5 : 1.35)
      Object.assign(spot, { top, height: spot.width * share })
      top += spot.height + 64
    })
    height = Math.max(320, top - 24)
    const anchors = [{ from: 0, to: 8 }, ...order.map(({ part }, at) => ({ from: part, to: spots[at].top + spots[at].height * 0.45 })), { from: 1, to: height - 8 }]
    // 자리에서 높이로 옮기는 선도 부드럽게 — 꺾은선으로 옮기면 사진마다 선이 접힌다
    let reach = -1
    const rail = anchors.map(({ from, to }) => ({ x: (reach = Math.max(from, reach + 0.001)), y: to }))
    const down = (part: number) => lineYAt({ points: rail, x: part })
    // 같은 자리의 사진이 둘이면 선이 뒤로 가지 않게 한다
    let edge = -1
    points = flat.map(({ x, y }) => {
      edge = Math.max(edge + 0.5, down(x))
      return { x: edge, y: -(20 + (1 - y) * REACH) }
    })
    spots.forEach((spot) => {
      const reach = -crestIn({ points, from: spot.top - CAPTION, to: spot.top + spot.height })
      spot.left = Math.max(108, reach + 16)
      spot.width = COVER_PHONE - spot.left
    })
  }
  const at = (value: number) => {
    // 값의 자리 → 선 위의 자리. flat과 points는 차례가 같다
    const part = place(value)
    const found = flat.findIndex(({ x }) => x >= part)
    const index = found < 1 ? (found < 0 ? flat.length - 1 : 1) : found
    const [a, b] = [flat[index - 1] ?? flat[0], flat[index] ?? flat[flat.length - 1]]
    const [pa, pb] = [points[index - 1] ?? points[0], points[index] ?? points[points.length - 1]]
    return a && b && b.x > a.x ? pa.x + ((part - a.x) / (b.x - a.x)) * (pb.x - pa.x) : (pb?.x ?? 0)
  }
  let last = -Infinity
  const labels: (CoverLabel | null)[] = []
  const slices = marks.map(({ from, to }, index) => {
    const [a, b] = [at(from), at(to)]
    const middle = (a + b) / 2
    const x = -lineYAt({ points, x: middle })
    const before = x > 76
    labels[index] = middle - last < 24 ? null : { left: x + (before ? -12 : 12), top: middle - 10, before }
    if (labels[index]) last = middle
    return linePath(lineSlice({ points, from: a, to: b }), { down: true })
  })
  const shots: CoverSpot[] = []
  order.forEach(({ index }, position) => {
    shots[index] = spots[position]
  })
  return { width: COVER_PHONE, height: Math.round(height), line: linePath(points, { down: true }), shots, marks: slices, labels }
}

/* ---- 기사마다 자기 면 ---- */

/** 여섯 편까지만 큰 면이다. 서른 편을 모두 이 크기로 늘어놓으면 끝까지 훑을 수 없다 */
export const splitFaces = <T>(items: T[], limit = 6) => ({ faces: items.slice(0, limit), rows: items.slice(limit) })

export type FaceKind = 'box' | 'side' | 'flip' | 'text'

/** 면의 짜임 — 글 상자가 파고드는 넓은 면과 사진·글이 나란한 면이 번갈아 온다. 세로 사진은 넓게 자르지 않는다 */
export const faceKind = ({ index, photo }: { index: number; photo?: { width?: number; height?: number } }): FaceKind => {
  if (!photo) return 'text'
  const turn = index % 3
  if (photo.width && photo.height && photo.width < photo.height * 1.15) return turn === 2 ? 'flip' : 'side'
  return turn === 0 ? 'box' : turn === 1 ? 'side' : 'flip'
}

/* ---- 길 글의 구간 ---- */

export type LegMark = { from: number; to: number }

/** 0.4 + 0.5 + 0.6이 1.4999…가 되지 않게 */
const tidy = (value: number) => Math.round(value * 1e6) / 1e6

/** 구간마다의 양(거리·시간·칸)을 더해 시작과 끝을 낸다 */
export const legMarks = (legs: { amount: number }[]): LegMark[] => {
  let sum = 0
  return legs.map(({ amount }) => {
    const from = sum
    sum = tidy(sum + amount)
    return { from, to: sum }
  })
}

type ReadAmountInput = { marks: LegMark[]; /** 구간마다 위 끝의 자리(px) */ tops: number[]; /** 마지막 구간의 아래 끝 */ bottom: number; /** 지금 읽는 줄 */ at: number }

/** 읽는 줄이 지금까지 지나온 양 — 구간이 길게 쓰였든 짧게 쓰였든 그 구간의 양만큼만 나아간다 */
export const readAmount = ({ marks, tops, bottom, at }: ReadAmountInput): number => {
  const index = tops.filter((top) => top <= at).length - 1
  const mark = marks[index]
  if (!mark || bottom <= tops[0]) return 0
  const next = tops[index + 1] ?? bottom
  const part = next > tops[index] ? Math.min(1, (at - tops[index]) / (next - tops[index])) : 0
  return mark.from + (mark.to - mark.from) * part
}

/** 지나온 만큼(0~1) — 위 띠의 선이 이만큼 진해진다. 선을 다시 그리지 않고 같은 선을 이 비율에서 자른다 */
export const readShare = ({ amount, end }: { amount: number; end: number }) => (end > 0 ? Math.min(1, Math.max(0, amount / end)) : 0)
