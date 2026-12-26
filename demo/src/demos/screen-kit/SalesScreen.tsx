import { CompareBars, CompareLegend, DashHead, Metrics, Panel, Trend } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { DeskShell } from '@skills/screen-kit/assets/ScreenKitDesk'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { DAYS, ORDERS, TODAY, orderAmount, salesSummary, type MenuId, type Metric, type OrderStatus } from './salesData'

/* 국수집 본점 판매 현황(웹 관리 화면) — 옆 메뉴 224 · 제목 줄(비교 기준 한 번) · 지표 네 칸 한 줄 · 지난주와 견주는 막대 · 최근 주문 표.
 * 숫자는 salesData.ts에서 온다. 지표의 매출은 그래프에서 끝난 요일(월~목)의 합이고, 끝나지 않은 오늘은 옅은 막대로만 보인다.
 * 표의 칩은 취소 요청 하나다 — 조리 중·완료는 글자다. 휴대폰 틀은 위 막대 + 폭 가득한 흰 구역, 지표 2×2, 두 줄 행 */

const COPY = defineCopy({
  ko: {
    brand: '모아 국수 본점',
    navLabel: '매출 화면 관리 메뉴',
    menuButton: '메뉴 열기',
    nav: { sales: '판매 현황', orders: '주문', menu: '메뉴', payouts: '정산', settings: '설정' },
    title: '이번 주 판매 현황',
    basis: '12월 14일 월요일 ~ 17일 목요일, 지난주 월~목요일과 비교',
    metrics: { sales: '매출', orders: '주문', average: '주문당 금액', pickup: '포장 주문' },
    trend: { up: '늘어남', down: '줄어듦' },
    won: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    count: (n: number) => `${n.toLocaleString('ko-KR')}건`,
    chartTitle: '요일별 매출',
    chartLabel: '요일별 매출 막대 그래프',
    series: { base: '지난주', now: '이번 주', partial: '오늘(14:30까지)' },
    today: '오늘은 지금까지',
    axis: (n: number) => (n === 0 ? '0' : `${n / 10000}만`),
    days: ['월', '화', '수', '목', '오늘', '토', '일'],
    dayNames: ['월요일', '화요일', '수요일', '목요일', '오늘(14:30까지)', '토요일', '일요일'],
    table: { caption: '요일별 매출 표', head: '요일', none: '아직 없음' },
    ordersTitle: '오늘 주문',
    seeAll: '전체 보기',
    columns: { items: '메뉴', place: '받는 곳', time: '주문 시각', number: '주문 번호', status: '상태', amount: '결제 금액' },
    menu: { janchi: '잔치국수', bibim: '비빔국수', kalguksu: '칼국수', deulkkae: '들깨 칼국수', naengmyeon: '물냉면', mandu: '손만두' } as Record<MenuId, string>,
    tableNo: (n: number) => `${n}번 테이블`,
    pickup: '포장',
    time: (hhmm: string) => hhmm,
    number: (n: number) => `1218-${String(n).padStart(4, '0')}`,
    status: { cooking: '조리 중', done: '완료', cancel: '취소 요청' } as Record<OrderStatus, string>,
  },
  en: {
    brand: 'Moa Noodles, main shop',
    navLabel: 'Admin menu, sales',
    menuButton: 'Open menu',
    nav: { sales: 'Sales', orders: 'Orders', menu: 'Menu', payouts: 'Payouts', settings: 'Settings' },
    title: 'Sales this week',
    basis: 'Mon, Dec 14 – Thu, Dec 17, compared with Mon–Thu last week',
    metrics: { sales: 'Sales', orders: 'Orders', average: 'Per order', pickup: 'Takeout orders' },
    trend: { up: 'up', down: 'down' },
    won: (n: number) => `₩${n.toLocaleString('en-US')}`,
    count: (n: number) => n.toLocaleString('en-US'),
    chartTitle: 'Sales by day',
    chartLabel: 'Sales by day bar chart',
    series: { base: 'Last week', now: 'This week', partial: 'Today (to 2:30 PM)' },
    today: 'Today so far',
    axis: (n: number) => (n === 0 ? '0' : `${n / 1000000}M`),
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Today', 'Sat', 'Sun'],
    dayNames: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Today (to 2:30 PM)', 'Saturday', 'Sunday'],
    table: { caption: 'Sales by day table', head: 'Day', none: 'Not yet' },
    ordersTitle: 'Today’s orders',
    seeAll: 'See all',
    columns: { items: 'Items', place: 'For', time: 'Time', number: 'Order no.', status: 'Status', amount: 'Paid' },
    menu: { janchi: 'Feast noodles', bibim: 'Spicy mixed noodles', kalguksu: 'Knife-cut noodles', deulkkae: 'Perilla knife-cut noodles', naengmyeon: 'Cold buckwheat noodles', mandu: 'Handmade dumplings' } as Record<MenuId, string>,
    tableNo: (n: number) => `Table ${n}`,
    pickup: 'Takeout',
    time: (hhmm: string) => `${(Number(hhmm.slice(0, 2)) + 11) % 12 + 1}${hhmm.slice(2)} ${hhmm < '12' ? 'AM' : 'PM'}`,
    number: (n: number) => `1218-${String(n).padStart(4, '0')}`,
    status: { cooking: 'Cooking', done: 'Done', cancel: 'Cancel request' } as Record<OrderStatus, string>,
  },
})

const NAV = [
  { id: 'sales', icon: 'chart' },
  { id: 'orders', icon: 'receipt' },
  { id: 'menu', icon: 'bowl' },
  { id: 'payouts', icon: 'wallet' },
  { id: 'settings', icon: 'settings' },
] as const

export const SalesScreen = () => {
  const t = COPY[useDemoLang()]
  const summary = salesSummary()

  const trend = ({ percent }: Metric) => {
    const dir = percent >= 0 ? 'up' : 'down'
    return (
      <Trend dir={dir} spoken={t.trend[dir]}>
        {Math.abs(percent).toFixed(1)}%
      </Trend>
    )
  }

  return (
    <div className="kit-screen kit-desk kit-canvas">
      <DeskShell
        brand={t.brand}
        navLabel={t.navLabel}
        menuLabel={t.menuButton}
        mainAs="div"
        nav={[{ items: NAV.map(({ id, icon }) => ({ href: '#/screen-kit', label: t.nav[id], icon: <Icon name={icon} size={20} />, current: id === 'sales' })) }]}
      >
        <DashHead level={2} title={t.title} basis={t.basis} />

        <Panel>
          <Metrics
            items={[
              { label: t.metrics.sales, value: t.won(summary.sales.now), sub: trend(summary.sales) },
              { label: t.metrics.orders, value: t.count(summary.orders.now), sub: trend(summary.orders) },
              { label: t.metrics.average, value: t.won(summary.average.now), sub: trend(summary.average) },
              { label: t.metrics.pickup, value: t.count(summary.pickup.now), sub: trend(summary.pickup) },
            ]}
          />
        </Panel>

        <Panel
          level={3}
          title={t.chartTitle}
          aside={<CompareLegend names={t.series} />}
          sub={
            <>
              {t.today} <b>{t.won(DAYS[TODAY].now ?? 0)}</b>
            </>
          }
        >
          <CompareBars
            label={t.chartLabel}
            data={DAYS.map((day, index) => ({ ...day, label: t.days[index], name: t.dayNames[index] }))}
            partial={TODAY}
            names={t.series}
            format={t.won}
            axisFormat={t.axis}
            table={t.table}
          />
        </Panel>

        <Panel
          level={3}
          title={t.ordersTitle}
          aside={
            <a className="kit-block-aside" href="#/screen-kit">
              {t.seeAll}
              <Icon name="chevron-right" size={16} />
            </a>
          }
        >
          <table className="kit-table">
            <thead>
              <tr>
                <th scope="col">{t.columns.items}</th>
                <th scope="col">{t.columns.place}</th>
                <th scope="col">{t.columns.time}</th>
                <th scope="col">{t.columns.number}</th>
                <th scope="col">{t.columns.status}</th>
                <th scope="col" className="kit-table-num">
                  {t.columns.amount}
                </th>
              </tr>
            </thead>
            <tbody>
              {ORDERS.map((order) => (
                <tr key={order.number}>
                  <td className="kit-table-name">{order.items.map(([id, count]) => `${t.menu[id]} ${count}`).join(', ')}</td>
                  <td>{order.place === null ? t.pickup : t.tableNo(order.place)}</td>
                  <td className="kit-table-sub">{t.time(order.time)}</td>
                  <td className="kit-table-sub">{t.number(order.number)}</td>
                  <td>
                    <span className="kit-status" data-attention={order.status === 'cancel' ? '' : undefined}>
                      {t.status[order.status]}
                    </span>
                  </td>
                  <td className="kit-table-key kit-table-num">{t.won(orderAmount(order))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </DeskShell>
    </div>
  )
}
