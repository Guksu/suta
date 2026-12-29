import { BottomNav } from '@skills/bottom-nav/assets/BottomNav'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 앱 화면 데모의 하단 탭 바 — bottom-nav 패턴을 그대로 쓴다(높이 52·라벨 500·현재 탭 600, 주 글자색).
 * 손님 앱은 네 칸이다 — 메뉴가 아홉 개뿐인 가게라 검색과 찜은 두지 않는다. 넓은 창에서는 같은 네 곳이 머리 오른쪽의 글자 메뉴(ShopMenu)로 간다.
 * 고른 탭만 채운 아이콘이다(바깥 틀의 data-suta-nav="fill"). 고른 색은 손님 앱이 거의 검정, 수업 앱과 커뮤니티가 강조색이다 —
 * 탭 바 여섯이 모두 같은 모습이면 앱 넷이 한 회사로 보인다. 서비스 이름을 고르면 그 이름이 정한 꼴이 이긴다(screen-kit-demo.css).
 * 데모 안에서는 이동하지 않는다(누르면 기본 이동만 막는다).
 * 데모 한 페이지에 화면이 여럿이라 탭 바의 이름에 화면 이름을 넣는다 — 이름이 같으면 낭독기의 목록에서 가려낼 수 없다. 앱 하나라면 "주요 메뉴"면 된다 */

type ShopTab = 'home' | 'orders' | 'bookings' | 'my'
type OwnerTab = 'home' | 'orders' | 'menu' | 'sales' | 'more'
type ClassTab = 'today' | 'courses' | 'review' | 'my'
type TownTab = 'posts' | 'groups' | 'notes' | 'my'

const SHOP = [
  { id: 'home', icon: <Icon name="bowl" withSolid /> },
  { id: 'orders', icon: <Icon name="receipt" withSolid /> },
  { id: 'bookings', icon: <Icon name="calendar-check" withSolid /> },
  { id: 'my', icon: <Icon name="user" withSolid /> },
] as const

const OWNER = [
  { id: 'home', icon: <Icon name="home" withSolid /> },
  { id: 'orders', icon: <Icon name="receipt" withSolid /> },
  { id: 'menu', icon: <Icon name="bowl" withSolid /> },
  { id: 'sales', icon: <Icon name="chart" withSolid /> },
  { id: 'more', icon: <Icon name="menu" withSolid /> },
] as const

/** 수업 앱 — 넓은 창에서는 같은 네 곳이 머리의 글자 메뉴(ClassMenu)로 간다 */
const CLASS = [
  { id: 'today', icon: <Icon name="calendar-check" withSolid /> },
  { id: 'courses', icon: <Icon name="book" withSolid /> },
  { id: 'review', icon: <Icon name="refresh" withSolid /> },
  { id: 'my', icon: <Icon name="user" withSolid /> },
] as const

/** 동네 커뮤니티 */
const TOWN = [
  { id: 'posts', icon: <Icon name="home" withSolid /> },
  { id: 'groups', icon: <Icon name="users" withSolid /> },
  { id: 'notes', icon: <Icon name="message" withSolid /> },
  { id: 'my', icon: <Icon name="user" withSolid /> },
] as const

const COPY = defineCopy({
  ko: {
    shopLabel: (tab: string) => `손님 앱 ${tab} 화면 주요 메뉴`,
    shopMenu: (tab: string) => `손님 앱 ${tab} 화면 머리 메뉴`,
    ownerLabel: (tab: string) => `사장님 앱 ${tab} 화면 주요 메뉴`,
    shop: { home: '메뉴', orders: '주문', bookings: '예약', my: '내 정보' } as Record<ShopTab, string>,
    owner: { home: '홈', orders: '주문', menu: '메뉴', sales: '매출', more: '더보기' } as Record<OwnerTab, string>,
    classLabel: (tab: string) => `수업 앱 ${tab} 화면 주요 메뉴`,
    classMenu: (tab: string) => `수업 앱 ${tab} 화면 머리 메뉴`,
    class: { today: '오늘', courses: '코스 찾기', review: '복습', my: '내 정보' } as Record<ClassTab, string>,
    townLabel: (tab: string) => `동네 앱 ${tab} 화면 주요 메뉴`,
    town: { posts: '홈', groups: '모임', notes: '쪽지', my: '내 정보' } as Record<TownTab, string>,
    badge: { count: (n: number) => `새 항목 ${n}개`, overflow: '새 항목 99개 이상', dot: '새 소식 있음' },
  },
  en: {
    shopLabel: (tab: string) => `Customer app main menu, ${tab}`,
    shopMenu: (tab: string) => `Customer app header menu, ${tab}`,
    ownerLabel: (tab: string) => `Owner app main menu, ${tab}`,
    shop: { home: 'Menu', orders: 'Orders', bookings: 'Bookings', my: 'Me' } as Record<ShopTab, string>,
    owner: { home: 'Home', orders: 'Orders', menu: 'Menu', sales: 'Sales', more: 'More' } as Record<OwnerTab, string>,
    classLabel: (tab: string) => `Class app main menu, ${tab}`,
    classMenu: (tab: string) => `Class app header menu, ${tab}`,
    class: { today: 'Today', courses: 'Courses', review: 'Review', my: 'Me' } as Record<ClassTab, string>,
    townLabel: (tab: string) => `Neighborhood app main menu, ${tab}`,
    town: { posts: 'Home', groups: 'Groups', notes: 'Messages', my: 'Me' } as Record<TownTab, string>,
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

/** 넓은 창의 머리 메뉴 — 탭 바와 같은 네 곳이다. 폭에 따라 둘 중 하나만 보인다(screen-kit-app-first-wide.css) */
export const ShopMenu = ({ current }: { current: ShopTab }) => {
  const t = COPY[useDemoLang()]
  return (
    <nav className="kit-appbar-menu" aria-label={t.shopMenu(t.shop[current])}>
      {SHOP.map(({ id }) => (
        <a key={id} href="#/screen-kit" aria-current={id === current ? 'page' : undefined}>
          {t.shop[id]}
        </a>
      ))}
    </nav>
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

export const ClassTabs = ({ current }: { current: ClassTab }) => {
  const t = COPY[useDemoLang()]
  return (
    <BottomNav
      label={t.classLabel(t.class[current])}
      path={`/${current}`}
      badgeLabels={t.badge}
      onNavigate={stay}
      onReselect={() => {}}
      items={CLASS.map((tab) => ({ href: `/${tab.id}`, label: t.class[tab.id], icon: tab.icon }))}
    />
  )
}

export const ClassMenu = ({ current }: { current: ClassTab }) => {
  const t = COPY[useDemoLang()]
  return (
    <nav className="kit-appbar-menu" aria-label={t.classMenu(t.class[current])}>
      {CLASS.map(({ id }) => (
        <a key={id} href="#/screen-kit" aria-current={id === current ? 'page' : undefined}>
          {t.class[id]}
        </a>
      ))}
    </nav>
  )
}

export const TownTabs = ({ current }: { current: TownTab }) => {
  const t = COPY[useDemoLang()]
  return (
    <BottomNav
      label={t.townLabel(t.town[current])}
      path={`/${current}`}
      badgeLabels={t.badge}
      onNavigate={stay}
      onReselect={() => {}}
      items={TOWN.map((tab) => ({ href: `/${tab.id}`, label: t.town[tab.id], icon: tab.icon }))}
    />
  )
}
