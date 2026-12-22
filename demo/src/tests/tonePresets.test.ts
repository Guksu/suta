import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { auditLayout } from '../../../skills/suta/patterns/layout-audit/assets/auditLayout'
import { accentIssues, contrastExact } from '../../../skills/suta/patterns/layout-principles/assets/palette'
import { TONE_PRESETS, formatPresetBlock, formatPresetCss, pickTonePreset } from '../../../skills/suta/patterns/layout-principles/assets/tonePresets'
import type { TonePresetId } from '../../../skills/suta/patterns/layout-principles/assets/tonePresets'

const presetsCss = readFileSync(
  resolve(process.cwd(), '../skills/suta/patterns/layout-principles/assets/tone-presets.css'),
  'utf8',
)

describe('tonePresets — 편안한 디자인 비주얼 톤 프리셋 4종', () => {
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

  it('모든 프리셋의 글자 3단계가 면(surface)과 바탕(canvas) 모두에서 명암비 4.5:1 이상이다', () => {
    for (const preset of Object.values(TONE_PRESETS)) {
      const t = preset.tokens
      for (const ground of [t['--color-surface'], t['--color-canvas']]) {
        expect(contrastExact(t['--color-text'], ground), `${preset.id} text on ${ground}`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(t['--color-text-secondary'], ground), `${preset.id} secondary on ${ground}`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(t['--color-text-tertiary'], ground), `${preset.id} tertiary on ${ground}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('모든 프리셋의 강조색 위 글자와 강조 글자가 4.5:1 이상이고 탁하거나(muddy) 파스텔이 아니다', () => {
    for (const preset of Object.values(TONE_PRESETS)) {
      const t = preset.tokens
      expect(contrastExact(t['--color-accent'], t['--color-on-accent']), `${preset.id} on-accent`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(t['--color-accent-text'], t['--color-surface']), `${preset.id} accent-text on surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(t['--color-accent-text'], t['--color-canvas']), `${preset.id} accent-text on canvas`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(t['--color-accent-text'], t['--color-accent-soft']), `${preset.id} accent-text on soft`).toBeGreaterThanOrEqual(4.5)

      const issues = accentIssues(t['--color-accent'])
      if (preset.id === 'crisp-commerce') expect(issues).toEqual(['neutral'])
      else expect(issues, `${preset.id} accent issues`).toEqual([])
    }
  })

  it('화면 성격과 사진 유무로 적절한 프리셋을 고른다', () => {
    expect(pickTonePreset({ kind: 'commerce', hasPhotos: true }).id).toBe('crisp-commerce')
    expect(pickTonePreset({ kind: 'commerce', hasPhotos: false }).id).toBe('warm-everyday')
    expect(pickTonePreset({ kind: 'product' }).id).toBe('clean-product')
    expect(pickTonePreset({ kind: 'editorial' }).id).toBe('editorial-calm')
    expect(pickTonePreset({ kind: 'everyday' }).id).toBe('warm-everyday')
  })

  it('tone-presets.css가 tonePresets.ts의 값과 동기화되고 레이아웃 검사 error가 0이다', () => {
    for (const preset of Object.values(TONE_PRESETS)) {
      expect(presetsCss).toContain(`[data-suta-tone="${preset.id}"]`)
      for (const [key, value] of Object.entries(preset.tokens)) {
        expect(presetsCss, `${preset.id} ${key}`).toContain(`${key}: ${value};`)
      }
    }
    const findings = auditLayout([{ file: 'tone-presets.css', text: presetsCss }])
    expect(findings.filter((f) => f.severity === 'error')).toEqual([])
  })

  it('formatPresetCss는 복사해 바로 쓸 수 있는 :root 블록을 돌려준다', () => {
    const css = formatPresetCss('warm-everyday')
    expect(css).toContain(':root {')
    expect(css).toContain('--color-accent: #008451;')
    expect(css).toContain('--color-canvas: #f6f3ee;')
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
    expect(readKit('screen-kit-desk.css')).toContain('--kit-desk-row-selected, var(--color-accent-soft, #f1f1f1)')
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

  it('4개 프리셋 모두 다크 모드 팔레트(darkTokens)를 갖추고 모든 글자·강조·상태 짝이 4.5:1 이상이다', () => {
    for (const id of ids) {
      const dark = TONE_PRESETS[id].darkTokens
      const surface = dark['--color-surface']
      const canvas = dark['--color-canvas']
      const soft = dark['--color-accent-soft']
      const accent = dark['--color-accent']

      // 다크 모드에서는 올라온 면(surface)이 바탕(canvas)보다 밝아야 한다(tone.md 1절)
      expect(contrastExact(surface, '#000000'), `${id} dark surface > canvas`).toBeGreaterThan(contrastExact(canvas, '#000000'))

      // 글자 3단계: surface·canvas 모두 4.5:1 이상
      for (const textKey of ['--color-text', '--color-text-secondary', '--color-text-tertiary'] as const) {
        expect(contrastExact(dark[textKey], surface), `${id} dark ${textKey} on surface`).toBeGreaterThanOrEqual(4.5)
        expect(contrastExact(dark[textKey], canvas), `${id} dark ${textKey} on canvas`).toBeGreaterThanOrEqual(4.5)
      }

      // 강조색 짝 + 상태 색 + 잠김 색: 모두 4.5:1 이상
      expect(contrastExact(dark['--color-on-accent'], accent), `${id} dark on-accent on accent`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(accent, surface), `${id} dark accent on surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(dark['--color-accent-text'], surface), `${id} dark accent-text on surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(dark['--color-accent-text'], soft), `${id} dark accent-text on soft`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(dark['--color-text'], soft), `${id} dark text on soft`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(dark['--color-danger'], surface), `${id} dark danger on surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(dark['--color-success'], surface), `${id} dark success on surface`).toBeGreaterThanOrEqual(4.5)
      expect(contrastExact(dark['--disabled-text'], dark['--disabled-surface']), `${id} dark disabled`).toBeGreaterThanOrEqual(4.5)

      if (id !== 'crisp-commerce') {
        expect(accentIssues(accent), `${id} dark accent issues`).toEqual([])
      }
    }
  })

  it('tone-presets.css가 4개 프리셋의 다크 모드 선택자(같은 요소·조상 요소)와 값을 모두 동기화한다', () => {
    for (const preset of Object.values(TONE_PRESETS)) {
      expect(presetsCss).toContain(`[data-suta-tone="${preset.id}"][data-theme="dark"]`)
      expect(presetsCss).toContain(`[data-theme="dark"] [data-suta-tone="${preset.id}"]`)
      for (const [key, value] of Object.entries(preset.darkTokens)) {
        expect(presetsCss, `${preset.id} dark ${key}`).toContain(`${key}: ${value};`)
      }
    }
    expect(presetsCss).toContain('color-scheme: dark;')
  })

  it('formatPresetBlock은 light·dark·both 형식의 복사 가능한 CSS 블록을 돌려준다', () => {
    const darkCss = formatPresetBlock({ id: 'editorial-calm', theme: 'dark' })
    expect(darkCss).toContain(':root[data-theme="dark"] {')
    expect(darkCss).toContain('color-scheme: dark;')
    expect(darkCss).toContain('--color-accent: #54b2f5;')
    expect(darkCss).toContain('--color-accent-soft: #152736;')

    const bothCss = formatPresetBlock({ id: 'warm-everyday', theme: 'both' })
    expect(bothCss).toContain(':root {')
    expect(bothCss).toContain(':root[data-theme="dark"] {')
  })
})


