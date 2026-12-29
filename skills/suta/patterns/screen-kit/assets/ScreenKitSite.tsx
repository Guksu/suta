import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-detail.css'
import './screen-kit-site.css'

import { CheckList } from './ScreenKitDetail'

/* screen-kit 소비자용 웹사이트(가게 홈·메뉴 상세·서비스 소개)의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다.
 * 모양은 screen-kit-site.css가 맡고, 화면을 조립한 순서는 그 파일의 머리 주석에 있다. 문구는 모두 prop이고 기본은 한국어다.
 * 계산과 판정(분류 거르기·합계·마감 요일·폰 신청 바)은 이 파일 앞쪽의 순수 함수라 화면 없이도 쓸 수 있다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

/* ================ 순수 로직 ================ */

export type SitePhoto = {
  src: string
  /** 폰에서 쓸 다른 크롭 — 넓은 사진을 세로로 자르면 주인공이 잘려 나간다. 첫 화면 꼴과 아래쪽 구역은 600 이하, 그 밖의 부품은 900 이하 */
  phoneSrc?: string
  /** 사진에 보이는 것. 옆에 같은 이름이 글자로 있으면 "" */
  alt: string
  width?: number
  height?: number
  /** 잘릴 때 남길 자리(CSS object-position) — "58% 50%" */
  position?: string
  phonePosition?: string
}

export type SiteMenuEntry = {
  id: string
  name: string
  /** 형식을 맞춘 값 — "9,000원" */
  price: string
  originalPrice?: string
  /** "20%" */
  discount?: string
  /** 큰 칸에만 보이는 한 줄. 보통 칸은 이름과 값만 둔다 */
  note?: string
  category: string
  href?: string
  photo?: SitePhoto
  /** 큰 칸 — 가게가 오늘 내세우는 메뉴 하나. 분류를 고르면 보통 칸이 된다 */
  feature?: boolean
  /** 다 팔렸을 때 사진 위에 적을 말 — "오늘은 다 팔렸어요" */
  soldOut?: string
}

/** 큰 칸 왼쪽의 두 줄을 채우는 보통 칸 수 — 이보다 적으면 큰 칸 옆이 빈다 */
const FEATURE_NEIGHBORS = 4
/** 큰 칸의 자리(0부터) — 넓은 화면은 첫 줄 오른쪽, 폰은 두 칸 다음 줄. 읽는 순서와 보이는 순서가 같아지는 자리다 */
const FEATURE_INDEX = 2

/** 분류로 거른 목록과 큰 칸. 큰 칸은 전체를 볼 때만, 이웃 칸이 충분할 때만 하나 둔다 */
export const filterSiteMenu = ({ items, category = '' }: { items: SiteMenuEntry[]; category?: string }): SiteMenuEntry[] => {
  const plain = items.filter((item) => !category || item.category === category).map((item) => ({ ...item, feature: false }))
  const featureId = category ? undefined : items.find((item) => item.feature && !item.soldOut)?.id
  const feature = plain.find((item) => item.id === featureId)
  if (!feature || plain.length <= FEATURE_NEIGHBORS) return plain
  const rest = plain.filter((item) => item !== feature)
  return [...rest.slice(0, FEATURE_INDEX), { ...feature, feature: true }, ...rest.slice(FEATURE_INDEX)]
}

/** (기본값 + 고른 값마다의 추가 금액) × 수량 */
export const siteOrderTotal = ({ price, added = [], quantity = 1 }: { price: number; added?: (number | undefined)[]; quantity?: number }) =>
  (price + added.reduce<number>((sum, amount) => sum + (amount ?? 0), 0)) * quantity

export type SiteDay = { id: string; label: string }
export type SiteDayMark = SiteDay & { cut: boolean; come: boolean }

/** 받는 요일에서 마감 요일을 셈한다 — 마감을 따로 적게 하면 받는 요일을 바꿀 때 한쪽만 바뀐다 */
export const weekMarks = ({ days, arrive, lead = 1 }: { days: SiteDay[]; arrive: string[]; lead?: number }): SiteDayMark[] => {
  const count = days.length
  return days.map((day, index) => ({
    ...day,
    // 한 주의 끝을 넘어가면 처음으로 돌아온다(월요일에 받으면 마감은 일요일)
    cut: arrive.includes(days[(((index + lead) % count) + count) % count].id),
    come: arrive.includes(day.id),
  }))
}

export type SiteEdges = { top: number; bottom: number }

/** 붙어 있는 머리의 높이(폰 56) — 첫 화면의 버튼이 머리 뒤로 들어가면 지나간 것이다 */
const HEAD_SPACE = 56
/** 신청 칸이 이만큼 들어왔으면 그 칸이 보인다고 친다 */
const APPLY_PEEK = 40

/** 폰 신청 바는 첫 화면의 버튼이 지나간 뒤부터 신청 칸이 보이기 전까지만 선다 — 같은 버튼이 한 화면에 둘이 되지 않게 */
export const applyBarVisible = ({ hero, apply, view }: { hero: SiteEdges; apply: SiteEdges; view: SiteEdges }) =>
  hero.bottom < view.top + HEAD_SPACE && apply.top >= view.bottom - APPLY_PEEK

/** 옆으로 넘긴 거리에서 몇째 사진인지(1부터). dir="rtl"의 음수 스크롤이나 끝에서 튕기는 값도 범위 안으로 */
export const galleryIndex = ({ offset, width, count }: { offset: number; width: number; count: number }) => {
  if (width <= 0) return 1
  return Math.min(count, Math.max(1, Math.round(offset / width) + 1))
}

/* ================ 공통 조각 ================ */

/** 이 파일의 선 아이콘 — layout-principles 아이콘 한 벌과 같은 24칸·둥근 끝 */
const Line = ({ size = 24, width = 1.75, className, children }: { size?: number; width?: number; className?: string; children: ReactNode }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

const PlusIcon = ({ size = 20, width = 2 }: { size?: number; width?: number }) => (
  <Line size={size} width={width}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </Line>
)

const DownIcon = ({ size = 18, width }: { size?: number; width?: number }) => (
  <Line size={size} width={width}>
    <path d="m6 9 6 6 6-6" />
  </Line>
)

const CheckIcon = () => (
  <Line size={14} width={3}>
    <path d="M20 6 9 17l-5-5" />
  </Line>
)

/** 장바구니 — 가게의 다른 머리(ScreenKitShopHead)도 같은 그림을 쓴다 */
export const SiteBagIcon = () => (
  <Line>
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
    <path d="M3 6h18" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </Line>
)

/** 화면의 사진 — 폰 크롭이 있으면 picture로 갈아 끼운다. 남길 자리는 CSS 변수로 넘겨 폭마다 다르게 쓴다 */
const Picture = ({ photo, eager = false }: { photo: SitePhoto; eager?: boolean }) => {
  const focus = {
    ...(photo.position && { '--kit-site-focus': photo.position }),
    ...(photo.phonePosition && { '--kit-site-focus-phone': photo.phonePosition }),
  } as CSSProperties
  return (
    <picture className="kit-site-photo" style={focus}>
      {photo.phoneSrc && <source media="(max-width: 900px)" srcSet={photo.phoneSrc} />}
      <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading={eager ? 'eager' : 'lazy'} decoding="async" />
    </picture>
  )
}

export { Picture as SitePicture }

export type SiteAction = {
  label: ReactNode
  /** 주소가 있으면 링크, 없으면 버튼 */
  href?: string
  onClick?: () => void
}

/** 주소가 있으면 a, 없으면 button — 모양은 같아도 하는 일이 다르다(이동 / 행동) */
const Act = ({ action, className, children }: { action: SiteAction; className: string; children?: ReactNode }) =>
  action.href ? (
    <a className={className} href={action.href} onClick={action.onClick}>
      {children ?? action.label}
    </a>
  ) : (
    <button type="button" className={className} onClick={action.onClick}>
      {children ?? action.label}
    </button>
  )

/** 폼 제출은 화면을 새로 여는 대신 onSubmit으로 넘긴다 */
const submitTo = (onSubmit?: () => void) => (event: FormEvent) => {
  event.preventDefault()
  onSubmit?.()
}

/* ================ 공지 띠 · 머리 ================ */

type SiteNoticeProps = {
  children: ReactNode
  /** 넓은 화면에서만 앞에 붙는 문장 — 폰은 한 줄에 다 들어가지 않는다 */
  webOnly?: ReactNode
  /** 낭독기의 영역 이름 */
  label?: string
  className?: string
}

/** 맨 위 한 줄 — 배송을 쉬는 날처럼 지금 알아야 할 사실 하나. 할 말이 없으면 두지 않는다 */
export const SiteNotice = ({ children, webOnly, label = '공지', className }: SiteNoticeProps) => (
  <aside className={cx('kit-site-notice', className)} aria-label={label}>
    {webOnly && <span className="kit-site-web">{webOnly} </span>}
    {children}
  </aside>
)

export type SiteLink = { label: ReactNode; href: string; current?: boolean; onClick?: () => void }

export type SiteHeaderLabels = {
  /** 넓은 화면 메뉴 줄의 이름 */
  nav: string
  /** 폰의 전체 메뉴 단추(펼친 메뉴의 이름이기도 하다) */
  menu: string
  account: string
  /** 담은 수까지 넣은 한 문장 — "장바구니, 담은 메뉴 2개". 배지의 숫자는 눈으로만 읽는다 */
  cart: (count: number) => string
  /** 픽업 칩의 끝에 붙는 낭독 글자 — "성수점 오늘 12:40 픽업 바꾸기" */
  change: string
  /** 펼친 픽업 시간 칸의 제목 */
  times: string
  /** 담았다는 알림의 링크 */
  viewCart: string
}

const HEADER_LABELS: SiteHeaderLabels = {
  nav: '주 메뉴',
  menu: '전체 메뉴',
  account: '내 주문',
  cart: (count) => (count > 0 ? `장바구니, 담은 메뉴 ${count}개` : '장바구니'),
  change: '바꾸기',
  times: '받을 시간',
  viewCart: '장바구니 보기',
}

export type SitePickup = {
  place: ReactNode
  /** 지금 고른 때 — "오늘 12:40 픽업" */
  time: ReactNode
  /** 매장까지 고르는 창을 직접 띄울 때 */
  onClick?: () => void
  /** 받을 수 있는 시간 — 주면 칩이 머리 아래로 시간 칸을 펼친다. 이것도 onClick도 없으면 칩은 꺾쇠 없는 글자다 */
  options?: { value: string; label: ReactNode }[]
  value?: string
  onChange?: (value: string) => void
}

export type SiteAddedItem = {
  /** 담을 때마다 다른 값 — 같은 메뉴를 또 담아도 처음부터 다시 보인다 */
  key: string | number
  name: ReactNode
  /** "2그릇 담았어요. 모두 4개예요." */
  detail: ReactNode
  photo?: SitePhoto
}

/** 알림이 서 있는 시간과 옅어지는 시간(--motion-duration-fast) */
const ADDED_FOR = 4000
const ADDED_FADE = 150

type SiteAddedCardProps = { item: SiteAddedItem; link: { label: ReactNode; href: string; onClick?: () => void }; onClose?: () => void }

/** 담았다는 알림 한 장 — 올려 두거나 초점이 들어와 있는 동안에는 접지 않는다(읽는 도중에 사라지지 않게) */
const SiteAddedCard = ({ item, link, onClose }: SiteAddedCardProps) => {
  const [held, setHeld] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const closeRef = useRef(onClose)

  useEffect(function 새콜백쓰기() {
    closeRef.current = onClose
  })

  useEffect(
    function 잠깐보이고접기() {
      if (held) return
      const fade = setTimeout(() => setLeaving(true), ADDED_FOR)
      const gone = setTimeout(() => closeRef.current?.(), ADDED_FOR + ADDED_FADE)
      return () => {
        clearTimeout(fade)
        clearTimeout(gone)
      }
    },
    [held],
  )

  const hold = () => {
    setHeld(true)
    setLeaving(false)
  }

  return (
    <div className="kit-site-added" data-leaving={leaving ? '' : undefined} onPointerEnter={hold} onPointerLeave={() => setHeld(false)} onFocus={hold} onBlur={() => setHeld(false)}>
      {item.photo && <Picture photo={item.photo} />}
      <p>
        <span className="kit-site-added-name">{item.name}</span> <span className="kit-site-added-detail">{item.detail}</span>
      </p>{' '}
      <a className="kit-site-link" href={link.href} onClick={link.onClick}>
        {link.label}
      </a>
    </div>
  )
}

/** 담은 알림이 들어오는 낭독 영역 — 알림이 없을 때도 비어 있는 채로 있어야 나중에 들어온 글을 읽는다 */
export const SiteAdded = ({ item, link, onClose, className }: { item: SiteAddedItem | null; className?: string } & Omit<SiteAddedCardProps, 'item'>) => (
  <div role="status" className={className}>
    {item && <SiteAddedCard key={item.key} item={item} link={link} onClose={onClose} />}
  </div>
)

type SiteDropInput<Name extends string> = {
  /** 이 밖을 누르면 닫는다 */
  areaOf: (open: Name) => Element | null | undefined
  /** Esc로 닫을 때 초점이 돌아갈 단추 */
  openerOf: (open: Name) => HTMLElement | null
  /** 펼치기 직전 — 같은 자리에 뜨는 알림을 먼저 접는다 */
  onShow?: () => void
  /** 펼친 것이 없을 때의 Esc */
  onIdleEscape?: () => void
}

/** 머리 아래로 펼치는 것 — 한 번에 하나만 열고, 밖을 누르거나 Esc면 닫는다. SiteHeader와 ShopHead가 함께 쓴다 */
export const useSiteDrop = <Name extends string>({ areaOf, openerOf, onShow, onIdleEscape }: SiteDropInput<Name>) => {
  const [open, setOpen] = useState<Name | null>(null)
  const areaRef = useRef(areaOf)

  useEffect(function 새영역쓰기() {
    areaRef.current = areaOf
  })

  // 펼친 것 밖을 누르면 닫는다 — 본문을 누르려던 손가락이 메뉴를 다시 찾지 않게
  useEffect(
    function 밖을누르면닫기() {
      if (!open) return
      const close = (event: PointerEvent) => {
        if (!areaRef.current(open)?.contains(event.target as Node)) setOpen(null)
      }
      document.addEventListener('pointerdown', close)
      return () => document.removeEventListener('pointerdown', close)
    },
    [open],
  )

  const show = (what: Name) => {
    onShow?.()
    setOpen(open === what ? null : what)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    if (!open) return onIdleEscape?.()
    setOpen(null)
    openerOf(open)?.focus()
  }

  return { open, setOpen, show, onKeyDown }
}

type SiteHeaderProps = {
  /** 글자 로고. 글꼴은 --kit-site-brand-font로 */
  brand: ReactNode
  brandHref?: string
  links: SiteLink[]
  /** 어디서 언제 받는지 — 넓은 화면은 머리 안의 회색 칩, 폰은 머리 아래 한 줄 */
  pickup?: SitePickup
  /** 넓은 화면 오른쪽 끝의 글자 링크·버튼(전화번호·예약 확인). 폰에서는 숨는다 */
  end?: ReactNode
  /** 아이콘 단추를 더할 때 — <a className="kit-site-tool" href aria-label><svg/></a> */
  tools?: ReactNode
  /** 아이콘 다음, 머리의 맨 끝에 서는 채운 버튼(SiteHeroHeader action) */
  act?: ReactNode
  /** 넓은 화면의 사람 아이콘 */
  account?: { href: string; onClick?: () => void }
  cart?: { href: string; count?: number; onClick?: () => void }
  /** 방금 담은 것 — 장바구니 아래에 잠깐 선다(cart가 있어야 한다). 접히면 onAddedClose가 불리니 거기서 null로 되돌린다.
   * 이 prop을 쓰는 화면은 처음부터 null을 넘겨 둔다. 낭독 영역이 먼저 있어야 나중에 들어온 글을 읽는다 */
  added?: SiteAddedItem | null
  onAddedClose?: () => void
  /** 하위 화면 — 폰에서 뒤로 + 가운데 로고가 되고 픽업 줄과 전체 메뉴 단추가 빠진다 */
  back?: { href: string; label: string; onClick?: () => void }
  /** 전체 메뉴를 직접 띄울 때(서랍 등). 없으면 머리 아래로 링크 목록이 펼쳐진다 */
  onMenu?: () => void
  /** 머리 아래 선. 첫 화면이 색 면이나 공지 띠와 이어지면 끈다 */
  line?: boolean
  labels?: Partial<SiteHeaderLabels>
  className?: string
}

export const SiteHeader = ({ brand, brandHref = '/', links, pickup, end, tools, act, account, cart, added, onAddedClose, back, onMenu, line = true, labels, className }: SiteHeaderProps) => {
  const text = { ...HEADER_LABELS, ...labels }
  const rootRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const pickRef = useRef<HTMLButtonElement>(null)
  const timesRef = useRef<HTMLDivElement>(null)
  const cartRef = useRef<HTMLAnchorElement>(null)
  const dropId = useId()
  const timesId = useId()
  const timesTitleId = useId()
  const count = cart?.count ?? 0

  // 폰의 전체 메뉴와 픽업 시간 칸은 같은 자리로 펼쳐진다 — 한 번에 하나만 연다
  const { open, setOpen, show, onKeyDown } = useSiteDrop<'menu' | 'times'>({
    areaOf: (what) => (what === 'times' ? timesRef.current?.parentElement : rootRef.current),
    openerOf: (what) => (what === 'times' ? pickRef.current : toggleRef.current),
    onShow: onAddedClose,
    onIdleEscape: () => {
      if (!added) return
      onAddedClose?.()
      cartRef.current?.focus()
    },
  })

  useEffect(
    function 고른시간에초점두기() {
      if (open !== 'times') return
      const times = timesRef.current
      ;(times?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? times?.querySelector('button'))?.focus({ preventScroll: true })
    },
    [open],
  )

  const pickChip = pickup && (
    <>
      <Line size={18}>
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <circle cx="12" cy="10" r="3" />
      </Line>
      <span className="kit-site-pick-place">{pickup.place}</span> <span className="kit-site-pick-time">{pickup.time}</span>
    </>
  )

  const nav = links.map((link) => (
    <li key={link.href}>
      <a
        className="kit-site-nav-link"
        href={link.href}
        aria-current={link.current ? 'page' : undefined}
        onClick={() => {
          link.onClick?.()
          setOpen(null)
        }}
      >
        {link.label}
      </a>
    </li>
  ))

  return (
    <header ref={rootRef} className={cx('kit-site-head', className)} data-back={back ? '' : undefined} data-line={line ? undefined : 'none'} onKeyDown={onKeyDown}>
      <div className="kit-site-head-in">
        {back && (
          <a className="kit-site-tool kit-site-back" href={back.href} aria-label={back.label} onClick={back.onClick}>
            <Line>
              <path d="m15 18-6-6 6-6" />
            </Line>
          </a>
        )}
        <a className="kit-site-brand" href={brandHref}>
          {brand}
        </a>
        {links.length > 0 && (
          <nav className="kit-site-nav" aria-label={text.nav}>
            <ul>{nav}</ul>
          </nav>
        )}
        {pickup && (
          <div
            className="kit-site-pickup"
            onBlur={(event) => {
              // Tab으로 시간 칸을 지나가면 접는다 — 본문 위에 떠 있는 채로 남지 않게
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen((now) => (now === 'times' ? null : now))
            }}
          >
            {pickup.options || pickup.onClick ? (
              <button
                ref={pickRef}
                type="button"
                className="kit-site-pick"
                aria-expanded={pickup.options ? open === 'times' : undefined}
                aria-controls={pickup.options ? timesId : undefined}
                onClick={pickup.options ? () => show('times') : pickup.onClick}
              >
                {pickChip} <span className="kit-sr">{text.change}</span>
                <DownIcon />
              </button>
            ) : (
              <p className="kit-site-pick">{pickChip}</p>
            )}
            {pickup.options && (
              <div ref={timesRef} id={timesId} className="kit-site-times" role="group" aria-labelledby={timesTitleId} hidden={open !== 'times'}>
                <p id={timesTitleId}>{text.times}</p>
                <div className="kit-site-times-in">
                  {pickup.options.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={option.value === pickup.value}
                      onClick={() => {
                        pickup.onChange?.(option.value)
                        setOpen(null)
                        pickRef.current?.focus()
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {end && <div className="kit-site-end">{end}</div>}
        <div className="kit-site-tools">
          {tools}
          {account && (
            <a className="kit-site-tool kit-site-web" href={account.href} aria-label={text.account} onClick={account.onClick}>
              <Line>
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </Line>
            </a>
          )}
          {cart && (
            <a ref={cartRef} className="kit-site-tool kit-site-cart" href={cart.href} onClick={cart.onClick}>
              <SiteBagIcon />
              <span className="kit-sr">{text.cart(count)}</span>
              {count > 0 && (
                <span className="kit-site-badge" aria-hidden="true">
                  {count}
                </span>
              )}
            </a>
          )}
          {act}
          {!back && (
            <button ref={toggleRef} type="button" className="kit-site-tool kit-site-phone" aria-label={text.menu} aria-expanded={onMenu ? undefined : open === 'menu'} aria-controls={onMenu ? undefined : dropId} onClick={onMenu ?? (() => show('menu'))}>
              <Line>{open === 'menu' ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}</Line>
            </button>
          )}
        </div>
      </div>
      {!back && !onMenu && (
        <nav id={dropId} className="kit-site-drop" aria-label={text.menu} hidden={open !== 'menu'}>
          <ul>
            {nav}
            {account && (
              <li>
                <a
                  className="kit-site-nav-link"
                  href={account.href}
                  onClick={() => {
                    account.onClick?.()
                    setOpen(null)
                  }}
                >
                  {text.account}
                </a>
              </li>
            )}
          </ul>
        </nav>
      )}
      {cart && added !== undefined && (
        <SiteAdded item={added} link={{ label: text.viewCart, href: cart.href, onClick: cart.onClick }} onClose={onAddedClose} />
      )}
    </header>
  )
}

/* ================ 첫 화면 ================ */

type SiteHeroProps = {
  /** 폰 신청 바(SiteApplyBar)의 afterId가 가리킨다 */
  id?: string
  /** photo — 폭 전체 사진 위 글(그날의 메뉴 하나). panel — 색 면과 사진을 반씩(서비스 소개) */
  layout?: 'photo' | 'panel'
  photo: SitePhoto
  /** photo에서 굵은 줄 앞의 가는 줄 */
  titleLight?: ReactNode
  title: ReactNode
  lead?: ReactNode
  /** value — 버튼 안에서 세로선 뒤에 붙는 값. phoneLabel — 폰(photo)에서 제목 옆 글자 단추가 되는 짧은 말 */
  action?: SiteAction & { value?: ReactNode; phoneLabel?: ReactNode }
  /** panel에서 버튼 옆의 두 줄 — 값과 조건 */
  aside?: { strong: ReactNode; sub?: ReactNode }
  className?: string
}

export const SiteHero = ({ id, layout = 'photo', photo, titleLight, title, lead, action, aside, className }: SiteHeroProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-hero', className)} data-layout={layout} aria-labelledby={titleId}>
      <Picture photo={photo} eager />
      <div className="kit-site-hero-copy">
        <h1 id={titleId} className="kit-site-hero-title">
          {titleLight && <span className="kit-site-hero-light">{titleLight} </span>}
          <span>{title}</span>
        </h1>
        {lead && <p className="kit-site-hero-lead">{lead}</p>}
        {(action || aside) && (
          <div className="kit-site-hero-act">
            {action && (
              <Act action={action} className={cx('kit-button', 'kit-site-hero-button', layout === 'photo' && 'kit-site-web')}>
                <span>{action.label}</span>
                {action.value !== undefined && <span className="kit-site-hero-value"> {action.value}</span>}
              </Act>
            )}
            {action && layout === 'photo' && (
              <Act action={action} className="kit-site-more kit-site-phone">
                {action.phoneLabel ?? action.label}
                {action.href ? (
                  <Line size={18} width={2}>
                    <path d="m9 18 6-6-6-6" />
                  </Line>
                ) : (
                  <PlusIcon size={18} />
                )}
              </Act>
            )}
            {aside && (
              <p className="kit-site-hero-aside">
                <span className="kit-site-hero-aside-strong">{aside.strong}</span> {aside.sub && <span className="kit-site-hero-aside-sub">{aside.sub}</span>}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/* ================ 메뉴 — 글자 분류 탭 + 격자 ================ */

export type SiteMenuLabels = {
  add: (name: string) => string
  /** 분류를 고른 뒤 낭독하는 개수 */
  count: (count: number) => string
  original: string
  discount: string
}

const MENU_LABELS: SiteMenuLabels = { add: (name) => `${name} 담기`, count: (count) => `메뉴 ${count}개`, original: '정가', discount: '할인' }

const FoodIcon = () => (
  <Line size={28}>
    <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
    <path d="M7 2v20" />
    <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
  </Line>
)

/** 값 — 정가·할인율을 읽은 뒤 실제 값으로 끝나게 적고, 보이는 순서는 CSS가 정한다 */
export const SiteItemPrice = ({ item, labels }: { item: Pick<SiteMenuEntry, 'price' | 'originalPrice' | 'discount'>; labels?: Partial<SiteMenuLabels> }) => {
  const text = { ...MENU_LABELS, ...labels }
  return (
    <p className="kit-site-item-price">
      {item.originalPrice && (
        <s>
          <span className="kit-sr">{text.original} </span>
          {item.originalPrice}{' '}
        </s>
      )}
      {item.discount && (
        <em>
          {item.discount}
          <span className="kit-sr"> {text.discount} </span>
        </em>
      )}
      <span>{item.price}</span>
    </p>
  )
}

/** 담기 — 이름을 붙인 더하기 단추. 자리는 놓는 칸의 CSS가 정한다 */
export const SiteAddButton = ({ name, onClick, labels }: { name: string; onClick: () => void; labels?: Partial<SiteMenuLabels> }) => (
  <button type="button" className="kit-site-add" aria-label={{ ...MENU_LABELS, ...labels }.add(name)} onClick={onClick}>
    <PlusIcon />
  </button>
)

type SiteMenuItemProps = {
  item: SiteMenuEntry
  onAdd?: (item: SiteMenuEntry) => void
  /** 사진이 없는 칸의 선 아이콘. 기본은 식기 — 물건을 파는 곳이면 상자 */
  emptyIcon?: ReactNode
  labels?: Partial<SiteMenuLabels>
}

/** 격자 한 칸 */
export const SiteMenuItem = ({ item, onAdd, emptyIcon = <FoodIcon />, labels }: SiteMenuItemProps) => (
  <li className="kit-site-item" data-size={item.feature ? 'feature' : undefined} data-soldout={item.soldOut ? '' : undefined}>
    <div className="kit-site-item-pic">
      <div className="kit-site-item-shot">{item.photo ? <Picture photo={item.photo} /> : <span className="kit-site-item-none">{emptyIcon}</span>}</div>
      {item.soldOut ? (
        <span className="kit-site-flag">{item.soldOut}</span>
      ) : (
        onAdd && <SiteAddButton name={item.name} labels={labels} onClick={() => onAdd(item)} />
      )}
    </div>
    <h3 className="kit-site-item-name">{item.href ? <a href={item.href}>{item.name}</a> : item.name}</h3>
    <SiteItemPrice item={item} labels={labels} />
    {item.feature && item.note && <p className="kit-site-item-note">{item.note}</p>}
  </li>
)

type SiteMenuProps = {
  id?: string
  /** 구역 이름 — 분류 탭이 제목처럼 크게 서므로 화면에는 숨기고 낭독만 한다 */
  title: string
  categories?: { id: string; label: string }[]
  allLabel?: string
  items: SiteMenuEntry[]
  /** 분류 줄 오른쪽의 한 줄(넓은 화면만) — "포장 주문은 20:00까지 받아요" */
  note?: ReactNode
  onAdd?: (item: SiteMenuEntry) => void
  /** 고른 분류를 밖에서 다룰 때(주소에 남기기). ''는 전체 */
  category?: string
  onCategoryChange?: (category: string) => void
  emptyIcon?: ReactNode
  labels?: Partial<SiteMenuLabels>
  className?: string
}

export const SiteMenu = ({ id, title, categories = [], allLabel = '전체', items, note, onAdd, category, onCategoryChange, emptyIcon, labels, className }: SiteMenuProps) => {
  const text = { ...MENU_LABELS, ...labels }
  const titleId = useId()
  const [own, setOwn] = useState('')
  const picked = category ?? own
  const shown = filterSiteMenu({ items, category: picked })
  const pick = (next: string) => {
    setOwn(next)
    onCategoryChange?.(next)
  }
  return (
    <section id={id} className={cx('kit-site-menu', className)} aria-labelledby={titleId}>
      <h2 id={titleId} className="kit-sr">
        {title}
      </h2>
      {(categories.length > 0 || note) && (
        <div className="kit-site-menu-head">
          {categories.length > 0 && (
            <div className="kit-site-cats" role="group" aria-labelledby={titleId}>
              {[{ id: '', label: allLabel }, ...categories].map((entry) => (
                <button key={entry.id} type="button" className="kit-site-cat" aria-pressed={picked === entry.id} onClick={() => pick(entry.id)}>
                  {entry.label}
                </button>
              ))}
            </div>
          )}
          {note && <p className="kit-site-menu-note kit-site-web">{note}</p>}
        </div>
      )}
      <p className="kit-sr" role="status">
        {text.count(shown.length)}
      </p>
      <ul className="kit-site-grid">
        {shown.map((item) => (
          <SiteMenuItem key={item.id} item={item} onAdd={onAdd} emptyIcon={emptyIcon} labels={labels} />
        ))}
      </ul>
    </section>
  )
}

/* ================ 사진과 글 ================ */

type SiteSplitProps = {
  id?: string
  photo: SitePhoto
  title?: ReactNode
  lead?: ReactNode
  /** 구성표(SiteParts)·라벨 값 표(SiteSpecs)·버튼 */
  children?: ReactNode
  /** 글이 왼쪽 */
  flip?: boolean
  /** 사진이 화면 끝까지 붙는다(넓은 화면은 1440까지) */
  bleed?: boolean
  /** narrow — 글 440, 사진이 주인공. wide — 글과 사진을 12칸 격자로 나누고 높이를 맞춘다 */
  copy?: 'narrow' | 'wide'
  /** 앞 구역과의 간격. far — 이야기가 바뀌는 자리(상품 목록 → 다른 서비스) */
  space?: 'near' | 'far'
  className?: string
}

export const SiteSplit = ({ id, photo, title, lead, children, flip = false, bleed = false, copy = 'narrow', space = 'near', className }: SiteSplitProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-split', className)} aria-labelledby={title ? titleId : undefined} data-flip={flip ? '' : undefined} data-bleed={bleed ? '' : undefined} data-copy={copy} data-space={space}>
      <Picture photo={photo} />
      <div className="kit-site-split-copy">
        {title && (
          <h2 id={titleId} className="kit-site-title">
            {title}
          </h2>
        )}
        {lead && <p className="kit-site-split-lead">{lead}</p>}
        {children}
      </div>
    </section>
  )
}

type SitePartsProps = {
  /** value — 양이나 값. detail — 이름 뒤(또는 아래)의 옅은 보조 */
  items: { name: ReactNode; value: ReactNode; detail?: ReactNode }[]
  /** parts — 높은 행의 구성표. set — 세트 이름·조건·값 한두 줄 */
  kind?: 'parts' | 'set'
  note?: ReactNode
  className?: string
}

/** 구성표 — 무엇이 얼마나 들어 있는지. 첫 줄 위만 진한 선, 나머지는 옅은 선이다 */
export const SiteParts = ({ items, kind = 'parts', note, className }: SitePartsProps) => (
  <>
    <dl className={cx('kit-site-parts', className)} data-kind={kind}>
      {items.map((item, index) => (
        <div key={index}>
          <dt>
            {item.name} {item.detail && <small>{item.detail}</small>}
          </dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
    {note && <p className="kit-site-parts-note">{note}</p>}
  </>
)

export type SiteFact = { label: ReactNode; value: ReactNode }

type SiteSpecsProps = {
  items: SiteFact[]
  /** 넓은 화면에서 글 열의 바닥에 붙인다 — 옆 사진의 아래 끝과 줄이 맞는다 */
  end?: boolean
  className?: string
}

/** 라벨과 값 — 삶는 시간·보관·알레르기 */
export const SiteSpecs = ({ items, end = false, className }: SiteSpecsProps) => (
  <dl className={cx('kit-site-specs', className)} data-end={end ? '' : undefined}>
    {items.map((item, index) => (
      <div key={index}>
        <dt>{item.label}</dt>
        <dd>{item.value}</dd>
      </div>
    ))}
  </dl>
)

type SiteFactsProps = { groups: { title: ReactNode; items: SiteFact[] }[]; className?: string }

/** 상세 아래의 두 열 — 재료 | 보관과 조리 */
export const SiteFacts = ({ groups, className }: SiteFactsProps) => (
  <div className={cx('kit-site-facts', className)}>
    {groups.map((group, index) => (
      <section key={index}>
        <h2 className="kit-site-subtitle">{group.title}</h2>
        <SiteSpecs items={group.items} />
      </section>
    ))}
  </div>
)

export type SiteFigure = { photo: SitePhoto; name: ReactNode; note?: ReactNode; href?: string }

const Figure = ({ item, className }: { item: SiteFigure; className?: string }) => (
  <figure className={cx('kit-site-figure', className)}>
    <Picture photo={item.photo} />
    <figcaption>
      <h3 className="kit-site-figure-name">{item.href ? <a href={item.href}>{item.name}</a> : item.name}</h3>
      {item.note && <p className="kit-site-figure-note">{item.note}</p>}
    </figcaption>
  </figure>
)

type SiteTrioProps = {
  title: ReactNode
  /** 제목과 같은 줄 오른쪽 끝의 한 문장 */
  lead?: ReactNode
  /** 셋 — 첫 항목이 화면 왼쪽 끝까지 붙는 큰 사진 */
  items: SiteFigure[]
  className?: string
}

/** 사진 셋 — 같은 카드 셋을 늘어놓지 않고 하나를 크게 세운다 */
export const SiteTrio = ({ title, lead, items: [main, ...side], className }: SiteTrioProps) => {
  const titleId = useId()
  return (
    <section className={cx('kit-site-trio', className)} aria-labelledby={titleId}>
      <div className="kit-site-trio-head">
        <h2 id={titleId} className="kit-site-title" data-size="story">
          {title}
        </h2>
        {lead && <p>{lead}</p>}
      </div>
      {main && <Figure item={main} className="kit-site-trio-main" />}
      {side.length > 0 && (
        <div className="kit-site-trio-side">
          {side.map((item, index) => (
            <Figure key={index} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}

type SiteBandProps = {
  photo: SitePhoto
  title: ReactNode
  lead?: ReactNode
  /** 사진 위 글자색 — 글이 놓이는 왼쪽 위가 밝으면 dark(기본), 어두우면 light. 폰은 글이 사진 아래라 늘 본문색 */
  ink?: 'dark' | 'light'
  /** 띠 아래에 이어지는 것 — 요일 줄(SiteWeek) */
  children?: ReactNode
  className?: string
}

/** 폭 전체 사진 띠 — 만드는 장면 하나와 두 줄 이야기 */
export const SiteBand = ({ photo, title, lead, ink = 'dark', children, className }: SiteBandProps) => {
  const titleId = useId()
  return (
    <section className={cx('kit-site-band', className)} data-ink={ink} aria-labelledby={titleId}>
      <div className="kit-site-band-in">
        <Picture photo={photo} />
        <div className="kit-site-band-copy">
          <h2 id={titleId} className="kit-site-title" data-size="story">
            {title}
          </h2>
          {lead && <p>{lead}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

type SiteWeekProps = {
  days: SiteDay[]
  /** 받는 날의 id. 마감은 lead일 전으로 셈한다 */
  arrive: string[]
  lead?: number
  /** 마감인 날의 설명 — "저녁 8시까지 신청" */
  cutLabel: ReactNode
  comeLabel: ReactNode
  /** 목록의 이름 — "신청과 도착 요일" */
  label: string
  className?: string
}

/** 요일 줄 — 이레를 다 늘어놓고 마감과 도착만 진하게. 폰은 그 날들만 두 열로 남는다 */
export const SiteWeek = ({ days, arrive, lead, cutLabel, comeLabel, label, className }: SiteWeekProps) => (
  <ol className={cx('kit-site-week', className)} aria-label={label}>
    {weekMarks({ days, arrive, lead }).map((day) => (
      <li key={day.id} data-cut={day.cut ? '' : undefined} data-come={day.come ? '' : undefined}>
        <span className="kit-site-week-day">{day.label}</span>
        {day.cut && <span className="kit-site-week-note"> {cutLabel}</span>}
        {day.come && <span className="kit-site-week-note"> {comeLabel}</span>}
      </li>
    ))}
  </ol>
)

type SiteStoreProps = {
  id?: string
  title: ReactNode
  photo?: SitePhoto
  /** 세 개까지 — 주소·영업 시간·별실 */
  facts: (SiteFact & { note?: ReactNode })[]
  /** 밑줄 글자 링크 — "오시는 길" */
  link?: SiteAction
  action?: SiteAction
  className?: string
}

/** 매장 정보 — 메뉴 격자와 같은 네 열. 첫 열은 사진, 나머지 셋은 정보다 */
export const SiteStore = ({ id, title, photo, facts, link, action, className }: SiteStoreProps) => {
  const titleId = useId()
  return (
    <section id={id} className={cx('kit-site-store', className)} aria-labelledby={titleId}>
      {photo && <Picture photo={photo} />}
      <h2 id={titleId} className="kit-site-subtitle">
        {title}
      </h2>
      <dl className="kit-site-info">
        {facts.map((fact, index) => (
          <div key={index}>
            <dt>{fact.label}</dt>
            <dd>
              {fact.value} {fact.note && <small>{fact.note}</small>}
            </dd>
          </div>
        ))}
      </dl>
      {(link || action) && (
        <div className="kit-site-store-acts">
          {link && <Act action={link} className="kit-site-link" />}
          {action && <Act action={action} className="kit-button" />}
        </div>
      )}
    </section>
  )
}

/* ================ 고르는 칸 ================ */

export type SiteChoiceOption = {
  value: string
  label: ReactNode
  /** row — 오른쪽 끝의 보조("850g, +1,500원"). stack — 둘째 줄의 값("14,900원"). photo — 이름 아래 한 마디("6분") */
  detail?: ReactNode
  /** stack의 셋째 줄 — "1인분에 7,450원" */
  note?: ReactNode
  /** photo — 칸 위의 사진. alt는 "" (이름이 바로 아래에 있다) */
  photo?: SitePhoto
  /** 합계에 더할 금액(useSiteOrder) */
  price?: number
  disabled?: boolean
}

type SiteChoicesProps = {
  legend: ReactNode
  /** 폼 제출 값의 키 */
  name: string
  options: SiteChoiceOption[]
  value: string
  onChange: (value: string) => void
  /** row — 이름과 보조가 한 줄. stack — 이름·값·단가 세 줄. photo — 사진 + 이름 + 체크. center — 짧은 말 가운데 */
  kind?: 'row' | 'stack' | 'photo' | 'center'
  /** 열 수. 기본 2, photo는 3 */
  columns?: number
  className?: string
}

/** 하나 고르는 칸 — 실제 라디오. 고른 칸은 채우지 않고 진한 테두리 2px와 굵은 이름으로 표시한다 */
export const SiteChoices = ({ legend, name, options, value, onChange, kind = 'row', columns, className }: SiteChoicesProps) => (
  <fieldset className={cx('kit-site-choices', className)} data-kind={kind} style={columns ? ({ '--kit-site-choice-columns': columns } as CSSProperties) : undefined}>
    <legend className="kit-site-legend">{legend}</legend>
    <div className="kit-site-choices-in">
      {options.map((option) => (
        <label key={option.value} className="kit-site-choice">
          <input type="radio" name={name} value={option.value} checked={option.value === value} disabled={option.disabled} onChange={() => onChange(option.value)} />
          <span className="kit-site-choice-box">
            {option.photo && <Picture photo={option.photo} />}
            <span className="kit-site-choice-name">{option.label}</span> {option.detail && <span className="kit-site-choice-detail">{option.detail}</span>}{' '}
            {option.note && <span className="kit-site-choice-note">{option.note}</span>}
            {kind === 'photo' && (
              <span className="kit-site-choice-check">
                <CheckIcon />
              </span>
            )}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
)

type SiteExtrasProps = {
  legend: ReactNode
  /** 제목 줄 오른쪽 끝 — "고르지 않아도 돼요" */
  hint?: ReactNode
  /** price는 형식을 맞춘 글자 — "+2,000원" */
  options: { value: string; label: ReactNode; price?: ReactNode; disabled?: boolean }[]
  values: string[]
  onChange: (values: string[]) => void
  name?: string
  className?: string
}

/** 여러 개 고르는 행 — 상세 부품의 체크 행(CheckList)을 구매 열의 밀도로 */
export const SiteExtras = ({ legend, hint, options, values, onChange, name, className }: SiteExtrasProps) => {
  const legendId = useId()
  return (
    <div className={cx('kit-site-extras', className)}>
      <p className="kit-site-legend">
        <span id={legendId}>{legend}</span>
        {hint && <small>{hint}</small>}
      </p>
      <CheckList options={options} values={values} onChange={onChange} labelledBy={legendId} name={name} />
    </div>
  )
}

type OrderGroup = { name: string; options: SiteChoiceOption[] }

/** 고른 값·추가·수량과 합계를 한곳에 — 합계는 저장하지 않고 고른 값에서 늘 새로 셈한다.
 * 받은 groups·extras는 화면 밖의 상수로 둔다 */
export const useSiteOrder = ({ price = 0, groups, extras = [], defaultExtras = [], defaults = {} }: { price?: number; groups: OrderGroup[]; extras?: { value: string; price?: number }[]; defaultExtras?: string[]; defaults?: Record<string, string> }) => {
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(groups.map(({ name, options }) => [name, defaults[name] ?? (options.find((option) => !option.disabled) ?? options[0])?.value ?? ''])),
  )
  const [added, setExtras] = useState(defaultExtras)
  const [quantity, setQuantity] = useState(1)
  const amounts = [
    ...groups.map(({ name, options }) => options.find((option) => option.value === picked[name])?.price),
    ...extras.filter((extra) => added.includes(extra.value)).map((extra) => extra.price),
  ]
  return {
    picked,
    extras: added,
    setExtras,
    quantity,
    setQuantity,
    total: siteOrderTotal({ price, added: amounts, quantity }),
    /** <SiteChoices legend="면 양" {...order.choice('size')} /> */
    choice: (name: string) => ({
      name,
      options: groups.find((group) => group.name === name)?.options ?? [],
      value: picked[name] ?? '',
      onChange: (value: string) => setPicked((now) => ({ ...now, [name]: value })),
    }),
  }
}

/* ================ 상세 — 사진 묶음 | 구매 열 ================ */

type SiteGalleryProps = {
  photos: SitePhoto[]
  /** 묶음의 이름 */
  label?: string
  position?: (at: { index: number; count: number }) => string
  className?: string
}

/** 큰 한 장 + 작은 두 장. 폰은 한 장씩 옆으로 넘기고 오른쪽 아래에 "1 / 3" */
export const SiteGallery = ({ photos, label = '사진', position = ({ index, count }) => `${index} / ${count}`, className }: SiteGalleryProps) => {
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(1)
  const [scrolls, setScrolls] = useState(false)

  // 옆으로 넘어갈 때만 Tab이 서게 한다 — 넓은 화면의 사진 묶음은 스크롤되지 않아 멈출 까닭이 없다
  useEffect(function 넘길수있는지보기() {
    const track = trackRef.current
    if (!track || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setScrolls(track.scrollWidth > track.clientWidth + 1))
    observer.observe(track)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={cx('kit-site-gallery', className)} role="group" aria-label={label}>
      <div
        ref={trackRef}
        className="kit-site-gallery-track"
        tabIndex={scrolls ? 0 : undefined}
        role={scrolls ? 'group' : undefined}
        aria-label={scrolls ? label : undefined}
        onScroll={({ currentTarget }) => setIndex(galleryIndex({ offset: Math.abs(currentTarget.scrollLeft), width: currentTarget.clientWidth, count: photos.length }))}
      >
        {photos.map((photo, at) => (
          <Picture key={photo.src} photo={photo} eager={at < 3} />
        ))}
      </div>
      {photos.length > 1 && <span className="kit-site-gallery-count">{position({ index, count: photos.length })}</span>}
    </div>
  )
}

type SiteProductProps = { gallery: ReactNode; children: ReactNode; className?: string }

/** 상세의 틀 — 사진 묶음 | 머리 아래 붙어 있는 구매 열 */
export const SiteProduct = ({ gallery, children, className }: SiteProductProps) => (
  <div className={cx('kit-site-product', className)}>
    {gallery}
    {children}
  </div>
)

type SiteBuyProps = {
  /** 폰 바(SitePhoneBar)의 form이 가리킨다 */
  id?: string
  /** 이름 위의 분류(넓은 화면만) */
  category?: ReactNode
  name: ReactNode
  lead?: ReactNode
  price: ReactNode
  /** 고르는 칸들(SiteChoices·SiteExtras) */
  children?: ReactNode
  /** 수량(quantity-stepper 패턴) */
  stepper?: ReactNode
  /** 폰에서 수량 앞에 서는 말 */
  quantityLabel?: ReactNode
  /** 버튼 안에 행동과 합계 — 폰에서는 이 버튼 대신 SitePhoneBar를 화면 아래에 둔다 */
  submit: { label: ReactNode; total: ReactNode; disabled?: boolean }
  note?: ReactNode
  onSubmit?: () => void
  className?: string
}

export const SiteBuy = ({ id, category, name, lead, price, children, stepper, quantityLabel = '수량', submit, note, onSubmit, className }: SiteBuyProps) => (
  <form id={id} className={cx('kit-site-buy', className)} onSubmit={submitTo(onSubmit)}>
    {category && <p className="kit-site-buy-category">{category}</p>}
    <h1 className="kit-site-buy-name">{name}</h1>
    {lead && <p className="kit-site-buy-lead">{lead}</p>}
    <p className="kit-site-buy-price">{price}</p>
    {children}
    <div className="kit-site-buy-go">
      {stepper && (
        <>
          <span className="kit-site-buy-count kit-site-phone" aria-hidden="true">
            {quantityLabel}
          </span>
          {stepper}
        </>
      )}
      <button type="submit" className="kit-button kit-site-buy-button" disabled={submit.disabled}>
        <span>{submit.label}</span> <span>{submit.total}</span>
      </button>
    </div>
    {note && <p className="kit-site-buy-note">{note}</p>}
  </form>
)

type SitePhoneBarProps = {
  label: ReactNode
  total?: ReactNode
  /** 이동이면 주소("장바구니 보기"), 폼 제출이면 그 폼의 id, 둘 다 아니면 onClick */
  href?: string
  form?: string
  onClick?: () => void
  disabled?: boolean
  /** 낭독기의 영역 이름 — 바는 본문(main) 밖에 선다 */
  regionLabel?: string
  className?: string
}

/** 폰의 하단 고정 바 — 화면 틀의 마지막 자식으로 둔다. 넓은 화면에서는 사라진다 */
export const SitePhoneBar = ({ label, total, href, form, onClick, disabled, regionLabel = '주문', className }: SitePhoneBarProps) => {
  const inside = (
    <>
      <span>{label}</span>
      {total !== undefined && <span className="kit-actionbar-total"> {total}</span>}
    </>
  )
  return (
    <div className={cx('kit-actionbar', 'kit-site-phonebar', className)} role="region" aria-label={regionLabel} data-align={total === undefined ? 'center' : undefined}>
      {href ? (
        <a className="kit-button" href={href} onClick={onClick}>
          {inside}
        </a>
      ) : (
        <button type={form ? 'submit' : 'button'} form={form} className="kit-button" onClick={onClick} disabled={disabled}>
          {inside}
        </button>
      )}
    </div>
  )
}

/* ================ 신청 ================ */

type SiteApplyProps = {
  /** 신청 바와 첫 화면 버튼이 데려오는 자리 */
  id?: string
  /** 고른 것의 사진 — 고를 때마다 바꿔 준다 */
  photo: SitePhoto
  title: ReactNode
  price: ReactNode
  /** 값과 같은 줄 오른쪽 끝 — "주 1회 배송" */
  cadence?: ReactNode
  children?: ReactNode
  /** 버튼 위 확인 줄 — 첫 배송·배송비 */
  facts?: SiteFact[]
  submitLabel: ReactNode
  disabled?: boolean
  /** 신청이 끝난 뒤 버튼 자리에 서는 말 — 무엇이 끝났는지, 다음에 무슨 일이 있는지, 어디서 바꾸는지. 회색으로 잠긴 버튼은 고장으로 보인다 */
  done?: { title: ReactNode; body?: ReactNode; link?: SiteAction }
  onSubmit?: () => void
  className?: string
  /** 위 구역과의 간격 — { '--kit-site-space': '112px', '--kit-site-space-phone': '80px' } */
  style?: CSSProperties & Partial<Record<`--${string}`, string | number>>
}

export const SiteApply = ({ id, photo, title, price, cadence, children, facts, submitLabel, disabled, done, onSubmit, className, style }: SiteApplyProps) => {
  const titleId = useId()
  const doneTitleId = useId()
  const doneBodyId = useId()
  const doneRef = useRef<HTMLDivElement>(null)
  const isDone = Boolean(done)
  const wasDone = useRef(isDone)

  useEffect(
    function 끝난말로초점옮기기() {
      // 누른 버튼이 사라져 초점이 갈 곳을 잃는다. 처음부터 끝난 채로 열린 화면에서는 뺏지 않는다
      if (isDone && !wasDone.current) doneRef.current?.focus({ preventScroll: true })
      wasDone.current = isDone
    },
    [isDone],
  )

  return (
    <section id={id} className={cx('kit-site-apply', className)} aria-labelledby={titleId} tabIndex={-1} style={style}>
      <Picture photo={photo} />
      <form className="kit-site-apply-form" onSubmit={submitTo(onSubmit)}>
        <h2 id={titleId} className="kit-site-title">
          {title}
        </h2>
        <p className="kit-site-apply-price">
          <span>{price}</span> {cadence && <small>{cadence}</small>}
        </p>
        {children}
        {facts && (
          <dl className="kit-site-apply-facts">
            {facts.map((fact, index) => (
              <div key={index}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {done ? (
          <div ref={doneRef} className="kit-site-apply-done" role="group" aria-labelledby={doneTitleId} aria-describedby={done.body ? doneBodyId : undefined} tabIndex={-1}>
            <Line width={2}>
              <path d="M20 6 9 17l-5-5" />
            </Line>
            <p id={doneTitleId}>{done.title}</p> {done.body && <p id={doneBodyId}>{done.body}</p>}
            {done.link && <Act action={done.link} className="kit-site-link" />}
          </div>
        ) : (
          <button type="submit" className="kit-button" disabled={disabled}>
            {submitLabel}
          </button>
        )}
      </form>
    </section>
  )
}

/** 바가 붙어 있는 스크롤 칸의 위아래 끝. 창이 스크롤되면 창이다.
 * overflow-x만 hidden인 바깥 칸도 overflow-y가 auto로 계산된다 — 실제로 넘치는 칸만 스크롤 칸으로 본다 */
const viewEdges = (element: HTMLElement): SiteEdges => {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent.getBoundingClientRect()
  }
  return { top: 0, bottom: window.innerHeight }
}

type SiteApplyBarProps = {
  /** 이 요소(첫 화면)를 지나면 나온다 */
  afterId: string
  /** 이 요소(신청 칸)가 보이면 사라진다. 버튼의 기본 동작도 여기로 데려가는 것이다 */
  untilId: string
  strong: ReactNode
  sub?: ReactNode
  action: SiteAction
  /** 방금 담은 것 — 폰은 머리 아래 알림(SiteHeader added) 대신 이 바가 말한다. message("닭칼국수를 담았어요")를 잠깐 보인 뒤 sub로 돌아오고, null이 될 때까지 바가 서 있다.
   * 머리에 넘기는 added와 같은 값에 message만 더해 넘긴다. 쓰는 화면은 처음부터 null을 넘긴다 */
  added?: { key: string | number; message: ReactNode } | null
  /** 낭독기의 영역 이름 */
  regionLabel?: string
  className?: string
}

/** 담은 이름이 바에 서 있는 시간 */
const SAID_FOR = 1500

/** 폰의 신청 바 — 화면 틀의 마지막 자식으로 둔다. 숨은 동안에는 Tab도 서지 않는다 */
export const SiteApplyBar = ({ afterId, untilId, strong, sub, action, added, regionLabel = '신청', className }: SiteApplyBarProps) => {
  const barRef = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  const [said, setSaid] = useState<string | number | null>(null)
  const addedKey = added?.key ?? null
  const saying = added && said !== added.key

  useEffect(
    function 담은이름을잠깐보이기() {
      if (addedKey === null) return
      const timer = setTimeout(() => setSaid(addedKey), SAID_FOR)
      return () => clearTimeout(timer)
    },
    [addedKey],
  )

  useEffect(
    function 첫화면과신청칸사이인지보기() {
      const read = () => {
        const hero = document.getElementById(afterId)
        const apply = document.getElementById(untilId)
        if (!barRef.current || !hero || !apply) return
        setOn(applyBarVisible({ hero: hero.getBoundingClientRect(), apply: apply.getBoundingClientRect(), view: viewEdges(barRef.current) }))
      }
      read()
      // 안쪽 스크롤 칸의 scroll은 위로 번지지 않는다 — 내려오는 길(capture)에서 듣는다
      document.addEventListener('scroll', read, { capture: true, passive: true })
      window.addEventListener('resize', read)
      return () => {
        document.removeEventListener('scroll', read, { capture: true })
        window.removeEventListener('resize', read)
      }
    },
    [afterId, untilId],
  )

  const goToApply = () => {
    const target = document.getElementById(untilId)
    target?.scrollIntoView()
    // 누른 버튼은 곧 숨는다 — 초점을 신청 칸으로 옮겨 Tab이 거기서 이어지게
    target?.focus({ preventScroll: true })
  }

  return (
    <div ref={barRef} className={cx('kit-site-bar', className)} data-on={on || added ? '' : undefined} data-says={added !== undefined ? '' : undefined}>
      <div className="kit-site-bar-in" role="region" aria-label={regionLabel}>
        <p>
          <span className="kit-site-bar-strong">{strong}</span>{' '}
          {/* 담은 이름, 이어서 개수 — 바뀔 때마다 읽힌다. 낭독 영역은 담기 전부터 있어야 한다 */}
          {added !== undefined ? <small role="status">{saying ? added?.message : sub}</small> : sub && <small>{sub}</small>}
        </p>
        <Act action={{ ...action, onClick: action.onClick ?? (action.href ? undefined : goToApply) }} className="kit-button" />
      </div>
    </div>
  )
}

/* ================ 안내 · 질문 · 바닥글 ================ */

type SiteNotesProps = { title: ReactNode; items: { title: ReactNode; body: ReactNode }[]; className?: string }

/** 왼쪽 제목 | 오른쪽 두 열 — 건너뛰기와 해지처럼 신청 전에 걸리는 것 */
export const SiteNotes = ({ title, items, className }: SiteNotesProps) => {
  const titleId = useId()
  return (
    <section className={cx('kit-site-ruled', className)} aria-labelledby={titleId}>
      <h2 id={titleId} className="kit-site-title">
        {title}
      </h2>
      <dl className="kit-site-notes">
        {items.map((item, index) => (
          <div key={index}>
            <dt>{item.title}</dt>
            <dd>{item.body}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

type SiteFaqProps = { title: ReactNode; items: { question: ReactNode; answer: ReactNode }[]; className?: string }

/** 접는 질문 — details라 스크립트 없이 열리고, 브라우저의 쪽 안 찾기가 닫힌 답까지 찾는다 */
export const SiteFaq = ({ title, items, className }: SiteFaqProps) => {
  const titleId = useId()
  return (
    <section className={cx('kit-site-ruled', className)} data-space="near" aria-labelledby={titleId}>
      <h2 id={titleId} className="kit-site-title">
        {title}
      </h2>
      <div className="kit-site-faq">
        {items.map((item, index) => (
          <details key={index}>
            <summary>
              {item.question}
              <DownIcon size={22} width={1.6} />
            </summary>
            <div className="kit-site-faq-answer">{item.answer}</div>
          </details>
        ))}
      </div>
    </section>
  )
}

type SiteFooterProps = {
  brand: ReactNode
  brandHref?: string
  /** 보이는 번호 그대로 — tel: 주소는 숫자만 뽑아 만든다 */
  phone?: string
  note?: ReactNode
  columns?: { title: string; links: SiteLink[] }[]
  /** 상호·대표·사업자등록번호·주소 */
  legal?: ReactNode
  policies?: { label: ReactNode; href: string; /** 개인정보처리방침은 다른 약관보다 도드라져야 한다 */ strong?: boolean }[]
  policiesLabel?: string
  className?: string
}

export const SiteFooter = ({ brand, brandHref = '/', phone, note, columns = [], legal, policies = [], policiesLabel = '약관', className }: SiteFooterProps) => {
  const id = useId()
  return (
    <footer className={cx('kit-site-foot', className)}>
      <div className="kit-site-foot-in">
        <div className="kit-site-foot-brand">
          <a className="kit-site-brand" href={brandHref}>
            {brand}
          </a>
          {phone && (
            <a className="kit-site-tel" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
              {phone}
            </a>
          )}
          {note && <p className="kit-site-foot-note">{note}</p>}
        </div>
        {columns.map((column, index) => (
          <div key={column.title}>
            <h3 id={`${id}-${index}`} className="kit-site-foot-title">
              {column.title}
            </h3>
            <ul aria-labelledby={`${id}-${index}`}>
              {column.links.map((link, at) => (
                <li key={at}>
                  <a className="kit-site-foot-link" href={link.href} aria-current={link.current ? 'page' : undefined} onClick={link.onClick}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {(legal || policies.length > 0) && (
        <div className="kit-site-legal">
          {legal && <p>{legal}</p>}
          {policies.length > 0 && (
            <nav aria-label={policiesLabel}>
              {policies.map((policy, index) => (
                <a key={index} href={policy.href} data-strong={policy.strong ? '' : undefined}>
                  {policy.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      )}
    </footer>
  )
}
