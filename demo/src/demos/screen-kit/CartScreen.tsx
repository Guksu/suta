import { useState, type ReactNode } from 'react'
import { ActionBar } from '@skills/screen-kit/assets/ScreenKit'
import { TopBar } from '@skills/screen-kit/assets/ScreenKitApp'
import {
  cartCount,
  cartTotal,
  CartEmpty,
  CartLine,
  CartStore,
  CartSum,
  isCartEmpty,
  lineLimits,
  lineTotal,
  removeLine,
  restoreLine,
  setLineCount,
  type CartLineData,
} from '@skills/screen-kit/assets/ScreenKitCart'
import { QuantityStepper } from '@skills/quantity-stepper/assets/QuantityStepper'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 장바구니 — 상단 바(뒤로 + 가운데 제목) · 가게 줄 · 띠 · 담은 메뉴 행 · 띠 · 합계 · 하단 주문 바(담은 수 + 결제할 금액).
 * 담은 줄의 배열 하나가 상태이고, 보이는 금액과 개수는 모두 cartLines.ts가 낸다.
 * 수량 스테퍼는 quantity-stepper 패턴을 행의 자식으로 끼운다. 1개에서 − 는 잠기고, 빼는 일은 ×가 맡는다.
 * 빼면 같은 자리에 "뺐어요 · 되돌리기"가 남고, 모두 빼면 빈 장바구니가 된다. 메밀국수는 담아 둔 사이 품절된 줄의 예다 */

type MenuId = 'janchi' | 'bibim' | 'mandu' | 'gamjajeon' | 'memil'

/** 낱개 가격 — 고른 옵션까지 더한 값(잔치국수 7,000 + 곱빼기 1,500 + 달걀지단 1,000) */
const LINES: (CartLineData & { id: MenuId })[] = [
  { id: 'janchi', price: 9500, count: 1 },
  { id: 'bibim', price: 7200, count: 2 },
  { id: 'mandu', price: 7500, count: 1, max: 3 },
  { id: 'gamjajeon', price: 6000, count: 1 },
  { id: 'memil', price: 9000, count: 1, soldOut: true },
]

const COPY = defineCopy({
  ko: {
    title: '장바구니',
    back: '뒤로',
    shop: '성수 국수집',
    method: '포장',
    listLabel: '담은 메뉴',
    menu: { janchi: '잔치국수', bibim: '비빔국수', mandu: '손만두 6개', gamjajeon: '감자전', memil: '메밀국수' } as Record<MenuId, string>,
    options: { janchi: '곱빼기 · 달걀지단 더', bibim: '보통 · 덜 맵게', memil: '보통' } as Partial<Record<MenuId, string>>,
    /** 한국어는 부품의 기본 문구 그대로 */
    lineLabels: {},
    max: (n: number) => `하루 ${n}개까지 담을 수 있어요`,
    qtyLabel: (name: string) => `${name} 수량`,
    qtyButtons: {
      decrease: (label: string) => `${label} 줄이기`,
      remove: (label: string) => `${label} 삭제`,
      increase: (label: string) => `${label} 늘리기`,
    },
    price: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    subtotal: '상품 금액',
    total: '결제할 금액',
    order: (total: string) => `${total} 주문하기`,
    orderCount: '개',
    orderNone: '지금 주문할 수 있는 메뉴가 없어요',
    emptyTitle: '담은 메뉴가 없어요',
    emptySub: '먹고 싶은 메뉴를 담아 보세요',
    emptyAction: '메뉴 보기',
  },
  en: {
    title: 'Cart',
    back: 'Back',
    shop: 'Seongsu Noodle House',
    method: 'Takeout',
    listLabel: 'Items in your cart',
    menu: { janchi: 'Feast noodles', bibim: 'Spicy mixed noodles', mandu: '6 handmade dumplings', gamjajeon: 'Potato pancake', memil: 'Cold soba' } as Record<MenuId, string>,
    options: { janchi: 'Large · Extra egg ribbons', bibim: 'Regular · Mild', memil: 'Regular' } as Partial<Record<MenuId, string>>,
    lineLabels: {
      remove: (name: string) => `Remove ${name}`,
      change: 'Change',
      unit: (price: ReactNode) => <>{price} each</>,
      removed: ({ name, count }: { name: string; count: number }) => `Removed ${name} (${count})`,
      restore: 'Undo',
      soldOut: 'Sold out, so we left it out of your order',
    },
    max: (n: number) => `Up to ${n} per day`,
    qtyLabel: (name: string) => `${name} quantity`,
    qtyButtons: {
      decrease: (label: string) => `Decrease ${label}`,
      remove: (label: string) => `Remove ${label}`,
      increase: (label: string) => `Increase ${label}`,
    },
    price: (n: number) => `₩${n.toLocaleString('en-US')}`,
    subtotal: 'Subtotal',
    total: 'Total due',
    order: (total: string) => `Order · ${total}`,
    orderCount: ' items',
    orderNone: 'Nothing to order right now',
    emptyTitle: 'Your cart is empty',
    emptySub: 'Add a dish you would like to eat',
    emptyAction: 'See the menu',
  },
})

export const CartScreen = () => {
  const t = COPY[useDemoLang()]
  const [lines, setLines] = useState<CartLineData[]>(LINES)
  const total = t.price(cartTotal(lines))
  const empty = isCartEmpty(lines)
  const count = cartCount(lines)

  return (
    <div className="kit-screen kit-app">
      <div className="kit-column">
        <TopBar title={t.title} level={2} backHref="#/screen-kit" backLabel={t.back} />
        <CartStore name={t.shop} method={t.method} level={3} />
        <div className="kit-band" />
        <ul className="kit-cart" aria-label={t.listLabel}>
          {lines.map((line) => {
            const id = line.id as MenuId
            const { max, canIncrease } = lineLimits(line)
            return (
              <CartLine
                key={id}
                name={t.menu[id]}
                option={t.options[id]}
                // 실제 화면은 상세의 옵션 구역을 시트로 연다 — 데모는 자리만 보인다
                onChangeOption={t.options[id] ? () => {} : undefined}
                count={line.count}
                unitPrice={t.price(line.price)}
                total={t.price(lineTotal(line))}
                soldOut={line.soldOut}
                removed={line.removed}
                note={line.max !== undefined && !canIncrease ? t.max(max) : undefined}
                onRemove={() => setLines((prev) => removeLine({ lines: prev, id }))}
                onRestore={() => setLines((prev) => restoreLine({ lines: prev, id }))}
                labels={t.lineLabels}
              >
                <QuantityStepper
                  value={line.count}
                  onChange={(count) => setLines((prev) => setLineCount({ lines: prev, id, count }))}
                  min={1}
                  max={max}
                  label={t.qtyLabel(t.menu[id])}
                  buttonLabels={t.qtyButtons}
                />
              </CartLine>
            )
          })}
        </ul>
        {empty ? (
          <CartEmpty
            title={t.emptyTitle}
            sub={t.emptySub}
            icon={<Icon name="cart" size={40} strokeWidth={1.5} />}
            action={
              <a className="kit-button" href="#/screen-kit">
                {t.emptyAction}
              </a>
            }
          />
        ) : (
          <>
            <div className="kit-band" />
            <CartSum rows={[{ label: t.subtotal, value: total }]} totalLabel={t.total} total={total} />
            {/* 모두 품절이면 "0원 주문하기" 대신 잠긴 이유를 적는다 */}
            <ActionBar count={count || undefined} countLabel={t.orderCount} label={count ? t.order(total) : t.orderNone} align="center" disabled={!count} />
          </>
        )}
      </div>
    </div>
  )
}
