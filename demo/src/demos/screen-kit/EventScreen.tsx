import { useRef, useState } from 'react'
import { EventBar, EventFacts, EventPrices, EventWay, LongLine, PlaceProgram, type EventFact } from '@skills/screen-kit/assets/ScreenKitEvent'
import { eventPhase, nextSlot, slotState } from '@skills/screen-kit/assets/eventPhase'
import { QuantityStepper } from '@skills/quantity-stepper/assets/QuantityStepper'
import '@skills/screen-kit/assets/screen-kit-form.css'
import { defineCopy, useDemoLang } from '../../demoLang'
import { TABLE_SIZE } from '../../shared/tableArt'
import { DAYS, MOMENTS, PRICE, SEATS_PER_SHOP, SHOPS, SLOTS, SPAN, SPOTS, TOTAL_SEATS, WAY, leftAt, leftInAll, leftInSlot, timeOf, type DayId, type Moment, type ShopId } from './tableEvent'
import './event-demo.css'

const COPY = defineCopy({
  ko: {
    name: '긴 상',
    nav: '행사 메뉴',
    links: { line: '국숫집 열둘', ticket: '자리와 값', beside: '상 옆에서', way: '오시는 길' },
    buy: '자리 잡기',
    bye: '내년에 만나요',
    when: '날짜',
    dates: '10월 16–17일',
    datesNote: '토·일, 하루에 네 번 상을 차려요',
    where: '곳',
    place: '성수동 구두골목',
    placeNote: '성수역 3번 출구에서 걸어서 6분',
    price: '값',
    priceValue: '어른 18,000원',
    priceNote: '국수 한 그릇과 김치, 보리차',
    left: '남은 자리',
    seats: (n: string) => `${n}자리`,
    count: (n: string) => `${n}자리`,
    leftNote: (n: string) => `이틀 모두 ${n}자리 가운데`,
    now: '지금',
    nowValue: '두 번째 상',
    nowNote: '오후 2시 30분까지 앉아 있어요',
    next: '다음 상',
    nextNote: (n: number) => `${n}자리 남았어요`,
    pickUp: '표 받는 곳',
    pickUpValue: '0 m',
    pickUpNote: '성수역 쪽 상 머리',
    came: '다녀간 사람',
    cameValue: '1,871명',
    cameNote: '이틀 동안 상을 여덟 번 차렸어요',
    bowls: '낸 국수',
    bowlsValue: '2,304그릇',
    bowlsNote: '더 드신 그릇까지 더했어요',
    nextYear: '다음 상',
    nextYearValue: '2028년 10월 14–15일',
    nextYearNote: '같은 골목, 같은 길이로',
    line: '국숫집 열두 곳, 상에 앉은 차례',
    back: '앞 가게 보기',
    forth: '다음 가게 보기',
    meter: (from: number) => `${from}–${from + 10} m`,
    ticketTitle: '국수는 앞에 앉은 집이 내요',
    prices: [
      { name: '어른', who: '중학생부터', price: '18,000원' },
      { name: '어린이', who: '초등학생, 반 그릇', price: '9,000원' },
      { name: '미취학', who: '어른 옆에 앉아요', price: '무료' },
    ],
    refund: '10월 9일까지는 모두, 그 뒤 15일까지는 절반을 돌려드려요. 비가 와도 천막 아래에서 열어요.',
    change: '다른 집 앞으로',
    days: { '16': '16일 토', '17': '17일 일' },
    full: '매진',
    gone: '끝남',
    ofSeats: (n: string) => `이틀 모두 ${n}자리를 차렸어요`,
    adult: '어른',
    child: '어린이',
    amount: (n: string) => `${n}원`,
    pay: (n: string) => `${n}원 결제하기`,
    choose: '시간을 골라 주세요',
    only: (n: number) => `이 시간에는 ${n}자리까지 잡을 수 있어요`,
    done: '자리를 잡았어요',
    doneNote: '상 머리에서 이름을 말하고 앉으면 돼요.',
    again: '한 번 더 잡기',
    people: ({ adults, children }: { adults: number; children: number }) => `어른 ${adults}명${children ? `, 어린이 ${children}명` : ''}`,
    closedTitle: '올해 상은 접었어요',
    closedNote: '광목 120m는 빨아서 내년에 다시 펴요. 국수를 낸 열두 집은 위의 차례 그대로 남겨 둘게요.',
    besideTitle: '먹고 나면 상 옆으로',
    besideNote: '자리를 잡은 사람은 누구나, 온 차례대로 들어가요.',
    besidePast: '상 옆에서 한 일',
    nowOn: '지금 하고 있어요',
    wayTitle: '상을 따라 걸으면 다 나와요',
    wayNote: '서울 성동구 성수동 구두골목. 차는 들어오지 못해요. 바닥은 처음부터 끝까지 턱이 없어요.',
    foot: '긴 상 사무국 · table@example.com',
    fiction: '화면 예시를 위해 지어낸 행사예요.',
    shops: {
      alley: ['골목 국수', '잔치국수'],
      pepper: ['고추밭집', '비빔국수'],
      tide: ['물때 칼국수', '바지락칼국수'],
      field: ['너른 메밀', '비빔막국수'],
      bean: ['흰콩집', '콩국수'],
      fold: ['빚는 집', '칼만둣국'],
      perilla: ['들깨 한 말', '들깨칼국수'],
      ice: ['얼음골 면옥', '물냉면'],
      corn: ['옥수수밭', '올챙이국수'],
      red: ['팥 쑤는 날', '팥칼국수'],
      black: ['검은 메밀', '온메밀'],
      island: ['섬 국숫집', '고기국수'],
    },
    spots: { head: '상 머리', waist: '상 허리', tail: '상 끝' },
    sessions: {
      knead: ['반죽 밟기', '빚는 집. 양말을 신고 밟아요'],
      clams: ['바지락 해감 보기', '물때 칼국수. 세 시간을 20분에'],
      tear: ['수제비 뜯기', '골목 국수. 뜯은 만큼 먹어요'],
      knife: ['칼로 써는 법', '물때 칼국수. 칼은 저희가 쥐어 드려요'],
      kimchi: ['열두 집 김치', '한 접시에 한 젓가락씩'],
      race: ['소면 삶기 내기', '골목 국수와 고추밭집. 손님이 심판이에요'],
      broth: ['국물 세 가지 맞히기', '멸치, 사골, 들깨'],
      press: ['올챙이국수 누르기', '옥수수밭. 어린이 먼저'],
      beans: ['팥 고르기', '팥 쑤는 날. 고른 팥은 가져가요'],
      clear: ['상 접기', '120m를 다 같이 접어요. 누구나 와요'],
    },
    way: ['표 받는 곳, 성수역 쪽', '골목 옆문', '물, 손 씻는 곳', '아기 의자, 유아차', '화장실, 서울숲 쪽'],
  },
  en: {
    name: 'The Long Table',
    nav: 'Event menu',
    links: { line: 'Twelve kitchens', ticket: 'Seats and prices', beside: 'Beside the table', way: 'Getting here' },
    buy: 'Take a seat',
    bye: 'See you next year',
    when: 'Dates',
    dates: 'October 16–17',
    datesNote: 'Saturday and Sunday, four sittings a day',
    where: 'Place',
    place: 'Shoemakers’ Alley, Seongsu',
    placeNote: '6 minutes on foot from Seongsu station, exit 3',
    price: 'Price',
    priceValue: '₩18,000 for adults',
    priceNote: 'One bowl of noodles, kimchi and barley tea',
    left: 'Seats left',
    seats: (n: string) => `${n} left`,
    count: (n: string) => n,
    leftNote: (n: string) => `of ${n} over two days`,
    now: 'Now',
    nowValue: 'Second sitting',
    nowNote: 'At the table until 2:30 pm',
    next: 'Next sitting',
    nextNote: (n: number) => `${n} seats left`,
    pickUp: 'Ticket pickup',
    pickUpValue: '0 m',
    pickUpNote: 'The head of the table, station side',
    came: 'People who came',
    cameValue: '1,871',
    cameNote: 'We set the table eight times in two days',
    bowls: 'Bowls served',
    bowlsValue: '2,304',
    bowlsNote: 'Second helpings included',
    nextYear: 'Next table',
    nextYearValue: 'October 14–15, 2028',
    nextYearNote: 'Same alley, same length',
    line: 'Twelve kitchens in the order they sit',
    back: 'Earlier kitchens',
    forth: 'More kitchens',
    meter: (from: number) => `${from}–${from + 10} m`,
    ticketTitle: 'You eat what the kitchen in front of you cooks',
    prices: [
      { name: 'Adult', who: 'Age 13 and up', price: '₩18,000' },
      { name: 'Child', who: 'Ages 7–12, half a bowl', price: '₩9,000' },
      { name: 'Under 7', who: 'Sits beside an adult', price: 'Free' },
    ],
    refund: 'Full refund until October 9, half until October 15. If it rains, we eat under the awning.',
    change: 'Sit elsewhere',
    days: { '16': 'Sat 16', '17': 'Sun 17' },
    full: 'Sold out',
    gone: 'over',
    ofSeats: (n: string) => `${n} seats set over two days`,
    adult: 'Adults',
    child: 'Children',
    amount: (n: string) => `₩${n}`,
    pay: (n: string) => `Pay ₩${n}`,
    choose: 'Pick a time',
    only: (n: number) => `Up to ${n} seats at this time`,
    done: 'Your seats are set',
    doneNote: 'Give your name at the head of the table and sit down.',
    again: 'Take more seats',
    people: ({ adults, children }: { adults: number; children: number }) => `${adults} adult${adults > 1 ? 's' : ''}${children ? `, ${children} child${children > 1 ? 'ren' : ''}` : ''}`,
    closedTitle: 'The table is folded for this year',
    closedNote: 'All 120 meters of cotton go to the wash and come back next year. The twelve kitchens stay above, in the order they sat.',
    besideTitle: 'After the bowl, beside the table',
    besideNote: 'Open to anyone with a seat, first come first in.',
    besidePast: 'What went on beside the table',
    nowOn: 'On now',
    wayTitle: 'Walk the table and you pass it all',
    wayNote: 'Shoemakers’ Alley, Seongsu-dong, Seoul. No cars. The ground is step-free from end to end.',
    foot: 'The Long Table office · table@example.com',
    fiction: 'An event made up for this demo.',
    shops: {
      alley: ['Alley Noodles', 'Anchovy-broth noodles'],
      pepper: ['Pepper Patch', 'Spicy mixed noodles'],
      tide: ['Low Tide', 'Clam knife-cut noodles'],
      field: ['Wide Field', 'Mixed buckwheat noodles'],
      bean: ['White Bean', 'Cold soybean noodles'],
      fold: ['Folding House', 'Dumpling noodle soup'],
      perilla: ['Sack of Perilla', 'Perilla noodles'],
      ice: ['Ice Valley', 'Cold buckwheat noodles'],
      corn: ['Cornfield', 'Corn noodles'],
      red: ['Red Bean Day', 'Red bean noodles'],
      black: ['Black Buckwheat', 'Hot buckwheat noodles'],
      island: ['Island Kitchen', 'Pork-broth noodles'],
    },
    spots: { head: 'Head', waist: 'Middle', tail: 'Far end' },
    sessions: {
      knead: ['Tread the dough', 'Folding House. Socks on'],
      clams: ['Watch clams spit sand', 'Low Tide. Three hours in twenty minutes'],
      tear: ['Tear your own dough soup', 'Alley Noodles. Eat what you tear'],
      knife: ['How to cut by hand', 'Low Tide. We hold the knife with you'],
      kimchi: ['Twelve kimchis', 'One bite of each on one plate'],
      race: ['Noodle-boiling race', 'Alley Noodles and Pepper Patch. You judge'],
      broth: ['Name three broths', 'Anchovy, beef bone, perilla'],
      press: ['Press corn noodles', 'Cornfield. Children first'],
      beans: ['Sort red beans', 'Red Bean Day. Keep what you sort'],
      clear: ['Fold the table', 'All 120 meters, all of us. Anyone can join'],
    },
    way: ['Ticket pickup, station side', 'Side gate', 'Water and hand washing', 'High chairs, strollers', 'Restrooms, Seoul Forest side'],
  },
})

/** 이름 — 가로획이 상처럼 길어지는 글자. 획의 굵기는 그대로 두고 길이만 늘인다 */
const LongName = ({ length }: { length: number }) => {
  const s = length + 30
  return (
    <svg viewBox={`0 0 ${s + 124} 120`} preserveAspectRatio="xMinYMid meet" fill="none" stroke="currentColor" strokeWidth="19" strokeLinejoin="miter" aria-hidden="true">
      <path d={`M0 9.500H${length - 46}V54`} />
      <path d={`M${length - 9.500} 0V82`} />
      <path d={`M9.500 66V110.500H${length}`} />
      <path d={`M${s + 31} 0C${s + 31} 24 ${s + 22} 42 ${s + 4} 54M${s + 31} 8C${s + 34} 28 ${s + 44} 42 ${s + 60} 52`} />
      <path d={`M${s + 90} 0V64M${s + 90} 30H${s + 124}`} />
      <rect x={s + 15.500} y="80.500" width="84" height="30" rx="15" />
    </svg>
  )
}

const money = (value: number) => value.toLocaleString('en-US')

export const EventScreen = ({ moment = 'selling' }: { moment?: Moment }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const now = MOMENTS[moment]
  const phase = eventPhase({ ...SPAN, now, left: leftInAll() })
  const over = phase === 'over'
  const upcoming = nextSlot({ slots: SLOTS, now })
  const rootRef = useRef<HTMLDivElement>(null)
  const [shop, setShop] = useState<ShopId>('tide')
  const [slot, setSlot] = useState<string>()
  const [people, setPeople] = useState({ adults: 2, children: 0 })
  const [paid, setPaid] = useState(false)
  const orderRef = useRef<HTMLDivElement>(null)
  const [day, setDay] = useState<DayId>('16')

  const canSit = (id: string) => {
    const found = SLOTS.find((one) => one.id === id)
    return !!found && ['open', 'few'].includes(slotState({ ...found, now, left: leftAt({ shop, slot: id }) }))
  }
  const picked = slot && canSit(slot) ? SLOTS.find(({ id }) => id === slot) : undefined
  const room = picked ? leftAt({ shop, slot: picked.id }) : SEATS_PER_SHOP
  const total = people.adults * PRICE.adult + people.children * PRICE.child
  const tooMany = people.adults + people.children > room
  const seat = SHOPS.find(({ id }) => id === shop) ?? SHOPS[0]

  // 누른 버튼이 사라지는 자리라 초점을 그 칸에 남긴다
  const settle = (next: boolean) => {
    setPaid(next)
    if (!next) setSlot(undefined)
    orderRef.current?.focus({ preventScroll: true })
  }

  // 폰 틀은 틀이, 넓은 틀은 창이 스크롤한다 — 어느 쪽이든 그 구역으로 데려간다
  const go = (id: string) => {
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    rootRef.current?.querySelector(`[data-part='${id}']`)?.scrollIntoView?.({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
  }

  const where: EventFact = { term: t.where, value: t.place, note: t.placeNote }
  const facts: EventFact[] = over
    ? [
        { term: t.when, value: t.dates, note: t.cameNote },
        { term: t.came, value: t.cameValue, note: t.ofSeats(money(TOTAL_SEATS)) },
        { term: t.bowls, value: t.bowlsValue, note: t.bowlsNote },
        { term: t.nextYear, value: t.nextYearValue, note: t.nextYearNote },
      ]
    : phase === 'running'
      ? [
          { term: t.now, value: t.nowValue, note: t.nowNote },
          { term: t.next, value: upcoming?.from, note: upcoming && t.nextNote(leftInSlot(upcoming.id)) },
          where,
          { term: t.pickUp, value: t.pickUpValue, note: t.pickUpNote },
        ]
      : [
          { term: t.when, value: t.dates, note: t.datesNote },
          where,
          { term: t.price, value: t.priceValue, note: t.priceNote },
          { term: t.left, value: t.count(money(leftInAll())), note: t.leftNote(money(TOTAL_SEATS)) },
        ]

  return (
    <div
      ref={rootRef}
      className="kit-screen skd-event"
      onClick={(event) => {
        const link = (event.target as HTMLElement).closest('a')
        if (!link) return
        event.preventDefault() // 데모의 주소는 해시라 실제로 옮기지 않는다
        go(link.hash.replace('#event-', ''))
      }}
    >
      <EventBar
        homeHref="#event-top"
        brand={
          <>
            {t.name} <time dateTime="2027-10-16">10.16–17</time>
          </>
        }
        navLabel={t.nav}
        nav={(['line', 'ticket', 'beside', 'way'] as const).filter((id) => !(over && (id === 'ticket' || id === 'way'))).map((id) => ({ label: t.links[id], href: `#event-${id}` }))}
        buy={
          over ? (
            <p className="kit-event-buy">{t.bye}</p>
          ) : (
            <a className="kit-event-buy" href="#event-ticket">
              {t.buy}
            </a>
          )
        }
      />
      <div className="kit-event-top" data-part="top">
        <h1 className="kit-event-name">
          <span className="kit-sr">{t.name}</span>
          <LongName length={740} />
          <LongName length={200} />
        </h1>
        <EventFacts facts={facts} />
        <div data-part="line">
          <LongLine
            label={t.line}
            size={TABLE_SIZE}
            stops={SHOPS.map(({ id, from, src }) => ({ id, at: t.meter(from), name: t.shops[id][0], note: t.shops[id][1], src }))}
            value={over ? undefined : shop}
            onPick={
              over
                ? undefined
                : (id) => {
                    setShop(id as ShopId)
                    setPaid(false)
                    go('ticket')
                  }
            }
            moveLabels={{ start: t.back, end: t.forth }}
          />
        </div>
      </div>

      {over ? (
        <section className="skd-event-part skd-event-closed">
          <h2>{t.closedTitle}</h2>
          <p>{t.closedNote}</p>
        </section>
      ) : (
        <section className="skd-event-part skd-event-ticket" data-part="ticket">
          <div className="skd-event-terms">
            <h2>{t.ticketTitle}</h2>
            <EventPrices prices={t.prices} />
            <p>{t.refund}</p>
          </div>
          <div ref={orderRef} className="skd-event-order" role="group" aria-label={t.buy} tabIndex={-1}>
            <div className="skd-event-seat">
              <img src={seat.src} {...TABLE_SIZE} alt="" />
              <p aria-live="polite">
                <strong>{t.shops[shop][0]}</strong> <span>{t.shops[shop][1]}</span> <span>{t.meter(seat.from)}</span>
              </p>
              <a href="#event-line">{t.change}</a>
            </div>
            {paid && picked ? (
              <div className="skd-event-done" role="status">
                <strong>{t.done}</strong>
                <p>
                  {t.days[picked.day]} {picked.from}, {t.people(people)}
                </p>
                <p>{t.doneNote}</p>
                <button
                  type="button"
                  className="kit-button kit-button-outline"
                  onClick={() => settle(false)}
                >
                  {t.again}
                </button>
              </div>
            ) : (
              <>
                {DAYS.map((id) => (
                  <div key={id} className="kit-slot-band">
                    <p className="kit-slot-label" id={`skd-event-day-${id}`}>
                      {t.days[id]}
                    </p>
                    <ul className="kit-slots" aria-labelledby={`skd-event-day-${id}`}>
                      {SLOTS.filter((one) => one.day === id).map((one) => {
                        const state = slotState({ ...one, now, left: leftAt({ shop, slot: one.id }) })
                        const open = state === 'open' || state === 'few'
                        return (
                          <li key={one.id}>
                            <button type="button" className="kit-slot" disabled={!open} aria-pressed={picked?.id === one.id} onClick={() => setSlot(one.id)}>
                              {one.from}
                              <small>{open ? t.seats(String(leftAt({ shop, slot: one.id }))) : state === 'full' ? t.full : t.gone}</small>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
                <div className="skd-event-people">
                  <div>
                    <span>{t.adult}</span>
                    <QuantityStepper label={t.adult} value={people.adults} min={1} max={SEATS_PER_SHOP} onChange={(adults) => setPeople((was) => ({ ...was, adults }))} {...STEP_LABELS[lang]} />
                  </div>
                  <div>
                    <span>{t.child}</span>
                    <QuantityStepper label={t.child} value={people.children} min={0} max={SEATS_PER_SHOP} onChange={(children) => setPeople((was) => ({ ...was, children }))} {...STEP_LABELS[lang]} />
                  </div>
                </div>
                <button type="button" className="kit-button skd-event-pay" disabled={!picked || tooMany} onClick={() => settle(true)}>
                  {!picked ? t.choose : tooMany ? t.only(room) : t.pay(money(total))}
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <section className="skd-event-part" data-part="beside">
        <div className="skd-event-head">
          <div>
            <h2>{over ? t.besidePast : t.besideTitle}</h2>
            {!over && <p>{t.besideNote}</p>}
          </div>
          <div className="skd-event-days" role="group" aria-label={t.when}>
            {DAYS.map((id) => (
              <button key={id} type="button" aria-pressed={day === id} onClick={() => setDay(id)}>
                {t.days[id]}
              </button>
            ))}
          </div>
        </div>
        <PlaceProgram
          nowText={t.nowOn}
          overText={t.gone}
          places={SPOTS.map(({ id, at, sessions }) => ({
            id,
            name: t.spots[id],
            at: `${at} m`,
            sessions: sessions[day].map(([key, from, to]) => ({
              id: key,
              time: from,
              title: t.sessions[key][0],
              note: t.sessions[key][1],
              state: over ? 'open' : slotState({ now, starts: timeOf(day, from), ends: timeOf(day, to) }),
            })),
          }))}
        />
      </section>

      {!over && (
        <section className="skd-event-part" data-part="way">
          <div className="skd-event-head">
            <div>
              <h2>{t.wayTitle}</h2>
              <p>{t.wayNote}</p>
            </div>
          </div>
          <EventWay label={t.links.way} points={WAY.map((meter, index) => ({ at: meter / 120, mark: `${meter} m`, name: t.way[index] }))} />
        </section>
      )}

      <footer className="skd-event-foot">
        <p>{t.foot}</p>
        <p>{t.fiction}</p>
      </footer>
    </div>
  )
}

const STEP_LABELS = {
  ko: {},
  en: { buttonLabels: { decrease: (name: string) => `Fewer ${name.toLowerCase()}`, remove: (name: string) => `Remove ${name.toLowerCase()}`, increase: (name: string) => `More ${name.toLowerCase()}` } },
}
