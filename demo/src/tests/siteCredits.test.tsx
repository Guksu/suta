import { cleanup, render, screen } from '@testing-library/react'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { App } from '../App'
import { RUN_CREDITS } from '../home/runCredits'
import { STRINGS } from '../i18n'
import { SITE_CREDITS, type SiteCreditId } from '../shared/sitePhotos'

const credits = (Object.keys(SITE_CREDITS) as SiteCreditId[]).map((id) => SITE_CREDITS[id])

const open = (lang: 'ko' | 'en') => {
  window.history.replaceState(null, '', `/suta/?lang=${lang}#/credits`)
  render(<App />)
}

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

afterEach(cleanup)

describe('출처 페이지 — 가게 웹사이트 데모', () => {
  it('받은 사진마다 원본과 라이선스로 가는 링크가 있다', () => {
    open('ko')
    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    credits.forEach((credit) => {
      if (credit.kind === 'render') return
      expect(hrefs).toContain(credit.source)
      expect(hrefs).toContain(credit.licenseUrl)
    })
  })

  it.each(['ko', 'en'] as const)('%s — 방과 상자가 직접 만든 3D 그림이라는 것과 재질의 출처를 적는다', (lang) => {
    open(lang)
    expect(screen.getAllByText(STRINGS[lang].creditsRenderBody)).toHaveLength(credits.filter(({ kind }) => kind === 'render').length)
    expect(screen.getByRole('link', { name: 'Oak Veneer 01' })).toHaveAttribute('href', 'https://polyhaven.com/a/oak_veneer_01')
  })

  it.each(['ko', 'en'] as const)('%s — 가게 이름 글꼴과 고친 사실을 적는다', (lang) => {
    open(lang)
    expect(screen.getByText(STRINGS[lang].creditsMarkBody)).toHaveTextContent('Hahmlet')
  })
})

describe('출처 페이지 — 첫 화면에서 여는 결과 여섯', () => {
  it.each(['ko', 'en'] as const)('%s — 사진마다 원본·라이선스 링크와 바꾼 것을 적는다', (lang) => {
    open(lang)
    for (const credit of RUN_CREDITS) {
      const row = document.querySelector(`a[href="${CSS.escape(credit.source)}"]`)?.closest('li')
      expect(row, credit.source).toBeTruthy()
      expect(row!.querySelector(`a[href="${credit.licenseUrl}"]`), credit.source).toHaveTextContent(credit.license)
      expect(row).toHaveTextContent(lang === 'en' ? credit.changesEn : credit.changes)
    }
  })

  it('CC BY는 저작자 이름이 함께 있고, 견본 사진이 실제로 있다', () => {
    const by = RUN_CREDITS.filter(({ license }) => license !== 'CC0')
    expect(new Set(by.map(({ author }) => author))).toEqual(new Set(['Sindhu Haridas', 'Nicki Mannix']))
    open('ko')
    for (const { source, author } of by) expect(document.querySelector(`a[href="${source}"]`)!.closest('li')).toHaveTextContent(author!)
    for (const { shot } of RUN_CREDITS) expect(existsSync(join(__dirname, '../../public/runs', shot)), shot).toBe(true)
  })

  it('원본마다 한 줄이다', () => {
    const sources = RUN_CREDITS.map(({ source }) => source)
    expect(new Set(sources).size).toBe(sources.length)
  })
})
