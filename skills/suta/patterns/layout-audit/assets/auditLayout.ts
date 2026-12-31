/**
 * layout-audit 코어 — CSS·JSX·HTML 소스 텍스트를 훑어 레이아웃 원칙(layout-principles) 위반을 `file:line`으로 찾는다
 * (의존성 0, DOM 없음). 브라우저 데모와 CLI가 같은 함수를 쓴다.
 *
 * 왜 스크립트인가: "레이아웃이 AI 같다"는 대부분 사람이 판단하지만, 아래 규칙들은 코드만 읽고 결정적으로 판정된다.
 * 에이전트가 파일마다 눈으로 훑는 것보다 빠르고 빠뜨리지 않는다. 렌더가 필요한 것(대비·터치 영역·좁은 폭 넘침)은 범위 밖이다.
 *
 * 규칙 (id — 심각도 — 무엇을 잡는가 — 원칙):
 *  tiny-text           error·warn — 11px 미만 글자는 error, 11px대는 warn                                   P7
 *  nested-card         warn — 둥근 모서리 + 테두리·그림자·배경을 가진 상자 안의 같은 상자(JSX·HTML·CSS 선택자). role="img"·aria-hidden 그림 안, 높이 28px 이하 표시·알약 모양은 뺀다  P5
 *  interactive-in-picture error — role="img" 그림이나 aria-hidden 영역 안의 키보드가 닿는 컨트롤(버튼·링크·입력칸)   접근성
 *  effect-overuse      warn — 색 그라데이션·backdrop-filter·큰 그림자가 한 파일에 3곳 이상(blur(0)·투명 그림자 같은 시작 상태는 뺀다)   P3
 *  gradient-text       warn — background-clip: text·bg-clip-text(사진 url로 채운 글자는 뺀다)                                            P3
 *  glow-shadow         warn — 유채색이 번지는 바깥 그림자(흐림 8px 이상) — 빛나는 효과로 읽힌다. 포커스 링·안쪽 그림자는 뺀다   층
 *  shadow-variety      warn — 한 파일의 바깥 그림자 값 4종 이상(링·안쪽·투명·토큰 참조는 뺀다)                       층·P10
 *  font-size-variety   warn — 한 파일의 글자 크기 9종 이상이고 토큰(12·13·14·15·16·17·18·20·24·30·40) 밖 값이 2종 이상 섞임(지표 칸의 22는 뺀다, 토큰 사슬 var(--x, var(--text-*, 값))·내부 변수는 값으로 푼다)  P2·P10
 *  font-weight-variety warn — 굵기 4종 이상(앱 화면은 바탕 400·500·600 세 단계, 40px 이상 큰 제목에만 쓴 700·800은 세지 않는다, var(--weight-*)는 값으로 푼다)  P2
 *  bold-overuse        warn — 글자 규칙(글자 크기나 굵기를 적은 규칙)의 대부분이 굵기 600 이상 — 이름·값·버튼이 모두 굵은 화면. 규칙 수만 보므로 실제 글자 비율과 다를 수 있다  P2
 *  radius-variety      warn — 모서리 반경 4종 이상이고 토큰(6·8·12·16·24, 서비스의 꼴이 반경 역할을 선언했으면 그 값) 밖 값이 섞임. 각진·둥근 벌이면 벌 밖 값 하나부터(0·원·알약·토큰을 누른 min() 제외)  P10
 *  spacing-off-scale   warn — 4px 격자 밖 margin·padding·gap. 파일마다 한 번 요약                           P4·P10
 *  centered-text-block warn — 문단(여러 줄 글)의 가운데 정렬                                                P6
 *  image-distort       warn — object-fit: fill·object-fill (사진이 늘어난다)                                 P9
 *  tinted-surface      warn — 연노랑·살구·연파랑 같은 옅은 유채색 바탕(배경·면 변수 정의 포함, 시맨틱 연한 안내 면 예외). 파일마다 한 번 요약          P5·tone
 *  hue-count           warn — 한 파일에 유채색 계열 3종 이상(강조색 + 오류 빨강을 넘는다). 등락·보상·분류 색(--chart-*·--category-*·--series-*, 글자·버튼에 쓰면 센다)·표준 시맨틱 상태(--color-info·success·warning, danger 파생, on-*) 변수는 뺀다   tone
 *  emoji-icon          warn — 아이콘·사진 자리의 이모지(그림 문자). 글자 기호(★ ✓ ×)와 주석은 뺀다. 파일마다 한 번 요약       tone
 *  viewport-height     warn — 100vh·h-screen에 dvh·svh 짝이 없다(모바일 브라우저·웹뷰에서 아래가 잘린다)          웹뷰
 *  input-zoom          warn — 16px 미만 글자 입력칸(iOS가 초점을 받을 때 화면을 확대한다)                       웹뷰
 *  zoom-disabled       warn — viewport의 user-scalable=no·maximum-scale=1(확대를 막는다, WCAG 1.4.4)            접근성
 *  muddy-accent        warn — 어둡고 탁한 강조색 변수(OKLCH 밝기 0.28 이상 0.55 미만·채도 0.03~0.12) — 극저명도 다크 잉크는 빼고 탁한 중간톤만 잡는다     tone
 *  neutral-temperature warn — 따뜻한 강조색 옆의 푸른 회색(slate) 글자·면, 초록·파랑 강조색 옆의 베이지 바탕 — 무채색은 순수 회색이거나 강조색 쪽으로    tone
 *  accent-contrast     warn — 같은 선택자 스코프(라이트·다크·톤 프리셋 블록)에 정의되거나 상속된 강조색과 그 위 글자, 강조 글자와 바탕의 대비가 4.5:1 미만(반올림 없이)   tone·접근성
 *  meta-copy           warn — 화면에 남은 개발·데모 문구((데모)·테스트 계정·Lorem ipsum·예시 데이터)                 copy
 *  mixed-tone          warn — 짧은 UI 문구에 해요체와 합쇼체가 둘 이상씩 섞였다(약관·긴 설명 문단은 뺀다)             copy
 *  numbered-markers    warn — 기능 목록의 01·02·03 번호 표식(01~09가 7개 이상이면 월·시 목록이라 뺀다)               랜딩
 *  stacked-icon-buttons error — display가 grid·flex·block인 아이콘 버튼 둘 이상을 flex·grid가 아닌 부모에 나란히(세로로 쌓인다)  렌더
 *  grid-blowout        error — 행을 fr로 나눈 grid 틀에 열이 없다(입력칸 기본 폭·줄임표 글자가 틀을 화면보다 넓게 민다)       렌더
 *  cvd-pair            warn — 뜻이 반대인 색 짝(오류↔완료·상승↔하락·금·은·동, 이름으로만 짝짓는다, 이름에 ink가 든 잉크·--color-on-* 전경 잉크·-soft 배경 면 변수는 뺀다)이 정상 시각(정의)이나 색각 이상(한 요소의 두 상태를 면·선 색으로 가를 때)에서 가깝다   tone·접근성
 *  status-dot          warn — 글자 앞의 작은 유채색 원(4~10px, ::before나 빈 요소·Tailwind w-2 h-2 rounded-full bg-색)으로 상태를 표시했다. 페이지 점·안 읽음 배지·스위치·라디오·타임라인·범례·글머리·떠 있는 점은 뺀다   tone
 *  filled-status       warn — 이름이 상태·등급(status·state·grade·tier·level·vip·membership)이거나 select인 요소를 거의 검정·강조색 변수로 채우고 흰 글자를 얹었다. 고른 것(aria-pressed·selected·current·:checked·is-active)은 뺀다   tone
 *  unknown-token       warn — suta 토큰의 앞머리(--space-·--radius-·--color-…)를 단 이름을 대체값 없이 썼는데 토큰 파일에도, 어느 선언에도 없다. 브라우저가 그 선언을 통째로 버린다. 판단은 tokenNames.ts   토큰
 *  hidden-text-escape  error — 화면 높이(100dvh) 틀에서 숨김 글자(.sr-only, absolute)를 쓰는데 세로 스크롤 칸에 position이 없다(글자가 칸 밖으로 새어 페이지가 늘어난다)  렌더
 *
 * 콘텐츠 그림: `.art`·`.art--장면` 선택자(layout-principles/assets/content-art.css의 사진 대역)와 `--art-*` 변수는 사진처럼 내용이라
 * 색(hue-count·tinted-surface)·효과(effect-overuse)·반경(radius-variety)·상자(nested-card)로 세지 않는다.
 *
 * React Native: `.ts·.tsx·.js·.jsx`의 `StyleSheet.create({…})` 안 숫자·문자열 값을 CSS로 옮겨 위 규칙(글자 크기·간격·반경·색·큰 그림자)으로 본다.
 * 토큰 참조(space.lg·colors.accent)·스프레드·조건식은 값을 모르니 세지 않는다. 터치 영역·대비·낭독은 기기에서 확인한다.
 *
 * 의도적 예외: 그 줄(또는 바로 앞 줄)에 `layout-audit-ignore: {규칙} — {이유}` 주석을 두면 그 줄의 지적을 건너뛴다.
 * 파일 전체에서 한 규칙을 끄려면 `layout-audit-ignore-file: {규칙} — {이유}`. 예외에는 반드시 이유를 적는다.
 */

import { cvdPairCheck, CVD_MIN_DISTANCE, CVD_MIN_LIGHTNESS, NORMAL_MIN_DISTANCE } from './cvd.ts'
import { blank, blankComments, callsOf, codeWithoutComments, cssBlocks, declarationsOf, ignoredLines, lineOf, matchingClose, sortFindings, splitTopLevelCode, type CssBlock, type Finding, type Severity, type Source } from './auditCore.ts'
import { CHART, CHART_OTHER, RADIUS, RADIUS_ROLE, TEXT, WEIGHT, isOnGrid, nearestSpace, toPx } from './layoutTokens.ts'
import { SUTA_TOKENS, missingTokens, nearTokens, type ProjectTokens } from './tokenNames.ts'

// 결과 형식은 공통 코어(auditCore.ts)가 정본이다 — motion-audit와 결과를 합칠 수 있게 같은 형식을 쓴다
export type { Finding, Severity } from './auditCore.ts'
export { formatFindings, summarize } from './auditCore.ts'

const CSS_FILE = /\.(css|scss|less)$/i
const SFC_FILE = /\.(vue|svelte|html?)$/i
const JSX_FILE = /\.(tsx|jsx)$/i

const TINY_ERROR_PX = 11
const MIN_TEXT_PX = 12
const SIZE_VARIETY = 9
/** 글자 크기 토큰(px) — 이 값만 쓰면 9종을 넘어도 역할로 고른 단계다 */
const TEXT_SCALE: number[] = Object.values(TEXT)
/** 이보다 큰 글자는 가게·매체 웹의 첫 장면 제목과 숫자다 — 화면마다 폭에 맞춰 정하므로 토큰 단계와 견주지 않는다 */
const DISPLAY_SIZE_PX = 56
/** 간격 토큰의 가장 큰 값 — 이보다 넓은 구역 사이는 4의 배수면 된다 */
const MAX_SPACE_PX = 64
/** 지표 칸의 값 — 네 칸이 한 줄에 서는 자리에 정해 둔 크기라 토큰 밖으로 세지 않는다(screen-kit 지표 칸) */
const METRIC_SIZE_PX = 22
/** 토큰 밖 글자 크기가 이만큼 섞여야 종류 수를 알린다 — 이유 있는 예외 하나(매체의 큰 제목 56px 등)는 역할로 본다 */
const SIZE_OFF_SCALE = 2
/** 앱 화면의 굵기는 400·500·600 세 단계다 — 네 번째 굵기부터 알린다 */
const WEIGHT_VARIETY = 4
/** 이 크기부터는 랜딩·매체의 큰 제목이다 — 여기에만 쓴 700·800은 굵기 종류와 굵은 글자 과다에서 뺀다 */
const DISPLAY_TITLE_PX = 40
/* 굵은 글자 과다(bold-overuse)의 문턱 — 보존한 산출물 57개와 승인된 초안 6개를 렌더해 잰 굵은 글자 비율로 정했다(PATTERN.md "굵은 글자 과다의 문턱") */
const BOLD_WEIGHT = 600
const HEAVY_WEIGHT = 700
/** 글자 규칙이 이보다 적은 파일은 부품 하나다 — 버튼·배지 하나는 굵은 것이 맞다 */
const BOLD_MIN_RULES = 8
const BOLD_SHARE = 0.6
const HEAVY_SHARE = 0.38
const HEAVY_MIN = 2
/** 700이 없어도 이만큼이 600 이상이면 모두 굵은 화면이다 */
const FLAT_BOLD_SHARE = 0.75
const RADIUS_VARIETY = 4
/** 이 값부터는 완전 둥근 것(알약·원)이다 */
const PILL_PX = 999
/** 이 높이 이하는 글자 한 마디를 담은 표시(개수 배지·꼬리표·순위 칩)다 — 카드가 아니다. 앱 화면의 상태 칩이 28 이하다 */
const SMALL_MARK_PX = 28
const EFFECT_LIMIT = 3
const HUE_LIMIT = 3
const SHADOW_VARIETY = 4
const GLOW_BLUR_PX = 8
/** 번지는 그림자를 '색이 들었다'고 보는 채도(OKLCH) — 푸른 회색 그림자(rgba(99, 109, 131)은 0.03 안팎)는 무채색으로 본다 */
const GLOW_CHROMA = 0.08
const LARGE_SHADOW_BLUR_PX = 16
const LONG_TEXT_CHARS = 40
// iOS 사파리·WKWebView는 글자가 16px 미만인 입력칸에 초점이 가면 화면을 확대한다
const INPUT_ZOOM_PX = 16

// 그림 문자로 그려지는 이모지만 — ★ ✓ × → © ™ 같은 글자 기호는 뺀다(기본 표시가 글자인 문자는 변형 선택자 U+FE0F가 붙을 때만)
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/gu

/* ---------------- 파일을 CSS 부분과 마크업 부분으로 나눈다 (줄 번호 보존) ---------------- */

const STYLE_BLOCK = /(<style\b[^>]*>)([\s\S]*?)<\/style>/gi
const SCRIPT_BLOCK = /<script\b[^>]*>[\s\S]*?<\/script>/gi

/** pattern에 맞는 부분만 남기고 나머지는 공백으로 — 줄 번호가 그대로다 */
const keepOnly = ({ text, pattern }: { text: string; pattern: RegExp }) => {
  let out = blank(text)
  for (const match of text.matchAll(pattern)) out = out.slice(0, match.index) + match[0] + out.slice(match.index + match[0].length)
  return out
}

/** style 블록 안만 남기고 나머지는 공백으로 */
const styleOnly = (text: string) => {
  let out = blank(text)
  for (const match of text.matchAll(STYLE_BLOCK)) {
    const start = (match.index ?? 0) + match[1].length
    out = out.slice(0, start) + match[2] + out.slice(start + match[2].length)
  }
  return out
}

/** 마크업으로 읽을 부분 — style·script 블록과 주석을 지운다(주석 속 태그에 속지 않게) */
const markupOf = (text: string) =>
  blankComments(text.replace(STYLE_BLOCK, blank).replace(SCRIPT_BLOCK, blank).replace(/<!--[\s\S]*?-->/g, blank))
    .split('\n')
    .map((line) => (/^\s*\/\//.test(line) ? blank(line) : line))
    .join('\n')

/** 여러 줄 템플릿 문자열 속 태그는 예시 코드·HTML 문자열이지 JSX가 아니다 — 지운다.
 * className={`…`}처럼 한 줄짜리 템플릿은 실제 클래스 값이라 남긴다 */
const blankMarkupStrings = (code: string) => code.replace(/`(?:\\.|[^`\\])*`/g, (literal) => (literal.includes('\n') && /<[A-Za-z]/.test(literal) ? blank(literal) : literal))

/* ---------------- React Native 스타일 객체 → CSS ---------------- */

const SCRIPT_FILE = /\.(ts|js|mjs|cjs)$/i
const DECLARATION_FILE = /\.d\.ts$/i

/** RN 스타일 속성 → 같은 검사를 받는 CSS 속성. 값의 단위는 RN 기본(dp)을 px로 본다 */
const rnPropOf = (key: string): string | null => {
  if (key === 'fontSize') return 'font-size'
  if (key === 'fontWeight') return 'font-weight'
  if (key === 'textAlign') return 'text-align'
  if (key === 'color' || key === 'tintColor') return 'color'
  if (key === 'backgroundColor') return 'background-color'
  if (/^border(Top|Bottom|Left|Right|Start|End)?Color$/.test(key)) return 'border-color'
  if (/^border(Top|Bottom)?(Left|Right|Start|End)?Radius$/.test(key)) return 'border-radius'
  if (/^(padding|margin)(Top|Bottom|Left|Right|Start|End|Horizontal|Vertical)?$/.test(key)) return key.startsWith('padding') ? 'padding' : 'margin'
  if (key === 'gap' || key === 'rowGap' || key === 'columnGap') return 'gap'
  if (key === 'shadowRadius') return 'box-shadow'
  return null
}

const NUMBER = /^-?\d*\.?\d+$/
const STRING = /^(['"])([^'"\\]*)\1$/

/** RN 값 하나 → CSS 값. 숫자·문자열 리터럴만 안다(토큰 참조·조건식은 null) */
const rnValueOf = ({ prop, raw }: { prop: string; raw: string }): string | null => {
  const value = raw.trim()
  const text = value.match(STRING)?.[2]
  if (prop === 'box-shadow') return NUMBER.test(value) ? `0 0 ${value}px rgba(0, 0, 0, 0.2)` : null
  if (prop === 'font-weight' || prop === 'text-align' || prop.endsWith('color')) return text ?? (prop === 'font-weight' && NUMBER.test(value) ? value : null)
  if (NUMBER.test(value)) return `${value}px`
  return text ?? null
}

/**
 * `StyleSheet.create({ 이름: { 속성: 값 } })`을 같은 줄 수의 CSS로 옮긴다 — 선언마다 원본 줄에 `.rn-이름 { … }` 한 덩어리.
 * 줄 번호를 그대로 두어야 file:line이 RN 코드의 그 줄을 가리킨다.
 */
const rnStyleCss = (text: string) => {
  if (!/StyleSheet\s*\.\s*create\s*\(/.test(text)) return ''
  const code = codeWithoutComments(text)
  const lines: string[] = text.split('\n').map(() => '')
  for (const call of callsOf({ code, callee: /StyleSheet\s*\.\s*create/ })) {
    const open = code.indexOf('{', call.open)
    if (open < 0 || open > call.close) continue
    const close = matchingClose(code, open)
    for (const entry of splitTopLevelCode({ code, start: open + 1, end: close })) {
      const named = entry.text.match(/^(['"]?)([A-Za-z_$][\w$]*)\1\s*:\s*\{/)
      if (!named) continue
      const styleOpen = code.indexOf('{', entry.index + named[0].length - 1)
      const styleClose = matchingClose(code, styleOpen)
      for (const decl of splitTopLevelCode({ code, start: styleOpen + 1, end: styleClose })) {
        const pair = decl.text.match(/^(['"]?)([A-Za-z]+)\1\s*:\s*([\s\S]+)$/)
        const prop = pair ? rnPropOf(pair[2]) : null
        const value = pair && prop ? rnValueOf({ prop, raw: pair[3] }) : null
        if (!prop || value == null) continue
        const line = lineOf(code, decl.index) - 1
        lines[line] += `.rn-${named[2]} { ${prop}: ${value}; } `
      }
    }
  }
  return lines.join('\n')
}

const partsOf = ({ file, text }: Source) => {
  if (CSS_FILE.test(file)) return { css: text, markup: '' }
  if (SFC_FILE.test(file)) return { css: styleOnly(text), markup: markupOf(text) }
  if (JSX_FILE.test(file)) return { css: rnStyleCss(text), markup: blankMarkupStrings(markupOf(text)) }
  if (SCRIPT_FILE.test(file) && !DECLARATION_FILE.test(file)) return { css: rnStyleCss(text), markup: '' }
  return { css: '', markup: '' }
}

/* ---------------- 값 해석 ---------------- */

/** `var(--x, 16px)`은 대체값으로 — 패턴 CSS의 공개 변수 폴백이 실제로 쓰이는 값이다 */
const unwrapVar = (value: string): string => {
  const match = value.trim().match(/^var\(\s*--[\w-]+\s*,\s*([\s\S]+)\)$/)
  return match ? unwrapVar(match[1]) : value.trim()
}

/** 길이 하나 → px(아는 단위) 또는 정규화한 원문 — 종류 수를 셀 때 같은 값을 하나로 모은다 */
const lengthKey = (value: string) => {
  const raw = unwrapVar(value).toLowerCase()
  const px = toPx(raw)
  return px == null ? raw : `${+px.toFixed(2)}px`
}

/** 부모 글자 크기에 곱하는 em — rem은 아니다 */
const isParentEm = (value: string) => /\dem$/i.test(value.trim())

const formatPx = (px: number) => `${+px.toFixed(1)}px`

/** 최상위에서만 나눈다 — rgba(0, 0, 0, 0.1)·calc(a - b) 괄호 안은 자르지 않는다 */
const splitTopLevel = (text: string, separator: RegExp = /,/) => {
  const parts: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (ch === '(' || ch === '[') depth += 1
    else if (ch === ')' || ch === ']') depth -= 1
    else if (depth === 0 && separator.test(ch)) {
      parts.push(text.slice(from, i))
      from = i + 1
    }
  }
  parts.push(text.slice(from))
  return parts.map((part) => part.trim()).filter(Boolean)
}

const splitValues = (value: string) => splitTopLevel(value, /[\s/]/)

/** 회색 계열(검정·흰색·투명 포함)이 아닌 색이 하나라도 있는가 — 검은 스크림·흰 반짝임은 장식 효과가 아니다 */
const hasChromaticColor = (text: string) => {
  // 회색 단계(gray·slate·zinc)는 채널 차이가 10 안팎이다. 옅은 파스텔(#ede9fe 등)도 장식 그라데이션이므로 12를 넘으면 색으로 본다
  const isChromaticRgb = (r: number, g: number, b: number) => Math.max(r, g, b) - Math.min(r, g, b) > 12
  let rest = text.toLowerCase()
  for (const match of rest.matchAll(/#([0-9a-f]{3,8})\b/g)) {
    const hex = match[1].length <= 4 ? [...match[1].slice(0, 3)].map((c) => c + c).join('') : match[1].slice(0, 6)
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
    if (isChromaticRgb(r, g, b)) return true
  }
  for (const match of rest.matchAll(/rgba?\(([^)]*)\)/g)) {
    const [r, g, b] = match[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3).map((n) => (n.endsWith('%') ? parseFloat(n) * 2.55 : parseFloat(n)))
    if (isChromaticRgb(r, g, b)) return true
  }
  for (const match of rest.matchAll(/hsla?\(([^)]*)\)/g)) {
    const [, s, l] = match[1].split(/[\s,/]+/).filter(Boolean).map((n) => parseFloat(n))
    if (s > 10 && l > 5 && l < 95) return true
  }
  if (/var\(|color-mix\(|oklch\(|oklab\(|lch\(|lab\(/.test(rest)) return true // 알 수 없는 색 — 브랜드 색일 가능성이 높다
  rest = rest.replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|-?\d*\.?\d+[a-z%]*/g, ' ')
  const NEUTRAL = /^(to|top|bottom|left|right|center|at|circle|ellipse|closest|farthest|side|corner|in|srgb|hue|longer|shorter|transparent|black|white|gray|grey|silver|currentcolor|from|repeating|linear|radial|conic|gradient)$/
  return rest.split(/[^a-z-]+/).some((word) => word.length > 2 && !word.split('-').every((part) => NEUTRAL.test(part)))
}

/* ---------------- 색 — 계열과 옅은 색 면 ---------------- */

type Rgba = { r: number; g: number; b: number; a: number }

const NAMED_COLORS: Record<string, string> = { red: '#ff0000', orange: '#ffa500', gold: '#ffd700', yellow: '#ffff00', green: '#008000', lime: '#00ff00', teal: '#008080', cyan: '#00ffff', blue: '#0000ff', navy: '#000080', purple: '#800080', violet: '#ee82ee', pink: '#ffc0cb', tomato: '#ff6347', coral: '#ff7f50' }

const hexToRgba = (hex: string): Rgba => {
  const full = hex.length <= 4 ? [...hex].map((c) => c + c).join('') : hex
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
  const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1
  return { r, g, b, a }
}

/** HSL → RGB(0~255) */
const hslToRgb = (h: number, s: number, l: number) => {
  const k = (n: number) => (n + h / 30) % 12
  const f = (n: number) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 }
}

/** 값 안의 색 리터럴(hex·rgb·hsl·기본 색 이름) — url(…) 안은 이미지라 뺀다 */
const colorsIn = (value: string): Rgba[] => {
  const text = value.toLowerCase().replace(/url\([^)]*\)/g, ' ')
  const colors: Rgba[] = []
  for (const match of text.matchAll(/#([0-9a-f]{3,8})\b/g)) if ([3, 4, 6, 8].includes(match[1].length)) colors.push(hexToRgba(match[1]))
  for (const match of text.matchAll(/rgba?\(([^)]*)\)/g)) {
    const parts = match[1].split(/[\s,/]+/).filter(Boolean)
    const [r, g, b] = parts.slice(0, 3).map((n) => (n.endsWith('%') ? parseFloat(n) * 2.55 : parseFloat(n)))
    const alpha = parts[3] == null ? 1 : parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])
    if ([r, g, b].every(Number.isFinite)) colors.push({ r, g, b, a: Number.isFinite(alpha) ? alpha : 1 })
  }
  for (const match of text.matchAll(/hsla?\(([^)]*)\)/g)) {
    const parts = match[1].split(/[\s,/]+/).filter(Boolean)
    const [h, s, l] = parts.slice(0, 3).map((n) => parseFloat(n))
    const alpha = parts[3] == null ? 1 : parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])
    if ([h, s, l].every(Number.isFinite)) colors.push({ ...hslToRgb(h, s / 100, l / 100), a: Number.isFinite(alpha) ? alpha : 1 })
  }
  for (const word of text.replace(/#[0-9a-f]+|[a-z-]*\([^)]*\)/g, ' ').split(/[^a-z]+/)) if (NAMED_COLORS[word]) colors.push(hexToRgba(NAMED_COLORS[word].slice(1)))
  return colors
}

/** 색상각(도)·채도·명도(0~1) */
const hslOf = ({ r, g, b }: { r: number; g: number; b: number }) => {
  const [rn, gn, bn] = [r, g, b].map((v) => v / 255)
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === rn ? ((gn - bn) / d + 6) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4
  return { h: h * 60, s, l }
}

/** OKLCH — 눈으로 본 밝기(L 0~1)·채도(C)·색상각(h). HSL 채도는 흰색 근처에서 부풀어 회색(slate-200)도 색으로 잡는다 */
const oklchOf = ({ r, g, b }: { r: number; g: number; b: number }) => {
  const lin = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)]
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { L, C: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 }
}

// 회색 단계는 유채색이 아니다. slate·zinc 같은 푸른 회색(색상각 200~280)은 C 0.05까지,
// stone·linen 같은 따뜻한 회색(색상각 40~95)은 C 0.032까지 회색으로 두어 온도별 불균형을 줄인다.
// 나머지 계열은 C 0.02부터 색이다(옅은 면 판정 isTint는 기준을 따로 둔다)
const isChromatic = (color: { r: number; g: number; b: number }) => {
  const { C, h } = oklchOf(color)
  if (h >= 200 && h <= 280) return C >= 0.05
  if (h >= 40 && h <= 95) return C >= 0.032
  return C >= 0.02
}

const HUE_FAMILIES: Array<[string, number]> = [['빨강', 15], ['주황', 40], ['노랑', 65], ['초록', 165], ['청록', 195], ['파랑', 250], ['보라', 290], ['분홍', 345], ['빨강', 361]]
const familyOf = (color: { r: number; g: number; b: number }) => {
  const { h } = hslOf(color)
  return HUE_FAMILIES.find(([, end]) => h < end)?.[0] ?? '빨강'
}

/** 흰 면 위에 얹었을 때의 색 — rgba(빨강, 0.08)도 옅은 분홍 면이다 */
const overWhite = ({ r, g, b, a }: Rgba) => ({ r: r * a + 255 * (1 - a), g: g * a + 255 * (1 - a), b: b * a + 255 * (1 - a) })

/** 옅은 유채색 면 — 연노랑·살구·연분홍·연민트·연파랑 바탕(밝기 0.9 이상). 옅은 색은 채도가 낮아 기준을 따로 둔다:
 * 회색(stone·zinc)은 C 0.005 이하, Tailwind의 -50 바탕은 C 0.013~0.03이다. slate-200(C 0.0126)은 회색으로 남긴다.
 * 위로는 C 0.13 미만까지 — yellow-200(0.124)까지가 옅은 면이고, 카카오 노랑(#fee500, 0.19) 같은 채운 색은 밝아도 면이 아니라 버튼 색이다 */
const isTint = (color: Rgba) => {
  const { L, C, h } = oklchOf(overWhite(color))
  return L >= 0.9 && C >= (h >= 200 && h <= 280 ? 0.014 : 0.012) && C < 0.13
}
/** 강조색·시맨틱 상태의 연한 안내 면 변수 — Google M3·Apple HIG·Toss TDS의 연한 배지·안내 면처럼 오탐에서 뺀다 */
const ACCENT_SOFT_VAR = /^--(?:color-)?(?:accent|primary|brand|point|main|info|success|warning|danger)-(?:soft|subtle|weak|tint|muted)(?:-(?:bg|background|surface))?$/
/** 폴백 색을 품은 시맨틱 연한 안내 면 참조 — var(--color-info-soft, #eaf4fc) */
const SOFT_SURFACE_REF = /^var\(\s*--(?:color-)?(?:accent|primary|brand|point|main|info|success|warning|danger)-(?:soft|subtle|weak|tint|muted)(?:-(?:bg|background|surface))?(?:\s*,|\s*\))/
/** 배경·면 역할 CSS 변수 — --color-line·--color-text·--color-on-surface 같은 비배경 변수는 면으로 보지 않는다 */
const SURFACE_COLOR_VAR = /^--(?:[\w-]*-)?(?:surface|canvas|bg|background|card|panel|sheet|tile|fill)(?:-[\w-]*)?$/
const NON_SURFACE_ROLE = /(?:^|-)on-|-(?:border|line|divider|text|ink|fg|foreground|icon|shadow|ring|outline|stroke)$/
const isSurfaceColorVar = (prop: string) => SURFACE_COLOR_VAR.test(prop) && !NON_SURFACE_ROLE.test(prop)

const TW_HUES: Record<string, string> = { red: '빨강', rose: '빨강', orange: '주황', amber: '주황', yellow: '노랑', lime: '초록', green: '초록', emerald: '초록', teal: '청록', cyan: '청록', sky: '파랑', blue: '파랑', indigo: '파랑', violet: '보라', purple: '보라', fuchsia: '분홍', pink: '분홍' }
const TW_COLOR = /^(bg|text|border(?:-[xytrblse])?|ring|fill|stroke|from|via|to|outline|decoration|accent|caret|divide|shadow)-([a-z]+)-(\d{2,3})(?:\/\d+)?$/

const GRADIENT = /(?:repeating-)?(?:linear|radial|conic)-gradient\(/i

/** 큰 그림자 — 흐림 반경 16px 이상 */
/** 완전히 투명한 그림자 층 — 전이의 시작 상태(rgba(0,0,0,0)·transparent)라 보이지 않는다 */
const CLEAR_SHADOW = /\btransparent\b|rgba?\([^)]*[,/]\s*0(?:\.0+)?\s*\)|hsla?\([^)]*[,/]\s*0(?:\.0+)?\s*\)/i

const isLargeShadow = (value: string) =>
  !/^none$/i.test(value.trim()) &&
  splitTopLevel(value).some((shadow) => {
    if (CLEAR_SHADOW.test(shadow)) return false
    const lengths = shadow
      // 괄호 한 겹까지 함께 지운다 — var(--a, var(--b, 0 24px 64px rgb(…)))처럼 토큰으로 이은 값은 토큰 참조다
      .replace(/(?:var)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/gi, ' ')
      .replace(/(?:rgba?|hsla?|color-mix|oklch|oklab)\([^)]*\)/gi, ' ')
      .split(/\s+/)
      .filter((token) => /^-?\d*\.?\d+(px|rem|em)?$/i.test(token))
    const blur = lengths[2] == null ? 0 : (toPx(/^-?\d*\.?\d+$/.test(lengths[2]) ? `${lengths[2]}px` : lengths[2]) ?? 0)
    return blur >= LARGE_SHADOW_BLUR_PX
  })

/* ---------------- 층 — 그림자 ---------------- */

type ShadowLayer = { text: string; inset: boolean; clear: boolean; x: number; y: number; blur: number; colors: Rgba[] }

/** 그림자 값 → 층 목록. `var(--menu-shadow, 0 12px 32px …)`는 대체값으로 읽고, 값이 변수뿐이면 빈 목록이다(토큰 참조) */
const shadowLayersOf = (value: string): ShadowLayer[] => {
  const raw = unwrapVar(value)
  if (/^(none|inherit|initial|unset|revert)$/i.test(raw)) return []
  return splitTopLevel(raw).flatMap((layer) => {
    const text = layer.trim().replace(/\s+/g, ' ').toLowerCase()
    if (text === '' || /^var\(/.test(text)) return []
    const lengths = text
      .replace(/(?:rgba?|hsla?|color-mix|oklch|oklab|lch|lab|var)\((?:[^()]|\([^()]*\))*\)/g, ' ')
      .split(' ')
      .filter((token) => /^-?\d*\.?\d+(px|rem|em)?$/.test(token))
      .map((token) => toPx(/^-?\d*\.?\d+$/.test(token) ? `${token}px` : token) ?? 0)
    if (lengths.length < 2) return []
    return [{ text, inset: /\binset\b/.test(text), clear: CLEAR_SHADOW.test(text), x: lengths[0], y: lengths[1], blur: lengths[2] ?? 0, colors: colorsIn(text) }]
  })
}

/** 높이를 보이는 층 — 안쪽 그림자, 완전히 투명한 시작 상태, 번지지도 옮겨지지도 않는 링(포커스 링·1px 선)은 뺀다 */
const isDepthLayer = (layer: ShadowLayer) => !layer.inset && !layer.clear && (layer.blur > 0 || layer.x !== 0 || layer.y !== 0)

/** 색이 든 번지는 그림자 — 버튼 아래 파란 빛처럼 빛나는 효과로 읽힌다. 푸른 회색처럼 채도가 낮은 그림자는 무채색으로 본다 */
const isGlowLayer = (layer: ShadowLayer) => isDepthLayer(layer) && layer.blur >= GLOW_BLUR_PX && layer.colors.some((color) => color.a >= 0.1 && oklchOf(color).C >= GLOW_CHROMA)

const glowFinding = (line: number): Omit<Finding, 'file'> => ({
  line,
  rule: 'glow-shadow',
  severity: 'warn',
  message: '색이 든 번지는 그림자 — 높이가 아니라 빛나는 효과로 읽힌다',
  fix: '그림자는 무채색으로(--shadow-raised·--shadow-overlay), 떠 있는 것에만 쓴다. 강조는 채운 면 하나로 한다 (elevation.md)',
})

/** 그림자 값의 종류 키 — 높이를 보이는 층만 모아 띄어쓰기를 정규화한다. 그런 층이 없으면 null */
const shadowKeyOf = (value: string) => {
  const layers = shadowLayersOf(value).filter(isDepthLayer)
  return layers.length === 0 ? null : layers.map((layer) => layer.text).join(', ')
}

const SHADOW_VAR = /^--[\w-]*shadow[\w-]*$/
const DROP_SHADOW = /drop-shadow\(((?:[^()]|\([^()]*\))*)\)/gi

const WEIGHT_NAMES: Record<string, number> = { normal: 400, bold: 700, thin: 100, extralight: 200, light: 300, medium: 500, semibold: 600, extrabold: 800, black: 900 }
const RESET_VALUES = /^(inherit|initial|unset|revert|revert-layer|1em|100%|smaller|larger)$/i

/* ---------------- 선택자 해석 ---------------- */

type Compound = { classes: string[]; tag: string | null }

const compoundOf = (text: string): Compound => ({
  classes: [...text.matchAll(/\.((?:\\.|[\w-])+)/g)].map((match) => match[1]),
  tag: text.match(/^([a-z][\w-]*)/i)?.[1].toLowerCase() ?? null,
})

/** 선택자 하나 → 마지막 요소와 그 조상들(형제 결합자 + ~ 앞의 요소는 조상이 아니다) */
const anatomyOf = (selector: string) => {
  const tokens = selector.replace(/\s*([>+~])\s*/g, ' $1 ').trim().split(/\s+/)
  const last = compoundOf(tokens[tokens.length - 1] ?? '')
  const ancestors: Compound[] = []
  let skipNext = false
  for (let i = tokens.length - 2; i >= 0; i -= 1) {
    const token = tokens[i]
    if (token === '+' || token === '~') skipNext = true
    else if (token === '>') continue
    else if (skipNext) skipNext = false
    else ancestors.push(compoundOf(token))
  }
  return { last, ancestors }
}

/** 상자로 판정할 때 빼는 요소 — 입력칸·버튼·링크·미디어·작은 표지(배지·칩·아바타)는 카드가 아니다 */
const EXCLUDED_NAME = /^(?:input|textarea|select|option|button|a|link|img|image|svg|video|picture|iframe|label|code|pre|kbd)$|(?:button|input|badge|chip|tag|pill|avatar|icon|switch|toggle|checkbox|radio|tooltip)$/i
const EXCLUDED_CLASS = /(?:^|[-_])(?:btn|button|badge|chip|tag|pill|avatar|icon|input|field|kbd|toggle|switch|thumb|track|indicator|knob|handle|highlight|segment|slider|progress|skeleton|dot|swatch|scrim|overlay|backdrop|tooltip|popover|dropdown|toast)(?:[-_]|$)/i

/** 콘텐츠 그림(사진 대역) — layout-principles/assets/content-art.css의 `.art`·`.art--장면`. 사진처럼 내용이라 UI 색·효과·반경·상자로 세지 않는다 */
const ART_CLASS = /^art(?:--[\w-]+|__[\w-]+)?$/
const ART_VAR = /^--art(?:-[\w-]+)?$/
const isArtSelector = (selector: string) => anatomyOf(selector).last.classes.some((c) => ART_CLASS.test(c))

const keysOf = (compound: Compound) => [...compound.classes.map((c) => `.${c}`), ...(compound.tag ? [compound.tag] : [])]
const isExcludedCompound = (compound: Compound) => (compound.tag != null && EXCLUDED_NAME.test(compound.tag)) || compound.classes.some((c) => EXCLUDED_CLASS.test(c) || ART_CLASS.test(c))

/* ---------------- 상자 규칙 — 어느 선택자가 어느 자리에서 상자를 만드는가 ---------------- */

/** 조상 하나 — direct는 바로 아래 요소와 자식 결합자(>)로 이어졌다는 뜻이다 */
type Step = Compound & { direct: boolean }
/** floating은 그 규칙이 요소를 위에 띄운다는 뜻이다(절대·고정 위치) */
type BoxRule = { last: Compound; above: Step[]; floating: boolean }
type BoxRules = Map<string, BoxRule[]>
/** 견줄 요소 — above는 가까운 조상부터 */
type Place = { node: Compound; above: Compound[] }

const MAX_ALTERNATIVES = 24

/** :is(.a, .b)·:where()를 풀어 쓴 선택자들. :not()·:has()와 속성 값은 자리를 정하지 않아 지운다 */
const expandSelector = (selector: string): string[] => {
  const plain = selector.replace(/\[[^\]]*\]/g, '')
  const match = /:(?:-webkit-any|-moz-any|matches|is|where|not|has)\(/i.exec(plain)
  if (!match) return [plain]
  const open = match.index + match[0].length - 1
  const close = matchingClose(plain, open)
  if (close < 0) return [plain]
  const before = plain.slice(0, match.index)
  const after = plain.slice(close + 1)
  const parts = /^:(?:not|has)/i.test(match[0]) ? [''] : splitTopLevel(plain.slice(open + 1, close)).map((part) => part.trim())
  return parts.flatMap((part) => expandSelector(`${before}${part}${after}`)).slice(0, MAX_ALTERNATIVES)
}

const boxRuleOf = ({ selector, floating = false }: { selector: string; floating?: boolean }): BoxRule => {
  const tokens = selector.replace(/\s*([>+~])\s*/g, ' $1 ').trim().split(/\s+/)
  const above: Step[] = []
  let sibling = false
  let direct = false
  for (const token of tokens.slice(0, -1).reverse()) {
    if (token === '+' || token === '~') sibling = true
    else if (token === '>') direct = true
    else {
      if (!sibling) above.push({ ...compoundOf(token), direct })
      sibling = false
      direct = false
    }
  }
  return { last: compoundOf(tokens.at(-1) ?? ''), above, floating }
}

const isElementTag = (tag: string | null) => tag != null && tag === tag.toLowerCase()
const fits = ({ step, node }: { step: Compound; node: Compound }) =>
  (step.tag != null || step.classes.length > 0) && (step.tag == null || node.tag === step.tag || (step.classes.length > 0 && !isElementTag(node.tag))) && step.classes.every((c) => node.classes.includes(c))

/** 조상들이 이 자리에 차례로 있는가. skips가 참인 조상은 알 수 없는 것이라 있다고 친다 */
const standsUnder = ({ steps, above, skips }: { steps: Step[]; above: Compound[]; skips: (step: Compound) => boolean }): boolean => {
  if (steps.length === 0) return true
  const [step, ...rest] = steps
  if (skips(step)) return standsUnder({ steps: rest.map((next, i) => (i === 0 ? { ...next, direct: false } : next)), above, skips })
  return (step.direct ? above.slice(0, 1) : above).some((node, i) => fits({ step, node }) && standsUnder({ steps: rest, above: above.slice(i + 1), skips }))
}

/**
 * 이 자리의 요소를 상자로 만드는 CSS 규칙들.
 *  - 태그 이름만 남는 규칙(.seg span)은 조상까지 맞아야 한다. 태그 이름만 견주면 화면의 모든 span이 상자가 된다.
 *  - 클래스로 끝나는 규칙(dialog .rows)은, 그 조상이 이 파일에 있는데 이 요소 위에는 없을 때만 다른 자리의 규칙으로 본다.
 *    조상이 이 파일에 없으면(컴포넌트를 나눈 프로젝트·상태 클래스) 알 수 없어 상자로 본다. known이 없으면 늘 그렇다(CSS만 볼 때)
 */
const boxRulesAt = ({ place: { node, above }, rules, known = null }: { place: Place; rules: BoxRules; known?: { classes: ReadonlySet<string>; tags: ReadonlySet<string> } | null }): BoxRule[] => {
  const isUnknown = (step: Compound) =>
    known == null || (step.classes.length > 0 ? step.classes.some((c) => !known.classes.has(c)) : step.tag == null || !known.tags.has(step.tag))
  const byClass = node.classes.flatMap((c) => rules.get(`.${c}`) ?? []).filter((rule) => standsUnder({ steps: rule.above, above, skips: isUnknown }))
  const byTag = (node.tag == null ? [] : (rules.get(node.tag) ?? [])).filter((rule) => standsUnder({ steps: rule.above, above, skips: () => false }))
  return [...byClass, ...byTag]
}

/* ---------------- CSS 블록 판정 ---------------- */

type Block = { block: CssBlock; decls: ReturnType<typeof declarationsOf> }
type RadiusFact = { prop: string; line: number; parts: RadiusValue[] }
type BlockFacts = Block & { isBox: boolean; radii: RadiusFact[] }

const RADIUS_PROP = /^border(-(top|bottom)-(left|right)|-(start|end)-(start|end))?-radius$/

/** 반경 역할 이름(--radius-{이름}) — 토큰 파일이 아는 이름만. 아무 이름이나 받으면 변수로 옮겨 적는 것만으로 눈대중 값이 토큰이 된다 */
type RadiusRole = keyof typeof RADIUS | keyof typeof RADIUS_ROLE
const RADIUS_BASES = Object.keys(RADIUS) as Array<keyof typeof RADIUS>
const RADIUS_ALIASES = Object.keys(RADIUS_ROLE) as Array<keyof typeof RADIUS_ROLE>
const RADIUS_ROLES: RadiusRole[] = [...RADIUS_BASES, ...RADIUS_ALIASES]
const radiusRoleOf = (name: string) => RADIUS_ROLES.find((role) => name === `--radius-${role}`)
/** 역할의 기본값 — 바탕 이름은 px, 역할 이름은 바탕 토큰을 가리킨다(control을 바꾸면 button도 따라간다) */
const defaultRadiusOf = (role: RadiusRole) => (role in RADIUS_ROLE ? `var(--radius-${RADIUS_ROLE[role as keyof typeof RADIUS_ROLE]})` : `${RADIUS[role as keyof typeof RADIUS]}px`)
/** 누르는 것·표식의 역할 — 이 이름으로 둥글린 요소는 카드가 아니다. 각진 벌에서는 칩도 4px라 모양만으로는 상자와 가를 수 없다 */
const CONTROL_ROLES: ReadonlySet<RadiusRole> = new Set<RadiusRole>(['button', 'button-small', 'cta', 'chip', 'mark'])

type Vars = Map<string, string>
/** 반경을 읽을 때 보는 변수 — locals는 파일의 모든 변수, roles는 선언한 반경 역할마다의 값(가장 뒤가 쓰이는 값) */
type RadiusVars = { locals: Vars; roles: Map<RadiusRole, string[]> }
const NO_VARS: Vars = new Map()
const NO_RADIUS_VARS: RadiusVars = { locals: NO_VARS, roles: new Map() }

/** 반경 값 하나 — raw는 px로 푼 값(모르면 원문), roles는 거쳐 간 역할 이름, capped는 토큰을 min()·max()로 누른 값 */
type RadiusValue = { raw: string; roles: RadiusRole[]; capped: boolean }

/** 식 안의 가장 바깥 var(…)들 — 대체값 안의 var는 바깥 것이 품는다 */
const outerVarsOf = (text: string) => {
  const found: string[] = []
  for (let at = text.indexOf('var('); at >= 0; ) {
    const close = matchingClose(text, at + 3)
    if (close < 0) break
    found.push(text.slice(at, close + 1))
    at = text.indexOf('var(', close)
  }
  return found
}

/**
 * 반경 값의 사슬(공개 변수 → 역할 이름 → 바탕 토큰 → 기본값)을 푼다. 역할 이름은 선언한 값이 대체값을 이긴다 — 브라우저가 쓰는 값이다.
 * 그 밖의 변수는 같은 블록의 정의 → 대체값 → 파일의 정의 순서다. 공개 변수는 다른 선택자가 한 자리에서만 바꾸는 일이 흔하다.
 */
const resolveRadius = ({ value, own = NO_VARS, vars, depth = 0 }: { value: string; own?: Vars; vars: RadiusVars; depth?: number }): RadiusValue => {
  const raw = value.trim().toLowerCase()
  const unknown = { raw, roles: [], capped: false }
  // 서로를 가리키는 변수는 끝나지 않는다
  if (depth > 8) return unknown
  const follow = (next: string) => resolveRadius({ value: next, own, vars, depth: depth + 1 })
  const reference = raw.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]+))?\)$/)
  if (reference) {
    const [, name, fallback] = reference
    const role = radiusRoleOf(name)
    const defined = own.get(name) ?? (role ? vars.roles.get(role)?.at(-1) : undefined) ?? (fallback == null ? vars.locals.get(name) : undefined)
    const next = defined ?? fallback ?? (role ? defaultRadiusOf(role) : null)
    if (next == null) return unknown
    const inner = follow(next)
    return role ? { ...inner, roles: [role, ...inner.roles] } : inner
  }
  // 바깥 반경에서 여백을 뺀 안쪽 반경(calc(var(--radius-button) - 2px)) — 값은 계산하지 않고 어느 역할에서 왔는지만 남긴다
  if (/^calc\(/.test(raw)) return { raw, roles: outerVarsOf(raw).flatMap((part) => follow(part).roles), capped: false }
  const limit = raw.match(/^(min|max|clamp)\(([\s\S]+)\)$/)
  if (limit) {
    const parts = splitTopLevel(limit[2]).map(follow)
    const roles = parts.flatMap((part) => part.roles)
    const capped = roles.length > 0 || parts.some((part) => part.capped)
    const px = parts.map((part) => toPx(part.raw)).filter((amount): amount is number => amount != null)
    if (px.length < parts.length) return { raw, roles, capped }
    const result = limit[1] === 'min' ? Math.min(...px) : limit[1] === 'max' ? Math.max(...px) : Math.max(px[0], Math.min(...px.slice(1)))
    return { raw: `${result}px`, roles, capped }
  }
  return unknown
}

/** 역할의 기본값과 다른 선언인가 — 토큰 파일을 그대로 옮긴 선언은 벌을 고른 것이 아니다 */
const isChangedRadius = ({ role, value }: { role: RadiusRole; value: string }) =>
  resolveRadius({ value, vars: NO_RADIUS_VARS }).raw !== resolveRadius({ value: defaultRadiusOf(role), vars: NO_RADIUS_VARS }).raw

/** 이 파일의 선언과 함께 검사한 파일의 선언을 합친다 — 이 파일이 앞서지만, 기본값 그대로인 선언은 다른 파일이 고른 벌에 진다
 *  (토큰과 부품을 globals.css에 두고 identity.css를 따로 둔 프로젝트) */
const mergeRoles = ({ own, shared }: { own: RadiusVars['roles']; shared: RadiusVars['roles'] }) => {
  const kept = [...own].filter(([role, values]) => !shared.has(role) || values.some((value) => isChangedRadius({ role, value })))
  return new Map([...shared, ...kept])
}

/** 블록들이 정의한 변수에서 반경 역할을 모은다. 한 파일에 토큰 파일과 서비스의 꼴을 함께 두면 역할이 두 번 정의된다 — 기본값 그대로인 정의는 덮어쓴 정의에 진다 */
const radiusVarsOf = (blocks: { decls: { prop: string; value: string }[] }[]): RadiusVars => {
  const vars = blocks.flatMap(({ decls }) => decls.filter((d) => d.prop.startsWith('--')))
  const roles = new Map<RadiusRole, string[]>()
  for (const { prop, value } of vars) {
    const role = radiusRoleOf(prop)
    if (role) roles.set(role, [...(roles.get(role) ?? []), value])
  }
  for (const [role, values] of roles) {
    const changed = values.filter((value) => isChangedRadius({ role, value }))
    if (changed.length > 0) roles.set(role, changed)
  }
  return { locals: new Map(vars.map((d) => [d.prop, d.value] as const)), roles }
}

/** 이 파일이 따르는 반경 단계 — allowed는 토큰으로 치는 값, steps는 고칠 값을 권할 단계, own은 파일(이나 함께 검사한 토큰 파일)이 벌을 통째로 선언했는가,
 *  chosen은 그 벌이 기본값과 다른가(서비스의 꼴로 각진·둥근 벌을 골랐다).
 *  일부 역할만 선언했으면 기본 단계도 함께 인정한다 — 나머지 역할은 기본 토큰을 쓰는 화면이다 */
const radiusScaleOf = (vars: RadiusVars) => {
  const pxOf = (value: string) => toPx(resolveRadius({ value, vars }).raw)
  const tidy = (values: Array<number | null>) => [...new Set(values.filter((px): px is number => px != null && px < PILL_PX))].sort((a, b) => a - b)
  const base = tidy(Object.values(RADIUS))
  const declared = [...vars.roles.values()].flat().map(pxOf)
  const own = RADIUS_BASES.every((role) => role === 'full' || vars.roles.has(role))
  const used = tidy([...RADIUS_ROLES.map((role) => pxOf(`var(--radius-${role})`)), ...declared])
  // 모두 알약인 벌은 권할 단계가 없다
  const steps = used.length > 0 ? used : base
  const chosen = own && RADIUS_BASES.some((role) => role !== 'full' && pxOf(`var(--radius-${role})`) !== RADIUS[role])
  return { allowed: own ? steps : tidy([...base, ...declared]), steps, own, chosen }
}

const isRoundedValue = ({ raw, roles }: RadiusValue) => {
  if (roles.some((role) => CONTROL_ROLES.has(role))) return false
  if (raw === '0' || raw === '50%' || raw === '100%' || /full|pill|round|circle/.test(raw)) return false
  const px = toPx(raw)
  return px == null ? /var\(|calc\(/.test(raw) : px > 0 && px < PILL_PX
}

/** 블록의 크기 — 정해진 높이(height·block-size·max-height)·최소 높이·폭. px로 읽히는 값만 */
const blockHeightOf = (decls: { prop: string; value: string }[]) => {
  const pxOf = (pattern: RegExp) => {
    const values = decls.filter((d) => pattern.test(d.prop)).map((d) => toPx(unwrapVar(d.value).toLowerCase())).filter((px): px is number => px != null && px > 0)
    return values.length > 0 ? Math.min(...values) : null
  }
  return { fixed: pxOf(/^(height|block-size|max-height|max-block-size)$/), min: pxOf(/^(min-height|min-block-size)$/), width: pxOf(/^(width|inline-size)$/) }
}

/** 작은 표시(높이 28 이하)나 알약(반경이 높이의 절반 이상) — 개수 배지·칩 안 글자 면. 상자로도, 반경 종류로도 세지 않는다 */
const markShapeOf = ({ decls, radii: radiusFacts }: Pick<BlockFacts, 'decls' | 'radii'>) => {
  const { fixed, min, width } = blockHeightOf(decls)
  // 짧은 변 — 높이 44·폭 36의 반경 18은 폭 방향으로 완전히 둥글다(세로 알약)
  const sides = [fixed ?? min, width].filter((px): px is number => px != null)
  const height = sides.length > 0 ? Math.min(...sides) : null
  const radii = radiusFacts.flatMap(({ parts }) => parts.map((part) => toPx(part.raw))).filter((px): px is number => px != null && px > 0)
  // 최소 높이만 적은 칩은 글자 옆에 놓였을 때(inline-*)만 작다고 본다 — 블록은 안의 내용만큼 자란다
  const inline = decls.some((d) => d.prop === 'display' && /^inline-(?:flex|block|grid)$/i.test(d.value.trim()))
  const smallest = fixed ?? (inline ? min : null)
  const small = smallest != null && smallest <= SMALL_MARK_PX
  const thin = fixed != null && fixed <= THIN_BAR_PX
  const pill = height != null && radii.length > 0 && Math.max(...radii) * 2 >= height
  return { small, thin, pill }
}

/** 누르는 것의 모양 — 손가락 커서에 낮은 높이(56 이하), 또는 글자 옆에 놓이는 얇은 칩(inline-*에 위아래 여백 12 이하) */
const CONTROL_HEIGHT_PX = 56
const CHIP_PADDING_PX = 12
const isControlShape = (decls: { prop: string; value: string }[]) => {
  const { fixed, min } = blockHeightOf(decls)
  const height = fixed ?? min
  if (height != null && height <= CONTROL_HEIGHT_PX && decls.some((d) => d.prop === 'cursor' && /^pointer$/i.test(d.value.trim()))) return true
  if (!decls.some((d) => d.prop === 'display' && /^inline-(?:flex|block|grid)$/i.test(d.value.trim()))) return false
  const pads = decls.filter((d) => /^padding(-(block|top|bottom)(-(start|end))?)?$/.test(d.prop)).map((d) => {
    const first = splitValues(d.value)[0] ?? ''
    const step = first.match(/^var\(\s*--space-(\d+)/)?.[1]
    return step ? Number(step) * 4 : toPx(unwrapVar(first).toLowerCase())
  })
  return pads.length > 0 && pads.every((px) => px != null && px <= CHIP_PADDING_PX) && (height == null || height <= CONTROL_HEIGHT_PX)
}

const factsOf = ({ block, decls, vars }: Block & { vars: RadiusVars }): BlockFacts => {
  const own = new Map(decls.filter((d) => d.prop.startsWith('--')).map((d) => [d.prop, d.value] as const))
  const radii = decls.filter((d) => RADIUS_PROP.test(d.prop)).map(({ prop, value, line }) => ({ prop, line, parts: splitValues(value).map((part) => resolveRadius({ value: part, own, vars })) }))
  const has = (pattern: RegExp, valueOk: (value: string) => boolean) => decls.some((d) => pattern.test(d.prop) && valueOk(d.value))
  const rounded = radii.some(({ parts }) => parts.some(isRoundedValue))
  const bordered = has(/^border(-(top|right|bottom|left|inline|block)(-(start|end))?)?(-width)?$/, (v) => !/^(none|0|0px|hidden)$/i.test(v.trim()) && !/^none\b/i.test(v.trim()))
  const shadowed = has(/^box-shadow$/, (v) => !/^none$/i.test(v.trim()))
  const filled = has(/^background(-color|-image)?$/, (v) => !/^(none|transparent|inherit|initial|unset|currentcolor)$/i.test(unwrapVar(v)))
  const mark = markShapeOf({ decls, radii })
  // content를 변수로 켜고 끄는 가상 요소(넓은 화면에서만 뜨는 흰 판) — 그려지는지 정적 검사로는 알 수 없어 상자로 세지 않는다
  const switched = decls.some((d) => d.prop === 'content' && /^var\(/i.test(d.value.trim()))
  return { block, decls, radii, isBox: rounded && (bordered || shadowed || filled) && !mark.small && !mark.pill && !switched && !isControlShape(decls) }
}

/** 위에 뜬 블록 — 안에 든 상자가 아니라 다른 층이다 */
const isFloatingBlock = ({ decls }: BlockFacts) => decls.some((d) => d.prop === 'position' && /^(absolute|fixed)$/i.test(d.value.trim()))

const isVisuallyHidden = (facts: BlockFacts) =>
  /sr-only|visually-?hidden|screen-reader/i.test(facts.block.fullSelector) || facts.decls.some((d) => d.prop === 'clip' || (d.prop === 'clip-path' && /inset\(\s*50%/.test(d.value)))

// 문단으로 보이는 선택자 — p 요소이거나 설명·본문류 클래스. 제목·라벨·빈 상태처럼 짧은 한 줄은 뺀다
const PARAGRAPH_HINT = /^p(?=$|[.:#[])|desc|paragraph|summary|subtitle|lead|copy|bio\b|detail|(?:^|[.\-_])text(?=$|[-_:[.])/i
const NOT_PARAGRAPH = /empty|caption|label|title|heading|badge|btn|button|icon|count|number|price|tab|nav|logo|avatar|cta|stat|kpi/i

const isParagraphSelector = (selector: string) => {
  const last = selector.replace(/\s*([>+~])\s*/g, ' ').trim().split(/\s+/).pop() ?? ''
  return PARAGRAPH_HINT.test(last) && !NOT_PARAGRAPH.test(last)
}

/* ---------------- 마크업(JSX·HTML) 스캔 ---------------- */

type Tag = { name: string; start: number; attrs: string; closing: boolean; selfClosing: boolean; end: number }

const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i

/** 태그를 차례로 — 속성 안의 `{…}`·따옴표 속 `>`(화살표 함수 등)에 속지 않게 직접 센다 */
const scanTags = (code: string): Tag[] => {
  const tags: Tag[] = []
  const opener = /<(\/?)([A-Za-z][\w.:-]*)/g
  let match: RegExpExecArray | null
  while ((match = opener.exec(code))) {
    let depth = 0
    let quote: string | null = null
    let i = opener.lastIndex
    for (; i < code.length; i += 1) {
      const ch = code[i]
      if (quote) {
        if (ch === quote && code[i - 1] !== '\\') quote = null
      } else if (ch === '"' || ch === "'" || ch === '`') quote = ch
      else if (ch === '{') depth += 1
      else if (ch === '}') depth -= 1
      else if (ch === '>' && depth <= 0) break
    }
    const attrs = code.slice(opener.lastIndex, i)
    tags.push({ name: match[2], start: match.index, attrs, closing: match[1] === '/', selfClosing: /\/\s*$/.test(attrs) || VOID.test(match[2]), end: i + 1 })
  }
  return tags
}

/** 속성값 — "…", '…', {…}(중괄호 균형) 중 하나 */
const attrValue = ({ attrs, name }: { attrs: string; name: RegExp }) => {
  const match = name.exec(attrs)
  if (!match) return null
  let i = match.index + match[0].length
  const first = attrs[i]
  if (first === '"' || first === "'") {
    const close = attrs.indexOf(first, i + 1)
    return attrs.slice(i + 1, close < 0 ? attrs.length : close)
  }
  if (first !== '{') return null
  let depth = 0
  const from = i
  for (; i < attrs.length; i += 1) {
    if (attrs[i] === '{') depth += 1
    else if (attrs[i] === '}' && --depth === 0) break
  }
  return attrs.slice(from + 1, i)
}

/** class·className 속성의 클래스 토큰 — 문자열·cn()/clsx() 인자·템플릿 리터럴 안의 문자열을 모두 모은다 */
const classTokensOf = (attrs: string) => {
  const value = attrValue({ attrs, name: /(?:^|\s)(?:className|class|:class)\s*=\s*/ })
  if (value == null) return []
  const strings = /^\s*["'`]|[{(]/.test(value) && /["'`]/.test(value) ? [...value.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2].replace(/\$\{[^}]*\}/g, ' ')) : [value]
  return strings
    .join(' ')
    .split(/\s+/)
    .map((token) => token.replace(/^[{'"`(,!]+|[}'"`),:]+$/g, ''))
    .filter(Boolean)
}

/** 반응형·상태 접두사(md:·hover:)를 뗀 유틸리티 이름 */
const baseOf = (token: string) => token.slice(token.lastIndexOf(':') + 1).replace(/^!/, '')

const TW_SIZE: Record<string, number> = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36, '5xl': 48, '6xl': 60, '7xl': 72, '8xl': 96, '9xl': 128 }
const TW_RADIUS: Record<string, number> = { '': 4, xs: 2, sm: 2, md: 6, lg: 8, xl: 12, '2xl': 16, '3xl': 24 }

const twArbitraryPx = (inner: string) => toPx(inner.replace(/_/g, ' '))

const twIsRounded = (base: string) => /^rounded(-|$)/.test(base) && !/-(none|full)$/.test(base)
/** 변수로 준 반경(rounded-[var(--radius-chip)]·rounded-(--radius-chip))까지 풀어서 본 상자 모서리 */
const twIsBoxCorner = ({ base, vars }: { base: string; vars: RadiusVars }) => {
  const [, arbitrary, name] = base.match(/^rounded(?:-[a-z]{1,2})?-(?:\[([^\]]*var\([^\]]*)\]|\((--[\w-]+)\)?)$/) ?? []
  const value = arbitrary?.replace(/_/g, ' ') ?? (name ? `var(${name})` : null)
  return value == null ? twIsRounded(base) : isRoundedValue(resolveRadius({ value, vars }))
}
const twIsBordered = (base: string) => /^border(-[xytrblse])?(-\d+|-\[[^\]]+\])?$/.test(base) && !/-0$/.test(base)
const twIsShadowed = (base: string) => /^shadow(-(xs|sm|md|lg|xl|2xl|inner|\[[^\]]+\]))?$/.test(base)
const twIsFilled = (base: string) => /^bg-/.test(base) && !/^bg-(transparent|none|inherit|current|clip-|origin-|blend-|repeat|no-repeat|fixed|local|scroll|auto|cover|contain|center|top|bottom|left|right|opacity-)/.test(base)

const CARD_COMPONENT = /^(?:[A-Z]\w*)?Card$|^(?:Paper|Panel|Tile)$/
const CARD_CLASS = /^(?:card|[\w-]+[-_]card|[A-Za-z]+Card)$/

/* ---------------- 검사 ---------------- */

type Push = (finding: Omit<Finding, 'file'>) => void

/** 파일 단위로 모으는 값 — 종류 수·척도 밖 간격·효과 개수는 파일마다 한 번 요약한다 */
type Tally = {
  sizes: Map<string, number[]>
  /** 굵기의 종류 — 40px 이상 큰 제목의 700·800은 넣지 않는다 */
  weights: Map<string, number[]>
  /** 글자 규칙 — 글자 크기나 굵기를 적은 선택자(Tailwind는 요소) 하나가 하나다. 굵은 글자 과다와 큰 제목의 굵기를 본다 */
  typeRules: Map<string, TypeRule>
  radii: Map<string, number[]>
  offScale: Array<{ line: number; px: number }>
  effects: number[]
  /** 바깥 그림자 값의 종류 — 값마다 나온 줄 */
  shadows: Map<string, number[]>
  tints: number[]
  hues: Map<string, number[]>
  emoji: Map<string, number[]>
  /** 따뜻한 강조색(색 조합 규칙) — 처음 본 값 */
  warmAccent: string | null
  /** 푸른 회색 글자·면·선이 정의된 줄 */
  coolNeutrals: number[]
  /** 초록·파랑 강조색 — 처음 본 값 */
  coolAccent: string | null
  /** 베이지 바탕이 정의된 줄 */
  warmGrounds: number[]
}

/** 글자 규칙 하나 — 크기·굵기를 적지 않았으면 null, 크기를 적었는데 값을 모르면(em·%) 0 */
type TypeRule = { line: number; size: number | null; weight: number | null; weightLine: number | null; narrowed: boolean }

/** 랜딩·매체의 큰 제목(40px 이상)의 700·800 — 굵기 종류와 무거운 글자에서 뺀다 */
const isDisplayTitle = ({ size, weight }: { size: number | null; weight: number | null }) => size != null && size >= DISPLAY_TITLE_PX && weight != null && weight >= HEAVY_WEIGHT

const newTally = (): Tally => ({ sizes: new Map(), weights: new Map(), typeRules: new Map(), radii: new Map(), offScale: [], effects: [], shadows: new Map(), tints: [], hues: new Map(), emoji: new Map(), warmAccent: null, coolNeutrals: [], coolAccent: null, warmGrounds: [] })

/** 등락 색 짝을 정의하는 변수 — 시세·손익의 상승·하락 색은 강조색·오류 빨강과 따로 센다(tone.md 2절) */
const TREND_VAR = /^--(?:[\w-]*-)?(rise|fall|up|down|gain|loss|bull|bear)(?:-[\w-]*)?$/
/** 보상 색을 정의하는 변수 — 메달·트로피·코인·순위 1~3위 표시·축하의 보상 그림·연속 학습 불꽃의 색도 따로 센다(tone.md 2절). 직접 쓴 값은 그대로 센다 */
const REWARD_VAR = /^--(?:[\w-]*-)?(reward|medal|trophy|coin|gold|silver|bronze|flame|streak)(?:-[\w-]*)?$/
/** 분류 색을 정의하는 변수 — 지출·시간처럼 몫을 보이는 그림(누적 막대·분류 원·도넛)의 색도 따로 센다(layout-tokens.css --chart-*) */
const CHART_NAME = '--(?:[\\w-]*-)?(?:chart|category|categories|series)(?:-[\\w-]*)?'
const CHART_VAR = new RegExp(`^${CHART_NAME}$`)
/** 값 안의 분류 색 참조 — var(--chart-2, #f47230). 괄호 두 겹까지 */
const CHART_REF = new RegExp(`var\\(\\s*(${CHART_NAME})\\s*(?:,\\s*((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*))?\\)`, 'g')
/** 그래프 막대·조각 — 끝 모서리 4px는 상자의 반경이 아니라 데이터 표식의 모양이다 */
const BAR_WORD = /^(?:bar|bars|slice|segment)$/
const BAR_RADIUS_PX = 4
/** 이 높이 이하에는 글자가 들어가지 않는다 — 진행·몫을 보이는 막대다 */
const THIN_BAR_PX = 16
/** 몫을 보이는 그림이나 그 옆의 표식 — 이 이름의 요소는 color로 칠해도 글자가 아니라 그림이다 */
const GRAPHIC_WORD = /^(?:icon|dot|swatch|legend|bar|bars|slice|segment|donut|ring|mark|marker|chart|graph|arc)$/
const BUTTON_WORD = /^(?:btn|button|cta)$/
/** 분류 색 토큰 이름 → 값. 정의가 다른 파일(layout-tokens.css)에 있을 때 쓴다 */
const chartTokenOf = (name: string): string | null => (name === '--chart-other' ? CHART_OTHER : (CHART[Number(name.match(/^--chart-([1-7])$/)?.[1] ?? 0) - 1] ?? null))

/** 분류 색이 그림 밖으로 나왔는가 — 글자색이거나 버튼의 바탕 */
const isChartInk = ({ prop, tag, words, paintsShape }: { prop: string; tag: string | null; words: string[]; paintsShape: boolean }) => {
  if (paintsShape || words.some((word) => GRAPHIC_WORD.test(word)) || (tag != null && /^(?:svg|i|path|circle|rect|line|polyline)$/.test(tag))) return false
  return prop === 'color' || (/^background(-color)?$/.test(prop) && (tag === 'button' || words.some((word) => BUTTON_WORD.test(word))))
}

/** 표준 시맨틱 상태 변수 — 정보·성공·주의와 오류의 연한 면·전경 글자 파생 변수는 강조색 + 오류 빨강과 따로 센다.
 *  기본 `--color-danger`는 기존 규칙(강조색 1 + 오류 빨강 1 = 2종 이하)과 회귀 테스트를 위해 계속 유채색으로 센다 */
const SEMANTIC_STATUS_VAR = /^--color-(?:(?:info|success|warning)(?:-(?:soft|tint|subtle))?|danger-(?:soft|tint|subtle)|on-(?:info|success|warning|danger))$/

/** 강조색·오류 빨강과 따로 세는 색을 담은 변수 */
const isOwnFamily = (name: string) => [TREND_VAR, REWARD_VAR, CHART_VAR, SEMANTIC_STATUS_VAR].some((family) => family.test(name))

const VAR_WITH_FALLBACK = /var\(\s*(--[\w-]+)\s*(?:,\s*((?:[^()]|\((?:[^()]|\([^()]*\))*\))*))?\)/g
/** 따로 세는 변수를 읽는 자리를 지운다 — 정의한 자리를 세지 않으므로 대체값(var(--color-reward, #ffc233))도 세지 않아야 같은 색이 같은 답을 받는다 */
const withoutOwnFamily = (value: string): string => value.replace(VAR_WITH_FALLBACK, (_, name: string, fallback?: string) => (isOwnFamily(name) || fallback == null ? ' ' : withoutOwnFamily(fallback)))

/** 선언 하나의 색 — 계열은 모든 색 속성·변수에서(등락·보상·분류·시맨틱 상태 변수는 빼고), 옅은 면은 바탕과 배경/면 변수 정의에서 센다.
 *  분류 색 참조는 그림에 쓰면 세지 않고, 글자·버튼에 쓰면(chartInk) 정의를 따라 센다 */
const tallyColors = ({ prop, value, line, tally, chartInk = false, defs }: { prop: string; value: string; line: number; tally: Tally; chartInk?: boolean; defs?: Map<string, string> }) => {
  const chartColors = chartInk ? [...value.matchAll(CHART_REF)].flatMap(([, name, fallback]) => colorsIn(defs?.get(name) ?? fallback ?? chartTokenOf(name) ?? '')) : []
  const colors = [...colorsIn(value.replace(CHART_REF, ' ')), ...chartColors]
  if (colors.length === 0 || ART_VAR.test(prop)) return
  const hues = isOwnFamily(prop) ? [] : [...colorsIn(withoutOwnFamily(value)), ...chartColors]
  for (const color of hues) if (color.a >= 0.05 && isChromatic(color)) remember({ map: tally.hues, key: familyOf(color), line })
  const surfaceProp = /^background(-color|-image)?$/.test(prop) || (isSurfaceColorVar(prop) && !ACCENT_SOFT_VAR.test(prop))
  const surface = surfaceProp && !SOFT_SURFACE_REF.test(value.trim())
  if (surface && colors.some(isTint)) tally.tints.push(line)
}
/** 값마다 나온 줄을 모은다 — 요약 지적의 첫 줄과 관여 줄 전체(편집 후 훅용)를 함께 낸다 */
const remember = ({ map, key, line }: { map: Map<string, number[]>; key: string; line: number }) => {
  map.set(key, [...(map.get(key) ?? []), line])
}

/** 글자 규칙 하나에 크기·굵기를 더한다. 같은 선택자를 다시 적으면 뒤의 값이 이기되, 화면 폭 쿼리 안의 값은 바탕 값을 바꾸지 않는다 —
 *  React Native는 선언마다 블록이 나뉘고, 넓은 화면은 같은 글자를 다시 적을 뿐이라 선택자로 묶어야 한 번만 센다 */
const rememberType = ({ rules, key, line, narrowed = false, size, weight }: { rules: Map<string, TypeRule>; key: string; line: number; narrowed?: boolean; size?: number | null; weight?: number | null }) => {
  const known = rules.get(key)
  if (known && narrowed && !known.narrowed) return
  const base = known && known.narrowed === narrowed ? known : { line, size: null, weight: null, weightLine: null, narrowed }
  rules.set(key, { ...base, size: size ?? base.size, weight: weight ?? base.weight, weightLine: weight == null ? base.weightLine : line })
}

const checkTinyText = ({ px, line, push }: { px: number; line: number; push: Push }) => {
  if (px <= 0 || px >= MIN_TEXT_PX) return
  const severity: Severity = px < TINY_ERROR_PX ? 'error' : 'warn'
  push({
    line,
    rule: 'tiny-text',
    severity,
    message: severity === 'error' ? `글자 ${formatPx(px)} — 읽히지 않는다(하한 12px)` : `글자 ${formatPx(px)} — 하한 12px 바로 아래`,
    fix: '보조 글자도 12px(--text-caption) 이상. 자리가 모자라면 글자가 아니라 요소·열을 줄인다(P7)',
  })
}

/** 길이 → px. rem은 이번 묶음의 html 기준 크기로 환산한다(62.5% = 10px 같은 설정을 쓰는 사이트가 흔하다) */
const pxOf = ({ value, remBase }: { value: string; remBase: number }) => {
  const raw = unwrapVar(value).trim()
  return /^-?\d*\.?\d+rem$/i.test(raw) ? parseFloat(raw) * remBase : toPx(raw)
}

/** font-size 값(px·rem만 판정 — em·%는 부모 크기를 몰라 건너뛴다) */
const sizePx = ({ value, remBase }: { value: string; remBase: number }) => {
  const raw = unwrapVar(value)
  return /(px|rem)$/i.test(raw) ? pxOf({ value: raw, remBase }) : null
}

/** 큰 제목인지 볼 때의 크기 — clamp()는 가장 큰 값으로 본다(랜딩 히어로는 화면 폭을 따라 커진다) */
const titlePx = ({ value, remBase }: { value: string; remBase: number }) => {
  const clamp = value.trim().match(/^clamp\(([\s\S]+)\)$/i)?.[1]
  return sizePx({ value: clamp ? (splitTopLevel(clamp).at(-1) ?? '').trim() : value, remBase })
}

/** html·:root의 font-size — 없으면 브라우저 기본 16px */
const remBaseOf = (facts: BlockFacts[]) => {
  for (const fact of facts) {
    if (!splitTopLevel(fact.block.fullSelector).some((part) => /^(html|:root)$/i.test(part.trim()))) continue
    const size = fact.decls.find((d) => d.prop === 'font-size')?.value.trim()
    if (!size) continue
    if (/%$/.test(size)) return (16 * parseFloat(size)) / 100
    const px = toPx(size)
    if (px) return px
  }
  return 16
}

/* ---------------- 모바일 웹뷰 — 높이 단위·입력칸 확대 ---------------- */

const FULL_VIEWPORT = /^100vh(\s*!important)?$/i
const DYNAMIC_VIEWPORT = /\d(?:dvh|svh|lvh)\b/i
const HEIGHT_PROP = /^(?:min-|max-)?(?:height|block-size)$/

const viewportHeightFinding = (line: number): Omit<Finding, 'file'> => ({
  line,
  rule: 'viewport-height',
  severity: 'warn',
  message: '100vh — 모바일 브라우저·웹뷰에서는 주소창·도구 막대 높이까지 포함해 아래가 잘리거나 넘친다',
  fix: '100dvh(지금 보이는 높이)나 100svh(가장 작은 높이)로. 옛 브라우저용 100vh는 앞 줄에 남긴다(min-height: 100vh; min-height: 100dvh;)',
})

const inputZoomFinding = ({ line, px }: { line: number; px: number }): Omit<Finding, 'file'> => ({
  line,
  rule: 'input-zoom',
  severity: 'warn',
  message: `입력칸 글자 ${formatPx(px)} — iOS 사파리·웹뷰는 16px 미만 입력칸에 초점이 가면 화면을 확대한다`,
  fix: '입력칸 글자는 16px(--text-body) 이상. 작아 보이게 하려면 칸 높이·여백을 줄인다. maximum-scale=1로 확대를 막지 않는다',
})

// 글자를 받지 않는 입력(체크·라디오·슬라이더·파일·버튼)은 확대와 관계없다
const NON_TEXT_INPUT = /^(?:checkbox|radio|range|color|file|submit|button|reset|image|hidden)$/i
const NON_TEXT_INPUT_ATTR = /\[type\s*=\s*["']?(?:checkbox|radio|range|color|file|submit|button|reset|image|hidden)\b/i
const INPUT_CLASS = /(?:^|[-_])(?:input|textarea|textfield|text-field)$/i

/** 마우스·넓은 화면에서만 적용되는 묶음(@media (pointer: fine)·(hover: hover)·(min-width: 768px 이상)) — 터치 기기의 확대와 관계없다 */
const isDesktopOnly = (selector: string) =>
  [...selector.matchAll(/@media[^{]*/gi)].some(([group]) => /pointer\s*:\s*fine|hover\s*:\s*hover/i.test(group) || Number(group.match(/min-width\s*:\s*(\d+)px/i)?.[1] ?? 0) >= 768)

/** 선택자가 글자 입력칸 자체를 가리키는가 — input·textarea·select 태그, 이름이 input·textarea로 끝나는 클래스. placeholder는 확대와 관계없다 */
const isInputSelector = (selector: string) => {
  const lastToken = selector.replace(/\s*([>+~])\s*/g, ' $1 ').trim().split(/\s+/).pop() ?? ''
  if (NON_TEXT_INPUT_ATTR.test(lastToken) || /::?(?:-webkit-input-)?placeholder/i.test(lastToken)) return false
  const { last } = anatomyOf(selector)
  return (last.tag != null && /^(?:input|textarea|select)$/.test(last.tag)) || last.classes.some((c) => INPUT_CLASS.test(c))
}

// 아이콘 글꼴의 font-size는 글자가 아니라 아이콘 크기다 — 작은 글자·글자 크기 종류에서 뺀다
const ICON_SELECTOR = /icon|glyph|(?:^|[\s.#>+~])fa(?:-|$|[\s.:#[])|material-(?:symbols|icons)|(?:^|[\s.])(?:bi|ri)-/i

/** CSS 부분 → 블록별 선언. @keyframes 안은 모션의 일이라 뺀다 */
const blocksFor = (css: string): Block[] =>
  cssBlocks(css)
    .filter((block) => !/@keyframes/i.test(block.selector) && !/@keyframes/i.test(block.fullSelector))
    .map((block) => ({ block, decls: declarationsOf({ body: block.ownBody, line: block.line }) }))

/** 글자 크기·굵기 토큰 이름 → 값(--text-body → 16px, --weight-medium → 500). 토큰이 아니면 null */
const typeTokenOf = (name: string): string | null => {
  const text = name.match(/^--text-(\w+)$/)?.[1]
  if (text != null && text in TEXT) return `${TEXT[text as keyof typeof TEXT]}px`
  const weight = name.match(/^--weight-(\w+)$/)?.[1]
  if (weight != null && weight in WEIGHT) return String(WEIGHT[weight as keyof typeof WEIGHT])
  return null
}

/**
 * 글자 크기·굵기 값의 변수 사슬 → 값. 같은 블록에서 정의한 변수가 가장 앞서고, 없으면 var(--x, 대체값)은 대체값,
 * 대체값 없는 var(--x)는 파일에서 한 가지 값으로만 정의한 변수 → 토큰 이름 순으로 푼다. 끝내 모르면 null — 종류로 세지 않는다.
 * 부품을 한 파일에 이어 붙이면 --_size 같은 내부 변수가 블록마다 다른 값으로 정의된다 — 파일 전체에서 한 값을 고르면 엉뚱한 크기를 센다
 */
const resolveTypeValue = ({ value, own, locals, depth = 0 }: { value: string; own: Map<string, string>; locals: Map<string, string | null>; depth?: number }): string | null => {
  const reference = value.trim().match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]+))?\)$/)
  if (!reference) return value.trim()
  // 서로를 가리키는 변수는 끝나지 않는다 — 부품의 사슬은 세 겹이 가장 깊다
  if (depth > 8) return null
  const [, name, fallback] = reference
  const defined = own.get(name) ?? (fallback == null ? locals.get(name) : null)
  if (defined != null) return resolveTypeValue({ value: defined, own: new Map(), locals, depth: depth + 1 })
  return fallback == null ? typeTokenOf(name) : resolveTypeValue({ value: fallback, own, locals, depth: depth + 1 })
}

const auditCssFacts = ({ facts, boxRules, isFloating, tally, push, remBase }: { facts: BlockFacts[]; boxRules: BoxRules; isFloating: (compound: Compound) => boolean; tally: Tally; push: Push; remBase: number }) => {
  // 글자 크기·굵기용 — 파일 안에서 다른 값으로 두 번 이상 정의한 변수는 null(어느 값인지 블록마다 다르다)
  const typeLocals = new Map<string, string | null>()
  for (const fact of facts) {
    for (const d of fact.decls.filter((decl) => decl.prop.startsWith('--'))) {
      const value = unwrapVar(d.value)
      typeLocals.set(d.prop, typeLocals.has(d.prop) && typeLocals.get(d.prop) !== value ? null : value)
    }
  }
  // 획이 가는 글꼴(SUIT)의 보정 — 서비스의 꼴이 굵기 토큰을 한 단계씩 올렸으면(500 → 600, 600 → 700) 원래 단계로 센다. 화면에 보이는 굵기가 그 단계다
  if (typeLocals.get('--weight-medium') === '600' && typeLocals.get('--weight-semibold') === '700') {
    for (const step of Object.keys(WEIGHT)) typeLocals.delete(`--weight-${step}`)
  }
  const defs = customPropsOf(facts)
  const typeKeyOf = (block: CssBlock) => block.fullSelector.replace(/\s+/g, ' ').trim()
  // 선택자마다 적은 글자 크기 — 굵기만 다시 적은 블록(넓은 화면 쿼리, React Native의 선언마다 나뉜 블록)의 크기를 여기서 찾는다
  const sizeOfSelector = new Map<string, string>()
  for (const { block, decls } of facts) {
    const size = decls.filter((d) => d.prop === 'font-size').at(-1)?.value
    if (size != null && !sizeOfSelector.has(typeKeyOf(block))) sizeOfSelector.set(typeKeyOf(block), size)
  }
  for (const fact of facts) {
    const { block, decls } = fact
    const hidden = isVisuallyHidden(fact)
    const icon = ICON_SELECTOR.test(block.fullSelector)
    const input = !isDesktopOnly(block.selector) && splitTopLevel(block.fullSelector).some(isInputSelector)
    // 콘텐츠 그림 — 장면을 그리는 색·그라데이션·퍼센트 반경은 사진의 픽셀과 같다
    const art = splitTopLevel(block.fullSelector).every(isArtSelector)
    // 같은 블록에 dvh·svh 짝이 있으면 100vh는 옛 브라우저용 대비 값이다
    const dynamicHeights = new Set(decls.filter((d) => DYNAMIC_VIEWPORT.test(d.value)).map((d) => d.prop))
    // 사진으로 채운 글자(url만 있고 그라데이션이 없음)는 그라데이션 글자가 아니다
    const fills = decls.filter((d) => /^background(-image)?$/.test(d.prop)).map((d) => d.value).join(' ')
    let clipReported = /url\(/i.test(fills) && !GRADIENT.test(fills)
    let backdropCounted = false
    const mark = markShapeOf(fact)
    const own = new Map(decls.filter((d) => d.prop.startsWith('--')).map((d) => [d.prop, d.value] as const))
    const typeRule = { rules: tally.typeRules, key: typeKeyOf(block), narrowed: /@(?:media|container)\b/i.test(block.selector) }
    const ownSize = decls.filter((d) => d.prop === 'font-size').at(-1)?.value ?? sizeOfSelector.get(typeRule.key)
    const resolvedSize = ownSize == null ? null : resolveTypeValue({ value: ownSize, own, locals: typeLocals })
    const blockSize = resolvedSize == null ? null : titlePx({ value: resolvedSize, remBase })
    const { last } = anatomyOf(splitTopLevel(block.fullSelector)[0] ?? '')
    const inkOf = { tag: last.tag, words: last.classes.flatMap(wordsOf), paintsShape: /::?(?:before|after|marker)\b/i.test(block.fullSelector) || decls.some((d) => /^(?:background(?:-color)?|fill|stroke)$/.test(d.prop) && /currentcolor/i.test(d.value)) }

    for (const { prop, value, line } of decls) {
      if (prop === 'font-size') {
        if (icon) continue
        const px = sizePx({ value, remBase })
        if (px != null && !hidden) checkTinyText({ px, line, push })
        if (px != null && input && px < INPUT_ZOOM_PX) push(inputZoomFinding({ line, px }))
        const resolved = resolveTypeValue({ value, own, locals: typeLocals })
        if (resolved != null && !RESET_VALUES.test(resolved) && resolved !== '0') {
          remember({ map: tally.sizes, key: isParentEm(resolved) ? resolved.trim().toLowerCase() : lengthKey(resolved), line })
          if (!hidden) rememberType({ ...typeRule, line, size: titlePx({ value: resolved, remBase }) ?? 0 })
        }
      } else if (prop === 'font') {
        const size = value.match(/(?:^|\s)(\d*\.?\d+(?:px|rem))(?=\s*\/|\s)/i)?.[1]
        if (size && !icon) {
          const px = pxOf({ value: size, remBase })
          if (px != null && !hidden) checkTinyText({ px, line, push })
          if (px != null && input && px < INPUT_ZOOM_PX) push(inputZoomFinding({ line, px }))
          remember({ map: tally.sizes, key: lengthKey(size), line })
          const weight = value.slice(0, value.indexOf(size)).match(/(?:^|\s)(bold|normal|[1-9]\d{1,2})(?=\s|$)/i)?.[1]?.toLowerCase()
          if (!hidden) rememberType({ ...typeRule, line, size: px, weight: weight == null ? 400 : (WEIGHT_NAMES[weight] ?? Number(weight)) })
        }
      } else if (HEIGHT_PROP.test(prop) && FULL_VIEWPORT.test(value.trim())) {
        if (!dynamicHeights.has(prop)) push(viewportHeightFinding(line))
      } else if (prop === 'font-weight' && !/@font-face\b/i.test(block.selector)) {
        // 글꼴 파일이 담은 굵기(@font-face의 45 920)는 화면에 쓴 굵기가 아니다
        const raw = resolveTypeValue({ value, own, locals: typeLocals })?.toLowerCase()
        if (raw != null && !RESET_VALUES.test(raw) && !/^(bolder|lighter)$/.test(raw)) {
          const weight = WEIGHT_NAMES[raw] ?? Number(raw)
          if (!isDisplayTitle({ size: blockSize, weight })) remember({ map: tally.weights, key: String(WEIGHT_NAMES[raw] ?? raw), line })
          if (!hidden && !icon && Number.isFinite(weight)) rememberType({ ...typeRule, line, weight })
        }
      } else if (/^(margin|padding)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$|^(row-|column-)?gap$/.test(prop)) {
        for (const part of splitValues(value)) {
          const px = pxOf({ value: part, remBase })
          if (px != null && !isOnGrid(px)) tally.offScale.push({ line, px })
        }
      } else if (prop === 'text-align' && /^center$/i.test(value.trim())) {
        if (splitTopLevel(block.fullSelector).some(isParagraphSelector)) {
          push({ line, rule: 'centered-text-block', severity: 'warn', message: '문단을 가운데 정렬 — 줄마다 시작점이 달라 읽기 어렵다', fix: '문단은 왼쪽 정렬(text-align: start). 가운데는 짧은 한 줄(빈 상태 안내 등)만 (P6)' })
        }
      } else if ((prop === 'background-clip' || prop === '-webkit-background-clip') && /^text$/i.test(value.trim())) {
        if (!clipReported) push({ line, rule: 'gradient-text', severity: 'warn', message: '그라데이션 글자 — 강조가 아니라 장식으로 읽힌다', fix: '단색 글자에 크기·굵기로 위계를 준다. 강조색은 주 버튼 한 곳에 (P3)' })
        clipReported = true
      } else if (prop === 'object-fit' && /^fill$/i.test(value.trim())) {
        push({ line, rule: 'image-distort', severity: 'warn', message: 'object-fit: fill — 사진이 틀에 맞춰 늘어난다', fix: 'aspect-ratio로 틀을 정하고 object-fit: cover로 잘라 채운다 (P9)' })
      }

      if (art) continue
      // 강한 효과 — 장식 그라데이션·유리·큰 그림자
      if (/^(background|background-image|border-image)$/.test(prop) && GRADIENT.test(value) && hasChromaticColor(value)) tally.effects.push(line)
      // blur(0)은 유리가 되기 전의 시작 상태(전이용)라 세지 않는다
      if ((prop === 'backdrop-filter' || prop === '-webkit-backdrop-filter') && !/^(none|blur\(\s*0(px|rem|em)?\s*\))$/i.test(value.trim()) && !backdropCounted) {
        tally.effects.push(line)
        backdropCounted = true
      }
      if (prop === 'box-shadow' && isLargeShadow(value)) tally.effects.push(line)
      // 층 — 색이 든 번지는 그림자와 그림자 값의 종류. 그림자 변수 정의(--shadow-*)도 단계 하나다
      if (prop === 'box-shadow' || SHADOW_VAR.test(prop)) {
        if (shadowLayersOf(value).some(isGlowLayer)) push(glowFinding(line))
        const key = shadowKeyOf(value)
        if (key != null) remember({ map: tally.shadows, key, line })
      } else if (prop === 'filter' || prop === '-webkit-filter') {
        if ([...value.matchAll(DROP_SHADOW)].some((match) => shadowLayersOf(match[1]).some(isGlowLayer))) push(glowFinding(line))
      }
      tallyColors({ prop, value, line, tally, defs, chartInk: isChartInk({ prop, ...inkOf }) })
    }

    // 알약·원(반경이 높이의 절반 이상)은 '완전 둥근 것'이다 — 높이 36의 반경 18, 배지 24의 반경 12
    if (!art && !mark.pill) {
      for (const { line, parts } of fact.radii) {
        for (const { raw, capped } of parts) {
          // 토큰을 누르거나 뺀 값(min(var(--radius-media), 12px)·calc())은 파생값이라 종류로 세지 않는다
          if (capped || /calc\(/.test(raw)) continue
          if (raw === '0' || raw === '50%' || raw === '100%' || /^(inherit|initial|unset|revert|revert-layer)$/.test(raw) || /full|pill|round|circle/.test(raw)) continue
          const px = toPx(raw)
          if (px != null && (px === 0 || px >= PILL_PX)) continue
          if (px != null && px <= BAR_RADIUS_PX && (mark.thin || inkOf.words.some((word) => BAR_WORD.test(word)))) continue
          remember({ map: tally.radii, key: lengthKey(raw), line })
        }
      }
    }

    // 상자 안 상자 — 이 블록이 상자이고, 선택자의 조상 중에 상자가 있다
    if (fact.isBox && !isFloatingBlock(fact)) {
      const nested = splitTopLevel(block.fullSelector).flatMap(expandSelector).some((selector) => {
        const { last, above } = boxRuleOf({ selector })
        if (isExcludedCompound(last) || isFloating(last) || above.some(isControlCompound)) return false
        return above.some((node, i) => boxRulesAt({ place: { node, above: above.slice(i + 1) }, rules: boxRules }).length > 0)
      })
      if (nested) push({ line: block.line, rule: 'nested-card', severity: 'warn', message: '상자 안에 상자 — 테두리·배경·그림자가 있는 상자 안에 같은 상자가 또 있다', fix: '안쪽 상자를 걷어 내고 간격·얇은 선·정렬로 나눈다. 카드는 독립 단위에 한 겹만 (P5)' })
    }
  }
}

type Element = Compound & { name: string; line: number; isBox: boolean; isControl: boolean; align: 'center' | 'start' | null; centerReported: boolean; picture: 'img' | 'hidden' | null }

/** 그림으로 표시한 영역 — role="img"(설명 하나로 읽히는 제품 화면 그림)와 aria-hidden="true"(장식). 그 안은 페이지 구조가 아니다 */
const pictureOf = (attrs: string): 'img' | 'hidden' | null => {
  if (/(?:^|\s)role\s*=\s*(?:"img"|'img'|\{\s*["']img["']\s*\})/.test(attrs)) return 'img'
  if (/(?:^|\s)aria-hidden\s*=\s*(?:"true"|'true'|\{\s*true\s*\})/.test(attrs)) return 'hidden'
  return null
}
const INTERACTIVE_TAG = /^(?:button|input|select|textarea)$/
const INTERACTIVE_ROLE = /(?:^|\s)role\s*=\s*["'](?:button|link|checkbox|switch|tab|menuitem|radio|slider)["']/
/** 키보드가 닿는 컨트롤인가 — tabindex="-1"이면 닿지 않는다 */
const isInteractive = ({ name, attrs }: { name: string; attrs: string }) => {
  const lower = name.toLowerCase()
  const focusable = INTERACTIVE_TAG.test(lower) || (lower === 'a' && /(?:^|\s)href\s*=/.test(attrs)) || INTERACTIVE_ROLE.test(attrs) || /(?:^|\s)tabindex\s*=\s*["']?\{?\s*(?:0|[1-9]\d*)\b/.test(attrs)
  return focusable && !/(?:^|\s)tabindex\s*=\s*["']?\{?\s*-1\b/.test(attrs)
}

/** 누르거나 고르거나 적는 역할 */
const CONTROL_ROLE = /(?:^|\s)role\s*=\s*["'](?:button|link|checkbox|switch|tab|menuitem(?:checkbox|radio)?|radio|option|slider|spinbutton|combobox|textbox|searchbox|treeitem|gridcell)["']/
/** 이 안의 면은 조작의 부속이다 — 링크(a)는 카드 전체를 감싸는 일이 많아 넣지 않는다 */
const CONTROL_TAG = /^(?:button|label|select|option|summary)$/
const isControlCompound = ({ tag }: Compound) => tag != null && CONTROL_TAG.test(tag)

const FIELD_NAME = /^(?:input|select|textarea)$|(?:Input|Select|Textarea|TextField|Combobox|Picker)$/
const HIDDEN_INPUT = /(?:^|\s)type\s*=\s*["'{\s]*hidden\b/
/** 입력칸 묶음에는 없고 카드에는 있는 것 — 제목·목록·표·사진·구역 */
const CARD_CONTENT = /^(?:h[1-6]|ul|ol|dl|table|img|picture|video|article|section)$|(?:Card|List|Table|Image|Photo|Title|Heading)$/
const MAX_FIELD_TAGS = 120

/** 입력칸을 감싼 테두리인가 — 안에 입력칸이 있고 카드의 내용은 없다. 돋보기와 입력칸을 묶은 검색칸, 줄로 나눈 입력칸 묶음 */
const isFieldShell = ({ tags, index }: { tags: Tag[]; index: number }) => {
  const { name, selfClosing } = tags[index]
  if (selfClosing) return false
  let depth = 0
  let fields = 0
  for (const tag of tags.slice(index + 1, index + 1 + MAX_FIELD_TAGS)) {
    if (tag.name === name && tag.closing) {
      if (depth === 0) return fields > 0
      depth -= 1
    } else if (!tag.closing) {
      if (tag.name === name && !tag.selfClosing) depth += 1
      if (CARD_CONTENT.test(tag.name)) return false
      if (FIELD_NAME.test(tag.name) && !HIDDEN_INPUT.test(tag.attrs)) fields += 1
    }
  }
  return false
}

/** 안이 빈 요소 — 그래프 막대나 장식 모양이다. id가 있으면 스크립트가 내용을 채우는 자리일 수 있다 */
const isBareShape = ({ markup, tags, index }: { markup: string; tags: Tag[]; index: number }) => {
  const tag = tags[index]
  const next = tags[index + 1]
  return !/^[A-Z]/.test(tag.name) && !/(?:^|\s)id\s*=/.test(tag.attrs) && (tag.selfClosing || (next?.closing === true && next.name === tag.name && markup.slice(tag.end, next.start).trim() === ''))
}

const auditMarkup = ({ markup, boxRules, isFloating, tally, push, remBase, radiusVars }: { markup: string; boxRules: BoxRules; isFloating: (compound: Compound) => boolean; tally: Tally; push: Push; remBase: number; radiusVars: RadiusVars }) => {
  const stack: Element[] = []
  const tags = scanTags(markup)
  const opened = tags.filter((tag) => !tag.closing)
  const known = { classes: new Set(opened.flatMap((tag) => classTokensOf(tag.attrs))), tags: new Set(opened.map((tag) => tag.name)) }
  for (const [index, tag] of tags.entries()) {
    if (tag.closing) {
      // 같은 이름의 가장 가까운 열린 태그까지 닫는다 — 닫히지 않은 것(제네릭 <T> 등)은 함께 버린다
      const from = stack.map((el) => el.name).lastIndexOf(tag.name)
      if (from >= 0) stack.length = from
      continue
    }
    const line = lineOf(markup, tag.start)
    const tokens = classTokensOf(tag.attrs)
    const bases = tokens.map(baseOf)
    const plain = tokens.filter((token) => !token.includes(':')).map((token) => token.replace(/^!/, ''))
    const style = attrValue({ attrs: tag.attrs, name: /(?:^|\s)style\s*=\s*/ }) ?? ''
    const isJsxStyle = /^\s*\{/.test(style)
    const lowerTag = tag.name.toLowerCase()

    // 확대를 막는 viewport — 글자를 키워 읽어야 하는 사람이 읽을 수 없다(WCAG 1.4.4)
    if (lowerTag === 'meta' && /^viewport$/i.test(attrValue({ attrs: tag.attrs, name: /(?:^|\s)name\s*=\s*/ }) ?? '')) {
      const content = attrValue({ attrs: tag.attrs, name: /(?:^|\s)content\s*=\s*/ }) ?? ''
      if (/user-scalable\s*=\s*(?:no|0)\b/i.test(content) || /maximum-scale\s*=\s*(?:0?\.\d+|1(?:\.0+)?)(?![\d.])/i.test(content)) {
        push({ line, rule: 'zoom-disabled', severity: 'warn', message: '확대를 막은 viewport(user-scalable=no·maximum-scale=1) — 글자를 키워야 읽을 수 있는 사람이 읽지 못한다', fix: 'width=device-width, initial-scale=1, viewport-fit=cover만 둔다. 입력칸 확대가 문제면 입력칸 글자를 16px 이상으로 (WCAG 1.4.4)' })
      }
    }
    const isTextInput = /^(?:input|textarea|select)$/.test(lowerTag) && !NON_TEXT_INPUT.test(attrValue({ attrs: tag.attrs, name: /(?:^|\s)type\s*=\s*/ }) ?? '')

    // 높이 — h-screen(100vh)은 dvh·svh 짝이 같은 요소에 없으면 알린다
    if (plain.some((c) => /^(?:min-|max-)?h-screen$/.test(c)) && !bases.some((b) => /^(?:min-|max-)?h-(?:dvh|svh|lvh)$/.test(b))) push(viewportHeightFinding(line))
    // 입력칸 글자 — 접두사 없는 크기 클래스만(md:text-base 같은 넓은 화면 값은 모바일 확대와 관계없다)
    if (isTextInput) {
      const sizes = plain.map((c) => {
        const arbitrary = c.match(/^text-\[([^\]]+)\]$/)
        if (arbitrary) return twArbitraryPx(arbitrary[1])
        return /^text-(xs|sm|base|lg|[2-9]?xl)$/.test(c) ? TW_SIZE[c.slice(5)] : null
      })
      const px = sizes.filter((size): size is number => size != null).at(-1)
      if (px != null && px < INPUT_ZOOM_PX) push(inputZoomFinding({ line, px }))
    }

    // 글자 규칙 — 접두사 없는 크기·굵기 클래스가 있는 요소 하나가 규칙 하나다(md:text-xl은 같은 글자를 다시 적은 것)
    const twSizes = plain.map((c) => (/^text-\[/.test(c) ? twArbitraryPx(c.slice(6, -1)) : /^text-(xs|sm|base|lg|[2-9]?xl)$/.test(c) ? TW_SIZE[c.slice(5)] : null)).filter((size): size is number => size != null)
    const twWeights = plain.map((c) => WEIGHT_NAMES[c.match(/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/)?.[1] ?? '']).filter((weight): weight is number => weight != null)
    if (twSizes.length > 0 || twWeights.length > 0) rememberType({ rules: tally.typeRules, key: `<${tag.start}>`, line, size: twSizes.at(-1), weight: twWeights.at(-1) })

    // 글자 크기
    for (const base of bases) {
      const arbitrary = base.match(/^text-\[([^\]]+)\]$/)
      if (arbitrary) {
        const px = twArbitraryPx(arbitrary[1])
        if (px != null) {
          checkTinyText({ px, line, push })
          remember({ map: tally.sizes, key: `${+px.toFixed(2)}px`, line })
        }
      } else if (/^text-(xs|sm|base|lg|[2-9]?xl)$/.test(base)) remember({ map: tally.sizes, key: `${TW_SIZE[base.slice(5)]}px`, line })
      const weight = base.match(/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/)
      if (weight && !isDisplayTitle({ size: twSizes.at(-1) ?? null, weight: WEIGHT_NAMES[weight[1]] })) remember({ map: tally.weights, key: String(WEIGHT_NAMES[weight[1]]), line })
      const radius = base.match(/^rounded(?:-(?:t|r|b|l|tl|tr|br|bl|s|e|ss|se|es|ee))?(?:-(xs|sm|md|lg|xl|2xl|3xl|\[[^\]]+\]))?$/)
      if (radius && twIsRounded(base)) {
        const size = radius[1] ?? ''
        const px = size.startsWith('[') ? twArbitraryPx(size.slice(1, -1)) : TW_RADIUS[size]
        if (px != null && px > 0 && px < 999) remember({ map: tally.radii, key: `${+px.toFixed(2)}px`, line })
      }
      const space = base.match(/^-?(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy])-(\d+(?:\.\d+)?|px|\[[^\]]+\])$/)
      if (space) {
        const raw = space[1]
        const px = raw === 'px' ? 1 : raw.startsWith('[') ? twArbitraryPx(raw.slice(1, -1)) : Number(raw) * 4
        if (px != null && !isOnGrid(px)) tally.offScale.push({ line, px })
      }
      if (/^bg-(gradient-to-|linear-|radial|conic)/.test(base) || (/^backdrop-blur(-|$)/.test(base) && base !== 'backdrop-blur-none') || /^(drop-)?shadow-(lg|xl|2xl)$/.test(base)) tally.effects.push(line)
      if (base === 'bg-clip-text') push({ line, rule: 'gradient-text', severity: 'warn', message: '그라데이션 글자 — 강조가 아니라 장식으로 읽힌다', fix: '단색 글자에 크기·굵기로 위계를 준다. 강조색은 주 버튼 한 곳에 (P3)' })
      // 색 그림자 — shadow-blue-500/50, shadow-[0_4px_14px_rgba(37,99,235,0.4)]
      const twShadowHue = base.match(/^shadow-([a-z]+)-\d{2,3}(?:\/\d+)?$/)
      const twShadowValue = base.match(/^shadow-\[([^\]]+)\]$/)
      if ((twShadowHue && TW_HUES[twShadowHue[1]]) || (twShadowValue && shadowLayersOf(twShadowValue[1].replace(/_/g, ' ')).some(isGlowLayer))) push(glowFinding(line))
      const twColor = base.match(TW_COLOR)
      if (twColor && TW_HUES[twColor[2]]) {
        remember({ map: tally.hues, key: TW_HUES[twColor[2]], line })
        if (twColor[1] === 'bg' && Number(twColor[3]) <= 200) tally.tints.push(line)
      }
      const twArbitraryColor = base.match(/^(bg|text|border|fill|stroke)-\[(#[0-9a-fA-F]{3,8}|rgba?\([^\]]*\)|hsla?\([^\]]*\))\]$/)
      if (twArbitraryColor) tallyColors({ prop: twArbitraryColor[1] === 'bg' ? 'background' : 'color', value: twArbitraryColor[2].replace(/_/g, ' '), line, tally })
      if (base === 'object-fill') push({ line, rule: 'image-distort', severity: 'warn', message: 'object-fill — 사진이 틀에 맞춰 늘어난다', fix: 'aspect-ratio로 틀을 정하고 object-cover로 잘라 채운다 (P9)' })
    }

    // 인라인 스타일 — JSX 객체({{ fontSize: 9 }})와 HTML 문자열(style="font-size: 10px")
    let inlineAlign: 'center' | 'start' | null = null
    const inlineInk = { tag: lowerTag, words: [...plain, tag.name].flatMap(wordsOf), paintsShape: false }
    if (isJsxStyle) {
      const size = style.match(/fontSize\s*:\s*(?:(\d*\.?\d+)(?![\w.])|(["'])(\d*\.?\d+(?:px|rem))\2)/)
      if (size) {
        const px = size[1] != null ? Number(size[1]) : toPx(size[3])
        if (px != null) checkTinyText({ px, line, push })
        if (px != null && isTextInput && px < INPUT_ZOOM_PX) push(inputZoomFinding({ line, px }))
      }
      if (/(?:height|minHeight|maxHeight)\s*:\s*(["'])100vh\1/.test(style) && !/\d(?:dvh|svh|lvh)/.test(style)) push(viewportHeightFinding(line))
      for (const match of style.matchAll(/(background(?:Color)?|color|borderColor)\s*:\s*(["'])([^"']+)\2/g)) tallyColors({ prop: match[1].startsWith('background') ? 'background' : 'color', value: match[3], line, tally, chartInk: match[1] !== 'borderColor' && isChartInk({ prop: match[1].startsWith('background') ? 'background' : 'color', ...inlineInk }) })
      const align = style.match(/textAlign\s*:\s*(["'])(\w+)\1/)?.[2]
      if (align) inlineAlign = align === 'center' ? 'center' : 'start'
    } else if (style) {
      for (const { prop, value } of declarationsOf({ body: style, line })) {
        tallyColors({ prop, value, line, tally, chartInk: isChartInk({ prop, ...inlineInk }) })
        if (prop === 'font-size') {
          const px = sizePx({ value, remBase })
          if (px != null) checkTinyText({ px, line, push })
          if (px != null && isTextInput && px < INPUT_ZOOM_PX) push(inputZoomFinding({ line, px }))
        }
        if (HEIGHT_PROP.test(prop) && FULL_VIEWPORT.test(value.trim()) && !/\d(?:dvh|svh|lvh)/.test(style)) push(viewportHeightFinding(line))
        if (prop === 'text-align') inlineAlign = /center/i.test(value) ? 'center' : 'start'
      }
    }

    // 상자 판정 — Tailwind 조합, 같은 묶음 CSS가 상자로 정의한 클래스, 카드 이름
    const name = tag.name
    const lowerName = name.toLowerCase()
    const excluded = EXCLUDED_NAME.test(name) || plain.some((c) => EXCLUDED_CLASS.test(c) || ART_CLASS.test(c))
    // 높이 28 이하(h-7까지)의 둥근 면은 꼬리표·배지다 — 카드가 아니다
    const twSmall = plain.some((c) => {
      const h = c.match(/^h-(\d+(?:\.\d+)?|\[[^\]]+\])$/)?.[1]
      const px = h == null ? null : h.startsWith('[') ? twArbitraryPx(h.slice(1, -1)) : Number(h) * 4
      return px != null && px > 0 && px <= SMALL_MARK_PX
    })
    // 글자 옆에 놓이는 얇은 칩(inline-flex·py-1.5)과 낮은 누르는 칸(h-11·cursor-pointer)
    const twStep = (pattern: RegExp) => plain.map((c) => c.match(pattern)?.[1]).filter((n) => n != null).map(Number).at(-1) ?? null
    const twPad = twStep(/^py-(\d+(?:\.\d+)?)$/) ?? twStep(/^p-(\d+(?:\.\d+)?)$/)
    const twControl = (plain.some((c) => /^inline-(?:flex|block|grid)$/.test(c)) && twPad != null && twPad * 4 <= CHIP_PADDING_PX) || (plain.includes('cursor-pointer') && (twStep(/^h-(\d+(?:\.\d+)?)$/) ?? Infinity) * 4 <= CONTROL_HEIGHT_PX)
    const twBox = !twSmall && !twControl && plain.some((base) => twIsBoxCorner({ base, vars: radiusVars })) && plain.some((c) => twIsBordered(c) || twIsShadowed(c) || twIsFilled(c))
    const node: Compound = { tag: name, classes: plain }
    const boxedBy = boxRulesAt({ place: { node, above: [...stack].reverse() }, rules: boxRules, known })
    const namedCard = CARD_COMPONENT.test(name) || plain.some((c) => CARD_CLASS.test(c))
    const isControl = CONTROL_TAG.test(name) || CONTROL_ROLE.test(tag.attrs)
    const isBox = !excluded && !isControl && (twBox || boxedBy.length > 0 || namedCard)

    // 그림 안(제품 화면을 본뜬 그림)은 상자가 겹쳐도 페이지 구조가 아니다. 그 안의 컨트롤은 접근성 오류다
    const ownPicture = pictureOf(tag.attrs)
    const inherited = [...stack].reverse().find((el) => el.picture)?.picture ?? null
    const picture = ownPicture ?? inherited
    if (inherited && isInteractive({ name, attrs: tag.attrs })) {
      const where = inherited === 'img' ? '그림(role="img")' : '숨긴 영역(aria-hidden="true")'
      push({ line, rule: 'interactive-in-picture', severity: 'error', message: `${where} 안에 키보드가 닿는 컨트롤(<${name}>) — 스크린 리더는 그림을 설명 한 줄로 읽는데 Tab은 안의 컨트롤에 닿는다(axe nested-interactive·aria-hidden-focus)`, fix: '제품 화면 그림 안의 버튼·링크·입력칸은 모양만 같은 span·div로 그린다. 실제로 누르게 할 거면 role="img"·aria-hidden을 빼고 진짜 UI로 둔다 (screen-conventions.md 랜딩)' })
    }

    // 위에 뜬 것(절대·고정 위치, 창)은 안에 든 상자가 아니라 다른 층이다. 뜬 것 안의 상자는 그것을 바깥 상자로 센다
    const floats = lowerName === 'dialog' || plain.some((c) => c === 'absolute' || c === 'fixed') || /position\s*:\s*["']?(?:absolute|fixed)/.test(style) || isFloating(node) || (boxedBy.length > 0 && boxedBy.every((rule) => rule.floating))
    if (isBox && !picture && !floats) {
      const outer = [...stack].reverse().find((el) => el.isBox && !el.picture)
      if (outer && !stack.some((el) => el.isControl) && (namedCard || (!isFieldShell({ tags, index }) && !isBareShape({ markup, tags, index })))) push({ line, rule: 'nested-card', severity: 'warn', message: `상자 안에 상자 — 바깥 상자(${outer.line}줄) 안에 테두리·배경·그림자가 있는 상자가 또 있다`, fix: '안쪽 상자를 걷어 내고 간격·얇은 선·정렬로 나눈다. 카드는 독립 단위에 한 겹만 (P5)' })
    }

    // 정렬 — text-center는 자식에게 이어진다. 가운데 정렬 안의 긴 문단을 잡는다
    const classAlign = plain.includes('text-center') ? 'center' : plain.some((c) => /^text-(left|start|right|end|justify)$/.test(c)) ? 'start' : null
    const element: Element = { ...node, name, line, isBox, isControl, align: inlineAlign ?? classAlign, centerReported: false, picture }
    if (lowerName === 'p') {
      const source = [element, ...[...stack].reverse()].find((el) => el.align != null)
      if (source?.align === 'center' && !source.centerReported) {
        // 글자로 적힌 부분만 센다 — {설명} 같은 식은 길이를 몰라 판정하지 않는다(짧은 상태 문구일 때가 많다)
        const close = markup.indexOf('</p', tag.end)
        const content = markup.slice(tag.end, close < 0 ? tag.end : close)
        const text = content.replace(/\{[^{}]*\}/g, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
        if ([...text].length >= LONG_TEXT_CHARS) {
          push({ line, rule: 'centered-text-block', severity: 'warn', message: '여러 줄 문단을 가운데 정렬 — 줄마다 시작점이 달라 읽기 어렵다', fix: '문단은 왼쪽 정렬(text-left·text-align: start). 가운데는 짧은 한 줄(빈 상태 안내 등)만 (P6)' })
          source.centerReported = true
        }
      }
    }

    if (!tag.selfClosing) stack.push(element)
  }
}

/* ---------------- 세로로 쌓인 아이콘 버튼 ---------------- */

/** CSS 블록마다 마지막 요소의 display·position — 마크업 요소에 어떤 표시 방식이 걸릴 수 있는지 짐작한다 */
type DisplayRule = { compound: Compound; display: string | null; position: string | null }

const collectDisplayRules = (factsByFile: BlockFacts[][]): DisplayRule[] =>
  factsByFile.flat().flatMap(({ block, decls }) => {
    const last = (prop: string) => decls.filter((d) => d.prop === prop).at(-1)?.value.trim().toLowerCase() ?? null
    const display = last('display')
    const position = last('position')
    if (!display && !position) return []
    return splitTopLevel(block.fullSelector).map((selector) => ({ compound: anatomyOf(selector).last, display, position }))
  })

type MarkupNode = { name: string; classes: string[]; attrs: string; line: number; iconOnly: boolean; kids: MarkupNode[] }

const BLOCK_DISPLAY = /^(block|flex|grid|table|flow-root|list-item)$/
const ROW_DISPLAY = /^(flex|grid|inline-flex|inline-grid|contents)$/
const TW_BLOCK = /^(block|flex|grid|table|flow-root)$/
const TW_ROW = /^(flex|grid|inline-flex|inline-grid|contents)$/

/** 선택자의 마지막 요소가 이 요소에 걸릴 수 있는가 — id·속성 선택자처럼 모르는 것은 걸린다고 본다(놓치는 쪽으로) */
const mayMatch = ({ compound, node }: { compound: Compound; node: MarkupNode }) =>
  (compound.tag == null || compound.tag === node.name.toLowerCase()) && compound.classes.every((c) => node.classes.includes(c))

/** 버튼이 블록처럼 줄을 차지하는가 — 명시한 display가 grid·flex·block일 때만. 기본(inline-block)이나 inline-*·absolute는 아니다 */
const isBlockButton = ({ node, rules }: { node: MarkupNode; rules: DisplayRule[] }) => {
  const plain = node.classes.filter((c) => !c.includes(':'))
  if (plain.some((c) => /^(absolute|fixed|hidden|inline-flex|inline-grid|inline-block|inline)$/.test(c))) return false
  const own = rules.filter((rule) => (rule.compound.tag != null || rule.compound.classes.length > 0) && mayMatch({ compound: rule.compound, node }))
  if (own.some((rule) => rule.position != null && /^(absolute|fixed)$/.test(rule.position))) return false
  if (own.some((rule) => rule.display != null && !BLOCK_DISPLAY.test(rule.display))) return false
  return plain.some((c) => TW_BLOCK.test(c)) || own.some((rule) => rule.display != null && BLOCK_DISPLAY.test(rule.display))
}

/** 부모가 자식을 한 줄로 놓을 수 있는가 — flex·grid·contents. 인라인 스타일·Tailwind·CSS 규칙 중 하나라도 그러면 그렇다고 본다 */
const laysOutInRow = ({ node, rules }: { node: MarkupNode; rules: DisplayRule[] }) => {
  const style = attrValue({ attrs: node.attrs, name: /(?:^|\s)style\s*=\s*/ }) ?? ''
  // 따옴표는 \x22·\x27로 쓴다 — 정규식 안의 맨 따옴표는 주석 걷기(codeWithoutComments)의 문자열 판정을 흐린다
  if (/display\s*:\s*[\x22\x27]?(inline-)?(flex|grid)|display\s*:\s*[\x22\x27]?contents/i.test(style)) return true
  if (node.classes.some((c) => TW_ROW.test(baseOf(c)))) return true
  return rules.some((rule) => rule.display != null && ROW_DISPLAY.test(rule.display) && mayMatch({ compound: rule.compound, node }))
}

/** 마크업을 가벼운 나무로 — 버튼·링크는 안에 글자가 없는(아이콘만 있는) 것인지도 적는다 */
const markupTree = (markup: string) => {
  const root: MarkupNode = { name: '#root', classes: [], attrs: '', line: 0, iconOnly: false, kids: [] }
  const stack: MarkupNode[] = [root]
  for (const tag of scanTags(markup)) {
    if (tag.closing) {
      const index = stack.map((node) => node.name).lastIndexOf(tag.name)
      if (index > 0) stack.length = index
      continue
    }
    const lower = tag.name.toLowerCase()
    let iconOnly = false
    if (lower === 'button' || lower === 'a') {
      const close = markup.indexOf(`</${tag.name}`, tag.end)
      const inner = tag.selfClosing || close < 0 ? '' : markup.slice(tag.end, close)
      const text = inner.replace(/<[^>]*>/g, '').trim()
      iconOnly = !tag.selfClosing && /<[A-Za-z]/.test(inner) && text === ''
    }
    const node: MarkupNode = { name: tag.name, classes: classTokensOf(tag.attrs), attrs: tag.attrs, line: lineOf(markup, tag.start), iconOnly, kids: [] }
    stack[stack.length - 1].kids.push(node)
    if (!tag.selfClosing) stack.push(node)
  }
  return root
}

/** 블록처럼 줄을 차지하는 아이콘 버튼 둘 이상을 flex·grid가 아닌 부모에 나란히 두면 세로로 쌓인다 — 렌더해야 보이는 흠을 코드에서 잡는다 */
const auditStackedButtons = ({ markup, rules, push }: { markup: string; rules: DisplayRule[]; push: Push }) => {
  const visit = (parent: MarkupNode) => {
    const inRow = parent.name === '#root' || laysOutInRow({ node: parent, rules })
    let run: MarkupNode[] = []
    const flush = () => {
      if (!inRow && run.length >= 2) {
        push({ line: run[1].line, rule: 'stacked-icon-buttons', severity: 'error', message: `아이콘 버튼 ${run.length}개가 세로로 쌓인다 — display가 grid·flex·block인 버튼을 flex·grid가 아닌 부모(<${parent.name}>)에 나란히 두었다`, fix: '부모를 display: flex(+ gap 4~8, align-items: center)로 두거나, 버튼을 display: inline-grid로 바꾼다' })
      }
      run = []
    }
    for (const kid of parent.kids) {
      if (kid.iconOnly && isBlockButton({ node: kid, rules })) run.push(kid)
      else flush()
      visit(kid)
    }
    flush()
  }
  visit(markupTree(markup))
}

/* ---------------- 화면 틀이 화면보다 넓어지거나 길어지는 것 — 렌더해야 보이는 흠 두 가지 ---------------- */

const declared = ({ decls, prop }: { decls: BlockFacts['decls']; prop: string }) => decls.filter((d) => d.prop === prop).at(-1)?.value.trim().toLowerCase() ?? null
const selectorKeysOf = (block: CssBlock) => splitTopLevel(block.fullSelector).map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean)
const definesColumns = (decls: BlockFacts['decls']) =>
  decls.some((d) => d.prop === 'grid-template-columns' || ((d.prop === 'grid-template' || d.prop === 'grid') && d.value.includes('/')))
// position이 static이 아니거나 contain이 layout·paint를 걸면 안의 절대 위치 요소는 이 칸을 기준으로 놓이고 이 칸에 잘린다
const containsAbsolute = (decls: BlockFacts['decls']) => {
  const position = declared({ decls, prop: 'position' })
  const contain = declared({ decls, prop: 'contain' }) ?? ''
  return (position != null && position !== 'static') || /layout|paint|strict|content/.test(contain)
}
const SCROLL_VALUE = /^(auto|scroll)$/
/** 세로로 스크롤되는 칸 — overflow-y·overflow-block, 또는 overflow 단축 속성의 세로 값(값 둘이면 둘째) */
const isVerticalScroller = (decls: BlockFacts['decls']) =>
  decls.some((d) => {
    const values = d.value.trim().toLowerCase().split(/\s+/)
    if (d.prop === 'overflow-y' || d.prop === 'overflow-block') return SCROLL_VALUE.test(values[0])
    return d.prop === 'overflow' && SCROLL_VALUE.test(values[1] ?? values[0])
  })
// 화면 높이에 맞춘 틀(높이 100dvh) — 페이지 자체는 스크롤되지 않아야 하는 앱 화면이다. 숨김 글자가 새면 페이지가 길어져 입력 줄이 밀린다
const VIEWPORT_FRAME = /^100(d|s|l)?vh$/
const TW_VIEWPORT_FRAME = /^(h-screen|h-dvh|h-svh|h-lvh|h-\[100(d|s|l)?vh\])$/
// 문서 전체 스크롤과 dialog(최상위 층, 브라우저가 position: fixed로 둔다) 안은 새지 않는다
const DOCUMENT_SCROLLER = /^(html|body|:root)$/i
const IN_DIALOG = /(^|[\s>+~])dialog\b/i

// 화면 낭독용 숨김 글자 클래스 — 직접 정의한 것과 Tailwind의 sr-only 모두 position: absolute다
// 따옴표는 \x22·\x27·\x60으로 쓴다(위 laysOutInRow와 같은 이유)
const HIDDEN_TEXT_CLASS = /(?:^|[\s\x22\x27\x60.{])(sr-only|visually-?hidden|screen-reader-text)(?=$|[\s\x22\x27\x60{,:)])/m
const HIDDEN_CLASS_TOKEN = /^(sr-only|visually-?hidden|screen-reader-text)$/
const TW_SCROLLER = /^overflow(-y)?-(auto|scroll)$/
const TW_POSITIONED = /^(relative|absolute|fixed|sticky|contain-(layout|paint|strict|content))$/
const HIDDEN_ESCAPE_FIX = '스크롤 칸에 position: relative를 더한다'
const HIDDEN_ESCAPE_MESSAGE = '스크롤 칸(overflow: auto·scroll)에 position이 없다 — 안에 둔 화면 낭독용 숨김 글자(position: absolute)가 스크롤 칸이 아니라 페이지 기준으로 놓여 칸 밖으로 샌다(페이지가 길어져 입력 줄 아래가 비거나 가로로 넘친다)'

const holdsHiddenText = (node: MarkupNode): boolean => node.classes.some((c) => HIDDEN_CLASS_TOKEN.test(c)) || node.kids.some(holdsHiddenText)

/** 스크롤 칸 안에 숨김 글자가 들어가는가 — 마크업에서 칸을 찾으면 그 안의 자식으로, 스크립트가 행을 그려 넣는 화면이면 스크립트로 판단한다.
 *  마크업에서 칸을 못 찾으면(id 선택자, CSS 파일만 검사) 들어간다고 본다 */
const mayHoldHiddenText = ({ compounds, tree, scriptHidden }: { compounds: Compound[]; tree: MarkupNode | null; scriptHidden: boolean }) => {
  if (tree == null) return true
  const known = compounds.filter((compound) => compound.tag != null || compound.classes.length > 0)
  const matches: MarkupNode[] = []
  const find = (node: MarkupNode) => {
    if (node.name !== '#root' && known.some((compound) => mayMatch({ compound, node }))) matches.push(node)
    node.kids.forEach(find)
  }
  find(tree)
  if (matches.length === 0) return true
  return scriptHidden || matches.some(holdsHiddenText)
}

// 글자 입력칸은 스크롤되어도 자식을 담지 않는다
const FORM_CONTROL = /^(textarea|input|select)$/i

/** 같은 선택자의 블록이 모두 모인 뒤에 판정한다 — `.room {}`과 `.room { grid-template-columns }`를 나눠 써도 하나로 본다 */
const auditFrameOverflow = ({ facts, allFacts, text, markup, script, push }: { facts: BlockFacts[]; allFacts: BlockFacts[]; text: string; markup: string; script: string; push: Push }) => {
  const withColumns = new Set(allFacts.filter((f) => definesColumns(f.decls)).flatMap((f) => selectorKeysOf(f.block)))
  const positioned = new Set(allFacts.filter((f) => containsAbsolute(f.decls)).flatMap((f) => selectorKeysOf(f.block)))
  // 이 파일이 숨김 글자를 정의하거나 쓸 때만 본다 — 숨김 글자가 없는 스크롤 칸은 새는 것이 없다
  const hiddenText = facts.some((f) => isVisuallyHidden(f) && declared({ decls: f.decls, prop: 'position' }) === 'absolute') || HIDDEN_TEXT_CLASS.test(codeWithoutComments(text))
  const tree = markup ? markupTree(markup) : null
  const twFrame = (node: MarkupNode): boolean => node.classes.some((c) => TW_VIEWPORT_FRAME.test(c)) || node.kids.some(twFrame)
  const viewportFrame = facts.some((f) => f.decls.some((d) => d.prop === 'height' && VIEWPORT_FRAME.test(d.value.trim().toLowerCase()))) || (tree != null && twFrame(tree))
  const checkEscape = hiddenText && viewportFrame
  // 스크립트가 숨김 글자를 만든다 — 대화 행·알림 행을 JS로 그려 넣는 화면
  const scriptHidden = HIDDEN_TEXT_CLASS.test(codeWithoutComments(script))

  for (const { block, decls } of facts) {
    if (splitTopLevel(block.fullSelector).every(isArtSelector)) continue
    const keys = selectorKeysOf(block)
    // 행을 둘 이상 두고 그중 하나를 fr로 채운 grid는 화면 높이를 채우는 틀이다. 열을 적지 않으면 열 하나가 auto라,
    // 자식의 최소 폭(입력칸 기본 폭·줄임표 글자)이 틀 전체를 민다. 행 하나(0fr → 1fr 높이 전이)는 틀이 아니다
    const display = declared({ decls, prop: 'display' })
    const rows = (declared({ decls, prop: 'grid-template-rows' }) ?? '').trim()
    const tracks = rows ? splitTopLevel(rows, /\s/).filter(Boolean) : []
    if (display != null && /^(inline-)?grid$/.test(display) && tracks.length >= 2 && /\dfr\b/.test(rows) && !keys.some((key) => withColumns.has(key))) {
      push({ line: block.line, rule: 'grid-blowout', severity: 'error', message: '행을 fr로 나눈 grid 틀에 열(grid-template-columns)이 없다 — 열이 auto라 입력칸(textarea) 기본 폭이나 줄임표 글자(white-space: nowrap)가 틀 전체를 화면보다 넓게 민다(390px에서 가로로 넘친다)', fix: 'grid-template-columns: minmax(0, 1fr)을 더한다. 또는 틀을 display: flex; flex-direction: column으로 세운다' })
    }
    // 숨김 글자(.sr-only)는 position: absolute인데 위치를 적지 않아, 기준이 되는 조상이 없으면 페이지 기준으로 놓인다.
    // 스크롤 칸이 그 글자를 자르지 못해 페이지가 길어지거나 넓어진다 — 입력 줄 아래 빈 영역, 가로 넘침
    if (checkEscape && isVerticalScroller(decls) && !keys.some((key) => positioned.has(key))) {
      const last = keys.map((key) => key.split(/[\s>+~]+/).pop() ?? '')
      if (last.every((compound) => DOCUMENT_SCROLLER.test(compound) || FORM_CONTROL.test(compound)) || keys.every((key) => IN_DIALOG.test(key))) continue
      if (!mayHoldHiddenText({ compounds: keys.map((key) => anatomyOf(key).last), tree, scriptHidden })) continue
      push({ line: block.line, rule: 'hidden-text-escape', severity: 'error', message: HIDDEN_ESCAPE_MESSAGE, fix: HIDDEN_ESCAPE_FIX })
    }
  }

  // Tailwind — overflow-y-auto 칸에 relative가 없다
  if (!checkEscape || tree == null) return
  const visit = (node: MarkupNode) => {
    const plain = node.classes.filter((c) => !c.includes(':'))
    if (plain.some((c) => TW_SCROLLER.test(c)) && !plain.some((c) => TW_POSITIONED.test(c)) && (scriptHidden || holdsHiddenText(node))) {
      push({ line: node.line, rule: 'hidden-text-escape', severity: 'error', message: HIDDEN_ESCAPE_MESSAGE, fix: `${HIDDEN_ESCAPE_FIX}(Tailwind는 relative 클래스)` })
    }
    node.kids.forEach(visit)
  }
  visit(tree)
}

/** 굵기를 고르는 기준 — 두 규칙이 같은 말을 한다. 옛 단계(500·600·700·800)를 권하면 모델이 굵은 화면으로 되돌아간다 */
const WEIGHT_ROLES = '바탕 400, 이름·보조 버튼 500, 제목·금액·주 버튼·고른 것만 600(--weight-regular·medium·semibold). 700·800은 랜딩·매체의 40px 이상 큰 제목에만'

/** 반경 역할의 쓰는 곳 — 고칠 방법이 이름과 값을 함께 든다 */
const RADIUS_USES: Record<Exclude<RadiusRole, 'full'>, string> = {
  tag: '꼬리표·상태 칩',
  control: '입력칸',
  button: '한 줄 버튼·검색칸',
  'button-small': '스테퍼·업무 화면 버튼',
  cta: '하단 큰 주 버튼',
  chip: '거르개 칩',
  mark: '분류 아이콘',
  media: '상품·장소 사진',
  card: '회색 상자·넓은 화면의 카드',
  panel: '업무 화면의 흰 카드·표',
  surface: '채운 덩어리·모달',
  sheet: '시트',
}

const summarizeTally = ({ tally, radiusVars, push }: { tally: Tally; radiusVars: RadiusVars; push: Push }) => {
  const allLines = (lines: number[]) => [...new Set(lines)].sort((a, b) => a - b)
  const linesOf = (map: Map<string, number[]>) => allLines([...map.values()].flat())
  const firstLine = (map: Map<string, number[]>) => linesOf(map)[0]
  const list = (map: Map<string, number[]>) => [...map.keys()].join('·')
  // 토큰 단계만 쓰면 역할로 고른 것이다 — 토큰 밖 값(눈대중 11·19·26px)이 둘 이상 섞여 9종 이상일 때만 알린다. 값을 모르는 종류(clamp 등)는 종류로만 센다
  // em은 부모 글자에 곱하는 값이라(값 옆의 작은 단위 0.6em) px로 몇인지 알 수 없다
  const offSizes = [...tally.sizes.keys()].filter((key) => !isParentEm(key)).map((key) => toPx(key)).filter((px): px is number => px != null && px !== METRIC_SIZE_PX && px < DISPLAY_SIZE_PX && !TEXT_SCALE.includes(px))
  if (tally.sizes.size >= SIZE_VARIETY && offSizes.length >= SIZE_OFF_SCALE) {
    const nearestSize = (px: number) => TEXT_SCALE.reduce((best, step) => (Math.abs(step - px) < Math.abs(best - px) ? step : best))
    const examples = offSizes.slice(0, 3).map((px) => `${formatPx(px)} → ${formatPx(nearestSize(px))}`)
    push({ line: firstLine(tally.sizes), lines: linesOf(tally.sizes), rule: 'font-size-variety', severity: 'warn', message: `글자 크기 ${tally.sizes.size}종(${list(tally.sizes)}) — 토큰 밖 ${offSizes.map(formatPx).join('·')}이 섞여 단계가 역할보다 많다`, fix: `--text-* 토큰(${TEXT_SCALE.join('·')}px)에서 역할로 고른다 — ${examples.join(', ')} (P2·P10)` })
  }
  if (tally.weights.size >= WEIGHT_VARIETY) {
    push({ line: firstLine(tally.weights), lines: linesOf(tally.weights), rule: 'font-weight-variety', severity: 'warn', message: `굵기 ${tally.weights.size}종(${list(tally.weights)}) — 앱 화면은 세 단계면 충분하다`, fix: `${WEIGHT_ROLES} (P2)` })
  }
  // 글자 규칙의 대부분이 굵은가 — 바탕 글자는 굵기를 적지 않으므로 굵기 선언 수가 아니라 글자 규칙 수로 나눈다.
  // 크기 없이 굵기만 400·500으로 되돌린 규칙은 이미 센 글자의 한 조각이라, 빼야 실제 비율과 더 맞았다
  const textRules = [...tally.typeRules.values()].filter(({ size, weight }) => size != null || (weight != null && weight >= BOLD_WEIGHT))
  const boldRules = textRules.filter(({ weight }) => weight != null && weight >= BOLD_WEIGHT)
  const heavyRules = boldRules.filter((rule) => rule.weight != null && rule.weight >= HEAVY_WEIGHT && !isDisplayTitle(rule))
  const boldShare = boldRules.length / Math.max(textRules.length, 1)
  const heavyAndBold = boldShare >= BOLD_SHARE && heavyRules.length >= HEAVY_MIN && heavyRules.length / textRules.length >= HEAVY_SHARE
  if (textRules.length >= BOLD_MIN_RULES && (heavyAndBold || boldShare >= FLAT_BOLD_SHARE)) {
    const lines = allLines(boldRules.map((rule) => rule.weightLine ?? rule.line))
    push({ line: lines[0], lines, rule: 'bold-overuse', severity: 'warn', message: `글자 규칙 ${textRules.length}개 중 ${boldRules.length}개가 굵기 600 이상${heavyRules.length > 0 ? `(700 이상 ${heavyRules.length}곳)` : ''} — 이름·값·버튼이 모두 굵으면 아무것도 앞에 서지 않는다. 실제 앱 화면은 글자의 16~33%만 굵었다`, fix: `${WEIGHT_ROLES}. 먼저 목록의 이름·값과 보조 버튼에서 굵기를 뺀다 (P2)` })
  }
  // 토큰 값만 쓰면 역할로 고른 것이다 — 토큰 밖 값(눈대중 10·14·18px)이 섞여 4종 이상일 때만 알린다. 값을 모르는 변수는 종류로만 센다.
  // 각진·둥근 벌을 골랐으면 하나부터 알린다 — 각진 벌은 값이 2·4·8뿐이고 둥근 벌은 버튼·칩이 알약이라 4종에 닿지 않는다
  const scale = radiusScaleOf(radiusVars)
  const offRadii = [...tally.radii.keys()].map((key) => toPx(key)).filter((px): px is number => px != null && !scale.allowed.includes(px))
  if (offRadii.length > 0 && (scale.chosen || tally.radii.size >= RADIUS_VARIETY)) {
    const nearestRadius = (px: number) => scale.steps.reduce((best, step) => (Math.abs(step - px) < Math.abs(best - px) ? step : best))
    const examples = offRadii.slice(0, 3).map((px) => `${formatPx(px)} → ${formatPx(nearestRadius(px))}`)
    const roles = Object.entries(RADIUS_USES).map(([role, use]) => {
      const px = toPx(resolveRadius({ value: `var(--radius-${role})`, vars: radiusVars }).raw)
      return `${role}${px == null ? '' : px >= PILL_PX ? ' 알약' : ` ${+px.toFixed(1)}`}(${use})`
    })
    push({ line: firstLine(tally.radii), lines: linesOf(tally.radii), rule: 'radius-variety', severity: 'warn', message: `모서리 반경 ${tally.radii.size}종(${list(tally.radii)}) — ${scale.own ? '선언한 벌' : '토큰'} 밖 ${offRadii.map(formatPx).join('·')}이 섞여 같은 역할이 화면마다 달라 보인다`, fix: `${scale.own ? '선언한 반경 벌' : '반경 토큰'}(${scale.steps.join('·')}px) + 완전 둥근 것에서 역할로 고른다 — ${examples.join(', ')}. --radius-* 이름으로 쓴다: ${roles.join(', ')} (P10)` })
  }
  if (tally.offScale.length > 0) {
    const sorted = [...tally.offScale].sort((a, b) => a.line - b.line)
    const lines = [...new Set(sorted.map((o) => o.line))]
    const examples = [...new Set(sorted.map((o) => Math.abs(o.px)))].slice(0, 3).map((px) => `${formatPx(px)} → ${formatPx(px > MAX_SPACE_PX ? Math.round(px / 4) * 4 : nearestSpace(px))}`)
    push({ line: lines[0], lines, rule: 'spacing-off-scale', severity: 'warn', message: `4px 격자 밖 간격 ${sorted.length}곳(${lines.slice(0, 8).join('·')}줄)`, fix: `척도(4·8·12·16·24·32·48·64)로 — ${examples.join(', ')} (P4·P10)` })
  }
  if (tally.tints.length > 0) {
    const lines = [...new Set(tally.tints)].sort((a, b) => a - b)
    push({ line: lines[0], lines, rule: 'tinted-surface', severity: 'warn', message: `옅은 색 면 ${lines.length}곳(${lines.slice(0, 8).join('·')}줄) — 연노랑·살구·연파랑 같은 바탕은 잘 만든 앱 화면의 87%에 없다`, fix: '면은 흰 면과 옅은 회색(--color-canvas)으로 나누고, 상태는 글자·아이콘 색으로. 옅은 색 바탕은 선택 상태 하나에 강조색으로만 (tone.md)' })
  }
  if (tally.hues.size >= HUE_LIMIT) {
    push({ line: firstLine(tally.hues), lines: linesOf(tally.hues), rule: 'hue-count', severity: 'warn', message: `유채색 계열 ${tally.hues.size}종(${list(tally.hues)}) — 잘 만든 서비스의 81%는 UI에 체계 색을 2종 이하로 쓴다`, fix: '무채색 + 강조색 하나(브랜드색) + 오류 빨강. 완료·주의·안내 색은 예외 상태에만 쓰고 --color-success·--color-warning·--color-info 변수로 두면 따로 센다. 시세의 상승·하락 색은 --color-rise·--color-fall, 메달·코인 같은 보상 그림의 색은 --color-reward, 지출 분류처럼 몫을 보이는 그림의 색은 --chart-1~7 변수로 두면 따로 센다(분류 색을 글자·버튼에 쓰면 센다) (tone.md)' })
  }
  if (tally.emoji.size > 0) {
    const lines = linesOf(tally.emoji)
    const count = [...tally.emoji.values()].flat().length
    push({ line: lines[0], lines, rule: 'emoji-icon', severity: 'warn', message: `이모지 ${count}개(${lines.length}줄, ${[...tally.emoji.keys()].slice(0, 5).join(' ')}) — 아이콘·사진 자리의 이모지는 기기마다 모양이 다르고 AI가 만든 화면의 표시다`, fix: '같은 크기·같은 선 굵기의 선 아이콘 한 벌(layout-principles/assets/icons.ts)로. 사진·카테고리 그림 자리는 실제 사진, 없으면 콘텐츠 그림(layout-principles/assets/content-art.css) (tone.md)' })
  }
  if (tally.shadows.size >= SHADOW_VARIETY) {
    push({ line: firstLine(tally.shadows), lines: linesOf(tally.shadows), rule: 'shadow-variety', severity: 'warn', message: `그림자 ${tally.shadows.size}종(${linesOf(tally.shadows).slice(0, 8).join('·')}줄) — 높이가 그만큼 여러 단계로 보인다`, fix: '3단계로 줄인다 — 손잡이(--shadow-low)·뜬 것(--shadow-raised)·덮는 것(--shadow-overlay). 놓인 카드는 그림자 없이 톤 차이로 (elevation.md)' })
  }
  if (tally.effects.length >= EFFECT_LIMIT) {
    const lines = [...tally.effects].sort((a, b) => a - b)
    push({ line: lines[0], lines: [...new Set(lines)], rule: 'effect-overuse', severity: 'warn', message: `강한 효과 ${lines.length}곳(${lines.slice(0, 8).join('·')}줄) — 그라데이션·유리·큰 그림자는 화면마다 한두 곳`, fix: '1순위 요소 한 곳에만 남기고 나머지는 단색 면·얇은 선·간격으로 (P3)' })
  }
  if (tally.warmAccent && tally.coolNeutrals.length > 0) {
    const lines = [...new Set(tally.coolNeutrals)].sort((a, b) => a - b)
    push({ line: lines[0], lines, rule: 'neutral-temperature', severity: 'warn', message: `따뜻한 강조색(${tally.warmAccent}) 옆에 푸른 회색 ${lines.length}곳(${lines.slice(0, 8).join('·')}줄) — 잘 만든 앱 29곳 중 24곳은 글자·면이 순수 회색이고, 기운 곳은 강조색 쪽으로만 기울었다`, fix: "무채색을 순수 회색(--color-text #181818·--color-canvas #f4f4f4)으로. 기울이려면 강조색 색상각으로 채도 0.01 안팎 — node <스킬 폴더>/scripts/palette.mjs '<강조색>' --tint (tone.md 4절)" })
  }
  if (tally.coolAccent && tally.warmGrounds.length > 0) {
    const lines = allLines(tally.warmGrounds)
    push({ line: lines[0], lines, rule: 'neutral-temperature', severity: 'warn', message: `초록·파랑 강조색(${tally.coolAccent}) 옆에 베이지 바탕 ${lines.length}곳(${lines.slice(0, 8).join('·')}줄) — 바탕과 강조색의 온도가 반대라 색이 탁해 보인다. 실제 앱 화면 46장에 베이지 바탕은 한 장도 없었다`, fix: "바탕을 순수 회색(--color-canvas #f4f4f4)이나 강조색 쪽으로 아주 옅게 기운 회색으로 — node <스킬 폴더>/scripts/palette.mjs '<강조색>' --tint. 받은 브랜드의 종이색이면 이유를 주석으로 (tone.md 4절)" })
  }
}

/* ---------------- 색 조합 — 강조색과 무채색의 짝(tone.md 3·4절) ---------------- */

/** 강조색 변수 — 이름이 accent·primary·brand·point·main(뒤에 -color만). -soft·-text·on- 같은 파생 변수는 뺀다 */
const ACCENT_VAR = /^--(?:color-)?(?:accent|primary|brand|point|main)(?:-color)?$/
/** 무채색 역할 변수 — 글자·면·선·회색 단계 */
const NEUTRAL_VAR = /^--(?:color-)?(?:text|fg|foreground|ink|body|muted|subtle|canvas|bg|background|surface|line|border|divider|gray|grey|slate|neutral)(?:-[\w-]+)?$/
/** JS 토큰 객체(React Native theme 등)의 같은 역할 — `accent: '#0e7a56'` */
const JS_COLOR_TOKEN = /\b(accent|primary|brand|text|textSecondary|textTertiary|textMuted|canvas|background|surface|line|border)\s*:\s*(['"])(#[0-9a-fA-F]{3,8})\2/g
/** Tailwind — 따뜻한 강조색 채움과 푸른 회색(slate·gray) 글자·면·선 */
const TW_WARM_FILL = /^bg-(?:red|rose|orange|amber|yellow)-(?:[4-8]00)$/
const TW_COOL_GRAY = /^(?:text|bg|border|divide)-(?:slate|gray)-\d{2,3}$/

type Tone = { L: number; C: number; h: number }
const toneOf = (value: string): Tone | null => {
  const color = colorsIn(unwrapVar(value))[0]
  return color && color.a > 0.5 ? oklchOf(color) : null
}
/** 레퍼런스 31곳의 강조색은 밝기 0.58~0.76·채도 0.16~0.22(사분위). 탁한 강조색은 1곳(브랜드색)뿐이었다.
 *  밝기 0.28 미만인 극저명도 다크 잉크(slate-900 #0f172a 등)는 거의 검정에 미세한 색온도만 더한 값이라 탁한 중간톤으로 보지 않는다 */
const isMuddy = ({ L, C }: Tone) => L >= 0.28 && L < 0.55 && C >= 0.03 && C < 0.12
const isWarm = ({ C, h }: Tone) => C >= 0.08 && (h < 110 || h >= 330)
const isCoolGray = ({ C, h }: Tone) => C >= 0.005 && C < 0.05 && h >= 220 && h <= 290
/** 초록·청록·파랑 강조색 */
const isCool = ({ C, h }: Tone) => C >= 0.05 && h >= 130 && h <= 290
/** 바탕 역할 변수 — 글자·선의 따뜻한 기운은 눈에 띄지 않아 바탕만 본다 */
const GROUND_VAR = /^--(?:color-)?(?:canvas|bg|background|surface|paper|page|band)(?:-[\w-]+)?$/
/** 베이지·종이색 바탕 — 채도 0.003 안팎(#f3f3f1·#f6f6f4)은 순수 회색으로 보인다 */
const isBeige = ({ L, C, h }: Tone) => L >= 0.9 && C >= 0.0045 && C < 0.05 && h >= 40 && h <= 110

const muddyFinding = ({ line, hex, tone }: { line: number; hex: string; tone: Tone }): Omit<Finding, 'file'> => ({
  line,
  rule: 'muddy-accent',
  severity: 'warn',
  message: `탁한 강조색 ${hex}(밝기 ${tone.L.toFixed(2)}·채도 ${tone.C.toFixed(2)}) — 거의 검정처럼 읽혀 주 버튼·선택 상태가 묻힌다. 잘 만든 앱 31곳 중 1곳(브랜드색)뿐이다`,
  fix: `같은 색상각에서 채도를 올린다(레퍼런스 강조색 밝기 0.58~0.76·채도 0.16~0.22). node <스킬 폴더>/scripts/palette.mjs '${hex}'가 제안값과 한 벌을 낸다. 브랜드색이면 이유를 주석으로 (tone.md 3절)`,
})

/** 강조색·무채색 변수를 읽어 탁한 강조색은 바로 알리고, 강조색과 온도가 반대인 무채색(푸른 회색·베이지 바탕)은 파일 요약용으로 모은다 */
const tallyColorRole = ({ prop, value, line, tally, push }: { prop: string; value: string; line: number; tally: Tally; push: Push }) => {
  const accent = ACCENT_VAR.test(prop)
  if (!accent && !NEUTRAL_VAR.test(prop) && !GROUND_VAR.test(prop)) return
  const tone = toneOf(value)
  if (!tone) return
  if (accent) {
    if (isMuddy(tone)) push(muddyFinding({ line, hex: value.trim(), tone }))
    if (isWarm(tone) && !tally.warmAccent) tally.warmAccent = value.trim()
    if (isCool(tone) && !tally.coolAccent) tally.coolAccent = value.trim()
  } else if (NEUTRAL_VAR.test(prop) && isCoolGray(tone)) {
    tally.coolNeutrals.push(line)
  } else if (GROUND_VAR.test(prop) && isBeige(tone)) {
    tally.warmGrounds.push(line)
  }
}

/** WCAG 대비 — 반올림하지 않는다. 4.495:1을 4.5로 올려 통과시키면 axe 같은 렌더 검사는 4.49로 떨어뜨린다 */
const contrastOf = (a: Rgba, b: Rgba) => {
  const lum = ({ r, g, b: blue }: Rgba) => {
    const lin = (v: number) => {
      const c = v / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(blue)
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** 강조색 짝 — [검사할 변수, 그 위·아래에 놓이는 변수]. 이름은 palette.mjs가 내는 이름과 흔한 별칭 */
const ON_ACCENT_VARS = ['--color-on-accent', '--on-accent', '--color-on-primary', '--on-primary']
const ACCENT_TEXT_VARS = ['--color-accent-text', '--accent-text', '--color-primary-text', '--primary-text']
const GROUND_VARS = ['--color-surface', '--surface', '--color-canvas', '--canvas', '--color-bg', '--bg', '--color-accent-soft', '--accent-soft', '--color-primary-soft', '--primary-soft']

type ColorDef = { color: Rgba; hex: string; line: number }
type ContrastScope = { selector: string; tone: string | null; darkKind: 'media' | 'attr' | null; isBase: boolean; isGenericDark: boolean; own: Map<string, ColorDef> }

const DARK_MEDIA = /prefers-color-scheme\s*:\s*dark/i
const TONE_ATTR = /\[data-suta-tone\s*=\s*["']?([^"'\]]+)["']?\]/i
const darkKindOf = (selector: string): 'media' | 'attr' | null => (DARK_MEDIA.test(selector) ? 'media' : DARK_THEME.test(selector) ? 'attr' : null)
const toneNameOf = (selector: string) => selector.match(TONE_ATTR)?.[1] ?? null
const isBaseSelector = (selector: string) =>
  darkKindOf(selector) == null &&
  toneNameOf(selector) == null &&
  splitTopLevel(selector).some((part) => /^(?::root|html|:host)$/i.test(part.trim()))

const extractColorDefs = (decls: BlockFacts['decls']) => {
  const defs = new Map<string, ColorDef>()
  for (const { prop, value, line } of decls) {
    if (!prop.startsWith('--') || defs.has(prop)) continue
    const colors = colorsIn(unwrapVar(value))
    if (colors.length === 1 && colors[0].a > 0.99) defs.set(prop, { color: colors[0], hex: value.trim(), line })
  }
  return defs
}

const mergeFirstDefs = ({ target, source }: { target: Map<string, ColorDef>; source: Map<string, ColorDef> }) => {
  for (const [prop, def] of source) if (!target.has(prop)) target.set(prop, def)
}

const overrideDefs = ({ target, source }: { target: Map<string, ColorDef>; source: Map<string, ColorDef> }) => {
  for (const [prop, def] of source) target.set(prop, def)
}

/** 선택자 블록 단위(라이트 기본·다크·톤 프리셋)로 토큰 짝을 나눠 대비를 잰다.
 *  한 블록이 일부 변수만 재정의해도 상위 기본값(base → 톤 라이트 → 같은 방식의 공용 다크)을 폴백으로 잇고, 서로 다른 톤 블록끼리는 섞지 않는다 */
const auditAccentContrast = ({ facts, push }: { facts: BlockFacts[]; push: Push }) => {
  const scopes = new Map<string, ContrastScope>()
  const baseDefs = new Map<string, ColorDef>()
  const lightToneDefs = new Map<string, Map<string, ColorDef>>()
  const genericDarkDefs = new Map<'media' | 'attr', Map<string, ColorDef>>()

  for (const { block, decls } of facts) {
    const own = extractColorDefs(decls)
    if (own.size === 0) continue
    const normalized = block.selector.replace(/\s+/g, ' ').trim()
    const isBase = isBaseSelector(normalized)
    const tone = toneNameOf(normalized)
    const darkKind = darkKindOf(normalized)
    const isGenericDark = darkKind != null && tone == null
    const scopeKey = isBase ? ':root' : normalized
    const entry = scopes.get(scopeKey) ?? { selector: normalized, tone, darkKind, isBase, isGenericDark, own: new Map<string, ColorDef>() }
    mergeFirstDefs({ target: entry.own, source: own })
    scopes.set(scopeKey, entry)
    if (isBase) mergeFirstDefs({ target: baseDefs, source: own })
    if (tone && darkKind == null) {
      const toneMap = lightToneDefs.get(tone) ?? new Map<string, ColorDef>()
      mergeFirstDefs({ target: toneMap, source: own })
      lightToneDefs.set(tone, toneMap)
    }
    if (isGenericDark && darkKind) {
      const darkMap = genericDarkDefs.get(darkKind) ?? new Map<string, ColorDef>()
      mergeFirstDefs({ target: darkMap, source: own })
      genericDarkDefs.set(darkKind, darkMap)
    }
  }

  const seen = new Set<string>()
  for (const scope of scopes.values()) {
    const resolved = new Map<string, ColorDef>()
    overrideDefs({ target: resolved, source: baseDefs })
    if (scope.tone && scope.darkKind != null) {
      const lightTone = lightToneDefs.get(scope.tone)
      if (lightTone) overrideDefs({ target: resolved, source: lightTone })
    }
    if (scope.darkKind != null && !scope.isGenericDark) {
      const genericDark = genericDarkDefs.get(scope.darkKind)
      if (genericDark) overrideDefs({ target: resolved, source: genericDark })
    }
    overrideDefs({ target: resolved, source: scope.own })

    const failing = ({ target, others }: { target: ColorDef; others: string[] }) =>
      others
        .flatMap((name) => {
          const other = resolved.get(name)
          return other ? [{ name, hex: other.hex, line: other.line, ratio: contrastOf(target.color, other.color) }] : []
        })
        .filter(({ ratio }) => ratio < 4.5)

    const report = ({ name, target, others, what }: { name: string; target: ColorDef; others: string[]; what: string }) => {
      const bad = failing({ target, others })
      if (bad.length === 0) return
      // 이 블록이 직접 건드린 변수가 하나도 없으면 상위 블록의 실패가 그대로 내려온 것이라 중복 지적하지 않는다
      const targetOwned = scope.own.has(name)
      const ownedBad = bad.filter((item) => scope.own.has(item.name))
      if (!targetOwned && ownedBad.length === 0) return
      const line = targetOwned ? target.line : ownedBad[0].line
      const key = `${line}|${what}|${bad.map(({ name: otherName, hex }) => `${otherName}:${hex}`).join(',')}`
      if (seen.has(key)) return
      seen.add(key)
      push(contrastFinding({ line, what, bad }))
    }

    for (const [name, accent] of resolved) {
      if (!ACCENT_VAR.test(name)) continue
      report({ name, target: accent, others: ON_ACCENT_VARS, what: `강조색 ${name}(${accent.hex})과 그 위 글자` })
    }
    for (const name of ACCENT_TEXT_VARS) {
      const text = resolved.get(name)
      if (!text) continue
      report({ name, target: text, others: GROUND_VARS, what: `강조 글자 ${name}(${text.hex})과 바탕` })
    }
  }
}

const floor2 = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2)
const contrastFinding = ({ line, what, bad }: { line: number; what: string; bad: Array<{ name: string; hex: string; ratio: number }> }): Omit<Finding, 'file'> => ({
  line,
  rule: 'accent-contrast',
  severity: 'warn',
  message: `${what}의 대비가 4.5:1에 못 미친다 — ${bad.map(({ name, hex, ratio }) => `${name}(${hex}) ${floor2(ratio)}:1`).join(', ')}. 주 버튼 글자와 강조 글자가 읽히지 않는다(WCAG 1.4.3)`,
  fix: "같은 색상각에서 강조색을 조금 어둡게(밝은 노랑은 위 글자를 짙은 색으로). node <스킬 폴더>/scripts/palette.mjs '<강조색>'이 반올림 없이 4.5:1을 넘긴 한 벌을 낸다 (tone.md 3절)",
})

const auditColorRoles = ({ facts, text, markup, script, tally, push }: { facts: BlockFacts[]; text: string; markup: string; script: boolean; tally: Tally; push: Push }) => {
  for (const { decls } of facts) {
    for (const { prop, value, line } of decls) tallyColorRole({ prop, value, line, tally, push })
  }
  auditAccentContrast({ facts, push })
  if (script) {
    const code = codeWithoutComments(text)
    for (const match of code.matchAll(JS_COLOR_TOKEN)) {
      const role = /^(accent|primary|brand)$/.test(match[1]) ? '--color-accent' : /^(canvas|background|surface)$/.test(match[1]) ? '--color-canvas' : '--color-text'
      tallyColorRole({ prop: role, value: match[3], line: lineOf(code, match.index ?? 0), tally, push })
    }
  }
  if (markup) {
    for (const tag of scanTags(markup)) {
      if (tag.closing) continue
      const bases = classTokensOf(tag.attrs).map(baseOf)
      const line = lineOf(markup, tag.start)
      const warm = bases.find((b) => TW_WARM_FILL.test(b))
      if (warm && !tally.warmAccent) tally.warmAccent = warm
      if (bases.some((b) => TW_COOL_GRAY.test(b))) tally.coolNeutrals.push(line)
    }
  }
}

/* ---------------- 색 짝 — 뜻이 반대인 색이 색각 이상에서 가까워지는가(tone.md 2절) ---------------- */

/**
 * 뜻 단어 — 짝은 이름으로만 짓는다. 이름으로 짝을 못 지으면 판단하지 않는다(임의의 두 색을 비교하면 오탐의 원천이다).
 * 상태(오류 ↔ 완료)·등락(상승 ↔ 하락)·보상(금·은·동)은 서로 다른 묶음이다 — 상승 빨강과 오류 빨강은 짝이 아니다
 */
type PairSide = { group: 'status' | 'trend' | 'reward'; side: string }
const PAIR_WORDS: Record<string, PairSide> = {
  ...Object.fromEntries(['error', 'danger', 'negative', 'invalid', 'fail', 'failure'].map((w) => [w, { group: 'status', side: 'bad' }])),
  ...Object.fromEntries(['success', 'positive', 'ok', 'valid'].map((w) => [w, { group: 'status', side: 'good' }])),
  ...Object.fromEntries(['rise', 'up', 'gain', 'bull'].map((w) => [w, { group: 'trend', side: 'up' }])),
  ...Object.fromEntries(['fall', 'down', 'loss', 'bear'].map((w) => [w, { group: 'trend', side: 'down' }])),
  gold: { group: 'reward', side: 'gold' },
  silver: { group: 'reward', side: 'silver' },
  bronze: { group: 'reward', side: 'bronze' },
}
const MEDAL_WORD = /^(gold|silver|bronze)$/

/** 이름·선택자 → 낱말(camelCase도 가른다) — `--color-reward-silver` → color·reward·silver, `.rn-dotUp` → rn·dot·up */
const wordsOf = (text: string) => text.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)

/**
 * 잉크 — 보상 원판(채움) 위 아이콘·순위 숫자의 색(`--color-reward-ink` 등)과 각 면 위 전경 글자색(`--color-on-*`·`--on-*`).
 * 구별 신호가 아니라 채움 위 글자색이라 서로 가까워도 바탕 채움이 가른다 — 짝에서 뺀다(tone.md 2절)
 */
const isInkWord = (word: string) => word === 'ink'
const ON_COLOR_VAR = /^--(?:color-)?on-[\w-]+$/
const isForegroundInkVar = (name: string) => wordsOf(name).some(isInkWord) || ON_COLOR_VAR.test(name)
/** 연한 배경 면 변수 — 라이트(PALE_L 0.9 이상)와 대칭적으로 다크 모드의 낮은 명도 `-soft` 면도 뜻 표시가 아니라 글자가 놓이는 면이다 */
const SOFT_STATUS_VAR = /^--(?:[\w-]*-)?soft(?:-(?:bg|background|surface))?$/

/**
 * 이름의 뜻과 틀 — 뜻 단어를 @로 바꾼 나머지가 틀이다. 틀이 같은 두 이름만 짝이 된다(`--color-danger-fill`은 `--color-success-fill`과).
 * 보상은 `--color-reward`(금)·`--color-reward-silver`·`--color-reward-bronze`가 한 틀(color-reward-@)이다
 */
const pairNameOf = (name: string): (PairSide & { template: string }) | null => {
  if (isForegroundInkVar(name)) return null
  const words = wordsOf(name)
  const at = words.findIndex((w, i) => PAIR_WORDS[w] || (w === 'reward' && !MEDAL_WORD.test(words[i + 1] ?? '')))
  if (at < 0) return null
  const word = words[at]
  if (word === 'reward') return { group: 'reward', side: 'gold', template: [...words.slice(0, at + 1), '@', ...words.slice(at + 1)].join('-') }
  return { ...PAIR_WORDS[word], template: words.map((w, i) => (i === at ? '@' : w)).join('-') }
}

/** 글자를 담는 요소 — 버튼·배지·칩·토스트는 상태 글자("완료"·"실패")가 함께 바뀌어 색만으로 전하지 않는다(loading-button이 그렇다) */
const LABEL_WORDS = /^(?:button|btn|badge|chip|tag|pill|label|toast|alert|banner|message|msg|notice|text|title|caption|helper|hint)$/

/** 같은 요소의 상태인가 — 선택자에서 뜻 단어를 모두 @로 바꾼 열쇠가 같으면 한 요소의 두 상태다(`.dot.is-ok`·`.dot.is-error`) */
const stateKeyOf = (selector: string) => {
  const words = wordsOf(selector)
  if (!words.some((w) => PAIR_WORDS[w]) || words.some((w) => LABEL_WORDS.test(w))) return null
  return words.map((w) => (PAIR_WORDS[w] ? '@' : w)).join(' ')
}

/** 색으로 면·선·그림을 칠하는 속성. 글자 색(color)은 뺀다 — 글자·부호가 함께 있어 색만으로 전하지 않는다(정적 검사의 한계: 부호 없는 숫자는 못 잡는다) */
const MARK_COLOR_PROP = /^(?:background(?:-color)?|fill|stroke|outline(?:-color)?|box-shadow|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?)$/
const markFamilyOf = (prop: string) => (prop.startsWith('border') ? 'border' : prop.startsWith('outline') ? 'outline' : prop === 'background-color' ? 'background' : prop)

/** 옅은 바탕 짝(OKLab 밝기 0.9 이상)은 뜻을 싣는 표시가 아니라 면이다 — 안에 글자가 있다 */
const PALE_L = 0.9

type PairColor = { hex: string; rgba: Rgba; line: number; label: string }
const hexOfRgba = ({ r, g, b }: Rgba) => `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`
const opaqueColorOf = (value: string) => {
  const colors = colorsIn(unwrapVar(value))
  return colors.length === 1 && colors[0].a > 0.99 ? colors[0] : null
}

const VISION_NAMES = { normal: '정상 시각', protan: '적색 계열 색각 이상(protan)', deutan: '녹색 계열 색각 이상(deutan)', tritan: '청색 계열 색각 이상(tritan)' } as const
const CVD_PAIR_FIX =
  '색은 그대로 두고 색 말고 다른 신호를 함께 둔다 — 아이콘 모양(✓·!)·글자·부호(+·−·▲▼)·선 모양(실선·점선)·위치. 또는 두 색의 밝기 차를 OKLab 0.1 이상 벌린다(palette.ts의 cvdPairCheck로 잰다). 다른 신호가 이미 있으면 이 줄에 예외 주석(layout-audit-ignore: cvd-pair — 이유) (tone.md 2절)'

/** 두 색을 재서 문턱 안이면 알린다 — verdict all은 누구에게나, cvd는 색각 이상에서 가깝다 */
const pairFinding = ({ a, b, what }: { a: PairColor; b: PairColor; what: string }): Omit<Finding, 'file'> | null => {
  if (oklchOf(a.rgba).L >= PALE_L && oklchOf(b.rgba).L >= PALE_L) return null
  const check = cvdPairCheck({ a: a.hex, b: b.hex })
  if (check.distinct) return null
  const [first, last] = a.line <= b.line ? [a, b] : [b, a]
  const pair = `${a.label}(${a.hex}) ↔ ${b.label}(${b.hex})`
  const worst = check.worst === 'normal' ? check.normal : check[check.worst]
  const message =
    check.verdict === 'all'
      ? `${what} ${pair}이 정상 시각에서도 가깝다 — OKLab 거리 ${check.normal.distance.toFixed(2)}(문턱 ${NORMAL_MIN_DISTANCE}). 누구에게나 비슷한 색으로 보인다`
      : `${what} ${pair}이 ${VISION_NAMES[check.worst]}에서 가까워진다 — OKLab 거리 정상 ${check.normal.distance.toFixed(2)} → ${worst.distance.toFixed(2)}, 밝기 차 ${worst.lightness.toFixed(2)}(문턱 거리 ${CVD_MIN_DISTANCE}·밝기 ${CVD_MIN_LIGHTNESS}). 한국 남성 약 6%가 색각 이상이다 — 색만으로 가르면 두 상태가 같아 보인다(WCAG 1.4.1)`
  return { line: last.line, lines: [...new Set([first.line, last.line])], rule: 'cvd-pair', severity: 'warn', message, fix: CVD_PAIR_FIX }
}

/** 검사 범위 전체의 색 변수 정의(처음 나온 불투명 단색) — 다른 파일의 토큰을 var()로 쓴 곳도 잰다 */
const colorDefsOf = (allFacts: BlockFacts[]) => {
  const defs = new Map<string, Rgba>()
  for (const { decls } of allFacts) {
    for (const { prop, value } of decls) {
      if (!prop.startsWith('--') || defs.has(prop)) continue
      const color = opaqueColorOf(value)
      if (color) defs.set(prop, color)
    }
  }
  return defs
}

const VAR_REF = /var\(\s*(--[\w-]+)/g

/**
 * 정의: 한 블록에 함께 정의된 같은 틀의 뜻 짝이 정상 시각에서도 가까우면 알린다(색각 이상에서만 가까운 것은 정의만으로 알리지 않는다 —
 * suta 토큰의 오류 ↔ 완료처럼 "색만으로 쓰지 않는다"는 약속으로 쓰는 짝이 있다).
 * 쓰임: 한 요소의 두 상태(선택자에서 뜻 단어만 다르다)를 면·선·그림 색으로 가르는데 그 두 색이 가까우면 알린다(색각 이상 포함)
 */
const auditCvdPairs = ({ facts, allFacts, push }: { facts: BlockFacts[]; allFacts: BlockFacts[]; push: Push }) => {
  for (const { decls } of facts) {
    const byTemplate = new Map<string, Map<string, PairColor>>()
    for (const { prop, value, line } of decls) {
      if (!prop.startsWith('--') || SOFT_STATUS_VAR.test(prop)) continue
      const meaning = pairNameOf(prop)
      const color = meaning ? opaqueColorOf(value) : null
      if (!meaning || !color) continue
      const key = `${meaning.group}|${meaning.template}`
      const sides = byTemplate.get(key) ?? new Map<string, PairColor>()
      if (!sides.has(meaning.side)) sides.set(meaning.side, { hex: hexOfRgba(color), rgba: color, line, label: prop })
      byTemplate.set(key, sides)
    }
    for (const sides of byTemplate.values()) {
      const list = [...sides.values()]
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          const finding = pairFinding({ a: list[i], b: list[j], what: '뜻이 반대인 색 변수' })
          if (finding && finding.message.includes('정상 시각에서도')) push(finding)
        }
      }
    }
  }

  const defs = colorDefsOf(allFacts)
  const states = new Map<string, Map<string, PairColor>>()
  for (const { block, decls } of facts) {
    const selectors = splitTopLevel(block.fullSelector).map((sel) => sel.trim()).filter((sel) => sel && !isArtSelector(sel))
    for (const { prop, value, line } of decls) {
      if (!MARK_COLOR_PROP.test(prop)) continue
      const refs = [...value.matchAll(VAR_REF)].map((m) => m[1])
      // 잉크 변수(--color-*-ink·--color-on-*)와 연한 상태 면(-soft)은 두 상태를 가르는 표시 색이 아니다
      if (refs.some((name) => isForegroundInkVar(name) || SOFT_STATUS_VAR.test(name))) continue
      const named = refs.map((name) => ({ name, meaning: pairNameOf(name) })).find((r) => r.meaning)
      const ref = named?.name ?? refs[0]
      const color = (ref && defs.get(ref)) || opaqueColorOf(value)
      if (!color) continue
      for (const selector of selectors) {
        const key = stateKeyOf(selector)
        if (!key) continue
        const meaning = named?.meaning ?? wordsOf(selector).map((w) => PAIR_WORDS[w]).find(Boolean)
        if (!meaning) continue
        const groupKey = `${meaning.group}|${markFamilyOf(prop)}|${key}`
        const sides = states.get(groupKey) ?? new Map<string, PairColor>()
        if (!sides.has(meaning.side)) sides.set(meaning.side, { hex: hexOfRgba(color), rgba: color, line, label: ref ? `${selector} ${ref}` : selector })
        states.set(groupKey, sides)
      }
    }
  }
  for (const sides of states.values()) {
    const list = [...sides.values()]
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const finding = pairFinding({ a: list[i], b: list[j], what: '한 요소의 두 상태를 가르는 색' })
        if (finding) push(finding)
      }
    }
  }
}

/* ---------------- 문구 — 개발용 문구와 말투 섞임(references/copy.md) ---------------- */

const HANGUL = /[가-힣]/
/** 화면에 남은 개발·데모 문구 — 잘 만든 앱 문구 7,539개 중 2개, 일반 AI 산출물은 22번 중 11번 */
const META_COPY = /\((?:데모|demo|Demo|DEMO|예시|샘플|테스트|임시|더미)\)|데모\s*[:：]|데모용|더미\s*(?:데이터|텍스트)|[Ll]orem ipsum|테스트\s*계정|예시\s*데이터|가상(?:의)?\s*(?:예시|데이터|시세|계좌)|미리보기\s*:/
/** 약관·법적 고지는 합쇼체가 관례다 — 섞임에서 뺀다 */
const LEGAL_COPY = /약관|동의합니다|동의하는 것으로|개인정보|고지|이용에 관한/
/** 짧은 UI 문구만 센다 — 토스트·오류·빈 상태·버튼은 대부분 20자 안팎(레퍼런스 중앙값 4~15자). 긴 설명 문단은 문서의 말투다 */
const SHORT_COPY_CHARS = 40
const TRAILING = /[\s.!?~…·,:;"'”’)\]>›→←]+$/

const endingOf = (text: string): 'haeyo' | 'hapsyo' | null => {
  const t = text.trim().replace(TRAILING, '')
  if (!HANGUL.test(t)) return null
  if (/(니다|니까|십시오|습니까|시오)$/.test(t)) return 'hapsyo'
  if (/(요|죠)$/.test(t)) return 'haeyo'
  return null
}

const STRING_LITERAL = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g
const JSX_TEXT = />([^<>{}]+)</g

/** 글자 속 태그 — 문단 안에 끼어 문장을 조각내므로, 문구를 읽을 때는 지우고 한 문단으로 본다 */
const INLINE_TAG = /<\/?(?:code|kbd|strong|em|b|i|a|span|mark|small|sup|sub|br)\b[^<>]*>/g

/** 화면 문구 후보 — 문자열 리터럴과 태그 사이 글자. 주석·<style> 안은 지운다(줄 번호는 그대로) */
const copyOf = (text: string) => {
  const code = codeWithoutComments(text).replace(/<!--[\s\S]*?-->/g, blank).replace(STYLE_BLOCK, blank).replace(INLINE_TAG, blank)
  const out: Array<{ text: string; line: number }> = []
  for (const match of code.matchAll(STRING_LITERAL)) {
    const inner = match[0].slice(1, -1).replace(/\$\{[^}]*\}/g, '○')
    out.push({ text: inner, line: lineOf(code, match.index ?? 0) })
  }
  for (const match of code.matchAll(JSX_TEXT)) {
    const inner = match[1].replace(/\s+/g, ' ').trim()
    if (inner) out.push({ text: inner, line: lineOf(code, (match.index ?? 0) + 1 + match[1].search(/\S/)) })
  }
  return out
}

const auditCopy = ({ text, push }: { text: string; push: Push }) => {
  const items = copyOf(text)
  const metaLines = new Set<number>()
  for (const item of items) {
    if (!META_COPY.test(item.text) || metaLines.has(item.line)) continue
    metaLines.add(item.line)
    push({ line: item.line, rule: 'meta-copy', severity: 'warn', message: `개발·데모 문구가 화면에 남았다 — "${item.text.trim().slice(0, 40)}"`, fix: '실제 서비스 화면이면 지우고 사용자가 볼 문구만 둔다. 명시적 가상 목업에서 지어낸 실적(고객사·사용자 수·후기)을 알리는 표시라면 화면에 남기고, 이 줄에 예외 주석(layout-audit-ignore: meta-copy — 이유)을 단다 (SKILL.md 사실 정보·references/copy.md)' })
  }
  const haeyo: number[] = []
  const hapsyo: number[] = []
  for (const item of items) {
    const t = item.text.trim()
    if (!HANGUL.test(t) || [...t].length > SHORT_COPY_CHARS || LEGAL_COPY.test(t)) continue
    const ending = endingOf(t)
    if (ending === 'haeyo') haeyo.push(item.line)
    else if (ending === 'hapsyo') hapsyo.push(item.line)
  }
  if (haeyo.length >= 2 && hapsyo.length >= 2) {
    const minority = [...new Set(hapsyo.length <= haeyo.length ? hapsyo : haeyo)].sort((a, b) => a - b)
    push({ line: minority[0], lines: minority, rule: 'mixed-tone', severity: 'warn', message: `말투가 섞였다 — 해요체 ${haeyo.length}·합쇼체 ${hapsyo.length}(${minority.slice(0, 8).join('·')}줄). 잘 만든 앱도 자주 틀리는 곳이지만(화면의 42%), 오류·토스트·제목은 해요체가 76~87%다`, fix: "앱의 말투를 하나로 — 해요체(약관·법적 고지만 합쇼체). 예: '삭제되었습니다' → '삭제했어요', '올바르지 않습니다' → '다시 확인해 주세요' (references/copy.md)" })
  }
}

/* ---------------- 번호 표식 — 01·02·03 기능 목록(screen-conventions.md 랜딩) ---------------- */

const ZERO_PAD_MARKER = /^0([1-9])\.?$/

/** 시중 랜딩 42곳 중 3곳만 기능을 01·02·03 번호 목록으로 보였다. suta 0.6~0.13 랜딩은 6번 모두 그랬다 */
const auditNumberedMarkers = ({ text, push }: { text: string; push: Push }) => {
  const firstLine = new Map<string, number>()
  for (const item of copyOf(text)) {
    const match = item.text.trim().match(ZERO_PAD_MARKER)
    if (match && !firstLine.has(match[1])) firstLine.set(match[1], item.line)
  }
  // 01~03이 다 있어야 목록이다. 01~09가 7개 이상이면 월·시·날짜 고르기 목록이다(기능 목록은 3~6개)
  if (!['1', '2', '3'].every((n) => firstLine.has(n)) || firstLine.size >= 7) return
  const lines = [...firstLine.values()].sort((a, b) => a - b)
  push({ line: lines[0], lines, rule: 'numbered-markers', severity: 'warn', message: `기능 목록에 01·02·03 번호 표식 ${firstLine.size}개 — 시중 SaaS·서비스 랜딩 42곳 중 3곳(7%)만 이렇게 보였다. 번호 + 제목 + 설명만 있는 목록은 AI가 만든 랜딩의 표시다`, fix: '기능마다 그 기능이 보이는 제품 화면 조각을 붙인다 — 글·화면을 좌우로 번갈아 놓은 줄, 탭으로 바뀌는 큰 화면, 크기가 다른 상자 격자. 순서가 있는 단계(가입 절차)면 1·2·3 단계 표시를 쓴다 (screen-conventions.md 랜딩)' })
}

/** 예외 주석을 단 줄은 파일 단위 요약(종류 수·계열 수·척도 밖 간격)에서도 뺀다 — 로고 그림의 브랜드색처럼 이유가 적힌 값이 요약을 다시 켜지 않게 */
const withoutIgnored = ({ tally, ignored }: { tally: Tally; ignored: Set<number> }): Tally => {
  const keep = (lines: number[]) => lines.filter((line) => !ignored.has(line))
  const keepMap = (map: Map<string, number[]>) => new Map([...map].map(([key, lines]) => [key, keep(lines)] as const).filter(([, lines]) => lines.length > 0))
  return {
    sizes: keepMap(tally.sizes),
    weights: keepMap(tally.weights),
    typeRules: new Map([...tally.typeRules].filter(([, rule]) => !ignored.has(rule.weightLine ?? rule.line))),
    radii: keepMap(tally.radii),
    offScale: tally.offScale.filter((o) => !ignored.has(o.line)),
    effects: keep(tally.effects),
    shadows: keepMap(tally.shadows),
    tints: keep(tally.tints),
    hues: keepMap(tally.hues),
    emoji: keepMap(tally.emoji),
    warmAccent: tally.warmAccent,
    coolNeutrals: keep(tally.coolNeutrals),
    coolAccent: tally.coolAccent,
    warmGrounds: keep(tally.warmGrounds),
  }
}

/** 마크업(주석을 지운 JSX·HTML)의 이모지 — 줄마다 모은다 */
const collectEmoji = ({ markup, tally }: { markup: string; tally: Tally }) => {
  markup.split('\n').forEach((text, index) => {
    for (const match of text.matchAll(EMOJI)) remember({ map: tally.emoji, key: match[0], line: index + 1 })
  })
}

/** 상자로 정의된 CSS 클래스·요소 — 모든 소스에서 모은다(CSS 파일의 .card를 TSX의 className="card"가 쓰는 경우) */
/* ---------------- 위 테두리에 올라탄 legend ---------------- */

const BORDER_VISIBLE = (value: string) => !/^(?:none|hidden|0(?:px|rem|em)?)\b/i.test(value.trim())
const TOP_BORDER_PROP = /^border-(?:top|block|block-start)(?:-width)?$/
const ALL_BORDER_PROP = /^border(?:-width)?$/
/** 이 블록이 위쪽에만 테두리를 그리는가 — 네 변 테두리(묶음 상자)는 legend가 선을 끊고 앉는 것이 본래 모양이라 뺀다 */
const hasTopOnlyBorder = (fact: BlockFacts) => {
  let top = false
  let all = false
  for (const { prop, value } of fact.decls) {
    if (ALL_BORDER_PROP.test(prop)) {
      all = BORDER_VISIBLE(value)
      top = all
    } else if (TOP_BORDER_PROP.test(prop)) {
      top = BORDER_VISIBLE(value)
    }
  }
  return top && !all
}
/** legend를 테두리 자리에서 떼어 내는 선언 — 띄우거나(float), 흐름에서 빼거나(absolute·fixed), 상자를 없앤다(contents) */
const detachesLegend = (fact: BlockFacts) =>
  fact.decls.some(({ prop, value }) => (prop === 'float' && !/^none$/i.test(value.trim())) || (prop === 'position' && /^(?:absolute|fixed)$/i.test(value.trim())) || (prop === 'display' && /^contents$/i.test(value.trim())))
const lastKeysWhere = ({ facts, test }: { facts: BlockFacts[]; test: (fact: BlockFacts) => boolean }) => {
  const keys = new Set<string>()
  for (const fact of facts) {
    if (!test(fact)) continue
    for (const selector of splitTopLevel(fact.block.fullSelector)) for (const key of keysOf(anatomyOf(selector).last)) keys.add(key)
  }
  return keys
}
const TW_TOP_BORDER = /^border-t(?:-(?:\d+|\[[^\]]+\]))?$/
const TW_ALL_BORDER = /^border(?:-(?:[1-9]\d*|\[[^\]]+\]))?$/
const TW_DETACHED = /^(?:sr-only|absolute|fixed|contents|float-(?:left|right|start|end))$/

/**
 * fieldset에 위 테두리(구역 사이 띠·구분선)를 주고 그 안에 legend를 두면, 브라우저가 legend를 그 테두리 선 위에 그린다.
 * 제목이 띠에 걸쳐 겹쳐 보인다. fieldset·legend는 묶음의 이름을 낭독기에 전하는 옳은 마크업이라, 태그를 바꾸지 않고 테두리를 옮기게 한다.
 */
const auditLegendOnBorder = ({ markup, facts, push }: { markup: string; facts: BlockFacts[]; push: Push }) => {
  if (!/<legend\b/i.test(markup)) return
  const topBorderKeys = lastKeysWhere({ facts, test: hasTopOnlyBorder })
  const detachedKeys = lastKeysWhere({ facts, test: detachesLegend })
  const fieldsets: boolean[] = [] // 열린 fieldset마다 — 위 테두리가 있는가
  for (const tag of scanTags(markup)) {
    const name = tag.name.toLowerCase()
    if (name !== 'fieldset' && name !== 'legend') continue
    if (tag.closing) {
      if (name === 'fieldset') fieldsets.pop()
      continue
    }
    const plain = classTokensOf(tag.attrs).filter((token) => !token.includes(':'))
    const keys = [...plain.map((c) => `.${c}`), name]
    if (name === 'fieldset') {
      const tailwind = plain.some((c) => TW_TOP_BORDER.test(c) && c !== 'border-t-0') && !plain.some((c) => TW_ALL_BORDER.test(c))
      fieldsets.push(tailwind || keys.some((key) => topBorderKeys.has(key)))
      continue
    }
    if (!fieldsets.at(-1)) continue
    if (keys.some((key) => detachedKeys.has(key)) || plain.some((c) => TW_DETACHED.test(c))) continue
    push({
      line: lineOf(markup, tag.start),
      rule: 'legend-on-border',
      severity: 'error',
      message: '위 테두리가 있는 fieldset 안의 legend — 브라우저가 legend를 테두리 선 위에 그려서 제목이 띠·구분선과 겹친다',
      fix: 'fieldset은 border: 0; margin: 0; padding: 0; min-width: 0으로 걷고, 띠·구분선은 바깥 요소나 fieldset::before에 둔다. 또는 legend에 float: left; width: 100%를 준다(다음 요소에 clear: both)',
    })
  }
}

/* ---------------- 좁은 화면 처리가 없는 표 ---------------- */

const TABLE_PART = /^(?:table|thead|tbody|tfoot|tr|td|th)$/
const TABLE_MIN_COLS = 4
/** 표가 좁아지지 않고 옆으로 넘어가게 하는 최소 폭 — 이보다 작으면 390px 화면에서 넘길 것이 없다 */
const TABLE_SCROLL_MIN_PX = 400
/** 선택자의 모든 마디(조상 포함)가 가리키는 태그·클래스 */
const allKeysOf = (block: CssBlock) =>
  splitTopLevel(block.fullSelector).flatMap((selector) => {
    const { last, ancestors } = anatomyOf(selector)
    return [...ancestors, last].flatMap(keysOf)
  })
const inNarrowQuery = (block: CssBlock) => /^@(?:media|container)\b/i.test(block.selector.trim())

/**
 * 열이 많은 표에 좁은 화면 규칙이 없으면 390px에서 열이 그대로 좁아진다. 이름이 두세 줄로 꺾이고 행 높이가 들쭉날쭉해진다.
 * 렌더해야 보이는 흠이라 코드에서 신호를 본다 — 표의 CSS가 검사 범위에 있는데, 그 표를 좁은 화면에서 다시 놓는 규칙
 * (미디어·컨테이너 쿼리 안의 display)도 옆으로 넘기는 장치(표의 최소 폭 + 넘기는 칸)도 없다.
 * 표의 CSS가 보이지 않으면(다른 파일, 유틸리티 클래스) 판단하지 않는다.
 */
const auditTableSqueeze = ({ markup, facts, push }: { markup: string; facts: BlockFacts[]; push: Push }) => {
  if (!/<table\b/i.test(markup)) return
  type Open = { line: number; own: Set<string>; keys: Set<string>; cols: number; rowDone: boolean; inFirstRow: boolean }
  const open: Open[] = []
  const done: Open[] = []
  for (const tag of scanTags(markup)) {
    const name = tag.name.toLowerCase()
    if (!TABLE_PART.test(name)) continue
    if (name === 'table') {
      if (tag.closing) {
        const table = open.pop()
        if (table) done.push(table)
      } else {
        const own = ['table', ...classTokensOf(tag.attrs).map((c) => `.${c}`)]
        open.push({ line: lineOf(markup, tag.start), own: new Set(own), keys: new Set(own), cols: 0, rowDone: false, inFirstRow: false })
      }
      continue
    }
    const table = open.at(-1)
    if (!table) continue
    if (tag.closing) {
      if (name === 'tr' && table.inFirstRow) {
        table.inFirstRow = false
        table.rowDone = true
      }
      continue
    }
    table.keys.add(name)
    for (const c of classTokensOf(tag.attrs)) table.keys.add(`.${c}`)
    // 열 수는 첫 행(머리 행이 있으면 그 행)의 칸 수다
    if (name === 'tr' && !table.rowDone) table.inFirstRow = true
    if ((name === 'th' || name === 'td') && table.inFirstRow) table.cols += 1
  }
  if (!done.length) return
  const scrolls = facts.some((fact) => fact.decls.some(({ prop, value }) => /^overflow(?:-x)?$/.test(prop) && /\b(?:auto|scroll)\b/i.test(value)))
  for (const table of done) {
    if (table.cols < TABLE_MIN_COLS) continue
    const related = facts.filter((fact) => allKeysOf(fact.block).some((key) => table.keys.has(key)))
    if (!related.length) continue // 이 표의 CSS가 검사 범위에 없다
    const reflowed = related.some((fact) => inNarrowQuery(fact.block) && fact.decls.some(({ prop }) => prop === 'display'))
    // 표 자신에 준 최소 폭만 본다 — 칸 하나의 nowrap이나 다른 요소의 폭은 표를 넘기지 못한다
    const wide = related.some(
      (fact) =>
        splitTopLevel(fact.block.fullSelector).some((selector) => keysOf(anatomyOf(selector).last).some((key) => table.own.has(key))) &&
        fact.decls.some(({ prop, value }) => (prop === 'min-width' && (toPx(unwrapVar(value)) ?? 0) >= TABLE_SCROLL_MIN_PX) || (prop === 'width' && /max-content/i.test(value))),
    )
    if (reflowed || (wide && scrolls)) continue
    push({
      line: table.line,
      rule: 'table-squeeze',
      severity: 'warn',
      message: `열 ${table.cols}개인 표에 좁은 화면 규칙이 없다 — 390px에서 열이 그대로 좁아져 이름이 여러 줄로 꺾이고 행 높이가 들쭉날쭉해진다`,
      fix: '좁은 화면에서 행마다 "이름 + 핵심 값 / 나머지 값 한 줄"로 다시 놓는다(@media에서 tr을 display: grid로, 머리 행은 숨김 글자로). 값은 빼지 않는다. 옆으로 넘기려면 표에 min-width를 주고 감싼 칸에 overflow-x: auto를 주되 이름·핵심 값 열이 첫 화면 안에 있어야 한다',
    })
  }
}

/* ---------------- 글자 앞 색 점으로 표시한 상태 ---------------- */

/** 점으로 보는 크기 — 4~10px. 3px 이하는 선·가운뎃점, 12px 이상은 아이콘·아바타 자리다 */
const DOT_MIN_PX = 4
const DOT_MAX_PX = 10
/** 점이 상태가 아닌 자리 — 페이지 점·안 읽음·배지·알림·스위치·라디오·체크·손잡이·슬라이더·진행·단계·타임라인·범례·차트·글머리·로딩·커서·아바타 위 표시 */
const DOT_NOT_STATUS =
  /carousel|slide|swiper|pagination|pager|page-?dot|(?:^|[-_.\s])dots(?:$|[-_\s:[])|unread|badge|notif|noti(?:$|[-_])|alert-dot|switch|toggle|thumb|knob|handle|slider|range|radio|checkbox|check|progress|stepper|step|timeline|track|node|legend|series|swatch|chart|graph|bullet|marker|feature|list|loader|loading|spinner|pulse|typing|cursor|caret|avatar|presence|online|map/i
/** 상태로 보는 이름 — CSS만 있고 쓰는 곳을 모를 때는 이 이름의 점만 알린다 */
const DOT_STATUS_NAME = /status|state|condition/i
/** var() 이름이 상태 색인가 — 값을 모르는 변수(폴백 없음)도 이 이름이면 유채색으로 본다 */
const STATUS_COLOR_VAR = /--[\w-]*(?:danger|success|warning|error|positive|negative|caution|info|green|red|orange|yellow|amber|blue|accent|primary|brand|attention)/i

const dotSizePx = (value: string) => toPx(unwrapVar(value).toLowerCase())
const isRoundDot = ({ raw, size }: { raw: string; size: number }) => {
  if (raw === '50%' || raw === '100%' || /full|pill|round|circle/.test(raw)) return true
  const px = toPx(raw)
  return px != null && px * 2 >= size
}
/** 회색 글자·선 변수 — 폴백 없이 써도 무채색으로 본다(가운뎃점·구분 점) */
const NEUTRAL_COLOR_VAR = /--[\w-]*(?:text|line|muted|gray|grey|neutral|subtle|tertiary|secondary|border|divider|canvas|surface)/i

type DotFill = 'color' | 'neutral' | null
/** 채움의 종류 — 유채색이거나 값을 모르는 변수(브랜드·상태 색일 수 있다)면 color, 회색이면 neutral, 채움이 없으면 null */
const dotFillOf = (fact: BlockFacts): DotFill => {
  let fill: DotFill = null
  for (const { prop, value } of fact.decls) {
    if (prop !== 'background' && prop !== 'background-color') continue
    if (GRADIENT.test(value) || /^(?:none|transparent|inherit|initial|unset|currentcolor)$/i.test(value.trim())) {
      fill = null
      continue
    }
    const colors = colorsIn(unwrapVar(value))
    if (colors.length) fill = colors.some((color) => color.a >= 0.5 && isChromatic(color)) ? 'color' : 'neutral'
    else if (/var\(/.test(value)) fill = NEUTRAL_COLOR_VAR.test(value) && !STATUS_COLOR_VAR.test(value) ? 'neutral' : 'color'
    else fill = null
  }
  return fill
}

/** 점 모양인가 — 크기 4~10(가로·세로 모두)에 둥근 모서리, 떠 있지 않음(absolute·fixed는 아이콘·아바타 위 배지) */
const isDotShape = (fact: BlockFacts) => {
  let width: number | null = null
  let height: number | null = null
  const radius = fact.radii.filter(({ prop }) => prop === 'border-radius').at(-1)
  let floating = false
  for (const { prop, value } of fact.decls) {
    if (prop === 'width' || prop === 'inline-size') width = dotSizePx(value)
    else if (prop === 'height' || prop === 'block-size') height = dotSizePx(value)
    else if (prop === 'position' && /^(?:absolute|fixed)$/i.test(value.trim())) floating = true
  }
  if (width == null || height == null || radius == null || floating) return false
  const inRange = (px: number) => px >= DOT_MIN_PX && px <= DOT_MAX_PX
  const size = Math.min(width, height)
  return inRange(width) && inRange(height) && radius.parts.every(({ raw }) => isRoundDot({ raw, size }))
}

const isPseudoDot = (selector: string) => /::?(?:before|after)\s*$/i.test(selector.trim())

const statusDotFinding = (line: number) => ({
  line,
  rule: 'status-dot',
  severity: 'warn' as const,
  message: '글자 앞의 작은 색 점으로 상태를 표시했다 — 점 + 글자는 기준 없이 만든 화면의 표시로 읽히고, 상태가 작은 점의 색에 기댄다',
  fix: '상태는 옅은 회색 작은 칩(+ 글자, 취소·오류만 빨강 글자 — 강조색으로 채우지 않는다)이나 큰 굵은 글자("조리 중이에요")로, 진행은 단계 막대 + 단계 이름으로 (screen-kit .kit-state·.kit-steps). 지도 노선·차트 범례처럼 색이 곧 뜻이면 무시 주석에 이유를 적는다',
})

/** 점 꼴의 클래스와 클래스마다의 채움 — 모양과 색이 다른 규칙(.dot / .dot--ok)에 나뉘어 있어도 함께 본다 */
type DotIndex = { shapes: Set<string>; fills: Map<string, DotFill[]> }
const indexDots = (facts: BlockFacts[]): DotIndex => {
  const shapes = new Set<string>()
  const fills = new Map<string, DotFill[]>()
  for (const fact of facts) {
    const shape = isDotShape(fact)
    const fill = dotFillOf(fact)
    for (const selector of splitTopLevel(fact.block.fullSelector)) {
      if (isPseudoDot(selector) || DOT_NOT_STATUS.test(selector)) continue
      const { classes } = anatomyOf(selector).last
      for (const c of classes) {
        if (shape) shapes.add(c)
        if (fill) fills.set(c, [...(fills.get(c) ?? []), fill])
      }
    }
  }
  return { shapes, fills }
}
/** 한 요소의 클래스들이 색 점인가 — 모양 클래스가 있고, 그 클래스들의 채움 중 하나가 색이다 */
const isColorDot = ({ classes, dots }: { classes: string[]; dots: DotIndex }) =>
  classes.some((c) => dots.shapes.has(c)) && classes.some((c) => (dots.fills.get(c) ?? []).includes('color'))

/** CSS 쪽 — ::before·::after 점은 그 자리에서(점이 붙은 요소의 글자 앞이다). 클래스 점은 마크업이 있으면 마크업에서, 없으면 상태 이름일 때만 */
const auditStatusDotCss = ({ facts, dots, markupClasses, push }: { facts: BlockFacts[]; dots: DotIndex; markupClasses: Set<string>; push: Push }) => {
  for (const fact of facts) {
    if (!isDotShape(fact)) continue
    const selectors = splitTopLevel(fact.block.fullSelector).filter((selector) => !DOT_NOT_STATUS.test(selector))
    const flagged = selectors.some((selector) => {
      if (isPseudoDot(selector)) return dotFillOf(fact) === 'color'
      const { classes } = anatomyOf(selector).last
      if (classes.some((c) => markupClasses.has(c))) return false // 마크업이 판정한다
      // BEM 변형(.status-dot--ok)도 같은 점의 색이다
      const family = [...dots.fills.keys()].filter((name) => classes.some((c) => name === c || name.startsWith(`${c}--`) || name.startsWith(`${c}-`)))
      return classes.some((c) => DOT_STATUS_NAME.test(c)) && family.some((name) => (dots.fills.get(name) ?? []).includes('color'))
    })
    if (flagged) push(statusDotFinding(fact.block.line))
  }
}

const TW_DOT_SIZE = /^(?:w|h|size)-(?:1|1\.5|2|2\.5|\[(?:[4-9]|10)px\])$/
const TW_DOT_FILL = /^bg-(red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink)-\d{2,3}(?:\/\d+)?$/
const isTailwindDot = (tokens: string[]) => {
  const base = tokens.map(baseOf)
  const sized = base.some((t) => /^size-/.test(t) && TW_DOT_SIZE.test(t)) || (base.some((t) => /^w-/.test(t) && TW_DOT_SIZE.test(t)) && base.some((t) => /^h-/.test(t) && TW_DOT_SIZE.test(t)))
  return sized && base.includes('rounded-full') && base.some((t) => TW_DOT_FILL.test(t)) && !base.some((t) => /^(?:absolute|fixed)$/.test(t))
}

const INLINE_TEXT_TAG = /^(?:span|b|strong|em|small|i|time|bdi)$/i

/** 빈 점 요소 다음이 글자인가 — 글자·JSX 식({status})이 오거나, 글자를 담은 인라인 태그가 온다. 다음 블록·버튼·닫는 태그면 아니다 */
const textFollows = (markup: string, from: number) => {
  const rest = markup.slice(from).replace(/^\s+/, '')
  if (!rest) return false
  if (rest[0] !== '<') return !/^[)}\]]/.test(rest) && !/^\{\s*\/\*/.test(rest)
  const next = rest.match(/^<([A-Za-z][\w.]*)[^>]*>\s*([^<\s])/)
  return next != null && INLINE_TEXT_TAG.test(next[1])
}

/** 마크업 쪽 — 점 클래스나 Tailwind 점이 빈 요소로 쓰이고, 바로 뒤에 글자가 온다. 조상이 범례·캐러셀·타임라인이면 뺀다 */
const auditStatusDotMarkup = ({ markup, dots, push }: { markup: string; dots: DotIndex; push: Push }) => {
  const tags = scanTags(markup)
  const stack: { name: string; classes: string[] }[] = []
  tags.forEach((tag, index) => {
    const name = tag.name
    if (tag.closing) {
      const at = stack.map((open) => open.name).lastIndexOf(name)
      if (at >= 0) stack.length = at
      return
    }
    const classes = classTokensOf(tag.attrs)
    const isDot = isColorDot({ classes, dots }) || isTailwindDot(classes)
    if (isDot && !classes.some((c) => DOT_NOT_STATUS.test(c)) && !stack.some((open) => open.classes.some((c) => DOT_NOT_STATUS.test(c)))) {
      // 빈 요소인가 — 스스로 닫거나, 바로 다음 태그가 자기 닫는 태그이고 사이에 글자가 없다
      const closer = tags[index + 1]
      const end = tag.selfClosing ? tag.end : closer && closer.closing && closer.name === name && !markup.slice(tag.end, closer.start).trim() ? closer.end : null
      if (end != null && textFollows(markup, end)) push(statusDotFinding(lineOf(markup, tag.start)))
    }
    if (!tag.selfClosing) stack.push({ name, classes })
  })
}

/* ---------------- 상태·등급 값의 강조색 채움 ----------------
 * 강조색 채움은 주 행동 버튼·고른 것·순위·개수 같은 작은 표식에만 쓴다. 상태·등급 같은 데이터 값을 같은 채움으로 그리면
 * 행동과 값이 같은 무게로 읽힌다 — 커머스 밖 진단(2026-12-01)에서 목록 행의 상태 선택 "진행 중"이 화면에서 가장 무거운 요소가 됐고,
 * 고객 표의 VIP 등급이 검정 칩이 됐다. 이름(상태·등급)과 값(채움 + 흰 글자)이 함께 있을 때만 알린다 — 둘 중 하나만으로는 뜻을 모른다 */

/** 데이터 값의 이름 — 클래스를 붙임표·밑줄·대문자로 나눈 낱말 하나가 이것이면 상태·등급 요소다(statement·estate는 낱말이 달라 빠진다) */
const VALUE_NAME = /^(?:status|state|grade|tier|level|vip|membership)$/i
/** 고른 것 — 고른 칩·탭·옵션은 채움이 맞다 */
const PICKED = /\[aria-(?:pressed|selected|checked)=["']?true["']?\]|\[aria-current(?:=[^\]]+)?\]|:checked|\.(?:is-)?(?:selected|active|current|picked|on)(?![\w-])/i
const NEAR_BLACK_L = 0.4
const WHITE_L = 0.9
/** 강조색 위 글자·밝은 면 변수 — 값을 모르면 이 이름으로 흰 글자로 본다 */
const LIGHT_TEXT_VAR = /^--(?:color-)?(?:on-(?:accent|primary|brand|ink|dark)|surface|white|inverse(?:-text)?|text-inverse|text-on-accent)$/
/** 버튼의 누름·로딩 상태(press-state·button-state) — 데이터 값이 아니라 행동의 상태다 */
const ACTION_WORD = /^(?:btn|button|cta|action|press|submit)$/i
/** 면 역할 변수 — 어두운 테마에서는 면 자체가 거의 검정이다. 강조색 채움이 아니다 */
const SURFACE_VAR = /^--(?:color-)?(?:surface|bg|background|canvas|panel|card|base|page|body)(?:-[\w-]+)?$/
/** 어두운 테마 선택자 — 그 테마의 면은 원래 어둡다 */
const DARK_THEME = /\[data-(?:theme|mode|color-scheme)=["']?dark["']?\]|\.(?:dark|theme-dark|dark-mode)(?![\w-])/i

/** 파일 안 사용자 정의 속성 — 먼저 나온 정의(:root 등)를 쓴다 */
const customPropsOf = (facts: BlockFacts[]) => {
  const defs = new Map<string, string>()
  for (const { decls } of facts) for (const { prop, value } of decls) if (prop.startsWith('--') && !defs.has(prop)) defs.set(prop, value.trim())
  return defs
}

/** 값 → 색과 거쳐 간 변수 이름들. var(--x, 대체값)은 파일 안 정의가 있으면 그것을, 없으면 대체값을 따른다 */
const traceColor = ({ value, defs, depth = 0 }: { value: string; defs: Map<string, string>; depth?: number }): { color: Rgba | null; vars: string[] } => {
  const match = value.trim().match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]+))?\)$/)
  if (!match || depth > 6) {
    // 이름 색 white·black은 유채색 표(NAMED_COLORS)에 없다
    const word = value.trim().toLowerCase()
    const color = word === 'white' ? hexToRgba('fff') : word === 'black' ? hexToRgba('000') : (colorsIn(value)[0] ?? null)
    return { color, vars: [] }
  }
  const [, name, fallback] = match
  const next = defs.get(name) ?? fallback
  const inner = next ? traceColor({ value: next, defs, depth: depth + 1 }) : { color: null, vars: [] }
  return { color: inner.color, vars: [name, ...inner.vars] }
}

const filledStatusFinding = (line: number): Omit<Finding, 'file'> => ({
  line,
  rule: 'filled-status',
  severity: 'warn',
  message: '상태·등급 같은 데이터 값을 강조색이나 거의 검정으로 채우고 흰 글자를 얹었다 — 주 버튼과 같은 무게라 행동과 값이 구별되지 않고, 화면에서 가장 무거운 요소가 상태가 된다',
  fix: '강조색 채움은 주 행동 버튼·고른 것(칩·날짜·켜진 스위치)·순위·개수 표식에만. 상태·등급은 글자(굵기)·옅은 회색 칩·윤곽선으로, 행 안의 상태 선택은 윤곽선 꼴로. 관리 표·긴 목록은 정상 값은 글자, 손봐야 할 예외(연체·휴면·실패)만 칩이나 빨강 글자 (screen-kit .kit-state·.kit-status)',
})

const auditFilledStatus = ({ facts, push }: { facts: BlockFacts[]; push: Push }) => {
  const defs = customPropsOf(facts)
  for (const fact of facts) {
    const selectors = splitTopLevel(fact.block.fullSelector).filter((selector) => {
      if (/::?(?:before|after|placeholder|marker)\b/i.test(selector) || PICKED.test(selector) || DARK_THEME.test(selector)) return false
      const { last } = anatomyOf(selector)
      const words = last.classes.flatMap(wordsOf)
      if (words.some((word) => ACTION_WORD.test(word))) return false
      return last.tag === 'select' || words.some((word) => VALUE_NAME.test(word))
    })
    if (selectors.length === 0) continue
    const background = fact.decls.filter(({ prop }) => prop === 'background' || prop === 'background-color').at(-1)
    const text = fact.decls.filter(({ prop }) => prop === 'color').at(-1)
    if (!background || !text) continue
    const fill = traceColor({ value: background.value.replace(/\burl\([^)]*\)/gi, ' ').trim().split(/\s+(?![^(]*\))/)[0] ?? '', defs })
    if (fill.vars.some((name) => SURFACE_VAR.test(name))) continue
    const filledWithAccent = fill.vars.some((name) => ACCENT_VAR.test(name)) || (fill.color != null && fill.color.a > 0.5 && oklchOf(fill.color).L < NEAR_BLACK_L && oklchOf(fill.color).C < 0.05)
    if (!filledWithAccent) continue
    const ink = traceColor({ value: text.value, defs })
    const lightText = (ink.color != null && ink.color.a > 0.5 && oklchOf(ink.color).L > WHITE_L) || (ink.color == null && ink.vars.some((name) => LIGHT_TEXT_VAR.test(name)))
    if (lightText) push(filledStatusFinding(background.line))
  }
}

/* ---------------- 없는 토큰 (unknown-token) ---------------- */

const BARE_VAR = /var\(\s*(--[A-Za-z_][\w-]*)\s*\)/g
/** 값을 받는 CSS 속성 — 스크립트의 글이 스타일 값인지 볼 때 쓴다(안내 문구의 객체 키는 여기 없다) */
const STYLE_PROP =
  /^(?:--[\w-]+|(?:padding|margin|inset|border|background|outline|font|text|grid|flex|transition|animation|scroll|column|line|letter|word|stop|caret|accent|flood|mask|clip|overflow)(?:-[a-z-]+)?|(?:min-|max-)?(?:width|height|inline-size|block-size)|top|right|bottom|left|(?:row-|column-)?gap|color|fill|stroke(?:-width)?|box-shadow|filter|backdrop-filter|transform|translate|scale|rotate|z-index|opacity|perspective|aspect-ratio)$/
/** 값 바로 앞의 속성 이름 — `padding: 4px var(`, `style.padding = 'var(`, `setProperty('padding', 'var(` */
const PROP_BEFORE = /(?:^|[^\w-])(--[\w-]+|[A-Za-z][\w-]*)(['"`]?)\]?\s*[:=,]\s*['"`]?[^;:{}<>'"`=]*$/
const TW_VALUE_BEFORE = /[\w-]-\[[^\s\]'"`]*$/
const TW_SHORT_VAR = /[\w-]-\((--[A-Za-z_][\w-]*)\)/g
/** 색·모양을 바로 받는 SVG 속성 */
const SVG_VALUE_ATTR = /(?:^|\s)(?:fill|stroke|stop-?[cC]olor|color)\s*=\s*/

type TokenUse = { name: string; line: number; prop: string | null }

const kebabOf = (prop: string) => (prop.startsWith('--') ? prop : prop.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`))
const stylePropBefore = (before: string) => {
  const prop = kebabOf(before.match(PROP_BEFORE)?.[1] ?? '')
  return STYLE_PROP.test(prop) ? prop : null
}

/** 대체값 없이 쓴 이름과 그 줄 — CSS는 선언에서, 마크업은 style·class·SVG 속성에서, 스크립트는 스타일 값으로 적은 문자열에서만 본다(설명 글은 쓴 것이 아니다) */
const tokenUsesOf = ({ file, text, css, markup }: Source & { css: string; markup: string }): TokenUse[] => {
  const uses = new Map<number, TokenUse>()
  const add = ({ code, index, name, prop }: { code: string; index: number; name: string; prop: string | null }) => {
    if (!uses.has(index)) uses.set(index, { name, line: lineOf(code, index), prop })
  }
  if (CSS_FILE.test(file) || SFC_FILE.test(file)) {
    const code = blankComments(css).split('\n').map((line) => (/^\s*\/\//.test(line) ? blank(line) : line)).join('\n')
    for (const match of code.matchAll(BARE_VAR)) {
      const before = code.slice(Math.max(0, match.index - 400), match.index)
      add({ code, index: match.index, name: match[1], prop: before.slice(Math.max(before.lastIndexOf(';'), before.lastIndexOf('{'), before.lastIndexOf('}')) + 1).match(/^\s*([\w-]+)\s*:/)?.[1] ?? null })
    }
  }
  if (markup) {
    for (const tag of scanTags(markup)) {
      if (tag.closing || !tag.attrs.includes('--')) continue
      const start = tag.end - 1 - tag.attrs.length
      const valueAt = (name: RegExp) => {
        const value = attrValue({ attrs: tag.attrs, name })
        return value == null ? null : { value, from: start + tag.attrs.indexOf(value, tag.attrs.search(name)) }
      }
      for (const found of [valueAt(/(?:^|\s):?style\s*=\s*/), valueAt(SVG_VALUE_ATTR)]) {
        for (const match of found?.value.matchAll(BARE_VAR) ?? []) add({ code: markup, index: (found?.from ?? 0) + match.index, name: match[1], prop: stylePropBefore(found?.value.slice(0, match.index) ?? '') })
      }
      const classes = valueAt(/(?:^|\s)(?:className|class|:class)\s*=\s*/)
      for (const match of classes?.value.matchAll(BARE_VAR) ?? []) if (TW_VALUE_BEFORE.test(classes?.value.slice(0, match.index) ?? '')) add({ code: markup, index: (classes?.from ?? 0) + match.index, name: match[1], prop: null })
      for (const match of classes?.value.matchAll(TW_SHORT_VAR) ?? []) add({ code: markup, index: (classes?.from ?? 0) + match.index, name: match[1], prop: null })
    }
  }
  // 스크립트 — 문자열 안의 값만. JSX의 style·class는 위에서 이미 보았고 자리가 같아 두 번 세지 않는다
  const scripts = SFC_FILE.test(file) ? keepOnly({ text, pattern: SCRIPT_BLOCK }) : JSX_FILE.test(file) || (SCRIPT_FILE.test(file) && !DECLARATION_FILE.test(file)) ? text : ''
  if (scripts.includes('var(')) {
    const code = codeWithoutComments(scripts)
    for (const literal of code.matchAll(STRING_LITERAL)) {
      for (const match of literal[0].matchAll(BARE_VAR)) {
        const index = literal.index + match.index
        // 이름 뒤에 바로 글자가 이어지면 문장이다("var(--space-10)을 쓰면")
        if (/[\p{L}\d]/u.test(code[index + match[0].length] ?? '')) continue
        const before = code.slice(Math.max(0, index - 200), index)
        const prop = stylePropBefore(before)
        if (prop || TW_VALUE_BEFORE.test(before)) add({ code, index, name: match[1], prop })
      }
    }
  }
  return [...uses.values()].sort((a, b) => a.line - b.line)
}

/** 없는 이름마다 파일에 한 번 — 나온 줄을 모두 적는다 */
const auditUnknownTokens = ({ uses, missing, names, ignored, push }: { uses: TokenUse[]; missing: ReadonlySet<string>; names: ReadonlySet<string>; ignored: ReadonlySet<number>; push: Push }) => {
  const byName = new Map<string, TokenUse[]>()
  for (const use of uses) if (missing.has(use.name) && !ignored.has(use.line)) byName.set(use.name, [...(byName.get(use.name) ?? []), use])
  for (const [name, places] of byName) {
    const lines = [...new Set(places.map((use) => use.line))]
    const props = [...new Set(places.flatMap((use) => use.prop ?? []))].slice(0, 3)
    const near = nearTokens({ name, names })
    const where = lines.length > 1 ? `(${lines.length}곳: ${lines.slice(0, 8).join('·')}${lines.length > 8 ? '…' : ''}줄)` : ''
    const step = name.match(/^--space-(\d+)$/)?.[1]
    push({
      line: lines[0],
      lines,
      rule: 'unknown-token',
      severity: 'warn',
      message: `var(${name}) — 어디에도 선언이 없는 토큰이다. 대체값도 없어 브라우저가 이 선언${props.length > 0 ? `(${props.join('·')})` : ''}을 통째로 버린다(여백은 0, 색·글자는 물려받은 값)${where}${near.length > 0 ? `. 가까운 이름은 ${near.join('이나 ')}` : ''}`,
      fix: `${near.length > 0 ? `있는 이름으로 바꾼다 — ${near.join('이나 ')}` : '토큰 파일(layout-tokens.css·motion-tokens.css)에 있는 이름으로 바꾼다'}. 이 값이 꼭 필요하면 :root에 선언하거나 대체값을 함께 적는다 — var(${name}, ${step ? `${Number(step) * 4}px` : '값'})`,
    })
  }
}

/** 상자를 만드는 선택자들 — 마지막 요소의 첫 클래스(없으면 태그)로 찾는다 */
const collectBoxRules = (factsByFile: BlockFacts[][]): BoxRules => {
  const rules: BoxRules = new Map()
  for (const fact of factsByFile.flat()) {
    if (!fact.isBox) continue
    for (const selector of splitTopLevel(fact.block.fullSelector).flatMap(expandSelector)) {
      const rule = boxRuleOf({ selector, floating: isFloatingBlock(fact) })
      if (isExcludedCompound(rule.last)) continue
      const key = rule.last.classes[0] ? `.${rule.last.classes[0]}` : rule.last.tag
      if (key) rules.set(key, [...(rules.get(key) ?? []), rule])
    }
  }
  return rules
}

/** project는 검사 범위 밖(같은 프로젝트의 다른 파일)에서 찾은 토큰 선언이다. 파일 하나만 검사할 때 없는 토큰을 가리는 데 쓴다 */
export const auditLayout = (sources: Source[], { project = null }: { project?: ProjectTokens | null } = {}): Finding[] => {
  const findings: Finding[] = []
  const parsed = sources.map((source) => {
    const parts = partsOf(source)
    const tally = newTally()
    return { source, parts, tally, blocks: parts.css ? blocksFor(parts.css) : [] }
  })
  // 서비스의 꼴은 따로 둔 파일(identity.css)에 적는 일이 많다 — 이 파일이 선언하지 않은 역할은 함께 검사한 파일의 선언을 따른다
  const sharedRoles = radiusVarsOf(parsed.flatMap((p) => p.blocks)).roles
  const prepared = parsed.map((p) => {
    const own = radiusVarsOf(p.blocks)
    const radiusVars: RadiusVars = { locals: own.locals, roles: mergeRoles({ own: own.roles, shared: sharedRoles }) }
    return { ...p, radiusVars, facts: p.blocks.map((block) => factsOf({ ...block, vars: radiusVars })) }
  })
  const boxRules = collectBoxRules(prepared.map((p) => p.facts))
  const displayRules = collectDisplayRules(prepared.map((p) => p.facts))
  // 위치는 상자와 다른 블록에 적는 일이 많다(.close { position: absolute }) — 클래스가 맞는 규칙만 본다
  const floating = displayRules.filter(({ compound, position }) => compound.classes.length > 0 && position != null && /^(absolute|fixed)$/.test(position)).map(({ compound }) => compound)
  const isFloating = (compound: Compound) => floating.some(({ classes }) => classes.every((c) => compound.classes.includes(c)))
  const remBase = remBaseOf(prepared.flatMap((p) => p.facts))
  const allFacts = prepared.flatMap((p) => p.facts)
  const dots = indexDots(allFacts)
  const markupClasses = new Set(prepared.flatMap((p) => (p.parts.markup ? scanTags(p.parts.markup).flatMap((tag) => (tag.closing ? [] : classTokensOf(tag.attrs))) : [])))
  const { missing, declared } = missingTokens({ texts: sources.map(({ text }) => text), project })
  const tokenNames = [...declared].some((name) => SUTA_TOKENS.has(name)) ? declared : SUTA_TOKENS

  for (const { source, parts, tally, facts, radiusVars } of prepared) {
    const script = (JSX_FILE.test(source.file) || SCRIPT_FILE.test(source.file)) && !DECLARATION_FILE.test(source.file)
    const copyTarget = script || SFC_FILE.test(source.file)
    if (!parts.css && !parts.markup && !copyTarget) continue
    const ignored = ignoredLines({ text: source.text, marker: /layout-audit-ignore(?!-file)/ })
    const fileIgnored = new Set([...source.text.matchAll(/layout-audit-ignore-file:\s*([\w-]+)/g)].map((m) => m[1]))
    const push: Push = (finding) => {
      if (!ignored.has(finding.line) && !fileIgnored.has(finding.rule)) findings.push({ file: source.file, ...finding })
    }
    if (missing.size > 0) auditUnknownTokens({ uses: tokenUsesOf({ ...source, ...parts }), missing, names: tokenNames, ignored, push })
    auditCssFacts({ facts, boxRules, isFloating, tally, push, remBase })
    auditStatusDotCss({ facts, dots, markupClasses, push })
    auditFilledStatus({ facts, push })
    const scriptText = SFC_FILE.test(source.file) ? [...source.text.matchAll(SCRIPT_BLOCK)].map((m) => m[0]).join('\n') : ''
    auditFrameOverflow({ facts, allFacts, text: source.text, markup: parts.markup, script: scriptText, push })
    if (parts.markup) {
      auditMarkup({ markup: parts.markup, boxRules, isFloating, tally, push, remBase, radiusVars })
      auditStackedButtons({ markup: parts.markup, rules: displayRules, push })
      auditLegendOnBorder({ markup: parts.markup, facts: allFacts, push })
      auditTableSqueeze({ markup: parts.markup, facts: allFacts, push })
      auditStatusDotMarkup({ markup: parts.markup, dots, push })
      collectEmoji({ markup: parts.markup, tally })
    }
    auditColorRoles({ facts, text: source.text, markup: parts.markup, script, tally, push })
    auditCvdPairs({ facts, allFacts, push })
    if (copyTarget) {
      auditCopy({ text: source.text, push })
      auditNumberedMarkers({ text: source.text, push })
    }
    summarizeTally({ tally: withoutIgnored({ tally, ignored }), radiusVars, push })
  }
  return sortFindings(findings)
}
