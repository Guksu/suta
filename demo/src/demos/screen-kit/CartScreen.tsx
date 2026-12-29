import { useState, type ComponentProps } from 'react'
import { ActionBar, PhotoFrame } from '@skills/screen-kit/assets/ScreenKit'
import { TopBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { FirstAnswer } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import {
  cartCount,
  cartTotal,
  CartEmpty,
  CartLine,
  CartSum,
  isCartEmpty,
  lineLimits,
  lineTotal,
  removeLine,
  restoreLine,
  setLineCount,
  type CartLineData,
} from '@skills/screen-kit/assets/ScreenKitCart'
import { SettingsRow } from '@skills/screen-kit/assets/ScreenKitSettings'
import { QuantityStepper } from '@skills/quantity-stepper/assets/QuantityStepper'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { SITE_PHOTOS, sitePhotoSrc } from '../../shared/sitePhotos'
import { defineCopy, useDemoLang } from '../../demoLang'
import { HERE, ORDER, PICKUP_AT, SHOP_LINE, shortName } from './shopApp'
import { dishOf, payFor, price, SHOP } from './siteData'

/* 장바구니 — 손님이 묻는 것은 "언제 받고 얼마지"다. 가장 큰 것은 받는 때(30/600)이고, 내는 돈(24/600)은 셈이 끝나는 자리에 한 번 선다.
 * 메뉴를 사진으로 고른 가게라 담은 것도 사진으로 알아본다 — 사진 64 · 이름·옵션·금액 · 스테퍼. ×는 없고 1개에서 −가 휴지통이 된다.
 * 빼면 같은 자리에 "뺐어요 · 되돌리기"가 남고, 모두 빼면 빈 장바구니가 된다. 해물칼국수는 담아 둔 사이 다 팔린 줄의 예라 맨 아래 한 줄이다.
 * 담은 줄의 배열 하나가 상태이고, 보이는 금액과 개수는 모두 cartLines.ts가 낸다 */

const LINES: CartLineData[] = [
  ...ORDER.map(({ id, count, each }) => ({ id, count, price: each })),
  { id: 'haemul', count: 1, price: payFor(dishOf('haemul')), soldOut: true },
]

const COPY = defineCopy({
  ko: {
    title: '장바구니',
    back: '뒤로',
    whenLabel: '지금 주문하면',
    when: `${PICKUP_AT}에 가져가세요`,
    listLabel: '담은 메뉴',
    options: { bajirak: '보통, 김가루', mandu: '고기' } as Record<string, string | undefined>,
    /** 한국어는 부품의 기본 문구 그대로 */
    lineLabels: { soldOut: '다 팔림' } as ComponentProps<typeof CartLine>['labels'],
    removed: ({ name, count }: { name: string; count: number }) => `${name} ${count}개를 뺐어요`,
    qtyLabel: (name: string) => `${name} 수량`,
    qtyButtons: {
      decrease: (label: string) => `${label} 줄이기`,
      remove: (label: string) => `${label} 삭제`,
      increase: (label: string) => `${label} 늘리기`,
    },
    total: '내는 돈',
    at: '가져갈 때',
    soonest: '가장 빨리',
    pay: '결제',
    card: '국수은행 카드 4821',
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
    whenLabel: 'If you order now',
    when: `Pick up at ${PICKUP_AT}`,
    listLabel: 'Items in your cart',
    options: { bajirak: 'Regular, laver', mandu: 'Pork' } as Record<string, string | undefined>,
    lineLabels: {
      remove: (name: string) => `Remove ${name}`,
      change: 'change options',
      restore: 'Undo',
      soldOut: 'Sold out',
    },
    removed: ({ name, count }: { name: string; count: number }) => `Removed ${name} (${count})`,
    qtyLabel: (name: string) => `${name} quantity`,
    qtyButtons: {
      decrease: (label: string) => `Decrease ${label}`,
      remove: (label: string) => `Remove ${label}`,
      increase: (label: string) => `Increase ${label}`,
    },
    total: 'Total',
    at: 'Pickup time',
    soonest: 'As soon as ready',
    pay: 'Pay with',
    card: 'Noodle Bank card 4821',
    order: (total: string) => `Order · ${total}`,
    orderCount: ' items',
    orderNone: 'Nothing to order right now',
    emptyTitle: 'Your cart is empty',
    emptySub: 'Add a dish you would like to eat',
    emptyAction: 'See the menu',
  },
})

export const CartScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [lines, setLines] = useState<CartLineData[]>(LINES)
  const won = (amount: number) => price({ amount, lang })
  const total = won(cartTotal(lines))
  const empty = isCartEmpty(lines)
  const count = cartCount(lines)

  return (
    <div className="kit-screen kit-app">
      <div className="kit-column">
        <TopBar title={t.title} level={2} backHref={HERE} backLabel={t.back} />
        {!empty && <FirstAnswer label={t.whenLabel} sentence={t.when} sub={`${SHOP.name[lang]}, ${SHOP_LINE[lang]}`} />}
        <ul className="kit-cart" aria-label={t.listLabel}>
          {lines.map((line) => {
            const { id } = line
            const name = dishOf(id).name[lang]
            const remove = () => setLines((prev) => removeLine({ lines: prev, id }))
            return (
              <CartLine
                key={id}
                name={name}
                media={<PhotoFrame src={sitePhotoSrc(id as keyof typeof SITE_PHOTOS)} alt="" />}
                option={t.options[id]}
                // 실제 화면은 상세의 옵션 구역을 시트로 연다 — 데모는 자리만 보인다
                onChangeOption={t.options[id] ? () => {} : undefined}
                count={line.count}
                total={won(lineTotal(line))}
                soldOut={line.soldOut}
                removed={line.removed}
                onRemove={remove}
                onRestore={() => setLines((prev) => restoreLine({ lines: prev, id }))}
                // "손만두 6개 1개를 뺐어요"처럼 두 수가 붙지 않게 짧은 이름으로 말한다
                labels={{ ...t.lineLabels, removed: ({ count }) => t.removed({ name: shortName({ id, lang }), count }) }}
              >
                <QuantityStepper
                  value={line.count}
                  onChange={(count) => setLines((prev) => setLineCount({ lines: prev, id, count }))}
                  onBelowMin={remove}
                  min={1}
                  max={lineLimits(line).max}
                  label={t.qtyLabel(name)}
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
              <a className="kit-button" href={HERE}>
                {t.emptyAction}
              </a>
            }
          />
        ) : (
          <>
            <CartSum size="large" totalLabel={t.total} total={total} />
            <div className="kit-band" />
            <ul className="kit-rows" role="list">
              <SettingsRow label={t.at} value={t.soonest} onClick={() => {}} />
              <SettingsRow label={t.pay} value={t.card} onClick={() => {}} />
            </ul>
            {/* 모두 품절이면 "0원 주문하기" 대신 잠긴 이유를 적는다 */}
            <ActionBar count={count || undefined} countLabel={t.orderCount} label={count ? t.order(total) : t.orderNone} align="center" disabled={!count} />
          </>
        )}
      </div>
    </div>
  )
}
