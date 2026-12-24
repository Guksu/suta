import { useState } from 'react'
import { TopBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { BookingCard, BookingEmpty, BookingTabs, type BookingAction, type BookingLabels, type BookingState } from '@skills/screen-kit/assets/ScreenKitBooking'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 내 예약 — 상단 바 · 폭 똑같은 탭 두 칸(다가오는·지난) · 예약마다 폭 가득한 흰 구역(8px 띠로 가름).
 * 날짜와 시간이 앞줄이고, 왼쪽 날짜 칸은 다가오는 예약만 옅은 강조 바탕이다(지난·취소된 예약은 회색).
 * 견본 날짜는 오늘을 한곳에 고정해 만든다 — 실제 화면은 가게 시간대로 센 오늘을 넘긴다.
 * 금액은 한 사람 값 × 인원에서 계산한다(면 뽑기·만두 수업 45,000 · 단체 식사 22,000) */

const TODAY = '2026-12-24'

type TabId = 'next' | 'past'
type PlaceId = 'kitchen' | 'inner' | 'hall'
type ContentId = 'knife' | 'newyear' | 'dough' | 'yearend' | 'mandu' | 'reunion'
type PersonId = 'teacher' | 'hall'
type ActionId = 'change' | 'cancel' | 'again' | 'review'

type Booking = {
  id: string
  date: string
  time: string
  place: PlaceId
  content: ContentId
  people: number
  each: number
  person: PersonId
  state?: BookingState
  actions: ActionId[]
}

const CLASS = 45000
const MEAL = 22000

const BOOKINGS: Record<TabId, Booking[]> = {
  next: [
    { id: 'dec26', date: '2026-12-26', time: '14:30', place: 'kitchen', content: 'knife', people: 2, each: CLASS, person: 'teacher', actions: ['change', 'cancel'] },
    { id: 'jan2', date: '2027-01-02', time: '11:00', place: 'inner', content: 'newyear', people: 8, each: MEAL, person: 'hall', actions: ['change', 'cancel'] },
  ],
  past: [
    { id: 'dec12', date: '2026-12-12', time: '13:00', place: 'kitchen', content: 'dough', people: 1, each: CLASS, person: 'teacher', actions: ['again', 'review'] },
    { id: 'nov28', date: '2026-11-28', time: '18:00', place: 'hall', content: 'yearend', people: 10, each: MEAL, person: 'hall', state: 'canceled', actions: ['again'] },
    { id: 'nov15', date: '2026-11-15', time: '14:30', place: 'kitchen', content: 'mandu', people: 2, each: CLASS, person: 'teacher', actions: ['again', 'review'] },
    { id: 'oct24', date: '2026-10-24', time: '12:00', place: 'inner', content: 'reunion', people: 6, each: MEAL, person: 'hall', actions: ['again', 'review'] },
  ],
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const COPY = defineCopy({
  ko: {
    title: '내 예약',
    back: '뒤로',
    tabsLabel: '예약',
    tabs: { next: (n: number) => `다가오는 예약 ${n}`, past: (n: number) => `지난 예약 ${n}` } as Record<TabId, (n: number) => string>,
    places: { kitchen: '성수 국수집 주방 교실', inner: '성수 국수집 안쪽방', hall: '성수 국수집 1층 홀' } as Record<PlaceId, string>,
    contents: {
      knife: '손칼국수 면 뽑기 수업',
      newyear: '새해 가족 식사, 잔치국수 상차림',
      dough: '처음 배우는 반죽 수업',
      yearend: '송년 단체 식사, 손만두전골 상차림',
      mandu: '손만두 빚기 수업',
      reunion: '동창 모임 단체 식사, 비빔국수 상차림',
    } as Record<ContentId, string>,
    people: (n: number) => `${n}명`,
    persons: { teacher: '한소면 강사', hall: '홀 담당 도예림' } as Record<PersonId, string>,
    won: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    refunded: (amount: string) => `가게 사정으로 취소돼 ${amount}을 환불했어요`,
    actions: { change: '시간 변경', cancel: '예약 취소', again: '다시 예약', review: '후기 쓰기' } as Record<ActionId, string>,
    labels: undefined as BookingLabels | undefined,
    empty: '예약이 없어요',
    emptySub: '예약하면 날짜와 시간이 여기에 보여요',
  },
  en: {
    title: 'My bookings',
    back: 'Back',
    tabsLabel: 'Bookings',
    tabs: { next: (n: number) => `Upcoming ${n}`, past: (n: number) => `Past ${n}` } as Record<TabId, (n: number) => string>,
    places: { kitchen: 'Seongsu kitchen studio', inner: 'Seongsu inner room', hall: 'Seongsu main hall' } as Record<PlaceId, string>,
    contents: {
      knife: 'Knife-cut noodle class',
      newyear: 'New Year family meal',
      dough: 'Dough basics class',
      yearend: 'Year-end group meal',
      mandu: 'Handmade dumpling class',
      reunion: 'Reunion group meal',
    } as Record<ContentId, string>,
    people: (n: number) => (n === 1 ? '1 person' : `${n} people`),
    persons: { teacher: 'Somi, instructor', hall: 'Yerin, floor manager' } as Record<PersonId, string>,
    won: (n: number) => `₩${n.toLocaleString('en-US')}`,
    refunded: (amount: string) => `The shop canceled it, so we refunded ${amount}`,
    actions: { change: 'Change time', cancel: 'Cancel booking', again: 'Book again', review: 'Write a review' } as Record<ActionId, string>,
    labels: {
      month: (month) => MONTHS_EN[month - 1],
      day: ({ month, date }) => `${MONTHS_EN[month - 1]} ${date}, `,
      when: ({ weekday, period, hour, minute }) => `${WEEKDAYS_EN[weekday]} ${hour}:${minute} ${period === 'am' ? 'AM' : 'PM'}`,
      left: { today: 'Today', tomorrow: 'Tomorrow', dayAfter: 'In 2 days', later: (days) => `In ${days} days` },
      canceled: 'Canceled',
    } as BookingLabels | undefined,
    empty: 'No bookings',
    emptySub: 'Dates and times show up here once you book',
  },
})

export const BookingsScreen = () => {
  const t = COPY[useDemoLang()]
  const [tab, setTab] = useState<TabId>('next')
  const list = BOOKINGS[tab]

  // 시간 변경만 강조 글자색 — 취소·다시 예약·후기는 같은 윤곽선 버튼이다
  const actionsOf = (booking: Booking): BookingAction[] => booking.actions.map((id) => ({ label: t.actions[id], tone: id === 'change' ? 'accent' : undefined }))

  return (
    <div className="kit-screen kit-app kit-canvas skd-app">
      <div className="kit-column">
        <TopBar title={t.title} backHref="#/screen-kit" backLabel={t.back} level={2} />
        <BookingTabs
          label={t.tabsLabel}
          value={tab}
          onChange={(value) => setTab(value as TabId)}
          tabs={(['next', 'past'] as const).map((id) => ({ value: id, label: t.tabs[id](BOOKINGS[id].length) }))}
        >
          {list.length === 0 && <BookingEmpty level={3} icon={<Icon name="calendar-check" size={40} />} title={t.empty} sub={t.emptySub} />}
          {list.map((booking) => {
            const amount = t.won(booking.people * booking.each)
            const canceled = booking.state === 'canceled'
            return (
              <BookingCard
                key={booking.id}
                level={3}
                date={booking.date}
                time={booking.time}
                today={TODAY}
                state={booking.state}
                place={t.places[booking.place]}
                content={`${t.contents[booking.content]}, ${t.people(booking.people)}`}
                person={canceled ? undefined : t.persons[booking.person]}
                price={canceled ? undefined : amount}
                note={canceled ? t.refunded(amount) : undefined}
                actions={actionsOf(booking)}
                labels={t.labels}
              />
            )
          })}
        </BookingTabs>
      </div>
    </div>
  )
}
