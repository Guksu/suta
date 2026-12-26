import { BottomNav } from '@skills/bottom-nav/assets/BottomNav'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 앱 화면 데모의 하단 탭 바 — bottom-nav 패턴을 그대로 쓴다(높이 52·라벨 500·현재 탭 600, 주 글자색).
 * 현재 탭도 선 아이콘 그대로다 — 영수증·막대·메뉴는 채운 꼴이 없어, 집·하트만 채우면 탭을 오갈 때 현재 표시의 규칙이 바뀐다.
 * 데모 안에서는 이동하지 않는다(누르면 기본 이동만 막는다).
 * 데모 한 페이지에 화면이 여럿이라 탭 바의 이름에 화면 이름을 넣는다 — 이름이 같으면 낭독기의 목록에서 가려낼 수 없다. 앱 하나라면 "주요 메뉴"면 된다 */

type ShopTab = 'home' | 'search' | 'orders' | 'wish' | 'my'
type OwnerTab = 'home' | 'orders' | 'menu' | 'sales' | 'more'

const SHOP = [
  { id: 'home', icon: <Icon name="home" /> },
  { id: 'search', icon: <Icon name="search" /> },
  { id: 'orders', icon: <Icon name="receipt" /> },
  { id: 'wish', icon: <Icon name="heart" /> },
  { id: 'my', icon: <Icon name="user" /> },
] as const

const OWNER = [
  { id: 'home', icon: <Icon name="home" /> },
  { id: 'orders', icon: <Icon name="receipt" /> },
  { id: 'menu', icon: <Icon name="bowl" /> },
  { id: 'sales', icon: <Icon name="chart" /> },
  { id: 'more', icon: <Icon name="menu" /> },
] as const

const COPY = defineCopy({
  ko: {
    shopLabel: (tab: string) => `손님 앱 ${tab} 화면 주요 메뉴`,
    ownerLabel: (tab: string) => `사장님 앱 ${tab} 화면 주요 메뉴`,
    shop: { home: '홈', search: '검색', orders: '주문 내역', wish: '찜', my: '내 정보' } as Record<ShopTab, string>,
    owner: { home: '홈', orders: '주문', menu: '메뉴', sales: '매출', more: '더보기' } as Record<OwnerTab, string>,
    badge: { count: (n: number) => `새 항목 ${n}개`, overflow: '새 항목 99개 이상', dot: '새 소식 있음' },
  },
  en: {
    shopLabel: (tab: string) => `Customer app main menu, ${tab}`,
    ownerLabel: (tab: string) => `Owner app main menu, ${tab}`,
    shop: { home: 'Home', search: 'Search', orders: 'Orders', wish: 'Saved', my: 'Me' } as Record<ShopTab, string>,
    owner: { home: 'Home', orders: 'Orders', menu: 'Menu', sales: 'Sales', more: 'More' } as Record<OwnerTab, string>,
    badge: { count: (n: number) => `${n} new`, overflow: '99+ new', dot: 'New updates' },
  },
})

const stay = ({ event }: { event: { preventDefault: () => void } }) => event.preventDefault()

export const ShopTabs = ({ current }: { current: ShopTab }) => {
  const t = COPY[useDemoLang()]
  return (
    <BottomNav
      label={t.shopLabel(t.shop[current])}
      path={`/${current}`}
      badgeLabels={t.badge}
      onNavigate={stay}
      onReselect={() => {}}
      items={SHOP.map((tab) => ({ href: `/${tab.id}`, label: t.shop[tab.id], icon: tab.icon }))}
    />
  )
}

export const OwnerTabs = ({ current }: { current: OwnerTab }) => {
  const t = COPY[useDemoLang()]
  return (
    <BottomNav
      label={t.ownerLabel(t.owner[current])}
      path={`/${current}`}
      badgeLabels={t.badge}
      onNavigate={stay}
      onReselect={() => {}}
      items={OWNER.map((tab) => ({ href: `/${tab.id}`, label: t.owner[tab.id], icon: tab.icon }))}
    />
  )
}
