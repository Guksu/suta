import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ShopFindWords, ShopFoot, ShopHead, type ShopLogo } from '@skills/screen-kit/assets/ScreenKitShopHead'
import type { SiteAddedItem } from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import { POLICIES, SHOP } from './siteData'
import { cm, WARE_KINDS, WARE_SHOP, WARE_USES, WARES, type WareKind } from './wareData'
import './ware-demo.css'

/* 국수대접의 두 화면(목록·상세)이 함께 쓰는 틀 — 머리·바닥글·장바구니·화면 사이 이동. 이 가게의 생각은 wareData.ts의 머리에 적혀 있다. */

export type WareScreenId = 'wares' | 'ware'
export type SiteFrame = 'phone' | 'wide'

const PATH = { list: '/bowls', cart: '/cart' } as const
export const wareHref = (id: string) => `${PATH.list}/${id}`
export const kindHref = (kind: WareKind) => `${PATH.list}#${kind}`
/** 목록에서 갈래가 선 구역 — 접시와 수저 받침은 한 줄에 놓였다 */
export const kindSection = (kind: WareKind) => `skd-wares-${kind === 'rest' ? 'plate' : kind}`

/* ---------------- 두 화면이 함께 쓰는 상태 ---------------- */

type WareShop = {
  /** 상세가 보여 주는 그릇 — 목록에서 누른 것 */
  picked: string
  /** 담은 것 — "huin", 골라서 산 것은 "gwiyal-2" */
  cart: string[]
  has: (id: string) => boolean
  added: SiteAddedItem | null
  /** 담거나, 이미 담았으면 뺀다. item을 주면 담았다는 알림이 머리 아래에 선다 */
  toggle: (line: { id: string; item?: Omit<SiteAddedItem, 'key'> }) => void
  closeAdded: () => void
  go: (link: { from: HTMLElement; href: string }) => void
}

const ShopContext = createContext<WareShop | null>(null)

export const useWareShop = () => {
  const shop = useContext(ShopContext)
  if (!shop) throw new Error('useWareShop은 WareShopProvider 안에서 쓴다')
  return shop
}

const screenRoot = (screen: WareScreenId) => document.querySelector<HTMLElement>(`[data-screen="${screen}"] .skd-wares`)

/** 화면의 맨 위나 그 안의 구역으로. 화면을 옮길 때는 초점도 따라간다 */
const moveTo = ({ root, section }: { root: HTMLElement | null; section?: string }) => {
  if (!root) return
  // 폰의 틀은 그 안에서, 넓은 틀은 창에서 스크롤된다 — 틀을 먼저 되감고 창을 맞춘다
  root.closest('.skd-frame')?.scrollTo({ top: 0 })
  const target = section ? document.getElementById(section) : root.closest('figure')
  target?.scrollIntoView({ block: 'start' })
  root.focus({ preventScroll: true })
}

export const WareShopProvider = ({ children }: { children: ReactNode }) => {
  const [picked, setPicked] = useState('gwiyal')
  const [cart, setCart] = useState<string[]>([])
  const [added, setAdded] = useState<SiteAddedItem | null>(null)

  const go = ({ from, href }: { from: HTMLElement; href: string }) => {
    const [path, hash] = href.split('#')
    if (path === PATH.list) {
      const kind = WARE_KINDS.find(({ id }) => id === hash)?.id
      return moveTo({ root: screenRoot('wares'), section: kind && kindSection(kind) })
    }
    const id = path.startsWith(`${PATH.list}/`) ? path.slice(PATH.list.length + 1) : ''
    if (!WARES.some((ware) => ware.id === id)) return // 이 데모에 없는 쪽(장바구니·약관)은 제자리에 있다
    if (id === picked && from === screenRoot('ware')) return moveTo({ root: from })
    // 다른 그릇이면 상세가 새로 그려진다 — 다 그린 뒤에 옮겨야 초점이 새 화면에 남는다
    flushSync(() => {
      setPicked(id)
      setAdded(null)
    })
    moveTo({ root: screenRoot('ware') })
  }

  const shop: WareShop = {
    picked,
    cart,
    has: (id) => cart.some((line) => line === id || line.startsWith(`${id}-`)),
    added,
    toggle: ({ id, item }) => {
      const kept = cart.filter((line) => line !== id && !line.startsWith(`${id}-`))
      const adding = kept.length === cart.length
      setCart(adding ? [...cart, id] : kept)
      setAdded(adding && item ? { ...item, key: `${id} ${cart.length}` } : null)
    },
    closeAdded: () => setAdded(null),
    go,
  }
  return <ShopContext value={shop}>{children}</ShopContext>
}

/* ---------------- 틀 ---------------- */

/** 요일과 시각, 사람 이름이 다른 줄로 갈라지지 않게 — 줄표(–) 뒤에서도 꺾이지 않는다 */
const unbroken = (text: string) => text.replaceAll(' ', '\u00a0').replaceAll('–', '\u2060–\u2060')

const COPY = defineCopy({
  ko: {
    nav: (screen: string) => `${screen} 그릇 갈래`,
    policies: (screen: string) => `${screen} 약관`,
    label: '그릇 이름이나 담을 음식',
    placeholder: '칼국수',
    none: (words: string) => `‘${words}’에 맞는 그릇이 없어요. 음식 이름으로도 찾을 수 있어요.`,
    say: '성수 국수집에서 쓰는 그릇을 파는 온라인 가게\n국수집 식탁에서 먼저 만져 보셔도 돼요. ' + unbroken(SHOP.hours.ko),
    head: {},
  },
  en: {
    nav: (screen: string) => `${screen}: kinds`,
    policies: (screen: string) => `${screen}: terms`,
    label: 'A bowl, or what goes in it',
    placeholder: 'Knife-cut noodles',
    none: (words: string) => `Nothing for “${words}”. Try the name of a dish.`,
    say: 'The bowls of Seongsu Noodle House, sold online\nHold one at our tables first. ' + unbroken(SHOP.hours.en),
    head: { find: 'Search', close: 'Close', menu: 'menu', cart: 'Bag', cartUnit: () => ' items', viewCart: 'View bag' },
  },
})

/** 가게 이름 — 끝 글자의 받침(영어는 U)이 국물이 담긴 대접이다 */
const MARK = {
  ko: (
    <svg viewBox="11 0 429 104" fill="none" stroke="currentColor" strokeWidth="12">
      <path d="M23 14H91V38M11 49H103M57 49V66M23 70H91V98" />
      <path d="M164 8C164 28 148 40 126 46M164 8C164 28 180 40 202 46M114 66H214M164 66V98" />
      <path d="M272 20H232V80H276M290 14V90M290 50H314M314 6V98" />
      <path d="M344 14H392M368 14C368 32 357 43 340 48M368 14C368 32 379 43 396 48M402 30H422M428 6V52" />
      <path d="M338 57H350C350 60 350.4 63 351.2 66H426.8C427.6 63 428 60 428 57H440C440 79 428 92 411 95V104H367V95C350 92 338 79 338 57Z" fill="currentColor" stroke="none" />
    </svg>
  ),
  en: (
    <svg viewBox="0 0 616 104" fill="none" stroke="currentColor" strokeWidth="12">
      <path d="M6 12H35C47 12 54 20 54 31S47 50 35 50H38C52 50 60 59 60 71S52 92 38 92H6ZM6 50H38" />
      <ellipse cx="121" cy="52" rx="38" ry="40" />
      <path d="M176 6L196 92L222 26L248 92L268 6" strokeMiterlimit="2" />
      <path d="M296 6V92H342M362 98V12H410M362 51H404" />
      <path d="M426 6H438V38H522V6H534C534 52 522 80 500 90V104H460V90C438 80 426 52 426 6Z" fill="currentColor" stroke="none" />
      <path d="M560 6V92H616" />
    </svg>
  ),
}

type WareShellProps = {
  /** 화면 이름 — 한 쪽에 화면이 여럿이라 낭독기의 메뉴 이름이 겹치지 않게 앞에 붙인다 */
  name: string
  /** 상세에서 보고 있는 갈래 */
  kind?: WareKind
  children: ReactNode
}

export const WareShell = ({ name, kind, children }: WareShellProps) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useWareShop()
  const rootRef = useRef<HTMLDivElement>(null)
  const [words, setWords] = useState('')
  const logo: ShopLogo = { name: WARE_SHOP.name[lang], art: MARK[lang], href: PATH.list }

  useEffect(function 가게글꼴받기() {
    if (document.fonts) void import('wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css')
  }, [])

  // 주소는 실제 사이트의 것이라 그대로 따라가면 데모 밖(없는 쪽)이다 — 새 탭으로 열려는 누름까지 여기서 받는다
  const follow = (event: MouseEvent) => {
    const link = (event.target as HTMLElement).closest('a[href]')
    if (!link || !rootRef.current?.contains(link)) return
    event.preventDefault()
    if (event.button === 0) shop.go({ from: rootRef.current, href: link.getAttribute('href') ?? '' })
  }

  const wanted = words.trim().toLowerCase()
  const dishes = WARE_USES.filter(({ label }) => label[lang].toLowerCase().includes(wanted)).map(({ id }) => id)
  const hits = wanted ? WARES.filter((ware) => ware.name[lang].toLowerCase().includes(wanted) || ware.uses.some((use) => dishes.includes(use))) : []

  return (
    <div ref={rootRef} className="kit-screen skd-wares" tabIndex={-1} onClick={follow} onAuxClick={follow}>
      <ShopHead
        look="centre"
        logo={logo}
        links={WARE_KINDS.map(({ id, label }) => ({ label: label[lang], href: kindHref(id), current: id === kind }))}
        find={<ShopFindWords label={t.label} placeholder={t.placeholder} value={words} onChange={setWords} hits={hits.map((ware) => ({ name: ware.name[lang], note: cm(ware.wide), href: wareHref(ware.id) }))} none={t.none(words.trim())} />}
        cart={{ href: PATH.cart, count: shop.cart.length }}
        added={kind ? shop.added : null}
        onAddedClose={shop.closeAdded}
        labels={{ ...t.head, nav: t.nav(name) }}
      />
      {/* 실제 화면에서는 main이다 — 데모 쪽에는 셸의 main이 이미 하나 있다 */}
      <div>{children}</div>
      <ShopFoot
        look="name"
        logo={logo}
        say={t.say}
        phone={SHOP.phone}
        legal={
          <>
            {SHOP.name[lang]} · {unbroken(SHOP.owner[lang])}
            <br />
            {SHOP.address[lang]}
            <span className="skd-wares-dot"> · </span>
            <span className="skd-wares-number">{SHOP.registration[lang]}</span>
          </>
        }
        policies={POLICIES.map((policy) => ({ ...policy, label: policy.label[lang] }))}
        policiesLabel={t.policies(name)}
      />
    </div>
  )
}
