#!/usr/bin/env node
/**
 * suta 렌더 검사 CLI — 실제 Chromium 브라우저로 URL이나 로컬 HTML을 열어 계산된 스타일·좌표 기반 결함을 잡는다.
 *
 *   node audit-render.mjs http://localhost:5173/suta/
 *   node audit-render.mjs ./dist/index.html --widths 320,390,1280
 *   node audit-render.mjs --url ./page.html --click ".kit-desk-open" --wait 300 --json
 *
 * 검사 항목(6가지):
 *   horizontal-overflow · tiny-text · small-touch-target · clipped-text · occluded-content · low-contrast
 *
 * 드라이버 탐색 순서:
 *   1) playwright / playwright-core (cwd · 스크립트 상위 · BENCH_NODE_PATH · npm root -g)
 *   2) 로컬 Chrome / Chromium 실행 파일 직접 제어(Node 22 내장 WebSocket + CDP, 추가 패키지 불필요)
 *   3) 둘 다 없거나 SUTA_RENDER_DISABLE_BROWSER=1 이면 설치 안내를 출력하고 종료 코드 2로 깔끔히 종료
 *
 * 종료 코드: 통과 0, error 1건 이상 1, 사용법 오류·브라우저 미설치 2.
 */
import { execSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  evaluateRenderReport,
  formatRenderReport,
  normalizeTargetUrl,
  parseWidths,
} from './renderAuditCore.ts'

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

  const parseRgbColor = (raw) => {
    if (!raw || raw === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
    const m = raw.match(/rgba?\(\s*([^)]+)\s*\)/i)
    if (!m) return null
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
    const matches = [...bgImage.matchAll(/rgba?\([^)]+\)/gi)]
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

  /** 조상 체인을 따라 반투명 배경을 합성해 글자 뒤에 실제로 놓인 불투명 바탕색을 구한다 */
  const resolveBackground = (el) => {
    const layers = []
    for (let node = el; node; node = node.parentElement) {
      const cs = getComputedStyle(node)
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

  const effectiveTextColor = (el, cs) => {
    const fg = parseRgbColor(cs.color)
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
  window.scrollTo(0, 0)
  await nextFrames()

  const scrollWidth = document.documentElement.scrollWidth
  const topScrollY = window.scrollY
  const topVw = window.innerWidth
  const topVh = window.innerHeight

  // 1. 보이는 글자 탐침 수집
  const texts = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? '').trim()
    const el = node.parentElement
    if (!text || !el || el.closest('svg') || !isVisible(el)) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const rect = range.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) continue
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
    })
  }

  // 2. 조작 영역(터치·클릭 타깃) 수집 — 체크박스·라디오는 연결된 label 영역으로 확장하고 문장 안 링크는 표시한다
  const targetSelector =
    'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="switch"], [role="tab"], [role="checkbox"], [role="radio"]'
  const targets = []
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
    targets.push({
      selector: selectorOf(el),
      label: labelText,
      width: rect.width,
      height: rect.height,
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

  // 4. 하단 고정·끈적임 바 수집 — 문서 끝까지 스크롤했을 때 마지막 본문과 겹치는지 문서 좌표계로 비교한다
  window.scrollTo(0, document.documentElement.scrollHeight)
  await nextFrames()
  const bottomScrollY = window.scrollY
  const bottomVh = window.innerHeight
  const bottomBarCandidates = []
  for (const el of document.body.querySelectorAll('*')) {
    if (!isVisible(el)) continue
    if (sidePanelEls.some((panel) => panel === el || panel.contains(el))) continue
    const cs = getComputedStyle(el)
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue
    const r = el.getBoundingClientRect()
    if (r.height > 0 && r.height < bottomVh * 0.4 && r.bottom >= bottomVh - 2 && r.top > bottomVh * 0.5) {
      bottomBarCandidates.push(el)
    }
  }
  const bottomBarEls = bottomBarCandidates.filter(
    (el) => !bottomBarCandidates.some((other) => other !== el && other.contains(el)),
  )
  for (const el of bottomBarEls) {
    occluders.push({
      selector: selectorOf(el),
      kind: 'fixed-bar',
      box: docBoxOf({ rect: el.getBoundingClientRect(), scrollY: bottomScrollY }),
    })
  }

  // 스크롤 위치를 복원한 뒤 본문 콘텐츠 상자(표 셀·리프 글자 블록)를 같은 문서 좌표계로 수집한다
  window.scrollTo(0, initialScrollY)
  await nextFrames()
  const contentScrollY = window.scrollY
  const allOccluderEls = [...sidePanelEls, ...bottomBarEls]
  const contentBoxes = []

  if (allOccluderEls.length > 0) {
    const insideAnyOccluder = (el) => allOccluderEls.some((occ) => occ === el || occ.contains(el))

    for (const cell of document.body.querySelectorAll('td, th')) {
      if (!isVisible(cell) || insideAnyOccluder(cell)) continue
      if (getComputedStyle(cell).position === 'fixed') continue
      const text = (cell.textContent ?? '').trim()
      if (!text && !cell.querySelector('button, a, input, select')) continue
      contentBoxes.push({
        selector: selectorOf(cell),
        kind: 'table-cell',
        text: text.slice(0, 40),
        box: docBoxOf({ rect: cell.getBoundingClientRect(), scrollY: contentScrollY }),
      })
    }

    for (const el of document.body.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, span, button, a')) {
      if (!isVisible(el) || insideAnyOccluder(el)) continue
      if (el.closest('td, th')) continue
      if (getComputedStyle(el).position === 'fixed') continue
      const text = ownText(el)
      if (!text) continue
      contentBoxes.push({
        selector: selectorOf(el),
        kind: 'text',
        text: text.slice(0, 40),
        box: docBoxOf({ rect: el.getBoundingClientRect(), scrollY: contentScrollY }),
      })
    }
  }

  return {
    viewport: { width, height },
    scrollWidth,
    texts,
    targets,
    occluders,
    contentBoxes,
  }
}

/** Playwright 드라이버로 뷰포트별 탐침을 수집한다 */
const runWithPlaywright = async ({ pw, executablePath, targetUrl, widths, locale, waitMs, clickSelector }) => {
  const mod = pw.req(pw.resolved)
  const launchOpts = { headless: true }
  if (executablePath && (pw.pkgName === 'playwright-core' || process.env.CHROME_PATH)) {
    launchOpts.executablePath = executablePath
  }

  let browser
  try {
    browser = await mod.chromium.launch(launchOpts)
  } catch (primaryError) {
    if (executablePath && !launchOpts.executablePath) {
      browser = await mod.chromium.launch({ headless: true, executablePath })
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
      try {
        await page.goto(targetUrl, { waitUntil: 'load', timeout: 30000 })
        if (waitMs > 0) await page.waitForTimeout(waitMs)
        if (clickSelector) {
          const locator = page.locator(clickSelector).first()
          const count = await locator.count().catch(() => 0)
          if (count > 0) {
            await locator.click({ timeout: 3000 }).catch(() => {})
            if (waitMs > 0) await page.waitForTimeout(waitMs)
          }
        }
        const probe = await page.evaluate(collectViewportProbe, { width, height })
        probes.push(probe)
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
const runWithCdp = async ({ executablePath, targetUrl, widths, locale, waitMs, clickSelector }) => {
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
    return { send, onceEvent, close }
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
        await cdp.send({
          method: 'Emulation.setDeviceMetricsOverride',
          params: { width, height, deviceScaleFactor: 1, mobile: width < 768 },
        })
        await cdp.send({ method: 'Emulation.setLocaleOverride', params: { locale } }).catch(() => {})

        const loaded = cdp.onceEvent({ method: 'Page.loadEventFired', timeoutMs: 25000 })
        await cdp.send({ method: 'Page.navigate', params: { url: targetUrl } })
        await loaded
        if (waitMs > 0) await sleep(waitMs)

        if (clickSelector) {
          const clickExpr = `(() => {
            const el = document.querySelector(${JSON.stringify(clickSelector)});
            if (!el) return false;
            el.click();
            return true;
          })()`
          const clickRes = await cdp.send({
            method: 'Runtime.evaluate',
            params: { expression: clickExpr, returnByValue: true },
          })
          if (clickRes?.result?.value && waitMs > 0) await sleep(waitMs)
        }

        const evalRes = await cdp.send({
          method: 'Runtime.evaluate',
          params: {
            expression: `(${collectViewportProbe.toString()})(${JSON.stringify({ width, height })})`,
            returnByValue: true,
            awaitPromise: true,
          },
        })
        if (evalRes?.exceptionDetails) {
          throw new Error(evalRes.exceptionDetails.text || '브라우저 탐침 실행 오류')
        }
        probes.push(evalRes.result.value)
      } finally {
        cdp.close()
        if (pageTarget.id) {
          await fetch(`http://127.0.0.1:${port}/json/close/${pageTarget.id}`).catch(() => {})
        }
      }
    }
    return probes
  } finally {
    try {
      chrome.kill('SIGTERM')
    } catch {
      /* 이미 종료됨 */
    }
    try {
      rmSync(profileDir, { recursive: true, force: true })
    } catch {
      /* 임시 폴더 정리 실패 무시 */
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
      })
    } else {
      probes = await runWithCdp({
        executablePath,
        targetUrl,
        widths: options.widths,
        locale: options.locale,
        waitMs: options.waitMs,
        clickSelector: options.clickSelector,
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

  const report = evaluateRenderReport({ target: targetUrl, probes })
  if (options.json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    console.log(formatRenderReport(report))
  }
  process.exit(report.ok ? 0 : 1)
}

await main()
