import { useState } from 'react'
import { SiteApplyBar, type SiteAddedItem } from '@skills/screen-kit/assets/ScreenKitSite'
import { SiteHeroObject } from '@skills/screen-kit/assets/ScreenKitSiteHeroes'
import { SiteBoard, SiteClosing, SiteNameLinks, SitePlace, SiteTimeline, type SiteBoardItem } from '@skills/screen-kit/assets/ScreenKitSiteSections'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { SiteSpotId } from '../../shared/sitePhotos'
import { beforePickup, BOIL, dishOf, dishPath, FOOT, PAN, PATH, payFor, PICKUP, price, SETS, SHOP, withObject } from './siteData'
import { sitePhoto, SiteScreen, useSiteCart, type SiteFrame } from './siteShell'
import { STORE_MAP, STORE_MAP_AT } from './siteStoreMap'

/* 가게 홈 — 생각 하나는 "삶는 시간"이다. 주문이 들어오면 그때 삶는다.
 * 구역마다 큰 것 하나: 3분(첫 화면) | 높이가 시간인 사진 셋(메뉴) | 받는 때에서 거꾸로 가는 시간표(포장) | 세트 이름(정기배송) | 주소와 지도(매장) | 삶는 시간이 끝나는 냄비(닫는 장면). */

const TOP_ID = 'store-top'
const END_ID = 'store-end'

/** 첫 화면 사진의 흐린 푸른빛에서 짙게 뽑은 색 — 첫 화면과 닫는 장면(바닥글까지)에만 쓴다 */
const PANEL = '#2d466b'

/** 첫 화면에서 글자 앞으로 나올 자리 — 그릇과 들어 올린 면. 젓가락은 글자 뒤로 지나간다 */
const LIFT_FRONT = 'polygon(33% 0, 60% 0, 60% 26%, 100% 26%, 100% 100%, 0 100%, 0 26%, 34% 26%)'

/** 3분이면 되는 두 가지 — 첫 화면에서 바로 담는다 */
const QUICK = ['janchi', 'bibim']

/** 시간마다 세우는 큰 사진 — 세로로 길게 잘려 작은 칸과 초점이 다르다 */
const BIG: Record<string, SiteSpotId> = { janchi: 'boardJanchi', kal: 'boardKal', mandu: 'boardMandu' }

const COPY = defineCopy({
  ko: {
    screen: '가게 홈',
    hero: '3\n분',
    heroLead: '주문이 들어오면\n그때 삶아요',
    quick: '3분 국수 바로 담기',
    noodle: '국수',
    pickup: '받는 때',
    today: (time: string) => `오늘 ${time}`,
    put: '담기',
    menu: '면마다\n삶는 시간이 달라요',
    menuLead: '담으면 그때 넣어요.\n급하면 잔치국수가 제일 빨라요.',
    minute: '분',
    labels: { add: (name: string) => `${name} 담기`, original: '정가', discount: '할인' },
    added: (count: number) => `담았어요. 모두 ${count}개예요.`,
    said: (name: string) => `${withObject(name)} 담았어요`,
    pack: (at: string, put: string) => `${at}에 받으면\n${put}에 삶아요`,
    packLead: '포장하면 면과 육수를 따로 담아 드려요.',
    packTable: '오늘 포장 주문',
    ready: '다 됐어요. 성수점에서 받아 가세요',
    home: '집에서도 3분이면 돼요.\n생면과 육수, 고명을 새벽에 보내요.',
    from: (price: string) => `주 1회 ${price}`,
    place: '연무장길 48',
    map: '성수역 3번 출구에서 남쪽으로 걸어 8분. 연무장길에 있어요',
    stations: { seongsu: '성수역', forest: '서울숲역', ttukseom: '뚝섬역', river: '한강' },
    copy: '주소 복사',
    copied: '복사했어요',
    copyFailed: '복사하지 못했어요',
    rooms: '별실 예약하기',
    walk: '걸어서',
    walkValue: '성수역 3번 출구에서 8분, 손만두 삶는 시간이에요',
    hours: '여는 때',
    roomsLabel: '별실',
    roomsValue: '4명, 8명, 12명 방이 하나씩 있어요',
    closing: '3분 뒤에\n건져요',
    closingAct: ({ name, price }: { name: string; price: string }) => `${name} ${price} 담기`,
    credit: '지도 © OpenStreetMap 기여자',
    cart: '장바구니 보기',
    inCart: (count: number) => `담은 메뉴 ${count}개`,
    order: '주문',
  },
  en: {
    screen: 'Shop home',
    hero: '3\nmin',
    heroLead: 'We cook your noodles\nwhen you order',
    quick: 'Add a three-minute noodle',
    noodle: 'Noodles',
    pickup: 'Pickup',
    today: (time: string) => `Today, ${time}`,
    put: 'Add',
    menu: 'Every noodle\nhas its time',
    menuLead: 'We start when you order.\nFeast noodles come first.',
    minute: ' min',
    labels: { add: (name: string) => `Add ${name}`, original: 'Regular price', discount: 'off' },
    added: (count: number) => `Added. ${count} items in all.`,
    said: (name: string) => `${name} added`,
    pack: (at: string, put: string) => `For ${at} pickup,\nwe cook at ${put}`,
    packLead: 'To go, noodles and broth are packed apart.',
    packTable: 'Pickup today',
    ready: 'Ready. Pick it up at the Seongsu shop',
    home: 'Three minutes at home, too.\nNoodles and broth before dawn.',
    from: (price: string) => `${price} a week`,
    place: '48\nYeonmujang-gil',
    map: 'An 8 minute walk south from Seongsu Station, exit 3, on Yeonmujang-gil',
    stations: { seongsu: 'Seongsu', forest: 'Seoul Forest', ttukseom: 'Ttukseom', river: 'Han River' },
    copy: 'Copy address',
    copied: 'Copied',
    copyFailed: 'Couldn’t copy',
    rooms: 'Book a private room',
    walk: 'On foot',
    walkValue: '8 min from Seongsu Station, exit\u00a03. As long as our dumplings take',
    hours: 'Hours',
    roomsLabel: 'Rooms',
    roomsValue: 'One each for 4, 8 and 12 people',
    closing: 'Out in\n3 minutes',
    closingAct: ({ name, price }: { name: string; price: string }) => `Add ${name.toLowerCase()}, ${price}`,
    credit: 'Map © OpenStreetMap contributors',
    cart: 'View cart',
    inCart: (count: number) => `${count} in your cart`,
    order: 'Order',
  },
})

/** 길·강·철도 — 자리마다 부품의 클래스 하나씩이다 */
const Streets = () => (
  <svg viewBox="0 0 1600 1000" aria-hidden="true">
    <path className="kit-site-map-park" d={STORE_MAP.park} />
    <path className="kit-site-map-water" d={STORE_MAP.water} />
    {(['small', 'mid', 'big'] as const).map((size) => (
      <path key={size} className="kit-site-map-road" data-size={size} d={STORE_MAP[size]} />
    ))}
    <path className="kit-site-map-rail" d={STORE_MAP.rail} />
    <path className="kit-site-map-walk" d={STORE_MAP.walk} />
  </svg>
)

export const StoreScreen = ({ frame }: { frame: SiteFrame }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const cart = useSiteCart()
  const [added, setAdded] = useState<SiteAddedItem | null>(null)
  const [quick, setQuick] = useState(QUICK[0])
  const won = (amount: number) => price({ amount, lang })
  const photo = (spot: SiteSpotId, alt?: string) => sitePhoto({ spot, lang, frame, alt })
  const quickPrice = won(payFor(dishOf(quick)))

  const add = (id: string) => {
    const dish = dishOf(id)
    cart.add({ amount: payFor(dish) })
    const count = cart.count + 1
    setAdded({ key: count, name: dish.name[lang], detail: t.added(count), photo: photo(dish.spot, '') })
  }

  const item = (id: string): SiteBoardItem => {
    const dish = dishOf(id)
    return {
      id,
      name: dish.name[lang],
      price: won(payFor(dish)),
      ...(dish.sale && { originalPrice: won(dish.amount), discount: `${Math.round((1 - dish.sale / dish.amount) * 100)}%` }),
      note: dish.note?.[lang],
      href: dishPath(id),
      // 이름이 바로 옆에 있어 대체 글은 비운다
      photo: photo(BIG[id] ?? dish.spot, ''),
      soldOut: dish.soldOut?.[lang],
    }
  }

  const at = (minutes: number) => beforePickup({ time: cart.pickup, minutes })

  return (
    <SiteScreen
      name={t.screen}
      current="menu"
      pickup
      over
      panel={PANEL}
      header={{ added, onAddedClose: () => setAdded(null) }}
      end={{
        say: (
          <>
            {PICKUP.until[lang]}
            <br />
            <a href={`tel:${SHOP.phone.replaceAll('-', '')}`}>{SHOP.phone}</a>
          </>
        ),
        credit: t.credit,
      }}
      bar={<SiteApplyBar afterId={TOP_ID} untilId={END_ID} strong={won(cart.total)} sub={t.inCart(cart.count)} added={added && { key: added.key, message: t.said(String(added.name)) }} action={{ label: t.cart, href: PATH.cart }} regionLabel={`${t.screen} ${t.order}`} />}
    >
      <SiteHeroObject
        id={TOP_ID}
        copy="reach"
        title={t.hero}
        lead={t.heroLead}
        object={photo('homeHero')}
        front={LIFT_FRONT}
        strip={{
          label: t.quick,
          groups: [{ name: 'store-quick', legend: t.noodle, options: QUICK.map((id) => ({ value: id, label: dishOf(id).name[lang] })), value: quick, onChange: setQuick }],
          fact: { label: t.pickup, value: t.today(cart.pickup) },
          price: quickPrice,
          submit: t.put,
          onSubmit: () => add(quick),
        }}
      />
      <SiteBoard
        id="menu"
        style={{ '--kit-site-space': '120px', '--kit-site-space-phone': '88px' }}
        title={t.menu}
        lead={t.menuLead}
        labels={t.labels}
        onAdd={({ id }) => add(id)}
        columns={BOIL.map(({ minutes, label, dishes }) => ({
          amount: minutes,
          unit: t.minute,
          label: label[lang],
          items: dishes.map(item),
          ...(minutes === 8 && { more: { title: PAN.label[lang], items: PAN.dishes.map(item) } }),
        }))}
      />
      <SiteTimeline
        title={t.pack(cart.pickup, at(3))}
        lead={t.packLead}
        photo={photo('homeKnead')}
        style={{ '--kit-site-panel': 'var(--color-text)', '--kit-site-space': '96px', '--kit-site-space-phone': '72px' }}
        heading={t.packTable}
        headingEnd={SHOP.branch[lang]}
        rows={[...[...BOIL].reverse().map(({ minutes, work }) => ({ time: at(minutes), text: work[lang] })), { time: cart.pickup, text: t.ready }]}
      />
      <SiteNameLinks style={{ '--kit-site-space': '160px', '--kit-site-space-phone': '104px' }} title={t.home} photo={photo('homeNoodles')} items={SETS.map(({ label, amount }) => ({ name: label[lang], detail: t.from(won(amount)), href: PATH.subscribe }))} />
      <SitePlace
        id="store"
        style={{ '--kit-site-space': '112px', '--kit-site-space-phone': '80px' }}
        title={t.place}
        map={<Streets />}
        mapLabel={t.map}
        labels={[
          { text: SHOP.name[lang], ...STORE_MAP_AT.shop, kind: 'here', side: 'bottom' },
          { text: t.stations.seongsu, ...STORE_MAP_AT.seongsu, side: 'top' },
          { text: t.stations.forest, ...STORE_MAP_AT.forest },
          { text: t.stations.ttukseom, ...STORE_MAP_AT.ttukseom, side: 'top' },
          { text: t.stations.river, ...STORE_MAP_AT.river, kind: 'area' },
        ]}
        open
        phoneAt={58}
        address={SHOP.address[lang]}
        copyLabel={t.copy}
        copiedLabel={t.copied}
        copyFailedLabel={t.copyFailed}
        link={{ label: t.rooms, href: PATH.room }}
        facts={[
          { label: t.walk, value: t.walkValue },
          { label: t.hours, value: FOOT.booking.note[lang] },
          { label: t.roomsLabel, value: t.roomsValue },
        ]}
      />
      <SiteClosing id={END_ID} title={t.closing} photo={photo('homeClosing')} at="side" style={{ '--kit-site-hero-bg': PANEL, '--kit-site-closing-height': 'clamp(640px, 56.25cqi, 860px)' }} action={{ label: t.closingAct({ name: dishOf(quick).name[lang], price: quickPrice }), onClick: () => add(quick) }} />
    </SiteScreen>
  )
}
