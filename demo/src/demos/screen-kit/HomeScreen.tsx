import { useState, type CSSProperties } from 'react'
import { ActionBar, ListHead, NoPhoto, PhotoFrame, ProductCell } from '@skills/screen-kit/assets/ScreenKit'
import { AppBar, CategoryRow, SearchField, type CategoryOption } from '@skills/screen-kit/assets/ScreenKitApp'
import { listKindOf } from '@skills/screen-kit/assets/productList'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { IconName } from '@skills/layout-principles/assets/icons'
import { photoSrc, type DishId } from '../../shared/dishes'
import { defineCopy, useDemoLang } from '../../demoLang'
import { ShopTabs } from './AppTabs'

/* 홈·메뉴 목록 — 앱 머리(가게 이름 24/600) · 사실 한 줄(평점 | 픽업 시간) · 회색 채움 검색칸 · 사진 분류 줄 · 목록 머리(개수 + 글자 정렬) ·
 * 상자 없는 상품 격자(사진 모서리 6, 모서리에 붙은 순위 표, 담기 원 ↔ 수량 알약) · 주문 바 · 하단 탭 바.
 * 사진이 주인공이라 이름·보조 줄은 400, 굵은 것은 가게 이름·가격·순위·담은 수뿐이다. 사진을 넓히려고 좌우 여백은 16이다(--kit-app-inline).
 * 사진 없는 메뉴가 가게 전체 메뉴의 4개 중 1개 이하면 격자 그대로 그 칸만 회색 칸 + 선 아이콘, 넘으면 목록 전체를 행 목록으로(listKind).
 * 판정은 가게 전체 메뉴로 한 번 — 전체 9개 중 2개라 격자이고, 만두·음료를 골라도 격자 + 회색 칸 그대로다. 사진 자리를 그림으로 지어 채우지 않는다.
 * 분류 칸의 사진은 그 분류에서 가장 많이 팔린, 사진이 있는 메뉴의 사진이다(다른 분류의 사진을 빌리지 않는다).
 * 음료는 사진이 없어 그 칸만 회색 원 + 선 아이콘이다 — 줄 전체를 칩 줄로 바꾸지 않는다.
 * 주문·후기 수는 이 목록의 정렬 기준(주문 많은 순)이라 칸에 보인다 */

type CategoryId = 'all' | 'noodle' | 'kalguksu' | 'mandu' | 'side' | 'drink'
type MenuId = 'janchi' | 'bibim' | 'deulkkae' | 'memil' | 'bajirak' | 'mandu' | 'kimchiMandu' | 'gamjajeon' | 'yuja'
type SortId = 'popular' | 'price'

const CATEGORIES: CategoryId[] = ['all', 'noodle', 'kalguksu', 'mandu', 'side', 'drink']
/** 사진이 없는 칸의 선 아이콘 — 뜻이 가장 가까운 것. "전체"는 2×2 격자 */
const CATEGORY_ICON: Partial<Record<CategoryId, IconName>> = { all: 'category', drink: 'coffee' }

/** 사진이 없는 메뉴(김치만두·유자차)는 격자에서 회색 칸 + 선 아이콘(뜻이 가장 가까운 것, 없으면 utensils) — 다른 메뉴의 사진을 빌리지 않는다 */
const MENU: {
  id: MenuId
  category: Exclude<CategoryId, 'all'>
  price: number
  originalPrice?: number
  orders: number
  reviews: number
  photo?: DishId
  icon?: IconName
  soldOut?: boolean
}[] = [
  { id: 'janchi', category: 'noodle', price: 7000, orders: 412, reviews: 186, photo: 'janchi' },
  { id: 'bibim', category: 'noodle', price: 7200, originalPrice: 9000, orders: 355, reviews: 151, photo: 'bibim' },
  { id: 'deulkkae', category: 'kalguksu', price: 9500, orders: 298, reviews: 133, photo: 'deulkkae' },
  { id: 'memil', category: 'noodle', price: 9000, orders: 214, reviews: 77, photo: 'memil', soldOut: true },
  { id: 'bajirak', category: 'kalguksu', price: 9500, orders: 271, reviews: 140, photo: 'bajirak' },
  { id: 'mandu', category: 'mandu', price: 7500, orders: 240, reviews: 98, photo: 'mandu' },
  { id: 'kimchiMandu', category: 'mandu', price: 7500, orders: 152, reviews: 51, icon: 'utensils' },
  { id: 'gamjajeon', category: 'side', price: 6000, orders: 187, reviews: 64, photo: 'gamjajeon' },
  { id: 'yuja', category: 'drink', price: 4000, orders: 96, reviews: 23, icon: 'coffee' },
]

/** 분류 칸의 사진 — 그 분류에서 가장 많이 팔린, 사진이 있는 메뉴. 없으면 undefined(그 칸은 아이콘) */
const categoryPhoto = (category: CategoryId): DishId | undefined =>
  MENU.filter((item) => item.category === category && item.photo).sort((a, b) => b.orders - a.orders)[0]?.photo

/** 격자인가 행 목록인가 — 가게 전체 메뉴로 한 번만 잰다. 분류·정렬·검색으로 거른 뒤에도 그 꼴을 유지한다 */
const LIST_KIND = listKindOf({ items: MENU, hasPhoto: (item) => item.photo != null })

const discountOf = ({ price, originalPrice }: { price: number; originalPrice?: number }) =>
  originalPrice ? `${Math.round((1 - price / originalPrice) * 100)}%` : undefined

/** 순위 — 분류를 골라도 가게 전체의 순위다(만두만 보는데 "1위"가 붙으면 거짓이다). 품절은 지금 살 수 없어 뺀다 */
const RANKED = MENU.filter((item) => !item.soldOut)
  .sort((a, b) => b.orders - a.orders)
  .slice(0, 3)
  .map((item) => item.id)

/** 담아 둔 견본 — 잔치국수 1 + 손만두 1 = 14,500원. 수량을 바꾸면 주문 바의 수와 금액이 따라 움직인다 */
const CART: Partial<Record<MenuId, number>> = { janchi: 1, mandu: 1 }

const COPY = defineCopy({
  ko: {
    shop: '성수 국수집',
    rating: '4.8',
    ratingSr: '평점 ',
    reviews: '후기 1,284개',
    pickup: '픽업까지 약 15분',
    searchLabel: '메뉴 검색',
    searchPlaceholder: '메뉴 검색',
    categoriesLabel: '메뉴 분류',
    categories: { all: '전체', noodle: '국수', kalguksu: '칼국수', mandu: '만두', side: '곁들임', drink: '음료' } as Record<CategoryId, string>,
    sortLabel: '정렬',
    sorts: { popular: '주문 많은 순', price: '낮은 가격순' } as Record<SortId, string>,
    count: (n: number) => `메뉴 ${n}개`,
    menu: {
      janchi: '잔치국수',
      bibim: '비빔국수',
      deulkkae: '들깨 칼국수',
      memil: '메밀국수',
      bajirak: '바지락 칼국수',
      mandu: '손만두 6개',
      kimchiMandu: '김치만두 6개',
      gamjajeon: '감자전',
      yuja: '유자차',
    } as Record<MenuId, string>,
    meta: (orders: number, reviews: number) => `주문 ${orders} · 후기 ${reviews}`,
    notes: {
      janchi: '멸치 육수 · 곱빼기 가능',
      bibim: '곱빼기 가능',
      deulkkae: '오늘 3그릇 남음',
      memil: '내일 다시 팔아요',
      bajirak: '2인분부터',
      mandu: '고기',
      kimchiMandu: '김치',
      yuja: '따뜻하게',
    } as Partial<Record<MenuId, string>>,
    price: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    /** 낭독 글자 — 한국어는 부품의 기본값 그대로 */
    cellLabels: {},
    order: (total: string) => `${total} 주문하기`,
    orderCount: '개',
    empty: '이 분류에는 아직 메뉴가 없어요',
    noMatch: (query: string) => `‘${query}’에 맞는 메뉴가 없어요`,
  },
  en: {
    shop: 'Seongsu Noodle House',
    rating: '4.8',
    ratingSr: 'Rating ',
    reviews: '1,284 reviews',
    pickup: 'Pickup in 15 min',
    searchLabel: 'Search the menu',
    searchPlaceholder: 'Search the menu',
    categoriesLabel: 'Menu categories',
    /** 한 줄 66px에 드는 이름 — "Dumplings"는 넘쳐(categoryRowKind가 칩 줄로 돌린다) 단수로 쓴다 */
    categories: { all: 'All', noodle: 'Noodles', kalguksu: 'Knife-cut', mandu: 'Dumpling', side: 'Sides', drink: 'Drinks' } as Record<CategoryId, string>,
    sortLabel: 'Sort',
    sorts: { popular: 'Most ordered', price: 'Lowest price' } as Record<SortId, string>,
    count: (n: number) => (n === 1 ? '1 dish' : `${n} dishes`),
    menu: {
      janchi: 'Feast noodles',
      bibim: 'Spicy mixed noodles',
      deulkkae: 'Perilla knife-cut noodles',
      memil: 'Cold soba',
      bajirak: 'Clam knife-cut noodles',
      mandu: '6 handmade dumplings',
      kimchiMandu: '6 kimchi dumplings',
      gamjajeon: 'Potato pancake',
      yuja: 'Yuja tea',
    } as Record<MenuId, string>,
    meta: (orders: number, reviews: number) => `${orders} orders · ${reviews} reviews`,
    notes: {
      janchi: 'Anchovy broth · Large size',
      bibim: 'Large size available',
      deulkkae: '3 bowls left today',
      memil: 'Back tomorrow',
      bajirak: 'Serves 2 or more',
      mandu: 'Pork',
      kimchiMandu: 'Kimchi',
      yuja: 'Served hot',
    } as Partial<Record<MenuId, string>>,
    price: (n: number) => `₩${n.toLocaleString('en-US')}`,
    cellLabels: {
      add: (name: string) => `Add ${name}`,
      quantity: (name: string) => `${name} in cart`,
      more: (name: string) => `Add one more ${name}`,
      less: (name: string) => `Remove one ${name}`,
      soldOut: 'Sold out',
      discount: 'off',
      original: 'Was',
      rank: { before: 'Popular ', mark: (n: number) => `No. ${n}` },
    },
    order: (total: string) => `Order · ${total}`,
    orderCount: ' items',
    empty: 'No dishes in this category yet',
    noMatch: (query: string) => `No dishes match “${query}”`,
  },
})

export const HomeScreen = () => {
  const t = COPY[useDemoLang()]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryId>('all')
  const [sort, setSort] = useState<SortId>('popular')
  const [cart, setCart] = useState(CART)

  const items = MENU.filter((item) => (category === 'all' || item.category === category) && t.menu[item.id].toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) =>
    sort === 'popular' ? b.orders - a.orders : a.price - b.price,
  )
  const change = (id: MenuId, by: number) => setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) + by) }))
  const count = MENU.reduce((sum, item) => sum + (cart[item.id] ?? 0), 0)
  const total = MENU.reduce((sum, item) => sum + item.price * (cart[item.id] ?? 0), 0)

  return (
    <div className="kit-screen kit-app skd-app" style={{ '--kit-app-inline': '16px' } as CSSProperties}>
      <AppBar title={t.shop} />
      <p className="kit-appbar-sub">
        <b>
          <Icon name="star" size={16} filled className="kit-star" />
          <span className="kit-sr">{t.ratingSr}</span>
          {t.rating}
        </b>
        <span>{t.reviews}</span>
        <span className="kit-sep">{t.pickup}</span>
      </p>
      <SearchField label={t.searchLabel} placeholder={t.searchPlaceholder} value={query} onChange={setQuery} />
      <CategoryRow
        label={t.categoriesLabel}
        value={category}
        onChange={(value) => setCategory(value as CategoryId)}
        options={CATEGORIES.map((id): CategoryOption => {
          const photo = id === 'all' ? undefined : categoryPhoto(id)
          return photo
            ? { value: id, label: t.categories[id], photo: photoSrc(photo) }
            : { value: id, label: t.categories[id], icon: <Icon name={CATEGORY_ICON[id] ?? 'utensils'} size={26} /> }
        })}
      />
      <ListHead
        count={t.count(items.length)}
        sort={{
          label: t.sortLabel,
          value: sort,
          onChange: (value) => setSort(value as SortId),
          options: (['popular', 'price'] as const).map((id) => ({ value: id, label: t.sorts[id] })),
        }}
      />
      {items.length === 0 ? (
        <p className="kit-appbar-sub">{query.trim() ? t.noMatch(query.trim()) : t.empty}</p>
      ) : (
        <ul className={LIST_KIND === 'grid' ? 'kit-grid' : 'kit-list'}>
          {items.map((item) => (
            <ProductCell
              key={item.id}
              layout={LIST_KIND}
              name={t.menu[item.id]}
              href="#/screen-kit"
              price={t.price(item.price)}
              discount={discountOf(item)}
              originalPrice={item.originalPrice ? t.price(item.originalPrice) : undefined}
              meta={t.meta(item.orders, item.reviews)}
              note={t.notes[item.id]}
              rank={sort === 'popular' && RANKED.includes(item.id) ? RANKED.indexOf(item.id) + 1 : undefined}
              soldOut={item.soldOut}
              count={cart[item.id] ?? 0}
              onAdd={() => change(item.id, 1)}
              onRemove={() => change(item.id, -1)}
              labels={t.cellLabels}
              media={
                item.photo ? (
                  <PhotoFrame src={photoSrc(item.photo)} alt="" />
                ) : LIST_KIND === 'grid' ? (
                  <NoPhoto icon={<Icon name={item.icon ?? 'utensils'} size={40} strokeWidth={1.5} />} />
                ) : undefined
              }
            />
          ))}
        </ul>
      )}
      {count > 0 && <ActionBar count={count} countLabel={t.orderCount} label={t.order(t.price(total))} align="center" className="skd-over-tabs" />}
      <ShopTabs current="home" />
    </div>
  )
}
