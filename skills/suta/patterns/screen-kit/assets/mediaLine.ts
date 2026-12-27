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

/** SVG path의 d. extend를 주면 양 끝 값이 그만큼 옆으로 이어진다(화면 끝까지 가는 띠) */
export const linePath = (points: MediaPoint[], { extend = 0 }: { extend?: number } = {}) => {
  if (points.length < 2) return ''
  const first = points[0]
  const last = points[points.length - 1]
  const lead = extend > 0 ? `M${round(first.x - extend)} ${round(first.y)}L` : 'M'
  const tail = extend > 0 ? `L${round(last.x + extend)} ${round(last.y)}` : ''
  if (points.length === 2) return `${lead}${round(first.x)} ${round(first.y)}L${round(last.x)} ${round(last.y)}${tail}`
  const lean = slopes(points)
  const curves = points.slice(1).map((point, index) => {
    const from = points[index]
    const third = (point.x - from.x) / 3
    return `C${round(from.x + third)} ${round(from.y + lean[index] * third)} ${round(point.x - third)} ${round(point.y - lean[index + 1] * third)} ${round(point.x)} ${round(point.y)}`
  })
  return `${lead}${round(first.x)} ${round(first.y)}${curves.join('')}${tail}`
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

/* ---- 표지의 사진 ---- */

/** 첫 덩어리의 사진은 이보다 작아지지 않는다 — 우표만 해지면 지면이 아니라 사진을 얹은 그래프로 읽힌다 */
const SHOT_MIN = 200
const SHOT = { lead: 620, tall: 280, other: 300 }

/** 사진의 비율에서 걸어 둘 크기를 낸다. 폭과 높이를 모르면 정사각이다 */
export const shotSize = ({ photo, lead = false }: { photo: { width?: number; height?: number }; lead?: boolean }) => {
  const ratio = photo.width && photo.height ? photo.width / photo.height : 1
  const width = lead ? SHOT.lead : ratio < 0.9 ? SHOT.tall : SHOT.other
  const height = width / ratio
  return { width, height: Math.round(Math.min(lead ? 480 : 420, Math.max(SHOT_MIN, height))) }
}

export type ShotInput = { /** 선에서의 자리, 0~1 */ at: number; width: number; height: number }
export type ShotSpot = { left: number; top: number; width: number; height: number }

type IssueShotsInput = {
  shots: ShotInput[]
  points: MediaPoint[]
  width: number
  gap?: number
  /** 사진 아래 끝과 선 사이 */
  lift?: number
  /** 제목이 차지하는 폭 */
  title?: number
}

/** 사진을 값의 자리에 세운다. 겹치면 옆으로 밀고, 그 폭에서 선이 가장 높은 곳 바로 위에 아래 끝을 둔다.
 * line은 판의 위 끝에서 선 상자까지의 거리, room은 사진 위로 비는 높이 — 제목이 그만큼 내려앉는다 */
export const issueShots = ({ shots, points, width, gap = 12, lift = 24, title = 620 }: IssueShotsInput) => {
  const order = shots.map((shot, index) => ({ ...shot, index })).sort((a, b) => a.at - b.at)
  const room = width - gap * Math.max(0, order.length - 1)
  const total = order.reduce((sum, shot) => sum + shot.width, 0)
  // 자리가 모자라면 200을 넘는 몫에서만 줄인다
  const spare = order.reduce((sum, shot) => sum + Math.max(0, shot.width - SHOT_MIN), 0)
  const cut = total > room && spare > 0 ? Math.min(1, (total - room) / spare) : 0
  const sized = order.map((shot) => {
    const next = shot.width - Math.max(0, shot.width - SHOT_MIN) * cut
    return { ...shot, width: next, height: (shot.height * next) / shot.width }
  })

  let edge = 0
  const lefts = sized.map((shot) => {
    const left = Math.max(edge, shot.at * width - shot.width / 2)
    edge = left + shot.width + gap
    return left
  })
  // 오른쪽 끝을 넘은 만큼 뒤에서부터 되민다
  let limit = width
  for (let index = sized.length - 1; index >= 0; index -= 1) {
    lefts[index] = Math.max(0, Math.min(lefts[index], limit - sized[index].width))
    limit = lefts[index] - gap
  }

  const bottoms = sized.map((shot, index) => crestIn({ points, from: lefts[index], to: lefts[index] + shot.width }) - lift)
  const line = Math.max(0, ...sized.map((shot, index) => shot.height - bottoms[index]))
  const spots = sized.map((shot, index) => ({ index: shot.index, left: lefts[index], top: line + bottoms[index] - shot.height, width: shot.width, height: shot.height }))

  const free = (from: number, to: number) => {
    const under = spots.filter((spot) => spot.left < to && spot.left + spot.width > from).map((spot) => spot.top)
    return under.length > 0 ? Math.min(...under) : line
  }
  const start = free(0, title)
  const end = free(width - title, width)
  return {
    shots: spots.sort((a, b) => a.index - b.index).map(({ left, top, width: w, height }): ShotSpot => ({ left, top, width: w, height })),
    line,
    height: line + Math.max(0, ...points.map(({ y }) => y)),
    // 비슷하면 왼쪽이다 — 글은 왼쪽에서 시작하는 편이 읽기 쉽다
    room: { start, end, side: end > start + 80 ? ('end' as const) : ('start' as const) },
  }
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
