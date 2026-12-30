import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CORNERS, type CornerId } from '@skills/layout-principles/assets/identity'

// 화면 바탕 부품(모바일 쪽 파일 아홉)이 서비스의 꼴(각진·중간·둥근 벌)을 따르는지 — CSS 글을 읽어 확인한다.
// 겹쳤을 때 실제로 어떻게 그려지는지는 브라우저에서 본다
const FILES = {
  base: 'screen-kit.css',
  app: 'screen-kit-app.css',
  list: 'screen-kit-list.css',
  detail: 'screen-kit-detail.css',
  form: 'screen-kit-form.css',
  cart: 'screen-kit-cart.css',
  booking: 'screen-kit-booking.css',
  ledger: 'screen-kit-ledger.css',
  settings: 'screen-kit-settings.css',
} as const
type FileKey = keyof typeof FILES

const raw = (file: string) => readFileSync(resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets', file), 'utf8')
const CSS = Object.fromEntries(Object.entries(FILES).map(([key, file]) => [key, raw(file).replace(/\/\*[\s\S]*?\*\//g, '')])) as Record<FileKey, string>

type Rule = { selectors: string[]; body: string; at: number; media: string }

// 규칙마다 선택자·선언·자리(뒤에 오는 규칙이 이긴다)·감싼 @ 규칙을 뽑는다
const rulesOf = (css: string, media = '', offset = 0): Rule[] => {
  const rules: Rule[] = []
  let start = 0
  for (let i = 0; i < css.length; i += 1) {
    if (css[i] !== '{') continue
    let depth = 1
    let end = i + 1
    while (depth > 0) {
      if (css[end] === '{') depth += 1
      if (css[end] === '}') depth -= 1
      end += 1
    }
    const head = css.slice(start, i).trim()
    const body = css.slice(i + 1, end - 1)
    if (head.startsWith('@')) rules.push(...rulesOf(body, head, offset + i + 1))
    else rules.push({ selectors: head.split(/,(?![^(]*\))/).map((part) => part.replace(/\s+/g, ' ').trim()), body, at: offset + start, media })
    start = end
    i = end - 1
  }
  return rules
}

const RULES = Object.fromEntries(Object.entries(CSS).map(([key, css]) => [key, rulesOf(css)])) as Record<FileKey, Rule[]>
const plain = (file: FileKey) => RULES[file].filter((rule) => rule.media === '')
const forced = (file: FileKey) => RULES[file].filter((rule) => rule.media.includes('forced-colors'))
const bodyOf = ({ file, selector }: { file: FileKey; selector: string }) =>
  plain(file).filter((rule) => rule.selectors.includes(selector)).map((rule) => rule.body).join('\n')
const valueOf = ({ file, selector, prop }: { file: FileKey; selector: string; prop: string }) =>
  [...bodyOf({ file, selector }).matchAll(new RegExp(`(?:^|[;{\\s])${prop}:\\s*([^;]+);`, 'g'))].at(-1)?.[1].trim() ?? ''

/** var()·min()·max()·calc()만 있는 반경 값을 px로 푼다 — tokens에 없는 이름은 폴백으로 간다 */
const px = ({ value, tokens }: { value: string; tokens: Record<string, number> }): number => {
  const text = value.trim()
  const call = text.match(/^(var|min|max|calc)\(([\s\S]*)\)$/)
  if (!call) return Number.parseFloat(text)
  const parts: string[] = []
  let depth = 0
  let part = ''
  for (const char of call[2]) {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (char === ',' && depth === 0) {
      parts.push(part)
      part = ''
    } else part += char
  }
  parts.push(part)
  if (call[1] === 'min') return Math.min(...parts.map((item) => px({ value: item, tokens })))
  if (call[1] === 'max') return Math.max(...parts.map((item) => px({ value: item, tokens })))
  if (call[1] === 'calc') {
    const [, left, right] = call[2].match(/^([\s\S]*?\))\s-\s([\s\S]+)$/) ?? []
    return px({ value: left, tokens }) - px({ value: right, tokens })
  }
  const name = parts[0].trim()
  return name in tokens ? tokens[name] : px({ value: parts.slice(1).join(','), tokens })
}

const OLD_TOKENS = { '--radius-tag': 6, '--radius-control': 8, '--radius-card': 12, '--radius-surface': 16, '--radius-sheet': 24, '--radius-full': 999 }
const cornerTokens = (id: CornerId): Record<string, number> => ({
  '--radius-full': 999,
  ...Object.fromEntries(Object.entries(CORNERS[id].radius).map(([role, value]) => [`--radius-${role}`, value])),
})

const CHAIN = {
  tag: 'var(--radius-tag, 6px)',
  control: 'var(--radius-control, 8px)',
  card: 'var(--radius-card, 12px)',
  button: 'var(--radius-button, var(--radius-control, 8px))',
  cta: 'var(--radius-cta, var(--radius-card, 12px))',
  media: 'var(--radius-media, var(--radius-tag, 6px))',
  chip: 'var(--radius-chip, var(--radius-full, 999px))',
  mark: 'var(--radius-mark, var(--radius-full, 999px))',
}

/** [파일, 선택자, 속성, 값, 기본 px, 각진 px, 둥근 px] — 기본 px은 고치기 전의 값이다 */
const ROLES: Array<[string, FileKey, string, string, string, number, number, number]> = [
  ['주 버튼·윤곽선 버튼', 'base', '.kit-button', 'border-radius', `var(--kit-button-radius, ${CHAIN.button})`, 8, 4, 999],
  ['하단 고정 큰 버튼', 'base', '.kit-actionbar .kit-button', 'border-radius', `var(--kit-actionbar-button-radius, ${CHAIN.cta})`, 12, 4, 999],
  ['사진 틀', 'base', '.kit-frame', '--_radius', `var(--kit-frame-radius, ${CHAIN.media})`, 6, 4, 20],
  ['아이콘 버튼', 'base', '.kit-icon-button', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['꼬리표', 'base', '.kit-tag', 'border-radius', CHAIN.tag, 6, 2, 8],
  ['칩', 'app', '.kit-chip', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['검색칸', 'app', '.kit-search', 'border-radius', `var(--kit-search-radius, ${CHAIN.button})`, 8, 4, 999],
  ['상태 칩', 'app', '.kit-state', 'border-radius', CHAIN.tag, 6, 2, 8],
  ['사진 줄의 썸네일 56', 'app', '.kit-item > .kit-frame', '--_radius', `var(--kit-frame-radius, min(${CHAIN.media}, 12px))`, 6, 4, 12],
  ['분류 사진의 원', 'list', '.kit-category-media', 'border-radius', CHAIN.mark, 999, 8, 999],
  ['순위 표의 바깥 모서리', 'list', '.kit-cell-rank', 'border-start-start-radius', `var(--kit-frame-radius, ${CHAIN.media})`, 6, 4, 20],
  ['순위 표의 안쪽 모서리', 'list', '.kit-cell-rank', 'border-end-end-radius', CHAIN.tag, 6, 2, 8],
  ['담기 원', 'list', '.kit-cell-add', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['사진 위 수량 알약', 'list', '.kit-cell-qty', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['수량 알약의 버튼', 'list', '.kit-cell-qty > button', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['품절 알약', 'list', '.kit-cell-flag', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['행 목록의 썸네일 96', 'list', '.kit-list .kit-cell-media > .kit-frame', '--_radius', `var(--kit-frame-radius, min(${CHAIN.media}, 12px))`, 6, 4, 12],
  ['사진 위 원 버튼', 'detail', '.kit-hero-button', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['사진 장수', 'detail', '.kit-hero-count', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['하나 고르는 칸 — 두 줄이 될 수 있어 알약이 되지 않는다', 'detail', '.kit-pick-face', 'border-radius', `var(--kit-pick-radius, ${CHAIN.control})`, 8, 4, 12],
  ['체크 상자 — 라디오처럼 둥글어지지 않는다', 'detail', '.kit-check-box', 'border-radius', `min(${CHAIN.tag}, 6px)`, 6, 2, 6],
  ['사진 카드', 'form', '.kit-choice .kit-frame', '--kit-frame-radius', `var(--kit-choice-radius, ${CHAIN.media})`, 6, 4, 20],
  ['날짜 띠의 고른 날', 'form', '.kit-day-date', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['시간 칸 — 한 줄이면 알약, 글자를 키워 두 줄이 되면 둥근 네모', 'form', '.kit-slot', 'border-radius', `min(${CHAIN.button}, 22px)`, 8, 4, 22],
  ['입력칸 묶음 — 알약이 되지 않는다', 'form', '.kit-fields', '--_fields-radius', `var(--kit-fields-radius, ${CHAIN.control})`, 8, 4, 12],
  ['요약 패널', 'form', '.kit-summary', 'border-radius', `var(--kit-summary-radius, ${CHAIN.card})`, 12, 4, 20],
  ['담은 행의 빼기', 'cart', '.kit-cart-remove', 'border-radius', CHAIN.chip, 999, 4, 999],
  ['예약의 날짜 칸', 'booking', '.kit-booking-date', 'border-radius', CHAIN.card, 12, 4, 20],
  ['지출 분류 표시', 'ledger', '.kit-ledger-mark', 'border-radius', CHAIN.mark, 999, 8, 999],
  ['번 돈 상자', 'ledger', '.kit-ledger-income', 'border-radius', CHAIN.card, 12, 4, 20],
  ['프로필 줄의 작은 버튼', 'settings', '.kit-profile-action', 'border-radius', CHAIN.button, 8, 4, 999],
]

describe('반경 — 부품마다 제 역할의 토큰을 읽는다', () => {
  it.each(ROLES)('%s', (_name, file, selector, prop, value, soft, square, round) => {
    expect(valueOf({ file, selector, prop })).toBe(value)
    // 토큰이 없거나 역할 이름이 없는 옛 토큰 파일이면 고치기 전과 같은 모양이다
    expect(px({ value, tokens: {} })).toBe(soft)
    expect(px({ value, tokens: OLD_TOKENS })).toBe(soft)
    expect(px({ value, tokens: cornerTokens('soft') })).toBe(soft)
    expect(px({ value, tokens: cornerTokens('square') })).toBe(square)
    expect(px({ value, tokens: cornerTokens('round') })).toBe(round)
  })

  it('늘 둥근 것은 사람 아바타·개수 표식·진행 막대뿐이다 — 나머지가 원으로 남으면 각진 벌에 홀로 둥글다', () => {
    const always = (Object.keys(FILES) as FileKey[]).flatMap((file) =>
      plain(file)
        .filter((rule) => /border-radius:\s*(?:var\(--radius-full|50%|999px)/.test(rule.body))
        .flatMap((rule) => rule.selectors),
    )
    expect(always.sort()).toEqual(['.kit-actionbar-count', '.kit-count', '.kit-profile-avatar', '.kit-step::before'].sort())
  })

  it('입력칸 묶음의 첫 칸·끝 칸은 바깥선 1px 안쪽의 모서리를 따른다 — 링이 모서리에서 끊기거나 칸의 바탕이 둥근 선을 덮지 않는다', () => {
    expect(valueOf({ file: 'form', selector: '.kit-fields', prop: '--_corner' })).toBe('max(0px, calc(var(--_fields-radius) - 1px))')
    expect(bodyOf({ file: 'form', selector: '.kit-fields' })).toMatch(/border-radius: var\(--_fields-radius\)/)
    // legend나 숨은 입력(보안 토큰)이 앞뒤에 있어도 칸끼리만 센다
    const first = '.kit-fields > .kit-field:nth-child(1 of .kit-field, .kit-field-pair)'
    const last = '.kit-fields > .kit-field:nth-last-child(1 of .kit-field, .kit-field-pair)'
    for (const edge of ['start-start', 'start-end']) expect(valueOf({ file: 'form', selector: first, prop: `border-${edge}-radius` })).toBe('var(--_corner)')
    for (const edge of ['end-start', 'end-end']) expect(valueOf({ file: 'form', selector: last, prop: `border-${edge}-radius` })).toBe('var(--_corner)')
  })

  it('설정 묶음 마지막 행의 포커스 링은 묶음의 모서리를 따라 끊기지 않는다 — 폰 폭(모서리 0)에서는 네모다', () => {
    const group = 'var(--kit-rows-radius, var(--kit-card-radius, var(--_card-wide, 0px)))'
    const selector = '.kit-rows:last-child > .kit-row:last-child > .kit-row-link'
    expect(valueOf({ file: 'settings', selector: '.kit-group', prop: 'border-radius' })).toBe(group)
    for (const edge of ['end-start', 'end-end']) {
      const value = valueOf({ file: 'settings', selector, prop: `border-${edge}-radius` })
      expect(value).toBe(`max(0px, calc(${group} - 8px))`)
    }
  })

  it('두 줄이 된 버튼은 글자가 위아래 끝에 붙지 않는다 — 한 줄 높이는 그대로다', () => {
    expect(valueOf({ file: 'base', selector: '.kit-button', prop: 'padding' })).toMatch(/^var\(--space-1, 4px\) /)
    expect(valueOf({ file: 'base', selector: '.kit-button-small', prop: 'padding' })).toMatch(/^var\(--space-1, 4px\) /)
  })

  it('옛 토큰만 바꾼 프로젝트도 따라간다 — 역할 이름은 바탕 토큰을 거쳐 숫자로 떨어진다', () => {
    const custom = { ...OLD_TOKENS, '--radius-control': 10, '--radius-tag': 3 }
    expect(px({ value: valueOf({ file: 'base', selector: '.kit-button', prop: 'border-radius' }), tokens: custom })).toBe(10)
    expect(px({ value: valueOf({ file: 'base', selector: '.kit-frame', prop: '--_radius' }), tokens: custom })).toBe(3)
  })
})

describe('탭의 꼴 — 회색 통은 폭을 똑같이 나누는 탭에만', () => {
  const TRACK = "[data-suta-tabs='track'] .kit-tabs[data-fill]"
  const trackRules = RULES.base.filter((rule) => rule.selectors.some((selector) => selector.includes('data-suta-tabs')))

  it('정하지 않았거나 line이면 지금 그대로다 — 줄의 선과 현재 칸의 밑줄 2px', () => {
    expect(bodyOf({ file: 'base', selector: '.kit-tabs' })).toMatch(/box-shadow: inset 0 -1px 0 var\(--color-line, #ededed\)/)
    expect(bodyOf({ file: 'base', selector: '.kit-tab' })).toMatch(/border-block-end: 2px solid transparent/)
    expect(bodyOf({ file: 'base', selector: '.kit-tab' })).toMatch(/border-radius: 0;/)
    expect(bodyOf({ file: 'base', selector: '.kit-tabs[data-fill]' })).toMatch(/gap: 0;\s*padding-inline: 0;/)
    expect(bodyOf({ file: 'base', selector: ".kit-tab[aria-selected='true']" })).toMatch(/border-block-end-color: currentColor/)
    expect(CSS.base).not.toContain("data-suta-tabs='line'")
  })

  it('통의 규칙은 모두 [data-fill] 탭에만 걸린다 — 넘기는 많은 탭은 밑줄로 남는다', () => {
    expect(trackRules.length).toBeGreaterThan(3)
    for (const selector of trackRules.flatMap((rule) => rule.selectors)) expect(selector.startsWith(TRACK), selector).toBe(true)
    for (const file of (Object.keys(FILES) as FileKey[]).filter((key) => key !== 'base')) expect(CSS[file], file).not.toContain('data-suta-tabs')
  })

  it('통은 줄의 바탕 위에 따로 그린다 — 회색 바탕 화면에서도 머리의 흰 면이 이어지고 통이 보인다', () => {
    expect(bodyOf({ file: 'base', selector: TRACK })).toMatch(/box-shadow: none/)
    expect(bodyOf({ file: 'base', selector: TRACK })).toMatch(/isolation: isolate/)
    expect(bodyOf({ file: 'base', selector: TRACK })).not.toMatch(/background/)
    const well = bodyOf({ file: 'base', selector: `${TRACK}::before` })
    expect(well).toMatch(/inset: var\(--space-1, 4px\) var\(--_inline\) var\(--space-3, 12px\)/)
    expect(well).toMatch(/border-radius: var\(--_track-radius\)/)
    expect(CSS.app).toMatch(/\.kit-canvas \.kit-tabs \{\s*background: var\(--color-surface, #fff\)/)
  })

  it('통의 반경은 버튼과 같고, 안쪽 칸은 통의 여백(2)만큼 작다', () => {
    const radius = valueOf({ file: 'base', selector: TRACK, prop: '--_track-radius' })
    expect(radius).toBe(`var(--kit-tabs-radius, ${CHAIN.button})`)
    const tab = valueOf({ file: 'base', selector: `${TRACK} .kit-tab`, prop: 'border-radius' })
    expect(tab).toBe('max(0px, calc(var(--_track-radius) - 2px))')
    expect(px({ value: tab, tokens: { '--_track-radius': 8 } })).toBe(6)
    expect(px({ value: tab, tokens: { '--_track-radius': 0 } })).toBe(0)
  })

  it('칸 이름이 길거나 글자를 키워도 통 밖으로 나가지 않는다 — 낱말 사이에서 꺾이고, 낱말 하나가 칸보다 길면 낱말 안에서 꺾인다', () => {
    const tab = `${TRACK} .kit-tab`
    expect(valueOf({ file: 'base', selector: tab, prop: 'white-space' })).toBe('normal')
    expect(valueOf({ file: 'base', selector: tab, prop: 'overflow-wrap' })).toBe('anywhere')
  })

  it('한 칸만 두 줄이 돼도 고른 칸의 면은 통의 높이를 채운다 — 목록(li > a)으로 만든 탭도 같다', () => {
    expect(valueOf({ file: 'base', selector: `${TRACK} .kit-tab`, prop: 'align-self' })).toBe('stretch')
    expect(valueOf({ file: 'base', selector: `${TRACK} > li`, prop: 'display' })).toBe('flex')
  })

  it('칸은 높이 44이고 밑줄이 없다. 고른 칸은 떠 있는 면 + 가장 낮은 그림자 — 다크에서도 통(바탕)보다 밝다', () => {
    const tab = bodyOf({ file: 'base', selector: `${TRACK} .kit-tab` })
    expect(tab).toMatch(/min-block-size: var\(--kit-tab-height, var\(--tap-min, 44px\)\)/)
    expect(tab).toMatch(/border: 0/)
    const on = bodyOf({ file: 'base', selector: `${TRACK} .kit-tab:is([aria-selected='true'], [aria-current='page'], [aria-current='true'])` })
    expect(on).toMatch(/var\(--color-surface-elevated, var\(--color-surface, #fff\)\)/)
    expect(on).toMatch(/var\(--shadow-low,/)
    expect(on).toMatch(/inset 0 0 0 1px var\(--color-line-elevated, transparent\)/)
    expect(bodyOf({ file: 'base', selector: `${TRACK}::before` })).toMatch(/var\(--color-canvas, #f4f4f4\)/)
  })

  it('고대비에서는 배경이 지워진다 — 통에 테두리, 고른 칸은 시스템 강조색', () => {
    const rules = forced('base').filter((rule) => rule.selectors.some((selector) => selector.startsWith(TRACK)))
    const text = rules.map((rule) => `${rule.selectors.join(', ')} {${rule.body}}`).join('\n')
    expect(text).toMatch(/::before \{\s*border: 1px solid CanvasText/)
    expect(text).toMatch(/outline-color: HighlightText;\s*background: Highlight;\s*color: HighlightText;\s*forced-color-adjust: none/)
    // 고른 칸에서 강제 색을 껐으니 그 안의 개수도 같은 글자색을 물려받아야 읽힌다
    expect(text).toMatch(/\.kit-tab-count \{\s*color: inherit/)
  })
})

describe('보조 버튼의 꼴 — 어느 벌이나 윤곽선', () => {
  it('회색 면으로 바꾸는 변형을 두지 않는다 — 옅은 테두리 그대로이고 모서리만 벌을 따른다', () => {
    const outline = bodyOf({ file: 'base', selector: '.kit-button-outline' })
    expect(outline).toMatch(/background: var\(--color-surface, #fff\)/)
    expect(outline).toMatch(/box-shadow: inset 0 0 0 1px var\(--kit-button-outline, var\(--color-line-control, #e0e0e0\)\)/)
    expect(outline).not.toContain('border-radius')
    for (const file of Object.keys(FILES) as FileKey[]) expect(CSS[file], file).not.toContain('data-suta-secondary')
  })
})
