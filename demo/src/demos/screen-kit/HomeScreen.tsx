import { useState, type CSSProperties } from 'react'
import { ActionBar, PhotoFrame, ProductCell } from '@skills/screen-kit/assets/ScreenKit'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { FirstDone, FirstShelf } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { SITE_PHOTOS, sitePhotoSrc } from '../../shared/sitePhotos'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { Lang } from '../../i18n'
import { ShopMenu, ShopTabs } from './AppTabs'
import { cookNote, HERE, IN_POT, MAIN, MINUTES_LEFT, ORDER, PICKUP_AT, SHOP_LINE, shortName } from './shopApp'
import { boilOf, dishOf, MENU, payFor, price, SHOP } from './siteData'

/* 홈 — 손님이 묻는 것은 "뭐 먹지, 지금 시키면 언제 되지"다. 가장 큰 것은 닭칼국수 사진 한 장(390×236)과 그 이름이고, 되는 때는 가게 이름 바로 아래 한 줄에 적는다.
 * 끓이는 중이면 그 한 줄이 "18:57에 가져가세요" 72 한 줄로 바뀐다 — 주문 화면의 큰 덩어리를 줄인 것이고, 메뉴는 그대로 이어진다.
 * 담기는 모두 같은 원이다. 안 담은 것은 흰 원의 +, 담은 것은 검은 원의 숫자, 누른 칸 하나만 잠깐 펼쳐진다. 면 양을 골라야 하는 바지락칼국수의 원은 상세를 연다.
 * 메뉴가 아홉 개뿐이라 검색칸·분류·정렬을 두지 않는다 — 두 번 넘기면 끝이 보인다. 다 팔린 것은 맨 뒤에 있다 */

const COPY = defineCopy({
  ko: {
    lead: '오늘의 칼국수',
    /** 되는 때만 진하게 — 앞뒤 글자는 한 덩어리로 흘러야 쉼표가 벌어지지 않는다 */
    now: ['지금 주문하면 ', PICKUP_AT, `, ${SHOP_LINE.ko}`],
    leadNote: (minutes: number) => `${minutes}분 삶아 바로 담음`,
    doing: (name: string) => `${name} 삶는 중, ${MINUTES_LEFT}분 남음`,
    ready: `${PICKUP_AT}에 가져가세요`,
    order: (total: string) => `${total} 주문하기`,
    countLabel: '개',
    shelf: {},
    cell: {},
  },
  en: {
    lead: 'Knife-cut noodles',
    now: ['Order now for ', PICKUP_AT, `, ${SHOP_LINE.en}`],
    leadNote: (minutes: number) => `Boiled fresh, ${minutes} min`,
    doing: (name: string) => `${name} in the pot, ${MINUTES_LEFT} min left`,
    ready: `Pick up at ${PICKUP_AT}`,
    order: (total: string) => `Order · ${total}`,
    countLabel: ' items',
    shelf: { add: 'Add', more: 'One more', less: 'One less', quantity: (name: string) => `${name} quantity`, picked: ({ name, count }: { name: string; count: number }) => `${name}, ${count} added, change quantity` },
    cell: {
      add: (name: string) => `Add ${name}`,
      pick: (name: string) => `Choose options for ${name}`,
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
        // 면 양을 고르는 메뉴는 여기서 담거나 빼지 않는다 — 원이 상세를 연다
        {...(dish.id === MAIN ? { pickHref: HERE } : !dish.soldOut && { onAdd: () => onAdd(dish.id), onRemove: () => onRemove(dish.id) })}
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
  const rest = MENU.map(({ id }) => id).filter((id) => id !== LEAD)
  const lead = dishOf(LEAD)

  return (
    <div className="kit-screen kit-app skd-app skd-shop" style={{ '--kit-first-scene-ratio': '390 / 236' } as CSSProperties}>
      <AppBar title={SHOP.name[lang]} level={2} answer={cooking ? t.ready : `${t.now[0]}${t.now[1]}`} actions={<ShopMenu current="home" />} />
      {cooking ? (
        <FirstDone href={HERE} title={t.ready} sub={t.doing(shortName({ id: IN_POT, lang }))} photo={{ src: sitePhotoSrc('cook-phone') }} />
      ) : (
        <p className="kit-appbar-sub">
          <span>
            {t.now[0]}
            <b>{t.now[1]}</b>
            {t.now[2]}
          </span>
        </p>
      )}
      <FirstShelf
        label={t.lead}
        items={[{ id: LEAD, name: lead.name[lang], price: price({ amount: payFor(lead), lang }), scene: sitePhotoSrc('kal'), note: t.leadNote(boilOf(LEAD)?.minutes ?? 0), href: HERE }]}
        counts={counts}
        onAdd={change(1)}
        onRemove={change(-1)}
        words={t.shelf}
      />
      <MenuGrid ids={rest} lang={lang} counts={counts} onAdd={change(1)} onRemove={change(-1)} />
      {count > 0 && <ActionBar className="skd-over-tabs" count={count} countLabel={t.countLabel} label={t.order(total)} align="center" />}
      <ShopTabs current="home" />
    </div>
  )
}
