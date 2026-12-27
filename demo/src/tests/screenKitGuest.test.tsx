import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FirstShelf, FirstStatus } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { NextRows } from '@skills/screen-kit/assets/ScreenKitAppNext'
import { CartLine } from '@skills/screen-kit/assets/ScreenKitCart'
import { PickGroup } from '@skills/screen-kit/assets/ScreenKitDetail'
import { DemoLangContext } from '../demoLang'
import { BookingsScreen } from '../demos/screen-kit/BookingsScreen'
import { CartScreen } from '../demos/screen-kit/CartScreen'
import { DetailScreen } from '../demos/screen-kit/DetailScreen'
import { HomeScreen } from '../demos/screen-kit/HomeScreen'
import { OrdersScreen } from '../demos/screen-kit/OrdersScreen'

// 손님 앱 다섯 화면과, 그 화면에서 모자라 더한 부품의 꼴(때가 가장 큰 글자인 status · 시킨 것 한 판 · 사진이 앞선 장바구니 행 · 행 끝의 다시 담기)

const read = (name: string) => readFileSync(resolve(process.cwd(), `../skills/suta/patterns/screen-kit/assets/${name}.css`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

describe('FirstStatus — 때 하나가 답일 때', () => {
  it('value는 가장 큰 글자로, 뒤따르는 말은 작은 글자로 한 제목에 읽힌다', () => {
    const { container } = render(<FirstStatus doing="끓이는 중, 12분 남음" value="18:57" valueNote="에 가져가세요" href="/orders/1842" />)
    const heading = screen.getByRole('heading', { level: 2, name: /^18:57\s?에 가져가세요$/ })
    expect(heading).toHaveClass('kit-first-value')
    expect(Number(heading.style.getPropertyValue('--kit-first-em'))).toBeGreaterThan(2)
    expect(container.querySelector('.kit-first-line')).toBeNull()
  })

  it('시킨 것이 둘셋이면 사진을 한 판에 모은다', () => {
    const { container } = render(<FirstStatus doing="끓이는 중" when="18:57" href="/o" photos={[{ src: '/a.webp' }, { src: '/b.webp' }, { src: '/c.webp' }]} done={1} total={2} />)
    expect(container.querySelectorAll('.kit-first-photos > img')).toHaveLength(3)
    expect(container.querySelector('.kit-first-progress')).toBeNull()
  })

  it('버튼은 덩어리를 덮은 링크 위에 온다', () => {
    render(<FirstStatus doing="끓이는 중" when="18:57" href="/o" left="잔치국수 2" actions={<button type="button">길 안내</button>} />)
    expect(screen.getByRole('button', { name: '길 안내' }).parentElement).toHaveClass('kit-first-actions')
    expect(read('screen-kit-app-first')).toMatch(/\.kit-first-left \+ \.kit-first-actions \{[^}]*z-index: 1/)
  })
})

describe('CartLine — 사진이 있는 행', () => {
  const Row = ({ soldOut = false }: { soldOut?: boolean }) => {
    const [removed, setRemoved] = useState(false)
    return (
      <ul>
        <CartLine name="손만두" count={1} total="7,500원" media={<img src="/m.webp" alt="" />} option="고기" onChangeOption={() => {}} onRemove={() => setRemoved(true)} onRestore={() => setRemoved(false)} removed={removed} soldOut={soldOut}>
          <button type="button" onClick={() => setRemoved(true)}>
            손만두 수량 삭제
          </button>
        </CartLine>
      </ul>
    )
  }

  it('×를 따로 두지 않는다 — 1개에서 −가 휴지통이 된다. 옵션 줄 전체가 옵션을 바꾸는 버튼이다', () => {
    render(<Row />)
    expect(screen.queryByRole('button', { name: '손만두 빼기' })).toBeNull()
    expect(screen.getByRole('button', { name: '고기 손만두 옵션 변경' })).toBeInTheDocument()
    expect(screen.getByText('7,500원')).toHaveClass('kit-cart-amount')
  })

  it('빼면 되돌리기로, 되돌리면 그 행의 첫 버튼으로 초점이 간다', () => {
    const { container } = render(<Row />)
    fireEvent.click(screen.getByRole('button', { name: '손만두 수량 삭제' }))
    expect(screen.getByRole('button', { name: '되돌리기' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: '되돌리기' }))
    expect(container.querySelector('li')).toContainElement(document.activeElement as HTMLElement)
  })

  it('누르는 순간에 뺀 행 — 뒤따르는 mousedown이 초점을 페이지로 되돌려도 되돌리기로 돌아온다', async () => {
    render(<Row />)
    fireEvent.click(screen.getByRole('button', { name: '손만두 수량 삭제' }))
    act(() => (document.activeElement as HTMLElement).blur())
    expect(document.body).toHaveFocus()
    await waitFor(() => expect(screen.getByRole('button', { name: '되돌리기' })).toHaveFocus())
  })

  it('품절된 행은 사진과 스테퍼 없이 이름과 까닭 한 줄이다. 빼는 ×는 남는다', () => {
    const { container } = render(<Row soldOut />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('.kit-cart-amount')).toBeNull()
    expect(screen.getByRole('button', { name: '손만두 빼기' })).toBeInTheDocument()
  })
})

describe('NextRows — 행 끝의 버튼', () => {
  it('행을 덮는 링크 위에 다시 담기가 선다', () => {
    render(<NextRows lead="date" rows={[{ id: 'a', when: '11월 26일', name: '바지락칼국수 2', href: '/o/1', value: <button type="button" className="kit-next-take">다시 담기</button> }]} />)
    expect(screen.getByRole('button', { name: '다시 담기' })).toBeInTheDocument()
    expect(read('screen-kit-app-next')).toMatch(/\.kit-next-value > \.kit-next-take \{[^}]*inline-size: auto/)
  })
})

describe('FirstShelf — 내세운 하나의 담기', () => {
  const lead = [{ id: 'kal', name: '닭칼국수', price: '9,000원', scene: '/kal.webp' }]

  it('아직 아무것도 담지 않았으면 채운 주 버튼이고, 담은 것이 생기면 하단 주문 바에 자리를 내준다', () => {
    const { rerender } = render(<FirstShelf label="오늘의 칼국수" items={lead} counts={{}} onAdd={() => {}} />)
    expect(screen.getByRole('button', { name: /담기/ })).not.toHaveClass('kit-button-outline')
    rerender(<FirstShelf label="오늘의 칼국수" items={lead} counts={{ mandu: 1 }} onAdd={() => {}} />)
    expect(screen.getByRole('button', { name: /담기/ })).toHaveClass('kit-button-outline')
  })

  it('넓은 창에서 나머지 벽이 없으면 사진과 이름·값이 두 칸으로 선다', () => {
    expect(read('screen-kit-app-first-wide')).toMatch(/\.kit-first-lead:only-child \{[^}]*grid-column: 1 \/ -1/)
  })
})

describe('PickGroup stacked — 칸마다 둘째 글자가 있을 때', () => {
  it('두 칸이 모두 두 줄이라 높이가 어긋나지 않고, 이름은 한 문장으로 읽힌다', () => {
    const { container } = render(
      <PickGroup
        name="size"
        label="면 양"
        stacked
        value="regular"
        onChange={() => {}}
        options={[
          { value: 'regular', label: '보통', extra: '200g' },
          { value: 'large', label: '곱빼기', extra: '300g, +1,500원' },
        ]}
      />,
    )
    expect(container.querySelector('.kit-picks')).toHaveAttribute('data-stacked')
    expect(screen.getByRole('radio', { name: '곱빼기 300g, +1,500원' })).toBeInTheDocument()
    expect(read('screen-kit-detail')).toMatch(/\.kit-picks\[data-stacked\] \.kit-pick-face \{[^}]*flex-direction: column/)
  })
})

describe('손님 앱 다섯 화면', () => {
  const screens = {
    '홈(주문 전)': <HomeScreen />,
    '홈(끓이는 중)': <HomeScreen cooking />,
    상세: <DetailScreen />,
    장바구니: <CartScreen />,
    '주문 내역': <OrdersScreen />,
    예약: <BookingsScreen />,
  }
  const show = (node: React.ReactNode) => render(<DemoLangContext.Provider value="ko">{node}</DemoLangContext.Provider>)

  it.each(Object.entries(screens))('%s — 같은 사진이 두 번 나오지 않는다', (_name, node) => {
    const { container } = show(node)
    const photos = [...container.querySelectorAll('img')].map((img) => img.getAttribute('src'))
    expect(new Set(photos).size).toBe(photos.length)
    expect(photos.length).toBeGreaterThan(0)
  })

  it.each(Object.entries(screens))('%s — 첫 덩어리는 많아야 하나다', (_name, node) => {
    expect(show(node).container.querySelectorAll('.kit-first').length).toBeLessThanOrEqual(1)
  })

  it('주문 하나의 때와 금액이 화면마다 같다', () => {
    expect(show(screens.장바구니).container).toHaveTextContent('36,500원 주문하기')
    expect(show(screens['홈(주문 전)']).container).toHaveTextContent('36,500원')
    for (const name of ['홈(끓이는 중)', '주문 내역', '장바구니'] as const) expect(show(screens[name]).container).toHaveTextContent('18:57에 가져가세요')
  })

  it('홈의 주문 전 — 담은 수와 금액이 바에 따라온다', () => {
    show(screens['홈(주문 전)'])
    const lead = screen.getByRole('button', { name: /닭칼국수 담기/ })
    fireEvent.click(lead)
    expect(screen.getByText('45,500원 주문하기')).toBeInTheDocument()
  })

  it('장바구니를 다 비우면 빈 장바구니와 메뉴로 가는 버튼이 남는다', () => {
    const { container } = show(screens.장바구니)
    for (const line of [...container.querySelectorAll<HTMLElement>('.kit-cart-line')]) {
      for (let press = 0; press < 5; press += 1) {
        const button = within(line).queryByRole('button', { name: /(수량 (줄이기|삭제)|빼기)$/ })
        if (button) fireEvent.click(button)
      }
    }
    expect(screen.getByText('담은 메뉴가 없어요')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '메뉴 보기' })).toBeInTheDocument()
  })
})
