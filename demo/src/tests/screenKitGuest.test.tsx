import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FirstShelf, FirstStatus } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { BookingNext } from '@skills/screen-kit/assets/ScreenKitBooking'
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

describe('NextRows lead="photo" — 사진으로 알아보는 지난 일', () => {
  it('앞자리에 사진이 서고 날짜는 보조 줄로 간다. 이름이 곁에 있어 사진은 읽히지 않는다', () => {
    const { container } = render(<NextRows lead="photo" rows={[{ id: 'a', photo: '/janchi.webp', name: '잔치국수 2', sub: '12월 19일, 14,000원', href: '/o/1' }]} />)
    expect(container.querySelector('.kit-next-rows')).toHaveAttribute('data-lead', 'photo')
    expect(container.querySelector('.kit-next-lead > img')).toHaveAttribute('alt', '')
    expect(read('screen-kit-app-next')).toMatch(/\[data-lead='photo'\] \{[^}]*--kit-next-row: 72px/)
  })
})

describe('BookingNext — 가장 가까운 예약', () => {
  it('날짜와 시각이 제목이자 상세로 가는 링크이고, 취소는 버튼 줄 밖의 글자 버튼이다', () => {
    const onCancel = vi.fn()
    const { container } = render(
      <BookingNext
        left="모레"
        day="12월 26일 토요일"
        time="오후 2:30"
        name="손칼국수 면 뽑기 수업"
        href="/b/1"
        facts={[{ label: '장소', value: '주방 교실' }]}
        actions={<a href="/map">길 안내</a>}
        cancel={{ label: '예약 취소', onClick: onCancel }}
      />,
    )
    expect(screen.getByRole('heading', { name: '12월 26일 토요일 오후 2:30' }).querySelector('a')).toHaveAttribute('href', '/b/1')
    const cancel = screen.getByRole('button', { name: '예약 취소' })
    expect(cancel).toHaveAccessibleDescription('12월 26일 토요일 오후 2:30')
    expect(container.querySelector('.kit-visit-actions')?.contains(cancel)).toBe(false)
    fireEvent.click(cancel)
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(screen.getByText('장소').nextElementSibling).toHaveTextContent('주방 교실')
  })
})

describe('FirstShelf — 내세운 하나의 담기', () => {
  const lead = [{ id: 'kal', name: '닭칼국수', price: '9,000원', scene: '/kal.webp' }]

  it('큰 칸의 담기도 작은 칸과 같은 원이다 — 안 담은 것은 +, 담은 것은 숫자', () => {
    const { rerender } = render(<FirstShelf label="오늘의 칼국수" items={lead} counts={{}} onAdd={() => {}} />)
    expect(screen.getByRole('button', { name: '닭칼국수 담기' })).toHaveClass('kit-first-add')
    rerender(<FirstShelf label="오늘의 칼국수" items={lead} counts={{ kal: 1 }} onAdd={() => {}} />)
    const picked = screen.getByRole('button', { name: '닭칼국수 1개 담음, 수량 바꾸기' })
    expect(picked).toHaveAttribute('data-count')
    expect(read('screen-kit-app-first')).toMatch(/\.kit-first-tag :is\(\.kit-first-add, [^{]*\{[^}]*inline-size: 44px/)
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

  it('상세의 처음 값은 보통·하나·추가 없음이고, 바의 금액이 이름 아래 값과 같다', () => {
    const { container } = show(screens.상세)
    expect(container.querySelector('.kit-info-price')).toHaveTextContent('9,500원')
    expect(screen.getByRole('button', { name: '9,500원 담기' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: /김가루/ }))
    expect(screen.getByRole('button', { name: '10,000원 담기' })).toBeInTheDocument()
  })

  it('홈 머리가 지금 주문하면 언제인지와 거리를 한 줄로 답한다', () => {
    expect(show(screens['홈(주문 전)']).container.querySelector('.kit-appbar-sub')).toHaveTextContent('지금 주문하면 18:57, 성수역 3번 출구에서 8분')
  })

  it('펼친 수량 조절은 그대로 두면 3초 뒤 숫자 원으로 접힌다', () => {
    vi.useFakeTimers()
    try {
      show(screens['홈(주문 전)'])
      fireEvent.click(screen.getByRole('button', { name: '비빔국수 담기' }))
      expect(screen.getByRole('group', { name: '비빔국수 담은 수' })).toBeInTheDocument()
      // jsdom은 옮겨 준 초점을 늘 키보드 초점(:focus-visible)으로 본다. 키보드로 고치는 중에는 접히지 않으므로 초점을 뺀다
      act(() => (document.activeElement as HTMLElement).blur())
      act(() => void vi.advanceTimersByTime(3100))
      expect(screen.queryByRole('group', { name: '비빔국수 담은 수' })).toBeNull()
      expect(screen.getByRole('button', { name: /^비빔국수 담기, 담은 수 1/ })).toHaveAttribute('data-count')
    } finally {
      vi.useRealTimers()
    }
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
