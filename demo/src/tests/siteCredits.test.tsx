import { cleanup, render, screen } from '@testing-library/react'
import { App } from '../App'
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
