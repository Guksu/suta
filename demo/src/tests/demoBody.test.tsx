import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, render, screen } from '@testing-library/react'
import { App } from '../App'
import { demos } from '../demos'

// 데모 화면을 페이지를 열 때 받는 일 — 받는 동안·받은 뒤·받지 못했을 때

vi.mock('../demos', async (original) => {
  const real = await original<typeof import('../demos')>()
  return { ...real, demos: real.demos.map((demo) => (demo.slug === 'tooltip' ? { ...demo, load: () => Promise.reject(new Error('404')) } : demo)) }
})

beforeAll(() => {
  window.matchMedia ??= (() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(cleanup)

const open = ({ slug, lang = 'ko' }: { slug: string; lang?: 'ko' | 'en' }) => {
  window.history.replaceState(null, '', `/suta/?lang=${lang}#/${slug}`)
  return render(<App />).container
}

describe('데모 화면 받기', () => {
  it('목록은 데모 화면을 품지 않는다 — 품으면 첫 화면이 모든 패턴을 받는다', () => {
    for (const demo of demos) expect(Object.keys(demo), demo.slug).not.toContain('Component')
  })

  it('받는 동안에도 제목과 사용 예시는 보이고, 받으면 자리 표시가 사라진다', async () => {
    const page = open({ slug: 'switch' })
    expect(screen.getByRole('heading', { level: 1 })).toBeVisible()
    expect(page.querySelector('.usage')).toBeTruthy()
    expect(page.querySelector('.demo-wait')).toHaveTextContent('데모를 불러오고 있어요')
    expect((await screen.findAllByRole('switch')).length).toBeGreaterThan(0)
    expect(page.querySelector('.demo-wait')).toBeNull()
  })

  it.each([
    ['ko', '다시 불러오기'],
    ['en', 'Reload'],
  ] as const)('%s — 받지 못하면 메뉴는 남고 다시 불러오는 단추가 나온다', async (lang, name) => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    open({ slug: 'tooltip', lang })
    expect(await screen.findByRole('alert')).toBeVisible()
    expect(screen.getByRole('button', { name })).toBeVisible()
    expect(screen.getByRole('navigation')).toBeTruthy()
    quiet.mockRestore()
  })

  it('데모의 CSS는 공통 틀(.controls)을 꾸미지 않는다 — 그 데모를 열지 않은 페이지에서는 그 모양이 사라진다', () => {
    const folder = join(__dirname, '../demos')
    const sheets = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.css'))
    expect(sheets.length).toBeGreaterThan(50)
    expect(sheets.filter((file) => /^\s*\.controls(-[a-z]+)?[\s{]/m.test(readFileSync(join(folder, file), 'utf8')))).toEqual([])
  })
})
