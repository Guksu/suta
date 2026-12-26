import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { Modal } from '@skills/modal-dialog/assets/Modal'
import {
  RoomAlbum,
  RoomBar,
  RoomCarry,
  RoomDays,
  RoomFacts,
  RoomFood,
  RoomGuide,
  RoomIntro,
  RoomOthers,
  RoomPanel,
  RoomPeople,
  RoomPhotos,
  RoomSlots,
  RoomTabs,
  RoomWhen,
  usePassed,
} from '@skills/screen-kit/assets/ScreenKitRoom'
import { slotRangeTime, type SlotRange } from '@skills/screen-kit/assets/slotRange'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { SiteSpotId } from '../../shared/sitePhotos'
import { book, BookingTool, dayText, DAYS_LABELS_EN, Sentences } from './siteBooking'
import { BOOKING, CALENDAR, PATH, price, ROOM_IDS, ROOM_MEALS, ROOM_RULES, ROOMS, type RoomIcon, type RoomId } from './siteData'
import { Lines, sitePhoto, SiteScreen, type SiteFrame } from './siteShell'

/* 별실 예약 — 사진으로 방을 보고, 본문에서 날짜·시간·인원을 고르면 오른쪽 예약 내용이 되읽는다.
 * 폰은 같은 순서에서 고르는 자리가 사실보다 먼저 오고, 예약 내용은 아래 고정 바가 맡는다. */

/** 예약 내용의 칸이 데려가는 자리 — 스물 넘는 화면이 한 쪽에 있어 이름이 겹치지 않게 화면 이름을 앞에 둔다 */
const WHEN_ID = 'room-when'
const WHO_ID = 'room-who'
const ALBUM_ID = 'room-album'

type SlotLabels = ComponentProps<typeof RoomSlots>['labels']

const COPY = defineCopy({
  ko: {
    screen: '별실 예약',
    rooms: '방',
    photos: (room: string) => `${room} 사진`,
    photosLabels: { openAll: (count: number) => `사진 ${count}장 모두 보기`, position: ({ index, count }: { index: number; count: number }) => `${index} / ${count}` },
    close: '닫기',
    seats: (count: number) => `${count}인`,
    when: '날짜와 시간',
    fullHint: '줄 그은 날은 예약이 찼고, 일요일과 새해 첫날은 쉬어요.',
    time: '시간',
    slots: undefined as SlotLabels, // 부품의 기본 문구가 한국어다
    slotsToday: '지났거나 예약됨', // 오늘은 이미 지난 시간도 함께 잠긴다
    slotsHint: '쓰실 시간을 이어서 눌러 주세요.',
    people: '인원',
    count: (count: number) => `${count}명`,
    stepper: (count: number) => `${count}명`,
    peopleLabels: { less: '한 명 줄이기', more: '한 명 늘리기' },
    guide: '이용 안내',
    cancel: '취소',
    late: '늦으실 때',
    food: '음식 반입',
    summary: '예약 내용',
    bar: '합계와 예약 버튼',
    date: '날짜',
    notYet: '아직 고르지 않았어요',
    rate: (price: string) => `1시간 ${price}`,
    total: '합계',
    calc: ({ price, hours }: { price: string; hours: number }) => `${price} × ${hours}시간`,
    book: '예약하기',
    pickTime: '시간을 골라 주세요',
    carry: ({ room, rest }: { room: string; rest: string }) => `${room}, ${rest}`,
    meals: ['식사는 방에서', '주문해요'],
    mealsLead: ['자리에 앉아 고르시면 방으로 가져다드려요.', '메뉴와 값은 홀과 같아요.'],
    mealNotes: { kal: '국물은 따로 드려요' } as Record<string, string | undefined>,
    menu: '메뉴 전체 보기',
    bigger: '더 여럿이 오신다면',
    others: '다른 방도 있어요',
  },
  en: {
    screen: 'Room booking',
    rooms: 'Room',
    photos: (room: string) => `${room} photos`,
    photosLabels: { openAll: (count: number) => `See all ${count} photos`, position: ({ index, count }: { index: number; count: number }) => `${index} / ${count}` },
    close: 'Close',
    seats: (count: number) => `for ${count}`,
    when: 'Date and time',
    fullHint: 'Crossed-out days are full. Closed Sundays and Jan 1.',
    time: 'Time',
    slots: {
      whole: ({ from, to, hours }: { from: string; to: string; hours: number }) => `${from}–${to}, ${hours} ${hours === 1 ? 'hour' : 'hours'}`,
      start: ({ from }: { from: string }) => `From ${from}`,
      end: ({ to, hours }: { to: string; hours: number }) => `to ${to}, ${hours} hours`,
      taken: 'booked',
    } as SlotLabels,
    slotsToday: 'past or booked',
    slotsHint: 'Tap the first and last hour you need.',
    people: 'People',
    count: (count: number) => (count === 1 ? '1 person' : `${count} people`),
    stepper: (count: number) => `${count}`, // 바로 왼쪽에 People이 있고, 낱말까지 넣으면 버튼 사이가 찬다
    peopleLabels: { less: 'One fewer person', more: 'One more person' },
    guide: 'Good to know',
    cancel: 'Canceling',
    late: 'If late',
    food: 'Food',
    summary: 'Your booking',
    bar: 'total and booking button',
    date: 'Date',
    notYet: 'Not chosen yet',
    rate: (price: string) => `${price} an hour`,
    total: 'Total',
    calc: ({ price, hours }: { price: string; hours: number }) => `${price} × ${hours} ${hours === 1 ? 'hour' : 'hours'}`,
    book: 'Book this room',
    pickTime: 'Choose a time',
    carry: ({ room, rest }: { room: string; rest: string }) => `${room}: ${rest}`,
    meals: ['Order your meal', 'from the room'],
    mealsLead: ['Take a seat and choose; we bring it to you.', 'Same menu and prices as the dining hall.'],
    mealNotes: { kal: 'side of broth' } as Record<string, string | undefined>,
    menu: 'See the full menu',
    bigger: 'Coming with more people?',
    others: 'Other rooms',
  },
})

/** 긴 의자·의자·아기 의자·시계 — 공용 아이콘에 없는 것과, 네 개가 나란히 설 때 크기가 맞게 다시 그린 시계 */
const Drawn = ({ children }: { children: ReactNode }) => (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)
const FACT_ICONS: Record<RoomIcon, ReactNode> = {
  users: <Icon name="users" />,
  bench: (
    <Drawn>
      <path d="M3.500 5h17v4.500h-17zM2.500 14h19M5 14v5.500M19 14v5.500M7 9.500V14M17 9.500V14" />
    </Drawn>
  ),
  chair: (
    <Drawn>
      <path d="M6.500 3.500h11V8h-11zM5.500 13h13M6.500 13v7.500M17.500 13v7.500M8.500 8v5M15.500 8v5" />
    </Drawn>
  ),
  baby: (
    <Drawn>
      <path d="M8 11V6.500a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3V11M5 11h14v3H5zM7.500 14l-2 7M16.500 14l2 7M6.500 17.500h11" />
    </Drawn>
  ),
  clock: (
    <Drawn>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.200 2" />
    </Drawn>
  ),
}

export const RoomScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [roomId, setRoomId] = useState<RoomId>(BOOKING.room)
  const [date, setDate] = useState(BOOKING.date)
  const [range, setRange] = useState<SlotRange>(BOOKING.range)
  const [people, setPeople] = useState(BOOKING.people)
  const [album, setAlbum] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  const passed = usePassed({ ref: panelRef })

  const room = ROOMS[roomId]
  const name = room.name[lang]
  const won = (amount: number) => price({ amount, lang })
  const photo = ({ spot, alt }: { spot: SiteSpotId; alt?: string }) => sitePhoto({ spot, lang, frame, alt })
  const photos = room.photos.map((spot) => photo({ spot }))
  const day = dayText({ date, lang })
  const time = slotRangeTime({ slots: CALENDAR.hours, range, stepMinutes: CALENDAR.stepMinutes })
  const span = time && `${time.from}–${time.to}`
  const hours = time ? time.minutes / 60 : 0
  const amount = hours * room.hourly
  const rate = t.rate(won(room.hourly))

  const pickRoom = (next: RoomId) => {
    setRoomId(next)
    // 큰 방에서 일곱 명을 고르고 네 명 방으로 옮기면 정원까지만 남긴다
    setPeople(Math.min(people, ROOMS[next].seats))
  }
  const pickDate = (next: string) => {
    setDate(next)
    // 날마다 찬 시간이 달라, 고른 시간을 그대로 옮기면 남의 예약과 겹칠 수 있다
    setRange(null)
  }

  /** 시간을 고르기 전에는 못 누르는 버튼이고, 그 글자가 할 일을 말한다 */
  const action = (hint: string) =>
    time ? (
      <a className="kit-button" href={PATH.booked} onClick={() => book({ room: roomId, date, from: time.from, to: time.to, people, total: amount })}>
        {t.book}
      </a>
    ) : (
      <button type="button" className="kit-button" disabled>
        {hint}
      </button>
    )

  return (
    <SiteScreen
      name={t.screen}
      current="rooms"
      kind="booking"
      header={{
        tools: <BookingTool lang={lang} />,
        ...(passed && { end: <RoomCarry when={t.carry({ room: name, rest: span ? `${day.short} ${span}` : rate })} total={time ? won(amount) : undefined} action={action(t.pickTime)} /> }),
      }}
      bar={<RoomBar total={time ? won(amount) : rate} note={span ? `${day.short} ${span}` : t.pickTime} action={action(t.book)} label={`${t.screen} ${t.bar}`} />}
    >
      <RoomPhotos key={roomId} label={t.photos(name)} photos={photos} onOpenAll={() => setAlbum(true)} labels={t.photosLabels} />
      <div className="kit-room">
        <div className="kit-room-about">
          <RoomTabs
            label={t.rooms}
            name="site-room"
            value={roomId}
            onChange={(value) => pickRoom(value as RoomId)}
            rooms={ROOM_IDS.map((value) => ({ value, name: ROOMS[value].name[lang], meta: t.seats(ROOMS[value].seats) }))}
          />
          <RoomIntro name={name} lead={<Sentences of={room.lead[lang]} lang={lang} />} />
          <RoomFacts facts={room.facts.map((fact) => ({ icon: FACT_ICONS[fact.icon], title: fact.title[lang], note: fact.note[lang] }))} />
          <RoomWhen
            id={WHEN_ID}
            title={t.when}
            dayTitle={day.long}
            days={
              <RoomDays
                value={date}
                onChange={pickDate}
                today={CALENDAR.today}
                min={CALENDAR.min}
                max={CALENDAR.max}
                isClosed={CALENDAR.isClosed}
                isFull={CALENDAR.isFull}
                hint={t.fullHint}
                labels={lang === 'en' ? DAYS_LABELS_EN : undefined}
              />
            }
          >
            <RoomSlots label={t.time} slots={CALENDAR.hours} range={range} onChange={setRange} blocked={CALENDAR.takenOn(date)} maxLength={CALENDAR.maxSlots} stepMinutes={CALENDAR.stepMinutes} labels={date === CALENDAR.today ? { ...t.slots, taken: t.slotsToday } : t.slots} />
            <p className="kit-room-hint">{t.slotsHint}</p>
            <RoomPeople id={WHO_ID} label={t.people} value={people} onChange={setPeople} max={room.seats} format={t.stepper} labels={t.peopleLabels} />
          </RoomWhen>
          <RoomGuide
            title={t.guide}
            rows={[
              { label: t.cancel, value: ROOM_RULES.cancel[lang] },
              { label: t.late, value: ROOM_RULES.late[lang] },
              { label: t.food, value: ROOM_RULES.food[lang] },
            ]}
          />
        </div>
        <RoomPanel
          ref={panelRef}
          label={t.summary}
          name={name}
          rate={rate}
          fields={[
            { label: t.date, value: day.short, href: `#${WHEN_ID}` },
            { label: t.people, value: t.count(people), href: `#${WHO_ID}` },
            { label: t.time, value: span, placeholder: t.notYet, href: `#${WHEN_ID}`, wide: true },
          ]}
          total={time ? { label: t.total, calc: t.calc({ price: won(room.hourly), hours }), value: won(amount) } : undefined}
          action={action(t.pickTime)}
          note={ROOM_RULES.pay[lang]}
        />
      </div>

      <RoomFood
        title={<Lines of={t.meals} />}
        lead={<Sentences of={t.mealsLead} lang={lang} />}
        items={ROOM_MEALS.map((dish) => ({ name: dish.name[lang], note: t.mealNotes[dish.id], price: won(dish.amount) }))}
        more={{ label: t.menu, href: PATH.store }}
        photo={photo({ spot: 'roomMenu' })}
      />
      <RoomOthers
        title={roomId === 'window' ? t.bigger : t.others}
        rooms={ROOM_IDS.filter((id) => id !== roomId)
          .sort((a, b) => ROOMS[b].seats - ROOMS[a].seats)
          .map((id) => ({
            name: ROOMS[id].name[lang],
            meta: t.seats(ROOMS[id].seats),
            price: t.rate(won(ROOMS[id].hourly)),
            note: ROOMS[id].card[lang],
            // 이 화면 안에서 방만 바뀐다 — 없는 #이름이라 화면의 맨 위로 간다
            href: `${PATH.room}#${id}`,
            photo: photo({ spot: ROOMS[id].photos[0], alt: '' }),
            onClick: () => pickRoom(id),
          }))}
      />

      <Modal open={album} onClose={() => setAlbum(false)} labelledBy={ALBUM_ID} className="kit-room-album">
        <RoomAlbum titleId={ALBUM_ID} title={t.photos(name)} photos={photos} onClose={() => setAlbum(false)} closeLabel={t.close} />
      </Modal>
    </SiteScreen>
  )
}
