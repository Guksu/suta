import { useRef, useState } from 'react'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { IconName } from '@skills/layout-principles/assets/icons'
import { clashOf, clockOf, laneNow, usedLength } from '@skills/screen-kit/assets/deskBoard'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { ChoiceMenu } from '@skills/screen-kit/assets/ScreenKitDesk'
import { LanesBoard, type LaneItem } from '@skills/screen-kit/assets/ScreenKitDeskBoard'
import { BoardFoot, DeskActions, DeskFacts, DeskFrame, DeskLine, DeskNow, DeskWork, Kbd, SideBlock, UndoButton, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { defineCopy, useDemoLang } from '../../demoLang'
import { SEND_AFTER } from './salesData'
import { amountOf, BOOKED, DAYS, NOW, ORDERS, placeFor, REQUESTS, ROOM_CLOSE, ROOM_OPEN, roomFee, roomFree, TODAY, type Booking, type Request } from './serviceDay'
import { josa, NOTE, roomShort, span } from './serviceText'
import { price, ROOM_IDS, ROOMS, SHOP, type RoomId } from './siteData'

/* 별실 예약판 — 예약을 맡은 사람이 전화를 받으며 보는 화면이다.
 * 가장 많이 하는 처리 하나는 "들어온 신청 하나를 방과 시각에 넣는다", 가장 큰 면의 축은 방 셋 × 시각(11:00–20:00)이다.
 * 신청을 고르면 판이 그 날로 가고, 들어갈 자리가 점선 막대로 먼저 보인다. 사람 수가 방의 크기를 정하므로 신청의 앞 칸은 이름이 아니라 몇 명인지다. */

/** 이만큼 지나도 안 오면 방을 비워도 된다 — 웹의 이용 안내와 같은 약속 */
const HOLD = 20
const SEND = clockOf(NOW + SEND_AFTER)

type MailWhy = 'booked' | 'ask' | 'released' | 'moved'
/** 버튼이 말하는 자리 — day는 오늘이 아닐 때만 */
type Where = { day?: { date: number; weekday: string }; room: string; time: string }

const COPY = defineCopy({
  ko: {
    title: '별실 예약',
    nav: ['별실', '주문', '메뉴', '정산', '직원'],
    navLabel: '홀 메뉴',
    find: '예약 찾기',
    findHint: '이름이나 전화 뒷자리',
    date: '12월 18일 금요일',
    seat: '홀',
    user: '나해솔',
    settings: '설정',
    menu: '메뉴 열기',
    keysLabel: '단축키',
    keys: [['↑ ↓', '신청 고르기'], ['Enter', '방 잡기'], ['← →', '날짜 옮기기'], ['1–3', '방에 든 손님 처리'], ['Shift+화살표', '고른 예약 옮기기'], ['Ctrl+Z', '되돌리기'], ['Ctrl+K', '찾기']] as [string, string][],
    days: '날짜',
    weekday: ['일', '월', '화', '수', '목', '금', '토'],
    day: (date: number, weekday: string) => `${date}일 ${weekday}`,
    today: '오늘',
    dayName: (date: number, weekday: string) => `${date}일 ${weekday}요일`,
    undo: '되돌리기',
    board: '방별 시간표',
    tabs: '볼 방',
    seats: (count: number) => `${count}명 방`,
    people: (count: number) => `${count}명`,
    guest: (name: string) => `${name} 님`,
    until: (time: string) => `${time}까지`,
    free: '비었어요',
    late: (minutes: number) => `${minutes}분째 안 와요`,
    waited: (minutes: number) => `${minutes}분째`,
    inside: '안에',
    waiting: '기다림',
    asks: (count: number) => ({ before: '신청 ', count, after: '건' }),
    next: '다음',
    count: '예약',
    first: '첫 손님',
    countOf: (count: number) => `${count}건`,
    none: '없음',
    left: '나갔어요',
    came: '들어왔어요',
    release: '방 비우기',
    order: (no: number, amount: string) => `주문 ${no}번, ${amount}`,
    held: '답을 기다려요',
    want: '넣을 자리',
    gap: (length: string) => `${length} 빔`,
    gapTo: (time: string) => `${time}로 옮기기`,
    states: { done: '나감', now: '안에 있음', booked: '받은 예약', missing: '아직 안 옴' },
    legend: ['방에 있어요', '받은 예약', '안 온 시간', '넣을 자리'],
    legendLabel: '막대 견본',
    side: '고른 것',
    via: { text: '문자', call: '전화' } as Record<Request['via'], string>,
    asked: (via: string, time: string) => `${time}에 ${via}`,
    facts: { when: '바라는 때', time: '시각', size: '인원', room: '방', phone: '전화', fee: '이용료', pay: '낼 돈', order: '주문', start: '시작' },
    fee: (hours: number, hourly: string, total: string) => `${hours}시간 × ${hourly} = ${total}`,
    noOrder: '아직 안 시켰어요',
    exact: (note: string | undefined) => note ?? '바라는 때에 비어 있어요. 이용료는 나갈 때 받아요',
    moved: (time: string, room: string, other: string) => `${time}에는 들어갈 방이 없어요. ${room} ${other}이면 돼요`,
    offTime: (time: string) => `바란 때는 ${time}예요. 다른 때라 먼저 물어봐요`,
    /** 오늘 것이 아니면 날짜가 앞에 — 판이 그날로 넘어가도 버튼만 보고 누르는 손이 있다 */
    place: ({ day, room, time }: Where) => `${day ? `${day.date}일 ` : ''}${room} ${time}에 잡기`,
    askOther: ({ day, room, time }: Where) => `${day ? `${day.date}일 ` : ''}${room} ${time}로 물어보기`,
    hint: `문자는 ${SEND_AFTER}분 뒤에 나가요`,
    why: {
      done: '나간 손님이에요.',
      in: (time: string) => `${time}에 비우기로 했어요. 이용료와 식사를 함께 받아요.`,
      missing: (calls: string) => `${HOLD}분이 지나 방을 비워도 돼요. ${calls}에 전화했는데 안 받았어요.`,
      booked: '끌거나 Shift와 화살표로 옮길 수 있어요.',
      held: '다른 때를 물어봤어요. 답이 오면 확정해요.',
    },
    call: '전화하기',
    calling: '거는 중',
    requests: '방을 못 잡은 신청',
    noRequests: '들어온 신청을 다 넣었어요',
    noRequestsWhy: '새 신청은 전화나 문자로 와요. 판에서 예약을 누르면 여기에 나와요.',
    noRoom: '자리 없음',
    mails: (time: string) => `${time}에 나갈 문자`,
    mail: {
      booked: (room: string, when: string) => `${room} ${when} 확정`,
      ask: (room: string, when: string) => `${room} ${when}로 어떠세요`,
      released: (room: string, when: string) => `${room} ${when} 예약을 풀었어요`,
      moved: (room: string, when: string) => `${room} ${when}로 옮겼어요`,
    } as Record<MailWhy, (room: string, when: string) => string>,
    said: {
      booked: (name: string) => `${name} 님을 넣었어요. 문자는 ${SEND}에 나가요`,
      ask: (name: string) => `${name} 님에게 ${SEND}에 물어봐요`,
      left: (room: string) => `${room}이 비었어요`,
      came: (name: string) => `${name} 님이 들어왔어요`,
      released: (room: string) => `${room}을 비웠어요. 문자는 ${SEND}에 나가요`,
      moved: (room: string, time: string) => `${room} ${time}로 옮겼어요. 문자는 ${SEND}에 나가요`,
      small: (room: string, seats: number) => `${room}은 ${seats}명까지예요`,
      clash: (name: string) => `${name} 님과 겹쳐서 못 옮겼어요`,
      edge: '더 옮길 자리가 없어요',
      undone: (label: string) => `${josa(label, '를', '을')} 되돌렸어요`,
    },
    act: { booked: '예약', ask: '묻기', left: '퇴실', came: '입실', released: '방 비우기', moved: '옮기기' },
    past: '지난 때예요',
    clash: '겹쳐요',
  },
  en: {
    title: 'Room bookings',
    nav: ['Rooms', 'Orders', 'Menu', 'Closing', 'Staff'],
    navLabel: 'Floor menu',
    find: 'Find a booking',
    findHint: 'Name or last 4 digits',
    date: 'Fri, Dec 18',
    seat: 'Floor',
    user: 'Haesol Na',
    settings: 'Settings',
    menu: 'Open menu',
    keysLabel: 'Shortcuts',
    keys: [['↑ ↓', 'Pick a request'], ['Enter', 'Book the room'], ['← →', 'Change the day'], ['1–3', 'Guests in that room'], ['Shift+arrows', 'Move the picked booking'], ['Ctrl+Z', 'Undo'], ['Ctrl+K', 'Find']],
    days: 'Day',
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    day: (date, weekday) => `${weekday} ${date}`,
    today: 'Today',
    dayName: (date, weekday) => `${weekday}, Dec ${date}`,
    undo: 'Undo',
    board: 'Timetable by room',
    tabs: 'Room to show',
    seats: (count) => `room for ${count}`,
    people: (count) => `${count} guests`,
    guest: (name) => name,
    until: (time) => `Until ${time}`,
    free: 'Free',
    late: (minutes) => `${minutes} min late`,
    waited: (minutes) => `${minutes} min`,
    inside: 'In',
    waiting: 'Late',
    asks: (count) => ({ before: '', count, after: count === 1 ? ' request' : ' requests' }),
    next: 'Next',
    count: 'Total',
    first: 'First',
    countOf: (count) => `${count} booked`,
    none: 'None',
    left: 'Clear room',
    came: 'They came',
    release: 'Release',
    order: (no, amount) => `Order ${no}, ${amount}`,
    held: 'Waiting for a reply',
    want: 'Goes here',
    gap: (length) => `${length} free`,
    gapTo: (time) => `Move to ${time}`,
    states: { done: 'left', now: 'in the room', booked: 'booked', missing: 'not here yet' },
    legend: ['In the room', 'Booked', 'Time not shown up', 'Suggested place'],
    legendLabel: 'What the bars mean',
    side: 'Picked',
    via: { text: 'text', call: 'call' },
    asked: (via, time) => `${via} ${time}`,
    facts: { when: 'Wants', time: 'Time', size: 'Party', room: 'Room', phone: 'Phone', fee: 'Room fee', pay: 'To pay', order: 'Order', start: 'Start' },
    fee: (hours, hourly, total) => `${hours} hr × ${hourly} = ${total}`,
    noOrder: 'Nothing ordered yet',
    exact: (note) => note ?? 'Free at the time they want. The room fee is paid on the way out',
    moved: (time, room, other) => `No room fits at ${time}. ${room} works at ${other}`,
    offTime: (time) => `They wanted ${time}, so ask them first`,
    place: ({ day, room, time }) => (day ? `Book ${room.replace(/ Room$/, '')}, ${day.weekday} ${time}` : `Book ${room}, ${time}`),
    askOther: ({ day, time }) => `Ask about ${day ? `${day.weekday} ` : ''}${time} instead`,
    hint: `Texts go out after ${SEND_AFTER} min`,
    why: {
      done: 'These guests have left.',
      in: (time) => `Due to leave at ${time}. They pay the room fee with the meal.`,
      missing: (calls) => `${HOLD} minutes have passed, so you may release the room. No answer at ${calls}.`,
      booked: 'Drag it, or press Shift and an arrow key, to move it.',
      held: 'Asked about another time. Confirm it when they reply.',
    },
    call: 'Call',
    calling: 'Calling',
    requests: 'Requests without a room',
    noRequests: 'Every request has a room',
    noRequestsWhy: 'New requests come by phone or text. Pick a booking on the board to see it here.',
    noRoom: 'Full',
    mails: (time) => `Texts going out at ${time}`,
    mail: {
      booked: (room, when) => `${room}, ${when} confirmed`,
      ask: (room, when) => `Would ${room}, ${when} work?`,
      released: (room, when) => `${room}, ${when} released`,
      moved: (room, when) => `Moved to ${room}, ${when}`,
    },
    said: {
      booked: (name) => `${name} booked. Text at ${SEND}`,
      ask: (name) => `${name} will be asked at ${SEND}`,
      left: (room) => `${room} is free`,
      came: (name) => `${name} is in the room`,
      released: (room) => `${room} released. Text at ${SEND}`,
      moved: (room, time) => `Moved to ${room}, ${time}. Text at ${SEND}`,
      small: (room, seats) => `${room} seats up to ${seats}`,
      clash: (name) => `Overlaps with ${name}, so it stayed`,
      edge: 'No more room that way',
      undone: (label) => `Undid ${label}`,
    },
    act: { booked: 'booking', ask: 'question', left: 'checkout', came: 'check-in', released: 'release', moved: 'move' },
    past: 'Already past',
    clash: 'Overlaps',
  },
})

type RoomBooking = Booking & { /** 다른 때를 물어보고 답을 기다린다 — 자리는 맡아 둔다 */ held?: boolean }
type Mail = { id: string; why: MailWhy; booking: RoomBooking }
type Floor = { bookings: RoomBooking[]; requests: Request[]; mails: Mail[]; fresh: string | null }

const NAV_ICONS: IconName[] = ['calendar-check', 'receipt', 'bowl', 'wallet', 'users']
const START: Floor = { bookings: BOOKED, requests: REQUESTS, mails: [], fresh: null }

const dateOf = (day: string) => ({ date: Number(day.slice(8)), weekday: new Date(`${day}T00:00:00Z`).getUTCDay() })

export const RoomsScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const screenRef = useRef<HTMLDivElement>(null)
  const floor = useUndo<Floor>(START)
  const press = usePressGate()
  const { bookings, requests, mails, fresh } = floor.state
  const [picked, setPicked] = useState<string | null>(REQUESTS[0].id)
  const [day, setDay] = useState(REQUESTS[0].day)
  /** 손으로 고른 자리 — 없으면 권하는 자리 */
  const [spot, setSpot] = useState<{ room: RoomId; start: number } | null>(null)
  const [find, setFind] = useState('')
  const [said, setSaid] = useState<string | null>(null)
  const [calling, setCalling] = useState<string | null>(null)

  const money = (amount: number) => price({ amount, lang })
  const roomName = (room: RoomId) => ROOMS[room].name[lang]
  const range = ({ start, end }: { start: number; end: number }) => `${clockOf(start)}–${clockOf(end)}`
  const dayText = (one: string) => (one === TODAY ? t.today : t.dayName(dateOf(one).date, t.weekday[dateOf(one).weekday]))
  const missing = (one: RoomBooking) => one.day === TODAY && !one.state && one.start + HOLD <= NOW

  const request = requests.find((one) => one.id === picked)
  const booking = bookings.find((one) => one.id === picked)
  const best = request && placeFor({ request, bookings, now: NOW })
  const at = request && (spot ?? best)
  const need = request ? request.end - request.start : 0
  const exact = request !== undefined && at?.start === request.start

  const pick = (id: string | null) => {
    setPicked(id)
    setSpot(null)
    setSaid(null)
    const next = requests.find((one) => one.id === id) ?? bookings.find((one) => one.id === id)
    if (next) setDay(next.day)
  }
  const mailOf = (why: MailWhy, one: RoomBooking): Mail => ({ id: `${one.id}-${why}`, why, booking: one })

  const place = () =>
    request &&
    at &&
    press(() => {
      const made: RoomBooking = { id: request.id, room: at.room, day: request.day, start: at.start, end: at.start + need, people: request.people, guest: request.guest, phone: request.phone, note: request.note, held: !exact || undefined }
      const why = exact ? 'booked' : 'ask'
      floor.act(`${t.guest(request.guest[lang])} ${t.act[why]}`, (now) => ({ bookings: [...now.bookings, made], requests: now.requests.filter((one) => one.id !== request.id), mails: [mailOf(why, made), ...now.mails], fresh: made.id }), request.id)
      const index = requests.findIndex((one) => one.id === request.id)
      // 신청이 끝나면 안 온 예약이 다음 할 일이다 — 사람이 방 하나를 비워 둔 채 기다리게 하고 있다
      const next = requests[index + 1] ?? requests[index - 1] ?? bookings.find(missing)
      setPicked(next?.id ?? null)
      setSpot(null)
      // 판은 늘 다음에 누를 것의 날에 있다 — 버튼이 "창가방 12:00에 잡기"라는데 판이 다른 날이면 어디에 넣는지 볼 수 없다. 방금 넣은 것은 결과 줄과 나갈 문자가 말한다
      if (next) setDay(next.day)
      setSaid(why === 'booked' ? t.said.booked(request.guest[lang]) : t.said.ask(request.guest[lang]))
    })
  const change = ({ one, why, next, mail, text }: { one: RoomBooking; why: keyof typeof t.act; next: RoomBooking | null; mail?: MailWhy; text: string }) =>
    press(() => {
      floor.act(`${t.guest(one.guest[lang])} ${t.act[why]}`, (now) => ({ ...now, fresh: next && next.start !== one.start ? next.id : null, bookings: next ? now.bookings.map((each) => (each.id === one.id ? next : each)) : now.bookings.filter((each) => each.id !== one.id), mails: mail ? [mailOf(mail, next ?? one), ...now.mails.filter((each) => each.booking.id !== one.id)] : now.mails }), one.id)
      if (!next && picked === one.id) setPicked(requests[0]?.id ?? null)
      setSaid(text)
    })
  const leave = (one: RoomBooking) => change({ one, why: 'left', next: { ...one, state: 'done', end: Math.max(NOW, one.start + 1) }, text: t.said.left(roomName(one.room)) })
  const enter = (one: RoomBooking) => change({ one, why: 'came', next: { ...one, state: 'in' }, text: t.said.came(one.guest[lang]) })
  const release = (one: RoomBooking) => change({ one, why: 'released', next: null, mail: 'released', text: t.said.released(roomName(one.room)) })
  const undo = () => {
    const back = floor.undo()
    if (!back) return
    setSpot(null)
    if (back.id) {
      setPicked(back.id)
      setDay((REQUESTS.find((one) => one.id === back.id) ?? BOOKED.find((one) => one.id === back.id))?.day ?? day)
    }
    setSaid(t.said.undone(back.label))
  }

  const spotText = request && at && { day: request.day === TODAY ? undefined : { date: dateOf(request.day).date, weekday: t.weekday[dateOf(request.day).weekday] }, room: roomName(at.room), time: clockOf(at.start) }
  const placeText = spotText && (exact ? t.place(spotText) : t.askOther(spotText))
  const main = () => {
    if (request) place()
    else if (booking?.state === 'in') leave(booking)
    else if (booking && missing(booking)) release(booking)
  }
  const order = requests.map((one) => one.id)
  const step = (by: number) => order.length > 0 && pick(order[Math.min(Math.max(order.indexOf(picked ?? '') + by, 0), order.length - 1)])
  const turn = (by: number) => setDay(DAYS[Math.min(Math.max(DAYS.indexOf(day) + by, 0), DAYS.length - 1)])

  const mine = (room: RoomId, on = day) => bookings.filter((one) => one.room === room && one.day === on)
  const live = day === TODAY
  const now = ROOM_IDS.map((room) => {
    const open = mine(room, TODAY).filter((one) => one.state !== 'done')
    const { next } = laneNow({ items: open.filter((one) => one.state !== 'in' && !missing(one)), now: NOW })
    return { room, inside: open.find((one) => one.state === 'in'), gone: open.find(missing), next }
  })
  const byKey = (index: number) => {
    const { inside, gone } = now[index]
    if (live && inside) leave(inside)
    else if (live && gone) release(gone)
  }

  useHotkeys(
    {
      Enter: main,
      'Ctrl+Z': undo,
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      ArrowRight: () => turn(1),
      ArrowLeft: () => turn(-1),
      'Ctrl+K': () => screenRef.current?.querySelector<HTMLInputElement>('.kit-search-input')?.focus(),
      ...Object.fromEntries(ROOM_IDS.map((_, index) => [String(index + 1), () => byKey(index)])),
    },
    { within: screenRef },
  )

  const words = find.trim().toLowerCase()
  const hit = (one: RoomBooking) => !words || `${one.guest.ko} ${one.guest.en} ${one.phone.slice(-4)}`.toLowerCase().includes(words)
  const party = (one: { guest: Booking['guest']; people: number }) => `${one.guest[lang]} ${lang === 'en' ? `(${one.people})` : t.people(one.people)}`

  const items: LaneItem[] = ROOM_IDS.flatMap((room) =>
    mine(room).map((one) => {
      const ordered = one.order ? ORDERS[one.order - 1] : undefined
      const state = one.state === 'done' ? 'done' : one.state === 'in' ? 'now' : missing(one) ? 'missing' : 'booked'
      return {
        id: one.id,
        lane: room,
        start: one.start,
        end: one.end,
        state,
        code: party(one),
        // 빨간 글자는 방 머리의 "24분째" 하나다 — 칸은 빗금이 이미 빨강이다
        what: state === 'missing' ? t.late(NOW - one.start) : one.held ? t.held : ordered ? t.order(ordered.no, money(amountOf(ordered))) : one.note && NOTE[one.note][lang],
        quiet: !hit(one),
        movable: state === 'booked',
        acts:
          state === 'missing' ? (
            <>
              <button type="button" className="kit-button kit-button-outline kit-button-small" onClick={() => setCalling(one.id)}>
                {calling === one.id ? t.calling : t.call}
              </button>
              <button type="button" className="kit-button kit-button-outline kit-button-small" aria-keyshortcuts={String(ROOM_IDS.indexOf(room) + 1)} onClick={() => release(one)}>
                <Kbd>{ROOM_IDS.indexOf(room) + 1}</Kbd>
                {t.release}
              </button>
            </>
          ) : undefined,
      }
    }),
  )
  if (request && at && request.day === day) items.push({ id: 'want', lane: at.room, start: at.start, end: at.start + need, state: 'want', code: party(request), what: t.want, clash: clashOf({ items: items.filter((one) => one.lane === at.room && one.state !== 'done'), start: at.start, end: at.start + need }) !== null })

  const starts = (room: RoomId) => Array.from({ length: (ROOM_CLOSE - ROOM_OPEN) / 60 }, (_, index) => ROOM_OPEN + index * 60).filter((start) => request && roomFree({ room, day: request.day, start, end: start + need, bookings, from: request.day === TODAY ? NOW : undefined }))
  const fitRooms = request ? ROOM_IDS.filter((room) => ROOMS[room].seats >= request.people) : []
  const setRoom = (room: string) => {
    const id = room as RoomId
    const list = starts(id)
    setSpot({ room: id, start: list.includes(at?.start ?? -1) ? at!.start : (list[0] ?? at?.start ?? ROOM_OPEN) })
  }

  const requestSide = request && (
    <section className="kit-side" aria-label={t.side}>
      <p className="kit-pick-name">
        {t.guest(request.guest[lang])} <small>{t.asked(t.via[request.via], clockOf(request.at))}</small>
      </p>
      <DeskFacts
        items={[
          [t.facts.size, t.people(request.people)],
          [t.facts.when, `${dayText(request.day)} ${range(request)}`],
          [
            t.facts.room,
            <span key="spot" className="kit-fact-picks">
              <ChoiceMenu label={t.facts.room} prefer="start" value={at?.room ?? ''} onChange={setRoom} options={fitRooms.map((room) => ({ value: room, label: roomShort({ room, lang }) }))} />
              <ChoiceMenu label={t.facts.start} value={String(at?.start ?? '')} onChange={(start) => at && setSpot({ room: at.room, start: Number(start) })} options={(at ? starts(at.room) : []).map((start) => ({ value: String(start), label: clockOf(start) }))} />
            </span>,
          ],
          [t.facts.fee, at ? t.fee(need / 60, ROOMS[at.room].hourly.toLocaleString('en-US'), money(roomFee({ room: at.room, start: 0, end: need }))) : t.none],
          [t.facts.phone, request.phone],
        ]}
      />
      <DeskActions
        why={exact ? t.exact(request.note && NOTE[request.note][lang]) : <b>{best && !best.exact && at?.start === best.start ? t.moved(clockOf(request.start), roomName(best.room), clockOf(best.start)) : t.offTime(clockOf(request.start))}</b>}
        result={said}
        hint={t.hint}
        main={
          <button type="button" className="kit-button" disabled={!at} onClick={place}>
            {placeText}
            <Kbd>Enter</Kbd>
          </button>
        }
      />
    </section>
  )

  const bookingSide = booking && (
    <section className="kit-side" aria-label={t.side}>
      <p className="kit-pick-name">
        {t.guest(booking.guest[lang])} <small>{roomName(booking.room)}</small>
      </p>
      <DeskFacts
        items={[
          [t.facts.size, t.people(booking.people)],
          [t.facts.time, `${dayText(booking.day)} ${range(booking)}`],
          [t.facts.order, booking.order ? t.order(booking.order, money(amountOf(ORDERS[booking.order - 1]))) : t.noOrder],
          [booking.order ? t.facts.pay : t.facts.fee, money(roomFee(booking) + (booking.order ? amountOf(ORDERS[booking.order - 1]) : 0))],
          [t.facts.phone, booking.phone],
        ]}
      />
      <DeskActions
        why={booking.state === 'done' ? t.why.done : booking.state === 'in' ? t.why.in(clockOf(booking.end)) : missing(booking) ? t.why.missing((booking.called ?? []).map(clockOf).join(', ')) : booking.held ? t.why.held : t.why.booked}
        result={said}
        hint={t.hint}
        main={
          booking.state === 'in' ? (
            <button type="button" className="kit-button" onClick={main}>
              {t.left}
              <Kbd>Enter</Kbd>
            </button>
          ) : missing(booking) ? (
            <button type="button" className="kit-button" onClick={main}>
              {t.release}
              <Kbd>Enter</Kbd>
            </button>
          ) : (
            <button type="button" className="kit-button kit-button-outline" onClick={() => setCalling(booking.id)}>
              {calling === booking.id ? t.calling : t.call}
            </button>
          )
        }
        more={
          missing(booking) ? (
            <>
              <button type="button" className="kit-button kit-button-outline" onClick={() => enter(booking)}>
                {t.came}
              </button>
              <button type="button" className="kit-button kit-button-outline" onClick={() => setCalling(booking.id)}>
                {calling === booking.id ? t.calling : t.call}
              </button>
            </>
          ) : undefined
        }
      />
    </section>
  )

  return (
    <div ref={screenRef} className="kit-screen kit-desk" style={vars({ '--kit-lane-head-pad': '8px', '--kit-lane-term': lang === 'en' ? '34px' : '40px', '--kit-lane-acts-width': lang === 'en' ? '158px' : '182px', '--kit-desk-frame-rail': lang === 'en' ? '68px' : undefined })}>
      <DeskFrame
        kind="rail"
        mainAs="div"
        brand={SHOP.name[lang]}
        place={SHOP.branch[lang]}
        navLabel={t.navLabel}
        nav={t.nav.map((label, index) => ({ label, icon: <Icon name={NAV_ICONS[index]} />, current: index === 0 }))}
        lead={
          <SearchField
            label={t.find}
            placeholder={t.findHint}
            value={find}
            onChange={setFind}
            onSubmit={() => {
              const found = words && bookings.find((one) => one.state !== 'done' && hit(one))
              if (found) pick(found.id)
            }}
          />
        }
        clock={{ date: t.date, time: clockOf(NOW) }}
        user={{ seat: t.seat, name: t.user }}
        settings={{ label: t.settings, icon: <Icon name="settings" size={20} /> }}
        keys={t.keys}
        keysLabel={t.keysLabel}
        menu={{ label: t.menu, icon: <Icon name="menu" /> }}
      >
        <DeskWork
          title={t.title}
          sideLabel={t.requests}
          now={
            request && at ? (
              <DeskNow label={`${t.requests} ${requests.length}`} title={party(request)} sub={`${dayText(request.day)} ${range({ start: at.start, end: at.start + need })}`}>
                <button type="button" className="kit-button" onClick={place}>
                  {placeText}
                </button>
              </DeskNow>
            ) : booking && missing(booking) ? (
              <DeskNow label={t.late(NOW - booking.start)} title={party(booking)} sub={`${roomName(booking.room)} ${range(booking)}`}>
                <button type="button" className="kit-button" onClick={main}>
                  {t.release}
                </button>
              </DeskNow>
            ) : undefined
          }
          tools={
            <>
              <div className="kit-chips" role="group" aria-label={t.days}>
                {DAYS.map((one) => {
                  const { date, weekday } = dateOf(one)
                  const many = requests.filter((each) => each.day === one).length
                  const asks = t.asks(many)
                  return (
                    <button key={one} type="button" className="kit-chip" aria-pressed={one === day} onClick={() => setDay(one)}>
                      {one === TODAY ? t.today : t.day(date, t.weekday[weekday])}
                      {many > 0 && (
                        <span className="kit-chip-count">
                          <span className="kit-sr"> {asks.before}</span>
                          {asks.count}
                          <span className="kit-sr">{asks.after}</span>
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
              <span className="kit-work-end">
                <UndoButton label={t.undo} onUndo={undo} count={floor.count} last={floor.last} />
              </span>
            </>
          }
          side={
            <>
              {requestSide || bookingSide || (
                <section className="kit-side" aria-label={t.side}>
                  <p className="kit-pick-name">{t.noRequests}</p>
                  <p className="kit-act-why">{t.noRequestsWhy}</p>
                </section>
              )}
              {requests.length > 0 && (
                <SideBlock title={t.requests} end={requests.length} flush>
                  <ul className="kit-lines" style={vars({ '--kit-line': '56px', '--kit-line-anchor': lang === 'en' ? '66px' : '36px' })}>
                    {requests.map((one) => {
                      const place = placeFor({ request: one, bookings, now: NOW })
                      return (
                        <DeskLine
                          key={one.id}
                          id={one.id}
                          anchor={t.people(one.people)}
                          name={`${one.day === TODAY ? t.today : t.day(dateOf(one.day).date, t.weekday[dateOf(one.day).weekday])} ${range(one)}`}
                          sub={`${one.guest[lang]}, ${t.asked(t.via[one.via], clockOf(one.at))}`}
                          end={place?.exact ? undefined : t.noRoom}
                          current={one.id === picked}
                          through={one.id === picked}
                          onSelect={() => pick(one.id)}
                        />
                      )
                    })}
                  </ul>
                </SideBlock>
              )}
              {mails.length > 0 && (
                <SideBlock title={t.mails(SEND)} end={mails.length} flush>
                  <ul className="kit-lines" style={vars({ '--kit-line': '52px' })}>
                    {mails.map(({ id, why, booking: one }) => (
                      <DeskLine key={id} name={t.guest(one.guest[lang])} sub={t.mail[why](lang === 'en' ? roomShort({ room: one.room, lang }) : roomName(one.room), `${dayText(one.day)} ${clockOf(one.start)}`)} end={one.phone.slice(-4)} />
                    ))}
                  </ul>
                </SideBlock>
              )}
            </>
          }
          foot={
            <BoardFoot
              legendLabel={t.legendLabel}
              legend={(
                [
                  ['busy', t.legend[0]],
                  ['open', t.legend[1]],
                  ['rest', t.legend[2]],
                  ['want', t.legend[3]],
                ] as const
              ).map(([mark, label]) => ({ mark, label }))}
            />
          }
        >
          <LanesBoard
            label={t.board}
            tabsLabel={t.tabs}
            noneText={t.none}
            stateText={t.states}
            from={ROOM_OPEN}
            to={ROOM_CLOSE}
            now={live ? NOW : undefined}
            step={60}
            fresh={fresh}
            picked={booking ? picked : null}
            onPick={pick}
            items={items}
            lanes={ROOM_IDS.map((room, index) => {
              const { inside, gone, next } = now[index]
              const list = mine(room).filter((one) => one.state !== 'done').sort((a, b) => a.start - b.start)
              const line = (one: RoomBooking) => (
                <>
                  {party(one)} <small>{clockOf(one.start)}</small>
                </>
              )
              return {
                id: room,
                no: lang === 'en' ? roomShort({ room, lang }) : roomName(room),
                name: t.seats(ROOMS[room].seats),
                free: live && !inside && !gone,
                until: live && !inside && !gone ? t.free : undefined,
                facts: live
                  ? [
                      gone && !inside
                        ? [
                            t.waiting,
                            <>
                              {party(gone)} <b className="kit-over">{t.waited(NOW - gone.start)}</b>
                            </>,
                          ]
                        : [
                            t.inside,
                            inside ? (
                              <>
                                {party(inside)} <small>{t.until(clockOf(inside.end))}</small>
                              </>
                            ) : null,
                          ],
                      [t.next, next ? line(next) : null],
                    ]
                  : [
                      [t.count, t.countOf(list.length)],
                      [t.first, list[0] ? line(list[0]) : null],
                    ],
                action:
                  live && inside ? (
                    <button type="button" className="kit-button kit-button-outline kit-button-small" aria-keyshortcuts={String(index + 1)} onClick={() => leave(inside)}>
                      <Kbd>{index + 1}</Kbd>
                      {t.left}
                    </button>
                  ) : undefined,
                foot: (
                  <>
                    <b>{span({ minutes: usedLength({ items: mine(room), from: ROOM_OPEN, to: ROOM_CLOSE }), lang })}</b> / {span({ minutes: ROOM_CLOSE - ROOM_OPEN, lang })}
                  </>
                ),
              }
            })}
            gaps={
              request && request.day === day
                ? { least: 60, need, after: at?.start, text: (minutes) => t.gap(span({ minutes, lang })), placeText: (start) => t.gapTo(clockOf(start)), fits: (room) => fitRooms.includes(room as RoomId), onPlace: ({ lane, start }) => setSpot({ room: lane as RoomId, start }) }
                : undefined
            }
            moveText={({ start, end, clash, past }) => (past ? t.past : clash ? t.clash : range({ start, end }))}
            onBlocked={({ id, with: other }) => {
              // 까닭은 옮기려던 예약 곁에 — 다른 예약의 칸에 "겹쳐서 못 옮겼어요"가 뜨면 무엇이 안 됐는지 모른다
              setPicked(id)
              setSaid(other ? t.said.clash(bookings.find((one) => one.id === other.id)?.guest[lang] ?? '') : t.said.edge)
            }}
            onMove={({ id, lane, start }) => {
              const one = bookings.find((each) => each.id === id)!
              const room = lane as RoomId
              setPicked(id)
              if (ROOMS[room].seats < one.people) return setSaid(t.said.small(roomName(room), ROOMS[room].seats))
              change({ one, why: 'moved', next: { ...one, room, start, end: start + one.end - one.start }, mail: 'moved', text: t.said.moved(roomName(room), clockOf(start)) })
            }}
          />
        </DeskWork>
      </DeskFrame>
    </div>
  )
}
