import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CORNERS, type CornerId } from '@skills/layout-principles/assets/identity'
import { RADIUS } from '@skills/layout-principles/assets/layoutTokens'

/** 업무·학습·커뮤니티·랜딩 부품이 서비스의 모서리 벌(각진·중간·둥근)을 따르는가.
 * 글자를 맞춰 보지 않고 CSS의 값을 풀어 px로 견준다 — 사슬을 어떻게 적었든 화면에 나오는 모양이 기준이다 */

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const FILES = ['dashboard', 'desk', 'learn', 'community', 'landing'] as const
type File = (typeof FILES)[number]
const cssOf = Object.fromEntries(FILES.map((file) => [file, readFileSync(resolve(assetsDir, `screen-kit-${file}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')])) as Record<File, string>

type Rule = { at: string; selectors: string[]; declarations: Record<string, string> }

/** @ 묶음(컨테이너·미디어) 안쪽까지 펼친 규칙 목록 */
const parseRules = ({ css, at = '' }: { css: string; at?: string }): Rule[] => {
  const rules: Rule[] = []
  let from = 0
  for (let open = css.indexOf('{'); open >= 0; open = css.indexOf('{', from)) {
    const head = css.slice(from, open).trim()
    let end = open + 1
    for (let depth = 1; depth > 0; end += 1) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0
    const body = css.slice(open + 1, end - 1)
    if (head.startsWith('@')) rules.push(...parseRules({ css: body, at: `${at} ${head}`.trim() }))
    else {
      const declarations = Object.fromEntries(
        body
          .split(';')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]),
      )
      rules.push({ at, selectors: head.split(',').map((selector) => selector.trim().replace(/\s+/g, ' ')), declarations })
    }
    from = end
  }
  return rules
}

const rulesOf = Object.fromEntries(FILES.map((file) => [file, parseRules({ css: cssOf[file] })])) as Record<File, Rule[]>

/** 괄호 짝을 맞춰 첫 쉼표에서 나눈다 — var(--a, var(--b, 6px))의 이름과 폴백 */
const splitVar = (inner: string) => {
  let depth = 0
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '(') depth += 1
    if (inner[i] === ')') depth -= 1
    if (inner[i] === ',' && depth === 0) return { name: inner.slice(0, i).trim(), fallback: inner.slice(i + 1).trim() }
  }
  return { name: inner.trim(), fallback: undefined }
}

const resolveVars = ({ value, tokens }: { value: string; tokens: Record<string, string> }): string => {
  const start = value.indexOf('var(')
  if (start < 0) return value
  let end = start + 4
  for (let depth = 1; depth > 0; end += 1) depth += value[end] === '(' ? 1 : value[end] === ')' ? -1 : 0
  const { name, fallback } = splitVar(value.slice(start + 4, end - 1))
  const found = tokens[name] ?? fallback
  if (found === undefined) throw new Error(`${name}에 폴백이 없다`)
  return resolveVars({ value: value.slice(0, start) + found + value.slice(end), tokens })
}

/** px 식(min·max·calc)을 수로 — 모서리 값에 나오는 것만 다룬다 */
const toPx = (text: string) => {
  const expression = text.replace(/(\d+(?:\.\d+)?)px/g, '$1').replace(/\bcalc\(/g, '(').replace(/\b(min|max)\(/g, 'Math.$1(')
  if (!/^[\d\s.+\-*/(),]*$/.test(expression.replace(/Math\.(min|max)/g, ''))) throw new Error(`풀 수 없는 값: ${text}`)
  return Number(new Function(`return ${expression}`)())
}

const SPACE = { '--space-1': '4px' }
const cornerTokens = (corner: CornerId) => ({ ...SPACE, '--radius-full': '999px', ...Object.fromEntries(Object.entries(CORNERS[corner].radius).map(([role, px]) => [`--radius-${role}`, `${px}px`])) })
/** 역할 이름이 아직 없는 옛 토큰 파일 — 바탕 다섯 값과 full만 있다 */
const OLD_TOKENS = Object.fromEntries(Object.entries(RADIUS).map(([name, px]) => [`--radius-${name}`, `${px}px`]))

const WIDE = '@container kit (min-width: 600px)'
type Case = { file: File; selector: string; property?: string; at?: string; square: number; soft: number; round: number }

const valueOf = ({ file, selector, property = 'border-radius', at = '' }: Case) => {
  const found = rulesOf[file].filter((rule) => rule.at === at && rule.selectors.includes(selector) && property in rule.declarations)
  if (found.length === 0) throw new Error(`${file}: ${selector} { ${property} }가 없다`)
  return found[found.length - 1].declarations[property]
}

const PILL = 999
/** 한 줄짜리 버튼 — 둥근 벌에서 알약이 되는 것은 이 목록뿐이다 */
const ONE_LINE: Case[] = [
  { file: 'desk', selector: '.kit-desk', property: '--kit-button-radius', square: 4, soft: 6, round: PILL },
  { file: 'desk', selector: '.kit-desk', property: '--kit-search-radius', square: 4, soft: 6, round: PILL },
  { file: 'desk', selector: '.kit-desk-icon', square: 4, soft: 6, round: PILL },
  { file: 'desk', selector: '.kit-desk-select', square: 4, soft: 6, round: PILL },
  { file: 'desk', selector: '.kit-desk-cell-select', square: 4, soft: 6, round: PILL },
  { file: 'desk', selector: '.kit-desk-sorts button', square: 4, soft: 6, round: PILL },
  { file: 'desk', selector: '.kit-desk-toggle', square: 4, soft: 6, round: PILL },
  { file: 'desk', selector: '.kit-desk-page', square: 4, soft: 6, round: PILL },
  { file: 'landing', selector: '.kit-land-nav-link', square: 4, soft: 8, round: PILL },
  /* 월·연 전환은 옆에 놓이는 수량 단추·세그먼트와 한 벌이다 — 홀로 알약이면 두 회사의 조작처럼 보인다 */
  { file: 'landing', selector: '.kit-land-billing', square: 4, soft: 8, round: PILL },
]
/** 기본이 알약인 버튼·한 줄 입력 — 각진 벌에서 홀로 둥글게 남지 않는다 */
const PILL_BY_DEFAULT: Case[] = [
  { file: 'desk', selector: '.kit-desk-filter-toggle', property: '--kit-button-radius', square: 4, soft: PILL, round: PILL },
  { file: 'learn', selector: '.kit-learn-streak', square: 4, soft: PILL, round: PILL },
  { file: 'community', selector: '.kit-comm-write', square: 4, soft: PILL, round: PILL },
  { file: 'community', selector: '.kit-comm-like', square: 4, soft: PILL, round: PILL },
  { file: 'community', selector: '.kit-comm-composer-input', square: 4, soft: PILL, round: PILL },
]
/** 눌리는 긴 행 — 알약이 되지 않는다(12까지) */
const LONG_ROWS: Case[] = [
  { file: 'desk', selector: '.kit-desk-nav-item', square: 4, soft: 6, round: 12 },
  { file: 'desk', selector: '.kit-desk-menu-item', square: 4, soft: 6, round: 12 },
  { file: 'desk', selector: '.kit-desk-filter-group-head', square: 4, soft: 6, round: 12 },
  { file: 'desk', selector: '.kit-desk-sort:focus-visible', square: 4, soft: 6, round: 12 },
]
/** 여러 줄이 들어가는 상자·칸 */
const BOXES: Case[] = [
  { file: 'dashboard', selector: '.kit-panel', square: 4, soft: 8, round: 20 },
  { file: 'dashboard', selector: '.kit-metrics', square: 4, soft: 12, round: 20 },
  { file: 'dashboard', selector: '.kit-compare-tip', square: 4, soft: 8, round: 12 },
  { file: 'desk', selector: '.kit-desk-table', at: WIDE, square: 4, soft: 8, round: 20 },
  { file: 'desk', selector: '.kit-desk-notice', square: 4, soft: 8, round: 20 },
  { file: 'desk', selector: '.kit-desk-note', square: 4, soft: 8, round: 20 },
  { file: 'desk', selector: '.kit-desk-panel-body', property: '--kit-metric-radius', square: 4, soft: 8, round: 20 },
  { file: 'desk', selector: '.kit-desk-menu', square: 4, soft: 12, round: 20 },
  { file: 'desk', selector: '.kit-desk-shell[data-nav-open] .kit-desk-nav', property: 'border-start-start-radius', square: 4, soft: 12, round: 20 },
  { file: 'desk', selector: '.kit-desk-shell[data-nav-open] .kit-desk-nav', property: 'border-end-start-radius', square: 4, soft: 12, round: 20 },
  { file: 'desk', selector: '.kit-desk-anchor', square: 4, soft: 8, round: 12 },
  { file: 'desk', selector: '.kit-desk-inline-form', property: '--kit-search-radius', square: 4, soft: 6, round: 12 },
  { file: 'learn', selector: '.kit-learn-term', square: 4, soft: 8, round: 12 },
  { file: 'landing', selector: '.kit-land-plan', square: 8, soft: 16, round: 24 },
  { file: 'landing', selector: '.kit-land-hero-visual', square: 8, soft: 16, round: 24 },
  { file: 'landing', selector: '.kit-land-cta-inner', square: 8, soft: 24, round: 28 },
]
/** 사진 — 작은 썸네일(96 이하)은 12까지. 더 둥글면 앱 아이콘처럼 보인다 */
const PHOTOS: Case[] = [
  { file: 'dashboard', selector: '.kit-rank > .kit-frame', property: '--kit-frame-radius', square: 4, soft: 8, round: 12 },
  { file: 'learn', selector: '.kit-learn-cover', square: 4, soft: 6, round: 12 },
  { file: 'learn', selector: '.kit-learn-course-cover', square: 4, soft: 6, round: 12 },
  { file: 'community', selector: '.kit-comm-thumb img', square: 4, soft: 6, round: 12 },
  { file: 'community', selector: '.kit-comm-photo img', square: 4, soft: 6, round: 20 },
]
/** 꼬리표·작은 표시 */
const TAGS: Case[] = [
  { file: 'dashboard', selector: '.kit-status[data-attention]', square: 2, soft: 6, round: 8 },
  { file: 'learn', selector: '.kit-learn-unit-no', square: 2, soft: 6, round: 8 },
  { file: 'community', selector: '.kit-comm-writer', square: 2, soft: 6, round: 8 },
  { file: 'landing', selector: '.kit-land-plan-badge', square: 2, soft: 6, round: 8 },
  { file: 'desk', selector: '.kit-desk-text-button', square: 2, soft: 6, round: 8 },
]
const CASES = [...ONE_LINE, ...PILL_BY_DEFAULT, ...LONG_ROWS, ...BOXES, ...PHOTOS, ...TAGS]
const named = CASES.map((item) => [`${item.file} ${item.selector}${item.property ? ` ${item.property}` : ''}`, item] as const)

describe('screen-kit 업무·학습·커뮤니티·랜딩 — 서비스의 모서리 벌을 따른다', () => {
  it.each(named)('%s', (_, item) => {
    const value = valueOf(item)
    const px = (corner: CornerId) => toPx(resolveVars({ value, tokens: cornerTokens(corner) }))
    expect({ square: px('square'), soft: px('soft'), round: px('round') }).toEqual({ square: item.square, soft: item.soft, round: item.round })
    // 토큰 파일이 없거나 역할 이름이 없는 옛 토큰 파일이어도 기본(중간) 모양 그대로다
    expect(toPx(resolveVars({ value, tokens: {} })), '토큰 없음').toBe(item.soft)
    expect(toPx(resolveVars({ value, tokens: OLD_TOKENS })), '옛 토큰').toBe(item.soft)
  })

  it('체크 상자는 어느 벌에서도 6을 넘지 않는다 — 더 둥글면 하나만 고르는 라디오로 읽힌다', () => {
    const value = valueOf({ file: 'desk', selector: '.kit-desk-check-box', square: 2, soft: 6, round: 6 })
    for (const corner of ['square', 'soft', 'round'] as const) expect(toPx(resolveVars({ value, tokens: cornerTokens(corner) }))).toBe(Math.min(6, CORNERS[corner].radius.tag))
    expect(toPx(resolveVars({ value, tokens: { '--radius-tag': '20px' } }))).toBe(6)
  })

  it('표의 귀퉁이 칸은 바깥 모서리와 함께 바뀐다 — 머리의 회색 바탕과 첫·끝 행의 면이 모서리 밖으로 나오지 않게 테두리 1px만큼 작다', () => {
    const outer = valueOf({ file: 'desk', selector: '.kit-desk-table', at: WIDE, square: 4, soft: 8, round: 20 })
    const corners = [
      ['.kit-desk-table thead tr:first-child > :first-child', 'border-start-start-radius'],
      ['.kit-desk-table thead tr:first-child > :last-child', 'border-start-end-radius'],
      ['.kit-desk-table tbody tr:last-child > :first-child', 'border-end-start-radius'],
      ['.kit-desk-table tbody tr:last-child > :last-child', 'border-end-end-radius'],
    ]
    for (const [selector, property] of corners) {
      const inner = valueOf({ file: 'desk', selector, property, at: WIDE, square: 3, soft: 7, round: 19 })
      for (const corner of ['square', 'soft', 'round'] as const) {
        const tokens = cornerTokens(corner)
        expect(toPx(resolveVars({ value: inner, tokens })), `${selector} ${corner}`).toBe(toPx(resolveVars({ value: outer, tokens })) - 1)
      }
    }
  })

  it('마지막 행의 포커스 링은 둥근 벌에서만 따라 둥글어진다 — 기본 화면(8)의 링은 그대로 각지고, 20인 표에서 링이 모서리 밖으로 크게 나오지 않는다', () => {
    const selector = '.kit-desk-table tbody tr:last-child .kit-desk-open:focus-visible::after'
    for (const property of ['border-end-start-radius', 'border-end-end-radius']) {
      const value = valueOf({ file: 'desk', selector, property, at: WIDE, square: 0, soft: 0, round: 12 })
      const px = (corner: CornerId) => toPx(resolveVars({ value, tokens: cornerTokens(corner) }))
      expect([px('square'), px('soft'), px('round'), toPx(resolveVars({ value, tokens: {} }))]).toEqual([0, 0, 12, 0])
    }
  })

  it('요금제 결제 주기의 눌린 칸은 통의 안쪽 여백만큼 덜 둥글다', () => {
    const track = valueOf({ file: 'landing', selector: '.kit-land-billing', square: 4, soft: 8, round: PILL })
    const button = valueOf({ file: 'landing', selector: '.kit-land-billing-btn', square: 0, soft: 4, round: 995 })
    for (const corner of ['square', 'soft', 'round'] as const) {
      const tokens = cornerTokens(corner)
      expect(toPx(resolveVars({ value: button, tokens }))).toBe(Math.max(0, toPx(resolveVars({ value: track, tokens })) - 4))
    }
  })

  it('토큰을 거치지 않은 모서리와, 벌을 따르지 않는 완전 둥근 값은 정한 곳에만 있다', () => {
    const fixed: string[] = []
    const full: string[] = []
    for (const file of FILES)
      for (const { selectors, declarations } of rulesOf[file])
        for (const [property, value] of Object.entries(declarations)) {
          if (!/radius$/.test(property) || /^(?:0|inherit)$/.test(value)) continue
          if (!value.includes('var(--')) fixed.push(`${file} ${selectors[0]}`)
          if (/^var\(--radius-full/.test(value)) full.push(`${file} ${selectors[0]}`)
        }
    // 범례 견본 8px의 모서리 2 — 막대 끝을 줄인 것이다
    expect(fixed).toEqual(['dashboard .kit-legend > li::before'])
    // 진행 막대·완료 원·상태 원·개수 배지·아바타·사진 위 재생 원 — 데이터 표식과 사람은 벌이 바뀌어도 같은 모양이다
    expect(full).toEqual([
      'dashboard .kit-goal-bar',
      'desk .kit-desk-done-mark',
      'desk .kit-desk-badge',
      'learn .kit-learn-segment',
      'learn .kit-learn-day-mark',
      'learn .kit-learn-bar',
      'learn .kit-learn-state::before',
      'learn .kit-learn-play',
      'community .kit-comm-photo-count',
      'community .kit-comm-avatar',
      'community .kit-comm-photo-pill',
    ])
  })
})
