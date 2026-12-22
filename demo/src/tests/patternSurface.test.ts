import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

// vitest는 demo/에서 돈다 — 정본 CSS를 파일로 읽는다
const patternsDir = resolve(process.cwd(), '../skills/suta/patterns')

const cssFiles = readdirSync(patternsDir).flatMap((pattern) => {
  const assets = resolve(patternsDir, pattern, 'assets')
  let names: string[] = []
  try {
    names = readdirSync(assets)
  } catch {
    return []
  }
  return names.filter((name) => name.endsWith('.css')).map((name) => ({ pattern, name, css: readFileSync(resolve(assets, name), 'utf8') }))
})

// 면의 배경 변수(--{패턴}-bg)가 흰색 고정값으로 끝나는 선언 — 프로젝트가 --color-surface·--color-text를 어둡게 바꾸면
// 글자만 밝아지고 면은 흰색으로 남아 글자가 보이지 않는다
const BARE_WHITE_SURFACE = /(?:background(?:-color)?|--_bg):\s*var\(--[\w-]*bg,\s*(?:#fff(?:fff)?|rgba?\(255[ ,]+255[ ,]+255[^)]*\))\s*\)/gi

describe('패턴의 면 — 글자색과 같은 토큰 묶음을 따른다', () => {
  it('패턴 CSS를 읽었다', () => {
    expect(cssFiles.length).toBeGreaterThan(40)
  })

  it('면의 배경이 흰색 고정값으로 끝나지 않는다 — --color-surface를 거친다', () => {
    const found = cssFiles.flatMap(({ pattern, name, css }) => [...css.matchAll(BARE_WHITE_SURFACE)].map((match) => `${pattern}/${name}: ${match[0]}`))
    expect(found).toEqual([])
  })

  it('메뉴의 가리킨 항목 표시가 푸른 회색·검정 고정값이 아니다 — 어두운 면에서도 보인다', () => {
    const menus = cssFiles.filter(({ pattern }) => pattern === 'dropdown-menu' || pattern === 'long-press-menu')
    expect(menus).toHaveLength(2)
    for (const { css } of menus) {
      expect(css).not.toMatch(/active-bg,\s*#f3f4f6\)/)
      expect(css).not.toMatch(/active-bg,\s*rgb\(0 0 0 \/ 0\.06\)\)/)
    }
  })

  it('오버레이·팝오버 패턴은 --color-surface-elevated 토큰 사슬을 따른다', () => {
    // 모달·시트·메뉴처럼 떠 있는 면은 다크 모드에서 기본 면(--color-surface)보다 한 단 밝아야 계층이 무너지지 않는다
    const elevatedPatterns = [
      'modal-dialog',
      'bottom-sheet',
      'dropdown-menu',
      'hamburger-menu',
      'long-press-menu',
      'toast-stack',
      'tooltip',
      'celebration',
      'search-suggest',
      'select',
    ]
    for (const pattern of elevatedPatterns) {
      const files = cssFiles.filter((entry) => entry.pattern === pattern)
      expect(files.length).toBeGreaterThan(0)
      expect(files.some(({ css }) => /var\(--color-surface-elevated\b/.test(css))).toBe(true)
    }
  })

  it('이행된 핵심 컨트롤·오버레이 26종 패턴 CSS에 --color-*를 거치지 않은 구형 라이트 고정 폴백이 남아 있지 않다', () => {
    // 구형 라이트 고정 폴백이 남으면 토큰 파일이 없는 환경이나 부분 재정의에서 라이트·다크 색이 섞인다
    const migrated26 = [
      'bottom-nav',
      'bottom-sheet',
      'card-expand',
      'card-stack',
      'celebration',
      'checkbox-radio',
      'drag-to-reorder',
      'dropdown-menu',
      'edge-swipe-back',
      'file-upload',
      'floating-label',
      'hamburger-menu',
      'loading-button',
      'long-press-menu',
      'modal-dialog',
      'otp-input',
      'progress-ring',
      'quantity-stepper',
      'range-slider',
      'search-suggest',
      'segmented-control',
      'select',
      'swipe-to-delete',
      'switch',
      'toast-stack',
      'tooltip',
    ]
    const legacyLightFallback = /var\(--[\w-]+,\s*#(?:1c1c1c|686868|d4d4d4|8a8a8a|f3f3f3|f3f4f6|e5e5e5|c8341f|13795b)\b\)/gi
    const targetFiles = cssFiles.filter(({ pattern }) => migrated26.includes(pattern))
    expect(targetFiles).toHaveLength(26)
    const found = targetFiles.flatMap(({ pattern, name, css }) =>
      [...css.matchAll(legacyLightFallback)].map((match) => `${pattern}/${name}: ${match[0]}`),
    )
    expect(found).toEqual([])
  })

  it('강조·상태 채움 패턴은 대응하는 전경 대비 토큰(--color-on-accent·--color-on-danger·--color-on-success)을 거친다', () => {
    // 다크 모드에서 강조색이 밝은 무채색(#f0f0f0 등)으로 뒤집힐 때 흰 글자(#fff)가 그대로면 대비가 깨진다
    const requiredContrastTokens: Record<string, string[]> = {
      'bottom-nav': ['--color-on-danger'],
      'checkbox-radio': ['--color-on-accent'],
      'loading-button': ['--color-on-accent', '--color-on-danger', '--color-on-success'],
      'swipe-to-delete': ['--color-on-accent', '--color-on-danger'],
      switch: ['--color-on-accent'],
    }
    for (const [pattern, tokens] of Object.entries(requiredContrastTokens)) {
      const files = cssFiles.filter((entry) => entry.pattern === pattern)
      expect(files.length).toBeGreaterThan(0)
      for (const token of tokens) {
        expect(files.some(({ css }) => css.includes(`var(${token}`))).toBe(true)
      }
    }
  })

  it('호버/하이라이트 컨트롤은 표면 계층에 맞는 호버 토큰을 따르고, 컴포넌트 패턴은 --color-* 선언과 [data-theme="dark"]를 직접 정의하지 않는다', () => {
    // 기본 면 위 호버는 --color-surface-hover, 떠 있는 패널(--color-surface-elevated) 위 호버는 elevated 기준 color-mix로 다크 모드에서도 묻히지 않게 한다
    const flatHoverPatterns = ['file-upload', 'quantity-stepper']
    for (const pattern of flatHoverPatterns) {
      const files = cssFiles.filter((entry) => entry.pattern === pattern)
      expect(files.length).toBeGreaterThan(0)
      expect(files.some(({ css }) => /var\(--color-surface-hover\b/.test(css))).toBe(true)
    }

    const elevatedHoverPatterns = ['dropdown-menu', 'search-suggest', 'select']
    for (const pattern of elevatedHoverPatterns) {
      const files = cssFiles.filter((entry) => entry.pattern === pattern)
      expect(files.length).toBeGreaterThan(0)
      expect(files.some(({ css }) => /color-mix\(in srgb,\s*var\(--color-surface-elevated\b/.test(css))).toBe(true)
    }

    const tokenOwners = new Set(['layout-principles', 'tone-presets'])
    const violations = cssFiles
      .filter(({ pattern }) => !tokenOwners.has(pattern))
      .flatMap(({ pattern, name, css }) => {
        const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '')
        const hits: string[] = []
        if (/(?:^|[;{\s])--color-[\w-]+\s*:/m.test(stripped)) hits.push(`${pattern}/${name}: --color-* 직접 선언`)
        if (/\[data-theme\s*=\s*["']?dark["']?\]/.test(stripped)) hits.push(`${pattern}/${name}: [data-theme="dark"] 직접 정의`)
        return hits
      })
    expect(violations).toEqual([])
  })
})

