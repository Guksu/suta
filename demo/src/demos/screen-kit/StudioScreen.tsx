import { useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { FolioHead, FolioIndex, FolioWall, FolioWork } from '@skills/screen-kit/assets/ScreenKitFolio'
import { defineCopy, useDemoLang } from '../../demoLang'
import { NINE_SHOTS, SEAT_ART, SEAT_PAD } from '../../shared/seatArt'
import './studio-demo.css'

/** 벽에 서는 차례 — 가장 큰 집과 가장 작은 집이 첫 줄에 나란히 선다 */
const IDS = ['store', 'stair', 'nine', 'round', 'lane', 'platform', 'corner'] as const
type WorkId = (typeof IDS)[number]

/** 자리 수와 바닥 넓이(㎡) — 한 자리의 몫과 설계비는 여기서 셈한다 */
const SIZE: Record<WorkId, { seats: number; area: number }> = {
  store: { seats: 40, area: 137.6 },
  stair: { seats: 1, area: 2.7 },
  nine: { seats: 9, area: 32.2 },
  round: { seats: 22, area: 72 },
  lane: { seats: 14, area: 30.2 },
  platform: { seats: 6, area: 8.1 },
  corner: { seats: 3, area: 7.4 },
}
const BY_SEATS = [...IDS].sort((a, b) => SIZE[a].seats - SIZE[b].seats)
const FEE = 900_000
const MAIL = 'hello@seats.example'

const COPY = defineCopy({
  ko: {
    brand: '몇 자리',
    nav: '메뉴',
    works: '지은 집',
    fee: '설계비',
    lead: '국숫집을 지어요. 크기는 평이 아니라 자리로 세요.',
    scale: '모형은 모두 같은 축척이에요.',
    wall: '지은 국숫집 일곱 채',
    model: (name: string) => `${name} 국숫집의 모형`,
    unbuilt: '의자가 아직 없는',
    items: {
      store: { name: '마흔 자리', note: '염창동 옛 창고, 2026', place: '서울 염창동', open: '2026년 9월', text: ['쌀을 쌓던 창고예요. 지붕을 받치던 나무 뼈대는 그대로 두고, 긴 상 넷을 그 아래에 나란히 놓았어요.', '열 사람이 한 상에 앉아요. 혼자 온 사람도 옆자리와 50cm 떨어져 앉아서, 마흔 자리가 다 차도 혼자 먹기 어색하지 않아요.'] },
      stair: { name: '한 자리', note: '창신동 계단 밑, 2024', place: '서울 창신동', open: '2024년 3월', text: ['계단 밑에 남은 2.7㎡에 지었어요. 앉으면 머리 위 계단까지 24cm가 남아요.', '주인이 계단 옆에 서서 국수를 말고, 손님은 하루에 스무 명이 차례로 앉아요.'] },
      nine: { name: '아홉 자리', note: '연희동 모퉁이, 2025', place: '서울 연희동', open: '2025년 5월', text: ['국수를 건져 끝자리에 놓기까지 네 걸음을 넘기지 않기로 했어요. 그러면 상은 4.2m가 가장 길어요. 여섯 자리예요.', '남은 세 자리는 상을 꺾어 창가에 놓았어요. 꺾인 자리에 서면 아홉 손님의 그릇이 모두 보여요.'] },
      round: { name: '스물두 자리', note: '양평 마당집, 짓는 중', place: '경기 양평', open: '2027년 4월 예정', text: ['마당 가운데에 둥근 상을 놓고 있어요. 어디에 앉아도 솥까지 거리가 같아요.', '의자는 4월에 들어가요. 그래서 모형에도 아직 자리 표시만 있어요.'] },
      lane: { name: '열네 자리', note: '을지로 골목, 2023', place: '서울 을지로', open: '2023년 10월', text: ['폭 2.7m, 길이 11m인 골목 틈이에요. 상 하나를 끝까지 깔고 솥을 두 군데로 나눴어요.', '자리마다 천장 들보를 하나씩 맞췄어요. 밖에서 들보를 세면 몇 자리인지 알 수 있어요.'] },
      platform: { name: '여섯 자리', note: '제천역 승강장, 2022', place: '충북 제천', open: '2022년 11월', text: ['기차가 서 있는 8분 안에 먹고 일어나는 집이에요. 문을 없애고 의자를 철길 쪽에 두었어요.', '상이 지붕 끝에서 90cm 안쪽에 있어 비가 들이치지 않아요.'] },
      corner: { name: '세 자리', note: '망원시장 모퉁이, 2021', place: '서울 망원동', open: '2021년 6월', text: ['시장 통로 두 개가 만나는 모퉁이예요. 두 벽만 세우고 나머지는 열어 두었어요.', '주인이 한 걸음도 옮기지 않고 세 그릇을 내요. 면 기계와 솥과 상이 모두 팔 닿는 곳에 있어요.'] },
    },
    facts: { place: '곳', open: '연 날', area: '넓이', share: '한 자리 몫', model: '모형', fee: '설계비' },
    share: (n: string) => `${n}㎡`,
    modelValue: '종이와 나무, 1 : 30',
    won: (n: number) => `${(n / 10_000).toLocaleString('ko-KR')}만 원`,
    shots: { eye: { alt: '문 앞에서 본 모형 안. ㄱ자 상을 따라 초록 의자 여섯이 섰다', caption: '문 앞에서' }, plan: { alt: '위에서 내려다본 평면. 긴 쪽에 의자 여섯, 창가에 셋', caption: '평면. 초록이 앉는 자리예요' }, counter: { alt: '앉은 눈높이에서 본 상과 그릇, 그 너머의 주방', caption: '창가 자리에 앉으면' } },
    near: '바로 작은 집과 바로 큰 집',
    nearEnd: '바로 옆 크기의 집',
    earlier: '모형을 남기지 않은 집',
    rows: [
      { year: '2020', name: '열 자리', facts: ['서울 문래동', '철공소 1층'] },
      { year: '2019', name: '여덟 자리', facts: ['강원 속초', '바닷가 민박의 부엌'] },
      { year: '2018', name: '열여섯 자리', facts: ['서울 신당동', '지하 1층'] },
      { year: '2017', name: '두 자리', facts: ['서울 성수동', '구두 가게 창가'] },
    ],
    feeTitle: '설계비도 자리로 받아요',
    feeText: '한 자리에 90만 원이에요. 아홉 자리면 810만 원이고, 짓다가 자리가 줄면 그만큼 돌려드려요. 공사비는 따로예요.',
    ask: '몇 자리를 생각하는지 적어 보내 주세요',
    address: '서울 은평구 응암로 27, 2층',
    fiction: '화면 예시를 위해 지어낸 작업실이에요.',
  },
  en: {
    brand: 'How Many Seats',
    nav: 'Menu',
    works: 'Work',
    fee: 'Fees',
    lead: 'We build noodle shops, and we size them by seats rather than floor area.',
    scale: 'Every model is at the same scale.',
    wall: 'Seven noodle shops we built',
    model: (name: string) => `Model of the noodle shop with ${name.toLowerCase()}`,
    unbuilt: 'still without stools,',
    items: {
      store: { name: 'Forty seats', note: 'Old warehouse, 2026', place: 'Yeomchang, Seoul', open: 'September 2026', text: ['This was a rice warehouse. We kept the timber frame that held up the roof and set four long tables side by side beneath it.', 'Ten people share a table. Everyone sits 50 cm from the next person, so eating alone feels fine even when all forty seats are taken.'] },
      stair: { name: 'One seat', note: 'Under a stair, 2024', place: 'Changsin, Seoul', open: 'March 2024', text: ['We built it in the 2.7 m² left under a staircase. Sitting down, you have 24 cm between your head and the steps.', 'The owner stands beside the stair to serve, and twenty guests a day take the seat in turn.'] },
      nine: { name: 'Nine seats', note: 'Street corner, 2025', place: 'Yeonhui, Seoul', open: 'May 2025', text: ['We agreed that no bowl should travel more than four steps from the pot. That caps the counter at 4.2 m, which is six seats.', 'For the other three we turned the counter toward the window. Standing at the turn, the cook can see all nine bowls.'] },
      round: { name: 'Twenty-two seats', note: 'Courtyard, in progress', place: 'Yangpyeong', open: 'Due April 2027', text: ['We are setting a round counter in the middle of a courtyard. Every seat is the same distance from the pots.', 'The stools arrive in April, so the model only has marks where they will stand.'] },
      lane: { name: 'Fourteen seats', note: 'Alley, 2023', place: 'Euljiro, Seoul', open: 'October 2023', text: ['The site is a gap 2.7 m wide and 11 m long. We ran one counter to the far end and split the stoves in two.', 'The ceiling beams follow the stools. Count them from the street and you know how many people can sit.'] },
      platform: { name: 'Six seats', note: 'Station platform, 2022', place: 'Jecheon', open: 'November 2022', text: ['People eat here in the eight minutes the train waits. We left out the door and put the stools on the track side.', 'The counter sits 90 cm inside the roof edge, which keeps the rain off.'] },
      corner: { name: 'Three seats', note: 'Market corner, 2021', place: 'Mangwon, Seoul', open: 'June 2021', text: ['Two market aisles meet at this corner. We put up two walls and left the rest open.', 'The owner serves all three bowls without taking a step. The noodle machine, the pots and the counter are all within reach.'] },
    },
    facts: { place: 'Place', open: 'Opened', area: 'Floor', share: 'Per seat', model: 'Model', fee: 'Our fee' },
    share: (n: string) => `${n} m²`,
    modelValue: 'Paper and wood, 1:30',
    won: (n: number) => `₩${n.toLocaleString('en-US')}`,
    shots: { eye: { alt: 'Inside the model from the door, six green stools along an L-shaped counter', caption: 'From the door' }, plan: { alt: 'Plan from above, six stools on the long side and three by the window', caption: 'Plan. Green marks a seat' }, counter: { alt: 'The counter and bowls at seated eye level with the kitchen beyond', caption: 'Seated by the window' } },
    near: 'The next size down and the next size up',
    nearEnd: 'The next size',
    earlier: 'Shops we kept no model of',
    rows: [
      { year: '2020', name: 'Ten seats', facts: ['Mullae, Seoul', 'Ground floor of an ironworks'] },
      { year: '2019', name: 'Eight seats', facts: ['Sokcho', 'Kitchen of a seaside guesthouse'] },
      { year: '2018', name: 'Sixteen seats', facts: ['Sindang, Seoul', 'Basement'] },
      { year: '2017', name: 'Two seats', facts: ['Seongsu, Seoul', 'Window of a shoe shop'] },
    ],
    feeTitle: 'Our fee goes by seats too',
    feeText: 'It is ₩900,000 a seat, so nine seats come to ₩8,100,000. If the plan loses a seat along the way, we return that part. Construction is separate.',
    ask: 'Tell us how many seats you have in mind',
    address: '27 Eungam-ro, 2F, Eunpyeong-gu, Seoul',
    fiction: 'This studio is made up for the demo.',
  },
})

export const StudioScreen = () => {
  const t = COPY[useDemoLang()]
  const [open, setOpen] = useState<WorkId | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  /** 쪽을 옮기면 맨 위에서 시작하고, 초점은 그 쪽의 제목으로 간다 */
  const go = ({ to, event }: { to: WorkId | null; event: MouseEvent }) => {
    event.preventDefault()
    flushSync(() => setOpen(to))
    title.current?.focus({ preventScroll: true })
    const frame = top.current?.closest('.skd-frame')
    if (frame) frame.scrollTop = 0
  }
  const toFee = (event: MouseEvent) => {
    event.preventDefault()
    top.current?.querySelector('[data-part=fee]')?.scrollIntoView({ block: 'nearest' })
  }

  const wallItem = (id: WorkId) => {
    const { span, ...picture } = SEAT_ART[id]
    const { name, note } = t.items[id]
    return { id, name, note, href: `#${id}`, span, picture: { ...picture, alt: id === 'round' ? `${t.unbuilt} ${t.model(name)}` : t.model(name) } }
  }
  const onOpen = ({ id, event }: { id: string; event: MouseEvent }) => go({ to: id as WorkId, event })

  const detail = (id: WorkId) => {
    const { seats, area } = SIZE[id]
    const { name, place, open: opened, text } = t.items[id]
    const rank = BY_SEATS.indexOf(id)
    const near = [BY_SEATS[rank - 1], BY_SEATS[rank + 1]].filter(Boolean)
    return (
      <>
        <FolioWork
          title={name}
          titleRef={title}
          facts={[
            { term: t.facts.place, value: place },
            { term: t.facts.open, value: opened },
            { term: t.facts.area, value: t.share(area.toFixed(1)) },
            { term: t.facts.share, value: t.share((area / seats).toFixed(1)) },
            { term: t.facts.model, value: t.modelValue },
            { term: t.facts.fee, value: t.won(seats * FEE) },
          ]}
          shots={[wallItem(id).picture, ...(id === 'nine' ? (['eye', 'plan', 'counter'] as const).map((shot) => ({ ...NINE_SHOTS[shot], ...t.shots[shot] })) : [])]}
        >
          {text.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </FolioWork>
        <section className="skd-studio-part" data-near="">
          <h2>{near.length > 1 ? t.near : t.nearEnd}</h2>
          <FolioWall items={near.map(wallItem)} label={near.length > 1 ? t.near : t.nearEnd} pad={SEAT_PAD} onOpen={onOpen} />
        </section>
      </>
    )
  }

  return (
    <div className="kit-screen skd-studio" ref={top}>
      <FolioHead
        brand={t.brand}
        navLabel={t.nav}
        mail={MAIL}
        homeHref="#works"
        onHome={(event) => go({ to: null, event })}
        nav={[
          { label: t.works, href: '#works', current: open === null, onClick: (event) => go({ to: null, event }) },
          { label: t.fee, href: '#fee', onClick: toFee },
        ]}
      />
      <div>
        {open ? (
          detail(open)
        ) : (
          <>
            <div className="skd-studio-lead">
              <h1 ref={title} tabIndex={-1}>
                {t.lead}
              </h1>
              <p>{t.scale}</p>
            </div>
            <div className="skd-studio-wall">
              <FolioWall items={IDS.map(wallItem)} label={t.wall} pad={SEAT_PAD} onOpen={onOpen} />
            </div>
            <section className="skd-studio-part">
              <h2>{t.earlier}</h2>
              <FolioIndex rows={t.rows} label={t.earlier} />
            </section>
          </>
        )}
        <section className="skd-studio-part" data-part="fee">
          <h2>{t.feeTitle}</h2>
          <div>
            <p>{t.feeText}</p>
            <p>
              {t.ask}
              <br />
              <a href={`mailto:${MAIL}`}>{MAIL}</a>
            </p>
          </div>
        </section>
      </div>
      <footer className="skd-studio-foot">
        <span>{t.address}</span>
        <span>{t.fiction}</span>
      </footer>
    </div>
  )
}
