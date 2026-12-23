import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createSwipeDelete } from '@skills/swipe-to-delete/assets/createSwipeDelete'
import { SwipeToDelete } from '@skills/swipe-to-delete/assets/SwipeToDelete'

// 실무 에지 케이스 — 얌전한 조작에서는 멀쩡하지만 거친 조작·운영 데이터에서 무너진 것들.
// 브라우저(Chromium)에서 먼저 재현한 뒤 여기서 지킨다. 재현 수치는 작업 기록에 있다.

const pointer = ({ el, type, x, y = 0 }: { el: HTMLElement; type: string; x: number; y?: number }) => {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 }))
}

describe('createSwipeDelete — 멈췄다 놓기와 정착 도중 다시 잡기', () => {
  let content: HTMLElement
  let swipedOut: number
  let openChanges: boolean[]
  const cleanups: Array<() => void> = []

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'performance'] })
    content = document.createElement('div')
    document.body.appendChild(content)
    swipedOut = 0
    openChanges = []
  })
  afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup())
    vi.useRealTimers()
    vi.restoreAllMocks()
    content.remove()
  })

  const register = () => {
    const controller = createSwipeDelete({
      content,
      actionWidth: 88,
      onOpenChange: (open) => openChanges.push(open),
      onSwipeOut: () => (swipedOut += 1),
    })
    cleanups.push(controller.destroy)
    return controller
  }

  /** 빠르게 끈다 — 20ms마다 한 점, 놓기 직전 속도가 튕김 임계를 넘는다 */
  const fastDrag = ({ from, to }: { from: number; to: number }) => {
    pointer({ el: content, type: 'pointerdown', x: from })
    vi.advanceTimersByTime(10)
    pointer({ el: content, type: 'pointermove', x: from + (to - from) / 8 })
    vi.advanceTimersByTime(10)
    pointer({ el: content, type: 'pointermove', x: to })
  }

  // 손을 멈추면 이동 이벤트가 오지 않는다. 마지막 이동의 속도를 그대로 쓰면 1초를 쉬었다 놓아도 "세게 튕김"으로 읽혀 행이 지워진다
  it('빠르게 민 뒤 멈췄다 놓으면 튕김으로 읽지 않는다 — 지우지 않고 거리(절반 이상)로 연다', () => {
    register()
    fastDrag({ from: 200, to: 120 }) // 80px, 놓기 직전 7px/ms
    vi.advanceTimersByTime(1000)
    pointer({ el: content, type: 'pointerup', x: 120 })
    expect(swipedOut).toBe(0)
    expect(content.style.transform).toBe('translateX(-88px)')
    expect(openChanges).toEqual([true])
  })

  it('절반에 못 미치게 빠르게 민 뒤 멈췄다 놓으면 닫힌다', () => {
    register()
    fastDrag({ from: 200, to: 170 }) // 30px < 44px
    vi.advanceTimersByTime(800)
    pointer({ el: content, type: 'pointerup', x: 170 })
    expect(content.style.transform).toBe('')
    expect(openChanges).toEqual([])
  })

  it('열린 행을 닫는 쪽으로 조금 빠르게 끈 뒤 멈췄다 놓으면 열린 채로 남는다', () => {
    const controller = register()
    controller.open()
    fastDrag({ from: 100, to: 120 }) // -88 + 20 = -68, 절반 이상 열려 있다
    vi.advanceTimersByTime(800)
    pointer({ el: content, type: 'pointerup', x: 120 })
    expect(content.style.transform).toBe('translateX(-88px)')
    expect(openChanges).toEqual([true])
  })

  describe('정착 전이 도중 다시 잡기', () => {
    /** 브라우저는 전이 도중의 transform을 행렬로 돌려준다 — jsdom은 배치를 계산하지 않으므로 보이는 자리를 직접 준다 */
    const seeAt = (x: number) => {
      const original = window.getComputedStyle.bind(window)
      vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
        const style = original(el, pseudo)
        if (el !== content) return style
        return new Proxy(style, {
          get: (target, key) => (key === 'transform' ? `matrix(1, 0, 0, 1, ${x}, 0)` : Reflect.get(target, key)),
        })
      })
    }

    it('열림으로 정착하는 도중에 다시 끌면 쉬는 자리(-88)가 아니라 보이는 자리에서 이어진다', () => {
      const controller = register()
      controller.open() // 쉬는 자리 -88, 화면은 아직 -120을 지나는 중
      seeAt(-120)
      pointer({ el: content, type: 'pointerdown', x: 200 })
      pointer({ el: content, type: 'pointermove', x: 192 }) // 끌기로 판정되는 순간 — 행은 보이던 자리에 그대로 있다(-96으로 튀지 않는다)
      expect(content.style.transition).toBe('none')
      expect(content.style.transform).toBe('translateX(-120px)')
      pointer({ el: content, type: 'pointermove', x: 180 }) // 그 뒤로는 손가락이 움직인 만큼(12px)
      expect(content.style.transform).toBe('translateX(-132px)')
    })

    it('그렇게 잡은 끌기가 끊기면(pointercancel) 잡은 자리가 아니라 열림 자리로 돌아간다', () => {
      const controller = register()
      controller.open()
      seeAt(-120)
      pointer({ el: content, type: 'pointerdown', x: 200 })
      pointer({ el: content, type: 'pointermove', x: 192 })
      pointer({ el: content, type: 'pointercancel', x: 192 })
      expect(content.style.transition).toBe('')
      expect(content.style.transform).toBe('translateX(-88px)')
    })

    it('쉬고 있는 행은 지금처럼 손가락이 움직인 만큼 따라온다', () => {
      const controller = register()
      controller.open()
      seeAt(-88)
      pointer({ el: content, type: 'pointerdown', x: 200 })
      pointer({ el: content, type: 'pointermove', x: 190 })
      expect(content.style.transform).toBe('translateX(-98px)')
    })
  })
})

describe('SwipeToDelete — 다시 그려지는 도중의 상태', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const contentOf = (container: HTMLElement) => container.querySelector<HTMLElement>('.swipe-content')!
  const itemOf = (container: HTMLElement) => container.querySelector<HTMLElement>('.swipe-item')!

  // 폭이나 액션 수가 바뀌면 래퍼가 코어를 새로 만든다. 새 코어가 닫힌 줄 알면 화면은 옛 폭으로 열려 있는데 내용을 눌러도 닫히지 않는다
  it('열린 채 actionWidth가 바뀌면 새 폭으로 열린 채 남고, 내용을 누르면 닫힌다', () => {
    const { container, rerender } = render(
      <SwipeToDelete onDelete={() => {}} actionWidth={88}>
        <div>멸치국수</div>
      </SwipeToDelete>,
    )
    fireEvent.focus(screen.getByRole('button', { name: '삭제' }))
    expect(contentOf(container).style.transform).toBe('translateX(-88px)')

    rerender(
      <SwipeToDelete onDelete={() => {}} actionWidth={120}>
        <div>멸치국수</div>
      </SwipeToDelete>,
    )
    expect(itemOf(container)).toHaveAttribute('data-open', 'true')
    expect(contentOf(container).style.transform).toBe('translateX(-120px)')

    const row = screen.getByText('멸치국수')
    act(() => {
      pointer({ el: row, type: 'pointerdown', x: 40 })
      pointer({ el: row, type: 'pointerup', x: 40 })
    })
    expect(itemOf(container)).toHaveAttribute('data-open', 'false')
    expect(contentOf(container).style.transform).toBe('')
  })

  it('지우는 중에 코어가 다시 만들어진 뒤 삭제 버튼을 또 눌러도 onDelete는 한 번만 불린다', () => {
    const onDelete = vi.fn()
    const { container, rerender } = render(
      <SwipeToDelete onDelete={onDelete} actionWidth={88}>
        <div>비빔국수</div>
      </SwipeToDelete>,
    )
    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    rerender(
      <SwipeToDelete onDelete={onDelete} actionWidth={120}>
        <div>비빔국수</div>
      </SwipeToDelete>,
    )
    // 지우는 중인 행은 새 코어에서도 빠진 자리에 있다 — 다시 끌려 나오지 않는다
    expect(contentOf(container).style.transform).toBe('translateX(-100%)')
    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  // 문서의 약속: 접히는 중에 화면이 바뀌어도 삭제는 취소되지 않는다
  it('접히는 중에 행이 언마운트돼도 onDelete가 한 번 불린다', () => {
    const onDelete = vi.fn()
    const { unmount } = render(
      <SwipeToDelete onDelete={onDelete}>
        <div>들깨칼국수</div>
      </SwipeToDelete>,
    )
    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    unmount()
    expect(onDelete).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  // 동작 줄이기에서는 접힘 전이가 없어 transitionend가 오지 않는다
  it('접힘 전이 시간이 0이면 transitionend·폴백 타이머를 기다리지 않고 바로 onDelete를 부른다', () => {
    const onDelete = vi.fn()
    const { container } = render(
      <SwipeToDelete onDelete={onDelete}>
        <div>손만두</div>
      </SwipeToDelete>,
    )
    itemOf(container).style.transitionDuration = '0s, 0s'
    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    expect(onDelete).toHaveBeenCalledTimes(1)
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(onDelete).toHaveBeenCalledTimes(1)
  })
})

describe('swipe-to-delete.css — 운영 데이터와 키보드에서 행이 틀어지지 않게', () => {
  // 실행 위치(저장소 루트·demo)에 기대지 않게 이 파일의 자리에서 찾는다
  const css = readFileSync(
    resolve(import.meta.dirname, '../../../skills/suta/patterns/swipe-to-delete/assets/swipe-to-delete.css'),
    'utf8',
  )
  const block = (selector: string) => css.match(new RegExp(`\\n${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`))?.[1] ?? ''

  // overflow: hidden은 스크롤 컨테이너다. Tab으로 행 밖의 삭제 버튼에 포커스가 가면 브라우저가 행을 옆으로 스크롤해
  // 내용이 두 번 밀리고(390px에서 -286px), 포커스가 떠나도 스크롤(198px)이 남는다
  it('.swipe-item은 스크롤되지 않게 자른다(overflow: clip, 옛 브라우저는 hidden)', () => {
    const declarations = [...block('.swipe-item').matchAll(/(?:^|;|\n)\s*overflow:\s*([^;]+);/g)].map((match) => match[1].trim())
    expect(declarations).toEqual(['hidden', 'clip'])
  })

  // 격자 칸의 최소 폭은 내용이다. 공백 없는 긴 글자가 내용을 행보다 넓히면 액션(내용의 끝 바깥)이 행 밖으로 밀려 열어도 보이지 않는다
  it('.swipe-content는 행보다 넓어지지 않는다(min-width: 0)', () => {
    expect(block('.swipe-content')).toMatch(/min-width:\s*0;/)
  })

  // 한 낱말로 된 긴 문구는 꺾일 곳이 없어 버튼 양옆으로 잘린다
  it('.swipe-action의 긴 한 낱말 문구는 버튼 폭 안에서 꺾인다(overflow-wrap: anywhere)', () => {
    expect(block('.swipe-action')).toMatch(/overflow-wrap:\s*anywhere;/)
  })
})
