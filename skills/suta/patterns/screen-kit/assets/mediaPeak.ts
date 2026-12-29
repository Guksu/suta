import { fitSize, longestEm, textEm } from './fitText'

/* 절정이 있는 기사(screen-kit-media-peak.css)의 셈 — 막대의 축척, 앞글이 앉는 쪽, 값만큼 커지는 숫자, 큰 글자의 줄과 크기.
 *
 * 머리의 막대와 구간의 막대는 한 축척을 쓴다. 눈대중으로 높이를 주면 숫자와 막대가 어긋나고, 읽는 사람은 어긋난 막대를 믿지 않는다.
 * 화면을 건드리지 않는 순수 함수라 서버에서도 그대로 돈다. */

export type PeakAmount = number | undefined

const round = ({ value, digits }: { value: number; digits: number }) => Math.round(value * 10 ** digits) / 10 ** digits

/** 축척의 끝 — 가장 큰 값. 빈칸(undefined)은 세지 않는다 */
export const peakMax = (values: PeakAmount[]) => Math.max(0, ...values.filter((value) => value !== undefined))

/** 막대의 높이, 0~1. 0 밑의 값은 서지 않으니 이 꼴은 0에서 시작하는 값(키·무게·높이·횟수)에만 쓴다 */
export const peakShare = ({ value, max }: { value: PeakAmount; max: number }) =>
  value === undefined || !(max > 0) ? 0 : round({ value: Math.min(Math.max(value / max, 0), 1), digits: 4 })

/** 한 줄에 선 값들의 소수 자리 — 가장 긴 값에 맞춘다. "0.6"과 "0.55"가 나란히 서면 잰 법이 다른 값으로 읽힌다 */
export const peakPlaces = (values: PeakAmount[]) => Math.max(0, ...values.map((value) => (value === undefined ? 0 : (String(value).split('.')[1]?.length ?? 0))))

/** 값을 적는 법 — 천 단위 쉼표. places를 주면 소수를 그 자리까지 채운다 */
export const peakText = (value: number, places?: number) =>
  value.toLocaleString('en-US', places === undefined ? undefined : { minimumFractionDigits: places, maximumFractionDigits: places })

/** 앞글이 덮는 폭(본문의 몇)과, 그 아래에 서도 되는 가장 높은 막대 */
const COPY_WIDTH = 0.42
const COPY_UNDER = 0.5

/** 앞글이 앉을 쪽. 막대가 낮은 쪽의 빈자리에 앉고, 양쪽이 다 높으면 막대 위로 올라간다.
 * under는 앞글이 덮는 칸의 가장 높은 막대(0~1) — 앞글과 값의 이름이 이 위에 선다 */
export const peakCopy = (values: PeakAmount[]): { side: 'start' | 'end' | 'above'; under: number } => {
  const max = peakMax(values)
  if (!(max > 0)) return { side: 'above', under: 0 }
  const cells = Math.ceil(values.length * COPY_WIDTH)
  const top = (part: PeakAmount[]) => peakShare({ value: peakMax(part), max })
  const start = top(values.slice(0, cells))
  const end = top(values.slice(-cells))
  if (start <= COPY_UNDER) return { side: 'start', under: start }
  if (end <= COPY_UNDER) return { side: 'end', under: end }
  return { side: 'above', under: 0 }
}

/** 여백에 서는 숫자의 가장 작은·가장 큰 크기(px)와 여백 열의 폭 */
const STEP_SMALL = 48
const STEP_LARGE = 168
const STEP_ROOM = 330
const STEP_TRACKING = -0.05

/** 구간마다의 숫자 크기(px) — 값의 차만큼 커진다. 자릿수가 길면 여백 열(room)에 들게 줄인다 */
export const peakSizes = ({ values, room = STEP_ROOM }: { values: number[]; room?: number }) => {
  const low = Math.min(...values)
  const span = Math.max(...values) - low
  const places = peakPlaces(values)
  return values.map((value) => {
    const grown = span > 0 ? STEP_SMALL + ((STEP_LARGE - STEP_SMALL) * (value - low)) / span : (STEP_SMALL + STEP_LARGE) / 2
    return Math.floor(Math.min(grown, room / textEm({ text: peakText(value, places), tracking: STEP_TRACKING })))
  })
}

/** 글을 count줄로 — 가장 긴 줄이 가장 짧아지는 띄어쓰기에서 나눈다. 낱말이 모자라면 낱말 수만큼 */
export const splitLines = ({ text, count }: { text: string; count: number }): string[] => {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (count <= 1 || words.length <= 1) return [words.join(' ')]
  if (words.length <= count) return words
  const cuts = words.slice(0, words.length - count + 1).map((_, index) => [
    words.slice(0, index + 1).join(' '),
    ...splitLines({ text: words.slice(index + 1).join(' '), count: count - 1 }),
  ])
  return cuts.reduce((best, cut) => (longestEm({ lines: cut }) < longestEm({ lines: best }) ? cut : best))
}

type FitLines = {
  text: string
  /** 채울 폭(cqi) */
  inline: number
  /** 가장 큰 크기(cqi). 배열이면 한 줄일 때, 두 줄일 때… 의 크기 — 줄이 늘수록 작아야 아래 것이 첫 화면에 남는다 */
  max: number | number[]
  /** 이만큼 크면 줄을 더 나누지 않는다(cqi) */
  enough: number
  /** 가장 많은 줄 */
  most: number
  tracking?: number
}

const maxOf = ({ max, count }: { max: number | number[]; count: number }) => (typeof max === 'number' ? max : max[Math.min(count, max.length) - 1])

/** 넉넉히 크게 서는 가장 적은 줄 수와 그 크기(cqi). max는 그 줄 수에서 커져도 되는 끝이다 */
export const fitLines = ({ text, inline, max: limit, enough, most, tracking = 0 }: FitLines) => {
  const tries = Array.from({ length: most }, (_, index) => {
    const lines = splitLines({ text, count: index + 1 })
    const max = maxOf({ max: limit, count: lines.length })
    return { lines, size: fitSize({ lines, inline, tracking, max }), max }
  })
  return tries.find(({ size }) => size >= enough) ?? tries.reduce((best, item) => (item.size > best.size ? item : best))
}

/** 폰의 줄 — 글에 줄바꿈(\n)이 있으면 그 자리에서 나눈다. 길이로만 나누면 뜻이 끊기는 제목이 있다 */
const phoneLines = (fit: FitLines) => {
  if (!fit.text.includes('\n')) return fitLines(fit)
  const lines = fit.text.split('\n').map((line) => line.trim()).filter(Boolean)
  const max = maxOf({ max: fit.max, count: lines.length })
  return { lines, size: fitSize({ lines, inline: fit.inline, tracking: fit.tracking, max }), max }
}

/** 제목의 가장 큰 크기(cqi) — 줄이 늘면 작아진다. 그대로 두면 막대의 밑선이 첫 화면 밖으로 밀린다 */
const TITLE_WIDE = [12.2, 10]
const TITLE_PHONE = [21.5, 21.5, 18, 15]

/** 기사 제목 — 넓은 화면은 화면 폭을 채우는 한 줄(길면 두 줄), 폰은 두 줄(길면 네 줄).
 *  여기서 낸 크기는 어림이다. 폭은 여백을 뺀 92와 89보다 좁게 잡아 글꼴이 오지 않아도 넘치지 않고, 화면이 뜨면 실제 폭을 재어 max까지 채운다 */
export const peakTitle = (title: string) => ({
  wide: fitLines({ text: title, inline: 80, max: TITLE_WIDE, enough: 7, most: 2, tracking: -0.045 }),
  phone: phoneLines({ text: title, inline: 78, max: TITLE_PHONE, enough: 18, most: 4, tracking: -0.045 }),
})

/** 절정에 선 한마디 — 값보다 작고 제목만큼 크다 */
export const peakWords = (say: string) => ({
  wide: fitLines({ text: say, inline: 80, max: 11, enough: 8, most: 3, tracking: -0.045 }),
  phone: phoneLines({ text: say, inline: 78, max: 19, enough: 14, most: 4, tracking: -0.045 }),
})

const FIGURE_TRACKING = -0.07
/** 값에 붙는 단위의 크기(값의 몇) */
const UNIT_SIZE = 0.22

/** 절정에 선 값의 크기(cqi). 단위까지 폭 안에 든다 */
export const peakFigure = ({ value, unit = '' }: { value: string; unit?: string }) => {
  const em = textEm({ text: value, tracking: FIGURE_TRACKING }) + (unit ? (textEm({ text: unit }) + 0.2) * UNIT_SIZE : 0)
  const fit = ({ inline, max }: { inline: number; max: number }) => (em > 0 ? round({ value: Math.min(inline / em, max), digits: 1 }) : max)
  return { wide: fit({ inline: 86, max: 33 }), phone: fit({ inline: 86, max: 56 }) }
}

/** 값의 쉼표가 밑선 아래로 내려오는 만큼과 단위의 꼬리(g·y·p)가 내려오는 만큼(값 크기의 몇) */
const COMMA_TAIL = 0.2
const UNIT_TAIL = 0.06
const TAILS = /[gjpqyQ,;()]/

/** 값 아래에 비울 자리(em) — 꼬리가 없으면 0이라 숫자가 사진의 윗선을 바로 딛는다. 꼬리가 있는데 붙이면 사진에 잘린다 */
export const peakTail = ({ value, unit = '' }: { value: string; unit?: string }) => (TAILS.test(value) ? COMMA_TAIL : TAILS.test(unit) ? UNIT_TAIL : 0)

/** 값 줄에 선 숫자의 크기(cqi) — 가장 긴 값이 제 칸의 여덟에서 아홉 할 안에 든다 */
export const peakDigits = ({ values, columns }: { values: PeakAmount[]; columns: number }) => {
  const places = peakPlaces(values)
  return fitSize({
    lines: values.filter((value) => value !== undefined).map((value) => peakText(value, places)),
    inline: (100 / Math.max(columns, 1)) * 0.86,
    max: 4.9,
  })
}

/** 폰 가운데 가장 좁은 폭에서 때 줄이 쓰는 폭과, 때 하나의 글자 크기·양옆 틈(px) */
const MARK_ROOM = 300
const MARK_SIZE = 13
const MARK_GAP = 6

/** 폰에서 보일 때 — 칸이 좁으면 몇 칸에 하나만 보인다. 첫 칸과 결말의 칸은 늘 보이고, 결말에 붙는 칸은 뺀다 */
export const peakMarks = (labels: string[]): boolean[] => {
  const cell = MARK_ROOM / Math.max(labels.length, 1)
  const every = Math.max(1, Math.ceil((longestEm({ lines: labels }) * MARK_SIZE + MARK_GAP) / cell))
  const last = labels.length - 1
  return labels.map((_, index) => index === last || index === 0 || (index % every === 0 && last - index >= every))
}

/** 폰의 막대 폭(px, 320에서 52·390에서 60) — 이름이 이 폭을 넘으면 줄을 바꾼다 */
const NAME_ROOM = 56

/** 막대 밑에 서는 이름의 줄 수(1~3) */
export const peakNameLines = (names: string[]) => Math.min(3, Math.max(1, Math.ceil((longestEm({ lines: names }) * MARK_SIZE) / NAME_ROOM)))
