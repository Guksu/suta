import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { auditLayout } from '../../../skills/suta/patterns/layout-audit/assets/auditLayout'
import { accentIssues, contrastExact, oklchOf } from '../../../skills/suta/patterns/layout-principles/assets/palette'
import { TONE_PRESETS, formatPresetBlock, formatPresetCss, pickTonePreset } from '../../../skills/suta/patterns/layout-principles/assets/tonePresets'
import type { TonePresetId } from '../../../skills/suta/patterns/layout-principles/assets/tonePresets'

const presetsCss = readFileSync(
  resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/tone-presets.css'),
  'utf8',
)

const extractBlock = ({ css, selector }: { css: string; selector: string }) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`))
  return match?.[1] ?? ''
}

describe('tonePresets — v0.32.0 비주얼 톤 프리셋 4종', () => {
  const ids: TonePresetId[] = ['warm-everyday', 'clean-product', 'editorial-calm', 'crisp-commerce']

  it('4가지 프리셋이 모두 정의되어 있고 이름·용도·토큰을 갖춘다', () => {
    expect(Object.keys(TONE_PRESETS)).toEqual(ids)
    for (const id of ids) {
      const preset = TONE_PRESETS[id]
      expect(preset.id).toBe(id)
      expect(preset.label.ko.length).toBeGreaterThan(0)
      expect(preset.label.en.length).toBeGreaterThan(0)
      expect(preset.tokens['--color-accent']).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('모든 프리셋(라이트·다크)의 글자 3단계가 4단 표면 모두에서 4.5:1 이상이고 다크 표면은 단조 증가한다', () => {
    for (const id of ids) {
      const light = TONE_PRESETS[id].tokens
      const dark = TONE_PRESETS[id].darkTokens

      expect(oklchOf(light['--color-surface-subtle']).l, `${id} light subtle < surface`).toBeLessThan(oklchOf(light['--color-surface']).l)
      const darkLevels = [dark['--color-canvas'], dark['--color-surface'], dark['--color-surface-elevated'], dark['--color-surface-subtle']].map((hex) => oklchOf(hex).l)
      for (let i = 1; i < darkLevels.length; i += 1) {
        expect(darkLevels[i], `${id} dark ladder step ${i}`).toBeGreaterThan(darkLevels[i - 1])
      }

      for (const [mode, t] of [['light', light], ['dark', dark]] as const) {
        for (const ground of [t['--color-surface'], t['--color-canvas'], t['--color-surface-subtle'], t['--color-surface-elevated'], t['--color-surface-hover']]) {
          expect(contrastExact(t['--color-text'], ground), `${id}/${mode} text on ${ground}`).toBeGreaterThanOrEqual(4.5)
          expect(contrastExact(t['--color-text-secondary'], ground), `${id}/${mode} secondary on ${ground}`).toBeGreaterThanOrEqual(4.5)
          expect(contrastExact(t['--color-text-tertiary'], ground), `${id}/${mode} tertiary on ${ground}`).toBeGreaterThanOrEqual(4.5)
        }
        expect(contrastExact(t['--color-text'], t['--color-accent-soft']), `${id}/${mode} text on accent-soft`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('모든 프리셋(라이트·다크)의 강조색·hover·active·시맨틱 4종·등락·선/아이콘·잠김 색이 기준 대비를 통과한다', () => {
    for (const id of ids) {
      for (const [mode, t] of [['light', TONE_PRESETS[id].tokens], ['dark', TONE_PRESETS[id].darkTokens]] as const) {
        // 주 버튼 기본/hover/active + 강조 글자
        expect(contrastExact(t['--color-accent'], t['--color-on-accent']), `${id}/${mode} accent`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(t['--color-accent-hover'], t['--color-on-accent']), `${id}/${mode} accent-hover`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(t['--color-accent-active'], t['--color-on-accent']), `${id}/${mode} accent-active`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(t['--color-accent'], t['--color-surface']), `${id}/${mode} accent UI`).toBeGreaterThanOrEqual(3)
        for (const g of [t['--color-surface'], t['--color-canvas'], t['--color-surface-subtle'], t['--color-accent-soft']]) {
          expect(contrastExact(t['--color-accent-text'], g), `${id}/${mode} accent-text on ${g}`).toBeGreaterThanOrEqual(4.5)
        }

        // 시맨틱 4종 × (surface·canvas·subtle·soft·on-*)
        for (const role of ['info', 'success', 'warning', 'danger'] as const) {
          const ink = t[`--color-${role}`]
          const soft = t[`--color-${role}-soft`]
          const on = t[`--color-on-${role}`]
          for (const g of [t['--color-surface'], t['--color-canvas'], t['--color-surface-subtle'], soft]) {
            expect(contrastExact(ink, g), `${id}/${mode} ${role} on ${g}`).toBeGreaterThanOrEqual(4.5)
          }
          expect(contrastExact(on, ink), `${id}/${mode} on-${role}/${role}`).toBeGreaterThanOrEqual(4.5)
        }

        // 등락 색
        for (const role of ['rise', 'fall'] as const) {
          for (const g of [t['--color-surface'], t['--color-canvas'], t['--color-surface-subtle']]) {
            expect(contrastExact(t[`--color-${role}`], g), `${id}/${mode} ${role} on ${g}`).toBeGreaterThanOrEqual(4.5)
          }
        }

        // 비텍스트 강한 선·보조 아이콘 3:1+
        for (const g of [t['--color-surface'], t['--color-canvas'], t['--color-surface-subtle']]) {
          expect(contrastExact(t['--color-line-strong'], g), `${id}/${mode} line-strong on ${g}`).toBeGreaterThanOrEqual(3)
          expect(contrastExact(t['--color-icon-muted'], g), `${id}/${mode} icon-muted on ${g}`).toBeGreaterThanOrEqual(3)
        }

        // 잠김 상태
        expect(contrastExact(t['--disabled-text'], t['--disabled-surface']), `${id}/${mode} disabled`).toBeGreaterThanOrEqual(4.5)

        const issues = accentIssues(t['--color-accent'])
        if (id === 'crisp-commerce') expect(issues).toEqual(['neutral'])
        else expect(issues, `${id}/${mode} accent issues`).toEqual([])
      }
    }
  })

  it('화면 성격과 사진 유무로 적절한 프리셋을 고른다', () => {
    expect(pickTonePreset({ kind: 'commerce', hasPhotos: true }).id).toBe('crisp-commerce')
    expect(pickTonePreset({ kind: 'commerce', hasPhotos: false }).id).toBe('warm-everyday')
    expect(pickTonePreset({ kind: 'product' }).id).toBe('clean-product')
    expect(pickTonePreset({ kind: 'editorial' }).id).toBe('editorial-calm')
    expect(pickTonePreset({ kind: 'everyday' }).id).toBe('warm-everyday')
  })

  it('tone-presets.css가 tonePresets.ts의 라이트·다크 모든 값과 정확히 동기화되고 레이아웃 검사 error가 0이다', () => {
    for (const preset of Object.values(TONE_PRESETS)) {
      const lightBlock = extractBlock({ css: presetsCss, selector: `[data-suta-tone="${preset.id}"]` })
      expect(lightBlock.length, `${preset.id} light block`).toBeGreaterThan(0)
      for (const [key, value] of Object.entries(preset.tokens)) {
        expect(lightBlock, `${preset.id} light ${key}`).toContain(`${key}: ${value};`)
      }

      expect(presetsCss).toContain(`[data-suta-tone="${preset.id}"][data-theme="dark"]`)
      const darkBlock = extractBlock({ css: presetsCss, selector: `[data-theme="dark"] [data-suta-tone="${preset.id}"]` })
      expect(darkBlock.length, `${preset.id} dark block`).toBeGreaterThan(0)
      expect(darkBlock).toContain('color-scheme: dark;')
      for (const [key, value] of Object.entries(preset.darkTokens)) {
        expect(darkBlock, `${preset.id} dark ${key}`).toContain(`${key}: ${value};`)
      }
    }
    const findings = auditLayout([{ file: 'tone-presets.css', text: presetsCss }])
    expect(findings.filter((f) => f.severity === 'error')).toEqual([])
  })

  it('formatPresetCss와 formatPresetBlock이 복사 가능한 라이트·다크·both CSS 블록을 돌려준다', () => {
    const css = formatPresetCss('warm-everyday')
    expect(css).toContain(':root {')
    expect(css).toContain('--color-accent: #008451;')
    expect(css).toContain('--color-canvas: #f5f2ed;')
    expect(css).toContain('--color-surface-subtle: #f0ece4;')
    expect(css).toContain('--color-warning: #8c5600;')

    const darkCss = formatPresetBlock({ id: 'clean-product', theme: 'dark' })
    expect(darkCss).toContain(':root[data-theme="dark"] {')
    expect(darkCss).toContain('color-scheme: dark;')
    expect(darkCss).toContain('--color-surface-subtle: #272d38;')
    expect(darkCss).toContain('--color-on-danger: #240808;')

    const bothCss = formatPresetBlock({ id: 'editorial-calm', theme: 'both' })
    expect(bothCss).toContain(':root {')
    expect(bothCss).toContain(':root[data-theme="dark"] {')
    expect(bothCss).toContain('--color-accent: #0078c8;')
    expect(bothCss).toContain('--color-accent: #5cb5f5;')
  })

  it('screen-kit의 선택·진행·강조 부품이 --color-text 대신 --color-accent 토큰 사슬을 따른다', () => {
    const readKit = (file: string) =>
      readFileSync(resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets', file), 'utf8')

    expect(readKit('screen-kit.css')).toContain('--kit-tab-current, var(--color-accent-text, var(--color-accent, #1c1c1c))')
    expect(readKit('screen-kit-app.css')).toContain('--kit-chip-on, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-app.css')).toContain('--kit-chip-on-text, var(--color-on-accent, #fff)')
    expect(readKit('screen-kit-app.css')).toContain('--kit-steps-fill, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-dashboard.css')).toContain('--kit-goal-fill, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-dashboard.css')).toContain('--kit-chart-emphasis, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-detail.css')).toContain('--kit-pick-on, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-detail.css')).toContain('--kit-pick-on-text, var(--color-on-accent, #fff)')
    expect(readKit('screen-kit-learn.css')).toContain('--kit-learn-ring-fill, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-learn.css')).toContain('--kit-learn-bar-fill, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-list.css')).toContain('--kit-category-ring, var(--color-accent, #1c1c1c)')
    expect(readKit('screen-kit-desk.css')).toContain('--kit-desk-row-selected, var(--color-accent-soft, var(--color-surface-subtle, #efefef))')
  })

  it('하위 참조 문서와 패턴 설명서에 옛 흑백 강제 문장이 남아 있지 않다', () => {
    const outdated = /없으면 거의 검정|받지 않은 색을 고르지|링·진도 막대의 채움은 주 글자색|고른 것 검정 채움|스위치 때문에 색을 새로 정하지/
    const docs = [
      'patterns/layout-principles/PATTERN.md',
      'patterns/layout-principles/references/tone.md',
      'patterns/layout-principles/references/principles.md',
      'patterns/layout-principles/references/screen-conventions.md',
      'patterns/layout-principles/references/conventions-commerce.md',
      'patterns/layout-principles/references/conventions-app.md',
      'patterns/layout-principles/references/conventions-work.md',
      'patterns/layout-principles/references/conventions-learn.md',
      'patterns/screen-kit/PATTERN.md',
      'patterns/switch/PATTERN.md',
    ]
    for (const rel of docs) {
      const text = readFileSync(resolve(process.cwd(), '../skills/suta', rel), 'utf8')
      expect(text, rel).not.toMatch(outdated)
    }
  })

  it('screen-conventions.md가 공통 안내와 4개 화면군 파일로 분할돼 있고 각 파일이 경량 한도 안쪽이다', () => {
    const refDir = resolve(process.cwd(), '../skills/suta/patterns/layout-principles/references')
    const indexText = readFileSync(resolve(refDir, 'screen-conventions.md'), 'utf8')
    expect(Buffer.byteLength(indexText, 'utf8')).toBeLessThanOrEqual(30_000)

    const splitFiles = ['conventions-commerce.md', 'conventions-app.md', 'conventions-work.md', 'conventions-learn.md']
    for (const file of splitFiles) {
      expect(indexText).toContain(file)
      const content = readFileSync(resolve(refDir, file), 'utf8')
      expect(Buffer.byteLength(content, 'utf8'), file).toBeLessThanOrEqual(40_000)
    }
  })
})


