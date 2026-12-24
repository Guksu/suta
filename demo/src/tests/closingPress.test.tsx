import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useRef, useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { BottomSheet } from '@skills/bottom-sheet/assets/BottomSheet'
import { Drawer } from '@skills/hamburger-menu/assets/HamburgerMenu'
import { createSwipeDismiss } from '@skills/swipe-dismiss-viewer/assets/createSwipeDismiss'
import { SwipeDismissViewer } from '@skills/swipe-dismiss-viewer/assets/SwipeDismissViewer'
import { openZoom } from '@skills/zoom-lightbox/assets/openZoom'

// 창을 닫는 순간의 누름 — 두 번 누른 사람의 두 번째 누름은 아무것도 하지 않고, 닫히는 동안 다른 자리의 누름은 바로 뒤 화면에 닿는다

const press = ({ target, x, y }: { target: Element; x: number; y: number }) => {
  const at = { clientX: x, clientY: y, detail: 1 }
  fireEvent(target, new MouseEvent('pointerdown', { ...at, detail: 0, bubbles: true, cancelable: true }))
  fireEvent.mouseDown(target, at)
  fireEvent.click(target, at)
}

/** 그 패턴 CSS에서 선택자가 정확히 같은 규칙들의 선언을 모은다 */
const declarationsOf = ({ file, selector }: { file: string; selector: string }) =>
  [...readFileSync(resolve(__dirname, '../../../skills/suta/patterns', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(',').some((part) => part.trim() === selector))
    .map(([, , body]) => body.replace(/\s+/g, ' ').trim())
    .join(' ')

const releaseBody = () => {
  document.body.style.overflow = ''
  document.body.style.paddingRight = ''
}

describe.each([
  { name: 'BottomSheet', Panel: BottomSheet, backdrop: '.sheet-backdrop', panel: '.bottom-sheet', file: 'bottom-sheet/assets/bottom-sheet.css' },
  { name: 'Drawer', Panel: Drawer, backdrop: '.drawer-backdrop', panel: '.drawer', file: 'hamburger-menu/assets/hamburger-menu.css' },
])('$name — 닫는 순간의 누름', ({ Panel, backdrop, panel, file }) => {
  const behind = vi.fn()
  const added = vi.fn()
  const Harness = ({ unmountOnClose = false }: { unmountOnClose?: boolean }) => {
    const [open, setOpen] = useState(true)
    return (
      <>
        <button type="button" onClick={behind}>
          뒤 버튼
        </button>
        <button type="button" onClick={() => setOpen(true)}>
          다시 열기
        </button>
        {(open || !unmountOnClose) && (
          <Panel open={open} onClose={() => setOpen(false)} label="주문 옵션">
            <button
              type="button"
              onClick={() => {
                added()
                setOpen(false)
              }}
            >
              담기
            </button>
          </Panel>
        )}
      </>
    )
  }

  beforeEach(() => {
    vi.useFakeTimers()
    behind.mockClear()
    added.mockClear()
  })
  afterEach(() => {
    vi.runAllTimers()
    vi.useRealTimers()
    releaseBody()
  })

  it('닫는 버튼을 두 번 눌러도 한 번만 실행되고 뒤 버튼은 눌리지 않는다', () => {
    render(<Harness />)
    const add = screen.getByText('담기')
    press({ target: add, x: 200, y: 600 })
    press({ target: add, x: 200, y: 600 }) // 동작 줄이기 — 제자리에서 옅어지는 창에 떨어진다
    press({ target: screen.getByText('뒤 버튼'), x: 200, y: 600 }) // 창이 비켜난 자리에 떨어진다
    expect(added).toHaveBeenCalledTimes(1)
    expect(behind).not.toHaveBeenCalled()
  })

  it('배경막을 두 번 눌러도 뒤 버튼은 눌리지 않는다', () => {
    const { container } = render(<Harness />)
    press({ target: container.querySelector(backdrop)!, x: 200, y: 100 })
    press({ target: screen.getByText('뒤 버튼'), x: 200, y: 100 })
    expect(behind).not.toHaveBeenCalled()
  })

  it('닫으면서 창을 지우는 화면(조건부로 그리기)에서도 같다', () => {
    render(<Harness unmountOnClose />)
    press({ target: screen.getByText('담기'), x: 200, y: 600 })
    press({ target: screen.getByText('뒤 버튼'), x: 200, y: 600 })
    expect(behind).not.toHaveBeenCalled()
  })

  it('닫자마자 다른 자리를 누르면 바로 받는다 — 다시 여는 버튼도', () => {
    const { container } = render(<Harness />)
    press({ target: screen.getByText('담기'), x: 200, y: 600 })
    press({ target: screen.getByText('뒤 버튼'), x: 40, y: 80 })
    expect(behind).toHaveBeenCalledTimes(1)
    press({ target: screen.getByText('다시 열기'), x: 300, y: 80 })
    expect(container.querySelector(panel)).toHaveAttribute('data-open', 'true')
  })

  it('닫히는 창은 누름을 받지 않는다 — 사라지는 창의 다른 버튼이 실행되지 않고 뒤 화면이 받는다', () => {
    expect(declarationsOf({ file, selector: panel })).toMatch(/pointer-events: none;/)
    expect(declarationsOf({ file, selector: `${panel}[data-open='true']` })).toMatch(/pointer-events: auto;/)
  })
})

const withRect = ({ el, left, top }: { el: HTMLElement; left: number; top: number }) => {
  el.getBoundingClientRect = () => new DOMRect(left, top, 120, 80)
  return el
}

describe('openZoom — 닫는 순간의 누름', () => {
  const thumbs: HTMLButtonElement[] = []
  const ghosts = () => document.querySelectorAll('.zoom-ghost')
  const backdrop = () => document.querySelector<HTMLElement>('.zoom-backdrop')!

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    thumbs.push(...[100, 300].map((left) => withRect({ el: document.createElement('button'), left, top: 500 }) as HTMLButtonElement))
    document.body.append(...thumbs)
    thumbs[0].focus()
  })
  afterEach(() => {
    vi.advanceTimersByTime(2000)
    document.querySelectorAll('.zoom-backdrop, .zoom-ghost').forEach((el) => el.remove())
    thumbs.splice(0).forEach((thumb) => thumb.remove())
    releaseBody()
    vi.useRealTimers()
  })
  const openFirst = (options = {}) => {
    const close = openZoom({ source: thumbs[0], ...options })
    vi.advanceTimersByTime(50)
    return close
  }

  it('닫히기 시작하면 백드롭이 누름을 뒤 화면으로 넘긴다', () => {
    const close = openFirst()
    expect(backdrop().style.pointerEvents).toBe('')
    close()
    expect(backdrop().style.pointerEvents).toBe('none')
  })

  it('두 번 누른 사람의 두 번째 누름은 뒤 화면에 닿지 않고, 다른 자리는 바로 받는다', () => {
    const got = vi.fn()
    thumbs[1].addEventListener('click', got)
    openFirst()
    press({ target: backdrop(), x: 340, y: 540 })
    press({ target: thumbs[1], x: 340, y: 540 })
    expect(got).not.toHaveBeenCalled()
    press({ target: thumbs[1], x: 400, y: 570 })
    expect(got).toHaveBeenCalledTimes(1)
  })

  it('닫히는 동안 다른 썸네일을 누르면 남은 움직임을 건너뛰고 그 썸네일을 연다', () => {
    const onClose = vi.fn()
    const close = openFirst({ onClose })
    close()
    thumbs[1].focus()
    const closeSecond = openZoom({ source: thumbs[1] })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ghosts()).toHaveLength(1)
    expect((ghosts()[0] as HTMLElement).style.left).toBe('300px')
    expect(document.activeElement).toBe(backdrop())
    // 첫 확대본의 늦은 정리가 새 확대본을 지우거나 잠금을 풀지 않는다
    vi.advanceTimersByTime(2000)
    expect(ghosts()).toHaveLength(1)
    expect(document.body.style.overflow).toBe('hidden')
    closeSecond()
    vi.advanceTimersByTime(2000)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(thumbs[1])
  })

  it('닫히던 확대본의 onClose가 스스로 다음 사진을 열어도 확대본은 한 장이다', () => {
    let next: (() => void) | undefined
    openFirst({ onClose: () => (next = openZoom({ source: thumbs[1] })) })()
    expect(openZoom({ source: thumbs[0] })).toBe(next)
    expect(ghosts()).toHaveLength(1)
    next?.()
  })

  it('닫히는 동안 뒤 입력칸을 누르면 포커스를 되뺏지 않고, Tab도 막지 않는다', () => {
    const field = document.createElement('input')
    document.body.append(field)
    openFirst()()
    expect(document.activeElement).toBe(thumbs[0]) // 포커스는 닫히기 시작할 때 돌아온다
    field.focus()
    expect(fireEvent.keyDown(field, { key: 'Tab' })).toBe(true)
    vi.advanceTimersByTime(2000)
    expect(document.activeElement).toBe(field)
    field.remove()
  })

  it('닫히는 동안 시트를 열었다 닫아도 페이지 스크롤이 잠긴 채 남지 않는다', () => {
    openFirst()()
    const sheet = (open: boolean) => (
      <BottomSheet open={open} onClose={() => {}} label="옵션">
        <button type="button">담기</button>
      </BottomSheet>
    )
    const { rerender } = render(sheet(true))
    vi.advanceTimersByTime(2000) // 확대본이 다 닫힌다 — 열려 있는 시트의 잠금은 풀지 않는다
    expect(document.body.style.overflow).toBe('hidden')
    rerender(sheet(false))
    expect(document.body.style.overflow).toBe('')
  })

  it('닫히는 동안 뒤 화면이 스크롤되면 확대본이 움직인 썸네일을 따라간다', () => {
    openFirst()()
    const ghost = ghosts()[0] as HTMLElement
    withRect({ el: thumbs[0], left: 100, top: 380 })
    fireEvent.scroll(window)
    expect(ghost.style.top).toBe('380px')
  })
})

describe('swipe-dismiss-viewer — 닫는 순간의 누름', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.matchMedia = vi.fn().mockReturnValue({ matches: false })
  })
  afterEach(() => {
    vi.runAllTimers()
    vi.useRealTimers()
  })

  const Gallery = ({ onPress }: { onPress?: () => void }) => {
    const [opened, setOpened] = useState<{ id: string; turn: number } | null>({ id: 'a', turn: 0 })
    const thumb = useRef<HTMLImageElement>(null)
    return (
      <>
        <button type="button" onClick={onPress}>
          뒤 버튼
        </button>
        <input aria-label="뒤 입력" />
        <button type="button" onClick={() => setOpened({ id: 'a', turn: (opened?.turn ?? 0) + 1 })}>
          썸네일
        </button>
        {opened && <SwipeDismissViewer key={opened.turn} src="a.jpg" alt="들깨칼국수" returnTo={thumb} onClose={() => setOpened(null)} />}
      </>
    )
  }
  const viewer = () => document.querySelector<HTMLElement>('.viewer')

  it('닫히기 시작하면 뷰어가 누름을 뒤 화면으로 넘긴다', () => {
    render(<Gallery />)
    expect(viewer()!.style.pointerEvents).toBe('')
    fireEvent.click(screen.getByLabelText('닫기'))
    expect(viewer()!.style.pointerEvents).toBe('none')
  })

  it('닫기 버튼을 두 번 눌러도 뒤 버튼은 눌리지 않고, 다른 자리는 바로 받는다', () => {
    const onPress = vi.fn()
    render(<Gallery onPress={onPress} />)
    press({ target: screen.getByLabelText('닫기'), x: 360, y: 34 })
    press({ target: screen.getByText('뒤 버튼'), x: 360, y: 34 })
    expect(onPress).not.toHaveBeenCalled()
    press({ target: screen.getByText('뒤 버튼'), x: 100, y: 400 })
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('닫히는 동안 뒤 입력칸을 누르면 닫힌 뒤에도 포커스를 되뺏지 않는다', () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    render(<Gallery />)
    fireEvent.click(screen.getByLabelText('닫기'))
    expect(document.activeElement).toBe(opener) // 포커스는 닫히기 시작할 때 돌아온다
    screen.getByLabelText('뒤 입력').focus()
    act(() => vi.advanceTimersByTime(3000))
    expect(viewer()).toBeNull()
    expect(document.activeElement).toBe(screen.getByLabelText('뒤 입력'))
    opener.remove()
  })

  it('닫히는 동안 썸네일을 다시 누르면 새로 열리고, 먼저 닫히던 것이 새 뷰어를 닫지 않는다', () => {
    render(<Gallery />)
    fireEvent.click(screen.getByLabelText('닫기'))
    act(() => vi.advanceTimersByTime(100))
    fireEvent.click(screen.getByText('썸네일'))
    act(() => vi.advanceTimersByTime(3000))
    expect(viewer()).not.toBeNull()
    expect(viewer()!.style.pointerEvents).toBe('')
  })

  it('닫히는 동안 뒤 화면이 스크롤되면 사진이 썸네일을 따라간다', () => {
    const root = document.createElement('div')
    const image = document.createElement('img')
    const thumb = document.createElement('img')
    root.append(image)
    document.body.append(root, thumb)
    let scrolled = 0
    thumb.getBoundingClientRect = () => new DOMRect(0, 200 - scrolled, 100, 100)
    image.getBoundingClientRect = () => new DOMRect(100, 200, 400, 400)
    const controller = createSwipeDismiss({ viewer: root, image, returnTo: () => thumb, onDismiss: () => {} })
    controller.close()
    vi.advanceTimersByTime(100)
    scrolled = 120
    vi.advanceTimersByTime(3000)
    expect(controller.frame.x).toBeCloseTo(-250)
    expect(controller.frame.y).toBeCloseTo(-150 - 120)
    controller.destroy()
    root.remove()
    thumb.remove()
  })
})
