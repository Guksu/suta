/**
 * layout-principles — 색 조합(의존성 0). 강조색 하나에서 한 벌을 만든다:
 * 주 버튼 면(--color-accent)과 그 위 글자, 링크·선택 글자(--color-accent-text), 선택 바탕(--color-accent-soft), 무채색 다섯.
 *
 * 왜 한 벌로 만드는가: AI는 강조색만 고르고 나머지는 프레임워크 회색을 그대로 쓴다. 그 회색은 대개 푸른 기운(slate)이라
 * 따뜻한 강조색(빨강·주황·노랑) 옆에서 차갑고 탁해 보인다. 잘 만든 앱 31곳을 재 보니 글자·면의 무채색은 순수 회색(29곳 중 24곳)이거나
 * 강조색 쪽으로만 아주 살짝 기울었다(파랑 강조색 서비스 4곳). 강조색은 맑았다 — 밝기 중앙값 0.67, 채도 중앙값 0.18(OKLCH).
 * 근거와 판단 기준은 references/tone.md 3·4절.
 *
 * CLI: `node <스킬 폴더>/scripts/palette.mjs <강조색 hex> [--tint]` — :root 블록을 출력한다.
 */
import { COLOR, COLOR_DARK } from './layoutTokens.ts'

// 색각 이상 시뮬레이션과 색 짝 검사 — layout-audit의 cvd-pair 규칙과 같은 코드라 공유 코어(cvd.ts)에 두고 여기서 다시 내보낸다
export { cvdPairCheck, CVD_MIN_DISTANCE, CVD_MIN_LIGHTNESS, NORMAL_MIN_DISTANCE, simulateCvd } from './cvd.ts'
export type { CvdType, PairDistance, PairVerdict, Vision } from './cvd.ts'

export type Oklch = { l: number; c: number; h: number }
export type Tint = 'pure' | 'accent'
export type PaletteThemeMode = 'light' | 'dark' | 'both'
export type AccentIssue = 'muddy' | 'neutral' | 'pastel'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

const rgbOf = (hex: string) => {
  const raw = hex.trim().replace('#', '')
  const full = raw.length === 3 ? [...raw].map((d) => d + d).join('') : raw.slice(0, 6)
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
}

const hexOf = (rgb: number[]) => `#${rgb.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0')).join('')}`

/** 상대 휘도(WCAG) */
const luminanceOf = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * 반올림하지 않은 명암비. layoutTokens의 contrastRatio는 소수 둘째 자리로 반올림해 4.495를 4.5로 올린다 —
 * 색을 만들 때 그 값으로 경계를 맞추면 axe는 4.49로 떨어뜨린다(재측정에서 실제로 났다)
 */
export const contrastExact = (a: string, b: string) => {
  const [hi, lo] = [luminanceOf(a), luminanceOf(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** 만드는 색의 목표 대비 — 4.5에 여유를 둔다(브라우저·검사 도구마다 반올림이 달라 경계값은 떨어질 수 있다) */
const TARGET = 4.6

/** sRGB hex → OKLCH(밝기 0~1, 채도 0~0.4, 색상각 0~360) */
export const oklchOf = (hex: string): Oklch => {
  const [r, g, b] = rgbOf(hex).map(toLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 }
}

const linearOf = ({ l, c, h }: Oklch) => {
  const A = c * Math.cos((h * Math.PI) / 180)
  const B = c * Math.sin((h * Math.PI) / 180)
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
}

const inGamut = (rgb: number[]) => rgb.every((v) => v >= -0.0001 && v <= 1.0001)

/** OKLCH → sRGB hex. 화면에 없는 색이면 밝기·색상각을 두고 채도만 줄여 넣는다 */
export const hexOfOklch = (color: Oklch): string => {
  let linear = linearOf(color)
  if (!inGamut(linear)) {
    let lo = 0
    let hi = color.c
    for (let i = 0; i < 24; i += 1) {
      const mid = (lo + hi) / 2
      if (inGamut(linearOf({ ...color, c: mid }))) lo = mid
      else hi = mid
    }
    linear = linearOf({ ...color, c: lo })
  }
  return hexOf(linear.map((v) => toGamma(clamp01(v))))
}

/** 강조색 진단 — muddy(거의 검정처럼 읽힘) · neutral(무채색) · pastel(비활성처럼 보임) */
export const accentIssues = (hex: string): AccentIssue[] => {
  const { l, c } = oklchOf(hex)
  if (c < 0.03) return ['neutral']
  const issues: AccentIssue[] = []
  if (l < 0.55 && c < 0.12) issues.push('muddy')
  if (l >= 0.78 && c < 0.12) issues.push('pastel')
  return issues
}

/** 같은 색상각·채도에서 밝기만 낮춰 바탕 위 대비가 target 이상이 되는 가장 밝은 색 */
const darkenUntil = ({ hex, ground, target }: { hex: string; ground: string; target: number }) => {
  if (contrastExact(hex, ground) >= target) return hex
  const base = oklchOf(hex)
  let lo = 0
  let hi = base.l
  for (let i = 0; i < 28; i += 1) {
    const mid = (lo + hi) / 2
    if (contrastExact(hexOfOklch({ ...base, l: mid }), ground) >= target) lo = mid
    else hi = mid
  }
  return hexOfOklch({ ...base, l: lo })
}

/** 같은 색상각·채도에서 밝기만 높여 어두운 바탕 위 대비가 target 이상이 되는 가장 어두운 색 */
const lightenUntil = ({ hex, ground, target }: { hex: string; ground: string; target: number }) => {
  if (contrastExact(hex, ground) >= target) return hex
  const base = oklchOf(hex)
  let lo = base.l
  let hi = 0.99
  for (let i = 0; i < 28; i += 1) {
    const mid = (lo + hi) / 2
    if (contrastExact(hexOfOklch({ ...base, l: mid }), ground) >= target) hi = mid
    else lo = mid
  }
  return hexOfOklch({ ...base, l: hi })
}

/** 라이트 무채색 4단 표면·선·아이콘. pure는 layoutTokens.COLOR 그대로, accent는 강조색 색상각으로 미세하게 기울인다 */
const lightNeutralsFor = ({ accent, tint }: { accent: Oklch; tint: Tint }) => {
  const base = {
    text: COLOR.text,
    textSecondary: COLOR.textSecondary,
    textTertiary: COLOR.textTertiary,
    line: COLOR.line,
    lineControl: COLOR.lineControl,
    lineElevated: COLOR.lineElevated,
    lineStrong: COLOR.lineStrong,
    iconMuted: COLOR.iconMuted,
    surface: COLOR.surface,
    surfaceElevated: COLOR.surfaceElevated,
    surfaceSubtle: COLOR.surfaceSubtle,
    surfaceHover: COLOR.surfaceHover,
    canvas: COLOR.canvas,
  }
  if (tint === 'pure' || accent.c < 0.03) return base
  const lean = ({ hex, chroma }: { hex: string; chroma: number }) => hexOfOklch({ l: oklchOf(hex).l, c: chroma, h: accent.h })
  const canvas = lean({ hex: base.canvas, chroma: 0.006 })
  const surfaceSubtle = lean({ hex: base.surfaceSubtle, chroma: 0.007 })
  const surfaceHover = lean({ hex: base.surfaceHover, chroma: 0.008 })
  const safeText = (hex: string) =>
    [COLOR.surface, canvas, surfaceSubtle].reduce((acc, ground) => darkenUntil({ hex: acc, ground, target: TARGET }), hex)
  const safeUi = (hex: string) =>
    [COLOR.surface, canvas, surfaceSubtle].reduce((acc, ground) => darkenUntil({ hex: acc, ground, target: 3.1 }), hex)
  return {
    text: safeText(lean({ hex: base.text, chroma: 0.012 })),
    textSecondary: safeText(lean({ hex: base.textSecondary, chroma: 0.014 })),
    textTertiary: safeText(lean({ hex: base.textTertiary, chroma: 0.012 })),
    line: lean({ hex: base.line, chroma: 0.006 }),
    lineControl: lean({ hex: base.lineControl, chroma: 0.008 }),
    lineElevated: COLOR.lineElevated,
    lineStrong: safeUi(lean({ hex: base.lineStrong, chroma: 0.016 })),
    iconMuted: safeUi(lean({ hex: base.iconMuted, chroma: 0.016 })),
    surface: COLOR.surface,
    surfaceElevated: COLOR.surfaceElevated,
    surfaceSubtle,
    surfaceHover,
    canvas,
  }
}

/** 다크 무채색 4단 표면(canvas < surface < elevated < subtle)·선·아이콘 */
const darkNeutralsFor = ({ accent, tint }: { accent: Oklch; tint: Tint }) => {
  if (tint === 'pure' || accent.c < 0.03) {
    return {
      text: COLOR_DARK.text,
      textSecondary: COLOR_DARK.textSecondary,
      textTertiary: COLOR_DARK.textTertiary,
      line: COLOR_DARK.line,
      lineControl: COLOR_DARK.lineControl,
      lineElevated: COLOR_DARK.lineElevated,
      lineStrong: COLOR_DARK.lineStrong,
      iconMuted: COLOR_DARK.iconMuted,
      surface: COLOR_DARK.surface,
      surfaceElevated: COLOR_DARK.surfaceElevated,
      surfaceSubtle: COLOR_DARK.surfaceSubtle,
      surfaceHover: COLOR_DARK.surfaceHover,
      canvas: COLOR_DARK.canvas,
    }
  }
  const h = accent.h
  const canvas = hexOfOklch({ l: 0.185, c: 0.008, h })
  const surface = hexOfOklch({ l: 0.232, c: 0.011, h })
  const surfaceElevated = hexOfOklch({ l: 0.268, c: 0.012, h })
  const surfaceSubtle = hexOfOklch({ l: 0.290, c: 0.013, h })
  const surfaceHover = hexOfOklch({ l: 0.260, c: 0.012, h })
  const safeText = (hex: string) =>
    [canvas, surface, surfaceElevated, surfaceSubtle].reduce((acc, ground) => lightenUntil({ hex: acc, ground, target: TARGET }), hex)
  const safeUi = (hex: string) =>
    [canvas, surface, surfaceSubtle].reduce((acc, ground) => lightenUntil({ hex: acc, ground, target: 3.1 }), hex)
  return {
    text: safeText(hexOfOklch({ l: 0.955, c: 0.006, h })),
    textSecondary: safeText(hexOfOklch({ l: 0.785, c: 0.012, h })),
    textTertiary: safeText(hexOfOklch({ l: 0.690, c: 0.014, h })),
    line: hexOfOklch({ l: 0.310, c: 0.010, h }),
    lineControl: hexOfOklch({ l: 0.360, c: 0.012, h }),
    lineElevated: 'rgb(255 255 255 / 0.12)',
    lineStrong: safeUi(hexOfOklch({ l: 0.560, c: 0.016, h })),
    iconMuted: safeUi(hexOfOklch({ l: 0.650, c: 0.016, h })),
    surface,
    surfaceElevated,
    surfaceSubtle,
    surfaceHover,
    canvas,
  }
}

const fmt = (o: Oklch) => `밝기 ${o.l.toFixed(2)} · 채도 ${o.c.toFixed(2)}`

/**
 * 강조색 하나 → 라이트 + 다크 양방향 팔레트 한 벌(v0.32.0).
 * - 라이트 on-accent: 흰 글자가 모자라도 어두운 잉크 대비가 5.2 이상이면 원본 브랜드색을 깎지 않는다(#03c75a·#ff6f0f 등).
 * - 라이트 hover/active: 같은 색상각·채도로 짙어지게 하되 위 글자 대비가 기준 아래로 내려가면 거기서 멈춘다.
 * - 다크 강조색: 동일 색상각(ΔH ≤ 0.3°)을 유지한 채 밝기 0.71~0.76으로 올리고 채도를 살짝 눌러 번짐을 막는다.
 */
export const buildPaletteTheme = ({ accent, tint = 'pure' }: { accent: string; tint?: Tint }) => {
  const source = hexOf(rgbOf(accent))
  const tone = oklchOf(source)
  const isNeutral = tone.c < 0.03
  const lightN = lightNeutralsFor({ accent: tone, tint })
  const darkN = darkNeutralsFor({ accent: tone, tint })
  const notes: string[] = []
  const ratio = (a: string, b: string) => contrastExact(a, b).toFixed(2)

  // --- 라이트 강조색 파생 ---
  let lFill = source
  let lOnAccent: string = COLOR.surface
  const whiteCR = contrastExact(COLOR.surface, source)
  const darkCR = contrastExact(lightN.text, source)
  if (whiteCR < TARGET) {
    if (darkCR >= 5.2 || (tone.l >= 0.75 && darkCR >= TARGET)) {
      lOnAccent = lightN.text
      notes.push(`밝은·선명한 강조색이라 원본을 유지하고 주 버튼 위 글자를 짙은 색(${lightN.text})으로 둔다 — 흰 글자는 ${ratio(COLOR.surface, source)}:1이다.`)
    } else {
      lFill = darkenUntil({ hex: source, ground: COLOR.surface, target: TARGET })
      notes.push(`흰 글자가 ${ratio(COLOR.surface, source)}:1이라 주 버튼 면을 같은 색상각으로 조금 어둡게 했다(${source} → ${lFill}). 로고·그림 속 브랜드색은 원래 값을 쓴다.`)
    }
  }
  const lFillO = oklchOf(lFill)
  // 노랑·연두는 채도가 낮으면 회색 섞인 베이지(#f6eddb)로 읽힌다 — 그 색상각에서만 더 밝고 맑게 한다
  const isYellowish = lFillO.h >= 70 && lFillO.h <= 130
  const lSoft = isNeutral
    ? COLOR.accentSoft
    : isYellowish
      ? hexOfOklch({ l: 0.965, c: Math.min(0.06, lFillO.c * 0.42), h: lFillO.h })
      : hexOfOklch({ l: 0.948, c: Math.min(0.032, Math.max(0.018, lFillO.c * 0.16)), h: lFillO.h })
  const lAccentText = [lightN.surface, lightN.canvas, lightN.surfaceSubtle, lSoft].reduce(
    (hex, ground) => darkenUntil({ hex, ground, target: TARGET }),
    lFill,
  )
  if (lAccentText !== lFill) notes.push(`링크·선택 글자는 모든 밝은 면·선택 바탕에서 4.5:1이 되게 ${lAccentText}로 둔다.`)

  // hover/active는 늘 짙어지는 쪽으로 — 밝히면 노랑이 크림색(#ffe3af)이 되어 누른 버튼이 잠긴 것처럼 보인다.
  // 짙은 글자를 얹는 밝은 강조색은 조금씩만 내리고 글자 대비에서 멈춘다. 많이 내리면 주황이 탁한 갈색(#d45900)이 된다
  const usesDarkInkLight = lOnAccent !== COLOR.surface
  const lHover = isNeutral && lFillO.l < 0.35
    ? COLOR.accentHover
    : usesDarkInkLight
      ? lightenUntil({ hex: hexOfOklch({ l: lFillO.l - 0.035, c: lFillO.c, h: lFillO.h }), ground: lOnAccent, target: TARGET })
      : darkenUntil({ hex: hexOfOklch({ l: Math.max(0, lFillO.l - 0.055), c: lFillO.c, h: lFillO.h }), ground: lOnAccent, target: TARGET })
  const lActive = isNeutral && lFillO.l < 0.35
    ? COLOR.accentActive
    : usesDarkInkLight
      ? lightenUntil({ hex: hexOfOklch({ l: lFillO.l - 0.07, c: lFillO.c, h: lFillO.h }), ground: lOnAccent, target: TARGET })
      : darkenUntil({ hex: hexOfOklch({ l: Math.max(0, lFillO.l - 0.095), c: lFillO.c, h: lFillO.h }), ground: lOnAccent, target: TARGET })

  // --- 다크 강조색 파생 ---
  const dAccentSeed = isNeutral
    ? COLOR_DARK.accent
    : hexOfOklch({
        l: Math.min(0.76, Math.max(0.71, tone.l + (tone.l < 0.6 ? 0.14 : 0.03))),
        c: Math.min(0.16, Math.max(0.10, tone.c * 0.80)),
        h: tone.h,
      })
  const dFill = isNeutral
    ? COLOR_DARK.accent
    : [darkN.canvas, darkN.surface, darkN.surfaceSubtle].reduce((acc, ground) => lightenUntil({ hex: acc, ground, target: TARGET }), dAccentSeed)
  const dFillO = oklchOf(dFill)
  const dOnAccent = isNeutral
    ? COLOR_DARK.onAccent
    : hexOfOklch({ l: 0.165, c: Math.min(0.032, dFillO.c * 0.24), h: dFillO.h })
  const dSoft = isNeutral
    ? COLOR_DARK.accentSoft
    : hexOfOklch({ l: 0.285, c: Math.min(0.052, Math.max(0.030, dFillO.c * 0.30)), h: dFillO.h })
  const dAccentText = [darkN.canvas, darkN.surface, darkN.surfaceElevated, darkN.surfaceSubtle, dSoft].reduce(
    (acc, ground) => lightenUntil({ hex: acc, ground, target: TARGET }),
    dFill,
  )
  const dHover = isNeutral
    ? COLOR_DARK.accentHover
    : lightenUntil({ hex: hexOfOklch({ l: Math.min(0.95, dFillO.l + 0.045), c: Math.max(0, dFillO.c - 0.008), h: dFillO.h }), ground: dOnAccent, target: TARGET })
  const dActive = isNeutral
    ? COLOR_DARK.accentActive
    : lightenUntil({ hex: hexOfOklch({ l: Math.max(0.55, dFillO.l - 0.045), c: dFillO.c, h: dFillO.h }), ground: dOnAccent, target: TARGET })

  const issues = accentIssues(source)
  if (issues.includes('muddy')) {
    const suggestion = darkenUntil({ hex: hexOfOklch({ l: Math.max(tone.l, 0.6), c: Math.max(tone.c, 0.15), h: tone.h }), ground: COLOR.surface, target: TARGET })
    notes.push(`탁한 강조색이다(${fmt(tone)}) — 거의 검정처럼 읽혀 선택 상태·주 버튼이 묻힌다. 브랜드색이 아니면 같은 색상각에서 채도를 올린다(예: ${suggestion}).`)
  }
  if (issues.includes('pastel')) notes.push(`옅은 파스텔이다(${fmt(tone)}) — 채운 버튼이 비활성처럼 보인다. 채도를 올리거나 더 짙은 같은 계열을 쓴다.`)
  if (issues.includes('neutral')) notes.push('무채색 강조색이다 — 받은 사진이 색을 채우는 상품 화면이면 그대로 쓴다. 사진이 주인공이 아닌 화면(예약·가계부·업무)이고 브랜드색도 없으면 톤 프리셋의 맑은 파랑을 먼저 본다(palette.mjs --preset clean-product). 업종에서 떠올린 색은 근거가 아니다(tone.md 3절).')

  const tokens: Record<string, string> = {
    '--color-accent': lFill,
    '--color-on-accent': lOnAccent,
    '--color-accent-text': lAccentText,
    '--color-accent-soft': lSoft,
    '--color-accent-hover': lHover,
    '--color-accent-active': lActive,
    '--color-text': lightN.text,
    '--color-text-secondary': lightN.textSecondary,
    '--color-text-tertiary': lightN.textTertiary,
    '--color-line': lightN.line,
    '--color-line-control': lightN.lineControl,
    '--color-line-elevated': lightN.lineElevated,
    '--color-line-strong': lightN.lineStrong,
    '--color-icon-muted': lightN.iconMuted,
    '--color-surface': lightN.surface,
    '--color-surface-elevated': lightN.surfaceElevated,
    '--color-surface-subtle': lightN.surfaceSubtle,
    '--color-surface-hover': lightN.surfaceHover,
    '--color-canvas': lightN.canvas,
  }

  const darkTokens: Record<string, string> = {
    '--color-accent': dFill,
    '--color-on-accent': dOnAccent,
    '--color-accent-text': dAccentText,
    '--color-accent-soft': dSoft,
    '--color-accent-hover': dHover,
    '--color-accent-active': dActive,
    '--color-text': darkN.text,
    '--color-text-secondary': darkN.textSecondary,
    '--color-text-tertiary': darkN.textTertiary,
    '--color-line': darkN.line,
    '--color-line-control': darkN.lineControl,
    '--color-line-elevated': darkN.lineElevated,
    '--color-line-strong': darkN.lineStrong,
    '--color-icon-muted': darkN.iconMuted,
    '--color-surface': darkN.surface,
    '--color-surface-elevated': darkN.surfaceElevated,
    '--color-surface-subtle': darkN.surfaceSubtle,
    '--color-surface-hover': darkN.surfaceHover,
    '--color-canvas': darkN.canvas,
  }

  return { tokens, darkTokens, notes, issues }
}

/** 하위 호환 API — 라이트 한 벌(tokens·notes·issues)을 돌려준다 */
export const buildPalette = ({ accent, tint = 'pure' }: { accent: string; tint?: Tint }) => {
  const { tokens, notes, issues } = buildPaletteTheme({ accent, tint })
  return { tokens, notes, issues }
}

const formatEntries = (tokens: Record<string, string>) =>
  Object.entries(tokens).map(([name, value]) => `  ${name}: ${value};`).join('\n')

/** :root 한 블록 — layout-tokens.css 뒤에 두면 같은 이름의 값을 덮는다 */
export const formatCss = (tokens: Record<string, string>) => `:root {\n${formatEntries(tokens)}\n}\n`

/** 라이트·다크·양방향(both) CSS 블록 출력 */
export const formatThemeCss = ({
  tokens,
  darkTokens,
  theme = 'both',
}: {
  tokens: Record<string, string>
  darkTokens: Record<string, string>
  theme?: PaletteThemeMode
}) => {
  const lightBlock = formatCss(tokens)
  if (theme === 'light') return lightBlock
  const darkBlock = `:root[data-theme="dark"] {\n  color-scheme: dark;\n${formatEntries(darkTokens)}\n}\n`
  if (theme === 'dark') return darkBlock
  return `${lightBlock}\n${darkBlock}`
}
