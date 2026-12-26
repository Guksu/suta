import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CHART, CHART_DARK, CHART_OTHER, CHART_OTHER_DARK, COLOR, COLOR_DARK, FONT, GAP, LAYER, LEADING, LIMITS, RADIUS, RATIO, SCRIM, SHADOW, SPACE, STATE, TEXT, WEIGHT, contrastRatio, groupGapOk, isOnGrid, nearestSpace, toPx } from '@skills/layout-principles/assets/layoutTokens'
import { contrastExact, oklchOf } from '@skills/layout-principles/assets/palette'

// vitest는 demo/에서 돈다 — 정본 CSS를 파일로 읽어 TS 상수와 비교한다(두 벌이 어긋나면 검사기와 화면이 다른 척도를 쓴다)
const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
const rootBlock = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
const darkBlock = css.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
const cssVarFrom = ({ block, name }: { block: string; name: string }) => block.match(new RegExp(`(?:^|\\n)\\s*${name}:\\s*([^;]+);`))?.[1].trim()
const cssVar = (name: string) => cssVarFrom({ block: rootBlock, name })
const darkCssVar = (name: string) => cssVarFrom({ block: darkBlock, name })
const tokenName = (key: string) => `--color-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`

describe('layoutTokens — CSS 토큰과 TS 상수가 같은 값이다', () => {
  it('간격 척도 8단계가 CSS와 일치하고, 이름의 숫자 × 4 = px다', () => {
    expect(Object.keys(SPACE)).toHaveLength(9)
    for (const [step, px] of Object.entries(SPACE)) {
      expect(cssVar(`--space-${step}`)).toBe(`${px}px`)
      expect(Number(step) * 4).toBe(px)
    }
  })

  it('글자 크기·줄 간격·굵기·반경이 CSS와 일치한다', () => {
    for (const [name, px] of Object.entries(TEXT)) expect(cssVar(`--text-${name}`)).toBe(`${px}px`)
    for (const [name, value] of Object.entries(LEADING)) expect(cssVar(`--leading-${name}`)).toBe(String(value))
    for (const [name, value] of Object.entries(WEIGHT)) expect(cssVar(`--weight-${name}`)).toBe(String(value))
    for (const [name, px] of Object.entries(RADIUS)) expect(cssVar(`--radius-${name}`)).toBe(`${px}px`)
  })

  it('간격 역할·크기 한계·이미지 비율이 CSS와 일치한다', () => {
    expect(cssVar('--gap-item')).toBe(`var(--space-${GAP.item / 4})`)
    expect(cssVar('--gap-group')).toBe(`var(--space-${GAP.group / 4})`)
    expect(cssVar('--gap-section')).toBe(`var(--space-${GAP.section / 4})`)
    expect(cssVar('--measure')).toBe(`${LIMITS.measureCh}ch`)
    expect(cssVar('--tap-min')).toBe(`${LIMITS.tapMinPx}px`)
    expect(cssVar('--control-height')).toBe(`${LIMITS.controlHeightPx}px`)
    expect(cssVar('--content-max')).toBe(`${LIMITS.contentMaxPx}px`)
    for (const [name, ratio] of Object.entries(RATIO)) expect(cssVar(`--ratio-${name}`)).toBe(ratio)
  })
})

describe('layoutTokens — 글꼴과 무채색의 온도', () => {
  it('글꼴 목록이 CSS와 같고, 한국어 UI 글꼴(Pretendard)을 먼저 찾은 뒤 운영체제 한국어 글꼴로 내려간다', () => {
    expect(cssVar('--font-sans')).toBe(FONT.sans)
    const families = FONT.sans.split(',').map((name) => name.trim().replace(/"/g, ''))
    expect(families[0]).toBe('Pretendard Variable')
    for (const korean of ['Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic']) expect(families).toContain(korean)
    expect(families.at(-1)).toBe('sans-serif')
  })

  it('명조·고정폭 글꼴 목록이 CSS와 같고, 파일이 없어도 운영체제 글꼴로 내려간다 — 업종에 따라 제목·긴 글(명조)과 코드·수치(고정폭)에만 쓴다', () => {
    expect(cssVar('--font-serif')).toBe(FONT.serif)
    expect(cssVar('--font-mono')).toBe(FONT.mono)
    const serif = FONT.serif.split(',').map((name) => name.trim().replace(/"/g, ''))
    for (const korean of ['Noto Serif KR', 'AppleMyungjo', 'Batang']) expect(serif).toContain(korean)
    // 한국어 명조가 없는 기기에서 라틴 명조(Georgia·serif)로 내려가면 한글은 고딕, 숫자·영문만 명조로 섞여 그려진다
    // (다른 요청 재측정의 판정이 짚었다) — 한국어 명조 다음은 고딕 목록으로 내려간다
    for (const latinSerif of ['Georgia', 'Source Serif 4', 'serif']) expect(serif).not.toContain(latinSerif)
    expect(serif.slice(serif.indexOf('Batang') + 1)).toEqual(FONT.sans.split(',').map((name) => name.trim().replace(/"/g, '')))
    const mono = FONT.mono.split(',').map((name) => name.trim().replace(/"/g, ''))
    expect(mono).toContain('D2Coding')
    expect(mono).toContain('ui-monospace')
    expect(mono.at(-1)).toBe('monospace')
  })

  it('글자·선·면의 무채색 기본값은 순수 회색이다 — 잘 만든 앱 29곳 중 24곳(푸른 회색은 따뜻한 강조색 옆에서 차갑다)', () => {
    for (const tone of [COLOR.text, COLOR.textSecondary, COLOR.textTertiary, COLOR.line, COLOR.lineControl, COLOR.lineStrong, COLOR.iconMuted, COLOR.canvas, COLOR.surfaceSubtle, COLOR.surfaceHover]) {
      expect(oklchOf(tone).c).toBeLessThan(0.002)
    }
  })
})

describe('layoutTokens — 원칙이 값에 들어 있다', () => {
  it('묶음 안 간격은 묶음 사이의 절반 이하, 구역 사이는 묶음 사이보다 넓다 (P4)', () => {
    expect(groupGapOk({ inside: GAP.item, between: GAP.group })).toBe(true)
    expect(GAP.section).toBeGreaterThan(GAP.group)
    expect(groupGapOk({ inside: 16, between: 24 })).toBe(false)
    expect(groupGapOk({ inside: 12, between: 24 })).toBe(true)
  })

  it('글자 단계는 하한 12px에서 시작하고, 핵심 수치는 보조 줄의 2배·화면 제목은 본문의 1.5배 이상이다 (P2·P7)', () => {
    expect(Math.min(...Object.values(TEXT))).toBe(LIMITS.minTextPx)
    expect(TEXT.small).toBe(LIMITS.bodyMinPx)
    expect(TEXT.display / TEXT.small).toBeGreaterThanOrEqual(2)
    expect(TEXT.title / TEXT.body).toBeGreaterThanOrEqual(1.5)
  })

  it('굵기는 다섯 단계이고 앱·업무 화면의 기본 세 단계(400·500·600)가 토큰에 있다 (P2, 2026-12-24 승인된 초안 — 실제 앱의 굵은 글자는 이 글꼴의 600)', () => {
    expect(Object.values(WEIGHT)).toEqual([400, 500, 600, 700, 800])
    expect([cssVar('--weight-regular'), cssVar('--weight-medium'), cssVar('--weight-semibold')]).toEqual(['400', '500', '600'])
  })

  it('반경은 역할로 다섯 + 완전 둥근 것이고, 꼬리표·사진 6·컨트롤 8·큰 주 버튼 12가 토큰에 있다 (P10)', () => {
    expect(Object.keys(RADIUS).filter((name) => name !== 'full')).toHaveLength(5)
    expect([RADIUS.tag, RADIUS.control, RADIUS.card]).toEqual([6, 8, 12])
  })

  it('앱 화면의 이름 15·가격 17·구역 제목 18과 보조 13이 글자 단계에 있고, 단계는 작은 쪽부터 커진다', () => {
    expect([TEXT.meta, TEXT.name, TEXT.price, TEXT.section]).toEqual([13, 15, 17, 18])
    const steps = Object.values(TEXT)
    expect([...steps].sort((a, b) => a - b)).toEqual(steps)
  })

  it('본문 줄 간격은 앱 화면 기준 1.45다 — 실제 앱의 목록·카드는 1.4~1.5로 붙는다', () => {
    expect(LEADING.body).toBe(1.45)
  })
})

describe('layoutTokens — 분류 색(그래프 팔레트)', () => {
  it('분류 색 7개와 기타가 라이트·다크 CSS와 같고, 흰 면·어두운 면에서 배경에 묻히지 않는다', () => {
    expect(CHART).toHaveLength(7)
    CHART.forEach((hex, index) => expect(cssVar(`--chart-${index + 1}`)).toBe(hex))
    expect(cssVar('--chart-other')).toBe(CHART_OTHER)
    CHART_DARK.forEach((hex, index) => expect(darkCssVar(`--chart-${index + 1}`)).toBe(hex))
    expect(darkCssVar('--chart-other')).toBe(CHART_OTHER_DARK)
    // 흰 면과 1.9:1 이상 — 분류 색은 늘 이름·금액 글자와 함께라 3:1이 아니어도 되지만 칸이 보이기는 해야 한다
    for (const hex of [...CHART, CHART_OTHER]) expect(contrastExact(hex, COLOR.surface), hex).toBeGreaterThanOrEqual(1.9)
    for (const hex of [...CHART_DARK, CHART_OTHER_DARK]) expect(contrastExact(hex, COLOR_DARK.surface), hex).toBeGreaterThanOrEqual(3)
  })
})

describe('layoutTokens — 판정 함수', () => {
  it('toPx는 px·rem·em을 px로 바꾸고, 렌더 없이 모르는 값은 null이다', () => {
    expect(toPx('12px')).toBe(12)
    expect(toPx('0.75rem')).toBe(12)
    expect(toPx('1.5em')).toBe(24)
    expect(toPx('0')).toBe(0)
    expect(toPx('-8px')).toBe(-8)
    expect(toPx('50%')).toBeNull()
    expect(toPx('var(--space-4)')).toBeNull()
    expect(toPx('calc(1rem + 2px)')).toBeNull()
    expect(toPx('auto')).toBeNull()
  })

  it('isOnGrid는 4px 격자 위의 값과 선 두께(1·2px)를 허용한다', () => {
    expect([0, 1, 2, 4, 8, 20, 64, -16].every(isOnGrid)).toBe(true)
    expect([3, 5, 6, 10, 13, 18, 9.6].some(isOnGrid)).toBe(false)
  })

  it('nearestSpace는 척도에서 가장 가까운 값을 고르고, 같은 거리면 작은 쪽이다', () => {
    expect(nearestSpace(13)).toBe(12)
    expect(nearestSpace(10)).toBe(8)
    expect(nearestSpace(20)).toBe(20)
    expect(nearestSpace(18)).toBe(16)
    expect(nearestSpace(28)).toBe(24)
    expect(nearestSpace(100)).toBe(64)
    expect(nearestSpace(-6)).toBe(-4)
  })

  it('contrastRatio는 WCAG 명암비를 계산하고 두 색의 순서와 무관하다', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1)
    expect(contrastRatio('#777777', '#777777')).toBe(1)
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 1)
    expect(contrastRatio('#FFF', '#000')).toBeCloseTo(21, 1)
  })
})

describe('layoutTokens — 색 역할 (v0.32.0 3-Layer · 4단 표면 · 4종 시맨틱 · 다크 기본)', () => {
  it('라이트 색 역할과 다크 기본 색 역할이 CSS와 100% 일치한다', () => {
    for (const [key, value] of Object.entries(COLOR)) {
      expect(cssVar(tokenName(key)), `light ${key}`).toBe(value)
    }
    expect(darkBlock).toContain('color-scheme: dark;')
    for (const [key, value] of Object.entries(COLOR_DARK)) {
      expect(darkCssVar(tokenName(key)), `dark ${key}`).toBe(value)
    }
  })

  it('다크 표면 4단계는 canvas < surface < elevated < subtle 순서로 단조 증가한다', () => {
    const levels = [COLOR_DARK.canvas, COLOR_DARK.surface, COLOR_DARK.surfaceElevated, COLOR_DARK.surfaceSubtle].map((hex) => oklchOf(hex).l)
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i]).toBeGreaterThan(levels[i - 1])
    }
    // 라이트에서는 카드 안 서브틀 칸이 흰 면보다 살짝 가라앉는다
    expect(oklchOf(COLOR.surfaceSubtle).l).toBeLessThan(oklchOf(COLOR.surface).l)
  })

  it('글자 색 3단계는 라이트·다크의 모든 표면에서 4.5:1 이상이고, 단계가 눈에 띄게 다르다', () => {
    for (const ground of [COLOR.surface, COLOR.canvas, COLOR.surfaceSubtle, COLOR.surfaceElevated]) {
      for (const text of [COLOR.text, COLOR.textSecondary, COLOR.textTertiary]) {
        expect(contrastExact(text, ground), `light ${text} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      }
    }
    for (const ground of [COLOR_DARK.surface, COLOR_DARK.canvas, COLOR_DARK.surfaceSubtle, COLOR_DARK.surfaceElevated]) {
      for (const text of [COLOR_DARK.text, COLOR_DARK.textSecondary, COLOR_DARK.textTertiary]) {
        expect(contrastExact(text, ground), `dark ${text} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      }
    }
    expect(contrastRatio(COLOR.text, COLOR.surface)).toBeGreaterThan(contrastRatio(COLOR.textSecondary, COLOR.surface) * 1.5)
    expect(contrastRatio(COLOR.textSecondary, COLOR.surface)).toBeGreaterThan(contrastRatio(COLOR.textTertiary, COLOR.surface) * 1.2)
  })

  it('시맨틱 4종(info·success·warning·danger)은 OKLCH 명도가 거의 같고 라이트·다크 모두 표면·soft·on-*에서 4.5:1 이상이다', () => {
    const lightInks = [COLOR.info, COLOR.success, COLOR.warning, COLOR.danger]
    const darkInks = [COLOR_DARK.info, COLOR_DARK.success, COLOR_DARK.warning, COLOR_DARK.danger]
    // TDS 2025 균일 명도: 같은 역할이면 색상이 달라도 시각 무게(L)가 비슷하다. 라이트는 빨강만 조금 밝다(0.553) —
    // 0.50에 맞추면 갈색 기가 돌아 탁했다. 흰 면·회색 면·옅은 빨강 면에서 4.5:1을 지키는 가장 맑은 빨강이다(승인된 초안 2026-12-24)
    const lightL = lightInks.map((hex) => oklchOf(hex).l)
    const darkL = darkInks.map((hex) => oklchOf(hex).l)
    expect(Math.max(...lightL) - Math.min(...lightL)).toBeLessThan(0.04)
    expect(Math.max(...darkL) - Math.min(...darkL)).toBeLessThan(0.02)

    const lightSets = [
      [COLOR.info, COLOR.infoSoft, COLOR.onInfo],
      [COLOR.success, COLOR.successSoft, COLOR.onSuccess],
      [COLOR.warning, COLOR.warningSoft, COLOR.onWarning],
      [COLOR.danger, COLOR.dangerSoft, COLOR.onDanger],
    ] as const
    for (const [ink, soft, on] of lightSets) {
      for (const g of [COLOR.surface, COLOR.canvas, COLOR.surfaceSubtle, soft]) expect(contrastExact(ink, g)).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(on, ink)).toBeGreaterThanOrEqual(4.5)
    }

    const darkSets = [
      [COLOR_DARK.info, COLOR_DARK.infoSoft, COLOR_DARK.onInfo],
      [COLOR_DARK.success, COLOR_DARK.successSoft, COLOR_DARK.onSuccess],
      [COLOR_DARK.warning, COLOR_DARK.warningSoft, COLOR_DARK.onWarning],
      [COLOR_DARK.danger, COLOR_DARK.dangerSoft, COLOR_DARK.onDanger],
    ] as const
    for (const [ink, soft, on] of darkSets) {
      for (const g of [COLOR_DARK.surface, COLOR_DARK.canvas, COLOR_DARK.surfaceSubtle, soft]) expect(contrastExact(ink, g)).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(on, ink)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrastExact(COLOR.onAccent, COLOR.accent)).toBeGreaterThanOrEqual(4.5)
    expect(contrastExact(COLOR_DARK.onAccent, COLOR_DARK.accent)).toBeGreaterThanOrEqual(4.5)
  })

  it('강한 선(--color-line-strong)과 보조 아이콘(--color-icon-muted)은 라이트·다크 모든 표면에서 3:1 이상이다 (WCAG 1.4.11)', () => {
    for (const ground of [COLOR.surface, COLOR.canvas, COLOR.surfaceSubtle]) {
      expect(contrastExact(COLOR.lineStrong, ground)).toBeGreaterThanOrEqual(3)
      expect(contrastExact(COLOR.iconMuted, ground)).toBeGreaterThanOrEqual(3)
    }
    for (const ground of [COLOR_DARK.surface, COLOR_DARK.canvas, COLOR_DARK.surfaceSubtle]) {
      expect(contrastExact(COLOR_DARK.lineStrong, ground)).toBeGreaterThanOrEqual(3)
      expect(contrastExact(COLOR_DARK.iconMuted, ground)).toBeGreaterThanOrEqual(3)
    }
  })

  it('등락 색(상승·하락)은 라이트·다크 모든 표면에서 4.5:1 이상이고 오류 빨강과 다른 값이다', () => {
    for (const tone of [COLOR.rise, COLOR.fall]) {
      for (const ground of [COLOR.surface, COLOR.canvas, COLOR.surfaceSubtle]) expect(contrastExact(tone, ground)).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(COLOR.onAccent, tone)).toBeGreaterThanOrEqual(4.5)
    }
    for (const tone of [COLOR_DARK.rise, COLOR_DARK.fall]) {
      for (const ground of [COLOR_DARK.surface, COLOR_DARK.canvas, COLOR_DARK.surfaceSubtle]) expect(contrastExact(tone, ground)).toBeGreaterThanOrEqual(4.5)
    }
    expect(COLOR.rise).not.toBe(COLOR.danger)
    expect(COLOR_DARK.rise).not.toBe(COLOR_DARK.danger)
  })

  it('보상 색(금·은·동)은 두 톤이다 — 원판 위 같은 계열 잉크가 4.5:1 이상이고, 원판 없는 선 아이콘에 쓰는 잉크는 흰 면·옅은 바탕에서 4.5:1 이상이다', () => {
    const pairs = [
      [COLOR.reward, COLOR.rewardInk],
      [COLOR.rewardSilver, COLOR.rewardSilverInk],
      [COLOR.rewardBronze, COLOR.rewardBronzeInk],
    ] as const
    for (const [fill, ink] of pairs) {
      // 메달 안 순위 숫자·배지의 별은 작은 글자·가는 선이라 4.5:1을 기준으로 둔다
      expect(contrastRatio(ink, fill), `${ink} on ${fill}`).toBeGreaterThanOrEqual(4.5)
      for (const ground of [COLOR.surface, COLOR.canvas]) expect(contrastRatio(ink, ground), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      // 채움은 밝은 원판이라 흰 면과 3:1이 안 된다 — 채움만으로 선·글자를 그리지 않는다는 문서의 전제
      expect(contrastRatio(fill, COLOR.surface), `${fill} on white`).toBeLessThan(3)
    }
    const fills = pairs.map(([fill]) => fill)
    expect(new Set([...fills, COLOR.accent, COLOR.danger]).size).toBe(5)
    // 금 원판 위 흰 아이콘은 1.6:1이다 — 흰색이 아니라 잉크로 그린다
    expect(contrastRatio(COLOR.surface, COLOR.reward)).toBeLessThan(3)
  })

  it('옅은 바탕은 흰 면과 구별되지만 선·글자보다 약하다 — 면은 톤 차이로 나눈다', () => {
    const canvas = contrastRatio(COLOR.canvas, COLOR.surface)
    expect(canvas).toBeGreaterThanOrEqual(1.05)
    expect(canvas).toBeLessThan(contrastRatio(COLOR.line, COLOR.surface))
    expect(contrastRatio(COLOR.line, COLOR.surface)).toBeLessThan(1.5)
  })

  it('구역 사이 간격은 좁은 화면 32px, 넓은 화면 48px이고 구역 띠는 8px이다 (레퍼런스 구역 사이 중앙값 29)', () => {
    expect(GAP.section).toBe(32)
    expect(GAP.sectionWide).toBe(48)
    expect(css).toMatch(/@media \(min-width: 768px\)\s*\{\s*:root\s*\{[^}]*--gap-section:\s*var\(--space-12\)/)
    expect(cssVar('--band')).toBe('var(--space-2)')
  })
})

describe('layoutTokens — 층(그림자·스크림·겹치는 순서)', () => {
  // "0 8px 24px rgb(0 0 0 / 0.12)" 꼴의 층을 { y, blur, alpha, rgb }로 읽는다
  const layersOf = (shadow: string) =>
    shadow.split(/,(?![^(]*\))/).map((layer) => {
      const [, r, g, b, alpha] = layer.match(/rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/) ?? []
      const lengths = layer.replace(/rgb\([^)]*\)/, '').trim().split(/\s+/).map((length) => parseFloat(length))
      return { x: lengths[0], y: lengths[1], blur: lengths[2], alpha: Number(alpha), rgb: [r, g, b].map(Number) }
    })

  it('그림자 3단계·스크림·겹치는 순서가 CSS와 일치한다', () => {
    for (const [name, value] of Object.entries(SHADOW)) expect(cssVar(`--shadow-${name}`)).toBe(value)
    expect(cssVar('--scrim')).toBe(SCRIM)
    for (const [name, value] of Object.entries(LAYER)) expect(cssVar(`--z-${name}`)).toBe(String(value))
  })

  it('그림자는 무채색이고 아래로만 떨어진다 — 색이 든 그림자는 빛나는 효과로 읽히고, 방향이 섞이면 빛이 여러 곳에 있는 것처럼 보인다', () => {
    for (const shadow of Object.values(SHADOW)) {
      for (const layer of layersOf(shadow)) {
        expect(layer.rgb).toEqual([0, 0, 0])
        expect(layer.x).toBe(0)
        expect(layer.y).toBeGreaterThan(0)
      }
    }
  })

  it('높이 뜰수록 그림자가 넓게 번진다 — 손잡이 < 뜬 것 < 덮는 것. 가장 진한 층도 0.3을 넘지 않는다', () => {
    const widest = (shadow: string) => Math.max(...layersOf(shadow).map((layer) => layer.blur))
    expect(widest(SHADOW.low)).toBeLessThan(widest(SHADOW.raised))
    expect(widest(SHADOW.raised)).toBeLessThan(widest(SHADOW.overlay))
    for (const shadow of Object.values(SHADOW)) for (const layer of layersOf(shadow)) expect(layer.alpha).toBeLessThanOrEqual(0.3)
  })

  it('겹치는 순서는 붙은 것 < 덮는 것 < 가리키는 것 < 뷰어 < 알림이고, 단계 사이에 스크림·시트가 들어갈 틈(2 이상)이 있다', () => {
    const order = [LAYER.sticky, LAYER.overlay, LAYER.popover, LAYER.viewer, LAYER.toast]
    for (let i = 1; i < order.length; i += 1) expect(order[i] - order[i - 1]).toBeGreaterThanOrEqual(3)
  })
})

describe('layoutTokens — 상호작용 상태 한 벌', () => {
  it('포커스 링·호버·잠김 토큰이 CSS와 일치한다', () => {
    expect(cssVar('--focus-ring-width')).toBe(`${STATE.focusRingWidthPx}px`)
    expect(cssVar('--focus-ring-offset')).toBe(`${STATE.focusRingOffsetPx}px`)
    expect(cssVar('--focus-ring-offset-inset')).toBe(`${STATE.focusRingInsetPx}px`)
    expect(cssVar('--focus-ring-color')).toBe('var(--color-accent)')
    expect(cssVar('--focus-ring-color-inverse')).toBe('var(--color-on-accent)')
    expect(cssVar('--hover-mix')).toBe(`${STATE.hoverMixPercent}%`)
    expect(cssVar('--disabled-surface')).toBe('var(--color-surface-subtle)')
    expect(cssVar('--disabled-text')).toBe('var(--color-text-tertiary)')
  })

  it('톤이나 다크를 화면 틀에 붙여도 포커스 링이 그 자리의 강조색을 따른다 — :root에서 굳은 거의 검정이 남지 않게', () => {
    const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/layout-tokens.css'), 'utf8')
    const block = css.match(/\[data-suta-tone\],\s*\[data-theme="dark"\]\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(block).toMatch(/--focus-ring-color:\s*var\(--color-accent\);/)
    expect(block).toMatch(/--focus-ring-color-inverse:\s*var\(--color-on-accent\);/)
  })

  it('포커스 링 간격은 바깥 하나·안쪽 하나뿐이고 굵기와 크기가 같다', () => {
    expect(STATE.focusRingOffsetPx).toBe(STATE.focusRingWidthPx)
    expect(STATE.focusRingInsetPx).toBe(-STATE.focusRingWidthPx)
  })

  it('잠긴 글자는 잠긴 면 위에서 4.5:1 이상이다 — 흐리게(불투명도) 하지 않고 색을 바꾸는 이유', () => {
    expect(contrastExact(COLOR.textTertiary, COLOR.surfaceSubtle)).toBeGreaterThanOrEqual(4.5)
    expect(contrastExact(COLOR_DARK.textTertiary, COLOR_DARK.surfaceSubtle)).toBeGreaterThanOrEqual(4.5)
  })

  it('기본 링 색(강조색)은 라이트·다크의 표면과 바탕에서 3:1 이상이다(WCAG 1.4.11)', () => {
    expect(contrastRatio(COLOR.accent, COLOR.surface)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(COLOR.accent, COLOR.canvas)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(COLOR_DARK.accent, COLOR_DARK.surface)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(COLOR_DARK.accent, COLOR_DARK.canvas)).toBeGreaterThanOrEqual(3)
  })
})
