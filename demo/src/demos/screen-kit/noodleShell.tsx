import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { CatalogSearch } from '@skills/screen-kit/assets/ScreenKitCatalog'
import { SiteFooter, SiteHeader, type SiteAddedItem } from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import { KINDS, NOODLE_SHOP, NOODLES, type KindFilter } from './noodleData'
import { POLICIES, price, SHOP } from './siteData'
import './noodle-demo.css'

/* 서른가락의 두 화면(목록·상세)이 함께 쓰는 틀 — 머리·바닥글·장바구니·화면 사이 이동. 이 가게의 생각은 noodleData.ts의 머리에 적혀 있다. */

export type NoodleScreenId = 'noodles' | 'noodle'
export type SiteFrame = 'phone' | 'wide'

const PATH = { list: '/noodles', cart: '/cart', taste: '/sets/taste', cook: '/how-to-cook', loft: '/loft', orders: '/orders', shipping: '/shipping', refund: '/refunds', bulk: '/bulk', origin: '/origins', allergy: '/allergens' } as const
export const noodleHref = (id: string) => `${PATH.list}/${id}`
export const kindHref = (kind: KindFilter) => (kind === 'all' ? PATH.list : `${PATH.list}?for=${kind}`)
export const TASTE_HREF = PATH.taste

/* ---------------- 두 화면이 함께 쓰는 상태 ---------------- */

type NoodleShop = {
  /** 상세가 보여 주는 면 — 목록에서 누른 것 */
  picked: string
  kind: KindFilter
  words: string
  search: (words: string) => void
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

/** 다른 화면의 맨 위로. 같은 화면이면 제자리다 — 갈래를 누를 때마다 위로 튀면 목록을 견줄 수 없다 */
const moveTo = ({ from, screen, top = false }: { from: HTMLElement; screen: NoodleScreenId; top?: boolean }) => {
  const root = document.querySelector<HTMLElement>(`[data-screen="${screen}"] .skd-noodles`)
  if (!root || (root === from && !top)) return
  root.closest('.skd-frame')?.scrollTo({ top: 0 })
  root.closest('figure')?.scrollIntoView({ block: 'start' })
  root.focus({ preventScroll: true })
}

export const NoodleShopProvider = ({ children }: { children: ReactNode }) => {
  const [picked, setPicked] = useState('jung')
  const [kind, setKind] = useState<KindFilter>('all')
  const [words, setWords] = useState('')
  const [cart, setCart] = useState(0)
  const [added, setAdded] = useState<SiteAddedItem | null>(null)

  const go = ({ from, href }: { from: HTMLElement; href: string }) => {
    const [path, query] = href.split('?')
    if (path === PATH.list) {
      const wanted = KINDS.find(({ id }) => query === `for=${id}`)?.id ?? 'all'
      setKind(wanted)
      setWords('')
      moveTo({ from, screen: 'noodles' })
      return
    }
    const id = path.startsWith(`${PATH.list}/`) ? path.slice(PATH.list.length + 1) : ''
    if (!NOODLES.some((noodle) => noodle.id === id)) return // 이 데모에 없는 쪽(장바구니·맛보기 묶음 등)은 제자리에 있다
    // 다른 면이면 상세가 새로 그려진다 — 다 그린 뒤에 옮겨야 초점이 새 화면에 남는다
    flushSync(() => {
      setPicked(id)
      setAdded(null)
    })
    moveTo({ from, screen: 'noodle', top: true })
  }

  const shop: NoodleShop = {
    picked,
    kind,
    words,
    search: (next) => {
      setKind('all')
      setWords(next.trim())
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
    menu: (screen: string) => `${screen} 전체 메뉴`,
    policies: (screen: string) => `${screen} 약관`,
    cart: (count: number) => (count > 0 ? `장바구니, 담은 면 ${count}개` : '장바구니'),
    viewCart: '장바구니 보기',
    links: { list: '면 서른 가지', taste: '맛보기 묶음', cook: '삶는 법', loft: '말리는 곳' },
    search: '면 이름이나 재료',
    searchLabel: (screen: string) => `${screen} 면 찾기`,
    note: (amount: string) => `성수 국수집이 반죽하고 말려요. ${amount}부터 배송비가 없어요.`,
    foot: { kinds: '먹는 법으로 고르기', order: '주문', shop: '가게' },
    orders: '주문 내역',
    shipping: '배송과 반품',
    refund: '취소와 환불',
    bulk: '식당에서 쓸 면',
    origin: '원산지',
    allergy: '알레르기 정보',
  },
  en: {
    nav: (screen: string) => `${screen}: main menu`,
    menu: (screen: string) => `${screen}: all pages`,
    policies: (screen: string) => `${screen}: terms`,
    cart: (count: number) => (count > 0 ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart'),
    viewCart: 'View cart',
    links: { list: 'All thirty', taste: 'Tasting set', cook: 'How to cook', loft: 'Drying loft' },
    search: 'Noodle or ingredient',
    searchLabel: (screen: string) => `${screen}: find a noodle`,
    note: (amount: string) => `Kneaded and dried by Seongsu Noodle House. Free shipping from ${amount}.`,
    foot: { kinds: 'Pick by how you eat', order: 'Orders', shop: 'The shop' },
    orders: 'My orders',
    shipping: 'Shipping and returns',
    refund: 'Refund policy',
    bulk: 'Noodles for restaurants',
    origin: 'Ingredient origins',
    allergy: 'Allergens',
  },
})

/** 가게 이름 — 첫 글자는 실면만큼 가늘고 끝 글자는 띠면만큼 굵다. 굵기로 고르는 가게라는 말을 로고가 한다.
 * 글자마다 나뉘어 있어 낭독은 이름 하나로 따로 준다 */
const Mark = ({ name }: { name: string }) => {
  const letters = [...name]
  return (
    <>
      <span className="skd-noodles-mark" aria-hidden="true">
        {letters.map((letter, index) => (
          <span key={index} style={{ fontWeight: Math.round(110 + (index / (letters.length - 1)) * 790) }}>
            {letter}
          </span>
        ))}
      </span>
      <span className="kit-sr">{name}</span>
    </>
  )
}

type NoodleShellProps = {
  /** 화면 이름 — 한 쪽에 화면이 여럿이라 낭독기의 메뉴 이름이 겹치지 않게 앞에 붙인다 */
  name: string
  /** 목록 쪽인가 */
  list?: boolean
  /** 하위 화면이면 폰의 머리에 뒤로가 선다 */
  back?: string
  /** 화면 틀의 마지막 자식(BuyBar) */
  bar?: ReactNode
  children: ReactNode
}

export const NoodleShell = ({ name, list = false, back, bar, children }: NoodleShellProps) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const shop = useNoodleShop()
  const rootRef = useRef<HTMLDivElement>(null)
  const brand = <Mark name={NOODLE_SHOP.name[lang]} />

  useEffect(function 가게글꼴받기() {
    if (document.fonts) void import('pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css')
  }, [])

  // 주소는 실제 사이트의 것이라 그대로 따라가면 데모 밖(없는 쪽)이다 — 새 탭으로 열려는 누름까지 여기서 받는다
  const follow = (event: MouseEvent) => {
    const link = (event.target as HTMLElement).closest('a[href]')
    if (!link || !rootRef.current?.contains(link)) return
    event.preventDefault()
    if (event.button === 0) shop.go({ from: rootRef.current, href: link.getAttribute('href') ?? '' })
  }

  const find = (words: string) => {
    shop.search(words)
    if (rootRef.current) moveTo({ from: rootRef.current, screen: 'noodles' })
  }
  // 갈래를 고르거나 지우면 찾기 칸도 비운다 — 칸에 남은 글과 목록이 어긋나지 않게(key)
  const field = { key: shop.words ? 'on' : 'off', placeholder: t.search, label: t.searchLabel(name), onSearch: find }

  return (
    <div ref={rootRef} className="kit-screen skd-noodles" tabIndex={-1} onClick={follow} onAuxClick={follow}>
      <SiteHeader
        brand={brand}
        brandHref={PATH.list}
        links={[
          { label: t.links.list, href: PATH.list, current: list },
          { label: t.links.taste, href: PATH.taste },
          { label: t.links.cook, href: PATH.cook },
          { label: t.links.loft, href: PATH.loft },
        ]}
        end={<CatalogSearch {...field} key={field.key} />}
        cart={{ href: PATH.cart, count: shop.cart }}
        added={list ? null : shop.added}
        onAddedClose={shop.closeAdded}
        back={back ? { href: PATH.list, label: back } : undefined}
        labels={{ nav: t.nav(name), menu: t.menu(name), cart: t.cart, viewCart: t.viewCart }}
      />
      {list && <CatalogSearch {...field} key={`row-${field.key}`} row />}
      {/* 실제 화면에서는 main이다 — 데모 쪽에는 셸의 main이 이미 하나 있다 */}
      <div>{children}</div>
      <SiteFooter
        brand={brand}
        brandHref={PATH.list}
        phone={NOODLE_SHOP.phone}
        note={t.note(price({ amount: NOODLE_SHOP.freeFrom, lang }))}
        columns={[
          { title: t.foot.kinds, links: KINDS.map(({ id, label }) => ({ label: label[lang], href: kindHref(id) })) },
          {
            title: t.foot.order,
            links: [
              { label: t.orders, href: PATH.orders },
              { label: t.shipping, href: PATH.shipping },
              { label: t.refund, href: PATH.refund },
              { label: t.bulk, href: PATH.bulk },
            ],
          },
          {
            title: t.foot.shop,
            links: [
              { label: t.links.loft, href: PATH.loft },
              { label: t.links.cook, href: PATH.cook },
              { label: t.origin, href: PATH.origin },
              { label: t.allergy, href: PATH.allergy },
            ],
          },
        ]}
        legal={
          <>
            {SHOP.name[lang]} · {SHOP.owner[lang]}
            <br />
            {SHOP.address[lang]}
          </>
        }
        policies={POLICIES.map((policy) => ({ ...policy, label: policy.label[lang] }))}
        policiesLabel={t.policies(name)}
      />
      {bar}
    </div>
  )
}
