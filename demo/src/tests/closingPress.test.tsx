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

  it('시트 안에서 열었으면 Esc 한 번에 확대본만 닫히고, 시트까지 닫은 뒤 스크롤 잠금이 풀린다', () => {
    const onSheetClose = vi.fn()
    const sheet = (open: boolean) => (
      <BottomSheet open={open} onClose={onSheetClose} label="후기">
        <button type="button">사진 크게 보기</button>
      </BottomSheet>
    )
    const { rerender } = render(sheet(true))
    openFirst()
    fireEvent.keyDown(backdrop(), { key: 'Escape' })
    vi.advanceTimersByTime(2000)
    expect(ghosts()).toHaveLength(0)
    expect(onSheetClose).not.toHaveBeenCalled()
    rerender(sheet(false))
    expect(document.body.style.overflow).toBe('')
  })

  it('썸네일을 연 Enter를 누르고 있어도 자동 반복이 백드롭을 눌러 닫지 않는다', () => {
    openFirst()
    expect(fireEvent.keyDown(backdrop(), { key: 'Enter', repeat: true })).toBe(false)
    expect(fireEvent.keyDown(backdrop(), { key: 'Enter' })).toBe(true)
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
  /** 사진을 누르면 브라우저가 포커스를 받을 수 있는 가장 가까운 조상으로 옮긴다 — jsdom은 하지 않으므로 흉내 낸다 */
  const pressPhoto = () => {
    const parent = document.querySelector('.viewer-image')!.closest<HTMLElement>('button, a[href], input, [tabindex]')
    if (parent) parent.focus()
    else (document.activeElement as HTMLElement).blur()
  }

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

  it.each([
    { when: '열자마자', touch: () => {} },
    { when: '사진을 누른 뒤에도', touch: () => pressPhoto() },
    { when: '사진을 누르고 Tab을 누른 뒤에도', touch: () => (pressPhoto(), fireEvent.keyDown(document.activeElement!, { key: 'Tab' })) },
    { when: 'Tab을 누른 뒤에도', touch: () => fireEvent.keyDown(document.activeElement!, { key: 'Tab' }) },
  ])('시트 안에서 열었으면 $when Esc 한 번에 뷰어만 닫히고, 다음 Esc는 시트가 받는다', ({ touch }) => {
    const onSheetClose = vi.fn()
    render(
      <BottomSheet open onClose={onSheetClose} label="후기">
        <Gallery />
      </BottomSheet>,
    )
    const pressEscape = () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    touch()
    pressEscape()
    expect(viewer()!.style.pointerEvents).toBe('none')
    expect(onSheetClose).not.toHaveBeenCalled()
    pressEscape() // 뷰어가 아직 닫히는 중이다
    expect(onSheetClose).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(3000))
    expect(viewer()).toBeNull()
  })

  /** 뷰어나 확대본 위에 뜬 창 — 자기 Esc는 스스로 처리한다(<dialog>는 브라우저가 닫는다) */
  const overlay = (html: string) => {
    const box = document.createElement('div')
    box.innerHTML = html
    document.body.append(box)
    box.querySelector('button')!.focus()
    return box
  }

  it('뷰어 위에 뜬 모달에서 누른 Esc는 모달 몫이다 — 아래의 뷰어를 닫지도, 키를 막지도 않는다', () => {
    render(<Gallery />)
    const box = overlay('<dialog open><button>계속 보기</button></dialog>')
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Escape' })).toBe(true)
    expect(viewer()!.style.pointerEvents).toBe('')
    box.remove()
  })

  // 모달 아래에 깔리거나(inert) 닫힌 모달 안에 숨은 요소는 focus()를 불러도 포커스를 받지 못한다 — jsdom은 받으므로 흉내 낸다
  const makeUnfocusable = (el: HTMLElement) => {
    el.focus = () => {}
    ;(document.activeElement as HTMLElement).blur()
  }

  it('가려져서 포커스를 되찾을 수 없는 뷰어는 Esc도 Tab도 쓰지 않는다 — 위에 뜬 모달이나 페이지의 키다', () => {
    render(<Gallery />)
    makeUnfocusable(viewer()!.querySelector('button')!)
    expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(true)
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true)
    expect(viewer()!.style.pointerEvents).toBe('')
  })

  it('가려져서 포커스를 되찾을 수 없는 확대본도 Esc와 Tab을 쓰지 않고, 되찾을 수 있으면 확대본이 받는다', () => {
    const thumb = withRect({ el: document.createElement('button'), left: 100, top: 500 })
    document.body.append(thumb)
    openZoom({ source: thumb })
    const backdrop = document.querySelector<HTMLElement>('.zoom-backdrop')!
    makeUnfocusable(backdrop)
    expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(true)
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true)
    expect(backdrop.style.pointerEvents).toBe('')
    delete (backdrop as { focus?: unknown }).focus // 위에 뜬 창이 닫혔다
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(false)
    expect(backdrop.style.pointerEvents).toBe('none')
    act(() => vi.advanceTimersByTime(2000))
    thumb.remove()
  })

  it('뷰어 안에 더한 메뉴가 쓴 Esc로는 뷰어를 닫지 않는다', () => {
    render(<Gallery />)
    const menu = document.createElement('button')
    menu.addEventListener('keydown', (event) => event.preventDefault())
    viewer()!.append(menu)
    menu.focus()
    fireEvent.keyDown(menu, { key: 'Escape' })
    expect(viewer()!.style.pointerEvents).toBe('')
  })

  it('확대본 위에 뜬 모달에서 누른 Esc와 Tab은 모달 몫이다', () => {
    const thumb = withRect({ el: document.createElement('button'), left: 100, top: 500 })
    document.body.append(thumb)
    const close = openZoom({ source: thumb })
    const box = overlay('<dialog open><button>계속 보기</button></dialog>')
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Tab' })).toBe(true)
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Escape' })).toBe(true)
    expect(document.querySelector<HTMLElement>('.zoom-backdrop')!.style.pointerEvents).toBe('')
    close()
    act(() => vi.advanceTimersByTime(2000))
    box.remove()
    thumb.remove()
  })

  it('Tab을 눌러도 포커스가 시트의 첫 버튼으로 가지 않고 닫기 버튼에 머문다', () => {
    render(
      <BottomSheet open onClose={() => {}} label="후기">
        <Gallery />
      </BottomSheet>,
    )
    expect(document.activeElement).toBe(screen.getByLabelText('닫기'))
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(document.activeElement).toBe(screen.getByLabelText('닫기'))
  })

  it('썸네일을 연 Enter를 누르고 있어도 자동 반복이 닫기 버튼을 누르지 않는다', () => {
    render(<Gallery />)
    expect(fireEvent.keyDown(screen.getByLabelText('닫기'), { key: 'Enter', repeat: true })).toBe(false)
    expect(fireEvent.keyDown(screen.getByLabelText('닫기'), { key: 'Enter' })).toBe(true)
  })

  /** 순수 JS로 쓸 때 — 페이지에 하나 둔 뷰어 요소 */
  const plainViewer = () => {
    const root = document.createElement('div')
    const image = document.createElement('img')
    root.append(image)
    document.body.append(root)
    const onDismiss = vi.fn()
    const open = () => {
      const controller = createSwipeDismiss({ viewer: root, image, onDismiss })
      controller.open()
      act(() => vi.advanceTimersByTime(3000))
      return controller
    }
    return { root, onDismiss, open }
  }
  const drag = ({ target, type, y }: { target: Element; type: string; y: number }) =>
    fireEvent(target, new MouseEvent(type, { clientX: 200, clientY: y, bubbles: true, cancelable: true }))

  it('사진을 튕겨 닫은 손가락의 click은 뒤 화면을 누르지 않고, 끌지 않고 누른 click은 그대로 둔다', () => {
    const behind = vi.fn()
    window.addEventListener('click', behind)
    const { root, onDismiss, open } = plainViewer()
    const controller = open()
    const click = () => fireEvent.click(document.body, { detail: 1, clientX: 200, clientY: 470 })
    drag({ target: root, type: 'pointerdown', y: 300 })
    drag({ target: root, type: 'pointerup', y: 300 })
    click()
    expect(behind).toHaveBeenCalledTimes(1)
    drag({ target: root, type: 'pointerdown', y: 300 })
    drag({ target: root, type: 'pointermove', y: 470 })
    drag({ target: root, type: 'pointerup', y: 470 })
    click()
    expect(behind).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(3000))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    controller.destroy()
    window.removeEventListener('click', behind)
    root.remove()
  })

  it('같은 요소를 다시 열어도 누름을 받는다', () => {
    const { root, onDismiss, open } = plainViewer()
    const first = open()
    first.close()
    act(() => vi.advanceTimersByTime(3000))
    first.destroy()
    const second = open()
    expect(root.style.pointerEvents).toBe('')
    second.close()
    act(() => vi.advanceTimersByTime(3000))
    expect(onDismiss).toHaveBeenCalledTimes(2)
    // 컨트롤러를 두고 다시 열어도 같다
    second.open()
    expect(root.style.pointerEvents).toBe('')
    second.close()
    act(() => vi.advanceTimersByTime(3000))
    expect(onDismiss).toHaveBeenCalledTimes(3)
    second.destroy()
    root.remove()
  })

  it('끄는 중에 Esc로 닫고 손을 떼도 닫히던 움직임이 이어지고, 그 손가락의 click은 뒤 화면을 누르지 않는다', () => {
    const behind = vi.fn()
    window.addEventListener('click', behind)
    const { root, onDismiss, open } = plainViewer()
    const controller = open()
    drag({ target: root, type: 'pointerdown', y: 300 })
    drag({ target: root, type: 'pointermove', y: 340 })
    controller.close()
    act(() => vi.advanceTimersByTime(50))
    drag({ target: root, type: 'pointermove', y: 345 })
    drag({ target: root, type: 'pointerup', y: 345 })
    fireEvent.click(document.body, { detail: 1, clientX: 200, clientY: 345 })
    expect(behind).not.toHaveBeenCalled()
    window.removeEventListener('click', behind)
    act(() => vi.advanceTimersByTime(3000))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    controller.destroy()
    root.remove()
  })

  it('손이 붙은 채 닫혔다가 다시 열린 뒤 손을 떼도 새로 연 창이 닫히지 않는다', () => {
    const { root, onDismiss, open } = plainViewer()
    const controller = open()
    drag({ target: root, type: 'pointerdown', y: 300 })
    drag({ target: root, type: 'pointermove', y: 340 })
    controller.close()
    act(() => vi.advanceTimersByTime(50))
    controller.open()
    drag({ target: root, type: 'pointerup', y: 340 })
    act(() => vi.advanceTimersByTime(3000))
    expect(onDismiss).not.toHaveBeenCalled()
    expect(root.style.pointerEvents).toBe('')
    controller.destroy()
    root.remove()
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
