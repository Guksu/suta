import { useRef, useState, type RefObject } from 'react'
import { PointBuy, PointCompare, PointHalf, PointStage, type Point, type PointView } from '@skills/screen-kit/assets/ScreenKitCatalogPoint'
import { SceneRow, SceneTags, SideList } from '@skills/screen-kit/assets/ScreenKitCatalogTable'
import { defineCopy, useDemoLang } from '../../demoLang'
import { pieceClose, pieceHero, pieceTop, wareOne, wareShot, type PieceNo } from '../../shared/warePhotos'
import { price } from './siteData'
import { BRUSHED, cm, fee, freeFrom, milli, shipsFree, wareOf, WARES, type Ware, type WarePiece } from './wareData'
import { MEAL_STYLE, MEAL_TAGS, ONES, ROWS } from './wareScenes'
import { useWareShop, wareHref, WareShell, type SiteFrame } from './wareShell'

const COPY = defineCopy({
  ko: {
    screen: '그릇 상세',
    size: ({ wide, tall }: { wide: string; tall: string }) => `지름 ${wide} · 높이 ${tall}`,
    long: ({ wide, tall }: { wide: string; tall: string }) => `길이 ${wide} · 높이 ${tall}`,
    holds: (amount: string) => `가득 담으면 ${amount}`,
    left: ({ weight, left }: { weight: number; left: number }) => `무게 ${weight}g · ${left}점 남음`,
    when: ({ free, cost }: { free: boolean; cost: string }) => `금요일에 보내요 · 배송비 ${free ? '무료' : cost}`,
    add: '담기',
    added: '담음',
    addNo: (no: number) => `${no}번 담기`,
    addedNo: (no: number) => `${no}번 담음`,
    legend: '세 점 가운데 고르기',
    no: (no: number) => `${no}번`,
    bag: (count: number) => `담았어요. 모두 ${count}점이에요.`,
    lip: ['입술', '입 닿는 데는 흰 흙을 닦아 내요. 국물을 들이켜도 걸리지 않아요.'],
    foot: ['굽', '유약을 바르지 않아 흙빛 그대로예요. 식탁에 닿는 자리는 갈아 두었어요.'],
    pool: ['유약이 고인 자리', '한가운데만 푸르스름해요. 가마 안에서 흘러내린 유약이 여기 모였어요.', '유약'],
    seam: ['붓을 뗀 자리', '붓 자국'],
    flip: { title: ['엎어 놓으면', '흙이 보여요'], lead: '굽에는 유약을 바르지 않아요. 바르고 구우면 가마 선반에 들러붙거든요. 굽 둘레의 푸른 선은 유약이 흐르다 멈춘 자리예요.' },
    three: ['붓을 뗀 자리는', '셋 다 달라요'],
    wide: { title: ['넓어야', '비비기 쉬워요'], lead: '국수를 같은 만큼 담았어요. 흰대접에서는 위로 쌓이고, 귀얄대접에서는 옆으로 펴져서 젓가락이 돌아요.' },
    deep: { title: ['깊어야', '국물이 남아요'], lead: '국수를 같은 만큼 담았어요. 귀얄대접에서는 옆으로 펴지고, 흰대접에서는 위로 쌓여서 국물 자리가 남아요.' },
    meal: ['국수집에서는', '이렇게 올라가요'],
    set: { title: '같이 나가는 그릇', lead: '국수집에서 비빔국수를 시키면 이 다섯이 한 상에 올라요.' },
    row: { title: '나란히 놓고 보면', lead: '모두 같은 축척으로 놓았어요.' },
    note: ({ size, left, long }: { size: string; left: number; long: boolean }) => `${long ? '길이' : '지름'} ${size} · ${left}점 남음`,
    put: {},
    care: ['전자레인지 2분,', '식기세척기도 돼요'],
    careRest: ['매일 써도 되게', '단단히 구웠어요'],
    microwave: { label: '전자레인지', value: '2분까지. 굽이 뜨거워지니 행주로 잡으세요' },
    washes: [
      { label: '식기세척기', value: '다른 그릇과 닿지 않게 세우세요' },
      { label: '처음 쓸 때', value: '쌀뜨물에 30분 담가 두면 김칫국물이 덜 배요' },
      { label: '쌓아 두기', value: '굽이 거칠어서 사이에 종이 한 장을 끼워 보내요' },
    ],
    restWashes: [
      { label: '식기세척기', value: '수저통에 넣고 돌려도 돼요' },
      { label: '바닥', value: '유약을 바르지 않고 갈아 두어서 식탁이 긁히지 않아요' },
    ],
    ship: ['신문지에 두 번 싸서', '상자에 세워 보내요'],
    ways: ({ name, free, cost, from }: { name: string; free: boolean; cost: string; from: string }) => [
      { label: '보내는 날', value: '화요일과 금요일. 전날 밤 12시까지 주문하신 것' },
      { label: '배송비', value: free ? `${from}부터 무료라 이 그릇은 배송비가 없어요` : `${cost}. 다른 그릇과 함께 ${from}을 넘기면 무료` },
      { label: '깨져 왔으면', value: `사진만 보내 주세요. 남은 ${name} 가운데 한 점으로 다시 보내요` },
      { label: '바꾸기', value: '받은 날부터 7일. 음식을 담기 전이면 돼요. 왕복 7,000원' },
    ],
  },
  en: {
    screen: 'Bowl detail',
    size: ({ wide, tall }: { wide: string; tall: string }) => `${wide} across, ${tall} tall`,
    long: ({ wide, tall }: { wide: string; tall: string }) => `${wide} long, ${tall} tall`,
    holds: (amount: string) => `Holds ${amount} to the brim`,
    left: ({ weight, left }: { weight: number; left: number }) => `Weighs ${weight}g · ${left} left`,
    when: ({ free, cost }: { free: boolean; cost: string }) => `Ships Friday · ${free ? 'free shipping' : `shipping ${cost}`}`,
    add: 'Add to bag',
    added: 'In your bag',
    addNo: (no: number) => `Add no. ${no}`,
    addedNo: (no: number) => `No. ${no} added`,
    legend: 'Choose one of three',
    no: (no: number) => `No. ${no}`,
    bag: (count: number) => `In your bag. ${count} ${count === 1 ? 'piece' : 'pieces'} so far.`,
    lip: ['Rim', 'We wipe the white slip off where your lips touch, so broth goes down smoothly.'],
    foot: ['Foot', 'Bare clay, with no glaze. The edge that meets the table is ground smooth.'],
    pool: ['Pooled glaze', 'Only the center is bluish. Glaze ran down in the kiln and settled here.', 'Glaze'],
    seam: ['End of the stroke', 'Stroke end'],
    flip: { title: ['Turn it over', 'and see the clay'], lead: 'We leave the foot unglazed, or it would fuse to the kiln shelf. The blue line around it is where the glaze stopped running.' },
    three: ['Each stroke ends', 'somewhere else'],
    wide: { title: ['Wide bowls', 'mix better'], lead: 'Both hold the same amount of noodles. They pile up in the white bowl and spread out in the brushed one, where chopsticks can turn.' },
    deep: { title: ['Deep bowls', 'leave room for broth'], lead: 'Both hold the same amount of noodles. They spread out in the brushed bowl and pile up in the white one, which leaves room for broth.' },
    meal: ['How it looks', 'at the noodle house'],
    set: { title: 'Served together', lead: 'Order mixed noodles and all five come on one tray.' },
    row: { title: 'Side by side', lead: 'Everything here is at the same scale.' },
    note: ({ size, left }: { size: string; left: number; long: boolean }) => `${size} · ${left} left`,
    put: { add: 'Add', added: 'Added', remove: 'press to take out' },
    care: ['Two minutes in the microwave,', 'and the dishwasher is fine'],
    careRest: ['Fired hard,', 'for every day'],
    microwave: { label: 'Microwave', value: 'Up to 2 minutes. The foot gets hot, so use a cloth' },
    washes: [
      { label: 'Dishwasher', value: 'Stand it so it does not touch other dishes' },
      { label: 'First use', value: 'Soak it in rice water for 30 minutes and kimchi stains less' },
      { label: 'Stacking', value: 'The foot is rough, so we send a sheet of paper to put between bowls' },
    ],
    restWashes: [
      { label: 'Dishwasher', value: 'It can go in the cutlery basket' },
      { label: 'Underside', value: 'Unglazed and ground smooth, so it will not scratch the table' },
    ],
    ship: ['Two layers of newspaper,', 'packed upright'],
    ways: ({ name, free, cost, from }: { name: string; free: boolean; cost: string; from: string }) => [
      { label: 'Ships on', value: 'Tuesdays and Fridays, for orders placed by midnight the day before' },
      { label: 'Shipping', value: free ? `Free on this one, since it is over ${from}` : `${cost}, or free when your bag passes ${from}` },
      { label: 'Breakage', value: `Send us a photo and we will send another ${name.toLowerCase()}` },
      { label: 'Exchanges', value: 'Within 7 days, as long as it has not held food. ₩7,000 both ways' },
    ],
  },
})

const lines = (text: string[]) =>
  text.map((line, index) => (
    <span key={line}>
      {index > 0 && <br />}
      {line}
    </span>
  ))

const HERO_BOX = { left: 0.2067, top: 0.1449, right: 0.7328, bottom: 0.6517 }

/** 붓을 뗀 자리 — 점마다 그림 속의 다른 데다. 글이 서는 쪽과 폰의 이름표 거리도 함께 옮긴다 */
const SEAM: Record<number, Pick<Point, 'x' | 'y' | 'side' | 'at' | 'phone'>> = {
  1: { x: 0.554, y: 0.58, side: 'end', phone: [58, 34] },
  2: { x: 0.349, y: 0.57, side: 'start', phone: [-44, 40] },
  3: { x: 0.4225, y: 0.313, side: 'end', at: 0.112, phone: [30, -62] },
}

type Words = (typeof COPY)['ko'] | (typeof COPY)['en']

/** 짚을 자리 — 글이 한쪽에 셋 몰리지 않게 2번은 입술과 굽을 오른쪽 끝에서 뽑는다 */
const pointsOf = ({ piece, t, lang }: { piece: WarePiece; t: Words; lang: 'ko' | 'en' }): Point[] => {
  const right = piece.no === 2
  const seam: Point = { id: 'seam', name: t.seam[0], short: t.seam[1], value: piece.seam.value[lang], text: piece.seam.text[lang], ...SEAM[piece.no] }
  const pool: Point = { id: 'pool', x: 0.545, y: 0.497, side: 'end', name: t.pool[0], short: t.pool[2], text: t.pool[1], phone: [34, -34] }
  const lip: Point = { id: 'lip', x: right ? 0.731 : 0.2095, y: 0.3475, side: right ? 'end' : 'start', name: t.lip[0], value: `${piece.lip.toFixed(1)}mm`, text: t.lip[1], phone: right ? [-20, -46] : [20, -46] }
  const foot: Point = { id: 'foot', x: right ? 0.523 : 0.4205, y: right ? 0.6405 : 0.638, side: right ? 'end' : 'start', name: t.foot[0], value: '7.4cm', text: t.foot[1], phone: right ? [58, 26] : [-58, 26] }
  return [lip, foot, pool, seam]
}

/* ---------------- 다른 그릇 — 짚을 자리가 없으면 큰 그림과 치수 ---------------- */

const MEAL = ['guk-huin', 'jongji', 'meokdol']
const ROW_OF = { noodle: { photo: 'row-noodle', row: 'noodle' }, soup: { photo: 'row-soup', row: 'soup' }, plate: { photo: 'row-low', row: 'low' }, rest: { photo: 'row-low', row: 'low' } } as const

const Detail = ({ ware, topRef }: { ware: Ware; topRef: RefObject<HTMLDivElement | null> }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useWareShop()
  const [pick, setPick] = useState('1')
  const brushed = ware.id === 'gwiyal'
  const name = ware.name[lang]
  const won = (amount: number) => price({ amount, lang })
  const free = shipsFree(ware.price)
  const piece = BRUSHED.find(({ no }) => `${no}` === pick) ?? BRUSHED[0]
  const line = brushed ? `gwiyal-${pick}` : ware.id
  const inBag = shop.cart.includes(line)
  const size = (ware.kind === 'rest' ? t.long : t.size)({ wide: cm(ware.wide), tall: cm(ware.tall) })

  const views: PointView[] = brushed
    ? BRUSHED.map((one) => ({ id: `${one.no}`, photo: { ...pieceHero({ no: one.no as PieceNo, lang }), box: HERO_BOX }, points: pointsOf({ piece: one, t, lang }) }))
    : [{ id: ware.id, photo: { ...wareOne({ id: ware.id, name, lang }), box: ONES[ware.id].box }, size: { width: cm(ware.wide), height: cm(ware.tall), level: ONES[ware.id].level } }]

  const put = (id: string) => shop.toggle({ id: id === 'gwiyal' && !shop.has(id) ? 'gwiyal-1' : id })
  const buy = () => shop.toggle({ id: line, item: { name: brushed ? `${name} ${t.no(piece.no)}` : name, detail: t.bag(shop.cart.length + 1), photo: brushed ? { ...pieceClose(piece.no as PieceNo), alt: '' } : undefined } })
  const row = brushed ? ({ photo: 'row-set', row: 'set' } as const) : ROW_OF[ware.kind]
  const tag = ({ id, x, y }: { id: string; x: number; y: number }) => {
    const one = wareOf(id)
    return { id, x, y, name: one?.name[lang] ?? id, note: one && cm(one.wide), href: wareHref(id) }
  }

  return (
    <div ref={topRef}>
      <PointStage title={name} lead={ware.say[lang]} views={views} value={brushed ? pick : ware.id} style={ware.kind === 'rest' ? { '--kit-point-size': '32cqi' } : undefined}>
        <PointBuy
          facts={[size, ware.holds > 0 && t.holds(milli(ware.holds)), !brushed && t.left(ware)].filter(Boolean)}
          legend={t.legend}
          picks={brushed ? BRUSHED.map(({ no, weight }) => ({ id: `${no}`, label: t.no(no), note: `${weight}g`, photo: pieceClose(no as PieceNo) })) : undefined}
          value={pick}
          onChange={setPick}
          when={t.when({ free, cost: fee(lang) })}
          price={won(ware.price)}
          action={{ label: brushed ? (inBag ? t.addedNo : t.addNo)(piece.no) : inBag ? t.added : t.add, onClick: buy, added: inBag }}
        />
      </PointStage>
      {brushed && (
        <>
          <PointHalf title={lines(t.flip.title)} lead={t.flip.lead} media={<img {...wareShot({ id: 'flip', lang })} loading="lazy" />} style={{ '--kit-point-space': '36px', '--kit-point-space-phone': '40px' }} />
          <PointCompare
            title={lines(t.three)}
            items={BRUSHED.map(({ no, weight, seam }) => ({ id: `${no}`, label: t.no(no), note: `${seam.note[lang]} · ${weight}g`, photo: pieceTop({ no: no as PieceNo, lang }) }))}
            value={pick}
            onPick={(id) => {
              setPick(id)
              topRef.current?.closest('.skd-wares')?.scrollIntoView({ block: 'start' }) // 고른 점은 첫 장면에 크게 선다
            }}
            style={{ '--kit-point-space': '60px' }} // 엎은 그릇의 사진은 아래에 빈 바닥이 있다
          />
        </>
      )}
      {(brushed || ware.id === 'huin') && (
        <PointHalf
          flip
          title={lines(brushed ? t.wide.title : t.deep.title)}
          lead={brushed ? t.wide.lead : t.deep.lead}
          media={<SceneTags photo={wareShot({ id: 'dish-wide', lang })} tags={[tag({ id: 'huin', x: 0.0671, y: 0.5068 }), tag({ id: 'gwiyal', x: 0.4607, y: 0.7728 })]} style={{ '--kit-scene-zoom-phone': '108%', '--kit-scene-shift-phone': '-2.1%' }} />}
        />
      )}
      {MEAL.includes(ware.id) && (
        <SceneTags
          title={lines(t.meal)}
          photo={wareShot({ id: 'dish-meal', lang })}
          style={MEAL_STYLE}
          tags={MEAL_TAGS[lang].map(tag)}
        />
      )}
      <SceneRow
        title={brushed ? t.set.title : t.row.title}
        lead={brushed ? t.set.lead : t.row.lead}
        photo={wareShot({ id: row.photo, lang })}
        layout={row.row === 'soup' ? 'side' : 'full'}
        items={ROWS[row.row].seats.flatMap((seat) => {
          const one = WARES.find(({ id }) => id === seat.id)
          return one ? [{ ...seat, name: one.name[lang], href: wareHref(one.id), price: won(one.price), note: t.note({ size: cm(one.wide), left: one.left, long: one.kind === 'rest' }), added: shop.has(one.id) }] : []
        })}
        onAdd={put}
        labels={t.put}
      />
      <SideList title={lines(ware.kind === 'rest' ? t.careRest : t.care)} items={ware.kind === 'rest' ? t.restWashes : [t.microwave, ...t.washes]} />
      <SideList title={lines(t.ship)} items={t.ways({ name, free, cost: fee(lang), from: freeFrom(lang) })} />
    </div>
  )
}

export const WareScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const { picked } = useWareShop()
  const topRef = useRef<HTMLDivElement>(null)
  const ware = wareOf(picked) ?? WARES[0]
  return (
    <WareShell name={COPY[lang].screen} kind={ware.kind}>
      <div data-frame={frame}>
        <Detail key={ware.id} ware={ware} topRef={topRef} />
      </div>
    </WareShell>
  )
}
