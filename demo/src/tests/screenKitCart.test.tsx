import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { CartEmpty, CartLine, CartStore, CartSum } from '@skills/screen-kit/assets/ScreenKitCart'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const css = readFileSync(resolve(assetsDir, 'screen-kit-cart.css'), 'utf8')
const rules = css.replace(/\/\*[\s\S]*?\*\//g, '')

const stepper = <div role="group" aria-label="비빔국수 수량" />
const line = (props: Partial<Parameters<typeof CartLine>[0]> = {}) => (
  <ul>
    <CartLine name="비빔국수" option="보통 · 덜 맵게" count={2} unitPrice="7,200원" total="14,400원" onChangeOption={() => {}} onRemove={() => {}} {...props}>
      {stepper}
    </CartLine>
  </ul>
)

describe('CartStore·CartSum — 가게 줄과 합계', () => {
  it('가게 줄은 구역 제목이고 받는 방법이 옆에 있다', () => {
    render(<CartStore name="성수 국수집" method="포장" />)
    expect(screen.getByRole('heading', { level: 2, name: '성수 국수집' })).toBeInTheDocument()
    expect(screen.getByText('포장')).toHaveClass('kit-cart-method')
  })

  it('합계는 정의 목록이다 — 줄마다 라벨과 값, 마지막 줄이 결제할 금액', () => {
    const { container } = render(<CartSum rows={[{ label: '상품 금액', value: '34,000원' }]} totalLabel="결제할 금액" total="34,000원" />)
    const terms = [...container.querySelectorAll('dl.kit-cart-sum dt')].map((node) => node.textContent)
    expect(terms).toEqual(['상품 금액', '결제할 금액'])
    expect(container.querySelector('.kit-cart-total dd')).toHaveTextContent('34,000원')
  })
})

describe('CartLine — 담은 행', () => {
  it('이름 → 빼기 → 옵션 → 스테퍼 → 금액 순서로 읽힌다', () => {
    const { container } = render(line())
    const item = container.querySelector('.kit-cart-line') as HTMLElement
    expect(item.tagName).toBe('LI')
    expect(item).toHaveTextContent('비빔국수보통 · 덜 맵게비빔국수 옵션 변경1개 7,200원14,400원')
    expect(within(item).getByRole('group', { name: '비빔국수 수량' })).toBeInTheDocument()
  })

  it('빼기·옵션 변경 버튼의 이름에 메뉴 이름이 든다 — 행마다 같은 이름으로 읽히지 않게', () => {
    const onRemove = vi.fn()
    const onChangeOption = vi.fn()
    render(line({ onRemove, onChangeOption }))
    fireEvent.click(screen.getByRole('button', { name: '비빔국수 빼기' }))
    fireEvent.click(screen.getByRole('button', { name: '비빔국수 옵션 변경' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onChangeOption).toHaveBeenCalledTimes(1)
  })

  it('낱개 가격은 2개 이상일 때만 보인다 — 1개면 줄 금액과 같은 말이다', () => {
    const { container, rerender } = render(line())
    expect(container.querySelector('.kit-cart-unit')).toHaveTextContent('1개 7,200원')
    rerender(line({ count: 1, total: '7,200원' }))
    expect(container.querySelector('.kit-cart-unit')).toBeNull()
    expect(container.querySelector('.kit-cart-amount')).toHaveTextContent('7,200원')
  })

  it('옵션이 없는 메뉴는 옵션 줄도 "옵션 변경"도 없다', () => {
    const { container } = render(line({ option: undefined, onChangeOption: undefined }))
    expect(container.querySelector('.kit-cart-option')).toBeNull()
  })

  it('품절된 줄은 스테퍼·금액 대신 이유 한 줄이 있고, 빼기는 남는다', () => {
    const { container } = render(line({ soldOut: true }))
    expect(container.querySelector('.kit-cart-line')).toHaveAttribute('data-soldout')
    expect(screen.queryByRole('group')).toBeNull()
    expect(container.querySelector('.kit-cart-price')).toBeNull()
    expect(screen.getByText('품절이라 주문에서 뺐어요')).toHaveClass('kit-cart-note')
    expect(screen.getByRole('button', { name: '비빔국수 빼기' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '비빔국수 옵션 변경' })).toBeNull()
  })

  it('note는 줄 아래 한 줄이다(최대 수량에 닿은 이유)', () => {
    render(line({ note: '하루 3개까지 담을 수 있어요' }))
    expect(screen.getByText('하루 3개까지 담을 수 있어요')).toHaveClass('kit-cart-note')
  })

  it('영어 화면이면 문구를 바꾼다', () => {
    const { container } = render(
      line({
        name: 'Spicy noodles',
        option: 'Regular',
        unitPrice: '₩7,200',
        total: '₩14,400',
        labels: { remove: (name) => `Remove ${name}`, change: 'Change options', unit: (price) => <>{price} each</>, removed: ({ name }) => `Removed ${name}`, restore: 'Undo', soldOut: 'Sold out' },
      }),
    )
    expect(container.querySelector('.kit-cart-line')).not.toHaveTextContent(/[가-힣]/)
    expect(screen.getByRole('button', { name: 'Remove Spicy noodles' })).toBeInTheDocument()
  })
})

describe('CartLine — 빼기 직후 되돌리기', () => {
  const Cart = () => {
    const [removed, setRemoved] = useState(false)
    return line({ removed, onRemove: () => setRemoved(true), onRestore: () => setRemoved(false) })
  }

  it('뺀 자리에 "뺐어요"와 되돌리기가 남고, 초점이 되돌리기로 간다 — 누른 ×가 사라져 초점을 잃지 않게', () => {
    const { container } = render(<Cart />)
    fireEvent.click(screen.getByRole('button', { name: '비빔국수 빼기' }))
    const item = container.querySelector('.kit-cart-line') as HTMLElement
    expect(item).toHaveAttribute('data-removed')
    expect(item).toHaveTextContent('비빔국수 2개를 뺐어요')
    expect(screen.queryByRole('group')).toBeNull()
    expect(screen.getByRole('button', { name: '되돌리기' })).toHaveFocus()
    expect(screen.getByRole('button', { name: '되돌리기' })).toHaveAccessibleDescription('비빔국수 2개를 뺐어요')
  })

  it('되돌리면 행이 돌아오고 초점은 빼기 버튼으로 간다', () => {
    render(<Cart />)
    fireEvent.click(screen.getByRole('button', { name: '비빔국수 빼기' }))
    fireEvent.click(screen.getByRole('button', { name: '되돌리기' }))
    expect(screen.getByRole('button', { name: '비빔국수 빼기' })).toHaveFocus()
    expect(screen.getByRole('group', { name: '비빔국수 수량' })).toBeInTheDocument()
  })

  it('처음 그릴 때는 초점을 옮기지 않는다', () => {
    render(line({ removed: true }))
    expect(screen.getByRole('button', { name: '되돌리기' })).not.toHaveFocus()
  })
})

describe('CartEmpty — 빈 장바구니', () => {
  it('상황 한 줄 · 할 일 한 줄 · 행동 하나', () => {
    const { container } = render(<CartEmpty title="담은 메뉴가 없어요" sub="먹고 싶은 메뉴를 담아 보세요" icon={<svg />} action={<a href="#/menu">메뉴 보기</a>} />)
    expect(container.querySelector('.kit-cart-empty')).toHaveTextContent('담은 메뉴가 없어요먹고 싶은 메뉴를 담아 보세요메뉴 보기')
    expect(container.querySelector('.kit-cart-empty-icon')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('장바구니 CSS — 승인된 초안의 값', () => {
  const rule = (selector: string) => rules.match(new RegExp(`(?:^|\\n)${selector.replace(/[.]/g, '\\.')} \\{[^}]*\\}`))?.[0] ?? ''

  it('이름 16/500, 줄 금액 16/600, 낱개 가격 13/400, 결제할 금액 20/600', () => {
    expect(rule('.kit-cart-name')).toMatch(/font-size: var\(--text-body, 16px\);\s*font-weight: var\(--weight-medium, 500\)/)
    expect(rule('.kit-cart-amount')).toMatch(/font-size: var\(--text-body, 16px\);\s*font-weight: var\(--weight-semibold, 600\)/)
    expect(rule('.kit-cart-unit')).toMatch(/font-size: var\(--text-meta, 13px\)/)
    expect(rule('.kit-cart-total dd')).toMatch(/font-size: var\(--text-heading, 20px\)/)
  })

  it('700·800 굵기를 쓰지 않는다', () => {
    expect(rules).not.toMatch(/weight-(?:bold|extrabold)|\b[78]00\b/)
  })

  it('빼기 ×는 누르는 영역 44, 스테퍼는 34다(quantity-stepper의 공개 변수로)', () => {
    expect(rule('.kit-cart-remove')).toMatch(/inline-size: var\(--tap-min, 44px\)/)
    expect(rule('.kit-cart-line')).toMatch(/--qty-height: var\(--kit-cart-stepper, 34px\)/)
  })

  it('파일 머리 주석에 화면 하나를 통째로 조립하는 예가 있다(한 파일 HTML을 만드는 쪽이 그대로 옮기게)', () => {
    const head = css.slice(0, css.indexOf('*/'))
    for (const part of ['kit-topbar', 'kit-topbar-title', 'kit-cart-store', 'kit-band', 'kit-cart-line', 'kit-cart-remove', 'class="qty"', 'kit-cart-price', 'kit-cart-sum', 'kit-actionbar', 'kit-actionbar-count']) {
      expect(head, part).toContain(part)
    }
  })
})
