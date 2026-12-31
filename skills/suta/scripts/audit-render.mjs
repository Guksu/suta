#!/usr/bin/env node
/**
 * suta 렌더 검사 CLI — 실제 Chromium 브라우저로 URL이나 로컬 HTML을 열어 계산된 스타일·좌표 기반 결함을 잡는다.
 *
 *   node audit-render.mjs http://localhost:5173/suta/
 *   node audit-render.mjs ./dist/index.html --widths 320,390,1280
 *   node audit-render.mjs --url ./page.html --click ".kit-desk-open" --wait 300 --json
 *
 * 검사 항목(8가지):
 *   horizontal-overflow · tiny-text · small-touch-target · clipped-text · occluded-content · low-contrast · text-overlap · missing-token
 * 사진 위 글자의 대비는 글자를 지우고 찍은 화면의 픽셀로 잰다. 덮였거나 움직이거나 쪽이 길어 재지 못한 글자는 폭마다 한 줄로 알린다(unread-text, warn).
 * 재지 못하는 것: iframe과 웹 컴포넌트(shadow DOM) 안의 글자. 형제가 깐 색 면 위의 글자는 조상의 바탕색으로 기준에 못 미칠 때만 픽셀로 확인한다 — 조상이 흰 바탕이라 통과한 짙은 글자가 짙은 면에 놓인 것은 놓친다
 * missing-token은 값이 없는 변수를 대체값 없이 써서 브라우저가 버린 선언이다(토큰 파일을 불러오지 않은 화면). suta 토큰이면 error, 다른 이름과 움직임 토큰은 warn.
 * 잰 화면이 실제 화면인지도 본다:
 *   empty-page(글자도 누를 것도 없음 — 재지 못하는 그림·캔버스만 있으면 warn) · resource-failed(화면 자신의 스타일을 받지 못하면 error, 스크립트·그림·다른 곳의 파일은 warn)
 *
 * 드라이버 탐색 순서:
 *   1) playwright / playwright-core (cwd · 스크립트 상위 · BENCH_NODE_PATH · npm root -g)
 *   2) 로컬 Chrome / Chromium 실행 파일 직접 제어(Node 22 내장 WebSocket + CDP, 추가 패키지 불필요)
 *   3) 둘 다 없거나 SUTA_RENDER_DISABLE_BROWSER=1 이면 설치 안내를 출력하고 종료 코드 2로 깔끔히 종료
 *
 * 종료 코드: 통과 0, error 1건 이상 1, 사용법 오류·브라우저 미설치·페이지를 열지 못함·모든 폭에서 --click 대상을 누르지 못함 2.
 */
import { execSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createResourceLog,
  evaluateRenderReport,
  findTextOverlaps,
  formatRenderReport,
  isTooPale,
  normalizeTargetUrl,
  parseWidths,
  readBackdrop,
  readBudget,
} from './renderAuditCore.ts'
import { SUTA_TOKENS } from '../patterns/layout-audit/assets/tokenNames.ts'

const DEFAULT_WIDTHS = [320, 390, 1280]
const DEFAULT_LOCALE = 'ko-KR'
const DEFAULT_WAIT_MS = 250

const USAGE = [
  '사용:',
  '  node audit-render.mjs <URL|HTML파일> [--widths 320,390,1280] [--locale ko-KR] [--wait 250] [--click <선택자>] [--json]',
  '  node audit-render.mjs --url <URL|HTML파일> [--widths 320,390,1280] [--locale ko-KR] [--wait 250] [--click <선택자>] [--json]',
].join('\n')

const BROWSER_GUIDE = [
  '렌더 검사를 실행할 Chromium/Playwright 브라우저를 찾지 못했다.',
  '',
  '설치 또는 경로 지정 방법:',
  '  1) Playwright 설치: npm i --no-save playwright && npx playwright install chromium',
  '  2) 시스템 Chrome/Chromium 지정: CHROME_PATH=/usr/bin/google-chrome node audit-render.mjs <URL|HTML파일>',
  '',
  '브라우저가 없는 환경에서도 정적 검사는 그대로 쓸 수 있다:',
  '  node audit.mjs <폴더|파일>',
].join('\n')

const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

const failUsage = (message) => {
  if (message) console.error(message)
  console.error(USAGE)
  process.exit(2)
}

const failNoBrowser = (reason) => {
  if (reason) console.error(`안내: ${reason}`)
  console.error(BROWSER_GUIDE)
  process.exit(2)
}

/** CLI 인자를 순회해 대상 URL·뷰포트 폭·대기 시간·클릭 선택자·JSON 모드를 분리한다 */
const parseArgs = (argv) => {
  let target = ''
  let widths = DEFAULT_WIDTHS
  let locale = DEFAULT_LOCALE
  let waitMs = DEFAULT_WAIT_MS
  let clickSelector = ''
  let json = false

  const takeValue = ({ flag, index, inline }) => {
    if (inline !== undefined) {
      if (!inline) failUsage(`${flag} 값이 비어 있다.`)
      return { value: inline, nextIndex: index }
    }
    const next = argv[index + 1]
    if (!next || next.startsWith('--')) failUsage(`${flag} 뒤에 값이 필요하다.`)
    return { value: next, nextIndex: index + 1 }
  }

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--url' || arg.startsWith('--url=')) {
      const inline = arg.startsWith('--url=') ? arg.slice('--url='.length) : undefined
      const taken = takeValue({ flag: '--url', index: i, inline })
      target = taken.value
      i = taken.nextIndex
    } else if (arg === '--widths' || arg.startsWith('--widths=')) {
      const inline = arg.startsWith('--widths=') ? arg.slice('--widths='.length) : undefined
      const taken = takeValue({ flag: '--widths', index: i, inline })
      try {
        widths = parseWidths(taken.value)
      } catch (error) {
        failUsage(error instanceof Error ? error.message : String(error))
      }
      i = taken.nextIndex
    } else if (arg === '--locale' || arg.startsWith('--locale=')) {
      const inline = arg.startsWith('--locale=') ? arg.slice('--locale='.length) : undefined
      const taken = takeValue({ flag: '--locale', index: i, inline })
      locale = taken.value
      i = taken.nextIndex
    } else if (arg === '--wait' || arg.startsWith('--wait=')) {
      const inline = arg.startsWith('--wait=') ? arg.slice('--wait='.length) : undefined
      const taken = takeValue({ flag: '--wait', index: i, inline })
      const parsed = Number.parseInt(taken.value, 10)
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 30000) {
        failUsage(`--wait 값은 0~30000(ms) 사이 정수여야 한다: ${taken.value}`)
      }
      waitMs = parsed
      i = taken.nextIndex
    } else if (arg === '--click' || arg.startsWith('--click=')) {
      const inline = arg.startsWith('--click=') ? arg.slice('--click='.length) : undefined
      const taken = takeValue({ flag: '--click', index: i, inline })
      clickSelector = taken.value
      i = taken.nextIndex
    } else if (arg === '--json') {
      json = true
    } else if (arg === '--help' || arg === '-h') {
      console.log(USAGE)
      process.exit(0)
    } else if (arg.startsWith('--')) {
      failUsage(`알 수 없는 옵션: ${arg}`)
    } else if (!target) {
      target = arg
    } else {
      failUsage(`검사 대상은 하나만 지정할 수 있다: ${arg}`)
    }
  }

  if (!target) failUsage('검사할 URL 또는 로컬 HTML 파일 경로가 필요하다.')
  return { target, widths, locale, waitMs, clickSelector, json }
}

/** 로컬 파일 경로인 경우 실제 파일이 있는지 먼저 확인해 브라우저 오류 대신 명확한 안내를 낸다 */
const resolveAndVerifyTarget = (target) => {
  const trimmed = target.trim()
  if (!/^(https?|file):\/\//i.test(trimmed)) {
    const absPath = resolve(process.cwd(), trimmed)
    if (!existsSync(absPath)) failUsage(`HTML 파일을 찾을 수 없다: ${trimmed}`)
  }
  try {
    return normalizeTargetUrl({ target: trimmed, cwd: process.cwd() })
  } catch (error) {
    failUsage(error instanceof Error ? error.message : String(error))
  }
}

/** 시스템에 설치된 Chrome·Chromium 또는 Playwright 캐시 바이너리 경로를 찾는다 */
const findBrowserExecutable = () => {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROME_EXECUTABLE,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter(Boolean)

  for (const path of candidates) {
    if (existsSync(path)) return path
  }

  // Playwright가 내려받은 브라우저 캐시가 있으면 시스템 Chrome 없이도 CDP로 구동할 수 있다
  const cacheRoots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    '/opt/ms-playwright',
    join(homedir(), '.cache', 'ms-playwright'),
  ].filter(Boolean)

  for (const root of cacheRoots) {
    if (!existsSync(root)) continue
    try {
      const entries = readdirSync(root).filter((name) => name.startsWith('chromium-')).sort().reverse()
      for (const entry of entries) {
        const linux64 = join(root, entry, 'chrome-linux', 'chrome')
        if (existsSync(linux64)) return linux64
        const linux64Alt = join(root, entry, 'chrome-linux64', 'chrome')
        if (existsSync(linux64Alt)) return linux64Alt
      }
    } catch {
      /* 읽기 권한 없는 캐시 폴더는 건너뛴다 */
    }
  }
  return ''
}

/** cwd·스크립트 상위 폴더·BENCH_NODE_PATH·전역 npm 경로에서 playwright 또는 playwright-core를 찾는다 */
const locatePlaywright = () => {
  const req = createRequire(import.meta.url)
  const scriptDir = dirname(fileURLToPath(import.meta.url))
  const globalRoot = (() => {
    try {
      return execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    } catch {
      return ''
    }
  })()

  const bases = [
    process.cwd(),
    scriptDir,
    resolve(scriptDir, '..'),
    resolve(scriptDir, '../..'),
    resolve(scriptDir, '../../..'),
    ...(process.env.BENCH_NODE_PATH ?? '').split(delimiter),
    globalRoot,
  ].filter(Boolean)

  for (const pkgName of ['playwright', 'playwright-core']) {
    for (const base of bases) {
      try {
        return { pkgName, resolved: req.resolve(pkgName, { paths: [base] }), req }
      } catch {
        /* 다음 탐색 위치로 계속 */
      }
    }
  }
  return null
}

/**
 * 브라우저 내부에서 실행되는 순수 탐침 수집 함수 — 외부 클로저를 참조하지 않고 독립 동작한다.
 * DOM 좌표·계산된 스타일·합성 배경색·오클루더(떠 있는 패널·하단 고정 바)를 모아 ViewportProbe를 반환한다.
 */
const collectViewportProbe = async ({ width, height }) => {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {})
  }

  const nextFrames = () =>
    new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'META', 'LINK', 'HEAD', 'TITLE'])

  const classListOf = (el) => {
    const raw = typeof el.className === 'string' ? el.className : el.className?.baseVal ?? ''
    return raw.trim().split(/\s+/).filter(Boolean)
  }

  const selectorOf = (el) => {
    const tag = el.tagName.toLowerCase()
    if (el.id) return `${tag}#${el.id}`
    const classes = classListOf(el).slice(0, 2)
    if (classes.length > 0) return `${tag}.${classes.join('.')}`
    const parent = el.parentElement
    if (!parent || parent === document.body || parent === document.documentElement) return tag
    const pTag = parent.tagName.toLowerCase()
    const pClass = classListOf(parent)[0]
    return `${pClass ? `${pTag}.${pClass}` : pTag} > ${tag}`
  }

  const isVisible = (el) => {
    if (!el || SKIP_TAGS.has(el.tagName)) return false
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number.parseFloat(cs.opacity) <= 0) return false
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }

  const ownText = (el) =>
    [...el.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent ?? '')
      .join('')
      .trim()

  // oklch()·oklab()·color()는 계산된 값도 rgb()로 바뀌지 않는다(Tailwind 4의 기본 색, color-mix) — 1×1 캔버스에 칠해 읽는다
  const painter = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const readColors = new Map()
  const readByPainting = (raw) => {
    if (!painter) return null
    const slash = raw.match(/\/\s*([\d.]+)(%?)\s*\)$/)
    painter.fillStyle = '#010203'
    painter.fillStyle = slash ? `${raw.slice(0, slash.index)})` : raw
    if (painter.fillStyle === '#010203') return null
    painter.fillRect(0, 0, 1, 1)
    const [r, g, b] = painter.getImageData(0, 0, 1, 1).data
    return { r, g, b, a: slash ? Number(slash[1]) / (slash[2] ? 100 : 1) : 1 }
  }
  const parseRgbColor = (raw) => {
    if (!raw || raw === 'transparent' || raw === 'none') return { r: 0, g: 0, b: 0, a: 0 }
    const m = raw.match(/^rgba?\(\s*([^)]+)\s*\)$/i)
    if (!m) {
      if (!readColors.has(raw)) readColors.set(raw, readByPainting(raw.trim()))
      return readColors.get(raw)
    }
    const parts = m[1].split(/[ ,/]+/).filter(Boolean).map(Number.parseFloat)
    if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN)) return null
    const a = parts.length > 3 && !Number.isNaN(parts[3]) ? parts[3] : 1
    return { r: parts[0], g: parts[1], b: parts[2], a }
  }

  const blend = ({ fg, bg }) => {
    const outA = fg.a + bg.a * (1 - fg.a)
    if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 }
    return {
      r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / outA,
      g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / outA,
      b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / outA,
      a: outA,
    }
  }

  /** 그라데이션 배경의 색상 정지점 평균을 계산해 배경색이 transparent일 때 생기는 거짓 대비 오류를 줄인다 */
  const gradientColorOf = (bgImage) => {
    const matches = [...bgImage.matchAll(/(?:rgba?|oklch|oklab|lch|lab|color)\([^()]+\)/gi)]
    if (matches.length === 0) return null
    const parsed = matches.map((m) => parseRgbColor(m[0])).filter((c) => c && c.a > 0)
    if (parsed.length === 0) return null
    const sum = parsed.reduce(
      (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b, a: acc.a + c.a }),
      { r: 0, g: 0, b: 0, a: 0 },
    )
    return {
      r: sum.r / parsed.length,
      g: sum.g / parsed.length,
      b: sum.b / parsed.length,
      a: sum.a / parsed.length,
    }
  }

  /** 배경을 글자 모양으로 잘라 글자를 칠하는 요소인가(그라데이션 글자) — 이 배경은 글자 뒤의 바탕이 아니라 글자의 색이다 */
  const paintsInk = (cs) => /\btext\b/.test(cs.backgroundClip) && (cs.backgroundImage !== 'none' || (parseRgbColor(cs.backgroundColor)?.a ?? 0) > 0)

  /** 조상 체인을 따라 반투명 배경을 합성해 글자 뒤에 실제로 놓인 불투명 바탕색을 구한다 */
  const resolveBackground = (el) => {
    const layers = []
    for (let node = el; node; node = node.parentElement) {
      const cs = getComputedStyle(node)
      if (paintsInk(cs)) continue
      const opacity = Number.parseFloat(cs.opacity)
      const factor = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 1

      if (cs.backgroundImage && cs.backgroundImage !== 'none') {
        if (/url\(/i.test(cs.backgroundImage) && layers.length === 0) return ''
        if (/gradient\(/i.test(cs.backgroundImage)) {
          const grad = gradientColorOf(cs.backgroundImage)
          if (grad) {
            const layer = { r: grad.r, g: grad.g, b: grad.b, a: grad.a * factor }
            layers.push(layer)
            if (layer.a >= 0.999) break
          }
        }
      }

      const bg = parseRgbColor(cs.backgroundColor)
      if (bg && bg.a > 0) {
        const layer = { r: bg.r, g: bg.g, b: bg.b, a: bg.a * factor }
        layers.push(layer)
        if (layer.a >= 0.999) break
      }
    }

    const scheme = getComputedStyle(document.documentElement).colorScheme ?? ''
    const darkOnly = /\bdark\b/.test(scheme) && !/\blight\b/.test(scheme)
    let acc = darkOnly ? { r: 18, g: 18, b: 18, a: 1 } : { r: 255, g: 255, b: 255, a: 1 }
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      acc = blend({ fg: layers[i], bg: acc })
    }
    return `rgb(${Math.round(acc.r)}, ${Math.round(acc.g)}, ${Math.round(acc.b)})`
  }

  /** 글자에 칠해지는 색 — 채움(-webkit-text-fill-color)이 color를 이긴다. 채움이 투명한 그라데이션 글자는 그라데이션의 평균색으로 본다 */
  const inkOf = (el, cs) => {
    const fill = parseRgbColor(cs.webkitTextFillColor || cs.color)
    if (fill && fill.a > 0) return fill
    for (let node = el; node; node = node.parentElement) {
      const own = getComputedStyle(node)
      if (paintsInk(own)) return gradientColorOf(own.backgroundImage) ?? parseRgbColor(own.backgroundColor)
    }
    return fill
  }

  const effectiveTextColor = (el, cs) => {
    const fg = inkOf(el, cs)
    if (!fg) return cs.color
    const opacity = Number.parseFloat(cs.opacity)
    const factor = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 1
    const alpha = Math.round(fg.a * factor * 1000) / 1000
    return alpha >= 1 ? `rgb(${Math.round(fg.r)}, ${Math.round(fg.g)}, ${Math.round(fg.b)})` : `rgba(${Math.round(fg.r)}, ${Math.round(fg.g)}, ${Math.round(fg.b)}, ${alpha})`
  }

  const boxOf = (r) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom })
  const docBoxOf = ({ rect, scrollY }) => ({
    left: rect.left,
    right: rect.right,
    top: rect.top + scrollY,
    bottom: rect.bottom + scrollY,
  })
  const intersect = ({ a, b }) => ({
    left: Math.max(a.left, b.left),
    right: Math.min(a.right, b.right),
    top: Math.max(a.top, b.top),
    bottom: Math.min(a.bottom, b.bottom),
  })

  const isSrHidden = (cs) =>
    /rect\(\s*0(px)?[\s,]+0(px)?/.test(cs.clip ?? '') || /^inset\((50|100)%\)$/.test(cs.clipPath ?? '')

  const clipOf = (el) => {
    let clip = null
    let ellipsis = getComputedStyle(el).textOverflow === 'ellipsis'
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const cs = getComputedStyle(node)
      if (cs.textOverflow === 'ellipsis') ellipsis = true
      if (isSrHidden(cs)) return { clip: { left: 0, right: 1, top: 0, bottom: 1 }, ellipsis }
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') return { clip, ellipsis }
      if (cs.overflowX === 'hidden' || cs.overflowX === 'clip') {
        const r = boxOf(node.getBoundingClientRect())
        clip = clip ? intersect({ a: clip, b: r }) : r
      }
      if (cs.position === 'fixed') return { clip, ellipsis }
    }
    return { clip, ellipsis }
  }

  const isPainted = (color) => {
    const parsed = parseRgbColor(color)
    return Boolean(parsed && parsed.a > 0)
  }

  const frameOf = (el) => {
    for (let node = el; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
      const cs = getComputedStyle(node)
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') return null
      const bordered = ['Left', 'Right'].some(
        (side) =>
          Number.parseFloat(cs[`border${side}Width`]) > 0 &&
          cs[`border${side}Style`] !== 'none' &&
          isPainted(cs[`border${side}Color`]),
      )
      if (bordered || isPainted(cs.backgroundColor)) return boxOf(node.getBoundingClientRect())
      if (cs.position === 'fixed') return null
    }
    return null
  }

  // 측정 시작은 항상 문서 맨 위에서 통일해 초기 화면 상태의 글자·조작 영역·떠 있는 옆 패널을 잰다
  const initialScrollY = window.scrollY
  // behavior를 적는다 — scroll-behavior: smooth인 페이지에서는 옮겨 가는 도중을 재게 된다
  const jumpTo = (top) => window.scrollTo({ left: 0, top, behavior: 'instant' })
  jumpTo(0)
  await nextFrames()

  const scrollWidth = document.documentElement.scrollWidth
  const topScrollY = window.scrollY
  const topVw = window.innerWidth
  const topVh = window.innerHeight

  /** el을 담은 스크롤 칸 — 안쪽부터 */
  const scrollersOf = (el) => {
    const found = []
    // 웹 컴포넌트가 내용을 <slot>으로 받으면 스크롤 칸이 shadow DOM 안에 있다
    const outerOf = (node) => node.assignedSlot ?? node.parentElement ?? node.getRootNode().host
    for (let node = outerOf(el); node; node = outerOf(node)) {
      if (node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth) found.push(node)
    }
    return found
  }
  /** el을 화면 가운데로 옮기고, 움직인 스크롤을 되돌리는 함수를 돌려준다 */
  const bringIntoView = (el) => {
    const moved = scrollersOf(el).map((node) => [node, node.scrollLeft, node.scrollTop])
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    return () => {
      for (const [node, left, top] of moved) node.scrollTo({ left, top, behavior: 'instant' })
    }
  }

  // 1. 보이는 글자 탐침 수집 — 글자끼리 겹친 것을 찾게 줄마다의 상자도 모은다
  const texts = []
  const textNodes = []
  const lines = []
  const photoTexts = []
  const knownTraits = new Map()
  /** 조상까지 따진 성질 — 돌아간 글자인지와 그 각도(라디안, 입체로 돌거나 찌그러져 각도 하나로 말할 수 없으면 null), 고정된 층 안인지, 곱한 불투명도 */
  const traitsOf = (el) => {
    if (!el) return { tilted: false, turn: 0, pinned: false, opacity: 1 }
    if (!knownTraits.has(el)) {
      const cs = getComputedStyle(el)
      const above = traitsOf(el.parentElement)
      const matrix = new DOMMatrix(cs.transform === 'none' ? '' : cs.transform)
      const opacity = Number.parseFloat(cs.opacity)
      const rotate = cs.rotate ?? 'none'
      const ownTurn = rotate === 'none' ? 0 : /^-?[\d.]+deg$/.test(rotate) ? (Number.parseFloat(rotate) * Math.PI) / 180 : null
      // 회전과 균등한 배율만 있으면 |a-d|와 |b+c|가 0이다
      const isPlainTurn = matrix.is2D && Math.abs(matrix.a - matrix.d) < 0.01 && Math.abs(matrix.b + matrix.c) < 0.01
      const isStraight = matrix.is2D && Math.abs(matrix.b) <= 0.01 && Math.abs(matrix.c) <= 0.01
      knownTraits.set(el, {
        tilted: above.tilted || !isStraight || rotate !== 'none',
        turn: above.turn == null || ownTurn == null || !(isPlainTurn || isStraight) ? null : above.turn + ownTurn + (isStraight ? 0 : Math.atan2(matrix.b, matrix.a)),
        pinned: above.pinned || /^(fixed|sticky)$/.test(cs.position),
        opacity: above.opacity * (Number.isFinite(opacity) ? opacity : 1),
      })
    }
    return knownTraits.get(el)
  }
  /**
   * 글자가 그려지는 자리의 상자를 줄마다 낸다. 글자 상자의 위아래에는 빈 여백이 있어 행간이 좁으면 이웃 줄과 겹친다 — 가운데 절반만 남긴다.
   * 잘림 영역 밖(말줄임, 옆에 세워 둔 슬라이드, 낭독 전용)은 보이지 않으므로 잘라 낸다. 돌아간 글자는 상자와 모양이 달라 재지 않는다
   */
  const inkBoxesOf = (node) => {
    const el = node.parentElement
    if (!el || traitsOf(el).tilted) return []
    const vertical = getComputedStyle(el).writingMode.startsWith('vertical')
    const { clip } = clipOf(el)
    const range = document.createRange()
    range.selectNodeContents(node)
    return [...range.getClientRects()]
      .map((rect) => {
        const [dx, dy] = vertical ? [rect.width / 4, 0] : [0, rect.height / 4]
        const box = { left: rect.left + dx, right: rect.right - dx, top: rect.top + dy, bottom: rect.bottom - dy }
        return clip ? intersect({ a: box, b: clip }) : box
      })
      .filter((box) => box.right > box.left && box.bottom > box.top)
  }
  /**
   * 글자 뒤의 색을 읽을 자리 — 줄마다 가운데(cx, cy)·크기·각도와, 그것을 감싸는 상자(box). 자리를 모르면 null.
   * 돌아간 줄은 감싸는 상자의 크기(W, H)만 나오므로 거꾸로 푼다(W = w·cos + h·sin, H = w·sin + h·cos). 45°에 가까우면 풀리지 않는다
   */
  const areasOf = (node) => {
    const el = node.parentElement
    if (!el) return []
    const { tilted, turn } = traitsOf(el)
    if (!tilted) return inkBoxesOf(node).map((box) => ({ box, cx: (box.left + box.right) / 2, cy: (box.top + box.bottom) / 2, width: box.right - box.left, height: box.bottom - box.top, turn: 0 }))
    const { clip } = clipOf(el)
    if (clip && Math.min(clip.right - clip.left, clip.bottom - clip.top) <= 1) return []
    const both = turn == null ? 0 : Math.cos(2 * turn)
    if (Math.abs(both) < 0.2) return null
    const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))]
    const range = document.createRange()
    range.selectNodeContents(node)
    return [...range.getClientRects()].flatMap((rect) => {
      const width = (rect.width * cos - rect.height * sin) / both
      const height = (rect.height * cos - rect.width * sin) / both / 2
      if (width < 1 || height < 1) return []
      const [cx, cy] = [rect.left + rect.width / 2, rect.top + rect.height / 2]
      const [halfX, halfY] = [(width * cos + height * sin) / 2, (width * sin + height * cos) / 2]
      const box = { left: cx - halfX, right: cx + halfX, top: cy - halfY, bottom: cy + halfY }
      const seen = clip ? intersect({ a: box, b: clip }) : box
      return seen.right > seen.left && seen.bottom > seen.top ? [{ box: seen, cx, cy, width, height, turn }] : []
    })
  }
  // 사진 위 글자 — 사진은 대개 글자의 형제라서 조상만 따라가면 쪽의 바탕색이 나온다(흰 바탕의 흰 글자 1.00:1).
  // 자리가 겹치고 사이에 불투명한 면이 없는 글자를 골라 두면, 찍은 화면의 픽셀로 다시 잰다
  const hasPhoto = (cs) => /url\(/i.test(cs.backgroundImage)
  // ::before에 깐 사진의 자리는 물을 수 없어 요소의 상자로 본다. 넓게 잡아도 픽셀로 한 번 더 잴 뿐이다
  const hasPhotoLayer = (el) =>
    ['::before', '::after'].some((name) => {
      const layer = getComputedStyle(el, name)
      return layer.content !== 'none' && hasPhoto(layer) && Number.parseFloat(layer.width) >= 120 && Number.parseFloat(layer.height) >= 60
    })
  /** 사진이 아니라 그린 것 — SVG·캔버스와 SVG 파일. 색을 바꿔 고칠 수 있어 안내가 다르다 */
  const isDrawing = (el) => {
    if (/^(CANVAS|svg)$/.test(el.tagName)) return true
    const source = el.tagName === 'IMG' ? el.currentSrc || el.src : hasPhoto(getComputedStyle(el)) ? getComputedStyle(el).backgroundImage : ''
    return /^data:image\/svg|\.svg(?:[?#]|$)|url\(["']?(?:data:image\/svg|[^"')]*\.svg(?:[?#"')]|$))/i.test(source)
  }
  const pictures = [document.documentElement, document.body, ...document.body.querySelectorAll('*')].flatMap((el) => {
    const isPage = el === document.documentElement || el === document.body
    const isPicture = /^(IMG|VIDEO|CANVAS|svg)$/.test(el.tagName) || hasPhoto(getComputedStyle(el)) || hasPhotoLayer(el)
    if (!isPicture || !isVisible(el)) return []
    // 쪽 전체에 깐 사진은 body의 상자를 넘어 화면 끝까지 칠해진다
    const box = isPage ? { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity } : boxOf(el.getBoundingClientRect())
    return box.right - box.left >= 120 && box.bottom - box.top >= 60 ? [{ el, box, isDrawing: isDrawing(el) }] : []
  })
  const isOpaque = (el) => (parseRgbColor(getComputedStyle(el).backgroundColor)?.a ?? 0) * traitsOf(el).opacity >= 0.999
  /** 글자가 걸친 그림 — 여럿이면 뒤에 적은(위에 그려진) 것. 없으면 null */
  const pictureUnder = ({ el, box }) => {
    if (pictures.length === 0) return null
    let host = el
    while (host && !isOpaque(host)) host = host.parentElement
    return pictures.findLast((picture) => {
      const both = intersect({ a: picture.box, b: box })
      return both.right - both.left >= 3 && both.bottom - both.top >= 3 && (!host || host.contains(picture.el))
    }) ?? null
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? '').trim()
    const el = node.parentElement
    if (!text || !el || el.closest('svg') || !isVisible(el)) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const rect = range.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) continue
    for (const box of inkBoxesOf(node)) lines.push({ id: textNodes.length, box })
    const picture = pictureUnder({ el, box: rect })
    if (picture && areasOf(node)?.length !== 0) photoTexts.push({ id: textNodes.length, kind: picture.isDrawing ? 'drawing' : 'photo' })
    textNodes.push(node)
    const cs = getComputedStyle(el)
    const { clip, ellipsis } = clipOf(el)
    texts.push({
      selector: selectorOf(el),
      text: text.slice(0, 60),
      fontSize: Number.parseFloat(cs.fontSize) || 0,
      fontWeight: Number.parseInt(cs.fontWeight, 10) || 400,
      color: effectiveTextColor(el, cs),
      background: resolveBackground(el),
      box: boxOf(rect),
      clip,
      frame: frameOf(el),
      ellipsis,
      pinned: traitsOf(el).pinned,
      parentOpacity: traitsOf(el.parentElement).opacity,
      disabled: Boolean(el.closest(':disabled, [aria-disabled="true"]') || el.closest('label')?.control?.disabled),
    })
  }

  // 2. 조작 영역(터치·클릭 타깃) 수집 — 체크박스·라디오는 연결된 label 영역으로 확장하고 문장 안 링크는 표시한다
  const targetSelector =
    'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="switch"], [role="tab"], [role="checkbox"], [role="radio"]'
  const targets = []
  // 보이는 상자가 작아도 누르는 자리는 넓을 수 있다(상품 이름 링크의 ::after가 칸 전체를 덮는 꼴) — 상자 가운데에서
  // 네 방향으로 1px씩 짚어, 누르면 이 요소가 받는 폭과 높이를 잰다. 한쪽으로 24px이면 충분해 거기서 멈춘다
  const hitSizeOf = (el) => {
    // elementFromPoint는 화면 안만 짚는다
    const putBack = bringIntoView(el)
    const rect = el.getBoundingClientRect()
    const [x, y] = [rect.left + rect.width / 2, rect.top + rect.height / 2]
    // 라벨을 눌러도 입력칸이 눌린다. 막대(range)와 고르는 칸(select)은 라벨로 값을 바꾸지 못한다
    const owners = el.type === 'range' || el.tagName === 'SELECT' ? [el] : [el, ...(el.labels ?? [])]
    const isHit = (dx, dy) => {
      const at = document.elementFromPoint(x + dx, y + dy)
      return at != null && owners.some((owner) => owner.contains(at))
    }
    // 1px 칸의 가운데(0.5, 1.5, …)를 짚는다 — 칸의 끝을 짚으면 오른쪽 끝이 빠져 24px이 23px로 나온다
    const reach = (dx, dy) => {
      let px = 0
      while (px < 24 && isHit(dx * (px + 0.5), dy * (px + 0.5))) px += 1
      return px
    }
    const size = isHit(0, 0) ? { width: reach(-1, 0) + reach(1, 0), height: reach(0, -1) + reach(0, 1) } : { width: 0, height: 0 }
    putBack()
    return size
  }
  for (const el of document.body.querySelectorAll(targetSelector)) {
    if (!isVisible(el)) continue
    const paragraph = el.tagName === 'A' ? el.closest('p') : null
    const inlineLink = Boolean(paragraph && ownText(paragraph).length > 0)
    let rect = el.getBoundingClientRect()
    if (el.tagName === 'INPUT' && /^(checkbox|radio)$/i.test(el.type ?? '')) {
      const label =
        el.closest('label') ?? (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null)
      if (label && isVisible(label)) rect = label.getBoundingClientRect()
    }
    const labelText = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || '').trim().slice(0, 40)
    const hit = Math.min(rect.width, rect.height) < 24 && !inlineLink ? hitSizeOf(el) : { width: 0, height: 0 }
    targets.push({
      selector: selectorOf(el),
      label: labelText,
      width: Math.max(rect.width, hit.width),
      height: Math.max(rect.height, hit.height),
      inlineLink,
    })
  }

  // 3. 떠 있는 옆 패널 수집 — position: fixed/absolute이면서 일정 크기(180×200) 이상으로 화면 안에 떠 있는 패널만 잡는다
  //    격자 열에 나란히 배치(position: static/sticky)된 도킹 패널은 본문 위에 뜨지 않으므로 제외된다
  const occluders = []
  const sidePanelCandidates = []
  for (const el of document.body.querySelectorAll('[role="dialog"], aside, .kit-desk-panel')) {
    if (!isVisible(el)) continue
    // 모달 다이얼로그(aria-modal="true")는 배경을 덮도록 설계된 오버레이이므로 옆 패널 가림으로 보지 않는다
    if (el.getAttribute('aria-modal') === 'true') continue
    const cs = getComputedStyle(el)
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue
    const r = el.getBoundingClientRect()
    const onScreen = r.right > 0 && r.left < topVw && r.bottom > 0 && r.top < topVh
    // 좁은 화면의 전체 폭(85% 이상) 상세 오버레이는 의도된 화면 전환이므로 부분 옆 패널 가림에서 제외한다
    if (!onScreen || r.width < 180 || r.height < 200 || r.width >= topVw * 0.85) continue
    sidePanelCandidates.push(el)
  }
  const sidePanelEls = sidePanelCandidates.filter(
    (el) => !sidePanelCandidates.some((other) => other !== el && other.contains(el)),
  )
  for (const el of sidePanelEls) {
    occluders.push({
      selector: selectorOf(el),
      kind: 'side-panel',
      box: docBoxOf({ rect: el.getBoundingClientRect(), scrollY: topScrollY }),
    })
  }

  /** 넘친 것을 자르는 칸(안에서 스크롤되는 판, 옆으로 넘기는 줄)까지 셈한, 실제로 보이는 상자 — 화면 끝으로는 자르지 않는다 */
  const seenBoxOf = (el) => {
    let box = boxOf(el.getBoundingClientRect())
    let isLoose = false
    for (let at = el; at && at !== document.body && at !== document.documentElement; at = at.parentElement) {
      const cs = getComputedStyle(at)
      // absolute는 자리를 잡아 주는 조상까지의 칸을 벗어나 그려진다
      if (isLoose && cs.position === 'static' && cs.transform === 'none') continue
      if (at !== el) {
        const rect = at.getBoundingClientRect()
        if (cs.overflowX !== 'visible') box = { ...box, left: Math.max(box.left, rect.left), right: Math.min(box.right, rect.right) }
        if (cs.overflowY !== 'visible') box = { ...box, top: Math.max(box.top, rect.top), bottom: Math.min(box.bottom, rect.bottom) }
      }
      if (cs.position === 'fixed') break
      isLoose = cs.position === 'absolute'
    }
    return box
  }
  const hasArea = (box) => box.right > box.left && box.bottom > box.top
  /** 가려질 수 있는 본문 — 표의 칸과, 자기 글자가 있는 요소. under는 가리는 것들이라 그 안의 글자는 뺀다 */
  const contentsOutside = (under) => {
    const isOutside = (el) => isVisible(el) && getComputedStyle(el).position !== 'fixed' && !under.some((occ) => occ.contains(el))
    const cells = [...document.body.querySelectorAll('td, th')].flatMap((el) => {
      const text = (el.textContent ?? '').trim()
      return isOutside(el) && (text || el.querySelector('button, a, input, select')) ? [{ el, kind: 'table-cell', text }] : []
    })
    const words = [...document.body.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, span, button, a')].flatMap((el) => {
      const text = ownText(el)
      return isOutside(el) && !el.closest('td, th') && text ? [{ el, kind: 'text', text }] : []
    })
    return [...cells, ...words]
  }
  const contentBoxes = []

  // 4. 하단 고정 바 수집 — 더 내릴 곳이 없을 때까지 내린 화면에서, 그래도 바 밑에 남는 본문이 있는지 본다.
  //    쪽을 끝까지 내리고, 바에 걸친 안쪽 스크롤 칸도 끝까지 내린다. 더 내리면 보이는 글자는 가려진 것이 아니다
  jumpTo(document.documentElement.scrollHeight)
  await nextFrames()
  const bottomScrollY = window.scrollY
  const bottomVh = window.innerHeight
  /** 화면 바닥에 붙은 납작한 것 — 스크롤 칸에 잘려 보이지 않는 부분은 빼고 본다 */
  const isAtBottom = (box) => {
    const height = box.bottom - box.top
    return box.right > box.left && height > 0 && height < bottomVh * 0.4 && box.bottom >= bottomVh - 2 && box.top > bottomVh * 0.5
  }
  const bottomBarCandidates = []
  for (const el of document.body.querySelectorAll('*')) {
    if (!isVisible(el)) continue
    if (sidePanelEls.some((panel) => panel === el || panel.contains(el))) continue
    const cs = getComputedStyle(el)
    // sticky는 아래에 붙으라고 적은 것만 바다 — 줄 머리(left: 0)나 표 머리(top: 0)는 본문 위에 떠 있지 않다
    if (cs.position !== 'fixed' && !(cs.position === 'sticky' && cs.bottom !== 'auto')) continue
    if (isAtBottom(seenBoxOf(el))) bottomBarCandidates.push(el)
  }
  const bottomBarEls = bottomBarCandidates.filter(
    (el) => !bottomBarCandidates.some((other) => other !== el && other.contains(el)),
  )
  if (bottomBarEls.length > 0) {
    const meets = ({ a, b }) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom
    const moved = []
    // 문서 순서로 내린다 — 바깥 칸을 내려야 안쪽 칸이 바에 걸치는지 안다
    for (const el of document.body.querySelectorAll('*')) {
      if (el.scrollHeight <= el.clientHeight + 1 || el.tagName === 'TEXTAREA' || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue
      const box = seenBoxOf(el)
      if (!hasArea(box) || !bottomBarEls.some((bar) => meets({ a: seenBoxOf(bar), b: box }))) continue
      moved.push([el, el.scrollTop])
      el.scrollTo({ top: el.scrollHeight, behavior: 'instant' })
    }
    if (moved.length > 0) await nextFrames()
    // 칸을 끝까지 내리면 제자리로 돌아가는 바(sticky)도 있다
    const bars = bottomBarEls.map((el) => ({ el, box: seenBoxOf(el) })).filter(({ box }) => isAtBottom(box))
    for (const { el, box } of bars) occluders.push({ selector: selectorOf(el), kind: 'fixed-bar', box: docBoxOf({ rect: box, scrollY: bottomScrollY }) })
    // 누름을 받지 않게 둔 바(pointer-events: none)도 짚이게 한다
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('* { pointer-events: auto !important }')
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
    for (const { el, kind, text } of bars.length > 0 ? contentsOutside([...sidePanelEls, ...bottomBarEls]) : []) {
      const box = seenBoxOf(el)
      const under = hasArea(box) ? bars.map((bar) => intersect({ a: bar.box, b: box })).filter(hasArea) : []
      // 바보다 위에 그려진 것(바 위로 뜬 창의 글자)은 가려지지 않았다 — 겹친 자리의 맨 위가 그 글자 자신이다
      const isOnTop = (area) => {
        const at = document.elementFromPoint((area.left + area.right) / 2, (area.top + area.bottom) / 2)
        return at != null && (el.contains(at) || (at.contains(el) && !bottomBarEls.some((bar) => at.contains(bar))))
      }
      if (under.length === 0 || under.every(isOnTop)) continue
      contentBoxes.push({ selector: selectorOf(el), kind, text: text.slice(0, 40), box: docBoxOf({ rect: box, scrollY: bottomScrollY }), seenWith: 'fixed-bar' })
    }
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((other) => other !== sheet)
    for (const [el, top] of moved.reverse()) el.scrollTo({ top, behavior: 'instant' })
  }

  // 스크롤 위치를 되돌리고, 옆 패널에 가릴 수 있는 본문을 처음 화면에서 모은다
  jumpTo(initialScrollY)
  await nextFrames()
  const contentScrollY = window.scrollY
  for (const { el, kind, text } of sidePanelEls.length > 0 ? contentsOutside([...sidePanelEls, ...bottomBarEls]) : []) {
    const box = seenBoxOf(el)
    if (hasArea(box)) contentBoxes.push({ selector: selectorOf(el), kind, text: text.slice(0, 40), box: docBoxOf({ rect: box, scrollY: contentScrollY }), seenWith: 'side-panel' })
  }

  // 5. 글자끼리 겹침 — 좌표로 찾은 짝(findTextOverlaps)이 화면에서 정말 둘 다 보이는지 그 자리를 짚어 확인한다.
  //    짝은 Node 쪽 순수 함수가 찾으므로, 확인하는 함수를 페이지에 남겨 두었다가 한 번 더 부른다
  window.__sutaConfirmOverlaps = (pairs) => {
    delete window.__sutaConfirmOverlaps
    // 전체 화면 캔버스(폭죽 등)는 밑이 비친다. 누름을 받지 않게 둔 것으로 가린다
    const seeThrough = new Set([...document.querySelectorAll('canvas')].filter((el) => getComputedStyle(el).pointerEvents === 'none'))
    /** 이 요소가 그 자리에서 밑에 있는 글자를 가리는가 */
    const hides = ({ el, x, y }) => {
      const { opacity } = traitsOf(el)
      if (opacity <= 0.5) return false
      if (/^(IMG|VIDEO|IFRAME)$/.test(el.tagName)) return true
      if (el.tagName === 'CANVAS') return !seeThrough.has(el)
      const covers = (cs) => cs.backgroundImage !== 'none' || (parseRgbColor(cs.backgroundColor)?.a ?? 1) * opacity > 0.5
      const cs = getComputedStyle(el)
      if (covers(cs) || (cs.backdropFilter ?? 'none') !== 'none') return true
      if (el instanceof SVGGeometryElement) return /^url/.test(cs.fill) || (parseRgbColor(cs.fill)?.a ?? 0) * opacity > 0.5
      // 바탕을 ::before로 칠한 말풍선·배지
      const own = el.getBoundingClientRect()
      const byPseudo = ['::before', '::after'].some((name) => {
        const pseudo = getComputedStyle(el, name)
        return pseudo.content !== 'none' && pseudo.position === 'absolute' && covers(pseudo) && Number.parseFloat(pseudo.width) >= own.width * 0.8 && Number.parseFloat(pseudo.height) >= own.height * 0.8
      })
      return byPseudo || Boolean(el.shadowRoot?.elementsFromPoint(x, y).some((inner) => el.shadowRoot.contains(inner) && hides({ el: inner, x, y })))
    }
    // 그 자리를 위에서부터 한 겹씩 걷어 내며, 가리는 것을 만나기 전에 두 글자가 모두 나오는지 본다.
    // elementsFromPoint는 상자를 넘쳐 나온 글자를 빼고 돌려줘서 쓰지 못한다
    const showsBoth = ({ first, second, x, y }) => {
      const left = new Set([first, second])
      const peeled = new Map()
      let shown = false
      for (let el = document.elementFromPoint(x, y); el && el !== document.documentElement && !peeled.has(el); el = document.elementFromPoint(x, y)) {
        left.delete(el)
        shown = left.size === 0
        if (shown || hides({ el, x, y })) break
        peeled.set(el, { value: el.style.getPropertyValue('pointer-events'), priority: el.style.getPropertyPriority('pointer-events'), had: el.hasAttribute('style') })
        el.style.setProperty('pointer-events', 'none', 'important')
      }
      // style 속성을 통째로 되쓰면 CSP(style-src)에 막힌다
      for (const [el, { value, priority, had }] of peeled) {
        el.style.removeProperty('pointer-events')
        if (value) el.style.setProperty('pointer-events', value, priority)
        if (!had) el.removeAttribute('style')
      }
      return shown
    }
    // pointer-events: none인 글자도 짚이게 한다. <style>과 달리 CSP에 막히지 않는다
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('* { pointer-events: auto !important }')
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
    const found = pairs.flatMap(({ a, b }) => {
      // 시계·숫자 세기처럼 그사이 글자를 새로 그린 화면이면 지난 노드는 화면에 없다
      if (!textNodes[a].isConnected || !textNodes[b].isConnected) return []
      const [first, second] = [textNodes[a].parentElement, textNodes[b].parentElement]
      const putBack = bringIntoView(first)
      const crossing = () => {
        for (const x of inkBoxesOf(textNodes[a])) {
          for (const y of inkBoxesOf(textNodes[b])) {
            const box = intersect({ a: x, b: y })
            if (box.right - box.left >= 3 && box.bottom - box.top >= 3) return box
          }
        }
        return null
      }
      let box = crossing()
      // 긴 문단은 가운데로 옮겨도 그 줄이 화면 밖일 수 있다
      if (box && (box.top < 0 || box.bottom > window.innerHeight)) {
        window.scrollBy({ top: (box.top + box.bottom) / 2 - window.innerHeight / 2, behavior: 'instant' })
        box = crossing()
      }
      const shown = box !== null && showsBoth({ first, second, x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 })
      putBack()
      return shown ? [{ a, b, width: box.right - box.left, height: box.bottom - box.top }] : []
    })
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((other) => other !== sheet)
    return found
  }

  // 6. 글자 뒤의 색 — 글자를 모두 지운 화면을 바깥에서 찍어 넘기면, 글자가 있던 자리의 픽셀을 돌려준다.
  //    글자만 지운다: 요소의 color를 바꾸면 currentColor로 칠한 면과 그림까지 사라진다. 강조 표시(::highlight)는 글자의 색만 덮는다
  const canHighlight = typeof Highlight === 'function' && Boolean(CSS.highlights)
  // 옮길 때 켜지는 머리·바의 전이는 바로 끝낸다 — 올라오는 도중에 자리를 보면 다 올라온 뒤의 색을 읽게 된다. 누름을 받지 않는 글자와 면도 짚이게 한다.
  // 모든 요소에 걸리는 규칙이라 넣고 뺄 때마다 쪽 전체를 다시 그린다 — 재는 동안 한 번만 넣어 둔다
  const STILL = `*, *::before, *::after { transition: none !important; pointer-events: auto !important }
    * { text-shadow: none !important; text-decoration-color: transparent !important; text-emphasis-color: transparent !important; -webkit-text-stroke-color: transparent !important }
    ::highlight(suta-ink) { color: transparent; -webkit-text-fill-color: transparent }`
  const INK_OFF = '* { color: transparent !important; -webkit-text-fill-color: transparent !important }'
  const PAGE_WAIT_MS = 3000
  let waitLeft = PAGE_WAIT_MS
  /** 화면을 재며 기다리는 시간은 한 쪽에 3초까지 — 끝내 오지 않는 사진이나 되풀이되는 움직임에 붙잡히지 않는다 */
  const waitFor = async ({ ready, ms }) => {
    const start = performance.now()
    await Promise.race([ready, new Promise((done) => setTimeout(done, Math.min(ms, waitLeft)))])
    waitLeft = Math.max(0, waitLeft - (performance.now() - start))
  }
  const viewBox = () => {
    // 내용이 넘쳐 축소된 폰 화면에서는 innerWidth가 아니라 이것이 찍히는 자리다
    const { offsetLeft, offsetTop, width: wide, height: high } = window.visualViewport
    return { left: offsetLeft, top: offsetTop, right: offsetLeft + wide, bottom: offsetTop + high }
  }
  const isWithin = ({ a, b }) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom
  const rectOf = (node) => {
    const range = document.createRange()
    range.selectNodeContents(node)
    return range.getBoundingClientRect()
  }
  const decoded = new WeakSet()
  /** 옮긴 자리의 사진(loading="lazy")과 곧 끝날 움직임을 기다린다. 끝내 뜨지 않은 사진의 상자를 돌려준다 */
  const settle = async () => {
    const view = viewBox()
    const near = [...document.images].filter((img) => !decoded.has(img) && isWithin({ a: img.getBoundingClientRect(), b: view }))
    if (near.length > 0) {
      await waitFor({ ready: Promise.all(near.map((img) => img.decode().then(() => decoded.add(img), () => {}))), ms: PAGE_WAIT_MS })
    }
    const rest = document.getAnimations().map((animation) => {
      const end = Number(animation.effect?.getComputedTiming().endTime)
      return animation.playState === 'running' && animation.timeline === document.timeline && Number.isFinite(end) ? end - Number(animation.currentTime) : 0
    })
    const soon = Math.max(0, ...rest.filter((ms) => ms <= 1500))
    if (soon > 0) await waitFor({ ready: new Promise(() => {}), ms: soon + 20 })
    return near.filter((img) => !img.complete).map((img) => boxOf(img.getBoundingClientRect()))
  }
  /** 글자가 실제로 보이는 부분 — 화면과, 넘친 것을 자르는 칸(옆으로 넘기는 사진 줄, 스크롤 칸)으로 자른다 */
  const seenAreasOf = (id) => {
    const node = textNodes[id]
    const el = node.isConnected ? node.parentElement : null
    let bound = viewBox()
    if (!el || !isWithin({ a: rectOf(node), b: bound }) || !isVisible(el)) return []
    let isLoose = false
    for (let at = el; at && at !== document.body && at !== document.documentElement; at = at.parentElement) {
      const cs = getComputedStyle(at)
      // absolute는 자리를 잡아 주는 조상까지의 칸을 벗어나 그려진다
      if (isLoose && cs.position === 'static' && cs.transform === 'none') continue
      if (at !== el && !/visible/.test(`${cs.overflowX} ${cs.overflowY}`)) bound = intersect({ a: bound, b: boxOf(at.getBoundingClientRect()) })
      isLoose = cs.position === 'absolute'
      if (cs.position === 'fixed') break
    }
    return (areasOf(node) ?? []).flatMap((area) => {
      const box = intersect({ a: area.box, b: bound })
      return box.right - box.left >= 3 && box.bottom - box.top >= 3 ? [{ ...area, box }] : []
    })
  }
  // 전체 화면 캔버스(폭죽 등)와 덧그린 틀은 밑이 비친다. 누름을 받지 않게 둔 것으로 가린다
  const seeThrough = new Set([...document.querySelectorAll('canvas, img, video')].filter((el) => getComputedStyle(el).pointerEvents === 'none'))
  /** 이 요소가 밑에 있는 글자의 색을 바꾸는가 — 옅은 유리 바도 밑의 색을 바꾼다 */
  const tints = (el) => {
    const { opacity } = traitsOf(el)
    const isTinted = (cs) => ((parseRgbColor(cs.backgroundColor)?.a ?? 1) > 0.05 || cs.backgroundImage !== 'none') && !paintsInk(cs)
    if (opacity <= 0.05) return false
    const cs = getComputedStyle(el)
    if (/^(IMG|VIDEO|CANVAS)$/.test(el.tagName)) return !seeThrough.has(el)
    if (el.tagName === 'IFRAME' || el.shadowRoot || isTinted(cs) || (cs.backdropFilter ?? 'none') !== 'none') return true
    if (el instanceof SVGGeometryElement) return cs.fill !== 'none' && (parseRgbColor(cs.fill)?.a ?? 1) > 0.05
    return ['::before', '::after'].some((name) => {
      const layer = getComputedStyle(el, name)
      return layer.content !== 'none' && layer.position === 'absolute' && isTinted(layer)
    })
  }
  /** 줄의 가운데에서 글자가 흐르는 쪽으로 u, 그 직각으로 v만큼 간 자리 — 기운 줄이면 함께 돈다 */
  const pointOf = ({ area: { cx, cy, turn }, u, v }) => ({ x: cx + u * Math.cos(turn) - v * Math.sin(turn), y: cy + u * Math.sin(turn) + v * Math.cos(turn) })
  const isInside = ({ box, x, y }) => x >= box.left && x < box.right && y >= box.top && y < box.bottom
  /** 한가운데와 네 귀퉁이를 짚는다 — 바의 끝에 반만 걸친 글자는 가운데만 보면 멀쩡하다 */
  const isUncovered = ({ el, area }) =>
    [[0, 0], [-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].every(([right, down]) => {
      const { x, y } = pointOf({ area, u: area.width * right, v: area.height * down })
      if (!isInside({ box: area.box, x, y })) return true
      if (el.contains(document.elementFromPoint(x, y))) return true
      // 닫혀 있는 창의 투명한 막처럼 색을 바꾸지 않는 것은 지나쳐, 글자가 나올 때까지 위에서부터 본다
      const stack = document.elementsFromPoint(x, y)
      const own = stack.findIndex((at) => at.contains(el) || el.contains(at))
      return !stack.slice(0, own < 0 ? stack.length : own).some(tints)
    })
  const sizeOf = (areas) => areas.reduce((sum, { box }) => sum + (box.right - box.left) * (box.bottom - box.top), 0)
  /** 지금 화면에서 읽을 수 있는 자리와, 읽지 못하면 그 까닭(화면 밖이면 null) */
  const lookAt = ({ id, late, isHead }) => {
    const seen = seenAreasOf(id)
    const all = isHead || seen.length > 0 ? areasOf(textNodes[id]) : []
    if (all == null) return { areas: [], reason: 'turned' }
    if (seen.length === 0) return { areas: [], reason: isHead ? 'unseen' : null }
    const el = textNodes[id].parentElement
    if (late.some((photo) => seen.some(({ box }) => isWithin({ a: box, b: photo })))) return { areas: [], reason: 'photo' }
    const areas = seen.filter((area) => isUncovered({ el, area }))
    if (areas.length === 0) return { areas, reason: 'covered' }
    // 끝에 걸친 글자는 제 차례에 온전히 보이는 자리에서 잰다
    return { areas: isHead || sizeOf(areas) >= sizeOf(all) / 2 ? areas : [], reason: null }
  }
  const stillSheet = new CSSStyleSheet()
  stillSheet.replaceSync(STILL)
  const inkSheet = new CSSStyleSheet()
  inkSheet.replaceSync(INK_OFF)
  const useSheets = (sheets) => {
    document.adoptedStyleSheets = [...document.adoptedStyleSheets.filter((sheet) => sheet !== stillSheet && sheet !== inkSheet), ...sheets]
  }
  let measured = []
  let paused = []
  let inkPainters = null
  let hiddenInk = []
  let putBack = () => {}
  const eraseInk = () => {
    // 끝없이 도는 것은 멈춘다 — 자리를 적은 때와 찍는 때 사이에 흘러간다
    paused = document.getAnimations().filter((animation) => animation.playState === 'running')
    for (const animation of paused) animation.pause()
    if (canHighlight) {
      const ranges = textNodes.filter((node) => node.isConnected).map((node) => {
        const range = new Range()
        range.selectNodeContents(node)
        return range
      })
      CSS.highlights.set('suta-ink', new Highlight(...ranges))
    } else useSheets([stillSheet, inkSheet])
    // 그라데이션 글자는 색이 아니라 배경이 글자 모양으로 남는다
    inkPainters ??= [...document.body.querySelectorAll('*')].filter((el) => paintsInk(getComputedStyle(el)))
    hiddenInk = inkPainters.map((el) => {
      const kept = ['background-image', 'background-color'].map((name) => [name, el.style.getPropertyValue(name), el.style.getPropertyPriority(name)])
      const had = el.hasAttribute('style')
      el.style.setProperty('background-image', 'none', 'important')
      el.style.setProperty('background-color', 'transparent', 'important')
      return { el, kept, had }
    })
  }
  const restoreInk = () => {
    if (canHighlight) CSS.highlights.delete('suta-ink')
    else useSheets([stillSheet])
    for (const animation of paused) animation.play()
    paused = []
    for (const { el, kept, had } of hiddenInk) {
      for (const [name, value, priority] of kept) {
        el.style.removeProperty(name)
        if (value) el.style.setProperty(name, value, priority)
      }
      if (!had) el.removeAttribute('style')
    }
    hiddenInk = []
  }
  window.__sutaBackdrops = {
    /**
     * 맨 앞 글자를 화면 안으로 옮기고(stay면 그대로 두고), 지금 함께 보이는 것들의 자리를 적은 뒤 글자를 지운다.
     * part는 맨 앞 글자를 둘 높이(0이 화면 위, 1이 아래) — 글자는 문서 순서라 위쪽에 두면 다음 글자들이 함께 보인다
     */
    aim: async ({ ids, stay, part }) => {
      if (stay) useSheets([stillSheet])
      const head = textNodes[ids[0]]
      if (!stay && head.isConnected) {
        const el = head.parentElement
        const spot = () => {
          const area = areasOf(head)?.[0]
          if (area) return area
          const rect = el.getBoundingClientRect()
          return { box: boxOf(rect), cx: rect.left + rect.width / 2, cy: rect.top }
        }
        const moved = scrollersOf(el).map((node) => [node, node.scrollLeft, node.scrollTop])
        putBack = () => {
          for (const [node, left, top] of moved) node.scrollTo({ left, top, behavior: 'instant' })
        }
        // 안쪽 칸은 글자가 그 밖에 있을 때만 움직인다 — 휠 피커처럼 굴리면 또렷해지는 것은 놓인 그대로 재야 맞다
        for (const [scroller] of moved) {
          if (scroller === document.scrollingElement || scroller === document.body) continue
          const bound = scroller.getBoundingClientRect()
          const { box, cx, cy } = spot()
          const isOut = { left: box.left < bound.left || box.right > bound.right, top: box.top < bound.top || box.bottom > bound.bottom }
          if (isOut.left || isOut.top) scroller.scrollBy({ left: isOut.left ? cx - (bound.left + bound.right) / 2 : 0, top: isOut.top ? cy - (bound.top + bound.bottom) / 2 : 0, behavior: 'instant' })
        }
        const view = viewBox()
        window.scrollBy({ top: spot().cy - view.top - (view.bottom - view.top) * part, behavior: 'instant' })
      }
      await nextFrames()
      const late = await settle()
      // 옮긴 뒤에 색이 바뀌는 머리·나타나는 글자가 있어, 불투명도와 색을 지금 값으로 다시 읽는다
      knownTraits.clear()
      const looks = ids.map((id, index) => ({ id, ...lookAt({ id, late, isHead: !stay && index === 0 }) }))
      measured = looks.flatMap(({ id, areas }) => {
        if (areas.length === 0) return []
        const el = textNodes[id].parentElement
        return [{ id, areas, color: effectiveTextColor(el, getComputedStyle(el)), parentOpacity: traitsOf(el.parentElement).opacity }]
      })
      if (measured.length > 0) {
        eraseInk()
        await nextFrames()
      }
      return { seen: measured.length, missed: looks.flatMap(({ id, reason }) => (reason ? [{ id, reason }] : [])) }
    },
    read: async (png) => {
      // 찍는 사이 움직였거나 무엇이 덮었으면 그 픽셀은 글자 뒤의 색이 아니다
      knownTraits.clear()
      const isSame = ({ id, areas }) => {
        const now = lookAt({ id, late: [], isHead: true }).areas
        return areas.every(({ box }) => now.some((area) => ['left', 'right', 'top', 'bottom'].every((side) => Math.abs(area.box[side] - box[side]) <= 2)))
      }
      const kept = png == null ? [] : measured.filter(isSame)
      const view = viewBox()
      restoreInk()
      putBack()
      putBack = () => {}
      if (kept.length === 0) return []
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (char) => char.charCodeAt(0))], { type: 'image/png' }))
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const context = canvas.getContext('2d', { willReadFrequently: true })
      context.drawImage(bitmap, 0, 0)
      const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height)
      const scale = bitmap.width / (view.right - view.left)
      return kept.map(({ id, areas, color, parentOpacity }) => {
        // 줄마다 넓이에 맞춰 골고루 — 글자 하나에 400점쯤이면 60px마다 지나는 결도 놓치지 않는다
        const step = Math.max(1, Math.sqrt(sizeOf(areas) / 400))
        const pixels = []
        for (const area of areas) {
          const { box, width: wide, height: high } = area
          // 긴 글에서는 간격이 줄 높이보다 커진다 — 한 줄에 한 번은 지난다
          const [dx, dy] = [Math.min(step, wide), Math.min(step, high)]
          for (let v = dy / 2 - high / 2; v < high / 2; v += dy) {
            for (let u = dx / 2 - wide / 2; u < wide / 2; u += dx) {
              const { x, y } = pointOf({ area, u, v })
              if (!isInside({ box, x, y })) continue
              const at = (Math.floor((y - view.top) * scale) * bitmap.width + Math.floor((x - view.left) * scale)) * 4
              pixels.push([data[at], data[at + 1], data[at + 2]])
            }
          }
        }
        return { id, pixels, color, parentOpacity }
      })
    },
    end: () => {
      delete window.__sutaBackdrops
      useSheets([])
      jumpTo(initialScrollY)
    },
  }

  // 글자도 누를 것도 없을 때 — 재지 못하는 것은 보이는지. 웹 컴포넌트 안(shadow DOM)과 SVG 글자는 훑지 않는다
  const hasUnmeasurable =
    texts.length === 0 &&
    targets.length === 0 &&
    [...document.body.querySelectorAll('*')].some((el) => isVisible(el) && (/^(img|svg|canvas|video|iframe|object|embed)$/i.test(el.tagName) || el.tagName.includes('-') || el.shadowRoot != null))

  return {
    viewport: { width, height },
    scrollWidth,
    hasUnmeasurable,
    texts,
    photoTexts,
    lines,
    targets,
    occluders,
    contentBoxes,
  }
}

/**
 * 화면에 걸린 규칙 가운데, 대체값 없이 쓴 변수에 값이 없는 것 — 브라우저는 그 선언을 통째로 버리고 오류도 내지 않는다.
 * 일부러 비워 둔 값(`--x: ;`)은 값이 있는 것이다. 다른 곳의 스타일(읽을 수 없는 시트), ::before 같은 가상 요소, 지금 걸리지 않은 상태(:hover), @container 안의 규칙, 뒤의 규칙에 덮인 선언은 보지 않는다.
 * 임시 값을 넣어 보느라 화면을 건드린다 — 다른 것을 다 잰 뒤에 부른다.
 */
const collectMissingTokens = (tokenNames) => {
  const isSuta = new Set(tokenNames)
  /** 괄호와 따옴표 밖의 ;로 나눈 선언 */
  const declarationsOf = (css) => {
    const out = []
    let [start, depth, quote] = [0, 0, '']
    for (let i = 0; i <= css.length; i += 1) {
      const char = css[i]
      if (quote) {
        if (char === '\\') i += 1
        else if (char === quote) quote = ''
      } else if (char === '"' || char === "'") quote = char
      else if (char === '(') depth += 1
      else if (char === ')') depth -= 1
      else if (i === css.length || (char === ';' && depth === 0)) {
        const text = css.slice(start, i)
        const colon = text.indexOf(':')
        if (colon > 0) out.push({ prop: text.slice(0, colon).trim(), value: text.slice(colon + 1).replace(/!\s*important\s*$/i, '') })
        start = i + 1
      }
    }
    return out
  }
  /** 대체값 없이 쓴 변수. outers는 이 변수를 대체값으로 둔 바깥 변수들 — 그중 하나라도 값이 있으면 쓰이지 않는다 */
  const bareVarsOf = (value) => {
    const out = []
    const stack = []
    let quote = ''
    for (let i = 0; i < value.length; i += 1) {
      const char = value[i]
      const top = stack.at(-1)
      if (quote) {
        if (char === '\\') i += 1
        else if (char === quote) quote = ''
      } else if (char === '"' || char === "'") quote = char
      else if (char === '(') stack.push({ isVar: /(?:^|[^\w-])var$/i.test(value.slice(Math.max(0, i - 4), i)), from: i + 1, name: '' })
      else if (char === ',' && top?.isVar && !top.name) top.name = value.slice(top.from, i).trim()
      else if (char === ')' && top) {
        stack.pop()
        if (top.isVar && !top.name) out.push({ name: value.slice(top.from, i).trim(), outers: stack.filter(({ isVar }) => isVar).map(({ name }) => name) })
      }
    }
    return out
  }

  const matches = (media) => !media || matchMedia(media).matches
  /** 지금 걸릴 수 있는 규칙 — 선택자와 선언 */
  const rules = []
  const walk = ({ list, parent }) => {
    for (const rule of list) {
      // 컨테이너 조건은 요소마다 달라 지금 걸렸는지 밖에서 알 수 없다
      if (rule instanceof CSSKeyframesRule || rule instanceof CSSContainerRule) continue
      if (rule instanceof CSSImportRule) {
        if (matches(rule.media.mediaText)) readSheet(rule.styleSheet)
        continue
      }
      if (rule instanceof CSSMediaRule && !matches(rule.media.mediaText)) continue
      if (rule instanceof CSSSupportsRule && !CSS.supports(rule.conditionText)) continue
      const selector = rule.selectorText ? (parent ? rule.selectorText.replaceAll('&', `:is(${parent})`) : rule.selectorText) : parent
      if (selector && rule.style?.cssText.includes('--')) rules.push({ selector, css: rule.style.cssText })
      if (rule.cssRules) walk({ list: rule.cssRules, parent: selector })
    }
  }
  const readSheet = (sheet) => {
    if (!sheet || sheet.disabled || !matches(sheet.media?.mediaText)) return
    try {
      walk({ list: sheet.cssRules, parent: '' })
    } catch {
      // 다른 곳에서 온 시트는 브라우저가 읽지 못하게 막는다
    }
  }
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) readSheet(sheet)

  /** var()를 값으로 바꾼 글. 값도 대체값도 없는 이름이 남으면 null */
  const fillIn = ({ value, valueOf }) => {
    const from = value.search(/(?<![\w-])var\(/i)
    if (from < 0) return value
    let [depth, comma, end] = [0, -1, from + 4]
    for (; end < value.length; end += 1) {
      if (value[end] === '(') depth += 1
      else if (value[end] === ')' && depth === 0) break
      else if (value[end] === ')') depth -= 1
      else if (value[end] === ',' && depth === 0 && comma < 0) comma = end
    }
    const own = valueOf(value.slice(from + 4, comma < 0 ? end : comma).trim())
    const inner = own ?? (comma < 0 ? null : fillIn({ value: value.slice(comma + 1, end), valueOf }))
    const rest = fillIn({ value: value.slice(end + 1), valueOf })
    return inner === null || rest === null ? null : value.slice(0, from) + inner + rest
  }

  const memos = new Map()
  /** 같은 요소의 같은 것을 되풀이해 묻지 않는다 — 큰 표에서는 이것이 시간을 거의 다 쓴다 */
  const once = ({ el, key, read }) => {
    if (!memos.has(el)) memos.set(el, new Map())
    const memo = memos.get(el)
    if (!memo.has(key)) memo.set(key, read())
    return memo.get(key)
  }
  /** 값을 읽는 쪽이 빨라 먼저 본다. 읽은 값이 비었으면 일부러 비운 것인지 아예 없는 것인지 다시 본다 */
  const hasValue = ({ el, name }) => once({ el, key: name, read: () => getComputedStyle(el).getPropertyValue(name) !== '' || el.computedStyleMap().has(name) })
  const isMissing = ({ el, name, outers }) => !hasValue({ el, name }) && !outers.some((outer) => hasValue({ el, name: outer }))
  const isSeen = (el) =>
    once({
      el,
      key: '보임',
      read: () => {
        const box = el.getBoundingClientRect()
        return box.width > 0 && box.height > 0 && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      },
    })
  const root = document.documentElement

  const inlineItem = ({ el, css }) => ({ css, find: () => [el], reaches: (at) => el.contains(at) })
  const items = [
    ...rules.map(({ selector, css }) => ({ css, find: () => document.querySelectorAll(selector), reaches: (at) => at.closest(selector) !== null })),
    ...[...document.querySelectorAll('[style*="--"]')].map((el) => inlineItem({ el, css: el.getAttribute('style') })),
    ...['fill', 'stroke'].flatMap((name) => [...document.querySelectorAll(`[${name}*="var("]`)].map((el) => inlineItem({ el, css: `${name}: ${el.getAttribute(name)}` }))),
  ].map(({ css, ...item }) => ({
    ...item,
    // 브라우저는 var(--x /* 글자 */) 안의 주석을 그대로 돌려준다. if(style(--x))는 임시 값이 갈래를 바꿔 버려 볼 수 없다
    // alone은 값이 변수 하나뿐인 것(font-family: var(--x)) — 다른 값과 섞어 쓴 것(font: 600 72px / 1 var(--x))은 비면 나머지까지 버려진다
    declarations: declarationsOf(css.replace(/\/\*[\s\S]*?\*\//g, '')).filter(({ value }) => !/\bif\(/i.test(value)).map(({ prop, value }) => ({ prop, value, vars: bareVarsOf(value).map((use) => ({ ...use, alone: value.replace(/\s/g, '') === `var(${use.name})` })) })),
  }))

  // `--_ink: var(--color-text)`처럼 이어 받은 이름 — 이은 쪽이 아니라 처음부터 값이 없던 이름을 알린다
  const sources = new Map()
  // `--_font: var(--card-font, inherit)`처럼 물려받기로 끝나는 이름 — 하나만 쓰면 비어도 뜻대로 물려받는다
  const inherited = new Set()
  for (const { declarations, reaches } of items) {
    for (const { prop, value, vars } of declarations) {
      if (!prop.startsWith('--')) continue
      sources.set(prop, [...(sources.get(prop) ?? []), ...vars.map((use) => ({ ...use, reaches }))])
      if (/(?:^|,)\s*(?:inherit|initial|unset|revert|revert-layer)[\s)]*$/.test(value)) inherited.add(prop)
    }
  }
  const isReached = ({ el, reaches }) => {
    try {
      return reaches(el)
    } catch {
      return false
    }
  }
  const originsOf = ({ el, name, visited = new Set() }) => {
    if (visited.has(name)) return []
    visited.add(name)
    // 이 요소에 걸리지 않는 규칙(.night .btn, :hover)이 이은 것은 원인이 아니다
    const missing = (sources.get(name) ?? []).filter((use) => isMissing({ el, ...use }) && isReached({ el, reaches: use.reaches }))
    return missing.length > 0 ? missing.flatMap((use) => originsOf({ el, name: use.name, visited })) : [name]
  }
  /** suta 토큰이 아닌데 화면 어딘가에서 정한 이름은 그 자리에서만 켜는 스위치로 본다 — 열린 창에서만 값이 생기는 스크롤 잠금 같은 것 */
  const isSwitch = (name) => !isSuta.has(name) && sources.has(name) && !inherited.has(name)

  // 종류마다 하나씩 — 색, 길이, 수(굵기·순서), 시간, 이징, 글꼴, 각도, 비율, 그림자, 그림. 색이 먼저다: background에 길이를 넣으면 자리로 읽힌다
  const SAMPLES = ['rgb(1, 2, 3)', '7.3px', '333', '77ms', 'steps(3)', 'cursive', '7deg', '33%', '0 0 7px rgb(1, 2, 3)', '7 / 3', 'linear-gradient(red, blue)']
  const fits = new Map()
  /** 함께 빠진 이름마다 하나씩, 이 선언이 말이 되게 하는 임시 값. 하나만 채우면 나머지가 비어 선언이 그대로 버려진다 */
  const fitOf = ({ el, declaration: { prop, value }, names }) => {
    const key = `${prop}|${value}|${names.join()}`
    if (fits.has(key)) return fits.get(key)
    let fit = null
    for (let i = 0; names.length <= 4 && !fit && i < SAMPLES.length ** names.length; i += 1) {
      const picked = new Map(names.map((name, at) => [name, SAMPLES[Math.floor(i / SAMPLES.length ** at) % SAMPLES.length]]))
      const filled = fillIn({ value, valueOf: (name) => picked.get(name) ?? (hasValue({ el, name }) ? getComputedStyle(el).getPropertyValue(name) : null) })
      if (filled !== null && CSS.supports(prop, filled)) fit = picked
    }
    fits.set(key, fit)
    return fit
  }
  /**
   * 이 선언이 버려진 것이 화면에 드러나는가. 두 가지가 다 맞아야 한다.
   * 지금 값이 아무것도 정하지 않은 값(unset)과 같고 — 다른 규칙이 정한 값이 있으면 버려진 것은 쓰이지 않는 선언이다 —, 임시 값을 넣으면 달라진다
   */
  const isFelt = ({ el, declaration, names }) => {
    const inline = el.style
    // <input name="style">이 든 폼은 el.style이 입력칸이고, 모르는 태그에는 없다
    if (!(inline instanceof CSSStyleDeclaration)) return false
    const fit = fitOf({ el, declaration, names })
    if (!fit) return false
    const { prop } = declaration
    const before = el.getAttribute('style')
    const style = getComputedStyle(el)
    const still = /^(?:transition|animation)/.test(prop) ? '' : 'transition: none !important'
    const longhands = Object.assign(document.createElement('i').style, { cssText: `${prop}: unset` })
    const read = (extra) => {
      inline.cssText = [before, extra, still].filter(Boolean).join(';')
      return [...longhands].map((name) => style.getPropertyValue(name))
    }
    const now = read('')
    const unset = read(`${prop}: unset !important`)
    const filled = now.some((value, i) => value === unset[i]) ? read([...fit].map(([name, sample]) => `${name}: ${sample}`).join(';')) : now
    read('')
    inline.cssText = before ?? ''
    if (before === null) el.removeAttribute('style')
    return now.some((value, i) => value === unset[i] && value !== filled[i])
  }

  /** 뒤의 규칙에 덮인 자리와 아닌 자리는 대개 태그·클래스·부모가 다르다 — 닮은 것은 하나만 본다 */
  const shapeOf = (el) => once({ el, key: '생김새', read: () => [el, el.parentElement].map((at) => `${at?.tagName}.${at?.getAttribute('class')}`).join('<') })
  const candidates = items.flatMap(({ find, declarations }) => {
    const doubtful = declarations.flatMap((declaration) => {
      if (declaration.prop.startsWith('--')) return []
      // 맨 위에 값이 있으면 아래 어디서나 있다
      const vars = declaration.vars.filter(({ name, alone }) => !(alone && inherited.has(name)) && !hasValue({ el: root, name }))
      return vars.length > 0 ? [{ declaration, vars, shapes: new Set(), at: [] }] : []
    })
    if (doubtful.length === 0) return []
    let found = []
    try {
      found = [...find()].slice(0, 400)
    } catch {
      // 이 브라우저가 읽지 못하는 선택자
    }
    for (const el of found) {
      for (const { vars, shapes, at } of doubtful) {
        if (at.length === 24 || shapes.has(shapeOf(el)) || !vars.some((use) => isMissing({ el, ...use })) || !isSeen(el)) continue
        shapes.add(shapeOf(el))
        at.push(el)
      }
    }
    return doubtful.filter(({ at }) => at.length > 0)
  })

  const uses = new Map()
  const settled = new Set()
  let hasTokens = tokenNames.some((name) => hasValue({ el: root, name }))
  for (const { declaration, vars, at } of candidates) {
    if (vars.every(({ name }) => settled.has(name))) continue
    const missingAt = (el) => [...new Set(vars.filter((use) => isMissing({ el, ...use })).map(({ name }) => name))]
    const el = at.find((candidate) => isFelt({ el: candidate, declaration, names: missingAt(candidate) }))
    if (!el) continue
    hasTokens ||= tokenNames.some((name) => hasValue({ el, name }))
    const classes = [...el.classList].slice(0, 2)
    const selector = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : classes.map((name) => `.${name}`).join('')}`
    for (const used of missingAt(el)) {
      settled.add(used)
      for (const name of originsOf({ el, name: used })) if (!uses.has(name) && !isSwitch(name)) uses.set(name, { name, prop: declaration.prop, selector })
    }
  }
  return { hasTokens, uses: [...uses.values()] }
}

// 파일로 연 화면은 ES 모듈이 막혀 비어 버린다 — 로컬 파일을 잴 때만 허용한다. 그 화면의 스크립트가 다른 로컬 파일도 읽을 수 있게 된다
const browserArgsFor = (targetUrl) => (targetUrl.startsWith('file:') ? ['--allow-file-access-from-files'] : [])

/**
 * 글자 뒤의 색을 찍은 화면에서 읽어 texts에 적고, 끝내 재지 못한 글자를 돌려준다. 보는 글자는 두 가지다.
 * 사진 위 글자는 자리마다 색이 달라 backdrop으로 적는다.
 * 조상의 바탕색으로는 기준에 못 미친 글자는 형제나 ::before가 깐 면 위에 있을 수 있다 — 읽은 색으로 background를 고친다
 */
const readBackdrops = async ({ evaluate, capture, probe, photoTexts }) => {
  const kindOf = new Map(photoTexts.map(({ id, kind }) => [id, kind]))
  for (const id of kindOf.keys()) probe.texts[id].background = ''
  // 문서 순서로 훑는다 — 한 번 옮긴 화면에서 이웃한 글자를 함께 잰다
  let left = probe.texts.flatMap((text, id) => (kindOf.has(id) || isTooPale(text) ? [id] : []))
  if (left.length === 0) return []
  // 상한까지 재고도 남으면 남았다고 알린다
  const budget = readBudget(await evaluate('({ pageHeight: document.documentElement.scrollHeight, viewportHeight: window.innerHeight })'))
  const until = Date.now() + budget.ms
  const failed = new Map()
  const turnsOf = (id) => failed.get(id)?.turns ?? 0
  let shots = 0
  for (let isFirst = true; left.length > 0 && shots < budget.shots && Date.now() < until; isFirst = false) {
    // 첫 장은 움직이지 않고 찍는다 — 내리면 색이 바뀌는 머리는 값을 모은 그 자리에서 재야 맞다.
    // 붙는 머리나 바에 가려 놓친 글자는 두 번째에 더 아래에 둔다
    const [head] = left
    const { seen, missed } = await evaluate(`window.__sutaBackdrops.aim(${JSON.stringify({ ids: left, stay: isFirst, part: turnsOf(head) === 0 ? 0.3 : 0.65 })})`)
    const found = await evaluate(`window.__sutaBackdrops.read(${JSON.stringify(seen > 0 ? await capture() : null)})`)
    if (seen > 0) shots += 1
    const done = new Set()
    for (const { id, pixels, color, parentOpacity } of found) {
      const text = probe.texts[id]
      const backdrop = readBackdrop({ pixels, color })
      if (!backdrop) continue
      Object.assign(text, { color, parentOpacity }, kindOf.has(id) ? { backdrop: { ...backdrop, kind: kindOf.get(id) } } : { background: backdrop.typical })
      done.add(id)
    }
    const reasons = new Map(missed.map(({ id, reason }) => [id, reason]))
    if (!isFirst && !done.has(head) && !reasons.has(head)) reasons.set(head, 'moving')
    for (const [id, reason] of reasons) {
      // 제 차례에 두 번 놓치면 그만둔다. 남의 차례에 지나가다 가린 것은 덜 친다 — 창 하나가 온 쪽을 덮은 화면에서 글자마다 두 번씩 옮기지 않게
      const turns = turnsOf(id) + (id === head && !isFirst ? 1 : 0.7)
      failed.set(id, { reason, turns })
      if (turns >= 2 || /^(unseen|turned)$/.test(reason)) done.add(id)
    }
    for (const { id } of found) failed.delete(id)
    left = left.filter((id) => !done.has(id))
  }
  await evaluate('window.__sutaBackdrops.end()')
  for (const id of left) failed.set(id, { reason: 'limit' })
  return [...failed].flatMap(([id, { reason }]) => {
    // 접힌 칸에 든 글자는 보이지 않으니 잴 것이 없다. 사진 위가 아닌 돌아간 글자는 조상의 바탕색으로 판정한다
    if (reason === 'unseen' || (reason === 'turned' && !kindOf.has(id))) return []
    const { selector, text } = probe.texts[id]
    probe.texts[id].background = ''
    return [{ selector, text, reason }]
  })
}

/** 화면에서 값을 모은다. 글자 줄의 좌표가 겹친 짝이 있으면 둘 다 보이는지 화면에서 한 번 더 확인한다 */
const probePage = async ({ evaluate, capture, width, height }) => {
  const { lines, photoTexts, ...probe } = await evaluate(`(${collectViewportProbe.toString()})(${JSON.stringify({ width, height })})`)
  const unread = await readBackdrops({ evaluate, capture, probe, photoTexts })
  // 짝이 이보다 많으면 이미 크게 깨진 화면이다. 하나 확인할 때마다 스크롤하므로 앞의 것만 본다
  const pairs = findTextOverlaps({ lines, texts: probe.texts }).slice(0, 300)
  const confirmed = pairs.length > 0 ? await evaluate(`window.__sutaConfirmOverlaps(${JSON.stringify(pairs)})`) : []
  const overlaps = confirmed.map(({ a, b, width, height }) => ({
    selector: probe.texts[b].selector,
    text: probe.texts[b].text,
    otherSelector: probe.texts[a].selector,
    otherText: probe.texts[a].text,
    width,
    height,
  }))
  const missingTokens = await evaluate(`(${collectMissingTokens.toString()})(${JSON.stringify([...SUTA_TOKENS])})`)
  return { ...probe, overlaps, unread, missingTokens }
}

/** 개발 서버가 준비를 마치고 스스로 새로고침하면 재던 화면이 사라진다 — 한 번만 다시 잰다 */
const measureAgainIfReloaded = async ({ measure, settle }) => {
  try {
    return await measure()
  } catch (error) {
    if (!/context was destroyed|navigated or closed|Cannot find (default execution )?context/i.test(String(error?.message))) throw error
    await settle()
    return measure()
  }
}

/** Playwright 드라이버로 뷰포트별 탐침을 수집한다 */
const runWithPlaywright = async ({ pw, executablePath, targetUrl, widths, locale, waitMs, clickSelector, missed }) => {
  const mod = pw.req(pw.resolved)
  const launchOpts = { headless: true, args: browserArgsFor(targetUrl) }
  if (executablePath && (pw.pkgName === 'playwright-core' || process.env.CHROME_PATH)) {
    launchOpts.executablePath = executablePath
  }

  let browser
  try {
    browser = await mod.chromium.launch(launchOpts)
  } catch (primaryError) {
    if (executablePath && !launchOpts.executablePath) {
      browser = await mod.chromium.launch({ headless: true, args: browserArgsFor(targetUrl), executablePath })
    } else {
      throw primaryError
    }
  }

  try {
    const probes = []
    for (const width of widths) {
      const height = width < 768 ? 844 : 800
      const page = await browser.newPage({
        viewport: { width, height },
        isMobile: width < 768,
        hasTouch: width < 768,
        locale,
      })
      const resources = createResourceLog()
      // 재는 것은 이 화면뿐이라 iframe 안의 실패는 보지 않는다. 서비스 워커의 요청은 frame()이 오류를 던진다
      const isOwnFrame = (request) => {
        try {
          return request.frame() === page.mainFrame()
        } catch {
          return false
        }
      }
      page.on('request', (request) => {
        if (request.isNavigationRequest() && isOwnFrame(request)) resources.reset()
      })
      page.on('requestfailed', (request) => {
        if (isOwnFrame(request)) resources.fail({ url: request.url(), type: request.resourceType(), reason: request.failure()?.errorText ?? '실패' })
      })
      page.on('response', (response) => {
        const request = response.request()
        if (!isOwnFrame(request)) return
        if (response.status() >= 400) resources.fail({ url: response.url(), type: request.resourceType(), reason: String(response.status()) })
        else resources.succeed({ url: response.url() })
      })
      try {
        await page.goto(targetUrl, { waitUntil: 'load', timeout: 30000 })
        if (waitMs > 0) await page.waitForTimeout(waitMs)
        if (clickSelector) {
          const locator = page.locator(clickSelector).first()
          const count = await locator.count().catch(() => 0)
          const clicked = count > 0 && (await locator.click({ timeout: 3000 }).then(() => true, () => false))
          if (clicked && waitMs > 0) await page.waitForTimeout(waitMs)
          if (!clicked) missed.push(width)
        }
        const probe = await measureAgainIfReloaded({
          measure: () =>
            probePage({
              evaluate: (expression) => page.evaluate(expression),
              capture: async () => (await page.screenshot({ type: 'png' })).toString('base64'),
              width,
              height,
            }),
          settle: async () => {
            await page.waitForLoadState('load')
            await page.waitForTimeout(waitMs)
          },
        })
        probes.push({ ...probe, failedResources: resources.list({ pageUrl: page.url() }) })
      } finally {
        await page.close()
      }
    }
    return probes
  } finally {
    await browser.close()
  }
}

/** Playwright 패키지 없이도 로컬 Chrome/Chromium을 Node 22 내장 WebSocket(CDP)으로 직접 제어한다 */
const runWithCdp = async ({ executablePath, targetUrl, widths, locale, waitMs, clickSelector, missed }) => {
  const profileDir = mkdtempSync(join(tmpdir(), 'suta-render-'))
  const chrome = spawn(
    executablePath,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--no-first-run',
      '--no-default-browser-check',
      ...browserArgsFor(targetUrl),
      '--remote-debugging-port=0',
      `--lang=${locale}`,
      `--user-data-dir=${profileDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )

  const waitForDebugPort = () =>
    new Promise((done, reject) => {
      let buffer = ''
      const timer = setTimeout(() => reject(new Error('Chrome CDP 포트가 10초 안에 열리지 않았다.')), 10000)
      const onData = (chunk) => {
        buffer += chunk.toString('utf8')
        const match = buffer.match(/DevTools listening on ws:\/\/[^:]+:(\d+)\//)
        if (match) {
          clearTimeout(timer)
          chrome.stderr.off('data', onData)
          done(Number.parseInt(match[1], 10))
        }
      }
      chrome.stderr.on('data', onData)
      chrome.once('exit', (code) => {
        clearTimeout(timer)
        reject(new Error(`Chrome이 준비 전 종료되었다(exit ${code ?? 'unknown'}).`))
      })
    })

  const openTarget = async (port) => {
    const createRes = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).catch(() => null)
    if (createRes?.ok) return createRes.json()
    const listRes = await fetch(`http://127.0.0.1:${port}/json/list`)
    const list = await listRes.json()
    const page = list.find((item) => item.type === 'page' && item.webSocketDebuggerUrl)
    if (!page) throw new Error('Chrome 페이지 대상을 찾지 못했다.')
    return page
  }

  const connectCdp = async (wsUrl) => {
    const ws = new WebSocket(wsUrl)
    await new Promise((done, reject) => {
      ws.addEventListener('open', () => done(), { once: true })
      ws.addEventListener('error', () => reject(new Error('CDP WebSocket 연결 실패')), { once: true })
    })
    let seq = 0
    const pending = new Map()
    const listeners = new Map()

    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) entry.reject(new Error(msg.error.message))
        else entry.resolve(msg.result)
        return
      }
      if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params)
      }
    })

    const send = ({ method, params = {} }) =>
      new Promise((resolveCmd, rejectCmd) => {
        const id = ++seq
        pending.set(id, { resolve: resolveCmd, reject: rejectCmd })
        ws.send(JSON.stringify({ id, method, params }))
      })

    const onceEvent = ({ method, timeoutMs = 20000 }) =>
      new Promise((done) => {
        const set = listeners.get(method) ?? new Set()
        listeners.set(method, set)
        let settled = false
        const handler = (params) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          set.delete(handler)
          done(params)
        }
        const timer = setTimeout(() => {
          if (settled) return
          settled = true
          set.delete(handler)
          done(null)
        }, timeoutMs)
        set.add(handler)
      })

    const close = () => {
      try {
        ws.close()
      } catch {
        /* 이미 닫힘 */
      }
    }
    const on = ({ method, handler }) => listeners.set(method, (listeners.get(method) ?? new Set()).add(handler))
    return { send, on, onceEvent, close }
  }

  try {
    const port = await waitForDebugPort()
    const probes = []
    for (const width of widths) {
      const height = width < 768 ? 844 : 800
      const pageTarget = await openTarget(port)
      const cdp = await connectCdp(pageTarget.webSocketDebuggerUrl)
      try {
        await cdp.send({ method: 'Page.enable' })
        await cdp.send({ method: 'Runtime.enable' })
        const resources = createResourceLog()
        // 재는 것은 이 화면(frameId가 탭의 id)뿐이라 iframe 안의 실패는 보지 않는다
        const urls = new Map()
        let pageUrl = targetUrl
        cdp.on({
          method: 'Network.requestWillBeSent',
          handler: ({ requestId, request, type, frameId }) => {
            if (frameId !== pageTarget.id) return
            urls.set(requestId, request.url)
            if (type !== 'Document') return
            resources.reset()
            pageUrl = request.url
          },
        })
        cdp.on({
          method: 'Network.loadingFailed',
          handler: ({ requestId, type, errorText }) => {
            if (urls.has(requestId)) resources.fail({ url: urls.get(requestId), type: type ?? '', reason: errorText || '실패' })
          },
        })
        cdp.on({
          method: 'Network.responseReceived',
          handler: ({ requestId, type, response }) => {
            if (!urls.has(requestId)) return
            if (response.status >= 400) resources.fail({ url: response.url, type: type ?? '', reason: String(response.status) })
            else resources.succeed({ url: response.url })
          },
        })
        await cdp.send({ method: 'Network.enable' })
        await cdp.send({
          method: 'Emulation.setDeviceMetricsOverride',
          params: { width, height, deviceScaleFactor: 1, mobile: width < 768 },
        })
        await cdp.send({ method: 'Emulation.setLocaleOverride', params: { locale } }).catch(() => {})

        const loaded = cdp.onceEvent({ method: 'Page.loadEventFired', timeoutMs: 25000 })
        const opened = await cdp.send({ method: 'Page.navigate', params: { url: targetUrl } })
        if (opened?.errorText) throw new Error(`페이지를 열지 못했다: ${opened.errorText}`)
        await loaded
        if (waitMs > 0) await sleep(waitMs)

        if (clickSelector) {
          const clickExpr = `(() => {
            const el = document.querySelector(${JSON.stringify(clickSelector)});
            const box = el?.getBoundingClientRect();
            if (!el || !box.width || !box.height || !el.checkVisibility({ checkVisibilityCSS: true })) return false;
            el.click();
            return true;
          })()`
          const clickRes = await cdp.send({
            method: 'Runtime.evaluate',
            params: { expression: clickExpr, returnByValue: true },
          })
          if (clickRes?.result?.value && waitMs > 0) await sleep(waitMs)
          if (!clickRes?.result?.value) missed.push(width)
        }

        const evaluate = async (expression) => {
          const answer = await cdp.send({ method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } })
          if (answer?.exceptionDetails) {
            throw new Error(answer.exceptionDetails.exception?.description || answer.exceptionDetails.text || '브라우저 탐침 실행 오류')
          }
          return answer.result.value
        }
        const probe = await measureAgainIfReloaded({
          measure: () =>
            probePage({
              evaluate,
              capture: async () => (await cdp.send({ method: 'Page.captureScreenshot', params: { format: 'png' } })).data,
              width,
              height,
            }),
          settle: () => sleep(waitMs + 1000),
        })
        probes.push({ ...probe, failedResources: resources.list({ pageUrl }) })
      } finally {
        cdp.close()
        if (pageTarget.id) {
          await fetch(`http://127.0.0.1:${port}/json/close/${pageTarget.id}`).catch(() => {})
        }
      }
    }
    return probes
  } finally {
    // 한 번 쓰고 버리는 프로필이라 저장할 틈을 주지 않고 끈다
    const closed = new Promise((done) => {
      if (chrome.exitCode !== null || chrome.signalCode !== null) return done()
      const timer = setTimeout(done, 3000)
      chrome.once('exit', () => {
        clearTimeout(timer)
        done()
      })
    })
    try {
      chrome.kill('SIGKILL')
    } catch {
      /* 이미 종료됨 */
    }
    await closed
    // Chrome의 자식 프로세스가 조금 더 살아 프로필을 마저 쓴다 — 지워질 때까지 1초 남짓 되풀이한다. 끝내 남아도 결과는 낸다
    for (let turn = 0; turn < 10 && existsSync(profileDir); turn += 1) {
      try {
        rmSync(profileDir, { recursive: true, force: true })
      } catch {
        await sleep(120)
      }
    }
  }
}

const main = async () => {
  const options = parseArgs(process.argv.slice(2))
  const targetUrl = resolveAndVerifyTarget(options.target)

  if (process.env.SUTA_RENDER_DISABLE_BROWSER === '1') {
    failNoBrowser('SUTA_RENDER_DISABLE_BROWSER=1 환경 변수로 브라우저 실행이 비활성화되었다.')
  }

  const pw = locatePlaywright()
  const executablePath = findBrowserExecutable()

  if (!pw && !executablePath) {
    failNoBrowser('Playwright 패키지와 시스템 Chrome/Chromium 실행 파일 모두 찾지 못했다.')
  }
  if (pw?.pkgName === 'playwright-core' && !executablePath) {
    failNoBrowser('playwright-core를 찾았지만 실행할 Chrome/Chromium 경로가 없다.')
  }

  // --click 대상을 누르지 못한 폭 — 모르고 지나가면 메뉴를 열지 않은 화면을 열었다고 읽는다
  const missed = []
  let probes
  try {
    if (pw) {
      probes = await runWithPlaywright({
        pw,
        executablePath,
        targetUrl,
        widths: options.widths,
        locale: options.locale,
        waitMs: options.waitMs,
        clickSelector: options.clickSelector,
        missed,
      })
    } else {
      probes = await runWithCdp({
        executablePath,
        targetUrl,
        widths: options.widths,
        locale: options.locale,
        waitMs: options.waitMs,
        clickSelector: options.clickSelector,
        missed,
      })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (/Executable doesn't exist|Failed to launch|ENOENT|browserType\.launch/i.test(message)) {
      failNoBrowser(message)
    }
    console.error(`렌더 검사 실행 오류: ${message}`)
    process.exit(2)
  }

  if (missed.length > 0) {
    console.error(`--click 대상(${options.clickSelector})을 ${missed.map((width) => `${width}px`).join('·')}에서 누르지 못했다 — 누르기 전 화면을 쟀다.`)
    if (missed.length === options.widths.length) process.exit(2)
  }

  const report = evaluateRenderReport({ target: targetUrl, probes, clickMissed: missed })
  // 다 쓴 뒤에 끝낸다 — 파이프로 받는 쪽이 느리면 바로 끝낸 프로세스의 긴 JSON이 잘린다
  process.stdout.write(`${options.json ? JSON.stringify(report, null, 2) : formatRenderReport(report)}\n`, () => process.exit(report.ok ? 0 : 1))
}

await main()
