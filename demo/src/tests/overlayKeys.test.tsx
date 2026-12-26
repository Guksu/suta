import { useRef, useState, type ReactNode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { BottomSheet } from '@skills/bottom-sheet/assets/BottomSheet'
import { useCardExpand } from '@skills/card-expand/assets/useCardExpand'
import { Drawer } from '@skills/hamburger-menu/assets/HamburgerMenu'
import { Modal } from '@skills/modal-dialog/assets/Modal'

/**
 * 겹친 창의 Esc·Tab·뒤로 가기 — 위에 뜬 창의 키는 그 창 몫이고, 키 한 번에 창 하나만 닫힌다.
 * <dialog>의 Esc는 브라우저가 닫으므로, 여기서는 아래 창이 그 키를 쓰지 않는지만 본다
 */
const WINDOWS: Array<{ name: string; Window: (props: { onClose: () => void; children: ReactNode }) => ReactNode }> = [
  {
    name: 'BottomSheet',
    Window: ({ onClose, children }) => (
      <BottomSheet open onClose={onClose} label="아래 창">
        {children}
      </BottomSheet>
    ),
  },
  {
    name: 'Drawer',
    Window: ({ onClose, children }) => (
      <Drawer open onClose={onClose} label="아래 창">
        {children}
      </Drawer>
    ),
  },
]

const Confirm = () => (
  <dialog open>
    <p>이 옵션을 지울까요?</p>
    <button type="button">그대로 두기</button>
    <button type="button">지우기</button>
  </dialog>
)

const lowerWindow = () => document.querySelector<HTMLElement>('[role="dialog"][aria-label="아래 창"]')!
/** 모달에 가려진(inert) 요소는 focus()를 불러도 포커스를 받지 못한다 — jsdom은 받으므로 흉내 낸다 */
const makeInert = (el: HTMLElement) => {
  el.focus = () => {}
  ;(document.activeElement as HTMLElement).blur()
}
const pressEscape = (init: KeyboardEventInit = {}) => fireEvent.keyDown(document.activeElement!, { key: 'Escape', ...init })

describe.each(WINDOWS)('$name — 위에 뜬 창의 키', ({ Window }) => {
  const mount = (inside: boolean) => {
    const onClose = vi.fn()
    render(
      <>
        <Window onClose={onClose}>
          <button type="button">옵션 지우기</button>
          {inside && <Confirm />}
        </Window>
        {!inside && <Confirm />}
      </>,
    )
    return onClose
  }

  it.each([
    { where: '밖', inside: false },
    { where: '안', inside: true },
  ])('창 $where에 그린 모달에서 누른 Esc와 Tab은 쓰지 않는다. 모달이 닫힌 뒤의 Esc는 받는다', ({ inside }) => {
    const onClose = mount(inside)
    screen.getByText('지우기').focus()
    expect(pressEscape()).toBe(true)
    // 안에 그리면 모달의 마지막 버튼이 아래 창의 마지막 버튼이기도 하다 — 여기서 Tab을 가로채면 가려진 버튼으로 보내려다 멈춘다
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Tab' })).toBe(true)
    expect(document.activeElement).toBe(screen.getByText('지우기'))
    expect(onClose).not.toHaveBeenCalled()

    screen.getByText('옵션 지우기').focus() // 브라우저가 모달을 닫으며 여는 버튼으로 돌려보낸다
    pressEscape()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('모달에서 포커스가 풀려 body로 온 키도 가려진 창은 쓰지 않는다', () => {
    const onClose = mount(false)
    makeInert(lowerWindow())
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true)
    expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('누르고 있는 Esc(자동 반복)로는 닫지 않는다 — 위의 창을 닫은 키가 이 창까지 닫지 않게', () => {
    const onClose = mount(false)
    screen.getByText('옵션 지우기').focus()
    pressEscape({ repeat: true })
    expect(onClose).not.toHaveBeenCalled()
    pressEscape()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('닫는 데 쓴 Esc는 썼다고 표시한다 — 이 창을 연 드로어나 상세가 같은 키로 함께 닫히지 않게', () => {
    const onClose = mount(false)
    screen.getByText('옵션 지우기').focus()
    expect(pressEscape()).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('드로어에서 연 시트', () => {
  it('Esc 한 번에 시트만 닫히고, 다음 Esc에 드로어가 닫힌다', () => {
    const Screen = () => {
      const [drawer, setDrawer] = useState(true)
      const [sheet, setSheet] = useState(false)
      return (
        <>
          <Drawer open={drawer} onClose={() => setDrawer(false)} label="전체 메뉴">
            <button type="button" onClick={() => setSheet(true)}>
              지점 고르기
            </button>
          </Drawer>
          <BottomSheet open={sheet} onClose={() => setSheet(false)} label="지점">
            <button type="button">성수동</button>
          </BottomSheet>
        </>
      )
    }
    render(<Screen />)
    const isOpen = (name: string) => document.querySelector(`[aria-label="${name}"]`)!.getAttribute('data-open')
    screen.getByText('지점 고르기').focus()
    fireEvent.click(screen.getByText('지점 고르기'))
    pressEscape()
    expect([isOpen('지점'), isOpen('전체 메뉴')]).toEqual(['false', 'true'])
    expect(document.activeElement).toBe(screen.getByText('지점 고르기'))
    pressEscape()
    expect(isOpen('전체 메뉴')).toBe('false')
  })
})

describe('useCardExpand — 상세 위에 뜬 창의 키', () => {
  const Cards = ({ inside, outside }: { inside?: ReactNode; outside?: ReactNode }) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const detailRef = useRef<HTMLElement>(null)
    const { expandedId, expand } = useCardExpand({ containerRef, detailRef })
    return (
      <>
        <div ref={containerRef}>
          <button type="button" data-card-id="janchi" onClick={(event) => expand({ id: 'janchi', card: event.currentTarget })}>
            잔치국수
          </button>
          {expandedId && (
            <article ref={detailRef} role="dialog" aria-label="잔치국수 상세">
              <button type="button" className="card-expand-close">
                닫기
              </button>
              <button type="button">주문하기</button>
              {inside}
            </article>
          )}
        </div>
        {outside}
      </>
    )
  }
  const detail = () => document.querySelector<HTMLElement>('article')
  const settle = () => act(async () => {})
  const openDetail = async (props: Parameters<typeof Cards>[0] = {}) => {
    render(<Cards {...props} />)
    fireEvent.click(screen.getByText('잔치국수'))
    await settle()
  }

  it.each([
    { where: '밖', props: { outside: <Confirm /> } },
    { where: '안', props: { inside: <Confirm /> } },
  ])('상세 $where에 그린 모달에서 누른 Esc와 Tab은 쓰지 않는다. 모달이 닫힌 뒤의 Esc는 받는다', async ({ props }) => {
    await openDetail(props)
    screen.getByText('지우기').focus()
    expect(pressEscape()).toBe(true)
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Tab' })).toBe(true)
    await settle()
    expect(detail()).not.toBeNull()

    screen.getByText('주문하기').focus()
    pressEscape()
    await settle()
    expect(detail()).toBeNull()
  })

  it('모달에서 포커스가 풀려 body로 온 키도 가려진 상세는 쓰지 않는다', async () => {
    await openDetail({ outside: <Confirm /> })
    makeInert(detail()!.querySelector('button')!)
    detail()!.focus = () => {}
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true)
    expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(true)
    await settle()
    expect(detail()).not.toBeNull()
  })

  it('위에 뜬 확대본·뷰어·메뉴가 이미 쓴 Esc와 누르고 있는 Esc로는 접지 않는다', async () => {
    await openDetail()
    const used = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    used.preventDefault()
    screen.getByText('주문하기').focus()
    act(() => {
      document.activeElement!.dispatchEvent(used)
    })
    pressEscape({ repeat: true })
    await settle()
    expect(detail()).not.toBeNull()
  })

  it('상세 위 시트의 Esc는 시트만 닫는다 — 시트가 닫히며 포커스가 상세로 돌아와도 같은 키로 접지 않는다', async () => {
    const SheetOverDetail = () => {
      const [open, setOpen] = useState(false)
      return (
        <Cards
          inside={
            <button type="button" onClick={() => setOpen(true)}>
              옵션 고르기
            </button>
          }
          outside={
            <BottomSheet open={open} onClose={() => setOpen(false)} label="옵션">
              <button type="button">곱빼기</button>
            </BottomSheet>
          }
        />
      )
    }
    render(<SheetOverDetail />)
    fireEvent.click(screen.getByText('잔치국수'))
    await settle()
    screen.getByText('옵션 고르기').focus()
    fireEvent.click(screen.getByText('옵션 고르기'))
    pressEscape()
    await settle()
    expect(document.querySelector('[aria-label="옵션"]')).toHaveAttribute('data-open', 'false')
    expect(detail()).not.toBeNull()
  })
})

describe('closeOnBack — 닫기를 거부하는 부모', () => {
  /** jsdom의 뒤로 가기는 다음 작업에서 일어난다 */
  const pressBack = () =>
    act(async () => {
      history.back()
      await new Promise((resolve) => setTimeout(resolve, 40))
    })
  const page = () => (history.state as { page?: string } | null)?.page

  beforeAll(() => {
    // jsdom은 showModal/close를 구현하지 않는다
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open')
    }
  })

  it.each([
    { name: 'BottomSheet', Overlay: BottomSheet },
    { name: 'Drawer', Overlay: Drawer },
    { name: 'Modal', Overlay: Modal },
  ])('$name — 두 번째 뒤로 가기도 창이 받고, 닫은 뒤에는 한 번에 앞 화면으로 간다', async ({ Overlay }) => {
    history.pushState({ page: 'home' }, '', '#home')
    history.pushState({ page: 'list' }, '', '#list')
    const onClose = vi.fn()
    const overlay = (open: boolean) => (
      <Overlay open={open} onClose={onClose} closeOnBack>
        <button type="button">저장 중</button>
      </Overlay>
    )
    const { rerender } = render(overlay(true))
    await pressBack()
    await pressBack()
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(page()).toBe('list')

    rerender(overlay(false))
    await act(() => new Promise((resolve) => setTimeout(resolve, 40)))
    await pressBack()
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(page()).toBe('home')
  })
})
