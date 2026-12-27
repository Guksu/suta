import { fireEvent, render, screen, within } from '@testing-library/react'
import { LandingScreen } from '../demos/screen-kit/LandingScreen'

/* 소프트웨어 소개(소반장부)의 조작 — 장부의 달 넘기기와 신청 칸의 글씨. 셈과 글꼴 파일은 landingSlips.test.ts가 본다 */

const one = (selector: string) => document.querySelector<HTMLElement>(selector)!
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]

describe('소프트웨어 소개 — 장부', () => {
  it('지난달로 넘기면 합계·줄·원본 종이가 11월로 바뀌고, 끝 달에서는 더 넘어가지 않는다', () => {
    render(<LandingScreen />)
    expect(one('.skd-book-sum').textContent).toContain('6,729,600원')
    const back = screen.getByRole('button', { name: '지난달 명세서' })
    const next = screen.getByRole('button', { name: '다음 달 명세서' })
    expect(next.getAttribute('aria-disabled')).toBe('true')

    fireEvent.click(back)
    expect(one('.skd-book-month').textContent).toBe('2026년 11월')
    expect(one('.skd-book-sum > p').textContent).toBe('1,957,800원')
    expect(all('.skd-book-row > .is-day').every((day) => day.textContent!.startsWith('11.'))).toBe(true)
    expect(within(one('.skd-book-aside')).getByText(/^11월 30일 오전/)).toBeTruthy()

    expect(back.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(back)
    expect(one('.skd-book-month').textContent).toBe('2026년 11월')
    fireEvent.click(next)
    expect(one('.skd-book-sum > p').textContent).toBe('6,729,600원')
  })

  it('좁은 칸에는 앞 품목 하나와 나머지 수를 적는다', () => {
    render(<LandingScreen />)
    const [first] = all('.skd-book-row')
    expect(first.querySelector('.is-items:not(.is-short)')!.textContent).toBe('대파, 양파 외 5')
    expect(first.querySelector('.is-short')!.textContent).toBe('대파 외 6')
  })
})

describe('소프트웨어 소개 — 신청 칸의 글씨', () => {
  const write = (shop: string) => fireEvent.input(screen.getByLabelText('가게 이름'), { target: { value: shop } })
  const send = () => fireEvent.submit(one('.skd-end form'))

  it('처음 받은 글꼴에 없는 이름은 둘째 볼펜 글꼴로 적힌다', () => {
    render(<LandingScreen />)
    expect(one('.skd-bill').dataset.pen).toBeUndefined()
    write('뚝배기집')
    expect(one('.skd-bill').dataset.pen).toBe('more')
    expect(one('.skd-bill-shop > .skd-hand').className).toBe('skd-hand is-more')
    send()
    expect(all('.skd-sent .is-typed')).toEqual([])
  })

  it('볼펜으로 적지 못하는 이름이면 신청 칸·받는 사람·보낸 말이 모두 한 글꼴로 바뀐다', () => {
    render(<LandingScreen />)
    write('뷁집')
    expect(one('.skd-bill').dataset.pen).toBe('typed')
    expect(one('.skd-bill-shop > .skd-hand').className).toBe('skd-hand is-typed')
    send()
    expect(all('.skd-sent .skd-hand').map((hand) => [hand.className, hand.textContent])).toEqual([['skd-hand is-typed', '뷁집 장부를 열었어요']])
  })
})
