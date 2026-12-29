import { useSyncExternalStore } from 'react'
import { addDays, dayParts } from '@skills/screen-kit/assets/monthGrid'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { Lang } from '../../i18n'
import { BOOKING, BOOKING_LINK, CALENDAR, PATH, type RoomId } from './siteData'
import { Lines } from './siteShell'

/* 별실 예약 두 화면(예약·예약 완료)이 함께 쓰는 것 — 넣은 예약 하나와 날짜를 적는 법.
 * 두 화면은 서로 다른 틀에 따로 서 있어서, 예약하기를 누른 화면이 고른 것을 완료 화면이 그대로 읽게 바깥에 하나를 둔다. */

export type Booked = { room: RoomId; date: string; from: string; to: string; people: number; total: number; cancelled: boolean }

const SAMPLE: Booked = { room: BOOKING.room, date: BOOKING.date, from: BOOKING.from, to: BOOKING.to, people: BOOKING.people, total: BOOKING.total, cancelled: false }

let booked = SAMPLE
const listeners = new Set<() => void>()

const put = (next: Booked) => {
  booked = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** 지금 들어 있는 예약 — 처음은 견본(창가방, 1월 9일 18:00–20:00)이다 */
export const useBooked = () => useSyncExternalStore(subscribe, () => booked)

export const book = (next: Omit<Booked, 'cancelled'>) => put({ ...next, cancelled: false })
export const cancelBooked = () => put({ ...booked, cancelled: true })
/** 화면을 떠나면 견본으로 돌려놓는다 — 다시 왔을 때 지난 예약이 남아 있지 않게 */
export const resetBooked = () => put(SAMPLE)

/** 예약번호 — 날짜 넉 자리 + 견본의 뒷자리 */
export const codeOf = (date: string) => `${date.slice(5).replace('-', '')}-${BOOKING.code.split('-')[1]}`

/** 전날까지만 무료다 — 오늘 예약은 이미 그때가 지났다 */
export const isFreeToCancel = (date: string) => date > CALENDAR.today

/* ---------------- 날짜와 시각을 적는 법 ---------------- */

const WEEKDAYS = {
  ko: ['일', '월', '화', '수', '목', '금', '토'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
}
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** day — "1월 9일" · "Jan 9", short — "1월 9일 (토)" · "Sat, Jan 9", long — "1월 9일 토요일" · "Saturday, January 9" */
export const dayText = ({ date, lang }: { date: string; lang: Lang }) => {
  const { month, day, weekday } = dayParts(date)
  const name = WEEKDAYS[lang][weekday]
  if (lang === 'ko') {
    const text = `${month}월 ${day}일`
    return { day: text, short: `${text} (${name})`, long: `${text} ${name}요일` }
  }
  const text = `${MONTHS_EN[month - 1].slice(0, 3)} ${day}`
  return { day: text, short: `${name.slice(0, 3)}, ${text}`, long: `${name}, ${MONTHS_EN[month - 1]} ${day}` }
}

/** "18:00" → "저녁 6시" · "6 pm" */
export const hourText = ({ time, lang }: { time: string; lang: Lang }) => {
  const hour = Number(time.slice(0, 2))
  const twelve = hour % 12 || 12
  if (lang === 'en') return `${twelve} ${hour < 12 ? 'am' : 'pm'}`
  const part = hour < 12 ? '오전' : hour < 17 ? '낮' : '저녁'
  return `${part} ${twelve}시`
}

/** 무료로 취소할 수 있는 마지막 날 */
export const freeUntil = ({ date, lang }: { date: string; lang: Lang }) => dayText({ date: addDays({ date, days: -1 }), lang }).day

/** 영어 화면의 달력 문구 — 한국어는 RoomDays의 기본값을 쓴다 */
export const DAYS_LABELS_EN = {
  month: ({ year, month }: { year: number; month: number }) => `${MONTHS_EN[month - 1]} ${year}`,
  weekdays: WEEKDAYS.en.map((name) => name.slice(0, 3)),
  weekdaysFull: WEEKDAYS.en,
  day: ({ month, weekday }: { month: number; weekday: string }) => ({ before: `${MONTHS_EN[month - 1]} `, after: ` ${weekday}` }),
  states: { past: 'past', beyond: 'not open for booking yet', closed: 'closed', full: 'fully booked' },
  prev: 'Previous month',
  next: 'Next month',
  open: 'Calendar',
  close: 'Close',
  strip: 'Date',
  more: (month: number) => ({ text: MONTHS_EN[month - 1].slice(0, 3), label: 'dates' }),
}

/* ---------------- 두 줄 소개 글 ---------------- */

/** 한국어는 문장마다 줄을 나누고, 영어는 한 문장이 한 줄보다 길어 폭에 맡긴다 — 나누면 짧은 토막이 가운데에 남는다 */
export const Sentences = ({ of, lang }: { of: readonly string[]; lang: Lang }) => (lang === 'ko' ? <Lines of={of} /> : of.join(' '))

/* ---------------- 폰 머리의 예약 확인 ---------------- */

/** 넓은 화면에서는 글자 링크(전화번호 옆)가 맡고, 폰에서는 메뉴 단추 옆의 아이콘이 된다 */
export const BookingTool = ({ lang }: { lang: Lang }) => (
  <a className="kit-site-tool kit-site-phone" href={PATH.booked} aria-label={BOOKING_LINK.label[lang]}>
    <Icon name="calendar-check" />
  </a>
)
