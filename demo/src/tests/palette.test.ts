import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { COLOR, contrastRatio } from '@skills/layout-principles/assets/layoutTokens'
import { TONE_PRESETS } from '@skills/layout-principles/assets/tonePresets'
import { accentIssues, buildPalette, buildPaletteTheme, contrastExact, CVD_MIN_DISTANCE, CVD_MIN_LIGHTNESS, cvdPairCheck, formatCss, formatThemeCss, hexOfOklch, NORMAL_MIN_DISTANCE, oklchOf, simulateCvd } from '@skills/layout-principles/assets/palette'

// 색 조합 — 강조색 하나에서 한 벌(강조·강조 글자·선택 바탕·무채색)을 만든다. 기준은 레퍼런스 31곳 실측(tone.md 3·4절)
describe('palette — OKLCH 변환', () => {
  it('hex ↔ OKLCH가 오간다(왕복 오차 1 단계 안)', () => {
    for (const hex of ['#3182f6', '#fe6e0c', '#00b274', '#1c1c1c', '#fecc00']) {
      const back = hexOfOklch(oklchOf(hex))
      const [a, b] = [hex, back].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))
      for (let i = 0; i < 3; i += 1) expect(Math.abs(a[i] - b[i])).toBeLessThanOrEqual(1)
    }
  })

  it('밝기·채도·색상각을 잰다 — 레퍼런스의 파랑은 밝기 0.62 · 채도 0.19 · 색상각 258 안팎', () => {
    const blue = oklchOf('#3182f6')
    expect(blue.l).toBeCloseTo(0.62, 2)
    expect(blue.c).toBeCloseTo(0.19, 2)
    expect(blue.h).toBeGreaterThan(255)
    expect(blue.h).toBeLessThan(261)
    expect(oklchOf('#1c1c1c').c).toBeLessThan(0.001)
  })

  it('sRGB 밖의 색은 채도를 줄여 안으로 넣는다(색상각·밝기는 유지)', () => {
    const hex = hexOfOklch({ l: 0.7, c: 0.4, h: 150 })
    expect(hex).toMatch(/^#[0-9a-f]{6}$/)
    const back = oklchOf(hex)
    expect(back.l).toBeCloseTo(0.7, 1)
    expect(Math.abs(back.h - 150)).toBeLessThan(3)
  })
})

describe('palette — 강조색 진단', () => {
  it('어둡고 탁한 강조색(밝기 0.55 미만·채도 0.12 미만)을 잡는다 — 거의 검정처럼 읽힌다', () => {
    expect(accentIssues('#0e7a56')).toContain('muddy')
    expect(accentIssues('#6a3e26')).toContain('muddy')
    expect(accentIssues('#3182f6')).toEqual([])
    expect(accentIssues('#fe6e0c')).toEqual([])
  })

  it('무채색 강조색은 neutral, 옅은 파스텔은 pastel(비활성처럼 보인다)', () => {
    expect(accentIssues('#1c1c1c')).toEqual(['neutral'])
    expect(accentIssues('#a6bcf8')).toContain('pastel')
  })
})

describe('palette — 한 벌 만들기', () => {
  it('흰 글자가 4.5:1이 안 되는 밝은 파랑은 같은 색상각으로 조금 어둡게 한다', () => {
    const { tokens, notes } = buildPalette({ accent: '#3182f6' })
    expect(contrastRatio(tokens['--color-on-accent'], tokens['--color-accent'])).toBeGreaterThanOrEqual(4.5)
    expect(tokens['--color-on-accent']).toBe('#ffffff')
    const before = oklchOf('#3182f6')
    const after = oklchOf(tokens['--color-accent'])
    expect(Math.abs(after.h - before.h)).toBeLessThan(4)
    expect(after.l).toBeLessThan(before.l)
    expect(after.l).toBeGreaterThan(before.l - 0.12)
    expect(notes.join(' ')).toMatch(/어둡게/)
  })

  it('대비는 반올림 없이 재고 여유를 둔다 — 4.495:1을 4.5로 올려 통과시키면 axe는 4.49로 떨어뜨린다', () => {
    expect(contrastExact('#ffffff', '#078857')).toBeLessThan(4.5)
    for (const accent of ['#2f9e6b', '#0f9d58', '#3182f6', '#fe6e0c', '#e8590c', '#d9622b']) {
      const { tokens } = buildPalette({ accent })
      expect(contrastExact(tokens['--color-on-accent'], tokens['--color-accent'])).toBeGreaterThanOrEqual(4.5)
      for (const ground of [tokens['--color-surface'], tokens['--color-canvas'], tokens['--color-accent-soft']]) expect(contrastExact(tokens['--color-accent-text'], ground)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('강조 글자는 선택 바탕 위에서도 4.5:1 이상이다 — 선택된 칩·현재 항목의 글자다(재측정에서 #007e54 / #e6f3ee 4.47)', () => {
    for (const accent of ['#00a86b', '#03c75a', '#3182f6', '#fecc00', '#c62828', '#7c3aed']) {
      for (const tint of ['pure', 'accent'] as const) {
        const { tokens } = buildPalette({ accent, tint })
        expect(contrastExact(tokens['--color-accent-text'], tokens['--color-accent-soft'])).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('밝은 노랑은 어둡게 하지 않고 위 글자를 짙은 색으로 바꾼다', () => {
    const { tokens } = buildPalette({ accent: '#fecc00' })
    expect(tokens['--color-accent']).toBe('#fecc00')
    expect(tokens['--color-on-accent']).toBe(COLOR.text)
    expect(contrastRatio(tokens['--color-on-accent'], tokens['--color-accent'])).toBeGreaterThanOrEqual(4.5)
  })

  it('강조 글자색은 흰 면과 옅은 바탕 모두에서 4.5:1 이상이다', () => {
    for (const accent of ['#3182f6', '#fecc00', '#fe6e0c', '#00b274', '#c62828']) {
      const { tokens } = buildPalette({ accent })
      for (const ground of [tokens['--color-surface'], tokens['--color-canvas']]) expect(contrastRatio(tokens['--color-accent-text'], ground)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('선택 바탕은 강조색을 흰 면에 10% 섞은 색이다(본문 글자 4.5:1 유지)', () => {
    const { tokens } = buildPalette({ accent: '#c62828' })
    const soft = oklchOf(tokens['--color-accent-soft'])
    expect(soft.l).toBeGreaterThan(0.93)
    expect(Math.abs(soft.h - oklchOf('#c62828').h)).toBeLessThan(15)
    expect(contrastRatio(tokens['--color-text'], tokens['--color-accent-soft'])).toBeGreaterThanOrEqual(4.5)
  })

  it('무채색은 기본이 순수 회색이고 layout-tokens.css 값과 같다 — 레퍼런스 29곳 중 24곳', () => {
    const { tokens } = buildPalette({ accent: '#fe6e0c' })
    expect(tokens['--color-text']).toBe(COLOR.text)
    expect(tokens['--color-text-secondary']).toBe(COLOR.textSecondary)
    expect(tokens['--color-text-tertiary']).toBe(COLOR.textTertiary)
    expect(tokens['--color-line']).toBe(COLOR.line)
    expect(tokens['--color-canvas']).toBe(COLOR.canvas)
    for (const name of ['--color-text', '--color-text-secondary', '--color-canvas']) expect(oklchOf(tokens[name]).c).toBeLessThan(0.002)
  })

  it('옅은 테두리(--color-line-control)도 라이트·다크 한 벌에 든다 — 빠지면 어두운 화면의 버튼·표에 밝은 기본 테두리가 그대로 남는다', () => {
    for (const tint of ['pure', 'accent'] as const) {
      const { tokens, darkTokens } = buildPaletteTheme({ accent: '#fe6e0c', tint })
      for (const t of [tokens, darkTokens]) {
        const against = (name: string) => contrastExact(t[name], t['--color-surface'])
        expect(against('--color-line-control'), tint).toBeGreaterThan(against('--color-line'))
        expect(against('--color-line-control'), tint).toBeLessThan(against('--color-line-strong'))
      }
    }
  })

  it('tint: accent면 무채색을 강조색 색상각으로 아주 살짝 기울이고 대비는 지킨다', () => {
    for (const accent of ['#3182f6', '#fe6e0c']) {
      const { tokens } = buildPalette({ accent, tint: 'accent' })
      const hue = oklchOf(accent).h
      for (const name of ['--color-text', '--color-text-secondary', '--color-canvas']) {
        const tone = oklchOf(tokens[name])
        expect(tone.c).toBeGreaterThan(0.002)
        expect(tone.c).toBeLessThanOrEqual(0.02)
        const gap = Math.abs(((tone.h - hue + 540) % 360) - 180)
        expect(gap).toBeLessThan(25)
      }
      for (const ground of [tokens['--color-surface'], tokens['--color-canvas']]) {
        for (const name of ['--color-text', '--color-text-secondary', '--color-text-tertiary']) expect(contrastRatio(tokens[name], ground)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('탁한 강조색이면 고칠 방향을 알려 준다', () => {
    const { notes } = buildPalette({ accent: '#0e7a56' })
    expect(notes.join(' ')).toMatch(/탁/)
  })

  it('무채색 강조색이면 사진 없는 화면의 기본(맑은 파랑 프리셋)을 알려 주고, 업종에서 떠올린 색은 권하지 않는다', () => {
    const note = buildPalette({ accent: '#181818' }).notes.find((line) => line.includes('무채색')) ?? ''
    expect(note).toContain('clean-product')
    expect(note).toContain('업종에서 떠올린 색은 근거가 아니다')
  })

  it('palette.mjs의 사용법·목록은 지금 있는 톤 프리셋 3종만 댄다 — 없앤 베이지 프리셋을 권하지 않는다', () => {
    const cli = readFileSync(resolve(process.cwd(), '../skills/suta/scripts/palette.mjs'), 'utf8')
    expect(cli).not.toContain('warm-everyday')
    expect(cli).not.toContain('4종')
    expect(Object.keys(TONE_PRESETS)).toEqual(['clean-product', 'editorial-calm', 'crisp-commerce'])
    expect(cli).toContain('<${Object.keys(TONE_PRESETS).join(\'|\')}>')
  })

  it('formatCss는 :root 한 블록으로 낸다', () => {
    const css = formatCss(buildPalette({ accent: '#3182f6' }).tokens)
    expect(css.startsWith(':root {')).toBe(true)
    for (const name of ['--color-accent:', '--color-on-accent:', '--color-accent-text:', '--color-accent-soft:', '--color-text:', '--color-canvas:']) expect(css).toContain(name)
  })
})

describe('palette — v0.32.0 OKLCH 양방향(라이트+다크) 자동 파생', () => {
  it('대비 기반 on-accent 선택으로 #03c75a·#ff6f0f는 원본 브랜드색을 깎지 않고 어두운 잉크를 올린다', () => {
    for (const vivid of ['#03c75a', '#ff6f0f']) {
      const { tokens } = buildPalette({ accent: vivid, tint: 'accent' })
      expect(tokens['--color-accent']).toBe(vivid)
      expect(tokens['--color-on-accent']).not.toBe('#ffffff')
      expect(contrastExact(tokens['--color-accent'], tokens['--color-on-accent'])).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(tokens['--color-accent-hover'], tokens['--color-on-accent'])).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(tokens['--color-accent-active'], tokens['--color-on-accent'])).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('밝은 강조색도 호버·누름으로 갈수록 짙어진다 — 옅어지면 누른 버튼이 잠긴 버튼처럼 보인다', () => {
    for (const accent of ['#ffc233', '#ffe300', '#7bd389', '#03c75a', '#ff6a3d', '#ff6f0f', '#ff8fb1', '#5ec8f2', '#bfef45']) {
      const { tokens } = buildPalette({ accent })
      const [base, hover, active] = ['--color-accent', '--color-accent-hover', '--color-accent-active'].map((name) => oklchOf(tokens[name]))
      expect(base.l - hover.l, `${accent} 호버`).toBeGreaterThan(0.02)
      expect(hover.l - active.l, `${accent} 누름`).toBeGreaterThan(0.02)
      // 색이 빠지지 않는다 — 색상각과 채도를 지킨다(짙은 쪽에서 낼 수 있는 채도까지만)
      expect(Math.abs(active.h - base.h), `${accent} 색상각`).toBeLessThan(2)
      expect(active.c, `${accent} 채도`).toBeGreaterThan(base.c * 0.85)
      expect(contrastExact(tokens['--color-accent-active'], tokens['--color-on-accent']), `${accent} 글자`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('노랑·연두 강조색의 옅은 선택 바탕은 베이지가 아니라 맑은 노랑·연두다', () => {
    for (const accent of ['#ffc233', '#ffe300', '#bfef45']) {
      const { tokens } = buildPalette({ accent })
      const soft = oklchOf(tokens['--color-accent-soft'])
      // 채도 0.03 아래의 노랑은 회색 섞인 베이지로 읽힌다
      expect(soft.c, `${accent} 채도`).toBeGreaterThan(0.03)
      expect(soft.l, `${accent} 밝기`).toBeGreaterThan(0.955)
      expect(contrastExact(tokens['--color-accent-text'], tokens['--color-accent-soft']), accent).toBeGreaterThanOrEqual(4.5)
    }
    // 다른 색은 그대로다
    expect(buildPalette({ accent: '#0270ef' }).tokens['--color-accent-soft']).toBe('#e4efff')
  })

  it('대표 브랜드색 5종의 라이트·다크 파생 결과가 4단 표면 계층·색상각 보존·AA 대비를 모두 만족한다', () => {
    const brands = ['#3182f6', '#007aff', '#03c75a', '#5b5bd6', '#ff6f0f']
    for (const accent of brands) {
      const theme = buildPaletteTheme({ accent, tint: 'accent' })
      const src = oklchOf(accent)
      const light = theme.tokens
      const dark = theme.darkTokens

      // 다크 표면 4단계 단조 증가
      const darkLevels = [dark['--color-canvas'], dark['--color-surface'], dark['--color-surface-elevated'], dark['--color-surface-subtle']].map((hex) => oklchOf(hex).l)
      for (let i = 1; i < darkLevels.length; i += 1) {
        expect(darkLevels[i], `${accent} dark step ${i}`).toBeGreaterThan(darkLevels[i - 1])
      }

      // 색상각 보존(ΔH ≤ 2°)
      const hueGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
      expect(hueGap(oklchOf(dark['--color-accent']).h, src.h), `${accent} dark hue`).toBeLessThanOrEqual(2)

      // 라이트·다크 버튼·hover·active·accent-text·글자 3단계 대비 4.5:1+
      for (const [mode, t] of [['light', light], ['dark', dark]] as const) {
        expect(contrastExact(t['--color-accent'], t['--color-on-accent']), `${accent}/${mode} btn`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(t['--color-accent-hover'], t['--color-on-accent']), `${accent}/${mode} hover`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(t['--color-accent-active'], t['--color-on-accent']), `${accent}/${mode} active`).toBeGreaterThanOrEqual(4.5)
        for (const g of [t['--color-surface'], t['--color-canvas'], t['--color-surface-subtle'], t['--color-accent-soft']]) {
          expect(contrastExact(t['--color-accent-text'], g), `${accent}/${mode} accent-text on ${g}`).toBeGreaterThanOrEqual(4.5)
        }
        for (const g of [t['--color-surface'], t['--color-canvas'], t['--color-surface-subtle']]) {
          expect(contrastExact(t['--color-text'], g), `${accent}/${mode} text`).toBeGreaterThanOrEqual(4.5)
          expect(contrastExact(t['--color-text-secondary'], g), `${accent}/${mode} secondary`).toBeGreaterThanOrEqual(4.5)
          expect(contrastExact(t['--color-text-tertiary'], g), `${accent}/${mode} tertiary`).toBeGreaterThanOrEqual(4.5)
          expect(contrastExact(t['--color-line-strong'], g), `${accent}/${mode} line-strong`).toBeGreaterThanOrEqual(3)
          expect(contrastExact(t['--color-icon-muted'], g), `${accent}/${mode} icon-muted`).toBeGreaterThanOrEqual(3)
        }
      }
    }
  })

  it('formatThemeCss는 dark 및 both 형식으로 :root[data-theme="dark"] 블록을 출력한다', () => {
    const theme = buildPaletteTheme({ accent: '#3182f6', tint: 'accent' })
    const darkCss = formatThemeCss({ ...theme, theme: 'dark' })
    expect(darkCss).toContain(':root[data-theme="dark"] {')
    expect(darkCss).toContain('color-scheme: dark;')
    expect(darkCss).toContain('--color-surface-subtle:')
    expect(darkCss).toContain('--color-accent-hover:')

    const bothCss = formatThemeCss({ ...theme, theme: 'both' })
    expect(bothCss).toContain(':root {')
    expect(bothCss).toContain(':root[data-theme="dark"] {')
  })
})

// 색각 이상 시뮬레이션 — 적색·녹색 계열은 Viénot 1999, 청색 계열은 Brettel 1997(선형 sRGB, libDaltonLens 행렬).
// 기대값은 docs/research/2026-11-26-color-science.md 6절의 계산표다(따로 계산해 같은 값을 확인했다)
describe('palette — 색각 이상 시뮬레이션', () => {
  it('회색은 세 유형 모두 그대로다(행렬의 행 합이 1)', () => {
    for (const hex of ['#000000', '#ffffff', '#1c1c1c', '#686868', '#f3f3f3']) {
      for (const type of ['protan', 'deutan', 'tritan'] as const) expect(simulateCvd({ hex, type })).toBe(hex)
    }
  })

  it('순수 빨강·초록은 녹색 계열(deutan)에서 같은 색상각으로 모인다 — 남는 것은 밝기 차뿐이다', () => {
    const [red, green] = ['#ff0000', '#00ff00'].map((hex) => oklchOf(simulateCvd({ hex, type: 'deutan' })))
    expect(Math.abs(red.h - green.h)).toBeLessThan(5)
    const normal = cvdPairCheck({ a: '#ff0000', b: '#00ff00' })
    expect(normal.deutan.distance).toBeLessThan(normal.normal.distance / 2)
  })

  it('오류 빨강 ↔ 완료 초록은 정상 0.27 → 적록 색각 이상 0.11 — 색만으로는 약하다(cvd)', () => {
    const check = cvdPairCheck({ a: '#c8341f', b: '#13795b' })
    expect(check.normal.distance).toBeCloseTo(0.27, 2)
    expect(check.protan.distance).toBeCloseTo(0.11, 2)
    expect(check.deutan.distance).toBeCloseTo(0.11, 2)
    expect(check.tritan.distance).toBeCloseTo(0.26, 2)
    expect(check.verdict).toBe('cvd')
    expect(check.distinct).toBe(false)
    // 적색 계열은 거리 0.110이지만 밝기 차가 0.103이라 남는다 — 가장 나쁜 유형은 녹색 계열이다
    expect(check.worst).toBe('deutan')
  })

  it('국내 등락 빨강 ↔ 파랑은 세 유형 모두 0.26 이상으로 남는다 — 파랑-노랑 축에 실린다', () => {
    const check = cvdPairCheck({ a: '#d0262d', b: '#1b64da' })
    expect(check.normal.distance).toBeCloseTo(0.35, 2)
    expect(check.protan.distance).toBeCloseTo(0.27, 2)
    expect(check.deutan.distance).toBeCloseTo(0.31, 2)
    expect(check.tritan.distance).toBeCloseTo(0.30, 2)
    expect(check.verdict).toBe('distinct')
    expect(check.distinct).toBe(true)
  })

  it('옛 보상 금 #b07d00 ↔ 동 #a8662b는 정상 시각에서도 0.07 — 누구에게나 가깝다(all)', () => {
    const check = cvdPairCheck({ a: '#b07d00', b: '#a8662b' })
    expect(check.normal.distance).toBeCloseTo(0.07, 2)
    expect(check.deutan.distance).toBeCloseTo(0.06, 2)
    expect(check.verdict).toBe('all')
    expect(check.worst).toBe('normal')
  })

  it('밝기 차가 문턱을 넘으면 색상이 겹쳐도 구별된다 — 밝기는 색각 이상에서도 남는 신호다', () => {
    const check = cvdPairCheck({ a: '#ffffff', b: '#000000' })
    expect(check.verdict).toBe('distinct')
    expect(check.deutan.lightness).toBeGreaterThan(CVD_MIN_LIGHTNESS)
  })

  it('문턱은 이름 있는 상수다 — 색각 이상 0.12·밝기 0.1, 정상 0.1(판단값)', () => {
    expect(CVD_MIN_DISTANCE).toBe(0.12)
    expect(CVD_MIN_LIGHTNESS).toBe(0.1)
    expect(NORMAL_MIN_DISTANCE).toBe(0.1)
  })

  it('보상 색 세 값(금·은·동)은 정상·세 유형 모두에서 서로 구별된다', () => {
    const rewards = [COLOR.reward, COLOR.rewardSilver, COLOR.rewardBronze]
    for (let i = 0; i < rewards.length; i += 1) {
      for (let j = i + 1; j < rewards.length; j += 1) expect(cvdPairCheck({ a: rewards[i], b: rewards[j] }).verdict, `${rewards[i]} ↔ ${rewards[j]}`).toBe('distinct')
    }
  })
})
