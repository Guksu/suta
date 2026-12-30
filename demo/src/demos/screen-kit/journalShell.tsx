import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { SiteFooter, SiteHeader } from '@skills/screen-kit/assets/ScreenKitSite'
import { defineCopy, useDemoLang } from '../../demoLang'
import { PATH as SHOP_PATH, POLICIES, SCREEN_AT, SHOP } from './siteData'
import './journal-demo.css'

/* 「면 삶는 동안」 — 성수 국수집이 달마다 내는 읽을거리. 매체 홈과 기사, 별책의 세 화면이 함께 쓰는 틀이다.
 *
 * 사실: 면 삶는 시간이 잔치국수 3분, 칼국수 6분, 손만두 8분이다. 손님은 주문하고 그동안 앉아 있다.
 * 그래서 이달의 차례가 8 : 6 : 3 폭의 세 단이 되고, 대표 글은 손만두가 쪄지는 8분 동안 읽는 길이다.
 *
 * 가게 화면(siteShell)과 손버릇을 가른다 — 여백 56, 가운데 이름, 네모 버튼 대신 밑줄 글자. 글꼴과 색은 journal-demo.css. */

export type JournalScreenId = 'journal' | 'story' | 'bowl'

export const JOURNAL_PATH = {
  home: '/journal',
  backs: '/journal#backs',
  wheat: '/journal/2026-12/wheat',
  bowl: '/journal/one-bowl',
} as const

const JOURNAL_AT: Record<string, JournalScreenId | undefined> = { [JOURNAL_PATH.home]: 'journal', [JOURNAL_PATH.wheat]: 'story', [JOURNAL_PATH.bowl]: 'bowl' }

/** 삶는 시간(분) — 차례의 단과 라벨이 모두 이 값을 쓴다 */
export const BOIL = { feast: 3, knife: 6, dumplings: 8 }

const COPY = defineCopy({
  ko: {
    brand: '면 삶는 동안',
    date: '2026년 12월',
    links: { now: '이번 호', backs: '지난 호', bowl: '별책, 한 그릇', shop: '국수집' },
    nav: (screen: string) => `${screen} 주 메뉴`,
    menu: (screen: string) => `${screen} 전체 메뉴`,
    policies: (screen: string) => `${screen} 약관`,
    note: '성수 국수집이 달마다 내는 읽을거리예요. 가게 식탁마다 한 부씩 놓여 있어요.',
    foot: { read: '읽을거리', shop: '가게', menu: '메뉴', rooms: '별실 예약', directions: '오시는 길' },
  },
  en: {
    brand: 'While It Boils',
    date: 'December 2026',
    links: { now: 'This issue', backs: 'Past issues', bowl: 'Special: One Bowl', shop: 'The shop' },
    nav: (screen: string) => `${screen}: main menu`,
    menu: (screen: string) => `${screen}: all pages`,
    policies: (screen: string) => `${screen}: terms`,
    note: 'A monthly read from Seongsu Noodle House. There is a copy on every table.',
    foot: { read: 'Read', shop: 'The shop', menu: 'Menu', rooms: 'Private rooms', directions: 'Directions' },
  },
})

/** 주소를 데모 안의 자리로 옮긴다 — 두 화면과 가게 화면 다섯은 그 틀로, 데모에 없는 글은 제자리에 있다 */
const goTo = ({ from, href }: { from: HTMLElement; href: string }) => {
  const [path, id] = href.split('#')
  const screen = JOURNAL_AT[path] ?? SCREEN_AT[path]
  const root = screen && document.querySelector<HTMLElement>(`[data-screen="${screen}"] > .kit-screen`)
  if (!root) return
  root.closest('.skd-frame')?.scrollTo({ top: 0 })
  const spot = id ? root.querySelector<HTMLElement>(`[id="${id}"]`) : null
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ;(spot ?? root.closest('figure'))?.scrollIntoView({ block: 'start', behavior: spot && root === from && !calm ? 'smooth' : 'auto' })
  ;(spot?.querySelector<HTMLElement>('a[href]') ?? root).focus({ preventScroll: true })
}

type JournalShellProps = {
  /** 화면 이름 — 한 쪽에 화면이 여럿이라 낭독기의 메뉴 이름이 겹치지 않게 앞에 붙인다 */
  name: string
  /** 메뉴 줄에서 지금 있는 곳 — 기사는 이번 호 안에 있지만 그 쪽은 아니다 */
  home?: boolean
  /** 별책은 머리가 표지 안에 있다 */
  head?: boolean
  /** 기사 — 큰 제목이 바로 아래에 서므로 매체 이름은 왼쪽에 작게 물러난다 */
  story?: boolean
  /** 바닥글의 만든 이 — 없으면 매체 소개 */
  makers?: string
  children: ReactNode
}

export const JournalShell = ({ name, home = false, head = true, story = false, makers, children }: JournalShellProps) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(function 안내글꼴받기() {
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
    <div
      ref={rootRef}
      className={story ? 'kit-screen skd-journal skd-journal-story' : 'kit-screen skd-journal'}
      data-media-head={story ? undefined : 'center'}
      tabIndex={-1}
      style={{ '--kit-site-brand-size': story ? '26px' : lang === 'en' ? '38px' : '36px' } as CSSProperties}
      onClick={follow}
      onAuxClick={follow}
    >
      {head && (
        <SiteHeader
          brand={
            <>
              {t.brand}
              {!story && <span className="kit-media-date">{t.date}</span>}
            </>
          }
          brandHref={JOURNAL_PATH.home}
          line={false}
          links={[
            { label: t.links.now, href: JOURNAL_PATH.home, current: home },
            { label: t.links.backs, href: JOURNAL_PATH.backs },
            { label: t.links.shop, href: SHOP_PATH.store },
          ]}
          labels={{ nav: t.nav(name), menu: t.menu(name) }}
        />
      )}
      {/* 실제 화면에서는 main이다 — 데모 쪽에는 셸의 main이 이미 하나 있다 */}
      <div>{children}</div>
      <SiteFooter
        brand={t.brand}
        brandHref={JOURNAL_PATH.home}
        note={makers ?? t.note}
        columns={[
          { title: t.foot.read, links: [{ label: t.links.now, href: JOURNAL_PATH.home }, { label: t.links.backs, href: JOURNAL_PATH.backs }, { label: t.links.bowl, href: JOURNAL_PATH.bowl }] },
          { title: t.foot.shop, links: [{ label: t.foot.menu, href: SHOP_PATH.store }, { label: t.foot.rooms, href: SHOP_PATH.room }, { label: t.foot.directions, href: SHOP_PATH.shop }] },
        ]}
        legal={
          <>
            {SHOP.name[lang]} · {SHOP.owner[lang]}
            <br />
            {SHOP.registration[lang]} · {SHOP.address[lang]}
          </>
        }
        policies={POLICIES.map((policy) => ({ ...policy, label: policy.label[lang] }))}
        policiesLabel={t.policies(name)}
      />
    </div>
  )
}
