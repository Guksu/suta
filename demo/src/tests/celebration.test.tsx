import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Celebration } from '@skills/celebration/assets/Celebration'

// jsdom은 showModal/close를 구현하지 않는다 — open 속성만 흉내 낸다
const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
})
const close = vi.fn(function (this: HTMLDialogElement) {
  this.removeAttribute('open')
})

const mockReducedMotion = (reduce: boolean) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

const dialogEl = () => document.querySelector('dialog')!

describe('Celebration — 지금 화면 위에 한 번 뜨는 축하', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = close
  })
  beforeEach(() => {
    showModal.mockClear()
    close.mockClear()
    mockReducedMotion(false)
  })

  it('열리면 showModal()로 띄우고, 제목이 대화상자 이름·보상과 설명이 설명이 된다', () => {
    render(<Celebration open onClose={() => {}} title="오늘 목표 달성!" reward="+100P" description="8,000걸음을 걸었어요" />)
    expect(showModal).toHaveBeenCalledTimes(1)
    const dialog = dialogEl()
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe('오늘 목표 달성!')
    const described = document.getElementById(dialog.getAttribute('aria-describedby')!)?.textContent ?? ''
    expect(described).toContain('+100P')
    expect(described).toContain('8,000걸음을 걸었어요')
  })

  it('버튼은 하나이고 열리면 그 버튼에 포커스가 간다 — 기본 이름은 확인, 누르면 onAction(없으면 onClose)', () => {
    const onClose = vi.fn()
    const onAction = vi.fn()
    const view = render(<Celebration open onClose={onClose} title="배지를 얻었어요" />)
    const button = screen.getByRole('button', { name: '확인' })
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(document.activeElement).toBe(button)
    fireEvent.click(button)
    expect(onClose).toHaveBeenCalledTimes(1)
    view.rerender(<Celebration open onClose={onClose} onAction={onAction} actionLabel="쿠폰 받기" title="배지를 얻었어요" />)
    fireEvent.click(screen.getByRole('button', { name: '쿠폰 받기' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Esc(cancel)는 브라우저가 바로 닫지 않게 막고 onClose를 부른다', () => {
    const onClose = vi.fn()
    render(<Celebration open onClose={onClose} title="레벨 업" />)
    const event = new Event('cancel', { cancelable: true })
    dialogEl().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('조각은 열릴 때 그린다(장식이라 낭독하지 않는다) — 동작 줄이기면 날아가지 않고 제자리에 놓인다', () => {
    const view = render(<Celebration open onClose={() => {}} title="레벨 업" pieces={12} />)
    expect(document.querySelectorAll('.celebration-piece')).toHaveLength(12)
    const burst = document.querySelector('.celebration-burst')
    expect(burst?.getAttribute('aria-hidden')).toBe('true')
    expect(burst?.getAttribute('data-motion')).toBe('burst')
    view.unmount()
    mockReducedMotion(true)
    render(<Celebration open onClose={() => {}} title="레벨 업" pieces={12} />)
    expect(document.querySelectorAll('.celebration-piece')).toHaveLength(12)
    expect(document.querySelector('.celebration-burst')?.getAttribute('data-motion')).toBe('still')
  })

  it('닫혀 있으면 조각을 그리지 않는다 — 다시 열면 새로 붙어 한 번 더 터진다', () => {
    render(<Celebration open={false} onClose={() => {}} title="레벨 업" pieces={12} />)
    expect(document.querySelectorAll('.celebration-piece')).toHaveLength(0)
  })
})

type Prize = { title: string; reward: string; description: string; action: string }
const PRIZE: Prize = { title: '도장 10개를 모았어요', reward: '잔치국수 1그릇', description: '다음 주문 때 쓸 수 있어요', action: '쿠폰 받기' }

/** 받은 것(prize) 하나로 열고 닫는 부모 — 닫을 때 prize를 비워 글자도 함께 사라진다 */
const PrizeScreen = ({ onAction, onClose, refuse = false }: { onAction?: () => void; onClose?: () => void; refuse?: boolean }) => {
  const [prize, setPrize] = useState<Prize | null>(null)
  const [, redraw] = useState(0)
  const clear = () => {
    if (!refuse) setPrize(null)
  }
  return (
    <>
      <button type="button" onClick={() => setPrize(PRIZE)}>
        도장 찍기
      </button>
      <button type="button" onClick={() => redraw((n) => n + 1)}>
        다시 그리기
      </button>
      <Celebration
        open={prize !== null}
        onClose={() => {
          onClose?.()
          clear()
        }}
        onAction={() => {
          onAction?.()
          clear()
        }}
        title={prize?.title ?? ''}
        reward={prize?.reward}
        description={prize?.description}
        actionLabel={prize?.action}
      />
    </>
  )
}

const actionEl = () => document.querySelector<HTMLButtonElement>('.celebration-action')!
const piecesNow = () => [...document.querySelectorAll('.celebration-piece')]

describe('Celebration — 닫는 순간', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = close
  })
  beforeEach(() => {
    showModal.mockClear()
    close.mockClear()
    mockReducedMotion(false)
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.runAllTimers() // 걸어 둔 삼키기가 다음 테스트로 새지 않게
    vi.useRealTimers()
  })

  it('곧바로 close()한다 — 나가는 모습은 CSS가 이어 가고, 뒤 화면은 바로 눌린다', () => {
    render(<PrizeScreen />)
    fireEvent.click(screen.getByText('도장 찍기'))
    fireEvent.click(actionEl())
    expect(close).toHaveBeenCalledTimes(1)
    expect(dialogEl()).not.toHaveAttribute('open')
  })

  it('닫히는 도중 다시 열면 바로 다시 연다 — 늦게 온 앞선 close 이벤트가 방금 연 창을 닫지 않는다', () => {
    const onClose = vi.fn()
    render(<PrizeScreen onClose={onClose} />)
    fireEvent.click(screen.getByText('도장 찍기'))
    fireEvent.click(actionEl())
    fireEvent.click(screen.getByText('도장 찍기'))
    act(() => {
      dialogEl().dispatchEvent(new Event('close'))
      vi.advanceTimersByTime(1000)
    })
    expect(dialogEl()).toHaveAttribute('open')
    expect(showModal).toHaveBeenCalledTimes(2)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('닫힌 뒤에 온 버튼·Esc·바깥 누름은 받지 않는다 — 보상 하나로 onAction이 두 번 불리지 않게', () => {
    const onAction = vi.fn()
    const onClose = vi.fn()
    render(<PrizeScreen onAction={onAction} onClose={onClose} />)
    fireEvent.click(screen.getByText('도장 찍기'))
    fireEvent.click(actionEl())
    fireEvent.click(actionEl())
    const cancel = new Event('cancel', { cancelable: true })
    fireEvent(dialogEl(), cancel)
    fireEvent.click(dialogEl())
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()
    expect(cancel.defaultPrevented).toBe(true)
  })

  it('버튼을 두 번 눌러도 두 번째 누름은 뒤 화면의 버튼으로 떨어지지 않는다', () => {
    const behind = vi.fn()
    render(
      <>
        <button type="button" onClick={behind}>
          뒤 버튼
        </button>
        <PrizeScreen />
      </>,
    )
    const at = { clientX: 200, clientY: 530 }
    fireEvent.click(screen.getByText('도장 찍기'))
    fireEvent.click(actionEl(), { ...at, detail: 1 })
    screen.getByText('뒤 버튼').dispatchEvent(new MouseEvent('pointerdown', { ...at, bubbles: true, cancelable: true }))
    fireEvent.click(screen.getByText('뒤 버튼'), { ...at, detail: 2 })
    expect(behind).not.toHaveBeenCalled()
  })

  it('부모가 닫으면서 글자를 비워도 나가는 동안 마지막 모습 그대로다 — 글자·버튼 이름·조각', () => {
    render(<PrizeScreen />)
    fireEvent.click(screen.getByText('도장 찍기'))
    const shown = dialogEl().textContent
    const pieces = piecesNow()
    expect(shown).toContain('잔치국수 1그릇')
    fireEvent.click(actionEl())
    expect(dialogEl().textContent).toBe(shown)
    expect(piecesNow()).toEqual(pieces)
  })

  it('열려 있는 동안에는 바뀐 글자를 바로 보인다', () => {
    const view = render(<Celebration open onClose={() => {}} title="레벨 4" />)
    view.rerender(<Celebration open onClose={() => {}} title="레벨 5" />)
    expect(document.querySelector('.celebration-title')).toHaveTextContent('레벨 5')
  })

  it('조각은 열 때마다 새로 붙는다(한 번씩 터진다) — 열린 채 다시 그려도 새로 붙지 않는다', () => {
    render(<PrizeScreen />)
    fireEvent.click(screen.getByText('도장 찍기'))
    const first = piecesNow()
    fireEvent.click(screen.getByText('다시 그리기'))
    expect(piecesNow()[0]).toBe(first[0])
    fireEvent.click(actionEl())
    fireEvent.click(screen.getByText('도장 찍기')) // 닫히는 도중이라 창은 화면에서 사라진 적이 없다
    expect(piecesNow()).toHaveLength(first.length)
    expect(piecesNow()[0]).not.toBe(first[0])
  })
})

describe('Celebration — 브라우저가 스스로 닫을 때, 닫기 거부', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = close
  })
  beforeEach(() => {
    showModal.mockClear()
    close.mockClear()
    mockReducedMotion(false)
  })

  /** 막을 수 없는 두 번째 Esc — open 속성이 사라지고 close 이벤트가 온다 */
  const closeNatively = () => {
    act(() => {
      dialogEl().removeAttribute('open')
      dialogEl().dispatchEvent(new Event('close'))
    })
  }

  it('onClose로 알린다 — 부모의 open이 내려가 다시 열 수 있다', () => {
    const onClose = vi.fn()
    render(<PrizeScreen onClose={onClose} />)
    fireEvent.click(screen.getByText('도장 찍기'))
    closeNatively()
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('도장 찍기'))
    expect(showModal).toHaveBeenCalledTimes(2)
  })

  it('부모가 닫기를 거부하면 다시 열고 버튼에 포커스를 준다 — 조각은 다시 터지지 않는다', () => {
    const onClose = vi.fn()
    render(<PrizeScreen onClose={onClose} refuse />)
    fireEvent.click(screen.getByText('도장 찍기'))
    const first = piecesNow()[0]
    act(() => screen.getByText('도장 찍기').focus())
    closeNatively()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(dialogEl()).toHaveAttribute('open')
    expect(document.activeElement).toBe(actionEl())
    expect(piecesNow()[0]).toBe(first)
  })

  it('막을 수 없는 Esc 한 번에 onClose는 한 번이다 — 막지 못하는 cancel 뒤에 close가 이어 온다', () => {
    const onClose = vi.fn()
    render(<PrizeScreen onClose={onClose} refuse />)
    fireEvent.click(screen.getByText('도장 찍기'))
    fireEvent(dialogEl(), new Event('cancel', { cancelable: false }))
    closeNatively()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('우리가 닫아서 온 close 이벤트에는 onClose를 다시 부르지 않는다', () => {
    const onClose = vi.fn()
    render(<PrizeScreen onClose={onClose} />)
    fireEvent.click(screen.getByText('도장 찍기'))
    fireEvent.click(dialogEl()) // 바깥 누름 → onClose 1회 → 닫힘
    act(() => {
      dialogEl().dispatchEvent(new Event('close'))
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('Celebration — 여는 누름이 축하까지 넘기지 않는다', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = close
  })
  beforeEach(() => mockReducedMotion(false))

  it('여는 버튼의 Enter를 누르고 있어도(자동 반복) 축하 버튼이 눌리지 않는다 — 방향키로 글자를 굴리는 것은 막지 않는다', () => {
    render(<PrizeScreen />)
    fireEvent.click(screen.getByText('도장 찍기'))
    const keydown = (init: KeyboardEventInit) => {
      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
      actionEl().dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(keydown({ key: 'Enter', repeat: true })).toBe(true)
    expect(keydown({ key: 'Enter' })).toBe(false)
    expect(keydown({ key: 'ArrowDown', repeat: true })).toBe(false)
  })

  it('여는 버튼을 더블클릭해 두 번째가 축하 버튼 자리에 떨어져도 축하는 남는다', () => {
    const onAction = vi.fn()
    render(<PrizeScreen onAction={onAction} />)
    fireEvent.click(screen.getByText('도장 찍기'), { detail: 1 })
    fireEvent.click(actionEl(), { detail: 2 })
    expect(onAction).not.toHaveBeenCalled()
    fireEvent.click(actionEl(), { detail: 1 })
    expect(onAction).toHaveBeenCalledTimes(1)
  })
})

describe('celebration.css — 닫힘과 낮은 화면', () => {
  // 실행 위치(저장소 루트·demo)와 무관하게 이 파일 기준으로 찾는다
  const cssPath = resolve(__dirname, '../../../skills/suta/patterns/celebration/assets/celebration.css')
  const css = readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  /** 선택자가 정확히 같은 규칙들의 선언을 모은다 */
  const declarationsOf = (selector: string) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, selectors]) => selectors.split(',').some((part) => part.trim() === selector))
      .map(([, , body]) => body.replace(/\s+/g, ' ').trim())
      .join(' ')

  it('나가는 동안 창을 붙들고 제자리에 둔다 — 브라우저가 열린 모달에 주는 위치·최대 폭에 기대지 않는다', () => {
    const panel = declarationsOf('.celebration')
    expect(panel).toMatch(/display var\(--_exit\) allow-discrete/)
    expect(panel).toMatch(/overlay var\(--_exit\) allow-discrete/)
    expect(panel).toMatch(/position: fixed/)
    expect(panel).toMatch(/max-width: none/)
    expect(declarationsOf('.celebration::backdrop')).toMatch(/overlay var\(--_exit\) allow-discrete/)
    expect(css).not.toContain('data-closing')
  })

  it('여는 동안에는 display를 전이하지 않는다 — 첫 프레임이 none이면 방금 준 포커스가 body로 떨어진다', () => {
    expect(declarationsOf('.celebration[open]')).toMatch(/transition-property: opacity, transform;/)
    expect(declarationsOf('.celebration[open]::backdrop')).toMatch(/transition-property: opacity;/)
  })

  it('화면이 낮으면 글자만 스크롤하고 버튼은 아래에 붙어 있다 — 조각이 패널 밖으로 나가야 해 패널은 자르지 않는다', () => {
    expect(declarationsOf('.celebration')).toMatch(/max-height: calc\(100dvh - 32px\)/)
    expect(declarationsOf('.celebration')).not.toMatch(/overflow: (hidden|auto)/)
    expect(declarationsOf('.celebration-body')).toMatch(/overflow-y: auto/)
    expect(declarationsOf('.celebration-foot')).toMatch(/position: sticky/)
    render(<Celebration open onClose={() => {}} title="레벨 업" reward="+100P" figure="★" />)
    const body = document.querySelector('.celebration-body')!
    expect(body).toContainElement(document.querySelector('.celebration-title'))
    expect(body).toContainElement(actionEl())
    expect(body.querySelector('.celebration-burst')).toBeNull()
  })
})
