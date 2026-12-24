import { useState, type CSSProperties } from 'react'
import { PhotoFrame } from '@skills/screen-kit/assets/ScreenKit'
import { AppBar, ChipRow, ItemRow, StateChip, Steps } from '@skills/screen-kit/assets/ScreenKitApp'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { photoSrc, type DishId } from '../../shared/dishes'
import { defineCopy, useDemoLang } from '../../demoLang'
import { ShopTabs } from './AppTabs'

/* 주문 내역 — 회색 바탕 · 앱 머리 · 상태 칩 줄 · 진행 중 주문 구역(큰 상태 글자 + 진행 단계 막대 + 사진 줄 + 행동 둘) ·
 * 지난 주문 구역마다 날짜 + 상태 칩 + 사진 줄 + 행동 · 하단 탭 바.
 * 주문 하나가 폭 가득한 흰 구역 하나이고 사이는 8px 회색 띠다. "지난 주문" 제목도 흰 구역 안에 둔다 — 회색 위에 뜬 제목은 띠를 넓은 빈칸으로 만든다.
 * 굵은 것은 화면 이름·지금 상태·지금 단계·금액·고른 칩뿐이고 메뉴 이름은 500이다. 상태는 점이 아니라 옅은 회색 칩, 취소만 빨강 글자다.
 * 금액은 메뉴 가격 × 수량에서 계산한다(잔치국수 7,000 · 손만두 7,500 · 비빔국수 7,200 · 들깨·바지락 칼국수 9,500) */

type FilterId = 'all' | 'doing' | 'past' | 'cancel'
type MenuId = 'janchi' | 'mandu' | 'bibim' | 'deulkkae' | 'bajirak'
type PastId = 'nov26' | 'nov24' | 'nov21'
type ActionId = 'review' | 'again' | 'reorder'

const PRICE: Record<MenuId, number> = { janchi: 7000, mandu: 7500, bibim: 7200, deulkkae: 9500, bajirak: 9500 }
const amountOf = (items: [MenuId, number][]) => items.reduce((sum, [id, count]) => sum + PRICE[id] * count, 0)

const NOW: { items: [MenuId, number][]; photo: DishId; step: number } = { items: [['janchi', 2], ['mandu', 1]], photo: 'janchi', step: 1 }
const PAST: { id: PastId; items: [MenuId, number][]; photo: DishId; cancelled?: boolean; actions: ActionId[] }[] = [
  { id: 'nov26', items: [['bajirak', 2]], photo: 'bajirak', actions: ['review', 'again'] },
  { id: 'nov24', items: [['bibim', 1], ['mandu', 1]], photo: 'bibim', cancelled: true, actions: ['reorder'] },
  { id: 'nov21', items: [['deulkkae', 1]], photo: 'deulkkae', actions: ['again'] },
]

const COPY = defineCopy({
  ko: {
    title: '주문 내역',
    alerts: '알림',
    filterLabel: '주문 거르기',
    filters: { all: '전체', doing: '진행 중 1', past: '지난 주문', cancel: '취소·환불' } as Record<FilterId, string>,
    nowLabel: '진행 중인 주문',
    nowMeta: '포장 · 오늘 18:42 주문',
    detail: '주문 상세',
    state: '조리 중이에요',
    readyAt: '18:57',
    eta: (time: string, minutes: number) => (
      <>
        <b>{time}</b>에 가져가실 수 있어요 · 약 {minutes}분
      </>
    ),
    stepsLabel: '주문 진행',
    steps: ['주문 접수', '조리 중', '픽업 준비 완료'],
    done: '완료',
    menu: { janchi: '잔치국수', mandu: '손만두', bibim: '비빔국수', deulkkae: '들깨 칼국수', bajirak: '바지락 칼국수' } as Record<MenuId, string>,
    nowSub: '메뉴 3개 · 카드 결제',
    call: '가게에 전화',
    route: '길 안내',
    pastTitle: '지난 주문',
    pastAside: '최근 3개월',
    pastMeta: { nov26: '11월 26일 (목) · 배달', nov24: '11월 24일 (화) · 포장', nov21: '11월 21일 (토) · 포장' } as Record<PastId, string>,
    state2: { delivered: '배달 완료', picked: '픽업 완료', cancelled: '취소됨' },
    refunded: (amount: string) => `가게 사정으로 취소돼 ${amount}을 환불했어요`,
    actions: { review: '후기 쓰기', again: '같은 메뉴 담기', reorder: '다시 주문하기' } as Record<ActionId, string>,
    won: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    empty: '이 조건의 주문이 없어요',
  },
  en: {
    title: 'Orders',
    alerts: 'Notifications',
    filterLabel: 'Filter orders',
    filters: { all: 'All', doing: 'In progress 1', past: 'Past', cancel: 'Canceled' } as Record<FilterId, string>,
    nowLabel: 'Order in progress',
    nowMeta: 'Takeout · ordered 6:42 PM today',
    detail: 'Order details',
    state: 'Cooking now',
    readyAt: '6:57 PM',
    eta: (time: string, minutes: number) => (
      <>
        Ready for pickup at <b>{time}</b> · about {minutes} min
      </>
    ),
    stepsLabel: 'Order progress',
    steps: ['Received', 'Cooking', 'Ready'],
    done: 'done',
    menu: { janchi: 'Feast noodles', mandu: 'Handmade dumplings', bibim: 'Spicy mixed noodles', deulkkae: 'Perilla knife-cut noodles', bajirak: 'Clam knife-cut noodles' } as Record<MenuId, string>,
    nowSub: '3 items · Card',
    call: 'Call shop',
    route: 'Directions',
    pastTitle: 'Past orders',
    pastAside: 'Last 3 months',
    pastMeta: { nov26: 'Thu, Nov 26 · Delivery', nov24: 'Tue, Nov 24 · Takeout', nov21: 'Sat, Nov 21 · Takeout' } as Record<PastId, string>,
    state2: { delivered: 'Delivered', picked: 'Picked up', cancelled: 'Canceled' },
    refunded: (amount: string) => `The shop canceled it, so we refunded ${amount}`,
    actions: { review: 'Write a review', again: 'Add the same', reorder: 'Order again' } as Record<ActionId, string>,
    won: (n: number) => `₩${n.toLocaleString('en-US')}`,
    empty: 'No orders match',
  },
})

export const OrdersScreen = () => {
  const t = COPY[useDemoLang()]
  const [filter, setFilter] = useState<FilterId>('all')
  const names = (items: [MenuId, number][]) => items.map(([id, count]) => `${t.menu[id]} ${count}`).join(', ')
  const showNow = filter === 'all' || filter === 'doing'
  const past = PAST.filter((order) => filter === 'all' || (filter === 'past' && !order.cancelled) || (filter === 'cancel' && order.cancelled))

  return (
    <div className="kit-screen kit-app kit-canvas skd-app">
      <AppBar
        title={t.title}
        actions={
          <button type="button" className="kit-icon-button" aria-label={t.alerts}>
            <Icon name="bell" />
          </button>
        }
      />
      <ChipRow label={t.filterLabel} value={filter} onChange={(value) => setFilter(value as FilterId)} options={(['all', 'doing', 'past', 'cancel'] as const).map((id) => ({ value: id, label: t.filters[id] }))} />

      {showNow && (
        <section className="kit-card" aria-label={t.nowLabel}>
          <div className="kit-card-head">
            <span>{t.nowMeta}</span>
            <a className="kit-card-link" href="#/screen-kit">
              {t.detail}
              <Icon name="chevron-right" size={16} strokeWidth={2} />
            </a>
          </div>
          <p className="kit-state-title">{t.state}</p>
          <p className="kit-state-sub">{t.eta(t.readyAt, 12)}</p>
          <Steps label={t.stepsLabel} steps={t.steps} current={NOW.step} doneLabel={t.done} />
          <ItemRow media={<PhotoFrame src={photoSrc(NOW.photo)} alt="" />} name={names(NOW.items)} sub={t.nowSub} value={t.won(amountOf(NOW.items))} />
          <div className="kit-actions">
            <a className="kit-button kit-button-outline kit-button-small" href="tel:0200000000">
              <Icon name="phone" size={18} strokeWidth={2} />
              {t.call}
            </a>
            <a className="kit-button kit-button-outline kit-button-small" href="#/screen-kit">
              <Icon name="map-pin" size={18} strokeWidth={2} />
              {t.route}
            </a>
          </div>
        </section>
      )}

      {filter !== 'doing' && (
        <section aria-labelledby="skd-past">
          {/* 제목 줄은 첫 주문과 한 흰 면으로 이어진다 — 아래 여백과 띠를 없앤 구역 */}
          <div className="kit-card" style={{ '--kit-card-gap': '0px', '--kit-card-padding': '20px 20px 0' } as CSSProperties}>
            <div className="kit-block-head" style={{ marginBlockEnd: 0 }}>
              <h2 id="skd-past" className="kit-block-title">
                {t.pastTitle}
              </h2>
              <p className="kit-block-aside">{t.pastAside}</p>
            </div>
          </div>
          {past.length === 0 && (
            <div className="kit-card">
              <p className="kit-state-sub">{t.empty}</p>
            </div>
          )}
          {past.map((order) => {
            const amount = t.won(amountOf(order.items))
            return (
              <article key={order.id} className="kit-card" aria-label={`${t.pastMeta[order.id]} ${names(order.items)}`}>
                <div className="kit-card-head">
                  <span>{t.pastMeta[order.id]}</span>
                  {order.cancelled ? <StateChip tone="danger">{t.state2.cancelled}</StateChip> : <StateChip>{order.id === 'nov26' ? t.state2.delivered : t.state2.picked}</StateChip>}
                </div>
                <ItemRow
                  media={<PhotoFrame src={photoSrc(order.photo)} alt="" />}
                  name={names(order.items)}
                  sub={order.cancelled ? t.refunded(amount) : undefined}
                  value={order.cancelled ? undefined : amount}
                />
                <div className="kit-actions">
                  {order.actions.map((action) => (
                    <button key={action} type="button" className="kit-button kit-button-outline kit-button-small">
                      {t.actions[action]}
                    </button>
                  ))}
                </div>
              </article>
            )
          })}
        </section>
      )}
      <ShopTabs current="orders" />
    </div>
  )
}
