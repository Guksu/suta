import { BottomNav } from '@skills/bottom-nav/assets/BottomNav'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 앱 화면 데모의 하단 탭 바 — bottom-nav 패턴을 그대로 쓴다(높이 60·라벨 600·현재 탭 700 + 채운 아이콘).
 * 데모 안에서는 이동하지 않는다(누르면 기본 이동만 막는다) */

type ShopTab = 'home' | 'search' | 'orders' | 'wish' | 'my'
type OwnerTab = 'home' | 'orders' | 'menu' | 'sales' | 'more'

const SHOP = [
  { id: 'home', icon: <Icon name="home" />, currentIcon: <Icon name="home" filled /> },
  { id: 'search', icon: <Icon name="search" /> },
  { id: 'orders', icon: <Icon name="file" /> },
  { id: 'wish', icon: <Icon name="heart" />, currentIcon: <Icon name="heart" filled /> },
  { id: 'my', icon: <Icon name="user" />, currentIcon: <Icon name="user" filled /> },
] as const

const OWNER = [
  { id: 'home', icon: <Icon name="home" />, currentIcon: <Icon name="home" filled /> },
  { id: 'orders', icon: <Icon name="file" /> },
  { id: 'menu', icon: <Icon name="bowl" /> },
  { id: 'sales', icon: <Icon name="chart" /> },
  { id: 'more', icon: <Icon name="menu" /> },
] as const

const COPY = defineCopy({
  ko: {
    label: '주요 메뉴',
    shop: { home: '홈', search: '검색', orders: '주문 내역', wish: '찜', my: '내 정보' } as Record<ShopTab, string>,
    owner: { home: '홈', orders: '주문', menu: '메뉴', sales: '매출', more: '더보기' } as Record<OwnerTab, string>,
    badge: { count: (n: number) => `새 항목 ${n}개`, overflow: '새 항목 99개 이상', dot: '새 소식 있음' },
  },
  en: {
    label: 'Main menu',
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
      label={t.label}
      path={`/${current}`}
      badgeLabels={t.badge}
      onNavigate={stay}
      onReselect={() => {}}
      items={SHOP.map((tab) => ({ href: `/${tab.id}`, label: t.shop[tab.id], icon: tab.icon, currentIcon: 'currentIcon' in tab ? tab.currentIcon : undefined }))}
    />
  )
}

export const OwnerTabs = ({ current }: { current: OwnerTab }) => {
  const t = COPY[useDemoLang()]
  return (
    <BottomNav
      label={t.label}
      path={`/${current}`}
      badgeLabels={t.badge}
      onNavigate={stay}
      onReselect={() => {}}
      items={OWNER.map((tab) => ({ href: `/${tab.id}`, label: t.owner[tab.id], icon: tab.icon, currentIcon: 'currentIcon' in tab ? tab.currentIcon : undefined }))}
    />
  )
}
