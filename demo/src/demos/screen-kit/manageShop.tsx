import type { ReactNode } from 'react'
import type { DeskNavItem } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { IconName } from '@skills/layout-principles/assets/icons'
import type { Lang } from '../../i18n'
import type { Text } from './siteData'

/* 업무 데모 가운데 "관리하는 네 화면"이 함께 쓰는 것 — 오늘(2026-11-30 월요일 오전 10시 40분), 날짜 쓰는 법, 성수 국수집 관리 도구의 메뉴.
 * 고객과 직원 계정은 같은 도구(옆 메뉴), 내 작업은 본사 도구(아이콘 줄), 채용은 다른 도구(위 메뉴)다 — 메뉴를 돌려 쓰지 않는다 */

export const TODAY = '2026-11-30'

const WEEK: Record<Lang, string[]> = { ko: ['일', '월', '화', '수', '목', '금', '토'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const parts = (iso: string) => {
  const [year, month, date] = iso.split('-').map(Number)
  return { year, month, date, weekday: new Date(Date.UTC(year, month - 1, date)).getUTCDay() }
}

/** "11월 1일" · "Nov 1" — 달과 날은 줄이 바뀌어도 떨어지지 않는다 */
export const dayText = ({ iso, lang }: { iso: string; lang: Lang }) => {
  const { month, date } = parts(iso)
  return lang === 'en' ? `${MONTHS[month - 1]}\u00a0${date}` : `${month}월\u00a0${date}일`
}

/** "월" · "Mon" */
export const weekdayText = ({ iso, lang }: { iso: string; lang: Lang }) => WEEK[lang][parts(iso).weekday]

/** "12월 2일 수요일" · "Wed, Dec 2" */
export const fullDayText = ({ iso, lang }: { iso: string; lang: Lang }) =>
  lang === 'en' ? `${weekdayText({ iso, lang })}, ${dayText({ iso, lang })}` : `${dayText({ iso, lang })} ${weekdayText({ iso, lang })}요일`

export const wonText = ({ amount, lang }: { amount: number; lang: Lang }) => (lang === 'en' ? `₩${amount.toLocaleString('en-US')}` : `${amount.toLocaleString('ko-KR')}원`)

type ShopMenu = 'sales' | 'orders' | 'rooms' | 'menu' | 'customers' | 'payouts' | 'members'
const MENU: { id: ShopMenu; label: Text; icon: IconName; count?: number }[] = [
  { id: 'sales', label: { ko: '판매 현황', en: 'Sales' }, icon: 'chart' },
  { id: 'orders', label: { ko: '주문', en: 'Orders' }, icon: 'receipt', count: 12 },
  { id: 'rooms', label: { ko: '별실 예약', en: 'Rooms' }, icon: 'calendar-check' },
  { id: 'menu', label: { ko: '메뉴', en: 'Menu' }, icon: 'bowl' },
  { id: 'customers', label: { ko: '고객', en: 'Customers' }, icon: 'users' },
  { id: 'payouts', label: { ko: '정산', en: 'Payouts' }, icon: 'wallet' },
  { id: 'members', label: { ko: '직원 계정', en: 'Staff' }, icon: 'lock' },
]

export const shopNav = ({ current, lang }: { current: ShopMenu; lang: Lang }): DeskNavItem[] =>
  MENU.map(({ id, label, icon, count }) => ({ href: '#/screen-kit', label: label[lang], icon: <Icon name={icon} size={18} />, count, current: id === current }))

export const SHOP: { brand: Text; settings: Text; open: Text; marks: Text; icon: ReactNode } = {
  brand: { ko: '성수 국수집', en: 'Seongsu Noodles' },
  settings: { ko: '설정', en: 'Settings' },
  open: { ko: '메뉴 열기', en: 'Open menu' },
  /** 바닥 줄 견본의 이름 — 낭독용 */
  marks: { ko: '표시', en: 'What the marks mean' },
  icon: <Icon name="menu" size={22} />,
}
