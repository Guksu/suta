import { createContext, Fragment, useContext, useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react'
import { SiteFooter, SiteHeader, type SitePhoto } from '@skills/screen-kit/assets/ScreenKitSite'
import { panelColors, SiteHeroHeader } from '@skills/screen-kit/assets/ScreenKitSiteHeroes'
import { SiteEndFooter } from '@skills/screen-kit/assets/ScreenKitSiteSections'
import { defineCopy, useDemoLang } from '../../demoLang'
import type { Lang } from '../../i18n'
import { SITE_PHOTOS, SITE_SPOTS, sitePhotoAlt, sitePhotoSrc, type SiteSpotId } from '../../shared/sitePhotos'
import { BOOKING_LINK, CART_START, END_LINKS, FOOT, NAV, PATH, PICKUP, pickupChip, POLICIES, SCREEN_AT, SHOP, type SiteSection } from './siteData'
import './site-demo.css'

/* 소비자용 웹 다섯 화면이 함께 쓰는 틀 — 머리·바닥글·장바구니·사진 자리·화면 사이 이동.
 * 화면 파일은 <SiteScreen> 안에 본문만 넣는다. 부품은 모두 screen-kit의 것이고, 여기서는 가게의 사실(siteData)을 잇기만 한다. */

/** 데모 틀의 폭 — 화면은 틀의 폭을 보고 꼴을 바꾸지만, 사진 파일은 창의 폭(media)으로 갈리므로 틀이 무엇인지 알려 준다 */
export type SiteFrame = 'phone' | 'wide'

/* ---------------- 여러 줄 글 ---------------- */

/** 줄마다 나눈 글을 <br>로 잇는다 — 폰에서 저절로 꺾일 때 낱말이 붙지 않게 줄 끝에 빈칸을 둔다 */
export const Lines = ({ of }: { of: readonly string[] }) =>
  of.map((line, index) => (
    <Fragment key={line}>
      {index > 0 && <br />}
      {line}{' '}
    </Fragment>
  ))

/* ---------------- 사진 ---------------- */

/** 자리 이름 → 부품에 넘길 사진. alt를 비우면 사진 목록의 대체 글이고, 이름이 바로 옆에 있는 칸은 alt: ''를 넘긴다.
 * 폰 틀은 넓은 창 안에 있어서 파일을 창 폭으로 갈아 끼우는 phoneSrc가 듣지 않는다 — 폰용 파일을 처음부터 src로 준다 */
export const sitePhoto = ({ spot, lang, frame, alt }: { spot: SiteSpotId; lang: Lang; frame: SiteFrame; alt?: string }): SitePhoto => {
  // SITE_SPOTS는 자리마다 모양이 달라(satisfies) 폰 칸이 없는 자리도 있다
  const at: { photo: keyof typeof SITE_PHOTOS; focus: string; phonePhoto?: keyof typeof SITE_PHOTOS; phoneFocus?: string } = SITE_SPOTS[spot]
  const id = frame === 'phone' ? (at.phonePhoto ?? at.photo) : at.photo
  return {
    src: sitePhotoSrc(id),
    width: SITE_PHOTOS[id].width,
    height: SITE_PHOTOS[id].height,
    alt: alt ?? sitePhotoAlt({ id, lang }),
    position: frame === 'phone' ? (at.phoneFocus ?? at.focus) : at.focus,
    ...(frame === 'wide' && at.phonePhoto && { phoneSrc: sitePhotoSrc(at.phonePhoto) }),
    ...(frame === 'wide' && at.phoneFocus && { phonePosition: at.phoneFocus }),
  }
}

/* ---------------- 장바구니 — 다섯 화면이 하나를 함께 쓴다 ---------------- */

type SiteCart = {
  count: number
  total: number
  /** amount는 한 그릇이 아니라 이번에 담은 것의 합계다 */
  add: (line: { amount: number; quantity?: number }) => void
  /** 받아 갈 시간 — 한 화면의 칩에서 바꾸면 다른 화면도 같은 시간이다 */
  pickup: string
  setPickup: (time: string) => void
}

const CartContext = createContext<SiteCart | null>(null)

/** 다섯 화면을 감싼다 — 상세에서 담으면 홈의 머리 숫자와 아래 바의 합계도 함께 오른다 */
export const SiteCartProvider = ({ children }: { children: ReactNode }) => {
  const [lines, setLines] = useState(CART_START)
  const [pickup, setPickup] = useState(PICKUP.times[0])
  const cart: SiteCart = {
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    add: ({ amount, quantity = 1 }) => setLines((now) => [...now, { amount, quantity }]),
    pickup,
    setPickup,
  }
  return <CartContext value={cart}>{children}</CartContext>
}

export const useSiteCart = () => {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useSiteCart는 SiteCartProvider 안에서 쓴다')
  return cart
}

/* ---------------- 화면 사이 이동 ---------------- */

/** 주소를 데모 안의 자리로 옮긴다. 같은 화면의 #id면 그 구역으로, 다른 화면이면 그 틀의 맨 위(또는 그 안의 #id)로 간다.
 * 이 데모에 없는 화면(장바구니·주문 내역 등)은 제자리에 있다 — 앱 화면의 탭 바와 같은 관례다 */
const goTo = ({ from, href }: { from: HTMLElement; href: string }) => {
  const [path, id] = href.split('#')
  const screen = SCREEN_AT[path]
  const root = path ? screen && document.querySelector<HTMLElement>(`[data-screen="${screen}"] .skd-web`) : from
  if (!root) return

  const spot = id ? root.querySelector<HTMLElement>(`[id="${id}"]`) : null
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (spot) {
    spot.scrollIntoView({ block: 'start', behavior: root === from && !calm ? 'smooth' : 'auto' })
    // 고르는 칸이면 그 칸으로, 아니면 구역으로 초점이 옮겨 가야 다음 Tab이 거기서 이어진다
    const field = spot.matches('button, input, a') ? spot : spot.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled), a[href]')
    field?.focus({ preventScroll: true })
    return
  }
  // 폰 틀은 틀이 스크롤 칸이라 안쪽도 맨 위로 되돌린다
  root.closest('.skd-frame')?.scrollTo({ top: 0 })
  root.closest('figure')?.scrollIntoView({ block: 'start' })
  root.focus({ preventScroll: true })
}

/* ---------------- 화면 틀 ---------------- */

const COPY = defineCopy({
  ko: {
    nav: (screen: string) => `${screen} 주 메뉴`,
    menu: (screen: string) => `${screen} 전체 메뉴`,
    policies: (screen: string) => `${screen} 약관`,
    account: '내 주문',
    cart: (count: number) => (count > 0 ? `장바구니, 담은 메뉴 ${count}개` : '장바구니'),
    change: '바꾸기',
    times: '오늘 받을 시간',
    viewCart: '장바구니 보기',
    more: (screen: string) => `${screen} 바로 가기`,
  },
  en: {
    nav: (screen: string) => `${screen}: main menu`,
    menu: (screen: string) => `${screen}: all pages`,
    policies: (screen: string) => `${screen}: terms`,
    account: 'My orders',
    cart: (count: number) => (count > 0 ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart'),
    change: 'change',
    times: 'Pickup time today',
    viewCart: 'View cart',
    more: (screen: string) => `${screen}: links`,
  },
})

type HeaderProps = ComponentProps<typeof SiteHeader>
type FooterProps = ComponentProps<typeof SiteFooter>

type SiteScreenProps = {
  /** 화면 이름 — 한 쪽에 다섯 화면이 있어, 낭독기의 메뉴 이름이 겹치지 않게 앞에 붙인다 */
  name: string
  /** 메뉴 줄에서 지금 있는 곳 */
  current: SiteSection
  /** order — 사람·장바구니 아이콘과 주문 바닥글. booking — 전화번호·예약 확인 글자 링크와 예약 바닥글 */
  kind?: 'order' | 'booking'
  /** 어디서 언제 받는지(픽업 칩) — 포장 주문을 고르는 화면만 */
  pickup?: boolean
  /** 기본값 위에 덮어쓴다 — back(하위 화면), line: false(첫 화면이 색 면일 때), end(오른쪽 끝을 바꿀 때) */
  header?: Partial<HeaderProps>
  /** 첫 화면의 할 일 하나 — 넓은 화면은 머리의 오른쪽 끝, 폰은 첫 화면이 스스로 그린다(SiteHeroScene action) */
  action?: ComponentProps<typeof SiteHeroHeader>['action']
  /** 기본값 위에 덮어쓴다 — note 한 줄만 다를 때 */
  footer?: Partial<FooterProps>
  /** 첫 화면이 색이나 사진으로 폭을 다 쓰는 화면 — 머리를 그 위에 얹고, 지나면 흰 머리로 바꿔 끝까지 따라오게 한다 */
  over?: boolean
  /** 첫 화면·닫는 장면·바닥글이 함께 쓰는 색 — 받은 사진 속에서 뽑는다 */
  panel?: string
  /** 가게 이름을 폭 전체로 적는 바닥글 — 닫는 장면 바로 뒤에 붙는다. credit은 지도처럼 출처를 적어야 하는 것 */
  end?: { say: ReactNode; credit?: ReactNode }
  /** 머리 위의 공지 띠(SiteNotice) */
  notice?: ReactNode
  /** 폰의 아래 바(SitePhoneBar·SiteApplyBar·RoomBar) — 화면의 마지막 자식이어야 바닥글까지 따라온다 */
  bar?: ReactNode
  /** 낭독기에만 읽히는 알림 — "예약을 취소했어요". 알릴 일이 생길 화면은 빈 글로 시작한다(낭독 영역이 먼저 있어야 읽는다) */
  status?: string
  children: ReactNode
}

export const SiteScreen = ({ name, current, kind = 'order', pickup = false, header, action, footer, over = false, panel, end, notice, bar, status, children }: SiteScreenProps) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const cart = useSiteCart()
  const rootRef = useRef<HTMLDivElement>(null)
  const { labels, ...head } = header ?? {}
  const foot = FOOT[kind]
  const Header = over ? SiteHeroHeader : SiteHeader
  const policies = POLICIES.map((policy) => ({ ...policy, label: policy.label[lang] }))
  const legal = (
    <>
      {SHOP.name[lang]} · {SHOP.owner[lang]}
      <span className="skd-web-reg">
        <span> · </span>
        {SHOP.registration[lang]}
      </span>
      <br />
      {SHOP.address[lang]}
    </>
  )

  useEffect(function 가게글꼴받기() {
    // 토큰의 첫 글꼴이 Pretendard다 — 화면에 쓰인 글자의 조각만 내려온다. 글꼴을 다루지 않는 환경(테스트)에서는 받지 않는다
    if (document.fonts) void import('pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css')
  }, [])

  // 주소는 실제 사이트의 것이라 그대로 따라가면 데모 밖(없는 쪽)이다 — 새 탭으로 열려는 누름까지 여기서 받는다
  const follow = (event: MouseEvent) => {
    const link = (event.target as HTMLElement).closest('a[href]')
    if (!link || !rootRef.current?.contains(link)) return
    event.preventDefault()
    if (event.button === 0) goTo({ from: rootRef.current, href: link.getAttribute('href') ?? '' })
  }

  return (
    <div ref={rootRef} className="kit-screen skd-web" data-kind={kind} tabIndex={-1} style={panel ? panelColors({ panel }) : undefined} onClick={follow} onAuxClick={follow}>
      {notice}
      <Header
        {...(over && { stick: true, action })}
        brand={SHOP.name[lang]}
        brandHref={PATH.store}
        links={NAV.map((link) => ({ label: link.label[lang], href: link.href, current: link.id === current }))}
        pickup={
          pickup
            ? {
                place: SHOP.branch[lang],
                time: pickupChip({ time: cart.pickup, lang }),
                options: PICKUP.times.map((time) => ({ value: time, label: time })),
                value: cart.pickup,
                onChange: cart.setPickup,
              }
            : undefined
        }
        {...(kind === 'order'
          ? { account: { href: PATH.orders }, cart: { href: PATH.cart, count: cart.count } }
          : {
              line: false,
              end: (
                <>
                  <a href={`tel:${SHOP.phone.replaceAll('-', '')}`}>{SHOP.phone}</a>
                  <a href={BOOKING_LINK.href}>{BOOKING_LINK.label[lang]}</a>
                </>
              ),
            })}
        {...head}
        labels={{ nav: t.nav(name), menu: t.menu(name), account: t.account, cart: t.cart, change: t.change, times: t.times, viewCart: t.viewCart, ...labels }}
      />
      {/* 실제 화면에서는 main이다 — 데모 쪽에는 셸의 main이 이미 하나 있다 */}
      <div>{children}</div>
      {end ? (
        <SiteEndFooter
          name={SHOP.name[lang]}
          href={PATH.store}
          say={end.say}
          links={END_LINKS.map((link) => ({ label: link.label[lang], href: link.href }))}
          linksLabel={t.more(name)}
          legal={
            <>
              {legal}
              {end.credit && (
                <>
                  <br />
                  {end.credit}
                </>
              )}
            </>
          }
          policies={policies}
          policiesLabel={t.policies(name)}
        />
      ) : (
        <SiteFooter
          brand={SHOP.name[lang]}
          brandHref={PATH.store}
          phone={SHOP.phone}
          note={foot.note[lang]}
          columns={foot.columns.map((column) => ({ title: column.title[lang], links: column.links.map((link) => ({ label: link.label[lang], href: link.href })) }))}
          legal={legal}
          policies={policies}
          policiesLabel={t.policies(name)}
          {...footer}
        />
      )}
      {status !== undefined && (
        <p className="kit-sr" role="status">
          {status}
        </p>
      )}
      {bar}
    </div>
  )
}
