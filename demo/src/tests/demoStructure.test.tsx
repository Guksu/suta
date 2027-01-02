import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../App'
import { demos } from '../demos'

// 데모 페이지의 뼈대 — 낭독기는 머리글 단계와 랜드마크(main·nav)로 페이지를 훑는다.
// 데모는 저마다 "한 화면"을 흉내 내므로, 페이지 안에 놓였을 때 main이 둘이 되거나 이름이 같은 nav가 여럿이 되기 쉽다.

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
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
  window.IntersectionObserver ??= NoopObserver as unknown as typeof IntersectionObserver
  window.ResizeObserver ??= NoopObserver as unknown as typeof ResizeObserver
  Element.prototype.scrollTo ??= () => {}
  Element.prototype.scrollIntoView ??= () => {}
  window.scrollTo = () => {}
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext']
})

afterEach(cleanup)

/** 머리글 단계를 건너뛴 자리(h1 다음 h3 등) */
const skippedHeadings = (page: ParentNode) => {
  const headings = [...page.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) => ({ level: Number(heading.tagName[1]), text: heading.textContent }))
  return headings.filter(({ level }, index) => index > 0 && level > headings[index - 1].level + 1)
}

/** 창 역할을 줄 수 없는 요소 — 이미 다른 뜻(곁다리 내용·글 한 편)이 있는 태그다(ARIA in HTML) */
const MISPLACED_DIALOG = ['article', 'aside', 'nav', 'main', 'header', 'footer'].map((tag) => `${tag}[role="dialog"]`).join()

/** 데모 화면은 페이지를 열 때 받으므로 다 그려질 때까지 기다린다 */
const open = async (slug: string) => {
  window.history.replaceState(null, '', `/suta/?lang=ko#/${slug}`)
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelector('.demo-wait')).toBeNull(), { timeout: 15_000 })
  return container
}

/** 역할이 없어 이름표(aria-label)를 읽지 않는 요소 — ARIA가 이름 붙이기를 금지한다 */
const UNNAMEABLE = ['span', 'div', 'p', 'pre', 'code', 'strong', 'em', 'b', 'i'].map((tag) => `${tag}[aria-label]:not([role])`).join()

describe('데모 페이지의 뼈대', () => {
  // 빈 글자는 첫 화면
  it.each(['', 'credits', ...demos.map((demo) => demo.slug)])('#/%s', async (slug) => {
    const page = await open(slug)
    expect(page.querySelectorAll('main, [role="main"]'), 'main은 페이지에 하나').toHaveLength(1)

    expect(skippedHeadings(page), '머리글 단계를 건너뛰지 않는다').toEqual([])
    expect(page.querySelector(MISPLACED_DIALOG), '창 역할은 div·section·dialog에').toBeNull()

    const navNames = [...page.querySelectorAll('nav[aria-label]')].map((nav) => nav.getAttribute('aria-label'))
    expect(navNames.filter((name, index) => navNames.indexOf(name) !== index), 'nav의 이름은 서로 다르다').toEqual([])

    expect([...page.querySelectorAll(UNNAMEABLE)].map((element) => element.outerHTML.slice(0, 120)), '역할 없는 요소에 이름표를 달지 않는다').toEqual([])
  })

  it('카드 확장 — 열린 상세도 단계를 건너뛰지 않고, 창 역할은 div에 둔다', async () => {
    const page = await open('card-expand')
    fireEvent.click(page.querySelector('[data-card-id]')!)
    expect(screen.getByRole('dialog').tagName).toBe('DIV')
    expect(skippedHeadings(page)).toEqual([])
  })

  it('하단 탭 — 장바구니 버튼의 이름에 배지 숫자가 보이는 그대로 든다', async () => {
    await open('bottom-nav')
    const cart = screen.getByRole('button', { name: /^장바구니/ })
    // 이름표(aria-label)로 덮으면 숫자가 바뀌어도 어긋날 수 있고, "2개"는 화면의 "2"와 다른 낱말로 견준다
    expect(cart).not.toHaveAttribute('aria-label')
    expect(cart).toHaveAccessibleName('장바구니, 담은 메뉴 2 개')
  })
})
