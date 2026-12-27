import { useState, type CSSProperties } from 'react'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { FirstStatus } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { NextRows, NextSection } from '@skills/screen-kit/assets/ScreenKitAppNext'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { SITE_PHOTOS, sitePhotoAlt, sitePhotoSrc } from '../../shared/sitePhotos'
import { defineCopy, useDemoLang } from '../../demoLang'
import { ShopMenu, ShopTabs } from './AppTabs'
import { HERE, IN_POT, MINUTES_LEFT, namesOf, ORDER, PICKUP_AT, shortName, totalOf } from './shopApp'
import { dishOf, payFor, price, SHOP } from './siteData'

/* 주문 내역 — 손님이 묻는 것은 "내 국수 언제 되지"다. 가장 큰 것은 18:57(56/600)이고, 그 아래 시킨 셋이 한 판에 보인다.
 * 진행 단계 막대를 그리지 않는다 — "손만두 삶는 중, 7분 남음"이 지금 단계와 남은 거리를 이미 말한다.
 * 내리면 18:57이 머리로 올라와 남는다. 지난 주문은 사진으로 알아본다 — 다시 시키는 일이 가장 잦아 행 끝이 버튼이다.
 * 금액은 메뉴 가격 × 수량에서 계산한다 */

type PastId = 'dec19' | 'dec12' | 'nov28'

const PAST: { id: PastId; items: { id: string; count: number }[]; canceled?: boolean }[] = [
  { id: 'dec19', items: [{ id: 'janchi', count: 2 }] },
  { id: 'dec12', items: [{ id: 'bibim', count: 1 }, { id: 'mandu', count: 1 }], canceled: true },
  { id: 'nov28', items: [{ id: 'kal', count: 1 }] },
]

const COPY = defineCopy({
  ko: {
    title: '주문',
    doing: (name: string) => `${name} 삶는 중, ${MINUTES_LEFT}분 남음`,
    readyNote: '에 가져가세요',
    answer: `${PICKUP_AT}에 가져가세요`,
    route: '길 안내',
    call: '가게에 전화',
    pastTitle: '지난 주문',
    dates: { dec19: '12월 19일', dec12: '12월 12일', nov28: '11월 28일' } as Record<PastId, string>,
    paid: ({ date, amount }: { date: string; amount: string }) => `${date}, ${amount}`,
    refunded: ({ date, amount }: { date: string; amount: string }) => `${date} 취소, ${amount} 환불`,
    again: '다시 담기',
    taken: '담음',
    said: (names: string) => `${names} 담았어요`,
  },
  en: {
    title: 'Orders',
    doing: (name: string) => `${name} in the pot, ${MINUTES_LEFT} min left`,
    readyNote: ' pickup',
    answer: `Pick up at ${PICKUP_AT}`,
    route: 'Directions',
    call: 'Call',
    pastTitle: 'Past orders',
    dates: { dec19: 'Dec 19', dec12: 'Dec 12', nov28: 'Nov 28' } as Record<PastId, string>,
    paid: ({ date, amount }: { date: string; amount: string }) => `${date}, ${amount}`,
    refunded: ({ date, amount }: { date: string; amount: string }) => `Canceled ${date}, ${amount} refunded`,
    again: 'Add again',
    taken: 'Added',
    said: (names: string) => `${names} added`,
  },
})

export const OrdersScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [taken, setTaken] = useState<PastId[]>([])
  const last = PAST.find(({ id }) => id === taken.at(-1))

  return (
    <div className="kit-screen kit-app skd-app skd-shop" style={{ '--kit-first-photo-ratio': '390 / 236' } as CSSProperties}>
      <AppBar title={t.title} level={2} answer={t.answer} actions={<ShopMenu current="orders" />} />
      <FirstStatus
        doing={t.doing(shortName({ id: IN_POT, lang }))}
        value={PICKUP_AT}
        valueNote={t.readyNote}
        href={HERE}
        photos={ORDER.map(({ id }) => ({ src: sitePhotoSrc(id as keyof typeof SITE_PHOTOS), alt: sitePhotoAlt({ id: id as keyof typeof SITE_PHOTOS, lang }) }))}
        left={
          <>
            {namesOf({ lines: ORDER, lang })}
            <small>{price({ amount: totalOf(ORDER), lang })}</small>
          </>
        }
        actions={
          <>
            <a className="kit-button kit-button-outline" href={HERE}>
              <Icon name="map-pin" size={18} strokeWidth={2} />
              {t.route}
            </a>
            <a className="kit-button kit-button-outline" href={`tel:${SHOP.phone.replaceAll('-', '')}`}>
              <Icon name="phone" size={18} strokeWidth={2} />
              {t.call}
            </a>
          </>
        }
      />
      <NextSection title={t.pastTitle} edge="band">
        <NextRows
          lead="photo"
          rows={PAST.map(({ id, items, canceled }) => {
            const amount = price({ amount: items.reduce((sum, item) => sum + payFor(dishOf(item.id)) * item.count, 0), lang })
            const names = namesOf({ lines: items, lang })
            return {
              id,
              photo: sitePhotoSrc(items[0].id as keyof typeof SITE_PHOTOS),
              name: names,
              sub: (canceled ? t.refunded : t.paid)({ date: t.dates[id], amount }),
              href: HERE,
              value: (
                <button type="button" className="kit-next-take" onClick={() => setTaken((now) => [...now, id])}>
                  <span className="kit-sr">{names} </span>
                  {taken.includes(id) ? t.taken : t.again}
                </button>
              ),
            }
          })}
        />
        <p className="kit-sr" role="status">
          {last && t.said(namesOf({ lines: last.items, lang }))}
        </p>
      </NextSection>
      <ShopTabs current="orders" />
    </div>
  )
}
