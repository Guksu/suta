import { useState } from 'react'
import { SiteHero, SiteMenu, SiteParts, SitePhoneBar, SiteSplit, SiteStore, type SiteAddedItem, type SiteMenuEntry } from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import { DELIVERY, dishOf, dishPath, MENU, MENU_CATEGORIES, PATH, payFor, PICKUP, price, ROOMS, SETS, SHOP } from './siteData'
import { Lines, sitePhoto, SiteScreen, useSiteCart, type SiteFrame } from './siteShell'

/* 가게 홈 — 그날의 메뉴 하나를 폭 전체 사진으로 열고, 그 아래가 메뉴 격자다. 정기배송·매장은 그다음에 한 번씩만 나온다. */

const COPY = defineCopy({
  ko: {
    screen: '가게 홈',
    heroLight: '찬바람 부는 날엔',
    hero: '뜨끈한 잔치국수',
    heroLead: ['아침마다 멸치와 다시마로 육수를 내요.', '포장하면 면과 육수를 따로 담아 드려요.'],
    heroAdd: '잔치국수 담기',
    heroAddShort: (price: string) => `${price} 담기`,
    menu: '메뉴',
    all: '전체',
    menuLabels: { add: (name: string) => `${name} 담기`, count: (count: number) => `메뉴 ${count}개`, original: '정가', discount: '할인' },
    added: (count: number) => `담았어요. 모두 ${count}개예요.`,
    delivery: '생면 정기배송',
    deliveryLead: ['밤에 뽑은 면을 육수, 고명과 함께 새벽에 보내 드려요.', '집을 비우는 주에는 건너뛰어도 괜찮아요.'],
    deliveryAction: '정기배송 신청하기',
    shop: '매장',
    hours: '영업 시간',
    rooms: '별실',
    roomsValue: '4명, 8명, 12명 방이 하나씩',
    roomsNote: (price: string) => `1시간 ${price}부터`,
    directions: '오시는 길',
    book: '별실 예약',
    cart: '장바구니 보기',
    order: '주문',
  },
  en: {
    screen: 'Shop home',
    heroLight: 'On a chilly day,',
    hero: 'hot feast noodles',
    heroLead: ['Anchovy and kelp broth, made each morning.', 'To go, noodles and broth are packed apart.'],
    heroAdd: 'Add feast noodles',
    heroAddShort: (price: string) => `Add for ${price}`,
    menu: 'Menu',
    all: 'All',
    menuLabels: { add: (name: string) => `Add ${name}`, count: (count: number) => `${count} dishes`, original: 'Regular price', discount: 'off' },
    added: (count: number) => `Added. ${count} items in all.`,
    delivery: 'Fresh noodles, delivered weekly',
    deliveryLead: ['Noodles, broth and toppings at your door before dawn.', 'Away for a week? Just skip it.'],
    deliveryAction: 'Start weekly delivery',
    shop: 'Visit us',
    hours: 'Hours',
    rooms: 'Rooms',
    roomsValue: 'For 4, 8 and 12 people',
    roomsNote: (price: string) => `From ${price} an hour`,
    directions: 'Directions',
    book: 'Book a room',
    cart: 'View cart',
    order: 'Order',
  },
})

/** 첫 화면이 내세우는 메뉴 */
const TODAY = dishOf('janchi')

export const StoreScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const cart = useSiteCart()
  const [added, setAdded] = useState<SiteAddedItem | null>(null)
  const won = (amount: number) => price({ amount, lang })
  const photo = (spot: Parameters<typeof sitePhoto>[0]['spot'], alt?: string) => sitePhoto({ spot, lang, frame, alt })

  const add = (id: string) => {
    const dish = dishOf(id)
    cart.add({ amount: payFor(dish) })
    const count = cart.count + 1
    setAdded({ key: count, name: dish.name[lang], detail: t.added(count), photo: photo(dish.spot, '') })
  }

  const items: SiteMenuEntry[] = MENU.map((dish) => ({
    id: dish.id,
    name: dish.name[lang],
    price: won(payFor(dish)),
    ...(dish.sale && { originalPrice: won(dish.amount), discount: `${Math.round((1 - dish.sale / dish.amount) * 100)}%` }),
    note: dish.note?.[lang],
    category: dish.category,
    href: dishPath(dish.id),
    // 이름이 바로 아래 있어 대체 글은 비운다
    photo: photo(dish.spot, ''),
    feature: dish.feature,
    soldOut: dish.soldOut?.[lang],
  }))

  return (
    <SiteScreen
      name={t.screen}
      current="menu"
      pickup
      header={{ added, onAddedClose: () => setAdded(null) }}
      bar={<SitePhoneBar label={t.cart} total={won(cart.total)} href={PATH.cart} regionLabel={`${t.screen} ${t.order}`} />}
    >
      <SiteHero
        photo={photo('homeHero')}
        titleLight={t.heroLight}
        title={t.hero}
        lead={<Lines of={t.heroLead} />}
        action={{ label: t.heroAdd, value: won(payFor(TODAY)), phoneLabel: t.heroAddShort(won(payFor(TODAY))), onClick: () => add(TODAY.id) }}
      />
      <SiteMenu
        title={t.menu}
        allLabel={t.all}
        note={PICKUP.until[lang]}
        categories={MENU_CATEGORIES.map(({ id, label }) => ({ id, label: label[lang] }))}
        items={items}
        labels={t.menuLabels}
        onAdd={(item) => add(item.id)}
      />
      <SiteSplit space="far" photo={photo('homeNoodles')} title={t.delivery} lead={<Lines of={t.deliveryLead} />}>
        <SiteParts kind="set" items={[{ name: SETS[0].label[lang], detail: DELIVERY.cadence[lang], value: won(SETS[0].amount) }]} />
        <a className="kit-button" href={PATH.subscribe}>
          {t.deliveryAction}
        </a>
      </SiteSplit>
      <SiteStore
        id="store"
        title={t.shop}
        photo={photo('homeRoom')}
        facts={[
          { label: SHOP.branch[lang], value: SHOP.address[lang], note: SHOP.walk[lang] },
          { label: t.hours, value: SHOP.hours[lang], note: SHOP.closed[lang] },
          { label: t.rooms, value: t.roomsValue, note: t.roomsNote(won(ROOMS.window.hourly)) },
        ]}
        link={{ label: t.directions, href: PATH.directions }}
        action={{ label: t.book, href: PATH.room }}
      />
    </SiteScreen>
  )
}
