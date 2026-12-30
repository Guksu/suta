import { useEffect, useId, useRef, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import { SiteAdded, SiteBagIcon, SitePicture, useSiteDrop, type SiteAddedItem, type SiteLink, type SitePhoto } from './ScreenKitSite'
import { SiteEndFooter } from './ScreenKitSiteSections'
import './screen-kit-shop-head.css'

/** 가게의 머리와 바닥글 — 상품이 많은 가게가 모두 같은 머리(왼쪽 이름 · 회색 검색칸 · 가방)와 회색 네 칸 바닥글로 서지 않게.
 *  - ShopHead look="centre": 갈래 | 이름 | 찾기 · 장바구니. 찾는 칸은 눌러야 열린다 → find에 ShopFindWords
 *  - ShopHead look="finder": 창의 위 끝에 걸린 큰 이름과 두 층. 찾는 칸이 늘 서 있다 → find에 ShopFinder
 *  - ShopFoot look="name" | "cloth"
 *  셋째 머리 'bar'는 SiteHeader, 여러 칸 바닥글은 SiteFooter다. 무엇을 고를지는 scripts/identity.mjs --items --by가 정한다.
 *  마크업과 공개 변수는 screen-kit-shop-head.css 머리 주석에 있다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

export type ShopLogo = {
  /** 가게 이름 — 낭독되고, 그림이 없으면 글자로 선다 */
  name: string
  /** 그린 글자 — viewBox가 글자에 꼭 맞고 색이 currentColor인 <svg>. 폭·높이 속성은 빼고 준다 */
  art?: ReactNode
  href?: string
}

const Logo = ({ logo: { name, art, href = '/' }, className }: { logo: ShopLogo; className?: string }) => (
  <a className={cx('kit-shop-logo', className)} href={href}>
    {art ? (
      <>
        <span className="kit-shop-logo-art" aria-hidden="true">
          {art}
        </span>
        <span className="kit-sr">{name}</span>
      </>
    ) : (
      <span className="kit-shop-logo-name">{name}</span>
    )}
  </a>
)

const Glyph = ({ d }: { d: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={d} />
  </svg>
)
const LENS = 'm21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z'
const CROSS = 'M18 6 6 18M6 6l12 12'
const BARS = 'M4 6h16M4 12h16M4 18h16'

/* ================ 머리 ================ */

export type ShopHeadLabels = {
  /** 갈래 줄의 이름(낭독) */
  nav: string
  /** centre의 찾는 칸을 여는 단추 */
  find: string
  close: string
  /** finder의 폰 메뉴 단추. 접힌 갈래의 낭독 이름에도 붙는다 — "상품 갈래 메뉴" */
  menu: string
  cart: string
  /** 담은 수 뒤에 붙는 낭독 글자 — "장바구니 2" + "개" */
  cartUnit: (count: number) => string
  viewCart: string
}

const HEAD_LABELS: ShopHeadLabels = { nav: '상품 갈래', find: '찾기', close: '닫기', menu: '메뉴', cart: '장바구니', cartUnit: () => '개', viewCart: '장바구니 보기' }

type ShopHeadProps = {
  look: 'centre' | 'finder'
  logo: ShopLogo
  links: SiteLink[]
  /** centre는 <ShopFindWords>, finder는 <ShopFinder> */
  find: ReactNode
  /** 찾기·장바구니·메뉴를 글자로 쓰나 아이콘으로 쓰나 */
  tools?: 'word' | 'icon'
  cart?: { href: string; count?: number; onClick?: () => void }
  /** 방금 담은 것 — SiteHeader의 added와 같다. 쓰는 화면은 처음부터 null을 넘겨 둔다 */
  added?: SiteAddedItem | null
  onAddedClose?: () => void
  labels?: Partial<ShopHeadLabels>
  className?: string
}

/** 화면 틀(.kit-screen)의 바로 아래에 둔다 — 담은 알림이 틀을 따라 붙어 내려간다 */
export const ShopHead = ({ look, logo, links, find, tools = 'word', cart, added, onAddedClose, labels, className }: ShopHeadProps) => {
  const text = { ...HEAD_LABELS, ...labels }
  // 폭에 따라 한쪽만 보이지만 두 nav가 같은 이름이면 낭독기의 목록에서 구별되지 않는다
  const panelName = `${text.nav} ${text.menu}`
  const centre = look === 'centre'
  const icon = tools === 'icon'
  const rootRef = useRef<HTMLElement>(null)
  const openerRef = useRef<HTMLButtonElement>(null)
  const cartRef = useRef<HTMLAnchorElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const dropId = useId()
  const count = cart?.count ?? 0
  const { open, setOpen, show, onKeyDown } = useSiteDrop<'drop'>({
    areaOf: () => rootRef.current,
    openerOf: () => openerRef.current,
    onShow: onAddedClose,
    onIdleEscape: () => {
      if (!added) return
      onAddedClose?.()
      cartRef.current?.focus()
    },
  })

  useEffect(
    function 찾는칸에초점두기() {
      if (open) panelRef.current?.querySelector<HTMLElement>('input')?.focus({ preventScroll: true })
    },
    [open],
  )

  // 찾은 것으로 가면 칸도 접는다 — 같은 쪽 안에서 옮겨도 본문을 가리지 않게
  const onPanelClick = (event: MouseEvent) => {
    if ((event.target as Element).closest('a')) setOpen(null)
  }

  const items = links.map((link) => (
    <li key={link.href}>
      <a className="kit-shop-link" href={link.href} aria-current={link.current ? 'page' : undefined} onClick={link.onClick}>
        {link.label}
      </a>
    </li>
  ))

  const opener = (centre || links.length > 0) && (
    <button ref={openerRef} type="button" className={cx('kit-shop-tool', centre ? 'kit-shop-find-open' : 'kit-shop-menu-open')} aria-expanded={open !== null} aria-controls={dropId} onClick={() => show('drop')}>
      {icon ? (
        <>
          <Glyph d={open ? CROSS : centre ? LENS : BARS} />
          <span className="kit-sr">{centre ? text.find : text.menu}</span>
        </>
      ) : open ? (
        <>
          <span className="kit-sr">{centre ? text.find : text.menu} </span>
          {text.close}
        </>
      ) : centre ? (
        text.find
      ) : (
        text.menu
      )}
    </button>
  )

  const bag = cart && (
    <a ref={cartRef} className="kit-shop-tool kit-shop-cart" href={cart.href} onClick={cart.onClick}>
      {icon ? (
        <>
          <SiteBagIcon />
          <span className="kit-sr">
            {text.cart} {count}
            {text.cartUnit(count)}
          </span>
          {count > 0 && (
            <span className="kit-site-badge" aria-hidden="true">
              {count}
            </span>
          )}
        </>
      ) : (
        <span>
          {text.cart} {count}
          <span className="kit-sr">{text.cartUnit(count)}</span>
        </span>
      )}
    </a>
  )

  return (
    <>
      <header ref={rootRef} className={cx('kit-shop-head', className)} data-look={look} data-tools={tools} onKeyDown={onKeyDown}>
        <Logo logo={logo} />
        {links.length > 0 && (
          <nav className="kit-shop-nav" aria-label={text.nav}>
            <ul>{items}</ul>
          </nav>
        )}
        <div className="kit-shop-tools">
          {centre && opener}
          {bag}
          {!centre && opener}
        </div>
        {centre ? (
          <div ref={panelRef} id={dropId} className="kit-shop-panel" hidden={!open} onClick={onPanelClick}>
            {find}
            {links.length > 0 && (
              <nav className="kit-shop-panel-nav" aria-label={panelName}>
                <ul>{items}</ul>
              </nav>
            )}
          </div>
        ) : (
          <>
            {find}
            <nav id={dropId} className="kit-shop-panel" aria-label={panelName} hidden={!open} onClick={onPanelClick}>
              <ul>{items}</ul>
            </nav>
          </>
        )}
      </header>
      {cart && added !== undefined && (
        <div className="kit-shop-notice" onKeyDown={onKeyDown}>
          <SiteAdded item={added} link={{ label: text.viewCart, href: cart.href, onClick: cart.onClick }} onClose={onAddedClose} />
        </div>
      )}
    </>
  )
}

/* ================ 찾는 칸 ================ */

export type ShopHit = { name: ReactNode; /** 이름 아래의 값 — "지름 32cm" */ note?: ReactNode; href: string; onClick?: () => void }

type ShopFindWordsProps = {
  /** 칸 위의 말 — 무엇으로 찾는지("이름이나 지름") */
  label: string
  placeholder?: string
  name?: string
  value: string
  onChange: (value: string) => void
  /** 지금 낱말에 맞는 것 — 고르고 세는 일은 쓰는 쪽이 한다 */
  hits?: ShopHit[]
  /** 맞는 것이 없을 때의 한 문장 */
  none?: ReactNode
  /** Enter — 비우면 첫 결과로 간다 */
  onSubmit?: () => void
}

/** centre의 찾는 칸 — 큰 글자 한 줄과 바로 아래의 결과 */
export const ShopFindWords = ({ label, placeholder, name = 'q', value, onChange, hits = [], none, onSubmit }: ShopFindWordsProps) => {
  const id = useId()
  const listRef = useRef<HTMLUListElement>(null)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (onSubmit) onSubmit()
    else listRef.current?.querySelector('a')?.click()
  }
  return (
    <form className="kit-shop-words" role="search" aria-labelledby={id} onSubmit={submit}>
      <label id={id} htmlFor={`${id}-in`}>
        {label}
      </label>
      <input id={`${id}-in`} type="search" name={name} value={value} placeholder={placeholder} autoComplete="off" enterKeyHint="search" onChange={(event) => onChange(event.target.value)} />
      <ul ref={listRef} className="kit-shop-hits">
        {hits.map((hit) => (
          <li key={hit.href}>
            <a href={hit.href} onClick={hit.onClick}>
              <span>{hit.name}</span> {hit.note && <small>{hit.note}</small>}
            </a>
          </li>
        ))}
      </ul>
      <p role="status" className="kit-shop-none">
        {value.trim() !== '' && hits.length === 0 && none}
      </p>
    </form>
  )
}

export type ShopField = { name: string; label: string; options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }

type ShopFinderProps = {
  /** 고르는 칸 0~3 — 그 가게에서 손님이 실제로 거르는 값만(지름·굵기·브랜드) */
  fields?: ShopField[]
  words: { label: string; placeholder?: string; name?: string; value: string; onChange: (value: string) => void }
  /** 폼의 이름(낭독) */
  label?: string
  submit?: ReactNode
  /** 비우면 단추와 Enter는 아무 데도 가지 않는다 — 고르는 대로 목록이 바뀌는 쪽 */
  onSubmit?: () => void
}

/** finder의 아래층 — 상자 없이 밑줄만 있는 칸들 */
export const ShopFinder = ({ fields = [], words, label = '상품 찾기', submit = '찾기', onSubmit }: ShopFinderProps) => (
  <form
    className="kit-shop-finder"
    role="search"
    aria-label={label}
    data-fields={fields.length}
    onSubmit={(event) => {
      event.preventDefault()
      onSubmit?.()
    }}
  >
    {fields.map((field) => (
      <label key={field.name} className="kit-shop-field">
        <span>{field.label}</span>
        <select name={field.name} value={field.value} onChange={(event) => field.onChange(event.target.value)}>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" focusable="false">
          <path d="m1 1.5 5 5 5-5" />
        </svg>
      </label>
    ))}
    <label className="kit-shop-field" data-words="">
      <span>{words.label}</span>
      <input type="search" name={words.name ?? 'q'} value={words.value} placeholder={words.placeholder} autoComplete="off" enterKeyHint="search" onChange={(event) => words.onChange(event.target.value)} />
    </label>
    <button type="submit" className="kit-shop-go">
      {submit}
    </button>
  </form>
)

/* ================ 바닥글 ================ */

type ShopFootProps = {
  logo: ShopLogo
  /** name은 두세 문장(받는 곳·보내는 때), cloth는 큰 말 한 줄. 줄은 \n으로 */
  say: ReactNode
  phone?: string
  /** 전화 링크 묶음의 이름(낭독) — 그림 없이 선 name에서만 쓴다 */
  phoneLabel?: string
  /** 상호·대표·사업자등록번호·주소 */
  legal: ReactNode
  policies: { label: ReactNode; href: string; /** 개인정보처리방침은 다른 약관보다 도드라져야 한다 */ strong?: boolean; onClick?: () => void }[]
  policiesLabel?: string
  className?: string
} & ({ look: 'name'; photo?: undefined } | { look: 'cloth'; /** 파는 것을 가까이 찍은 사진 — 무늬처럼 깔린다 */ photo: SitePhoto })

const lined = (text: ReactNode): ReactNode =>
  typeof text === 'string'
    ? text.split('\n').map((line, index) => (
        <span key={index}>
          {index > 0 && <br />}
          {line}
        </span>
      ))
    : text

export const ShopFoot = ({ look, logo, say, phone, phoneLabel = '전화', photo, legal, policies, policiesLabel = '약관', className }: ShopFootProps) => {
  const call = phone && { label: phone, href: `tel:${phone.replace(/\D/g, '')}` }
  // 폭을 채우는 글자 이름은 이미 있는 바닥글이 한다 — 획의 폭을 재는 일을 또 만들지 않는다. 색 면은 걷고 그린 이름일 때와 같은 바탕에 세운다
  if (look === 'name' && !logo.art) {
    const plain = { '--kit-site-name-font': 'var(--kit-site-brand-font, inherit)', '--kit-site-panel': 'var(--kit-shop-ground, transparent)', '--kit-site-on-panel': 'var(--color-text, #181818)' } as const
    return <SiteEndFooter className={className} name={logo.name} href={logo.href} say={say} links={call ? [call] : []} linksLabel={phoneLabel} legal={legal} policies={policies} policiesLabel={policiesLabel} style={plain} />
  }
  const company = <p className="kit-shop-foot-legal">{legal}</p>
  const rules = (
    <nav aria-label={policiesLabel}>
      <ul className="kit-shop-foot-links">
        {policies.map((policy) => (
          <li key={policy.href}>
            <a href={policy.href} data-strong={policy.strong ? '' : undefined} onClick={policy.onClick}>
              {policy.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
  const tel = call && (
    <a className="kit-shop-foot-tel" href={call.href}>
      {call.label}
    </a>
  )
  if (look === 'cloth') {
    return (
      <footer className={cx('kit-shop-foot', className)} data-look="cloth">
        {photo && <SitePicture photo={photo} />}
        <Logo logo={logo} />
        <div className="kit-shop-foot-main">
          <p className="kit-shop-foot-say">{lined(say)}</p>
          {tel}
        </div>
        {rules}
        {company}
      </footer>
    )
  }
  return (
    <footer className={cx('kit-shop-foot', className)} data-look="name">
      <div className="kit-shop-foot-main">
        <div>
          <p className="kit-shop-foot-say">{lined(say)}</p>
          {tel}
        </div>
        <div>
          {company}
          {rules}
        </div>
      </div>
      <Logo logo={logo} />
    </footer>
  )
}
