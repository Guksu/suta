import { useState } from 'react'
import { PhotoFrame } from '@skills/screen-kit/assets/ScreenKit'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { FirstAnswer } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { AnswerHead, BarChart, Metrics, Periods, TodoRows, Trend } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { photoSrc, type DishId } from '../../shared/dishes'
import type { Lang } from '../../i18n'
import { defineCopy, useDemoLang } from '../../demoLang'
import { OwnerTabs } from './AppTabs'

/* 사장님 매출 대시보드 — 가장 자주 묻는 것은 "지금까지 얼마 팔았나" 하나다.
 * (휴대폰) 앱 머리 → 지금 할 일 두 줄(새 주문은 여기서 바로 받고, 가장 오래 기다린 주문은 빨강으로 — 기간을 바꿔도 그대로라 금액 위에 선다) →
 * 매출 금액(48~56)과 시간대 막대가 한 덩어리, 기간은 그 라벨 줄의 글자 탭 → 지표 행 →
 * 띠 한 번 → 많이 팔린 메뉴 · 최근 주문. 내려 보면 "오늘 1,284,000원"이 머리에 남는다.
 * 회색 지표 상자와 목표 막대는 두지 않는다 — 큰 숫자 아래에 상자가 오면 답이 둘로 갈린다.
 * (넓은 틀) 사이트 머리 아래 같은 부품이 두 열 판으로. 비교 기준은 답에 한 번 적고, 막대의 값 글자는 가장 높은 막대와 지금 막대에만 둔다.
 * 견본 숫자는 이 한곳에 모았다. 합계는 막대 값의 합, 주문당 금액은 합계 ÷ 주문 수, 순위의 금액은 그릇 수 × 메뉴 가격,
 * 표의 금액은 메뉴 가격 × 수량에서 계산한다 — 지표·차트·표의 숫자가 서로 맞는다. 앱 데모의 오늘은 모두 12월 24일 목요일이다 */

type PeriodId = 'today' | 'week' | 'month'
type MenuId = 'janchi' | 'deulkkae' | 'bibim' | 'mandu'

const PRICE: Record<MenuId, number> = { janchi: 7000, deulkkae: 9500, bibim: 8000, mandu: 7500 }
const PHOTO: Record<MenuId, DishId> = { janchi: 'janchi', deulkkae: 'deulkkae', bibim: 'bibim', mandu: 'mandu' }

/** 막대 값의 단위는 천 원. null은 아직 오지 않은 시간·쉬는 날 */
const PERIODS: Record<
  PeriodId,
  { bars: (number | null)[]; emphasis: number; goal: number; orders: number; previous: { total: number; orders: number }; bowls: Record<MenuId, number> }
> = {
  today: {
    goal: 1500000,
    bars: [98, 236, 204, 86, 44, 52, 214, 350, null, null, null], // 11시 ~ 21시, 지금 18시
    emphasis: 7,
    orders: 148,
    previous: { total: 1188000, orders: 139 },
    bowls: { janchi: 38, deulkkae: 27, bibim: 24, mandu: 22 },
  },
  week: {
    goal: 6000000,
    bars: [1046, null, 1108, 1284, null, null, null], // 월 ~ 일, 화요일 휴무, 오늘 목요일
    emphasis: 3,
    orders: 397,
    previous: { total: 3182000, orders: 372 },
    bowls: { janchi: 101, deulkkae: 74, bibim: 68, mandu: 61 },
  },
  month: {
    goal: 26000000,
    bars: [6210, 5840, 6030, 2392], // 1~7일, 8~14일, 15~21일, 22~24일(22일 휴무 — 이번 주의 수·목과 같은 값)
    emphasis: 3,
    orders: 2356,
    previous: { total: 19420000, orders: 2240 },
    bowls: { janchi: 579, deulkkae: 425, bibim: 389, mandu: 357 },
  },
}

const sumOf = (values: (number | null)[]) => values.reduce<number>((sum, value) => sum + (value ?? 0), 0)

/** 지금 픽업을 기다리는 주문 수는 표에서 센다 — 지표와 표가 어긋나지 않게 */
type OrderStatus = 'new' | 'cooking' | 'ready' | 'done'
const ORDERS: { time: string; items: [MenuId, number][]; status: OrderStatus }[] = [
  { time: '18:42', items: [['janchi', 2], ['mandu', 1]], status: 'new' },
  { time: '18:39', items: [['bibim', 1]], status: 'cooking' },
  { time: '18:31', items: [['deulkkae', 2]], status: 'ready' },
  { time: '18:24', items: [['deulkkae', 1], ['mandu', 1]], status: 'ready' },
  { time: '18:16', items: [['janchi', 1]], status: 'done' },
  { time: '18:05', items: [['mandu', 2], ['bibim', 1]], status: 'done' },
]
const orderAmount = (items: [MenuId, number][]) => items.reduce((sum, [id, count]) => sum + PRICE[id] * count, 0)
const RANKED: MenuId[] = ['janchi', 'deulkkae', 'bibim', 'mandu']

const COPY = defineCopy({
  ko: {
    shop: '성수 국수집',
    siteLabel: '사장님 메뉴',
    site: ['오늘', '주문', '메뉴', '정산'],
    who: '김국수 사장님',
    periodLabel: '기간',
    periods: { today: '오늘', week: '이번 주', month: '이번 달' } as Record<PeriodId, string>,
    switchShop: '가게 바꾸기',
    /** 배지 숫자 앞뒤의 낭독 글자 — 보이는 숫자가 버튼 이름 안에 낱말로 든다 */
    alerts: { before: '알림, 새 소식 ', after: '개' },
    settings: '설정',
    goal: { today: '오늘 목표', week: '이번 주 목표', month: '이번 달 목표' } as Record<PeriodId, string>,
    goalLeft: (amount: string) => `${amount} 남음`,
    goalDone: '채움',
    answer: {
      today: '오늘 매출 · 18:42 기준',
      week: '이번 주 매출 · 12월 21일 ~ 24일',
      month: '이번 달 매출 · 12월 1일 ~ 24일',
    } as Record<PeriodId, string>,
    /** 휴대폰의 라벨 — 기간의 이름은 같은 줄의 글자 탭이 말한다 */
    basis: { today: '매출 · 18:42 기준', week: '매출 · 12월 21~24일', month: '매출 · 12월 1~24일' } as Record<PeriodId, string>,
    compareWith: { today: '지난주 목요일 이 시각보다', week: '지난주 같은 기간보다', month: '지난달 같은 기간보다' } as Record<PeriodId, string>,
    won: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    trend: { up: '늘어남', down: '줄어듦' },
    metricOrders: '주문',
    metricAverage: '주문당 금액',
    metricSoldOut: '품절',
    count: (n: number) => `${n.toLocaleString('ko-KR')}건`,
    /** 만 원 단위 — 막대 위 값에만 */
    man: (thousands: number) => `${Math.round(thousands / 10).toLocaleString('ko-KR')}만`,
    todoLabel: '지금 할 일',
    newOrder: (time: string) => `${time} 새 주문`,
    accept: '받기',
    accepted: '받았어요',
    cookingNow: (time: string) => `${time} 주문, 준비 중`,
    waiting: (behind: number) => (behind > 0 ? `픽업 대기, 뒤에 ${behind}건 더` : '픽업 대기'),
    minutes: (n: number) => `${n}분째 기다림`,
    soldOutName: '메밀국수',
    chartTitle: { today: '시간대별 매출', week: '요일별 매출', month: '주별 매출' } as Record<PeriodId, string>,
    closedNote: '화요일 휴무',
    axis: {
      today: ['11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21'],
      week: ['월', '화', '수', '목', '금', '토', '일'],
      month: ['1~7', '8~14', '15~21', '22~24'],
    } as Record<PeriodId, string[]>,
    spoken: {
      today: (label: string) => `${label}시`,
      week: (label: string) => `${label}요일`,
      month: (label: string) => `${label}일`,
    } as Record<PeriodId, (label: string) => string>,
    now: { today: '지금', week: '오늘', month: '이번 주' } as Record<PeriodId, string>,
    chartLabel: (title: string, parts: string[]) => `${title} 막대 그래프, 단위 천 원. ${parts.join(', ')}`,
    noData: '없음',
    rankTitle: '많이 팔린 메뉴',
    menu: { janchi: '잔치국수', deulkkae: '들깨 칼국수', bibim: '비빔국수', mandu: '손만두' } as Record<MenuId, string>,
    /** 할 일 줄의 짧은 이름 — 버튼과 한 줄에 선다 */
    short: { janchi: '잔치국수', deulkkae: '들깨 칼국수', bibim: '비빔국수', mandu: '손만두' } as Record<MenuId, string>,
    bowls: (n: number) => `${n.toLocaleString('ko-KR')}그릇`,
    time: (hhmm: string) => hhmm,
    ordersTitle: '최근 주문',
    seeAll: '전체 보기',
    columns: { time: '시각', menu: '메뉴', status: '상태', amount: '금액' },
    status: { new: '새 주문 · 확인 필요', cooking: '준비 중', ready: '픽업 대기', done: '완료' } as Record<OrderStatus, string>,
  },
  en: {
    shop: 'Seongsu Noodle House',
    siteLabel: 'Owner menu',
    site: ['Today', 'Orders', 'Menu', 'Payouts'],
    who: 'Owner: Alex Kim',
    periodLabel: 'Period',
    periods: { today: 'Today', week: 'Week', month: 'Month' } as Record<PeriodId, string>,
    switchShop: 'Switch shop',
    alerts: { before: 'Notifications, ', after: ' new' },
    settings: 'Settings',
    goal: { today: 'Today’s goal', week: 'Weekly goal', month: 'Monthly goal' } as Record<PeriodId, string>,
    goalLeft: (amount: string) => `${amount} to go`,
    goalDone: 'Reached',
    answer: {
      today: 'Sales today · as of 6:42 PM',
      week: 'Sales this week · Dec 21 – 24',
      month: 'Sales this month · Dec 1 – 24',
    } as Record<PeriodId, string>,
    basis: { today: 'Sales · 6:42 PM', week: 'Sales · Dec 21–24', month: 'Sales · Dec 1–24' } as Record<PeriodId, string>,
    compareWith: { today: 'vs. last Thursday at this time', week: 'vs. the same days last week', month: 'vs. the same days last month' } as Record<PeriodId, string>,
    won: (n: number) => `₩${n.toLocaleString('en-US')}`,
    trend: { up: 'up', down: 'down' },
    metricOrders: 'Orders',
    metricAverage: 'Per order',
    metricSoldOut: 'Sold out',
    count: (n: number) => n.toLocaleString('en-US'),
    man: (thousands: number) => (thousands >= 1000 ? `₩${(thousands / 1000).toFixed(1)}M` : `₩${thousands}K`),
    todoLabel: 'To do now',
    newOrder: (time: string) => `New order, ${time}`,
    accept: 'Accept',
    accepted: 'Accepted',
    cookingNow: (time: string) => `Cooking, ordered ${time}`,
    waiting: (behind: number) => (behind > 0 ? `Ready, ${behind} more after this` : 'Ready for pickup'),
    minutes: (n: number) => `${n} min waiting`,
    soldOutName: 'Cold soba',
    chartTitle: { today: 'Sales by hour', week: 'Sales by day', month: 'Sales by week' } as Record<PeriodId, string>,
    closedNote: 'Closed Tuesdays',
    axis: {
      today: ['11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21'],
      week: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
      month: ['1–7', '8–14', '15–21', '22–24'],
    } as Record<PeriodId, string[]>,
    spoken: {
      today: (label: string) => `${label}:00`,
      week: (label: string) => label,
      month: (label: string) => `Dec ${label}`,
    } as Record<PeriodId, (label: string) => string>,
    now: { today: 'now', week: 'today', month: 'this week' } as Record<PeriodId, string>,
    chartLabel: (title: string, parts: string[]) => `${title} bar chart, in thousands of won. ${parts.join(', ')}`,
    noData: 'no data',
    rankTitle: 'Top dishes',
    menu: { janchi: 'Feast noodles', deulkkae: 'Perilla knife-cut noodles', bibim: 'Spicy mixed noodles', mandu: 'Handmade dumplings' } as Record<MenuId, string>,
    short: { janchi: 'Feast noodles', deulkkae: 'Perilla noodles', bibim: 'Spicy noodles', mandu: 'Dumplings' } as Record<MenuId, string>,
    bowls: (n: number) => `${n.toLocaleString('en-US')} sold`,
    time: (hhmm: string) => `${(Number(hhmm.slice(0, 2)) + 11) % 12 + 1}${hhmm.slice(2)} ${hhmm < '12' ? 'AM' : 'PM'}`,
    ordersTitle: 'Recent orders',
    seeAll: 'See all',
    columns: { time: 'Time', menu: 'Items', status: 'Status', amount: 'Amount' },
    status: { new: 'New · needs confirming', cooking: 'Cooking', ready: 'Ready for pickup', done: 'Picked up' } as Record<OrderStatus, string>,
  },
})

/** 영어 요일 축은 한 글자라 낭독용 이름을 따로 둔다 */
const WEEKDAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const chartParts = ({ lang, period }: { lang: Lang; period: PeriodId }) => {
  const t = COPY[lang]
  const data = PERIODS[period]
  return t.axis[period].map((label, index) => {
    const name = lang === 'en' && period === 'week' ? WEEKDAYS_EN[index] : t.spoken[period](label)
    const value = data.bars[index]
    const mark = index === data.emphasis ? ` (${t.now[period]})` : ''
    return `${name} ${value === null ? t.noData : value.toLocaleString('en-US')}${mark}`
  })
}

export const DashboardScreen = ({ frame = 'phone' }: { frame?: 'phone' | 'wide' }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [period, setPeriod] = useState<PeriodId>('today')
  const [accepted, setAccepted] = useState(false)
  const data = PERIODS[period]

  const total = sumOf(data.bars) * 1000
  const diff = total - data.previous.total
  const average = Math.round(total / data.orders)
  const percent = ((Math.abs(diff) / data.previous.total) * 100).toFixed(1)
  const incoming = ORDERS.find((order) => order.status === 'new') ?? ORDERS[0]
  /** 받은 주문은 표에서도 곧바로 준비 중이 된다 */
  const orders = ORDERS.map((order) => (accepted && order === incoming ? { ...order, status: 'cooking' as const } : order))
  const ready = orders.filter((order) => order.status === 'ready')
  const oldest = ready[ready.length - 1] // 새 주문이 위라 맨 끝이 가장 오래 기다린 주문이다
  const phone = frame === 'phone'

  /** 앞 기간과의 차이 — 무엇과 비교했는지는 답 머리에 한 번 적었다 */
  const change = ({ diff, format }: { diff: number; format: (value: number) => string }) => {
    const dir = diff >= 0 ? 'up' : 'down'
    return (
      <Trend dir={dir} spoken={t.trend[dir]}>
        {format(Math.abs(diff))}
      </Trend>
    )
  }

  const periods = (
    <Periods
      label={t.periodLabel}
      value={period}
      onChange={(value) => setPeriod(value as PeriodId)}
      options={(['today', 'week', 'month'] as const).map((id) => ({ value: id, label: t.periods[id] }))}
      look={phone ? 'line' : undefined}
    />
  )
  const compare = (
    <>
      {t.compareWith[period]} {change({ diff, format: (value) => `${t.won(value)} (${percent}%)` })}
    </>
  )
  const chart = (
    <BarChart
      label={t.chartLabel(t.chartTitle[period], chartParts({ lang, period }))}
      data={t.axis[period].map((label, index) => ({ label, value: data.bars[index] }))}
      emphasis={data.emphasis}
      format={t.man}
    />
  )
  // 이름과 개수 사이는 줄이 바뀌지 않는 빈칸 — 좁은 화면에서 "1"만 다음 줄로 떨어지지 않게
  const itemsOf = ({ items, names = t.menu }: { items: [MenuId, number][]; names?: Record<MenuId, string> }) =>
    items.map(([id, count]) => `${names[id]}\u00a0${count}`).join(', ')

  return (
    <div className={phone ? 'kit-screen kit-app skd-app' : 'kit-screen skd-site'}>
      {phone ? (
        <>
          <AppBar
            answer={`${t.periods[period]} ${t.won(total)}`}
            title={
              <button type="button" className="skd-shop-switch" aria-label={`${t.shop}, ${t.switchShop}`}>
                <span>{t.shop}</span>
                <Icon name="chevron-down" size={20} strokeWidth={2.25} />
              </button>
            }
            size="sub"
            actions={
              <>
                <button type="button" className="kit-icon-button">
                  <Icon name="bell" />
                  <span className="kit-sr">{t.alerts.before}</span>
                  <span className="kit-count">3</span>
                  <span className="kit-sr">{t.alerts.after}</span>
                </button>
                <button type="button" className="kit-icon-button" aria-label={t.settings}>
                  <Icon name="settings" />
                </button>
              </>
            }
          />
        </>
      ) : (
        <header className="skd-site-head">
          <div className="skd-site-inner">
            <span className="skd-logo">{t.shop}</span>
            <nav className="skd-site-nav" aria-label={t.siteLabel}>
              {t.site.map((item, index) => (
                <a key={item} href="#/screen-kit" aria-current={index === 0 ? 'page' : undefined}>
                  {item}
                </a>
              ))}
            </nav>
            <span className="skd-who">{t.who}</span>
          </div>
        </header>
      )}

      <div className={phone ? undefined : 'skd-site-inner skd-flush'}>
        {phone ? (
          <>
            <TodoRows
              label={t.todoLabel}
              items={[
                {
                  name: itemsOf({ items: incoming.items, names: t.short }),
                  sub: accepted ? t.cookingNow(t.time(incoming.time)) : t.newOrder(t.time(incoming.time)),
                  action: (
                    <button type="button" className="kit-button kit-todo-action" aria-disabled={accepted || undefined} onClick={() => setAccepted(true)}>
                      {accepted ? t.accepted : t.accept}
                    </button>
                  ),
                },
                { name: itemsOf({ items: oldest.items, names: t.short }), sub: t.waiting(ready.length - 1), late: t.minutes(6), href: '#/screen-kit' },
              ]}
            />
            <FirstAnswer label={t.basis[period]} aside={periods} value={t.won(total)} sub={compare}>
              {chart}
            </FirstAnswer>
          </>
        ) : (
          <AnswerHead level={2} label={t.answer[period]} value={t.won(total)} compare={compare} aside={periods} />
        )}

        <Metrics
          layout="rows"
          items={[
            { label: t.metricOrders, value: t.count(data.orders), sub: change({ diff: data.orders - data.previous.orders, format: t.count }) },
            { label: t.metricAverage, value: t.won(average), sub: change({ diff: average - Math.round(data.previous.total / data.previous.orders), format: t.won }) },
            { label: t.goal[period], value: t.won(data.goal), sub: total >= data.goal ? t.goalDone : t.goalLeft(t.won(data.goal - total)) },
            { label: t.metricSoldOut, value: t.soldOutName },
          ]}
        />

        <div className="kit-board">
          {!phone && (
            <section aria-labelledby="skd-chart">
              <div className="kit-block-head">
                <h3 id="skd-chart" className="kit-block-title">
                  {t.chartTitle[period]}
                </h3>
                {period === 'week' && <p className="kit-block-aside">{t.closedNote}</p>}
              </div>
              {chart}
            </section>
          )}

          <section aria-labelledby="skd-rank">
            <div className="kit-block-head">
              <h3 id="skd-rank" className="kit-block-title">
                {t.rankTitle}
              </h3>
            </div>
            <ol className="kit-ranks">
              {RANKED.map((id) => (
                <li key={id} className="kit-rank">
                  <span className="kit-rank-number">{RANKED.indexOf(id) + 1}</span>
                  <PhotoFrame src={photoSrc(PHOTO[id])} alt="" width={48} height={48} />
                  <span className="kit-rank-text">
                    <span className="kit-rank-name">{t.menu[id]}</span>
                    <span className="kit-rank-sub">{t.bowls(data.bowls[id])}</span>
                  </span>
                  <span className="kit-rank-value">{t.won(data.bowls[id] * PRICE[id])}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="kit-board-full" aria-labelledby="skd-orders">
            <div className="kit-block-head">
              <h3 id="skd-orders" className="kit-block-title">
                {t.ordersTitle}
              </h3>
              <a className="kit-block-aside" href="#/screen-kit">
                {t.seeAll}
              </a>
            </div>
            <table className="kit-table">
              <thead>
                <tr>
                  <th scope="col">{t.columns.time}</th>
                  <th scope="col">{t.columns.menu}</th>
                  <th scope="col">{t.columns.status}</th>
                  <th scope="col" className="kit-table-num">
                    {t.columns.amount}
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.time}>
                    <td className="kit-table-sub">{t.time(order.time)}</td>
                    <td className="kit-table-name">{itemsOf({ items: order.items })}</td>
                    <td>
                      <span className="kit-status" data-attention={order.status === 'new' ? '' : undefined}>
                        {t.status[order.status]}
                      </span>
                    </td>
                    <td className="kit-table-key kit-table-num">{t.won(orderAmount(order.items))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
      {phone && <OwnerTabs current="home" />}
    </div>
  )
}
