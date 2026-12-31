/**
 * suta 렌더 검사 순수 코어 — 실제 브라우저에서 측정한 뷰포트 탐침(ViewportProbe)을 판정한다(DOM·브라우저 의존성 0).
 *
 * 정적 검사(audit.mjs)는 CSS·마크업 소스만 보므로, 실행 시점의 가로 넘침·작은 터치 영역·컨테이너 잘림·
 * 떠 있는 패널/고정 바 가림·실제 합성 명도 대비를 잡지 못한다. 브라우저 CLI(audit-render.mjs)는 DOM 좌표와
 * 계산된 스타일만 수집하고, 판정과 요약은 모두 이 파일에 모아 단위 테스트로 검증한다.
 */
import { isAbsolute, resolve } from 'node:path'
import { cwd as processCwd } from 'node:process'
import { pathToFileURL } from 'node:url'
import { nearTokens, SUTA_TOKENS } from '../patterns/layout-audit/assets/tokenNames.ts'

export type Box = {
  left: number
  right: number
  top: number
  bottom: number
}

export type Rgba = {
  r: number
  g: number
  b: number
  a: number
}

export type RenderSeverity = 'error' | 'warn'

export type RenderRule =
  | 'horizontal-overflow'
  | 'tiny-text'
  | 'small-touch-target'
  | 'clipped-text'
  | 'occluded-content'
  | 'low-contrast'
  | 'text-overlap'
  | 'unread-text'
  | 'missing-token'
  | 'empty-page'
  | 'resource-failed'

export type RenderFinding = {
  viewport: number
  rule: RenderRule
  severity: RenderSeverity
  selector: string
  message: string
  fix: string
  detail?: string
}

export type TextProbe = {
  selector: string
  text: string
  fontSize: number
  fontWeight?: number
  color: string
  background: string
  box: Box
  /** overflow-x: hidden·clip 조상의 교집합 상자 — 없으면 null */
  clip?: Box | null
  /** 테두리나 바탕으로 눈에 보이는 가장 가까운 칸 — 없으면 null */
  frame?: Box | null
  ellipsis?: boolean
  /** 잠긴 조작 요소의 글자 — WCAG 1.4.3의 예외 */
  disabled?: boolean
  /** 고정(fixed·sticky)된 층 안의 글자 */
  pinned?: boolean
  /** 조상의 불투명도를 모두 곱한 값(글자 자신의 불투명도는 color에 들어 있다) */
  parentOpacity?: number
  /** 사진·동영상·캔버스 위에 놓인 글자 — 글자를 지우고 찍은 화면에서 읽은 색. 있으면 background 대신 쓴다 */
  backdrop?: Backdrop | null
}

export type Backdrop = {
  /** 글자 뒤 픽셀의 가운데 값 */
  typical: string
  /** 가장 안 읽히는 10%의 경계에 있는 픽셀 */
  worst: string
  /** 글자 뒤가 사진인가 도형(SVG·캔버스)인가 — 고칠 방법이 다르다. 없으면 사진으로 본다 */
  kind?: 'photo' | 'drawing'
}

/**
 * 글자 뒤의 픽셀을 끝내 읽지 못한 까닭 — covered: 어느 자리로 옮겨도 다른 층(열린 창·바)에 덮인다, moving: 찍는 사이 계속 움직인다,
 * photo: 뒤의 사진이 뜨지 않았다, turned: 입체로 돌았거나 45°쯤 기울어 글자의 자리를 모른다, limit: 쪽이 길어 차례가 오지 않았다
 */
export type UnreadReason = 'covered' | 'moving' | 'photo' | 'turned' | 'limit'

export type UnreadProbe = { selector: string; text: string; reason: UnreadReason }

export type TargetProbe = {
  selector: string
  label?: string
  width: number
  height: number
  /** 문장(<p>) 안 인라인 링크 — WCAG 2.2 2.5.8 예외 대상 */
  inlineLink?: boolean
}

export type OccluderKind = 'fixed-bar' | 'side-panel'

export type OccluderProbe = {
  selector: string
  kind: OccluderKind
  box: Box
}

/** 글자 한 줄이 그려지는 상자 — id는 texts의 순서(줄바꿈된 줄들은 같은 번호) */
export type TextLine = { id: number; box: Box }

export type OverlapProbe = {
  selector: string
  text: string
  otherSelector: string
  otherText: string
  width: number
  height: number
}

export type ContentBoxKind = 'table-cell' | 'text'

export type ContentBoxProbe = {
  selector: string
  kind: ContentBoxKind
  text?: string
  box: Box
  insideOccluder?: boolean
  occluderSelector?: string | null
  /** 이 자리를 잰 때에 맞는 가림 — 하단 바는 끝까지 내린 화면에서, 옆 패널은 처음 화면에서 잰 본문과 견준다. 없으면 모두와 견준다 */
  seenWith?: OccluderKind
}

/** 받지 못한 것(문서는 오류 응답) — 빠지면 잰 화면이 실제 화면이 아닐 수 있다 */
export type FailedResource = {
  url: string
  type: 'script' | 'stylesheet' | 'document' | 'image'
  /** 응답 코드(404) 또는 브라우저가 알린 이유(net::ERR_FAILED) */
  reason: string
  /** 화면과 같은 곳(같은 origin·로컬 파일)에서 불러온 것 */
  own: boolean
}

/** 대체값 없이 쓴 변수에 값이 없어 브라우저가 버린 선언 — 이름마다 처음 나온 자리 하나 */
export type MissingToken = { name: string; prop: string; selector: string }

export type MissingTokensProbe = {
  /** 화면의 맨 위나 그 자리에서 suta 토큰의 값이 하나라도 보이는가 */
  hasTokens: boolean
  uses: MissingToken[]
}

export type ViewportProbe = {
  viewport: { width: number; height: number }
  scrollWidth: number
  texts?: TextProbe[]
  targets?: TargetProbe[]
  occluders?: OccluderProbe[]
  contentBoxes?: ContentBoxProbe[]
  failedResources?: FailedResource[]
  /** 서로 겹쳐 둘 다 보이는 글자 짝 */
  overlaps?: OverlapProbe[]
  /** 대비를 재지 못한 글자 */
  unread?: UnreadProbe[]
  /** 값이 없는 변수 */
  missingTokens?: MissingTokensProbe
  /** 글자·누를 것이 없을 때, 재지 못하는 것(그림·캔버스·iframe·웹 컴포넌트)은 보이는가 */
  hasUnmeasurable?: boolean
}

export type ViewportEvaluation = {
  viewport: { width: number; height: number }
  scrollWidth: number
  findings: RenderFinding[]
  errors: number
  warnings: number
}

export type RenderReport = {
  target: string
  viewports: ViewportEvaluation[]
  findings: RenderFinding[]
  errors: number
  warnings: number
  ok: boolean
  /** --click 대상을 누르지 못해 누르기 전 화면을 잰 폭 */
  clickMissed?: number[]
}

// 하위 픽셀 반올림으로 생기는 1px 이내 차이는 넘침·잘림으로 보지 않는다
const SUBPIXEL_TOLERANCE = 1
// 최소 글자 크기(px) — 정적 검사·suta 본문 하한과 맞춘다
const MIN_FONT_SIZE = 12
// 최소 조작 영역(px) — WCAG 2.2 2.5.8 Target Size (Minimum)
const MIN_TOUCH_TARGET = 24
// 화면 낭독용 숨김 상자(sr-only 1×1 등)를 걸러내는 최소 가시 크기
const MIN_VISIBLE_BOX = 4
// 떠 있는 패널·고정 바가 본문을 가렸다고 보는 최소 X·Y 양축 겹침 크기
const MIN_OCCLUSION_PX = 4
// WCAG 2.1 AA 명도 대비 기준(일반 글자 4.5:1, 큰 글자 3.0:1)
const NORMAL_CONTRAST_MIN = 4.5
const LARGE_CONTRAST_MIN = 3.0
// WCAG 2.1 큰 글자 기준 — 18pt(24px) 이상 또는 14pt 굵게(18.66px, weight >= 700)
const LARGE_TEXT_PX = 24
const LARGE_BOLD_TEXT_PX = 18.66
const LARGE_BOLD_WEIGHT = 700

const UNREAD_REASONS: [UnreadReason, string][] = [
  ['covered', '다른 층에 덮임'],
  ['moving', '찍는 동안 움직임'],
  ['photo', '사진이 뜨지 않음'],
  ['turned', '입체로 돌거나 크게 기욺'],
  ['limit', '쪽이 길어 남음'],
]

// 글자 뒤의 색을 읽으려고 한 폭에 찍는 장수와 시간. 한 장에 0.2초 안팎이라 보통 쪽은 기본값에서 끝난다
const BASE_SHOTS = 48
const BASE_READ_MS = 12_000
/** 아주 긴 쪽은 그리는 것도 무거워 한 장에 반 초쯤 걸린다 */
const MS_PER_SCREEN = 500
const MAX_SCREENS = 120

/** 쪽이 길면 상한도 함께 늘린다 — 화면이 백 개 넘게 이어지는 쪽에서 아래쪽 글자를 재지 못한 채 끝나지 않게 */
export const readBudget = ({ pageHeight, viewportHeight }: { pageHeight: number; viewportHeight: number }) => {
  const screens = Math.ceil(pageHeight / viewportHeight)
  const counted = Number.isFinite(screens) ? Math.min(screens, MAX_SCREENS) : 0
  return { shots: Math.max(BASE_SHOTS, counted), ms: Math.max(BASE_READ_MS, counted * MS_PER_SCREEN) }
}

const OPAQUE_WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 }

const clamp = ({ value, min, max }: { value: number; min: number; max: number }): number =>
  Math.min(max, Math.max(min, value))

const round1 = (value: number): number => Math.round(value * 10) / 10

const previewText = (text: string): string => {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > 32 ? `${clean.slice(0, 32)}…` : clean
}

const parseChannel = (token: string): number | null => {
  const trimmed = token.trim()
  if (trimmed.endsWith('%')) {
    const pct = Number.parseFloat(trimmed.slice(0, -1))
    if (!Number.isFinite(pct)) return null
    return clamp({ value: (pct / 100) * 255, min: 0, max: 255 })
  }
  const num = Number.parseFloat(trimmed)
  if (!Number.isFinite(num)) return null
  return clamp({ value: num, min: 0, max: 255 })
}

const parseAlpha = (token: string): number | null => {
  const trimmed = token.trim()
  if (trimmed.endsWith('%')) {
    const pct = Number.parseFloat(trimmed.slice(0, -1))
    if (!Number.isFinite(pct)) return null
    return clamp({ value: pct / 100, min: 0, max: 1 })
  }
  const num = Number.parseFloat(trimmed)
  if (!Number.isFinite(num)) return null
  return clamp({ value: num, min: 0, max: 1 })
}

const parseHex = (raw: string): Rgba | null => {
  const hex = raw.slice(1)
  if (hex.length === 3 || hex.length === 4) {
    const r = Number.parseInt(hex[0] + hex[0], 16)
    const g = Number.parseInt(hex[1] + hex[1], 16)
    const b = Number.parseInt(hex[2] + hex[2], 16)
    const a = hex.length === 4 ? Number.parseInt(hex[3] + hex[3], 16) / 255 : 1
    if ([r, g, b, a].some(Number.isNaN)) return null
    return { r, g, b, a }
  }
  if (hex.length === 6 || hex.length === 8) {
    const r = Number.parseInt(hex.slice(0, 2), 16)
    const g = Number.parseInt(hex.slice(2, 4), 16)
    const b = Number.parseInt(hex.slice(4, 6), 16)
    const a = hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1
    if ([r, g, b, a].some(Number.isNaN)) return null
    return { r, g, b, a }
  }
  return null
}

/**
 * CSS 색상 문자열(rgb·rgba·CSS Color 4 공백/슬래시·hex·transparent)을 RGBA 객체로 파싱한다.
 * 계산된 스타일은 보통 rgb/rgba지만, 테스트와 토큰 검증을 위해 hex·현대 문법도 함께 지원한다.
 */
export const parseRgba = (color: string): Rgba | null => {
  const trimmed = color.trim().toLowerCase()
  if (!trimmed) return null
  if (trimmed === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
  if (trimmed.startsWith('#')) return parseHex(trimmed)

  const match = trimmed.match(/^rgba?\(\s*([^)]+)\s*\)$/)
  if (!match) return null

  const body = match[1].trim()
  let rgbTokens: string[]
  let alphaToken: string | undefined

  if (body.includes('/')) {
    const slashParts = body.split('/')
    if (slashParts.length !== 2) return null
    rgbTokens = slashParts[0].trim().split(/[\s,]+/).filter(Boolean)
    alphaToken = slashParts[1].trim()
  } else if (body.includes(',')) {
    const commaParts = body.split(',').map((part) => part.trim()).filter(Boolean)
    rgbTokens = commaParts.slice(0, 3)
    alphaToken = commaParts[3]
  } else {
    const spaceParts = body.split(/\s+/).filter(Boolean)
    rgbTokens = spaceParts.slice(0, 3)
    alphaToken = spaceParts[3]
  }

  if (rgbTokens.length !== 3) return null
  const r = parseChannel(rgbTokens[0])
  const g = parseChannel(rgbTokens[1])
  const b = parseChannel(rgbTokens[2])
  const a = alphaToken !== undefined ? parseAlpha(alphaToken) : 1
  if (r === null || g === null || b === null || a === null) return null
  return { r, g, b, a }
}

/** 반투명 전경색을 배경색 위에 Porter-Duff source-over 방식으로 합성한다 */
export const blendRgba = ({ fg, bg }: { fg: Rgba; bg: Rgba }): Rgba => {
  const outA = fg.a + bg.a * (1 - fg.a)
  if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 }
  return {
    r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / outA,
    g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / outA,
    b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / outA,
    a: outA,
  }
}

const channelLuminance = (channel: number): number => {
  const s = clamp({ value: channel, min: 0, max: 255 }) / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

const relativeLuminance = ({ r, g, b }: Rgba): number =>
  0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)

/**
 * WCAG 2.1 명도 대비(1.0~21.0)를 계산한다.
 * 반투명 배경은 흰 캔버스 위에, 반투명 전경색은 불투명 배경 위에 합성해 실제 보이는 색으로 잰다.
 */
export const contrastRatio = ({
  foreground,
  background,
}: {
  foreground: string | Rgba
  background: string | Rgba
}): number | null => {
  const fg = typeof foreground === 'string' ? parseRgba(foreground) : foreground
  const bg = typeof background === 'string' ? parseRgba(background) : background
  if (!fg || !bg) return null

  const opaqueBg = bg.a < 1 ? blendRgba({ fg: bg, bg: OPAQUE_WHITE }) : bg
  const effectiveFg = fg.a < 1 ? blendRgba({ fg, bg: opaqueBg }) : fg
  const l1 = relativeLuminance(effectiveFg)
  const l2 = relativeLuminance(opaqueBg)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

/** 글자 뒤에서 읽은 픽셀([r, g, b])을 이 글자색으로 읽기 쉬운 순서로 세워 가운데와 아래 10%를 고른다 */
export const readBackdrop = ({ pixels, color }: { pixels: number[][]; color: string }): Backdrop | null => {
  const seen = pixels
    .map(([r, g, b]) => ({ css: `rgb(${r}, ${g}, ${b})`, ratio: contrastRatio({ foreground: color, background: { r, g, b, a: 1 } }) ?? 0 }))
    .sort((a, b) => a.ratio - b.ratio)
  if (seen.length === 0) return null
  return { typical: seen[Math.floor(seen.length / 2)].css, worst: seen[Math.floor(seen.length / 10)].css }
}

/**
 * 검사 대상 문자열을 브라우저가 열 수 있는 URL로 정규화한다.
 * http(s)://·file:// URL은 그대로 두고, 상대·절대 로컬 HTML 파일 경로만 file:// URL로 바꾼다.
 */
export const normalizeTargetUrl = ({
  target,
  cwd = processCwd(),
}: {
  target: string
  cwd?: string
}): string => {
  const trimmed = target.trim()
  if (!trimmed) throw new Error('검사 대상 URL 또는 HTML 파일 경로가 비어 있다.')
  if (/^(https?|file):\/\//i.test(trimmed)) return trimmed
  const absolutePath = isAbsolute(trimmed) ? trimmed : resolve(cwd, trimmed)
  return pathToFileURL(absolutePath).href
}

/** 쉼표로 구분된 뷰포트 폭 목록(예: "320,390,1280")을 검증해 중복 없는 숫자 배열로 파싱한다 */
export const parseWidths = (raw: string): number[] => {
  const parts = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) throw new Error('--widths 값이 비어 있다.')
  const widths: number[] = []
  for (const part of parts) {
    if (!/^\d+$/.test(part)) throw new Error(`잘못된 뷰포트 폭: ${part}`)
    const value = Number.parseInt(part, 10)
    if (value < 200 || value > 4000) throw new Error(`뷰포트 폭은 200~4000px 범위여야 한다: ${part}`)
    if (!widths.includes(value)) widths.push(value)
  }
  return widths
}

// 겹침으로 보는 최소 크기(px) — 자간·기울임으로 1px쯤 닿는 것은 읽는 데 지장이 없다
const MIN_TEXT_OVERLAP_PX = 3
// 이보다 대비가 낮은 글자는 읽으라고 둔 것이 아니다(제목 뒤에 크게 깐 옅은 숫자·상호)
const MIN_READABLE_RATIO = 1.5
// 그림자·분수 별점처럼 같은 글자를 겹쳐 그릴 때 어긋나는 폭(px)
const SAME_TEXT_SHIFT_PX = 6

/** 겹치면 읽기 어려워지는 글자인가 — 따옴표·별표 같은 기호뿐이거나 바탕에 묻히는 장식은 아니다 */
const isReadableText = ({ text, color, background, backdrop, parentOpacity = 1 }: TextProbe): boolean => {
  if (!/[\p{L}\p{N}]/u.test(text)) return false
  const ink = parseRgba(color)
  if (!ink) return true
  const seen = { ...ink, a: ink.a * parentOpacity }
  // 바탕이 사진이면 대비를 모른다 — 거의 투명한 글자만 뺀다
  return (contrastRatio({ foreground: seen, background: backdrop?.typical ?? background }) ?? (seen.a > 0.15 ? Infinity : 0)) >= MIN_READABLE_RATIO
}

/**
 * 좌표가 겹친 글자 짝을 찾는다. lines의 id는 texts의 순서다. 화면에서 둘 다 보이는지는 브라우저가 확인한다.
 * 한쪽만 고정(fixed·sticky)된 짝은 뺀다 — 스크롤하면 벗어나고, 끝까지 가려지는 것은 occluded-content가 본다
 */
export const findTextOverlaps = ({ lines, texts }: { lines: TextLine[]; texts: TextProbe[] }): { a: number; b: number }[] => {
  const readable = texts.map(isReadableText)
  const sorted = lines.filter(({ id }) => readable[id]).sort((x, y) => x.box.top - y.box.top)
  const pairs = new Map<string, { a: number; b: number }>()
  sorted.forEach((first, index) => {
    for (let next = index + 1; next < sorted.length; next += 1) {
      const second = sorted[next]
      // 위에서 아래로 늘어놓았다 — 시작이 이 줄의 끝보다 아래면 그 뒤도 모두 아래다
      if (second.box.top >= first.box.bottom) break
      if (second.id === first.id || Boolean(texts[first.id].pinned) !== Boolean(texts[second.id].pinned)) continue
      const size = overlapSize({ a: first.box, b: second.box })
      if (size.x < MIN_TEXT_OVERLAP_PX || size.y < MIN_TEXT_OVERLAP_PX) continue
      const isRedrawn =
        texts[first.id].text === texts[second.id].text &&
        Math.abs(first.box.left - second.box.left) <= SAME_TEXT_SHIFT_PX &&
        Math.abs(first.box.top - second.box.top) <= SAME_TEXT_SHIFT_PX
      if (isRedrawn) continue
      const [a, b] = [Math.min(first.id, second.id), Math.max(first.id, second.id)]
      pairs.set(`${a}:${b}`, { a, b })
    }
  })
  return [...pairs.values()]
}

const originOf = (raw: string): string => {
  // file:의 origin은 늘 'null'이라 스킴으로 견준다
  if (raw.startsWith('file:')) return 'file:'
  try {
    return new URL(raw).origin
  } catch {
    return raw
  }
}

/**
 * 화면이 열리는 동안 받지 못한 문서·스크립트·스타일·그림을 모은다. 브라우저를 모는 두 길(Playwright·CDP)이 함께 쓴다.
 * - 화면이 스스로 취소한 요청은 담지 않는다
 * - 같은 주소를 나중에 받았으면 지운다(다시 시도해 성공)
 * - 화면이 새로 열리면 비운다(개발 서버가 준비된 뒤 스스로 새로고침하는 꼴)
 */
export const createResourceLog = () => {
  const failed = new Map<string, Omit<FailedResource, 'own'>>()
  return {
    fail: ({ url, type, reason }: { url: string; type: string; reason: string }) => {
      const kind = type.toLowerCase()
      if ((kind !== 'script' && kind !== 'stylesheet' && kind !== 'document' && kind !== 'image') || /ERR_ABORTED/.test(reason)) return
      if (!failed.has(url)) failed.set(url, { url, type: kind, reason })
    },
    succeed: ({ url }: { url: string }) => {
      failed.delete(url)
    },
    reset: () => failed.clear(),
    /** 다른 주소로 넘어간 화면도 있으므로 마지막 주소(pageUrl)와 견줘 화면 자신의 파일인지 가른다 */
    list: ({ pageUrl }: { pageUrl: string }): FailedResource[] => [...failed.values()].map((item) => ({ ...item, own: originOf(item.url) === originOf(pageUrl) })),
  }
}

const isTinyBox = (bound: Box): boolean =>
  bound.right - bound.left < MIN_VISIBLE_BOX || bound.bottom - bound.top < MIN_VISIBLE_BOX

const hasPositiveArea = (bound: Box): boolean => bound.right > bound.left && bound.bottom > bound.top

const boxesOverlap = ({ a, b }: { a: Box; b: Box }): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

const overlapSize = ({ a, b }: { a: Box; b: Box }): { x: number; y: number } => ({
  x: Math.min(a.right, b.right) - Math.max(a.left, b.left),
  y: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
})

/**
 * 글자 상자가 컨테이너(clip 또는 frame)와 겹치면서 좌우로 1px 넘게 삐져나왔는지 계산한다.
 * 컨테이너 밖에 통째로 놓인 요소(캐러셀 다음 장·접힌 패널)와 sr-only(4px 미만)는 잘림이 아니다.
 */
const horizontalSpill = ({ box, bound }: { box: Box; bound: Box | null | undefined }): number => {
  if (!bound || isTinyBox(bound)) return 0
  if (!boxesOverlap({ a: box, b: bound })) return 0
  const spill = Math.max(box.right - bound.right, bound.left - box.left)
  return spill > SUBPIXEL_TOLERANCE ? spill : 0
}

/** 이 바탕색이면 기준에 못 미치는가 — 못 미치면 바탕을 잘못 짚었을 수 있어 화면의 픽셀로 한 번 더 본다 */
export const isTooPale = ({ color, background, fontSize, fontWeight }: TextProbe): boolean => {
  const ratio = contrastRatio({ foreground: color, background })
  return ratio !== null && ratio < (isLargeText({ fontSize, fontWeight }) ? LARGE_CONTRAST_MIN : NORMAL_CONTRAST_MIN)
}

const isLargeText = ({ fontSize, fontWeight = 400 }: { fontSize: number; fontWeight?: number }): boolean =>
  fontSize >= LARGE_TEXT_PX || (fontSize >= LARGE_BOLD_TEXT_PX && fontWeight >= LARGE_BOLD_WEIGHT)

const isMotionToken = (name: string): boolean => name.startsWith('--motion-')
const MAX_NAMED_TOKENS = 8
// 일부러 정하지 않고 물려받게 두는 이름이 많은 도구 — 고칠 사람이 이 화면에 없다
const FRAMEWORK_NAME = /^--(?:bs|bulma|tw)-/
const isWorthTelling = ({ name, prop }: MissingToken) => SUTA_TOKENS.has(name) || !(FRAMEWORK_NAME.test(name) || /^(?:transition|animation)/.test(prop))

/** 값이 없는 변수를 폭마다 한 줄로 묶는다 — 토큰 파일 하나가 빠지면 수십 곳이 함께 깨진다 */
const missingTokenFinding = ({ width, probe }: { width: number; probe: MissingTokensProbe }): RenderFinding | null => {
  // 브라우저가 값이 없다고 답한 것이라 짐작이 아니다. 다만 suta의 것이 아닌 이름은 비워 두고 물려받게 하는 프로젝트가 있고,
  // 움직임 토큰은 없어도 화면의 모습은 같다 — 둘은 알리기만 한다
  const isLost = ({ name }: MissingToken) => SUTA_TOKENS.has(name) && !isMotionToken(name)
  const lost = probe.uses.filter(isLost)
  const uses = [...lost, ...probe.uses.filter((use) => !isLost(use) && isWorthTelling(use))]
  if (uses.length === 0) return null
  const [first] = uses
  const named = uses.slice(0, MAX_NAMED_TOKENS).map(({ name, prop, selector }) => `${name}(${selector}의 ${prop})`)
  const fixes = [
    lost.length > 0 && !probe.hasTokens && '토큰 파일을 불러오지 않았다 — layout-tokens.css를(톤을 쓰면 tone-presets.css도) 화면에 불러온다. 이미 적었으면 링크 경로와 @import 순서를 본다',
    lost.length > 0 && probe.hasTokens && '이 이름이 든 토큰 파일을 불러왔는지, 토큰을 붙인 틀(data-suta-tone 등) 밖에서 쓴 것은 아닌지 본다',
    uses.some(({ name }) => isMotionToken(name)) && '움직임 토큰은 motion-tokens.css에 있다',
    ...uses
      .filter(({ name }) => !SUTA_TOKENS.has(name))
      .slice(0, 3)
      .map(({ name }) => {
        const near = nearTokens({ name, names: SUTA_TOKENS })
        return near.length > 0 ? `${name} 대신 ${near.join('나 ')}` : `${name}을 선언하거나 var(${name}, 대체값)으로 쓴다`
      }),
  ].filter((fix) => typeof fix === 'string')
  return {
    viewport: width,
    rule: 'missing-token',
    severity: lost.length > 0 ? 'error' : 'warn',
    selector: first.selector,
    message: `값이 없는 변수 ${uses.length}개를 썼다(${first.name}) — 브라우저가 그 선언을 통째로 버려 색·여백·모서리가 빠진다`,
    fix: fixes.join('. '),
    detail: `${named.join(', ')}${uses.length > MAX_NAMED_TOKENS ? ` 외 ${uses.length - MAX_NAMED_TOKENS}개` : ''}`,
  }
}

/** 단일 뷰포트 탐침 데이터에서 렌더 결함 여덟 가지와, 잰 화면이 실제 화면인지(빈 화면·받지 못한 파일)·재지 못한 글자가 있는지를 판정한다 */
export const evaluateViewport = (probe: ViewportProbe): ViewportEvaluation => {
  const { viewport, scrollWidth, texts = [], targets = [], occluders = [], contentBoxes = [], failedResources = [], overlaps = [], unread = [], hasUnmeasurable = false } = probe
  const findings: RenderFinding[] = []

  // 0. 잰 화면이 실제 화면인가 — 스크립트가 막혀 비어 버린 화면은 아래 규칙에 걸릴 것이 없어 통과로 읽힌다
  const lostImages = failedResources.filter(({ type }) => type === 'image')
  if (lostImages.length > 0) {
    findings.push({
      viewport: viewport.width,
      rule: 'resource-failed',
      severity: 'warn', // 대신 보일 그림을 넣어 둔 화면(onerror)도 있어 알리기만 한다
      selector: 'document',
      message: `그림 ${lostImages.length}개를 받지 못했다 — 그 자리가 비거나 깨진 그림으로 보인다`,
      fix: '파일이 있는지, 주소가 맞는지 본다. 다른 곳의 그림이고 네트워크가 막힌 환경이면 받을 수 있는 곳에서 다시 잰다',
      detail: `${lostImages.slice(0, 3).map(({ url, reason }) => `url=${url.slice(0, 200)}, reason=${reason}`).join(' / ')}${lostImages.length > 3 ? ` 외 ${lostImages.length - 3}개` : ''}`,
    })
  }
  for (const { url, type, reason, own } of failedResources.filter((item) => item.type !== 'image')) {
    const isPage = type === 'document'
    findings.push({
      viewport: viewport.width,
      rule: 'resource-failed',
      // 화면 자신의 스타일이 빠지면 잰 값이 모두 틀리다. 스크립트는 없어도 그려지는 화면이 있어(통계·선택 모듈) 알리기만 한다.
      // 스크립트가 없어 비어 버린 화면은 empty-page가 막는다
      severity: type === 'stylesheet' && own ? 'error' : 'warn',
      selector: 'document',
      message: isPage
        ? `대상 주소가 ${reason}(으)로 답했다 — 오류 화면을 잰 것일 수 있다`
        : `${type === 'script' ? '스크립트를' : '스타일을'} 받지 못했다 — 잰 화면이 실제 화면과 다를 수 있다`,
      fix: isPage
        ? '주소가 맞는지 본다. 오류 응답으로도 화면을 그리는 앱이면 그대로 둔다'
        : own
          ? '주소가 맞는지 본다. 파일로 연 빌드 결과는 /assets/처럼 절대 경로를 풀지 못한다. 서버를 띄우고 그 주소로 다시 잰다(예: npx vite preview)'
          : '다른 곳의 파일(웹 글꼴 등)이다. 네트워크가 막힌 환경이면 받을 수 있는 곳에서 다시 잰다',
      detail: `url=${url}, reason=${reason}`,
    })
  }
  const missingToken = probe.missingTokens ? missingTokenFinding({ width: viewport.width, probe: probe.missingTokens }) : null
  if (missingToken) findings.push(missingToken)
  if (probe.texts && probe.targets && texts.length === 0 && targets.length === 0) {
    findings.push({
      viewport: viewport.width,
      rule: 'empty-page',
      severity: hasUnmeasurable ? 'warn' : 'error',
      selector: 'document',
      message: hasUnmeasurable
        ? '글자나 누를 것을 찾지 못했다 — 그림·캔버스·iframe·웹 컴포넌트 안은 재지 못한다'
        : '글자도 누를 것도 없는 빈 화면이다 — 잴 것이 없어 다른 규칙은 판정하지 못했다',
      fix: hasUnmeasurable
        ? '이 화면의 글자 크기·대비·누르는 자리는 눈으로 확인한다'
        : '화면이 그려지는 주소인지 본다. 파일로 열었으면 서버를 띄우고 그 주소로, 늦게 그려지면 --wait를 늘려 다시 잰다',
    })
  }

  // 1. 가로 넘침 — 1px 하위 픽셀 오차를 넘으면 모바일·좁은 화면에서 가로 스크롤이 생긴다
  if (scrollWidth > viewport.width + SUBPIXEL_TOLERANCE) {
    const over = round1(scrollWidth - viewport.width)
    findings.push({
      viewport: viewport.width,
      rule: 'horizontal-overflow',
      severity: 'error',
      selector: 'document',
      message: `가로 넘침 발생 — 문서 폭 ${round1(scrollWidth)}px가 화면 폭 ${viewport.width}px를 ${over}px 넘는다`,
      fix: '넘치는 요소에 min-width: 0·overflow-wrap: anywhere·반응형 폭을 적용해 가로 스크롤을 없앤다',
      detail: `scrollWidth=${round1(scrollWidth)}px, viewport=${viewport.width}px`,
    })
  }

  // 2·4·6. 글자 탐침 — 12px 미만 글자, 컨테이너 잘림, 명도 대비 부족을 한 번에 점검한다
  for (const item of texts) {
    const cleanText = item.text.trim()
    if (!cleanText || !hasPositiveArea(item.box)) continue
    // 화면 낭독용 1×1 숨김 영역(sr-only)은 시각적으로 읽히지 않으므로 시각 규칙에서 제외한다
    if (item.clip && isTinyBox(item.clip)) continue

    if (item.fontSize < MIN_FONT_SIZE) {
      findings.push({
        viewport: viewport.width,
        rule: 'tiny-text',
        severity: 'error',
        selector: item.selector,
        message: `글자 ${round1(item.fontSize)}px — 읽히지 않는다(최소 ${MIN_FONT_SIZE}px)`,
        fix: '보조 라벨·배지도 최소 12px(var(--text-caption, 12px)) 이상으로 올린다',
        detail: `text="${previewText(cleanText)}", fontSize=${round1(item.fontSize)}px`,
      })
    }

    if (!item.ellipsis) {
      const clipOver = horizontalSpill({ box: item.box, bound: item.clip })
      const frameOver = horizontalSpill({ box: item.box, bound: item.frame })
      if (clipOver > 0 || frameOver > 0) {
        const over = round1(Math.max(clipOver, frameOver))
        const source = clipOver > 0 ? 'clip' : 'frame'
        findings.push({
          viewport: viewport.width,
          rule: 'clipped-text',
          severity: 'error',
          selector: item.selector,
          message: `글자가 ${source === 'clip' ? '잘림 영역(overflow)' : '칸 경계(frame)'} 밖으로 ${over}px 넘쳤다`,
          fix: '줄바꿈(overflow-wrap: anywhere)·칸 폭 조정, 또는 의도적 생략이라면 text-overflow: ellipsis를 적용한다',
          detail: `text="${previewText(cleanText)}", overflow=${over}px (${source})`,
        })
      }
    }

    const parsedFg = parseRgba(item.color)
    if (parsedFg && parsedFg.a > 0) {
      const large = isLargeText({ fontSize: item.fontSize, fontWeight: item.fontWeight })
      const threshold = large ? LARGE_CONTRAST_MIN : NORMAL_CONTRAST_MIN
      const size = item.disabled ? '잠긴 요소' : large ? '큰 글자' : '일반 글자'
      if (item.backdrop) {
        // 흐린 층(opacity) 안의 글자는 사진이 그만큼 비쳐 보인다
        const ink = { ...parsedFg, a: parsedFg.a * (item.parentOpacity ?? 1) }
        const typical = contrastRatio({ foreground: ink, background: item.backdrop.typical }) ?? Infinity
        const worst = contrastRatio({ foreground: ink, background: item.backdrop.worst }) ?? Infinity
        if (worst < threshold) {
          // 글자 뒤 절반이 넘게 모자라면 못 읽는다. 밝은 결 몇 줄이 지나는 것은 눈으로 보고 정한다
          const lost = typical < threshold
          const isDrawing = item.backdrop.kind === 'drawing'
          findings.push({
            viewport: viewport.width,
            rule: 'low-contrast',
            severity: lost && !item.disabled ? 'error' : 'warn',
            selector: item.selector,
            message: `${isDrawing ? '그림' : '사진'} 위 글자의 명도 대비가 ${lost ? '' : '밝거나 어두운 자리에서 '}${(lost ? typical : worst).toFixed(2)}:1 — 기준 ${threshold.toFixed(1)}:1 미만(${size})`,
            // 도형의 색은 화면이 정한 것이라 바꿀 수 있다. 사진은 그럴 수 없어 자리나 사진을 고른다
            fix: isDrawing
              ? '글자색을 바꾸거나, 글자가 지나는 자리의 바탕(도형의 색)을 바꾼다'
              : '글자를 사진의 고른 쪽으로 옮기거나 다른 사진을 쓴다. 자리가 맞으면 글자가 지나는 곳의 결만 누른다(사진 전체를 어둡게 하거나 그라데이션으로 덮지 않는다)',
            detail: `text="${previewText(cleanText)}", ratio=${typical.toFixed(2)}, worst=${worst.toFixed(2)}, threshold=${threshold.toFixed(1)}, fg=${item.color}, behind=${item.backdrop.typical}, worstBehind=${item.backdrop.worst}`,
          })
        }
        continue
      }
      const ratio = contrastRatio({ foreground: parsedFg, background: item.background })
      if (ratio !== null) {
        if (ratio < threshold) {
          findings.push({
            viewport: viewport.width,
            rule: 'low-contrast',
            // 잠긴 요소는 WCAG 예외다. 그래도 무엇이 잠겼는지는 읽혀야 하므로 알리기는 한다
            severity: item.disabled ? 'warn' : 'error',
            selector: item.selector,
            message: `글자 명도 대비 ${ratio.toFixed(2)}:1 — 기준 ${threshold.toFixed(1)}:1 미만(${size})`,
            fix: '글자색·바탕색 대비를 WCAG AA 기준(일반 4.5:1, 큰 글자 3.0:1) 이상으로 맞춘다',
            detail: `text="${previewText(cleanText)}", ratio=${ratio.toFixed(2)}, threshold=${threshold.toFixed(1)}, fg=${item.color}, bg=${item.background}`,
          })
        }
      }
    }
  }

  // 7. 글자끼리 겹침 — 넘친 것은 없는데 이름 위에 가격이 얹히는 꼴(min-width: 0만 주고 줄바꿈을 두지 않을 때)
  for (const overlap of overlaps) {
    findings.push({
      viewport: viewport.width,
      rule: 'text-overlap',
      severity: 'error',
      selector: overlap.selector,
      message: `글자가 "${previewText(overlap.otherText)}"와 겹쳐 읽히지 않는다(${round1(overlap.width)}×${round1(overlap.height)}px)`,
      fix: '자리가 모자라면 아래 줄로 내려가게(flex-wrap: wrap) 하거나, 줄어드는 쪽에 줄바꿈·말줄임을 준다',
      detail: `text="${previewText(overlap.text)}", other=${overlap.otherSelector}`,
    })
  }

  // 8. 재지 못한 글자 — 통과로 읽히지 않게 알리되, 한 줄로 묶는다
  if (unread.length > 0) {
    const reasons = UNREAD_REASONS.flatMap(([reason, label]) => {
      const count = unread.filter((item) => item.reason === reason).length
      return count > 0 ? [`${label} ${count}곳`] : []
    })
    const samples = unread.slice(0, 3).map(({ selector, text }) => `${selector} "${previewText(text)}"`)
    findings.push({
      viewport: viewport.width,
      rule: 'unread-text',
      severity: 'warn',
      selector: 'document',
      message: `글자 ${unread.length}곳의 대비를 재지 못했다(${reasons.join(', ')})`,
      fix: unread.some(({ reason }) => reason === 'limit') ? '남은 글자는 캡처로 보거나, 구역을 나눈 화면에서 다시 잰다' : '그 글자가 보이는 상태에서 캡처로 보거나 다시 잰다(예: 창을 닫고, --wait를 늘려서)',
      detail: `${samples.join(', ')}${unread.length > samples.length ? ` 외 ${unread.length - samples.length}곳` : ''}`,
    })
  }

  // 3. 조작 영역 크기 — WCAG 2.2 2.5.8 기준 24px 미만 검출(문장 안 인라인 링크는 예외)
  for (const target of targets) {
    if (target.inlineLink) continue
    if (target.width <= 0 || target.height <= 0) continue
    // 포커스가 갈 때만 나타나는 건너뛰기 버튼 등은 평소 1×1로 숨어 있다
    if (target.width < MIN_VISIBLE_BOX && target.height < MIN_VISIBLE_BOX) continue
    if (Math.min(target.width, target.height) < MIN_TOUCH_TARGET) {
      const labelPart = target.label ? `label="${previewText(target.label)}", ` : ''
      findings.push({
        viewport: viewport.width,
        rule: 'small-touch-target',
        severity: 'error',
        selector: target.selector,
        message: `조작 영역 ${round1(target.width)}×${round1(target.height)}px — 누르기 어렵다(최소 ${MIN_TOUCH_TARGET}×${MIN_TOUCH_TARGET}px)`,
        fix: '버튼·링크의 min-block-size·min-inline-size를 24px 이상(모바일 터치 영역은 44px 권장)으로 확보한다',
        detail: `${labelPart}size=${round1(target.width)}x${round1(target.height)}px`,
      })
    }
  }

  // 5. 떠 있는 패널·고정 바 가림 — 본문(표 셀·글자)과 X·Y 양축 모두 4px 이상 겹치면 가림으로 판정한다
  for (const occluder of occluders) {
    if (isTinyBox(occluder.box)) continue
    const hits: Array<{ selector: string; x: number; y: number }> = []
    for (const content of contentBoxes) {
      if (content.insideOccluder) continue
      if (content.seenWith && content.seenWith !== occluder.kind) continue
      if (content.occluderSelector && content.occluderSelector === occluder.selector) continue
      if (!hasPositiveArea(content.box)) continue
      const { x, y } = overlapSize({ a: occluder.box, b: content.box })
      if (x >= MIN_OCCLUSION_PX && y >= MIN_OCCLUSION_PX) {
        hits.push({ selector: content.selector, x, y })
      }
    }
    if (hits.length > 0) {
      const first = hits[0]
      const kindLabel = occluder.kind === 'fixed-bar' ? '하단 고정 바' : '떠 있는 옆 패널'
      const fix =
        occluder.kind === 'fixed-bar'
          ? '본문 끝에 고정 바 높이만큼 padding-block-end 여백을 확보해 마지막 항목이 가려지지 않게 한다'
          : '넓은 화면에서는 옆 패널을 본문 위에 띄우지 말고 격자 열로 나란히 배치(docked)한다'
      findings.push({
        viewport: viewport.width,
        rule: 'occluded-content',
        severity: 'error',
        selector: occluder.selector,
        message: `${kindLabel}가 본문 콘텐츠 ${hits.length}곳을 가린다(${first.selector}, 겹침 ${round1(first.x)}×${round1(first.y)}px)`,
        fix,
        detail: `occluder=${occluder.kind}, covered=${hits.length}, sample=${first.selector} (${round1(first.x)}x${round1(first.y)}px)`,
      })
    }
  }

  const errors = findings.filter((f) => f.severity === 'error').length
  const warnings = findings.filter((f) => f.severity === 'warn').length
  return { viewport, scrollWidth, findings, errors, warnings }
}

/** 여러 뷰포트(기본 320·390·1280)의 판정 결과를 하나의 렌더 보고서로 집계한다 */
export const evaluateRenderReport = ({
  target,
  probes,
  clickMissed = [],
}: {
  target: string
  probes: ViewportProbe[]
  clickMissed?: number[]
}): RenderReport => {
  const viewports = probes.map((probe) => evaluateViewport(probe))
  const findings = viewports.flatMap((vp) => vp.findings)
  const errors = viewports.reduce((sum, vp) => sum + vp.errors, 0)
  const warnings = viewports.reduce((sum, vp) => sum + vp.warnings, 0)
  return {
    target,
    viewports,
    findings,
    errors,
    warnings,
    ok: errors === 0,
    ...(clickMissed.length > 0 ? { clickMissed } : {}),
  }
}

/** 사람이 바로 고칠 수 있게 뷰포트 폭·규칙·선택자·상세·수정법을 한국어로 정리한다 */
export const formatRenderReport = (report: RenderReport): string => {
  const widthList = report.viewports.map((v) => `${v.viewport.width}px`).join(', ')
  const lines: string[] = [
    `렌더 검사 대상: ${report.target}`,
    `검사 뷰포트: ${widthList || '없음'}`,
  ]

  if (report.findings.length === 0) {
    lines.push('렌더 검사 결과: 통과 — error 0, warn 0 (모든 뷰포트에서 결함 없음)')
    return lines.join('\n')
  }

  lines.push('')
  for (const finding of report.findings) {
    lines.push(`[${finding.viewport}px] [${finding.severity}] ${finding.rule} (${finding.selector}) — ${finding.message}`)
    if (finding.detail) lines.push(`    상세: ${finding.detail}`)
    lines.push(`    → ${finding.fix}`)
  }

  const status = report.ok ? '통과' : '실패'
  lines.push('')
  lines.push(`렌더 검사 결과: ${status} — error ${report.errors}, warn ${report.warnings}`)
  return lines.join('\n')
}
