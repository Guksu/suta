import { useState, type CSSProperties } from 'react'
import { ActionBar, PhotoFrame, ProductCell } from '@skills/screen-kit/assets/ScreenKit'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { FirstShelf, FirstStatus } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { NextSection } from '@skills/screen-kit/assets/ScreenKitAppNext'
import { SITE_PHOTOS, sitePhotoAlt, sitePhotoSrc } from '../../shared/sitePhotos'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { Lang } from '../../i18n'
import { ShopMenu, ShopTabs } from './AppTabs'
import { cookNote, HERE, IN_POT, MAIN, MINUTES_LEFT, namesOf, ORDER, PICKUP_AT, SHOP_LINE, shortName } from './shopApp'
import { dishOf, MENU, payFor, price, SHOP } from './siteData'

/* 홈 — 손님이 묻는 것이 때에 따라 다르다. 그래서 첫 덩어리가 바뀐다.
 *   주문 전      "뭐 먹지"          가장 큰 것은 닭칼국수 사진 한 장(390×260)과 그 값. 나머지 여덟은 두 열로 바로 이어진다
 *   끓이는 중    "언제 가면 되지"    가장 큰 것은 18:57과 지금 솥에 든 손만두 사진. 메뉴는 그 아래로 내려가고, 방금 시킨 셋은 목록에서 뺀다(같은 사진이 두 번 나오지 않는다)
 * 메뉴가 아홉 개뿐이라 검색칸·분류·정렬을 두지 않는다 — 두 번 넘기면 끝이 보인다. 다 팔린 것은 맨 뒤에 있다 */

const COPY = defineCopy({
  ko: {
    lead: '오늘의 칼국수',
    others: '다른 메뉴',
    doing: (name: string) => `${name} 삶는 중, ${MINUTES_LEFT}분 남음`,
    ready: `${PICKUP_AT}에 가져가세요`,
    order: (total: string) => `${total} 주문하기`,
    countLabel: '개',
    shelf: {},
    cell: {},
  },
  en: {
    lead: 'Knife-cut noodles',
    others: 'More dishes',
    doing: (name: string) => `${name} in the pot, ${MINUTES_LEFT} min left`,
    ready: `Pick up at ${PICKUP_AT}`,
    order: (total: string) => `Order · ${total}`,
    countLabel: ' items',
    shelf: { add: 'Add', more: 'One more', less: 'One less', quantity: (name: string) => `${name} quantity`, picked: ({ name, count }: { name: string; count: number }) => `${name}, ${count} added, change quantity` },
    cell: {
      add: (name: string) => `Add ${name}`,
      quantity: (name: string) => `${name} in your cart`,
      more: (name: string) => `Add one more ${name}`,
      less: (name: string) => `Remove one ${name}`,
      inCart: { before: ', ', after: ' in your cart' },
      soldOut: 'Sold out',
      discount: 'Discount',
      original: 'Original price',
    },
  },
})

const LEAD = 'kal'
const ORDERED = ORDER.map(({ id }) => id)
const START = Object.fromEntries(ORDER.map(({ id, count }) => [id, count]))
/** 바지락칼국수는 김가루를 더한 값으로 담겨 있다 — 장바구니와 같은 금액이 나오게 */
const EACH = Object.fromEntries(MENU.map((dish) => [dish.id, ORDER.find(({ id }) => id === dish.id)?.each ?? payFor(dish)]))

type MenuGridProps = { ids: string[]; lang: Lang; counts: Record<string, number>; onAdd: (id: string) => void; onRemove: (id: string) => void }

/** 두 열 사진 격자 — 이름·값·삶는 시간. 넓은 화면에서는 네 열 */
const MenuGrid = ({ ids, lang, counts, onAdd, onRemove }: MenuGridProps) => (
  <ul className="kit-grid" role="list">
    {ids.map(dishOf).map((dish) => (
      <ProductCell
        key={dish.id}
        name={dish.name[lang]}
        href={HERE}
        price={price({ amount: payFor(dish), lang })}
        discount={dish.sale && `${Math.round((1 - dish.sale / dish.amount) * 100)}%`}
        originalPrice={dish.sale && price({ amount: dish.amount, lang })}
        note={dish.soldOut ? undefined : cookNote({ id: dish.id, lang })}
        media={<PhotoFrame src={sitePhotoSrc(dish.id as keyof typeof SITE_PHOTOS)} alt="" />}
        soldOut={Boolean(dish.soldOut)}
        count={counts[dish.id] ?? 0}
        onAdd={dish.soldOut ? undefined : () => onAdd(dish.id)}
        // 옵션을 고른 메뉴는 여기서 빼지 않는다 — 어느 옵션을 뺄지 알 수 없어 개수만 보인다
        onRemove={dish.id === MAIN ? undefined : () => onRemove(dish.id)}
        labels={COPY[lang].cell}
      />
    ))}
  </ul>
)

export const HomeScreen = ({ cooking = false }: { cooking?: boolean }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  // 이미 시킨 것은 장바구니에 없다 — 기다리는 동안은 빈 채로 시작한다
  const [counts, setCounts] = useState<Record<string, number>>(cooking ? {} : START)
  const change = (step: number) => (id: string) => setCounts((now) => ({ ...now, [id]: Math.max(0, (now[id] ?? 0) + step) }))
  const count = Object.values(counts).reduce((sum, one) => sum + one, 0)
  const total = price({ amount: Object.entries(counts).reduce((sum, [id, one]) => sum + EACH[id] * one, 0), lang })
  const rest = MENU.map(({ id }) => id).filter((id) => (cooking ? !ORDERED.includes(id) : id !== LEAD))
  const lead = dishOf(LEAD)
  const grid = <MenuGrid ids={rest} lang={lang} counts={counts} onAdd={change(1)} onRemove={change(-1)} />

  return (
    <div className="kit-screen kit-app skd-app skd-shop" style={{ '--kit-app-inline': '16px', '--kit-first-scene-ratio': '390 / 260' } as CSSProperties}>
      <AppBar title={SHOP.name[lang]} level={2} actions={<ShopMenu current="home" />} />
      {cooking ? (
        <>
          <FirstStatus
            doing={t.doing(shortName({ id: IN_POT, lang }))}
            when={t.ready}
            href={HERE}
            photo={{ src: sitePhotoSrc(IN_POT), alt: sitePhotoAlt({ id: IN_POT, lang }) }}
            left={namesOf({ lines: ORDER, lang })}
          />
          <NextSection title={t.others} edge="band">
            {grid}
          </NextSection>
        </>
      ) : (
        <>
          <p className="kit-appbar-sub">{SHOP_LINE[lang]}</p>
          <FirstShelf
            label={t.lead}
            items={[{ id: LEAD, name: lead.name[lang], price: price({ amount: payFor(lead), lang }), scene: sitePhotoSrc('kal'), note: cookNote({ id: LEAD, lang }), href: HERE }]}
            counts={counts}
            onAdd={change(1)}
            onRemove={change(-1)}
            words={t.shelf}
          />
          {grid}
        </>
      )}
      {count > 0 && <ActionBar className="skd-over-tabs" count={count} countLabel={t.countLabel} label={t.order(total)} align="center" />}
      <ShopTabs current="home" />
    </div>
  )
}
