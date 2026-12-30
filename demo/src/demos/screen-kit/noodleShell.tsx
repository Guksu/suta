import { createContext, useContext, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { SiteAddedItem } from '@skills/screen-kit/assets/ScreenKitSite'
import { ShopFinder, ShopFoot, ShopHead } from '@skills/screen-kit/assets/ScreenKitShopHead'
import { defineCopy, useDemoLang } from '../../demoLang'
import { noodlePhoto } from '../../shared/noodlePhotos'
import { BANDS, bandWords, KINDS, NOODLE_SHOP, NOODLES, type KindFilter } from './noodleData'
import { NoodleLogo } from './noodleLogo'
import { POLICIES, SHOP } from './siteData'
import './noodle-demo.css'

/* 서른가락의 두 화면(목록·상세)이 함께 쓰는 틀 — 머리·바닥글·장바구니·화면 사이 이동. 이 가게의 생각은 noodleData.ts의 머리에 적혀 있다. */

export type NoodleScreenId = 'noodles' | 'noodle'
export type SiteFrame = 'phone' | 'wide'

const PATH = { list: '/noodles', cart: '/cart', cook: '/how-to-cook', loft: '/loft', bulk: '/bulk', orders: '/orders', shipping: '/shipping', refund: '/refunds', origin: '/origins', allergy: '/allergens' } as const
const TASTE = `${PATH.list}#taste`
export const noodleHref = (id: string) => `${PATH.list}/${id}`

/* ---------------- 두 화면이 함께 쓰는 상태 ---------------- */

type Filter = { kind: KindFilter; band: number | null; words: string }
const ALL: Filter = { kind: 'all', band: null, words: '' }

type NoodleShop = {
  /** 상세가 보여 주는 면 — 목록에서 누른 것 */
  picked: string
  filter: Filter
  narrow: (next: Partial<Filter>) => void
  clear: () => void
  /** 고른 갈래만 남기고 목록의 첫 장면으로 */
  eat: (link: { from: HTMLElement; kind: KindFilter }) => void
  cart: number
  added: SiteAddedItem | null
  add: (line: { count: number; item: Omit<SiteAddedItem, 'key'> }) => void
  closeAdded: () => void
  go: (link: { from: HTMLElement; href: string }) => void
}

const ShopContext = createContext<NoodleShop | null>(null)

export const useNoodleShop = () => {
  const shop = useContext(ShopContext)
  if (!shop) throw new Error('useNoodleShop은 NoodleShopProvider 안에서 쓴다')
  return shop
}

const rootOf = (screen: NoodleScreenId) => document.querySelector<HTMLElement>(`[data-screen="${screen}"] .skd-noodles`)

/** 그 화면의 맨 위로(part가 있으면 그 구역으로) */
const moveTo = ({ screen, part }: { screen: NoodleScreenId; part?: string }) => {
  const root = rootOf(screen)
  if (!root) return
  const frame = root.closest('.skd-frame')
  const target = part ? root.querySelector<HTMLElement>(`[data-part="${part}"]`) : null
  frame?.scrollTo({ top: target ? target.getBoundingClientRect().top - root.getBoundingClientRect().top : 0 })
  root.closest('figure')?.scrollIntoView({ block: 'start' })
  ;(target ?? root).focus({ preventScroll: true })
}

export const NoodleShopProvider = ({ children }: { children: ReactNode }) => {
  const [picked, setPicked] = useState('jung')
  const [filter, setFilter] = useState<Filter>(ALL)
  const [cart, setCart] = useState(0)
  const [added, setAdded] = useState<SiteAddedItem | null>(null)

  const go = ({ from, href }: { from: HTMLElement; href: string }) => {
    const [path, part] = href.split('#')
    if (path === PATH.list) {
      if (!part) setFilter(ALL)
      moveTo({ screen: 'noodles', part })
      return
    }
    const id = path.startsWith(`${PATH.list}/`) ? path.slice(PATH.list.length + 1) : ''
    if (!NOODLES.some((noodle) => noodle.id === id)) return // 이 데모에 없는 쪽(장바구니·삶는 법 등)은 제자리에 있다
    // 다 그린 뒤에 옮겨야 초점이 새 화면에 남는다
    flushSync(() => {
      setPicked(id)
      setAdded(null)
    })
    const here = rootOf('noodle')
    // 상세 안에서 옆 굵기로 옮길 때는 제자리다 — 화살표를 이어서 누를 수 있게 초점도 그대로 둔다. 띠가 화면에서 벗어나 있을 때만 위로 올린다
    if (here === from) {
      const wrap = here.querySelector('.kit-wrap')
      const frame = here.closest<HTMLElement>('.skd-frame')
      // 폰 틀은 틀 안에서, 넓은 틀은 창에서 스크롤한다
      const view = frame && frame.scrollHeight > frame.clientHeight + 1 ? frame.getBoundingClientRect() : { top: 0, height: window.innerHeight }
      if (wrap && wrap.getBoundingClientRect().bottom < view.top + view.height * 0.5) wrap.scrollIntoView({ block: 'start' })
      // 끝에 닿으면 누른 화살표가 사라진다 — 초점까지 잃지 않게 남은 화살표로 옮긴다
      if (!here.contains(document.activeElement)) here.querySelector<HTMLElement>('.kit-wrap-steps a')?.focus({ preventScroll: true })
      return
    }
    moveTo({ screen: 'noodle' })
  }

  const shop: NoodleShop = {
    picked,
    filter,
    narrow: (next) => setFilter({ ...filter, ...next }),
    clear: () => setFilter(ALL),
    eat: ({ from, kind }) => {
      flushSync(() => setFilter({ ...ALL, kind }))
      moveTo({ screen: 'noodles' })
      from.querySelector<HTMLElement>('[data-part="title"]')?.focus({ preventScroll: true })
    },
    cart,
    added,
    add: ({ count, item }) => {
      setCart(cart + count)
      setAdded({ ...item, key: `${cart + count}` })
    },
    closeAdded: () => setAdded(null),
    go,
  }
  return <ShopContext value={shop}>{children}</ShopContext>
}

/* ---------------- 틀 ---------------- */

const COPY = defineCopy({
  ko: {
    nav: (screen: string) => `${screen} 주 메뉴`,
    policies: (screen: string) => `${screen} 약관`,
    find: (screen: string) => `${screen} 면 찾기`,
    head: { menu: '메뉴', cart: '장바구니', cartUnit: () => '개', viewCart: '장바구니 보기' },
    links: { taste: '맛보기 묶음', cook: '삶는 법', loft: '말리는 곳', bulk: '식당에서 쓸 면', orders: '주문 내역' },
    fields: { width: '굵기', kind: '먹는 법', words: '이름·재료', hint: '메밀', any: '모두', go: '찾기' },
    say: '성수 국수집이 반죽해서 말려요.\n새 면을 하나 만들면 하나를 빼요.',
    rules: { shipping: '배송과 반품', refund: '취소와 환불', origin: '원산지', allergy: '알레르기 정보' },
  },
  en: {
    nav: (screen: string) => `${screen}: main menu`,
    policies: (screen: string) => `${screen}: terms`,
    find: (screen: string) => `${screen}: find a noodle`,
    head: { menu: 'Menu', cart: 'Cart', cartUnit: () => ' items', viewCart: 'View cart' },
    links: { taste: 'Tasting set', cook: 'How to cook', loft: 'Drying loft', bulk: 'For restaurants', orders: 'My orders' },
    fields: { width: 'Width', kind: 'Eaten', words: 'Search', hint: 'Rice', any: 'Any', go: 'Find' },
    say: 'Dried in Seongsu.\nOne noodle in, one out.',
    rules: { shipping: 'Shipping and returns', refund: 'Refund policy', origin: 'Ingredient origins', allergy: 'Allergens' },
  },
})

type NoodleShellProps = {
  /** 화면 이름 — 한 쪽에 화면이 여럿이라 낭독기의 메뉴 이름이 겹치지 않게 앞에 붙인다 */
  name: string
  /** 목록 쪽인가 */
  list?: boolean
  /** 바닥글 묶음의 id — BuyBar가 여기서부터 숨는다 */
  endId?: string
  /** 화면 틀의 마지막 자식(BuyBar) */
  bar?: ReactNode
  children: ReactNode
}

export const NoodleShell = ({ name, list = false, endId, bar, children }: NoodleShellProps) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useNoodleShop()
  const rootRef = useRef<HTMLDivElement>(null)
  const logo = { name: NOODLE_SHOP.name[lang], art: <NoodleLogo lang={lang} />, href: PATH.list }
  const { kind, band, words } = shop.filter

  // 주소는 실제 사이트의 것이라 그대로 따라가면 데모 밖(없는 쪽)이다 — 새 탭으로 열려는 누름까지 여기서 받는다
  const follow = (event: MouseEvent) => {
    const link = (event.target as HTMLElement).closest('a[href]')
    if (!link || !rootRef.current?.contains(link)) return
    event.preventDefault()
    if (event.button === 0) shop.go({ from: rootRef.current, href: link.getAttribute('href') ?? '' })
  }

  return (
    <div ref={rootRef} className="kit-screen skd-noodles" tabIndex={-1} onClick={follow} onAuxClick={follow}>
      <ShopHead
        look="finder"
        logo={logo}
        links={[
          { label: t.links.taste, href: TASTE },
          { label: t.links.cook, href: PATH.cook },
          { label: t.links.loft, href: PATH.loft },
          { label: t.links.bulk, href: PATH.bulk },
          { label: t.links.orders, href: PATH.orders },
        ]}
        tools="word"
        cart={{ href: PATH.cart, count: shop.cart }}
        added={list ? null : shop.added}
        onAddedClose={shop.closeAdded}
        labels={{ nav: t.nav(name), ...t.head }}
        find={
          <ShopFinder
            label={t.find(name)}
            submit={t.fields.go}
            // 목록에서는 고르는 대로 걸러진다. 상세에서 찾으면 목록으로 간다
            onSubmit={() => moveTo({ screen: 'noodles', part: 'title' })}
            fields={[
              { name: 'width', label: t.fields.width, options: [{ value: '', label: t.fields.any }, ...BANDS.map((_, at) => ({ value: `${at}`, label: bandWords({ band: at, lang }) }))], value: band === null ? '' : `${band}`, onChange: (value) => shop.narrow({ band: value ? Number(value) : null }) },
              { name: 'for', label: t.fields.kind, options: [{ value: 'all', label: t.fields.any }, ...KINDS.map(({ id, label }) => ({ value: id, label: label[lang] }))], value: kind, onChange: (value) => shop.narrow({ kind: value as KindFilter }) },
            ]}
            words={{ label: t.fields.words, placeholder: t.fields.hint, value: words, onChange: (value) => shop.narrow({ words: value }) }}
          />
        }
      />
      {/* 실제 화면에서는 main이다 — 데모 쪽에는 셸의 main이 이미 하나 있다 */}
      <div>{children}</div>
      <div id={endId}>
        <ShopFoot
          look="cloth"
          logo={logo}
          say={t.say}
          phone={NOODLE_SHOP.phone}
          photo={{ ...noodlePhoto({ id: 'meokmul', view: 'full', lang, name: '' }), alt: '' }}
          legal={`${SHOP.name[lang]}, ${SHOP.owner[lang]}. ${SHOP.address[lang]}`}
          policies={[
            { label: t.rules.shipping, href: PATH.shipping },
            { label: t.rules.refund, href: PATH.refund },
            { label: t.rules.origin, href: PATH.origin },
            { label: t.rules.allergy, href: PATH.allergy },
            ...POLICIES.map((policy) => ({ ...policy, label: policy.label[lang] })),
          ]}
          policiesLabel={t.policies(name)}
        />
      </div>
      {bar}
    </div>
  )
}
