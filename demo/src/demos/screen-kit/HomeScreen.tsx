import { useState } from 'react'
import { ActionBar, NoPhoto, PhotoFrame, ProductCell } from '@skills/screen-kit/assets/ScreenKit'
import { AppBar, CategoryRow, ChipRow, SearchField, type CategoryOption } from '@skills/screen-kit/assets/ScreenKitApp'
import { listKindOf } from '@skills/screen-kit/assets/productList'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { IconName } from '@skills/layout-principles/assets/icons'
import { photoSrc, type DishId } from '../../shared/dishes'
import { defineCopy, useDemoLang } from '../../demoLang'
import { ShopTabs } from './AppTabs'

/* 홈·메뉴 목록 — 앱 머리(가게 이름 24/800) · 사실 한 줄 · 회색 채움 검색칸 · 사진 분류 줄 · 정렬 칩 줄 ·
 * 구역 머리 · 상자 없는 상품 격자(둥근 사진, 순위·품절 칩, 꼬리표) · 주문 바 · 하단 탭 바.
 * 사진 없는 메뉴가 가게 전체 메뉴의 4개 중 1개 이하면 격자 그대로 그 칸만 회색 칸 + 선 아이콘, 넘으면 목록 전체를 행 목록으로(listKind).
 * 판정은 가게 전체 메뉴로 한 번 — 전체 9개 중 2개라 격자이고, 만두·음료를 골라도 격자 + 회색 칸 그대로다. 사진 자리를 그림으로 지어 채우지 않는다.
 * 분류 칸의 사진은 그 분류에서 가장 많이 팔린, 사진이 있는 메뉴의 사진이다(다른 분류의 사진을 빌리지 않는다).
 * 음료는 사진이 없어 그 칸만 회색 원 + 선 아이콘이다 — 줄 전체를 칩 줄로 바꾸지 않는다.
 * 고른 분류는 사진 둘레 고리 + 굵은 이름, 채운 고름은 정렬 칩 줄 하나다 */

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
  popularity: number
  photo?: DishId
  icon?: IconName
  soldOut?: boolean
}[] = [
  { id: 'janchi', category: 'noodle', price: 7000, popularity: 9, photo: 'janchi' },
  { id: 'bibim', category: 'noodle', price: 7200, originalPrice: 9000, popularity: 8, photo: 'bibim' },
  { id: 'deulkkae', category: 'kalguksu', price: 9500, popularity: 7, photo: 'deulkkae' },
  { id: 'memil', category: 'noodle', price: 9000, popularity: 6, photo: 'memil', soldOut: true },
  { id: 'bajirak', category: 'kalguksu', price: 9500, popularity: 5, photo: 'bajirak' },
  { id: 'mandu', category: 'mandu', price: 7500, popularity: 4, photo: 'mandu' },
  { id: 'kimchiMandu', category: 'mandu', price: 7500, popularity: 3, icon: 'utensils' },
  { id: 'gamjajeon', category: 'side', price: 6000, popularity: 2, photo: 'gamjajeon' },
  { id: 'yuja', category: 'drink', price: 4000, popularity: 1, icon: 'coffee' },
]

/** 분류 칸의 사진 — 그 분류에서 가장 많이 팔린, 사진이 있는 메뉴. 없으면 undefined(그 칸은 아이콘) */
const categoryPhoto = (category: CategoryId): DishId | undefined =>
  MENU.filter((item) => item.category === category && item.photo).sort((a, b) => b.popularity - a.popularity)[0]?.photo

/** 격자인가 행 목록인가 — 가게 전체 메뉴로 한 번만 잰다. 분류·정렬·검색으로 거른 뒤에도 그 꼴을 유지한다 */
const LIST_KIND = listKindOf({ items: MENU, hasPhoto: (item) => item.photo != null })

const discountOf = ({ price, originalPrice }: { price: number; originalPrice?: number }) =>
  originalPrice ? `${Math.round((1 - price / originalPrice) * 100)}%` : undefined

/** 장바구니 견본 — 잔치국수 1 + 손만두 1 = 14,500원. 주문 바의 수량·금액을 여기서 센다 */
const CART: MenuId[] = ['janchi', 'mandu']

const COPY = defineCopy({
  ko: {
    shop: '성수 국수집',
    wish: '가게 찜하기',
    /** 배지 숫자 앞뒤의 낭독 글자 — 보이는 숫자가 링크 이름 안에 낱말로 든다(aria-label로 덮지 않는다) */
    cart: { before: '장바구니, 담은 메뉴 ', after: '개' },
    rating: '4.8',
    ratingSr: '평점 ',
    reviews: '후기 1,284',
    pickup: '픽업 15분',
    place: '성수동 2가',
    searchLabel: '메뉴 검색',
    searchPlaceholder: '메뉴를 찾아보세요',
    categoriesLabel: '메뉴 분류',
    categories: { all: '전체', noodle: '국수', kalguksu: '칼국수', mandu: '만두', side: '곁들임', drink: '음료' } as Record<CategoryId, string>,
    sortLabel: '정렬',
    filter: '필터',
    sorts: { popular: '인기순', price: '낮은 가격순' } as Record<SortId, string>,
    section: { popular: '오늘 많이 찾은 메뉴', price: '가격이 낮은 메뉴' } as Record<SortId, string>,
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
    tags: {
      janchi: ['멸치 육수', '곱빼기 가능'],
      bibim: ['포장 할인'],
      memil: ['내일 다시 팔아요'],
      bajirak: ['2인분부터'],
      mandu: ['고기'],
      kimchiMandu: ['김치'],
      yuja: ['따뜻하게'],
    } as Partial<Record<MenuId, string[]>>,
    low: { deulkkae: '오늘 3그릇 남았어요' } as Partial<Record<MenuId, string>>,
    price: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    cellLabels: { add: (name: string) => `${name} 담기`, soldOut: '품절', discount: '할인', original: '정가', rank: (n: number) => `인기 ${n}위` },
    order: (count: number, total: string) => `${count}개 · ${total} 주문하기`,
    empty: '이 분류에는 아직 메뉴가 없어요',
  },
  en: {
    shop: 'Seongsu Noodle House',
    wish: 'Save this shop',
    cart: { before: 'Cart, ', after: ' items' },
    rating: '4.8',
    ratingSr: 'Rating ',
    reviews: '1,284 reviews',
    pickup: 'Pickup in 15 min',
    place: 'Seongsu-dong',
    searchLabel: 'Search the menu',
    searchPlaceholder: 'Search dishes',
    categoriesLabel: 'Menu categories',
    /** 한 줄 66px에 드는 이름 — "Dumplings"는 넘쳐(categoryRowKind가 칩 줄로 돌린다) 단수로 쓴다 */
    categories: { all: 'All', noodle: 'Noodles', kalguksu: 'Knife-cut', mandu: 'Dumpling', side: 'Sides', drink: 'Drinks' } as Record<CategoryId, string>,
    sortLabel: 'Sort',
    filter: 'Filter',
    sorts: { popular: 'Popular', price: 'Lowest price' } as Record<SortId, string>,
    section: { popular: 'Popular today', price: 'Lowest price first' } as Record<SortId, string>,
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
    tags: {
      janchi: ['Anchovy broth', 'Large size'],
      bibim: ['Takeout deal'],
      memil: ['Back tomorrow'],
      bajirak: ['Serves 2+'],
      mandu: ['Pork'],
      kimchiMandu: ['Kimchi'],
      yuja: ['Served hot'],
    } as Partial<Record<MenuId, string[]>>,
    low: { deulkkae: '3 bowls left today' } as Partial<Record<MenuId, string>>,
    price: (n: number) => `₩${n.toLocaleString('en-US')}`,
    cellLabels: { add: (name: string) => `Add ${name}`, soldOut: 'Sold out', discount: 'off', original: 'Was', rank: (n: number) => `No. ${n} popular` },
    order: (count: number, total: string) => `Order ${count} · ${total}`,
    empty: 'No dishes in this category yet',
  },
})

export const HomeScreen = () => {
  const t = COPY[useDemoLang()]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryId>('all')
  const [sort, setSort] = useState<SortId>('popular')

  const items = MENU.filter((item) => (category === 'all' || item.category === category) && t.menu[item.id].toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) =>
    sort === 'popular' ? b.popularity - a.popularity : a.price - b.price,
  )
  // 순위 칩은 인기순으로 볼 때 위 세 칸만 — 순위가 화면의 뜻일 때만 붙인다
  const ranked = sort === 'popular' ? items.filter((item) => !item.soldOut).slice(0, 3).map((item) => item.id) : []
  const total = CART.reduce((sum, id) => sum + (MENU.find((item) => item.id === id)?.price ?? 0), 0)

  return (
    <div className="kit-screen kit-app skd-app">
      <AppBar
        title={t.shop}
        actions={
          <>
            <button type="button" className="kit-icon-button" aria-label={t.wish}>
              <Icon name="heart" />
            </button>
            <a className="kit-icon-button" href="#/screen-kit">
              <Icon name="cart" />
              <span className="kit-sr">{t.cart.before}</span>
              <span className="kit-count">{CART.length}</span>
              <span className="kit-sr">{t.cart.after}</span>
            </a>
          </>
        }
      />
      <p className="kit-appbar-sub">
        <b>
          <Icon name="star" size={16} filled />
          <span className="kit-sr">{t.ratingSr}</span>
          {t.rating}
        </b>
        <span>{t.reviews}</span>
        <span aria-hidden="true">·</span>
        <span>{t.pickup}</span>
        <span aria-hidden="true">·</span>
        <span>{t.place}</span>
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
      <ChipRow
        label={t.sortLabel}
        value={sort}
        onChange={(value) => setSort(value as SortId)}
        leading={
          <button type="button" className="kit-chip">
            <Icon name="filter" size={16} strokeWidth={2} />
            {t.filter}
          </button>
        }
        options={(['popular', 'price'] as const).map((id) => ({ value: id, label: t.sorts[id] }))}
      />
      <div className="kit-block-head" data-inset="">
        <h2 className="kit-block-title">{t.section[sort]}</h2>
        <p className="kit-block-aside">{t.count(items.length)}</p>
      </div>
      {items.length === 0 ? (
        <p className="kit-appbar-sub">{t.empty}</p>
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
              note={t.low[item.id]}
              noteTone={t.low[item.id] ? 'danger' : undefined}
              rank={ranked.includes(item.id) ? ranked.indexOf(item.id) + 1 : undefined}
              tags={t.tags[item.id]}
              soldOut={item.soldOut}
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
      <ActionBar label={t.order(CART.length, t.price(total))} align="center" className="skd-over-tabs" />
      <ShopTabs current="home" />
    </div>
  )
}
