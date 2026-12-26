import { useEffect, useRef, useState } from 'react'
import { Modal } from '@skills/modal-dialog/assets/Modal'
import { RoomDone, RoomVisit } from '@skills/screen-kit/assets/ScreenKitRoom'
import { defineCopy, useDemoLang } from '../../demoLang'
import { BookingTool, cancelBooked, codeOf, dayText, freeUntil, hourText, isFreeToCancel, resetBooked, Sentences, useBooked } from './siteBooking'
import { BOOKING, PATH, price, ROOM_RULES, ROOMS, SHOP, WAY } from './siteData'
import { SiteMap } from './SiteMap'
import { Lines, sitePhoto, SiteScreen, type SiteFrame } from './siteShell'

/* 예약 완료 — 언제 만나는지가 가장 큰 글자이고, 그 아래가 오시는 길이다.
 * 별실 예약 화면에서 고른 것을 그대로 받는다(siteBooking). 처음에는 견본 예약이 들어 있다. */

const ASK_ID = 'booked-ask'

const COPY = defineCopy({
  ko: {
    screen: '예약 완료',
    done: '예약했어요',
    title: ({ long, hour }: { long: string; hour: string }) => [long, `${hour}에 만나요`],
    lead: ({ guest, phone }: { guest: string; phone: string }) => [`${guest} 님 휴대폰 ${phone}로 예약 내용을 보냈어요.`, '오시면 성함만 말씀해 주세요.'],
    canceled: '예약을 취소했어요',
    canceledWas: ({ long, hour }: { long: string; hour: string }) => `${long} ${hour} 예약이었어요.`,
    canceledFree: '이용료는 받지 않아요. 다른 날로 다시 예약하실 수 있어요.',
    canceledHalf: (fee: string) => `오늘 예약이라 이용료의 절반인 ${fee}을 받아요.`,
    code: '예약번호',
    room: '방',
    roomValue: ({ room, people }: { room: string; people: number }) => `${room}, ${people}명`,
    time: '시간',
    fee: '이용료',
    change: '예약 바꾸기',
    cancel: '예약 취소',
    again: '다시 예약하기',
    ask: '예약을 취소할까요?',
    askFree: (day: string) => `${day} 20:00까지는 이용료를 받지 않아요.`,
    keep: '그대로 두기',
    confirm: '예약 취소하기',
    way: '오시는 길',
    phone: '전화',
    parking: '주차',
    late: '늦으실 때',
    refund: '취소',
    free: (day: string) => `${day} 20:00까지 무료예요.`,
    directions: '길 찾기',
    map: '성수역 3번 출구에서 성수이로를 따라 내려와 연무장길로 꺾으면 가게가 보이는 지도',
  },
  en: {
    screen: 'Booking confirmed',
    done: 'You’re booked',
    title: ({ long, hour }: { long: string; hour: string }) => {
      const [weekday, day] = long.split(', ')
      return [`See you ${weekday},`, `${day} at ${hour}`]
    },
    lead: ({ guest, phone }: { guest: string; phone: string }) => [`We sent the details to ${guest} at ${phone}.`, 'Just give your name when you arrive.'],
    canceled: 'Your booking is canceled',
    canceledWas: ({ long, hour }: { long: string; hour: string }) => `It was for ${long} at ${hour}.`,
    canceledFree: 'There is no charge, and you can book again any time.',
    canceledHalf: (fee: string) => `The booking was for today, so we charge half the room fee, ${fee}.`,
    code: 'Booking no.',
    room: 'Room',
    roomValue: ({ room, people }: { room: string; people: number }) => `${room} for ${people}`,
    time: 'Time',
    fee: 'Room fee',
    change: 'Change booking',
    cancel: 'Cancel booking',
    again: 'Book again',
    ask: 'Cancel this booking?',
    askFree: (day: string) => `There is no charge until 20:00 on ${day}.`,
    keep: 'Keep it',
    confirm: 'Yes, cancel',
    way: 'Getting here',
    phone: 'Phone',
    parking: 'Parking',
    late: 'If late',
    refund: 'Canceling',
    free: (day: string) => `Free until 20:00 on ${day}.`,
    directions: 'Get directions',
    map: 'Map: from Seongsu Station exit 3, down Seongsui-ro, then left onto Yeonmujang-gil to the shop',
  },
})

export const BookedScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const booked = useBooked()
  const [asking, setAsking] = useState(false)
  const againRef = useRef<HTMLAnchorElement>(null)

  const room = ROOMS[booked.room]
  const won = (amount: number) => price({ amount, lang })
  const words = { ...dayText({ date: booked.date, lang }), hour: hourText({ time: booked.from, lang }) }
  const free = isFreeToCancel(booked.date)
  const until = freeUntil({ date: booked.date, lang })
  const half = won(booked.total / 2)

  useEffect(function 떠나면견본으로() {
    return resetBooked
  }, [])

  useEffect(
    function 취소뒤초점옮기기() {
      // 누른 "예약 취소"가 사라져 초점이 갈 곳을 잃는다 — 창이 닫힌 다음 그 자리에 선 링크로 옮긴다
      if (!booked.cancelled) return
      againRef.current?.focus({ preventScroll: true })
      // 길 안내가 접혀 화면이 짧아진다 — 바뀐 큰 글자가 붙은 머리 뒤에 남지 않게 글 묶음의 처음까지 올린다
      againRef.current?.closest('.kit-room-done-text')?.scrollIntoView({ block: 'nearest' })
    },
    [booked.cancelled],
  )

  return (
    <SiteScreen name={t.screen} current="rooms" kind="booking" header={{ tools: <BookingTool lang={lang} /> }} status={booked.cancelled ? t.canceled : ''}>
      {/* 취소한 뒤에는 화면이 답하는 것이 바뀐다 — 큰 글자가 "취소했어요"이고, 언제였는지는 그 아래 글로 내려간다 */}
      <RoomDone
        status={booked.cancelled ? undefined : t.done}
        title={booked.cancelled ? t.canceled : <Lines of={t.title(words)} />}
        lead={<Sentences of={booked.cancelled ? [t.canceledWas(words), free ? t.canceledFree : t.canceledHalf(half)] : t.lead({ guest: BOOKING.guest[lang], phone: BOOKING.guestPhone })} lang={lang} />}
        facts={[
          { label: t.code, value: codeOf(booked.date) },
          { label: t.room, value: t.roomValue({ room: room.name[lang], people: booked.people }) },
          { label: t.time, value: `${booked.from}–${booked.to}` },
          { label: t.fee, value: booked.cancelled ? (free ? won(0) : half) : won(booked.total) },
        ]}
        actions={
          booked.cancelled ? (
            <a ref={againRef} className="kit-button" href={PATH.room}>
              {t.again}
            </a>
          ) : (
            <>
              <a className="kit-button kit-button-outline" href={`${PATH.room}#room-when`}>
                {t.change}
              </a>
              <button type="button" className="kit-room-quiet" onClick={() => setAsking(true)}>
                {t.cancel}
              </button>
            </>
          )
        }
        photo={sitePhoto({ spot: room.booked, lang, frame })}
      />
      {/* 오지 않을 가게로 가는 길은 접는다 — 늦으실 때·취소 마감도 취소한 예약에는 없는 말이다 */}
      {!booked.cancelled && (
        <RoomVisit
          title={t.way}
          address={SHOP.address[lang]}
          lead={<Sentences of={WAY[lang]} lang={lang} />}
          rows={[
            { label: t.phone, value: <a href={`tel:${SHOP.phone.replaceAll('-', '')}`}>{SHOP.phone}</a> },
            { label: t.parking, value: ROOM_RULES.parking[lang] },
            { label: t.late, value: ROOM_RULES.lateBooked[lang] },
            { label: t.refund, value: free ? t.free(until) : ROOM_RULES.cancel[lang] },
          ]}
          action={
            <a className="kit-button" href={PATH.directions}>
              {t.directions}
            </a>
          }
          map={<SiteMap size="wide" />}
          mapPhone={<SiteMap size="phone" />}
          mapLabel={t.map}
        />
      )}

      <Modal open={asking} onClose={() => setAsking(false)} labelledBy={ASK_ID} className="skd-ask">
        <h2 id={ASK_ID}>{t.ask}</h2>
        <p>{free ? t.askFree(until) : t.canceledHalf(half)}</p>
        <div className="skd-ask-acts">
          <button type="button" className="kit-button kit-button-outline" onClick={() => setAsking(false)}>
            {t.keep}
          </button>
          <button
            type="button"
            className="kit-button"
            onClick={() => {
              setAsking(false)
              cancelBooked()
            }}
          >
            {t.confirm}
          </button>
        </div>
      </Modal>
    </SiteScreen>
  )
}
