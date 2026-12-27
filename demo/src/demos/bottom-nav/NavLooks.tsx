import { useState } from 'react'
import { BottomNav } from '@skills/bottom-nav/assets/BottomNav'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { NavId } from '@skills/layout-principles/assets/identity'
import { defineCopy, useDemoLang } from '../../demoLang'
import { DishPhoto } from '../../shared/DishPhoto'
import type { DishId } from '../../shared/dishes'

/* 탭 바의 꼴 넷 — 같은 화면·같은 탭에 data-suta-nav 하나만 다르다.
 * 어느 바를 눌러도 넷이 함께 옮겨 간다: 같은 탭을 고른 모습끼리 견줘야 차이가 보인다 */

const LOOKS: NavId[] = ['line', 'fill', 'solid', 'pill']

const TABS = [
  { href: '/', key: 'menu', icon: <Icon name="bowl" withSolid /> },
  { href: '/book', key: 'book', icon: <Icon name="calendar-check" withSolid /> },
  { href: '/coupon', key: 'coupon', icon: <Icon name="coupon" withSolid /> },
  { href: '/my', key: 'my', icon: <Icon name="user" withSolid /> },
] as const

type Row = { name: string; note: string; dish?: DishId }
type ScreenCopy = { title: string; rows: [Row, Row] }

const COPY = defineCopy({
  ko: {
    title: '서비스마다 다른 꼴',
    lead: '속성 하나로 바뀝니다. 탭을 누르면 네 바가 함께 옮겨 갑니다.',
    dark: '어두운 화면',
    looks: { line: '선 아이콘', fill: '고른 칸만 채움', solid: '늘 채움', pill: '고른 칸 뒤에 알약' },
    navLabel: (look: string) => `국수집 메뉴 — ${look}`,
    tabs: { menu: '메뉴', book: '예약', coupon: '쿠폰', my: '내 정보' },
    screens: {
      '/': { title: '오늘 끓이는 국수', rows: [{ name: '멸치 잔치국수', note: '8,000원', dish: 'janchi' }, { name: '매콤 비빔국수', note: '8,500원', dish: 'bibim' }] },
      '/book': { title: '다가오는 예약', rows: [{ name: '토요일 저녁 6시 30분', note: '성수점 · 4명' }, { name: '다음 주 화요일 낮 12시', note: '합정점 · 2명' }] },
      '/coupon': { title: '쓸 수 있는 쿠폰', rows: [{ name: '손만두 한 접시', note: '일요일까지' }, { name: '국수 곱빼기', note: '이번 달 말까지' }] },
      '/my': { title: '김서연님', rows: [{ name: '주문 내역', note: '이번 달 6번' }, { name: '자주 가는 지점', note: '성수점' }] },
    } as Record<string, ScreenCopy>,
    badgeLabels: { count: (n: number) => `새 쿠폰 ${n}장`, overflow: '새 쿠폰 99장 이상', dot: '새 소식 있음' },
  },
  en: {
    title: 'A different look for each service',
    lead: 'One attribute changes it. Tap a tab and all four bars move together.',
    dark: 'Dark screen',
    looks: { line: 'Line icons', fill: 'Only the current tab filled', solid: 'Always filled', pill: 'Pill behind the current tab' },
    navLabel: (look: string) => `Noodle House menu — ${look}`,
    tabs: { menu: 'Menu', book: 'Bookings', coupon: 'Coupons', my: 'My' },
    screens: {
      '/': { title: 'On the stove today', rows: [{ name: 'Anchovy-broth noodles', note: '₩8,000', dish: 'janchi' }, { name: 'Spicy mixed noodles', note: '₩8,500', dish: 'bibim' }] },
      '/book': { title: 'Upcoming bookings', rows: [{ name: 'Saturday, 6:30 pm', note: 'Seongsu · party of 4' }, { name: 'Next Tuesday, noon', note: 'Hapjeong · party of 2' }] },
      '/coupon': { title: 'Coupons to use', rows: [{ name: 'A plate of dumplings', note: 'Until Sunday' }, { name: 'Large noodles', note: 'Until the end of the month' }] },
      '/my': { title: 'Seoyeon Kim', rows: [{ name: 'Orders', note: '6 this month' }, { name: 'Usual shop', note: 'Seongsu' }] },
    } as Record<string, ScreenCopy>,
    badgeLabels: { count: (n: number) => (n === 1 ? '1 new coupon' : `${n} new coupons`), overflow: 'Over 99 new coupons', dot: 'New activity' },
  },
})

export const NavLooks = () => {
  const t = COPY[useDemoLang()]
  const [path, setPath] = useState('/')
  const [dark, setDark] = useState(false)
  const items = TABS.map(({ href, key, icon }) => ({ href, icon, label: t.tabs[key], badge: key === 'coupon' ? 2 : undefined }))
  const screen = t.screens[path]

  return (
    <section className="nl" aria-labelledby="nl-title">
      <div className="nl-head">
        <h2 id="nl-title" className="nl-title">
          {t.title}
        </h2>
        <p className="nl-lead">{t.lead}</p>
        <label className="controls-inline nl-dark">
          <input type="checkbox" checked={dark} onChange={(event) => setDark(event.target.checked)} />
          {t.dark}
        </label>
      </div>

      <ul className="nl-grid">
        {LOOKS.map((look) => (
          <li key={look} className="nl-item">
            <h3 className="nl-name">
              {t.looks[look]} <code>{look}</code>
            </h3>
            <div className="nl-frame" data-suta-nav={look} data-theme={dark ? 'dark' : undefined}>
              <p className="nl-screen-title">{screen.title}</p>
              <ul className="nl-rows">
                {screen.rows.map((row) => (
                  <li key={row.name} className="nl-row">
                    {row.dish && <DishPhoto dish={row.dish} className="nl-photo" />}
                    <span className="nl-row-text">
                      <span className="nl-row-name">{row.name}</span>
                      <span className="nl-row-note">{row.note}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <BottomNav
                items={items}
                path={path}
                label={t.navLabel(t.looks[look])}
                badgeLabels={t.badgeLabels}
                onNavigate={({ href, event }) => {
                  event.preventDefault()
                  setPath(href)
                }}
                onReselect={() => {}}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
