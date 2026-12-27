import type { CSSProperties } from 'react'
import { PhotoFrame } from '@skills/screen-kit/assets/ScreenKit'
import { AppBar, ItemRow } from '@skills/screen-kit/assets/ScreenKitApp'
import { FirstStatus } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { NextRows, NextSection } from '@skills/screen-kit/assets/ScreenKitAppNext'
import { clockParts, dateParts, daysLeftLabel, type DaysLeftLabels } from '@skills/screen-kit/assets/ScreenKitBooking'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { sitePhotoAlt, sitePhotoSrc } from '../../shared/sitePhotos'
import { defineCopy, useDemoLang } from '../../demoLang'
import { ShopMenu, ShopTabs } from './AppTabs'
import { HERE } from './shopApp'
import { price } from './siteData'

/* 내 예약 — 손님이 묻는 것은 "언제 가면 되지"다. 가장 큰 것은 가장 가까운 예약의 날과 시각이고, 그 수업의 사진이 뒤를 받친다.
 * 그다음 예약은 방 사진이 있는 한 줄, 지난 예약은 날짜가 앞선 행이다. 예약이 많아야 대여섯이라 탭으로 나누지 않고 한 화면에 잇는다.
 * 견본 날짜는 오늘을 한곳에 고정해 만든다 — 실제 화면은 가게 시간대로 센 오늘을 넘긴다. 금액은 한 사람 값 × 인원에서 계산한다 */

const TODAY = '2026-12-24'
const CLASS = 45000
const MEAL = 22000

type ContentId = 'knife' | 'newyear' | 'dough' | 'yearend' | 'reunion'
type Booking = { id: string; date: string; time: string; content: ContentId; people: number; each: number; canceled?: boolean }

const NEXT: Booking = { id: 'dec26', date: '2026-12-26', time: '14:30', content: 'knife', people: 2, each: CLASS }
const LATER: Booking = { id: 'jan2', date: '2027-01-02', time: '11:00', content: 'newyear', people: 8, each: MEAL }
const PAST: Booking[] = [
  { id: 'dec12', date: '2026-12-12', time: '13:00', content: 'dough', people: 1, each: CLASS },
  { id: 'nov28', date: '2026-11-28', time: '18:00', content: 'yearend', people: 10, each: MEAL, canceled: true },
  { id: 'oct24', date: '2026-10-24', time: '12:00', content: 'reunion', people: 6, each: MEAL },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = { ko: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }

const COPY = defineCopy({
  ko: {
    title: '예약',
    make: '새 예약',
    laterTitle: '그다음 예약',
    pastTitle: '지난 예약',
    day: ({ month, date }: { month: number; date: number }) => `${month}월 ${date}일`,
    fullDay: ({ month, date, weekday }: { month: number; date: number; weekday: number }) => `${month}월 ${date}일 ${DAYS.ko[weekday]}`,
    clock: ({ period, hour, minute }: { period: 'am' | 'pm'; hour: number; minute: string }) => `${period === 'am' ? '오전' : '오후'} ${hour}:${minute}`,
    /** 한국어는 부품의 기본 문구 그대로 */
    left: undefined as DaysLeftLabels | undefined,
    contents: { knife: '손칼국수 면 뽑기 수업', newyear: '새해 가족 식사', dough: '반죽 수업', yearend: '송년 식사', reunion: '동창 모임 식사' } as Record<ContentId, string>,
    kitchen: '주방 교실',
    room: '안쪽방',
    people: (n: number) => `${n}명`,
    refunded: (amount: string) => `가게 사정으로 취소, ${amount} 환불`,
    change: '시간 변경',
    cancel: '예약 취소',
    again: '다시 예약',
  },
  en: {
    title: 'Bookings',
    make: 'New booking',
    laterTitle: 'After that',
    pastTitle: 'Past bookings',
    day: ({ month, date }: { month: number; date: number }) => `${MONTHS[month - 1]} ${date}`,
    fullDay: ({ month, date, weekday }: { month: number; date: number; weekday: number }) => `${DAYS.en[weekday]}, ${MONTHS[month - 1]} ${date}`,
    clock: ({ period, hour, minute }: { period: 'am' | 'pm'; hour: number; minute: string }) => `${hour}:${minute} ${period === 'am' ? 'AM' : 'PM'}`,
    left: { today: 'Today', tomorrow: 'Tomorrow', dayAfter: 'In 2 days', later: (days: number) => `In ${days} days` },
    contents: { knife: 'Knife-cut noodle class', newyear: 'New Year family meal', dough: 'Dough class', yearend: 'Year-end meal', reunion: 'Reunion meal' } as Record<ContentId, string>,
    kitchen: 'Kitchen studio',
    room: 'Inner Room',
    people: (n: number) => (n === 1 ? '1 person' : `${n} people`),
    refunded: (amount: string) => `Canceled by the shop, ${amount} refunded`,
    change: 'Change time',
    cancel: 'Cancel',
    again: 'Book again',
  },
})

export const BookingsScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const amountOf = ({ people, each }: Booking) => price({ amount: people * each, lang })

  return (
    <div className="kit-screen kit-app skd-app skd-shop" style={{ '--kit-first-photo-ratio': '390 / 220' } as CSSProperties}>
      <AppBar
        title={t.title}
        level={2}
        actions={
          <>
            <ShopMenu current="bookings" />
            <a className="kit-icon-button" href={HERE} aria-label={t.make}>
              <Icon name="plus" />
            </a>
          </>
        }
      />
      <FirstStatus
        doing={daysLeftLabel({ date: NEXT.date, today: TODAY, labels: t.left }) ?? ''}
        when={
          <>
            {t.fullDay(dateParts(NEXT.date))}
            <br />
            {t.clock(clockParts(NEXT.time))}
          </>
        }
        href={HERE}
        photo={{ src: sitePhotoSrc('cut'), alt: sitePhotoAlt({ id: 'cut', lang }) }}
        left={
          <>
            {t.contents[NEXT.content]}
            <small>{`${t.kitchen}, ${t.people(NEXT.people)}, ${amountOf(NEXT)}`}</small>
          </>
        }
        actions={
          <>
            <button type="button" className="kit-button kit-button-outline">
              {t.change}
            </button>
            <button type="button" className="kit-button kit-button-outline">
              {t.cancel}
            </button>
          </>
        }
      />
      <NextSection title={t.laterTitle} edge="band" className="skd-later">
        <ItemRow
          href={HERE}
          media={<PhotoFrame src={sitePhotoSrc('inner-a')} alt="" />}
          name={`${t.fullDay(dateParts(LATER.date))} ${t.clock(clockParts(LATER.time))}`}
          sub={`${t.room}, ${t.contents[LATER.content]}, ${t.people(LATER.people)}`}
        />
      </NextSection>
      <NextSection title={t.pastTitle} edge="band">
        <NextRows
          lead="date"
          rows={PAST.map((booking) => ({
            id: booking.id,
            when: t.day(dateParts(booking.date)),
            name: t.contents[booking.content],
            sub: booking.canceled ? t.refunded(amountOf(booking)) : `${t.people(booking.people)}, ${amountOf(booking)}`,
            href: HERE,
            value: (
              <button type="button" className="kit-next-take">
                <span className="kit-sr">{t.contents[booking.content]} </span>
                {t.again}
              </button>
            ),
          }))}
        />
      </NextSection>
      <ShopTabs current="bookings" />
    </div>
  )
}
