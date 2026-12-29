import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from '../App'
import { demos } from '../demos'
import { ASKS, HOME_COPY, INSTALL_COMMANDS } from '../home/homeCopy'

// 데모 첫 화면 — 처음 온 사람이 패턴 목록보다 먼저 "적은 말과 나온 화면, 같은 요청의 두 결과, 설치"를 보게 한다

const HANGUL = /[가-힣]/

const openHome = (lang: 'ko' | 'en') => {
  window.history.replaceState(null, '', `/suta/?lang=${lang}`)
  return render(<App />)
}

/** 주소를 옮긴다 — jsdom은 hashchange를 뒤늦게 알리므로 직접 알린다 */
const goTo = (hash: string) =>
  act(() => {
    window.history.pushState(null, '', hash)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })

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
  window.scrollTo = () => {}
})

afterEach(() => {
  cleanup()
  window.sessionStorage.clear()
})

describe('언어 전환 버튼', () => {
  it.each([
    ['ko', 'English 영어로 보기', 'English', 'en'],
    ['en', '한국어 View in Korean', '한국어', 'ko'],
  ] as const)('%s 화면 — 이름이 보이는 글자로 시작하고, 보이는 글자는 그 언어로 읽힌다', (lang, name, visible, visibleLang) => {
    openHome(lang)
    // 머리·붙는 메뉴·바닥글에 하나씩. 붙는 메뉴는 결과 화면을 지난 뒤에만 보인다(CSS)
    const buttons = screen.getAllByRole('button', { name })
    expect(buttons.map((button) => button.closest('.top, .bar, .foot')!.className.split(' ')[0])).toEqual(['top', 'bar', 'foot'])
    const [button] = buttons
    // 소리로 조작하는 사람은 보이는 글자("English 눌러")로 부른다 — 이름표가 글자를 덮으면 부를 수 없다(WCAG 2.5.3)
    expect(button).not.toHaveAttribute('aria-label')
    expect(within(button).getByText(visible)).toHaveAttribute('lang', visibleLang)
    expect(button.closest('[lang]')).not.toBe(button)
  })

  it('바닥글에서 바꾸면 누른 단추가 화면의 같은 높이에 남는다', () => {
    const moved: number[] = []
    window.scrollBy = ((to: ScrollToOptions) => moved.push(to.top ?? 0)) as typeof window.scrollBy
    openHome('ko')
    const button = document.querySelector<HTMLElement>('.foot .lang')!
    // 영어로 바뀌며 위의 글이 180px 길어졌다
    const tops = [600, 780]
    button.getBoundingClientRect = () => ({ top: tops.shift() ?? 780 }) as DOMRect
    fireEvent.click(button)
    expect(document.documentElement.lang).toBe('en')
    expect(moved).toEqual([180])
  })
})

describe('첫 화면의 뼈대', () => {
  it('적은 말 → 만든 화면 → 같은 요청의 두 결과 → 설치 → 패턴의 순서로 나온다', () => {
    openHome('ko')
    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { level: 1 })).toHaveTextContent(HOME_COPY.ko.asks.flower.ask)
    expect(within(main).getAllByRole('region').map((region) => region.id || region.className)).toEqual(['hero', 'works', 'two', 'install', 'patterns'])
  })

  it('왼쪽 메뉴는 패턴 페이지와 출처 페이지에만 있고, 거기서 첫 화면으로 돌아올 길이 있다', () => {
    const { container } = openHome('ko')
    expect(container.querySelector('.sidebar')).toBeNull()
    for (const hash of ['#/modal-dialog', '#/credits']) {
      goTo(hash)
      expect(container.querySelector('.home'), hash).toBeNull()
      expect(container.querySelector('.sidebar a[href="#/"]'), hash).toBeTruthy()
    }
    goTo('#/')
    expect(container.querySelector('.home')).toBeTruthy()
  })

  it('구역으로 건너뛰는 주소(#works)도 첫 화면이다', () => {
    const { container } = openHome('ko')
    const jumps = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')].map((link) => link.getAttribute('href')!).filter((href) => !href.startsWith('#/'))
    expect(jumps.length).toBeGreaterThan(5)
    for (const jump of jumps) expect(container.querySelector(jump), jump).toBeTruthy()
    goTo('#two')
    expect(container.querySelector('.home')).toBeTruthy()
  })

  it('구역 주소로 바로 들어오면 그 구역에서 시작한다', () => {
    const seen: string[] = []
    const before = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = function reach() {
      seen.push(this.id)
    }
    window.history.replaceState(null, '', '/suta/?lang=ko#patterns')
    render(<App />)
    expect(new Set(seen)).toEqual(new Set(['patterns']))
    Element.prototype.scrollIntoView = before
  })

  it('탭 제목이 언어와 페이지를 따른다', () => {
    openHome('ko')
    expect(document.title).toBe(HOME_COPY.ko.title)
    goTo('#/card-expand')
    expect(document.title).toBe('카드 확장, suta')
    goTo('#/credits')
    expect(document.title).toBe('사진·아이콘 출처, suta')
    goTo('#/')
    fireEvent.click(document.querySelector('.top .lang')!)
    expect(document.title).toBe(HOME_COPY.en.title)
  })

  it('README 링크는 화면 언어의 README를 연다 — 한국어는 README.ko.md, 영어는 README.md', () => {
    for (const [lang, file] of [['ko', /README\.ko\.md$/], ['en', /\/README\.md$/]] as const) {
      openHome(lang)
      const links = screen.getAllByRole('link', { name: 'README' })
      expect(links).toHaveLength(2)
      for (const link of links) expect(link.getAttribute('href')).toMatch(file)
      cleanup()
    }
  })

  it('영어 첫 화면에는 한국어가 보이지 않는다(일부러 한국어를 보이는 곳은 lang="ko")', () => {
    const { container } = openHome('en')
    for (const { id } of ASKS) {
      fireEvent.click(screen.getByRole('button', { name: HOME_COPY.en.asks[id].name }))
      const page = container.cloneNode(true) as HTMLElement
      page.querySelectorAll('[lang="ko"]').forEach((node) => node.remove())
      expect(page.textContent, id).not.toMatch(HANGUL)
      for (const element of page.querySelectorAll('*'))
        for (const name of ['alt', 'aria-label', 'placeholder', 'title']) expect(element.getAttribute(name) ?? '', `${id} ${name}`).not.toMatch(HANGUL)
    }
  })
})

describe('적은 말과 나온 화면', () => {
  it('요청을 고르면 제목·나머지 글·결과 화면·여는 주소가 함께 바뀐다', async () => {
    const { container } = openHome('ko')
    fireEvent.click(screen.getByRole('button', { name: '참기름' }))
    const { ask, rest } = HOME_COPY.ko.asks.oil
    expect(screen.getByRole('heading', { level: 1 }).querySelector('.sr')).toHaveTextContent(ask)
    expect(container.querySelector('#ask-rest')!.textContent).toBe(rest.replaceAll('*', ''))
    expect(screen.getByRole('link', { name: HOME_COPY.ko.openWeb })).toHaveAttribute('href', expect.stringMatching(/runs\/oil\/index\.html$/))
    await waitFor(() => expect(container.querySelector('.layer:not([inert])')).toHaveAttribute('data-screen', 'oil'))
  })

  it.each(ASKS.map(({ id }) => id))('%s — 결과 화면을 새 창으로 열 수 있고, 그 파일이 있다', (id) => {
    openHome('ko')
    fireEvent.click(screen.getByRole('button', { name: HOME_COPY.ko.asks[id].name }))
    const link = document.querySelector<HTMLAnchorElement>('.stage-say a')!
    expect(link.target).toBe('_blank')
    expect(link.hreflang).toBe('ko')
    const file = link.getAttribute('href')!.replace(/^.*?runs\//, 'runs/')
    expect(file.startsWith(`runs/${id}/`)).toBe(true)
    expect(existsSync(join(__dirname, '../../public', file)), file).toBe(true)
  })

  it('만든 때와 만든 방법을 적고, 부품으로 손봐 가며 만든 견본은 따로 밝힌다', () => {
    openHome('ko')
    const main = screen.getByRole('main')
    expect(main).toHaveTextContent(/2026년 12월 27일에 suta 개발판으로 만들었습니다\. 요청문과 사진, 공통 작업 조건\(정적 HTML, 앱은 390×844\)을 주고 처음 나온 결과입니다\./)
    expect(main).toHaveTextContent(/Claude Code가 스스로 화면을 찍어 보며 고쳤고, 사람은 고르거나 손보지 않았습니다/)
    expect(main).toHaveTextContent(/이 여섯 장은 요청 한 번의 결과가 아닙니다/)
  })

  it('영어 화면은 요청문이 옮긴 것이고 화면은 한국어라고 밝힌다', () => {
    const { container } = openHome('en')
    expect(container.querySelector('#ask-rest')).toHaveTextContent(/Translated from Korean\. The screens are in Korean\./)
    expect(container.querySelector('.phone-note')).toHaveTextContent(/translated from Korean/)
  })

  it('다섯 조각이 저마다 어느 요청의 결과인지 적고, 그 화면을 연다', () => {
    const { container } = openHome('ko')
    const from = [...container.querySelectorAll<HTMLAnchorElement>('.from a')]
    expect(from.map((link) => link.getAttribute('href')!.replace(/^.*?runs\//, ''))).toEqual(['clay/index.html', 'oil/index.html', 'book/home.html', 'swim/home.html', 'dog/home.html'])
    for (const link of from) {
      expect(link.target).toBe('_blank')
      expect(link.hreflang).toBe('ko')
      expect(link).toHaveAccessibleName(new RegExp(`^${HOME_COPY.ko.openHere} \\S`))
    }
  })
})

describe('설치', () => {
  it('명령 칸은 키보드로도 스크롤할 수 있다 — 폭 320에서 긴 명령이 칸을 넘친다', () => {
    openHome('ko')
    const commands = screen.getAllByRole('group', { name: HOME_COPY.ko.commandsLabel })
    expect(commands.length).toBeGreaterThan(0)
    for (const box of commands) {
      expect(box).toHaveAttribute('tabindex', '0')
      expect(box.textContent).toBe(INSTALL_COMMANDS)
    }
  })

  it('설치 명령과 고쳐 적은 요청을 복사하고, 막히면 직접 복사하라고 알린다', async () => {
    const copied: string[] = []
    let blocked = false
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (text: string) => (blocked ? Promise.reject(new Error()) : Promise.resolve(copied.push(text))) } })
    Element.prototype.scrollIntoView ??= () => {}
    openHome('ko')
    const install = screen.getByRole('region', { name: HOME_COPY.ko.installLead })
    fireEvent.click(within(install).getByRole('button', { name: HOME_COPY.ko.copyCmd }))
    fireEvent.change(within(install).getByRole('textbox'), { target: { value: '우리 동네 세탁소 홈페이지' } })
    fireEvent.click(within(install).getByRole('button', { name: HOME_COPY.ko.copyAsk }))
    await waitFor(() => expect(copied).toEqual([INSTALL_COMMANDS, '우리 동네 세탁소 홈페이지']))
    await waitFor(() => expect(within(install).getAllByRole('button', { name: HOME_COPY.ko.copied })).toHaveLength(2))
    blocked = true
    fireEvent.click(document.querySelector('.top-copy')!)
    await waitFor(() => expect(document.querySelector('.top-copy')).toHaveTextContent(HOME_COPY.ko.copyFail))
  })
})

describe('패턴 색인', () => {
  const region = () => screen.getByRole('region', { name: /패턴 58종/ })
  const links = () => [...region().querySelectorAll('.pat-index a')].map((link) => link.getAttribute('href'))

  it('모든 패턴의 데모로 이어진다', () => {
    openHome('ko')
    expect(links().sort()).toEqual(demos.map(({ slug }) => `#/${slug}`).sort())
    expect(links()).toEqual(expect.arrayContaining(['#/celebration', '#/modal-dialog', '#/layout-audit']))
  })

  it('핵심·특수로 24종·34종·58종을 나눠 볼 수 있고, 적은 수가 실제와 같다', () => {
    openHome('ko')
    const core = demos.filter((demo) => demo.tier === 'core').length
    for (const [name, count] of [[`핵심 ${core}`, core], [`특수 ${demos.length - core}`, demos.length - core], [`전체 ${demos.length}`, demos.length]] as const) {
      const button = within(region()).getByRole('button', { name })
      fireEvent.click(button)
      expect(button).toHaveAttribute('aria-pressed', 'true')
      expect(links()).toHaveLength(count)
    }
    expect([core, demos.length - core]).toEqual([24, 34])
    expect(region()).toHaveTextContent(`핵심 ${core}종`)
    expect(region()).toHaveTextContent(`특수 ${demos.length - core}종`)
  })

  it('두 언어의 이름과 하려는 일로 찾고, 없으면 없다고 알린다', () => {
    openHome('ko')
    const find = within(region()).getByRole('searchbox')
    for (const word of ['bottom sheet', '바텀시트', 'bottom-sheet']) {
      fireEvent.change(find, { target: { value: word } })
      expect(links(), word).toContain('#/bottom-sheet')
      expect(links().length, word).toBeLessThan(10)
    }
    fireEvent.change(find, { target: { value: '없는패턴이름' } })
    expect(links()).toEqual([])
    expect(region()).toHaveTextContent(/없는패턴이름/)
  })

  it('찾는 말이 있으면 미리 보기는 늘 눈에 보이는 첫 이름이다', () => {
    openHome('ko')
    const find = within(region()).getByRole('searchbox')
    for (const word of ['시트', '버튼', '스크롤']) {
      fireEvent.change(find, { target: { value: word } })
      const [first] = region().querySelectorAll('.pat-index a')
      expect(within(region()).getByRole('complementary').querySelector('h3')!.textContent, word).toBe(first.textContent)
      expect(region().querySelectorAll('.is-on')).toHaveLength(1)
    }
  })

  it('폰에서는 핵심 24종을 먼저 보이고, 누르면 특수 34종이 아래에 이어진다', () => {
    const real = window.matchMedia
    window.matchMedia = ((query: string) => ({ ...real(query), matches: query === '(max-width: 720px)', addEventListener: () => {}, removeEventListener: () => {} })) as typeof window.matchMedia
    openHome('ko')
    expect(links()).toHaveLength(24)
    const before = links()
    fireEvent.click(within(region()).getByRole('button', { name: '특수 34종 더 보기' }))
    expect(links()).toHaveLength(58)
    // 보던 이름은 제자리에 있고, 초점은 새로 이어진 목록의 머리에 있다
    expect(links().slice(0, 24)).toEqual(before)
    expect(document.activeElement).toHaveTextContent('특수 34종')
    // 찾을 때는 나누지 않는다
    fireEvent.change(within(region()).getByRole('searchbox'), { target: { value: '카드' } })
    expect(links()).toContain('#/card-stack')
    expect(within(region()).queryByRole('button', { name: /더 보기/ })).toBeNull()
    window.matchMedia = real
  })

  it('패턴을 열었다가 뒤로 오면 찾던 말·고른 요청이 남고, 누른 이름에 초점이 있다', async () => {
    const { container } = openHome('ko')
    fireEvent.click(screen.getByRole('button', { name: '참기름' }))
    fireEvent.click(within(container.querySelector<HTMLElement>('#two')!).getByRole('button', { name: '팀원 관리' }))
    fireEvent.change(within(region()).getByRole('searchbox'), { target: { value: '시트' } })
    fireEvent.click(within(region()).getByRole('link', { name: '바텀시트' }))
    goTo('#/bottom-sheet')
    expect(container.querySelector('.home')).toBeNull()

    act(() => window.history.back())
    await waitFor(() => expect(container.querySelector('.home')).toBeTruthy())
    expect(within(region()).getByRole('searchbox')).toHaveValue('시트')
    expect(screen.getByRole('button', { name: '참기름' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '팀원 관리' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.activeElement).toHaveAttribute('href', '#/bottom-sheet')
  })
})
