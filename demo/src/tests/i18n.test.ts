import { resolveInitialLang, CATEGORY_LABEL, STRINGS } from '../i18n'
import { CATEGORIES, demos } from '../demos'
import { TONE_PRESETS } from '../../../skills/suta/patterns/layout-principles/assets/tonePresets'

describe('i18n — 처음 언어 결정', () => {
  it('URL의 ?lang= 이 가장 우선한다', () => {
    expect(resolveInitialLang({ search: '?lang=en', stored: 'ko', navigatorLanguage: 'ko-KR' })).toBe('en')
    expect(resolveInitialLang({ search: '?x=1&lang=ko', stored: 'en', navigatorLanguage: 'en-US' })).toBe('ko')
  })

  it('URL에 없으면 저장된 선택, 그것도 없으면 브라우저 언어(한국어면 ko, 아니면 en)', () => {
    expect(resolveInitialLang({ search: '', stored: 'en', navigatorLanguage: 'ko-KR' })).toBe('en')
    expect(resolveInitialLang({ search: '', stored: null, navigatorLanguage: 'ko' })).toBe('ko')
    expect(resolveInitialLang({ search: '', stored: null, navigatorLanguage: 'ja-JP' })).toBe('en')
    expect(resolveInitialLang({ search: '?lang=fr', stored: 'bogus', navigatorLanguage: 'en-GB' })).toBe('en')
  })
})

describe('i18n — 번역 누락 검사', () => {
  it('모든 카테고리에 영어 이름이 있다', () => {
    for (const category of CATEGORIES) {
      expect(CATEGORY_LABEL.en[category]).toBeTruthy()
      expect(CATEGORY_LABEL.ko[category]).toBe(category)
    }
  })

  it('모든 데모 항목에 영어 제목·설명이 있다', () => {
    for (const demo of demos) {
      expect(demo.titleEn, `${demo.slug} titleEn`).toBeTruthy()
      expect(demo.descriptionEn, `${demo.slug} descriptionEn`).toBeTruthy()
    }
  })

  it('두 언어의 뼈대 문구 키가 같다', () => {
    expect(Object.keys(STRINGS.en).sort()).toEqual(Object.keys(STRINGS.ko).sort())
  })
})

describe('첫 화면 소개 — 적은 수가 실제와 같다', () => {
  const core = demos.filter((demo) => demo.tier === 'core').length

  it.each(['ko', 'en'] as const)('%s: 톤 프리셋 수와 핵심·특수 패턴 수', (lang) => {
    const { homeIntro, values } = STRINGS[lang]
    const text = [homeIntro(demos.length), ...values.flatMap(({ title, body }) => [title, body])].join('\n')

    const presets = [...text.matchAll(lang === 'ko' ? /(\d+)(?:종|가지)?[^.\n]{0,14}프리셋|프리셋 (\d+)/g : /(\d+)[^.\n]{0,40}tone presets/g)].map((m) => Number(m[1] ?? m[2]))
    expect(presets.length).toBeGreaterThan(0)
    expect(new Set(presets)).toEqual(new Set([Object.keys(TONE_PRESETS).length]))
    expect(text).toMatch(lang === 'ko' ? new RegExp(`핵심 ${core}종 · 특수 ${demos.length - core}종`) : new RegExp(`${core} core · ${demos.length - core} specialty`))
  })
})
