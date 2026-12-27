import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { HeroHead } from '@skills/screen-kit/assets/ScreenKitDetail'
import { headState, watchHead } from '@skills/screen-kit/assets/stickyHead'
import { FOLD_AFTER, watchFold } from '@skills/screen-kit/assets/takeFold'

/* 내리면 답이 남는 머리와, 펼친 수량 조절이 접히는 때 — 모양은 CSS가, 언제 바뀌는지는 이 두 코어가 정한다 */

describe('headState — 머리에 선과 답이 서는 때', () => {
  it('맨 위에서는 둘 다 없다. 반올림으로 어긋난 0.5px도 맨 위로 본다', () => {
    expect(headState({ under: 0, left: 120 })).toEqual({ stuck: false, passed: false })
    expect(headState({ under: 0.5, left: 120 })).toEqual({ stuck: false, passed: false })
  })

  it('내용이 들어오면 선이 서고, 답이 적힌 줄이 다 지나가야 답이 선다', () => {
    expect(headState({ under: 40, left: 80 })).toEqual({ stuck: true, passed: false })
    expect(headState({ under: 140, left: 0 })).toEqual({ stuck: true, passed: true })
  })

  it('답이 적힌 줄이 화면에 없으면 제목을 그대로 둔다', () => {
    expect(headState({ under: 400, left: null })).toEqual({ stuck: true, passed: false })
  })
})

/** jsdom은 자리를 재지 않는다 — 요소마다 위·아래를 손으로 준다 */
const place = (element: Element, at: () => { top: number; bottom: number }) => {
  element.getBoundingClientRect = () => {
    const { top, bottom } = at()
    return { top, bottom, height: bottom - top, left: 0, right: 390, width: 390, x: 0, y: top, toJSON: () => ({}) }
  }
}

describe('watchHead — 안쪽 칸이 스크롤해도 따라간다', () => {
  const build = (html: string) => {
    document.body.innerHTML = `<div class="frame"><main>${html}</main></div>`
    return { frame: document.querySelector('.frame') as HTMLElement, screen: document.querySelector('main') as HTMLElement, head: document.querySelector('header') as HTMLElement }
  }
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('첫 덩어리의 큰 글자가 지나가면 data-passed가 붙고, 돌아오면 떨어진다', () => {
    const { frame, screen: main, head } = build('<header></header><p class="kit-first-value">18:57</p>')
    let scrolled = 0
    place(main, () => ({ top: -scrolled, bottom: 1200 - scrolled }))
    place(head, () => ({ top: 0, bottom: 52 }))
    place(document.querySelector('.kit-first-value') as Element, () => ({ top: 90 - scrolled, bottom: 160 - scrolled }))
    const stop = watchHead({ head })
    expect(head).not.toHaveAttribute('data-stuck')
    const go = (to: number) => {
      scrolled = to
      fireEvent.scroll(frame)
    }
    go(40)
    expect(head).toHaveAttribute('data-stuck')
    expect(head).not.toHaveAttribute('data-passed')
    go(120)
    expect(head).toHaveAttribute('data-passed')
    go(0)
    expect(head).not.toHaveAttribute('data-stuck')
    expect(head).not.toHaveAttribute('data-passed')
    stop()
    go(300)
    expect(head).not.toHaveAttribute('data-stuck')
  })

  it('사진 위 머리는 사진이 지나갈 때까지 흰 바탕을 깔지 않는다', () => {
    const { frame, screen: main, head } = build('<header></header><div class="kit-hero"></div><h1 class="kit-info-name">바지락칼국수</h1>')
    let scrolled = 0
    place(main, () => ({ top: -scrolled, bottom: 1200 - scrolled }))
    place(head, () => ({ top: 0, bottom: 52 }))
    const photo = document.querySelector('.kit-hero') as Element
    place(photo, () => ({ top: -scrolled, bottom: 256 - scrolled }))
    place(document.querySelector('.kit-info-name') as Element, () => ({ top: 276 - scrolled, bottom: 307 - scrolled }))
    const stop = watchHead({ head, photo, marks: ['.kit-info-name'] })
    const at = (to: number) => {
      scrolled = to
      fireEvent.scroll(frame)
      return [head.hasAttribute('data-stuck'), head.hasAttribute('data-passed')]
    }
    expect(at(120)).toEqual([false, false])
    expect(at(210)).toEqual([true, false])
    expect(at(256)).toEqual([true, true])
    stop()
  })
})

describe('AppBar answer·HeroHead — 이미 화면에 있는 말이라 낭독기는 읽지 않는다', () => {
  it('answer를 주면 답 한 줄이 제목 뒤에 숨어 있고, 주지 않으면 만들지 않는다', () => {
    const { container, rerender } = render(<AppBar title="주문" answer="18:57에 가져가세요" />)
    expect(screen.getByRole('heading', { name: '주문' })).toBeInTheDocument()
    expect(container.querySelector('.kit-appbar > .kit-appbar-answer')).toHaveAttribute('aria-hidden', 'true')
    rerender(<AppBar title="주문" />)
    expect(container.querySelector('.kit-appbar-answer')).toBeNull()
  })

  it('사진 위 머리는 뒤로 · 이름 · 행동의 차례다', () => {
    const { container } = render(<HeroHead title="바지락칼국수" back={<a href="#/">뒤로</a>} action={<button type="button">공유</button>} />)
    expect([...(container.querySelector('.kit-hero-head')?.children ?? [])].map((one) => one.textContent)).toEqual(['뒤로', '바지락칼국수', '공유'])
    expect(container.querySelector('.kit-hero-title')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('watchFold — 펼친 수량 조절은 3초 뒤에 접힌다', () => {
  let box: HTMLElement
  let onFold: ReturnType<typeof vi.fn<(state: { focused: boolean }) => void>>
  let stop: () => void
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div id="box"><button>+</button></div><button id="other">다른 칸</button>'
    box = document.querySelector('#box') as HTMLElement
    onFold = vi.fn<(state: { focused: boolean }) => void>()
    stop = watchFold({ box, onFold })
  })
  afterEach(() => {
    stop()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('그대로 두면 접고, 안을 누르면 처음부터 다시 센다', () => {
    act(() => vi.advanceTimersByTime(FOLD_AFTER - 100))
    fireEvent.pointerDown(box.firstElementChild as Element)
    act(() => vi.advanceTimersByTime(FOLD_AFTER - 100))
    expect(onFold).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(100))
    expect(onFold).toHaveBeenCalledWith({ focused: false })
  })

  it('다른 곳을 누르거나 초점이 다른 곳으로 가면 바로 접는다', () => {
    fireEvent.pointerDown(document.querySelector('#other') as Element)
    expect(onFold).toHaveBeenCalledTimes(1)
    fireEvent.focusIn(document.querySelector('#other') as Element)
    expect(onFold).toHaveBeenCalledTimes(2)
  })

  it('키보드로 고치는 중에는 접지 않는다 — 떠난 뒤에 접는다', () => {
    const button = box.firstElementChild as HTMLElement
    // jsdom은 :focus-visible을 가리지 못한다 — 있다고 답하게 둔다
    const query = vi.spyOn(box, 'querySelector').mockReturnValue(button)
    act(() => vi.advanceTimersByTime(FOLD_AFTER * 3))
    expect(onFold).not.toHaveBeenCalled()
    query.mockReturnValue(null)
    act(() => vi.advanceTimersByTime(FOLD_AFTER))
    expect(onFold).toHaveBeenCalledTimes(1)
  })

  it('접는 순간 초점이 안에 있었으면 알려 준다 — 접힌 원으로 옮겨야 초점을 잃지 않는다', () => {
    ;(box.firstElementChild as HTMLElement).focus()
    vi.spyOn(box, 'querySelector').mockReturnValue(null)
    act(() => vi.advanceTimersByTime(FOLD_AFTER))
    expect(onFold).toHaveBeenCalledWith({ focused: true })
  })
})
