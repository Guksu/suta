import { fireEvent, render, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { NoodleScreen } from '../demos/screen-kit/NoodleScreen'
import { NoodlesScreen } from '../demos/screen-kit/NoodlesScreen'
import { NoodleShopProvider } from '../demos/screen-kit/noodleShell'

const Frame = ({ id, children }: { id: string; children: ReactNode }) => (
  <figure data-screen={id}>
    <div className="skd-frame">{children}</div>
  </figure>
)
const open = () => {
  render(
      <NoodleShopProvider>
        <Frame id="noodles">
          <NoodlesScreen />
        </Frame>
        <Frame id="noodle">
          <NoodleScreen />
        </Frame>
      </NoodleShopProvider>,
  )
  const list = within(document.querySelector<HTMLElement>('[data-screen="noodles"]')!)
  const one = within(document.querySelector<HTMLElement>('[data-screen="noodle"]')!)
  return { list, one }
}
/** 목록에 남은 면의 이름 — 차례대로 */
const names = () => [...document.querySelectorAll('[data-screen="noodles"] .kit-graded-title a')].map((link) => link.textContent)

beforeEach(() => {
  Element.prototype.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
})

describe('서른가락 — 목록', () => {
  it('굵기의 숫자를 누르면 그 구간만 남고, 다시 누르면 모두 돌아온다', async () => {
    const { list } = open()
    expect(names()).toHaveLength(30)
    const band = list.getByRole('button', { name: /12~30mm, 4가지/ })
    fireEvent.click(band)
    expect(band).toHaveAttribute('aria-pressed', 'true')
    expect(list.getByRole('heading', { level: 1 })).toHaveTextContent('12~30mm 면 네 가지')
    expect(names()).toEqual(['12mm 고추면', '15mm 납작당면', '18mm 물결면', '30mm 띠면'])
    fireEvent.click(band)
    expect(names()).toHaveLength(30)
  })

  it('먹는 법과 이름으로도 거르고, 모두 보기로 되돌린다', async () => {
    const { list } = open()
    fireEvent.change(list.getByRole('combobox', { name: '먹는 법' }), { target: { value: 'cold' } })
    expect(names()).toHaveLength(6)
    fireEvent.change(list.getByRole('searchbox'), { target: { value: '메밀' } })
    expect(names()).toEqual(['1mm 냉면사리', '1.5mm 메밀면'])
    fireEvent.click(list.getByRole('button', { name: '모두 보기' }))
    expect(names()).toHaveLength(30)
    expect(list.queryByRole('button', { name: '모두 보기' })).toBeNull()
    // 누른 버튼이 사라지므로 초점은 제목이 받는다
    expect(list.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('사진 줄에서 먹는 법을 고르면 제목으로 초점이 가고, 그 줄은 다시 묻지 않는다', async () => {
    const { list } = open()
    fireEvent.click(list.getByRole('button', { name: /비빔.*9가지/ }))
    expect(list.getByRole('heading', { level: 1 })).toHaveTextContent('비벼 먹는 면 아홉 가지')
    expect(list.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(list.queryByText('어떻게 드실 거예요?')).toBeNull()
  })

  it('차례를 바꾸면 넓은 것부터 선다', () => {
    const { list } = open()
    fireEvent.change(list.getByRole('combobox', { name: '차례' }), { target: { value: 'wide' } })
    expect(names()[0]).toBe('30mm 띠면')
  })

  it('담으면 장바구니의 수가 두 화면에서 함께 오르고, 품절인 면에는 담기가 없다', async () => {
    const { list, one } = open()
    fireEvent.click(list.getAllByRole('button', { name: '실면 담기' }).at(-1)!)
    expect(list.getByRole('link', { name: /장바구니 1 ?개/ })).toBeInTheDocument()
    expect(one.getByRole('link', { name: /장바구니 1 ?개/ })).toBeInTheDocument()
    expect(list.queryByRole('button', { name: '흑미면 담기' })).toBeNull()
  })

  it('이름을 누르면 상세가 그 면으로 열린다', async () => {
    const { list, one } = open()
    fireEvent.click(list.getByRole('link', { name: /^4 ?mm 칼국수면$/ }))
    expect(one.getByRole('heading', { level: 1 })).toHaveTextContent('칼국수면')
    expect(document.querySelector('[data-screen="noodle"] .skd-noodles')).toHaveFocus()
  })
})

describe('서른가락 — 상세', () => {
  it('봉지와 수량이 값에 곱해지고, 할인은 한 봉지일 때만 적는다', async () => {
    const { one } = open()
    const pay = document.querySelector('[data-screen="noodle"] .kit-wrap-pay')!
    expect(pay.querySelector('.kit-wrap-price')).toHaveTextContent('12% 4,200원 4,800원')
    expect(pay).toHaveTextContent('배송비 3,000원, 30,000원부터 무료')
    fireEvent.click(one.getByRole('radio', { name: /3봉지/ }))
    expect(pay.querySelector('.kit-wrap-price')).toHaveTextContent(/^11,800원$/)
    fireEvent.click(one.getByRole('button', { name: '중면 늘리기' }))
    fireEvent.click(one.getByRole('button', { name: '중면 늘리기' }))
    expect(pay.querySelector('.kit-wrap-price')).toHaveTextContent(/^35,400원$/)
    expect(pay).toHaveTextContent('배송비 무료')
    fireEvent.click(one.getByRole('radio', { name: /10봉지/ }))
    expect(pay).toHaveTextContent('사흘 말려서 보내요. 12월 8일 화요일에 받아요.')
  })

  it('담으면 고른 것이 알림에 적힌다', async () => {
    const { one } = open()
    fireEvent.click(one.getByRole('radio', { name: /3봉지/ }))
    fireEvent.click(one.getByRole('button', { name: '중면 늘리기' }))
    fireEvent.click(one.getByRole('button', { name: '장바구니에 담기' }))
    expect(one.getByRole('link', { name: /장바구니 2 ?개/ })).toBeInTheDocument()
    await waitFor(() => expect(one.getByText('3봉지 2개 담았어요.')).toBeInTheDocument())
  })

  it('화살표로 옆 굵기로 옮겨도 초점이 남고, 봉지와 수량은 처음부터다', async () => {
    const { one } = open()
    fireEvent.click(one.getByRole('radio', { name: /10봉지/ }))
    const thinner = one.getByRole('link', { name: /가늘게/ })
    thinner.focus()
    fireEvent.click(thinner)
    expect(one.getByRole('heading', { level: 1 })).toHaveTextContent('비트면')
    expect(one.getByRole('link', { name: /가늘게/ })).toHaveFocus()
    expect(one.getByRole('radio', { name: /1봉지/ })).toBeChecked()
    fireEvent.click(one.getByRole('link', { name: /가늘게/ }))
    expect(one.getByRole('heading', { level: 1 })).toHaveTextContent('냉면사리')
  })

  it('더 갈 곳이 없는 끝에 닿으면 초점이 남은 화살표로 간다', () => {
    const { one } = open()
    fireEvent.click(one.getByRole('link', { name: '0.9 소면' }))
    const thinner = one.getByRole('link', { name: /가늘게/ })
    thinner.focus()
    fireEvent.click(thinner)
    expect(one.getByRole('heading', { level: 1 })).toHaveTextContent('실면')
    expect(one.queryByRole('link', { name: /가늘게/ })).toBeNull()
    expect(one.getByRole('link', { name: /굵게/ })).toHaveFocus()
  })

  it('벽에서 다른 면을 누르면 그 면으로 바뀌고, 품절이면 문자를 받는다', async () => {
    const { one } = open()
    fireEvent.click(one.getByRole('link', { name: '8 톳면' }))
    expect(one.getByRole('link', { name: '8 톳면' })).toHaveAttribute('aria-current', 'true')
    expect(one.getAllByRole('radio').every((radio) => (radio as HTMLInputElement).disabled)).toBe(true)
    expect(one.queryByRole('button', { name: '톳면 늘리기' })).toBeNull()
    fireEvent.click(one.getAllByRole('button', { name: '들어오면 문자 받기' })[0])
    expect(one.getAllByRole('button', { name: '문자로 알려 드릴게요' })[0]).toBeDisabled()
  })
})
