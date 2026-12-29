import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import {
  SiteApply,
  SiteApplyBar,
  SiteBand,
  SiteBuy,
  SiteChoices,
  SiteFacts,
  SiteFaq,
  SiteFooter,
  SiteGallery,
  SiteHeader,
  SiteHero,
  SiteMenu,
  SiteNotes,
  SiteNotice,
  SiteParts,
  SitePhoneBar,
  SiteProduct,
  SiteSplit,
  SiteStore,
  SiteTrio,
  SiteWeek,
  applyBarVisible,
  filterSiteMenu,
  galleryIndex,
  siteOrderTotal,
  useSiteOrder,
  weekMarks,
  type SiteMenuEntry,
} from '@skills/screen-kit/assets/ScreenKitSite'
import { auditAll } from '../../../skills/suta/scripts/auditAll'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const cssText = readFileSync(resolve(assetsDir, 'screen-kit-site.css'), 'utf8')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const photo = { src: 'kal.webp', alt: '' }
const won = (amount: number) => `${amount.toLocaleString('ko-KR')}원`

const ITEMS: SiteMenuEntry[] = [
  { id: 'bibim', name: '비빔국수', price: '7,200원', originalPrice: '9,000원', discount: '20%', category: 'cold', feature: true, note: '열무김치와 오이채를 올려요', photo },
  { id: 'kal', name: '닭칼국수', price: '9,000원', category: 'hot', href: '/kal', photo },
  { id: 'bajirak', name: '바지락칼국수', price: '9,500원', category: 'hot', photo },
  { id: 'janchi', name: '잔치국수', price: '7,000원', category: 'hot', photo },
  { id: 'mandu', name: '손만두 6개', price: '7,500원', category: 'side', photo },
  { id: 'dongchi', name: '냉국수', price: '8,500원', category: 'cold', photo },
  { id: 'haemul', name: '해물칼국수', price: '10,500원', category: 'hot', soldOut: '오늘은 다 팔렸어요', photo },
]

/* ---------------- 순수 로직 ---------------- */

describe('filterSiteMenu — 분류로 거르고 큰 칸의 자리를 정한다', () => {
  it('전체에서는 큰 칸 하나를 셋째 자리에 둔다 — 폰은 두 칸 뒤, 웹은 첫 줄 오른쪽이라 읽는 순서와 보이는 순서가 같다', () => {
    const list = filterSiteMenu({ items: ITEMS })
    expect(list.map((item) => item.id)).toEqual(['kal', 'bajirak', 'bibim', 'janchi', 'mandu', 'dongchi', 'haemul'])
    expect(list.filter((item) => item.feature).map((item) => item.id)).toEqual(['bibim'])
  })

  it('분류를 고르면 그 분류만 남고 큰 칸은 보통 칸이 된다', () => {
    const list = filterSiteMenu({ items: ITEMS, category: 'cold' })
    expect(list.map((item) => item.id)).toEqual(['bibim', 'dongchi'])
    expect(list.some((item) => item.feature)).toBe(false)
  })

  it('큰 칸 왼쪽을 채울 보통 칸이 네 개보다 적으면 큰 칸을 쓰지 않는다 — 빈 자리가 생긴다', () => {
    const list = filterSiteMenu({ items: ITEMS.slice(0, 4) })
    expect(list.some((item) => item.feature)).toBe(false)
    expect(list.map((item) => item.id)).toEqual(['bibim', 'kal', 'bajirak', 'janchi'])
  })

  it('큰 칸이 둘로 적혀 있어도 첫 하나만 크다', () => {
    const list = filterSiteMenu({ items: [...ITEMS, { ...ITEMS[1], id: 'second', feature: true }] })
    expect(list.filter((item) => item.feature).map((item) => item.id)).toEqual(['bibim'])
  })
})

describe('siteOrderTotal — 고른 값에 따른 합계', () => {
  it('(기본값 + 고른 값의 추가 금액) × 수량', () => {
    expect(siteOrderTotal({ price: 9000, added: [0, 1500, 2000], quantity: 2 })).toBe(25000)
  })

  it('추가 금액이 없는 선택은 0으로 센다', () => {
    expect(siteOrderTotal({ price: 9000, added: [undefined, 500] })).toBe(9500)
  })
})

describe('weekMarks — 받는 요일에서 마감 요일을 셈한다', () => {
  const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((id) => ({ id, label: id }))

  it('받는 날의 전날이 마감이다', () => {
    const marks = weekMarks({ days, arrive: ['tue', 'fri'] })
    expect(marks.filter((day) => day.cut).map((day) => day.id)).toEqual(['mon', 'thu'])
    expect(marks.filter((day) => day.come).map((day) => day.id)).toEqual(['tue', 'fri'])
  })

  it('한 주의 첫날에 받으면 마감은 지난주 마지막 날로 넘어간다', () => {
    expect(weekMarks({ days, arrive: ['mon'] }).filter((day) => day.cut).map((day) => day.id)).toEqual(['sun'])
  })

  it('이틀 전 마감, 이어진 날에 받으면 한 날이 마감이면서 도착이다', () => {
    const marks = weekMarks({ days, arrive: ['wed', 'fri'], lead: 2 })
    expect(marks.find((day) => day.id === 'wed')).toMatchObject({ cut: true, come: true })
    expect(marks.find((day) => day.id === 'mon')).toMatchObject({ cut: true, come: false })
  })
})

describe('applyBarVisible — 폰 신청 바가 보일 때', () => {
  const view = { top: 0, bottom: 844 }

  it('첫 화면의 버튼이 아직 보이면 숨는다', () => {
    expect(applyBarVisible({ hero: { top: 92, bottom: 800 }, apply: { top: 3000, bottom: 4000 }, view })).toBe(false)
  })

  it('첫 화면을 지나고 신청 칸이 아직 아래에 있으면 보인다', () => {
    expect(applyBarVisible({ hero: { top: -760, bottom: 40 }, apply: { top: 2200, bottom: 3200 }, view })).toBe(true)
  })

  it('신청 칸이 화면 아래 끝에 40 넘게 들어오면 숨는다', () => {
    expect(applyBarVisible({ hero: { top: -3000, bottom: -2200 }, apply: { top: 803, bottom: 1800 }, view })).toBe(false)
    expect(applyBarVisible({ hero: { top: -3000, bottom: -2200 }, apply: { top: 804, bottom: 1800 }, view })).toBe(true)
  })

  it('신청 칸을 지나 바닥까지 내려가도 숨은 채다', () => {
    expect(applyBarVisible({ hero: { top: -5000, bottom: -4200 }, apply: { top: -1500, bottom: -500 }, view })).toBe(false)
  })

  it('창이 아니라 안쪽 스크롤 칸의 끝을 본다', () => {
    const frame = { top: 200, bottom: 900 }
    expect(applyBarVisible({ hero: { top: -500, bottom: 240 }, apply: { top: 1500, bottom: 2400 }, view: frame })).toBe(true)
    expect(applyBarVisible({ hero: { top: -500, bottom: 300 }, apply: { top: 1500, bottom: 2400 }, view: frame })).toBe(false)
  })
})

describe('galleryIndex — 폰에서 넘긴 사진이 몇째인가', () => {
  it('반을 넘기면 다음 장이고 범위를 벗어나지 않는다', () => {
    expect(galleryIndex({ offset: 0, width: 390, count: 3 })).toBe(1)
    expect(galleryIndex({ offset: 200, width: 390, count: 3 })).toBe(2)
    expect(galleryIndex({ offset: 900, width: 390, count: 3 })).toBe(3)
    expect(galleryIndex({ offset: -40, width: 390, count: 3 })).toBe(1)
  })

  it('폭을 아직 모르면(그려지기 전) 첫 장이다', () => {
    expect(galleryIndex({ offset: 0, width: 0, count: 3 })).toBe(1)
  })
})

describe('useSiteOrder — 고른 값·추가·수량과 합계', () => {
  const groups = [
    { name: 'pack', options: [{ value: 'apart', label: '따로 담기' }, { value: 'mixed', label: '말아서 담기' }] },
    { name: 'size', options: [{ value: 'regular', label: '보통' }, { value: 'large', label: '곱빼기', price: 1500 }] },
  ]
  const extras = [{ value: 'chicken', price: 2000 }, { value: 'laver', price: 500 }]

  it('처음 값은 첫 선택지와 받은 추가이고, 바꿀 때마다 합계가 따라온다', () => {
    const { result } = renderHook(() => useSiteOrder({ price: 9000, groups, extras, defaultExtras: ['chicken'] }))
    expect(result.current.picked).toEqual({ pack: 'apart', size: 'regular' })
    expect(result.current.total).toBe(11000)
    act(() => result.current.choice('size').onChange('large'))
    expect(result.current.total).toBe(12500)
    act(() => result.current.setQuantity(2))
    act(() => result.current.setExtras(['laver']))
    expect(result.current.total).toBe(22000)
  })

  it('품절된 첫 선택지는 처음 값이 되지 않는다', () => {
    const { result } = renderHook(() =>
      useSiteOrder({ groups: [{ name: 'set', options: [{ value: 'two', label: '2인', price: 14900, disabled: true }, { value: 'four', label: '4인', price: 26900 }] }] }),
    )
    expect(result.current.picked.set).toBe('four')
    expect(result.current.total).toBe(26900)
  })
})

/* ---------------- 머리·바닥글 ---------------- */

describe('SiteHeader — 사이트 머리', () => {
  const links = [
    { label: '메뉴', href: '/', current: true },
    { label: '별실 예약', href: '/rooms' },
  ]

  it('로고·주 메뉴·픽업 칩·장바구니가 있고, 담은 수는 이름 안의 낱말이다', () => {
    render(<SiteHeader brand="성수 국수집" brandHref="/" links={links} pickup={{ place: '성수점', time: '오늘 12:40 픽업', onClick: () => {} }} account={{ href: '/me' }} cart={{ href: '/cart', count: 2 }} />)
    expect(screen.getByRole('link', { name: '성수 국수집' })).toHaveAttribute('href', '/')
    expect(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('link', { name: '메뉴' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: '성수점 오늘 12:40 픽업 바꾸기' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '장바구니, 담은 메뉴 2개' })).toHaveTextContent('2')
  })

  it('담은 것이 없으면 배지를 두지 않는다', () => {
    const { container } = render(<SiteHeader brand="성수 국수집" links={links} cart={{ href: '/cart', count: 0 }} />)
    expect(screen.getByRole('link', { name: '장바구니' })).toBeInTheDocument()
    expect(container.querySelector('.kit-site-badge')).toBeNull()
  })

  it('폰의 전체 메뉴 단추가 같은 링크를 펼치고, Esc로 닫히며 초점이 단추로 돌아온다', () => {
    render(<SiteHeader brand="성수 국수집" links={links} />)
    const toggle = screen.getByRole('button', { name: '전체 메뉴' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!
    expect(within(panel).getByRole('link', { name: '별실 예약' })).toHaveAttribute('href', '/rooms')
    within(panel).getByRole('link', { name: '메뉴' }).focus()
    fireEvent.keyDown(panel, { key: 'Escape' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })

  it('펼친 메뉴에서 링크를 고르면 닫힌다', () => {
    render(<SiteHeader brand="성수 국수집" links={links} />)
    const toggle = screen.getByRole('button', { name: '전체 메뉴' })
    fireEvent.click(toggle)
    fireEvent.click(within(document.getElementById(toggle.getAttribute('aria-controls')!)!).getByRole('link', { name: '별실 예약' }))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('내 주문으로 가도 펼친 메뉴가 닫힌다 — 같은 쪽에서 화면만 바뀌는 사이트에서 메뉴가 남지 않게', () => {
    const onClick = vi.fn()
    render(<SiteHeader brand="성수 국수집" links={links} account={{ href: '#me', onClick }} />)
    const toggle = screen.getByRole('button', { name: '전체 메뉴' })
    fireEvent.click(toggle)
    fireEvent.click(within(document.getElementById(toggle.getAttribute('aria-controls')!)!).getByRole('link', { name: '내 주문' }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('픽업 칩은 할 일이 없으면 누를 수 없는 글자다 — 꺾쇠를 달고 아무 일도 없으면 고장으로 보인다', () => {
    const { container } = render(<SiteHeader brand="성수 국수집" links={links} pickup={{ place: '성수점', time: '오늘 12:40 픽업' }} />)
    expect(screen.queryByRole('button', { name: /픽업/ })).toBeNull()
    expect(container.querySelector('.kit-site-pick')).toHaveTextContent('성수점 오늘 12:40 픽업')
    expect(container.querySelectorAll('.kit-site-pick > svg')).toHaveLength(1)
  })

  it('받을 시간을 주면 칩이 목록을 펼치고, 고르면 접히며 초점이 칩으로 돌아온다', () => {
    const onChange = vi.fn()
    const times = ['12:40', '13:00', '13:20'].map((value) => ({ value, label: value }))
    render(<SiteHeader brand="성수 국수집" links={links} pickup={{ place: '성수점', time: '오늘 12:40 픽업', options: times, value: '12:40', onChange }} />)
    const chip = screen.getByRole('button', { name: '성수점 오늘 12:40 픽업 바꾸기' })
    expect(chip).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-expanded', 'true')
    const list = screen.getByRole('group', { name: '받을 시간' })
    expect(within(list).getByRole('button', { name: '12:40' })).toHaveAttribute('aria-pressed', 'true')
    // 펼치면 지금 고른 시간에 선다 — 목록이 어디 있는지 다시 찾지 않게
    expect(within(list).getByRole('button', { name: '12:40' })).toHaveFocus()
    fireEvent.click(within(list).getByRole('button', { name: '13:20' }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith('13:20')
    expect(chip).toHaveAttribute('aria-expanded', 'false')
    expect(chip).toHaveFocus()

    fireEvent.click(chip)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(chip).toHaveAttribute('aria-expanded', 'false')
    expect(chip).toHaveFocus()

    fireEvent.click(chip)
    fireEvent.pointerDown(document.body)
    expect(chip).toHaveAttribute('aria-expanded', 'false')
  })

  it('하위 화면은 폰에서 뒤로 + 가운데 로고이고 전체 메뉴 단추가 없다', () => {
    const { container } = render(<SiteHeader brand="성수 국수집" links={links} back={{ href: '/', label: '메뉴로 돌아가기' }} />)
    expect(container.querySelector('.kit-site-head')).toHaveAttribute('data-back')
    expect(screen.getByRole('link', { name: '메뉴로 돌아가기' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('button', { name: '전체 메뉴' })).toBeNull()
  })

  it('낭독 문구를 다른 언어로 바꿀 수 있다', () => {
    render(<SiteHeader brand="Seongsu Noodles" links={[]} cart={{ href: '/cart', count: 1 }} pickup={{ place: 'Seongsu', time: 'Today 12:40', onClick: () => {} }} labels={{ nav: 'Main', menu: 'All pages', cart: (count) => (count > 0 ? `Bag, ${count} items` : 'Bag'), change: 'change' }} />)
    expect(screen.getByRole('button', { name: 'All pages' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Bag, 1 items' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Seongsu Today 12:40 change' })).toBeInTheDocument()
  })
})

describe('SiteHeader — 담았다는 알림', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const Header = ({ onClose, at = 1, on = true }: { onClose: () => void; at?: number; on?: boolean }) => (
    <SiteHeader brand="성수 국수집" links={[]} cart={{ href: '/cart', count: 2 }} added={on ? { key: at, name: '닭칼국수', detail: '2그릇을 담았어요', photo } : null} onAddedClose={onClose} />
  )

  it('장바구니 아래에 무엇을 담았는지와 장바구니로 가는 링크를 잠깐 보이고 스스로 접힌다', () => {
    const onClose = vi.fn()
    const { rerender } = render(<Header onClose={onClose} on={false} />)
    // 낭독 영역은 처음부터 있어야 나중에 들어온 글을 읽는다
    const live = screen.getByRole('status')
    expect(live).toBeEmptyDOMElement()
    rerender(<Header onClose={onClose} />)
    expect(live).toHaveTextContent('닭칼국수 2그릇을 담았어요')
    expect(within(live).getByRole('link', { name: '장바구니 보기' })).toHaveAttribute('href', '/cart')
    act(() => void vi.advanceTimersByTime(3000))
    expect(onClose).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(2000))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('올려 두거나 초점이 들어가 있는 동안에는 접히지 않고, 떠나면 다시 센다', () => {
    const onClose = vi.fn()
    render(<Header onClose={onClose} />)
    const link = screen.getByRole('link', { name: '장바구니 보기' })
    act(() => link.focus())
    act(() => void vi.advanceTimersByTime(20000))
    expect(onClose).not.toHaveBeenCalled()
    act(() => link.blur())
    act(() => void vi.advanceTimersByTime(5000))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('접히기 전에 또 담으면 처음부터 다시 센다', () => {
    const onClose = vi.fn()
    const { rerender } = render(<Header onClose={onClose} />)
    act(() => void vi.advanceTimersByTime(3500))
    rerender(<Header onClose={onClose} at={2} />)
    act(() => void vi.advanceTimersByTime(3500))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('Esc로 바로 접는다', () => {
    const onClose = vi.fn()
    render(<Header onClose={onClose} />)
    fireEvent.keyDown(screen.getByRole('link', { name: '장바구니 보기' }), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('SiteNotice — 공지 띠', () => {
  it('본문 밖의 띠와 폰 바는 이름 있는 영역이다 — 낭독기의 영역 이동에서 빠지지 않게', () => {
    render(
      <>
        <SiteNotice>새해 첫 배송은 1월 5일이에요.</SiteNotice>
        <SitePhoneBar label="장바구니 보기" total="16,000원" href="#cart" />
        <SitePhoneBar regionLabel="Order" label="View cart" href="#cart" />
      </>,
    )
    expect(screen.getByRole('complementary', { name: '공지' }).textContent).toContain('새해 첫 배송')
    expect(screen.getByRole('region', { name: '주문' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Order' })).toBeTruthy()
  })

  it('폰에서 빼는 앞 문장은 따로 감싼다', () => {
    const { container } = render(<SiteNotice webOnly="1월 1일은 배송을 쉬어요.">새해 첫 배송은 1월 5일이에요.</SiteNotice>)
    expect(container.querySelector('.kit-site-web')).toHaveTextContent('1월 1일은 배송을 쉬어요.')
  })
})

describe('SiteFooter — 바닥글', () => {
  it('전화는 tel 링크, 링크 열은 제목으로 이름이 붙는다', () => {
    render(
      <SiteFooter
        brand="성수 국수집"
        phone="02-000-4870"
        note="단체 포장은 전화로도 받아요"
        columns={[{ title: '주문', links: [{ label: '메뉴', href: '/menu' }] }]}
        legal="성수 국수집 · 대표 한지우"
        policies={[{ label: '이용약관', href: '/terms' }, { label: '개인정보처리방침', href: '/privacy', strong: true }]}
      />,
    )
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '02-000-4870' })).toHaveAttribute('href', 'tel:020004870')
    expect(within(screen.getByRole('list', { name: '주문' })).getByRole('link', { name: '메뉴' })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: '약관' })).getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute('data-strong')
  })
})

/* ---------------- 첫 화면 ---------------- */

describe('SiteHero — 첫 화면 두 꼴', () => {
  it('photo: 가는 줄 + 굵은 줄이 한 제목이고, 버튼 안에 값이 있다', () => {
    const onClick = vi.fn()
    const { container } = render(
      <SiteHero photo={{ src: 'hero.webp', phoneSrc: 'hero-m.webp', alt: '잔치국수' }} titleLight="찬바람 부는 날엔" title="뜨끈한 잔치국수" action={{ label: '잔치국수 담기', value: '7,000원', phoneLabel: '7,000원 담기', onClick }} />,
    )
    expect(container.querySelector('.kit-site-hero')).toHaveAttribute('data-layout', 'photo')
    expect(screen.getByRole('heading', { level: 1, name: '찬바람 부는 날엔 뜨끈한 잔치국수' })).toBeInTheDocument()
    expect(container.querySelector('source')).toHaveAttribute('srcset', 'hero-m.webp')
    expect(container.querySelector('img')).toHaveAttribute('loading', 'eager')
    fireEvent.click(screen.getByRole('button', { name: '잔치국수 담기 7,000원' }))
    fireEvent.click(screen.getByRole('button', { name: '7,000원 담기' }))
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('panel: 버튼 옆에 값과 조건 두 줄, 주소가 있으면 링크다', () => {
    const { container } = render(<SiteHero layout="panel" photo={photo} title="갓 뽑은 생면이 새벽에 와요" lead="1인분씩 담아 보내요." action={{ label: '정기배송 시작하기', href: '#start' }} aside={{ strong: '한 번에 14,900원', sub: '2인 세트, 주 1회' }} />)
    expect(container.querySelector('.kit-site-hero')).toHaveAttribute('data-layout', 'panel')
    expect(screen.getByRole('link', { name: '정기배송 시작하기' })).toHaveAttribute('href', '#start')
    expect(container.querySelector('.kit-site-hero-aside')).toHaveTextContent('한 번에 14,900원 2인 세트, 주 1회')
  })
})

/* ---------------- 메뉴 격자 ---------------- */

describe('SiteMenu — 글자 분류 탭 + 큰 칸이 든 격자', () => {
  const categories = [
    { id: 'hot', label: '따뜻한 국수' },
    { id: 'cold', label: '비빔·냉국수' },
    { id: 'side', label: '만두·전' },
  ]

  it('분류를 누르면 그 분류만 보이고 큰 칸이 풀린다', () => {
    const { container } = render(<SiteMenu title="메뉴" categories={categories} items={ITEMS} />)
    expect(container.querySelectorAll('.kit-site-item')).toHaveLength(7)
    expect(container.querySelector('[data-size="feature"]')).toHaveTextContent('비빔국수')
    const all = screen.getByRole('button', { name: '전체' })
    const cold = screen.getByRole('button', { name: '비빔·냉국수' })
    expect(all).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(cold)
    expect(cold).toHaveAttribute('aria-pressed', 'true')
    expect(all).toHaveAttribute('aria-pressed', 'false')
    expect(container.querySelectorAll('.kit-site-item')).toHaveLength(2)
    expect(container.querySelector('[data-size="feature"]')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('메뉴 2개')
  })

  it('담기 단추는 그 메뉴를 돌려주고, 다 팔린 칸에는 단추 대신 알약 하나가 있다', () => {
    const onAdd = vi.fn()
    render(<SiteMenu title="메뉴" categories={categories} items={ITEMS} onAdd={onAdd} />)
    fireEvent.click(screen.getByRole('button', { name: '잔치국수 담기' }))
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'janchi' }))
    expect(screen.queryByRole('button', { name: '해물칼국수 담기' })).toBeNull()
    expect(screen.getByText('오늘은 다 팔렸어요')).toHaveClass('kit-site-flag')
  })

  it('할인율과 정가는 낭독 글자로 뜻을 붙인다', () => {
    const { container } = render(<SiteMenu title="메뉴" categories={categories} items={ITEMS} />)
    const feature = container.querySelector('[data-size="feature"]')!
    expect(feature.querySelector('.kit-site-item-price')).toHaveTextContent('정가 9,000원 20% 할인 7,200원')
    expect(within(feature as HTMLElement).getByRole('heading', { name: '비빔국수' })).toBeInTheDocument()
  })
})

/* ---------------- 구역 ---------------- */

describe('SiteSplit·SiteBand·SiteTrio·SiteStore — 배치', () => {
  it('SiteSplit의 뒤집기·끝까지 붙기·간격은 data 속성이고, 제목이 구역 이름이다', () => {
    const { container } = render(
      <SiteSplit photo={photo} title="한 상자에 담기는 것" flip bleed copy="wide" space="far">
        <SiteParts items={[{ name: '고명', detail: '달걀지단, 애호박, 김', value: '2봉' }]} />
      </SiteSplit>,
    )
    const section = screen.getByRole('region', { name: '한 상자에 담기는 것' })
    expect(section).toHaveAttribute('data-flip')
    expect(section).toHaveAttribute('data-bleed')
    expect(section).toHaveAttribute('data-copy', 'wide')
    expect(section).toHaveAttribute('data-space', 'far')
    expect(container.querySelector('.kit-site-parts')).toHaveTextContent('고명 달걀지단, 애호박, 김2봉')
  })

  it('SiteBand는 사진 위 글자색을 고르고, SiteTrio는 첫 항목이 크다', () => {
    const { container } = render(
      <>
        <SiteBand photo={photo} title="아침에 반죽하고 밤에 뽑아요" />
        <SiteTrio title="매주 고르는 국수 세 가지" items={[{ photo, name: '비빔국수', note: '매콤새콤해요' }, { photo, name: '잔치국수' }, { photo, name: '칼국수' }]} />
      </>,
    )
    expect(container.querySelector('.kit-site-band')).toHaveAttribute('data-ink', 'dark')
    expect(container.querySelector('.kit-site-trio-main')).toHaveTextContent('비빔국수')
    expect(container.querySelectorAll('.kit-site-trio-side .kit-site-figure')).toHaveLength(2)
  })

  it('SiteStore는 라벨·값·보조 줄과 두 행동을 그린다', () => {
    render(<SiteStore title="매장" photo={photo} facts={[{ label: '영업 시간', value: '월–토 11:00–20:30', note: '일요일은 쉬어요' }]} link={{ label: '오시는 길', href: '/map' }} action={{ label: '별실 예약', href: '/rooms' }} />)
    expect(screen.getByText('영업 시간').tagName).toBe('DT')
    expect(screen.getByRole('link', { name: '오시는 길' })).toHaveClass('kit-site-link')
    expect(screen.getByRole('link', { name: '별실 예약' })).toHaveClass('kit-button')
  })
})

describe('SiteWeek — 요일 줄', () => {
  it('마감과 도착인 날에만 설명이 붙고, 나머지는 요일만 남는다', () => {
    const days = ['월', '화', '수', '목', '금', '토', '일'].map((label) => ({ id: label, label }))
    render(<SiteWeek days={days} arrive={['화', '금']} cutLabel="저녁 8시까지 신청" comeLabel="아침 7시 전 도착" label="신청과 도착 요일" />)
    const items = within(screen.getByRole('list', { name: '신청과 도착 요일' })).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual(['월 저녁 8시까지 신청', '화 아침 7시 전 도착', '수', '목 저녁 8시까지 신청', '금 아침 7시 전 도착', '토', '일'])
    expect(items[1]).toHaveAttribute('data-come')
    expect(items[0]).toHaveAttribute('data-cut')
    expect(items[2]).not.toHaveAttribute('data-cut')
  })
})

/* ---------------- 상세·신청 ---------------- */

describe('SiteChoices — 고르는 칸', () => {
  it('fieldset·legend·라디오이고, 고르면 값을 돌려준다', () => {
    const onChange = vi.fn()
    const { container } = render(
      <SiteChoices legend="면 양" name="size" kind="row" value="regular" onChange={onChange} options={[{ value: 'regular', label: '보통', detail: '600g' }, { value: 'large', label: '곱빼기', detail: '850g, +1,500원' }]} />,
    )
    expect(screen.getByRole('group', { name: '면 양' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '보통 600g' })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: '곱빼기 850g, +1,500원' }))
    expect(onChange).toHaveBeenCalledWith('large')
    expect(container.querySelector('.kit-site-choices')).toHaveAttribute('data-kind', 'row')
  })

  it('stack은 이름·값·단가 세 줄, photo는 사진을 장식으로 숨긴다', () => {
    const { container } = render(
      <>
        <SiteChoices legend="세트" name="set" kind="stack" value="two" onChange={() => {}} options={[{ value: 'two', label: '2인 세트', detail: '14,900원', note: '1인분에 7,450원' }]} />
        <SiteChoices legend="첫 국수" name="kind" kind="photo" value="janchi" onChange={() => {}} options={[{ value: 'janchi', label: '잔치국수', photo: { src: 't.webp', alt: '' } }]} />
      </>,
    )
    expect(screen.getByRole('radio', { name: '2인 세트 14,900원 1인분에 7,450원' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '잔치국수' })).toBeInTheDocument()
    expect(container.querySelector('[data-kind="photo"] img')).toHaveAttribute('alt', '')
  })
})

describe('SiteProduct·SiteGallery·SiteBuy — 상세', () => {
  it('사진 묶음은 장수를 보이고 넘기면 따라 바뀐다', () => {
    const { container } = render(<SiteGallery photos={[{ src: 'a.webp', alt: '닭칼국수' }, { src: 'b.webp', alt: '면을 써는 모습' }, { src: 'c.webp', alt: '육수 재료' }]} />)
    const track = container.querySelector('.kit-site-gallery-track')! as HTMLElement
    expect(container.querySelector('.kit-site-gallery-count')).toHaveTextContent('1 / 3')
    Object.defineProperty(track, 'clientWidth', { value: 390, configurable: true })
    track.scrollLeft = 780
    fireEvent.scroll(track)
    expect(container.querySelector('.kit-site-gallery-count')).toHaveTextContent('3 / 3')
  })

  it('사진이 한 장이면 장수를 두지 않는다', () => {
    const { container } = render(<SiteGallery photos={[{ src: 'a.webp', alt: '닭칼국수' }]} />)
    expect(container.querySelector('.kit-site-gallery-count')).toBeNull()
  })

  it('구매 열은 이름·값·버튼을 가진 폼이고, 버튼 안에 합계가 있다', () => {
    const onSubmit = vi.fn()
    render(
      <SiteProduct gallery={<SiteGallery photos={[photo]} />}>
        <SiteBuy category="따뜻한 국수" name="닭칼국수" lead="닭과 멸치로 낸 육수예요." price="9,000원" stepper={<span>1</span>} quantityLabel="수량" submit={{ label: '1그릇 담기', total: won(11000) }} note="성수점에서 오늘 12:40에 받아요" onSubmit={onSubmit} />
      </SiteProduct>,
    )
    expect(screen.getByRole('heading', { level: 1, name: '닭칼국수' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '1그릇 담기 11,000원' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})

describe('SiteApply·SiteApplyBar — 신청', () => {
  it('신청 칸은 제목으로 이름 붙은 구역이고, 제출하면 onSubmit을 부른다', () => {
    const onSubmit = vi.fn()
    render(<SiteApply id="start" photo={photo} title="생면 정기배송" price="한 번에 14,900원" cadence="주 1회 배송" facts={[{ label: '배송비', value: '무료' }]} submitLabel="14,900원으로 시작하기" onSubmit={onSubmit} />)
    const section = screen.getByRole('region', { name: '생면 정기배송' })
    expect(section).toHaveAttribute('id', 'start')
    fireEvent.click(within(section).getByRole('button', { name: '14,900원으로 시작하기' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('신청이 끝나면 버튼 자리에 끝난 일과 다음에 갈 곳이 서고, 초점이 그리로 옮겨 간다', () => {
    const view = (sent: boolean) => (
      <SiteApply
        photo={photo}
        title="생면 정기배송"
        price="한 번에 14,900원"
        submitLabel="신청하기"
        done={sent ? { title: '신청했어요', body: '첫 배송은 12월 29일 화요일 새벽이에요.', link: { label: '내 정기배송 보기', href: '/my' } } : undefined}
      />
    )
    const { container, rerender } = render(view(false))
    screen.getByRole('button', { name: '신청하기' }).focus()
    rerender(view(true))
    // 누른 버튼이 사라지므로 초점이 갈 곳을 준다
    const done = container.querySelector('.kit-site-apply-done')!
    expect(done).toHaveFocus()
    expect(done).toHaveTextContent('신청했어요 첫 배송은 12월 29일 화요일 새벽이에요.')
    expect(within(done as HTMLElement).getByRole('link', { name: '내 정기배송 보기' })).toHaveAttribute('href', '/my')
    expect(screen.queryByRole('button')).toBeNull()
    rerender(view(false))
    expect(screen.getByRole('button', { name: '신청하기' })).toBeInTheDocument()
  })

  it('바깥 칸의 overflow-x: hidden에 속지 않는다 — 실제로 넘치는 칸만 스크롤 칸으로 본다', () => {
    const edges = ({ top, bottom }: { top: number; bottom: number }) => () => ({ top, bottom }) as DOMRect
    const { container } = render(
      // overflow-x만 hidden이면 브라우저는 overflow-y를 auto로 계산한다
      <div data-testid="wrap" style={{ overflowY: 'auto' }}>
        <div id="hero" />
        <div id="start" />
        <SiteApplyBar afterId="hero" untilId="start" strong="14,900원부터" action={{ label: '시작하기' }} />
      </div>,
    )
    const wrap = screen.getByTestId('wrap')
    const bar = container.querySelector('.kit-site-bar')!
    wrap.getBoundingClientRect = edges({ top: -1000, bottom: 6000 })
    document.getElementById('hero')!.getBoundingClientRect = edges({ top: -1000, bottom: -200 })
    document.getElementById('start')!.getBoundingClientRect = edges({ top: 2000, bottom: 3000 })
    fireEvent.scroll(document)
    expect(bar).toHaveAttribute('data-on')
    // 안에서 정말 스크롤되는 칸이면 그 칸의 끝을 본다
    Object.defineProperty(wrap, 'scrollHeight', { value: 5000, configurable: true })
    Object.defineProperty(wrap, 'clientHeight', { value: 700, configurable: true })
    wrap.getBoundingClientRect = edges({ top: 0, bottom: 2600 })
    fireEvent.scroll(document)
    expect(bar).not.toHaveAttribute('data-on')
  })

  it('폰 바는 첫 화면을 지나면 켜지고 신청 칸이 보이면 꺼진다', () => {
    const place = ({ id, top, bottom }: { id: string; top: number; bottom: number }) => {
      document.getElementById(id)!.getBoundingClientRect = () => ({ top, bottom }) as DOMRect
    }
    const { container } = render(
      <>
        <div id="hero" />
        <div id="start" />
        <SiteApplyBar afterId="hero" untilId="start" strong="14,900원부터" sub="2인 세트, 주 1회" action={{ label: '시작하기' }} />
      </>,
    )
    const bar = container.querySelector('.kit-site-bar')!
    expect(bar).not.toHaveAttribute('data-on')
    place({ id: 'hero', top: -900, bottom: -100 })
    place({ id: 'start', top: 3000, bottom: 4000 })
    fireEvent.scroll(document)
    expect(bar).toHaveAttribute('data-on')
    place({ id: 'start', top: 300, bottom: 1300 })
    fireEvent.scroll(document)
    expect(bar).not.toHaveAttribute('data-on')
  })

  it('폰 바의 버튼에 할 일을 주지 않으면 신청 칸으로 데려가고 초점도 옮긴다', () => {
    render(
      <>
        <div id="hero" />
        <SiteApply id="start" photo={photo} title="생면 정기배송" price="한 번에 14,900원" submitLabel="신청하기" />
        <SiteApplyBar afterId="hero" untilId="start" strong="14,900원부터" action={{ label: '시작하기' }} />
      </>,
    )
    const section = document.getElementById('start')!
    section.scrollIntoView = vi.fn()
    fireEvent.click(screen.getByRole('button', { name: '시작하기' }))
    expect(section.scrollIntoView).toHaveBeenCalled()
    expect(section).toHaveFocus()
  })
})

describe('SiteFacts·SiteNotes·SiteFaq — 값과 안내', () => {
  it('라벨과 값은 dl이고, 질문은 details라 스크립트 없이 열린다', () => {
    const { container } = render(
      <>
        <SiteFacts groups={[{ title: '재료', items: [{ label: '육수', value: '닭, 국물용 멸치' }] }]} />
        <SiteNotes title="집을 비우는 주에는 건너뛰세요" items={[{ title: '한 주만 쉴 때', body: '그 주 배송과 결제를 함께 쉬어요.' }]} />
        <SiteFaq title="자주 묻는 질문" items={[{ question: '배송비가 있나요?', answer: '없어요.' }]} />
      </>,
    )
    expect(screen.getByText('육수').tagName).toBe('DT')
    expect(screen.getByRole('heading', { level: 2, name: '재료' })).toBeInTheDocument()
    expect(screen.getByText('한 주만 쉴 때').tagName).toBe('DT')
    expect(container.querySelector('details > summary')).toHaveTextContent('배송비가 있나요?')
  })
})

/* ---------------- CSS ---------------- */

describe('screen-kit-site.css — 계약', () => {
  it('화면 폭 단위와 미디어 폭 쿼리를 쓰지 않는다 — 미리보기 틀 안에서도 폰 꼴이 맞게 나온다', () => {
    const css = stripComments(cssText)
    expect(css).not.toMatch(/\d(?:vw|vh)\b/)
    expect(css).not.toMatch(/@media[^{]*width/)
    expect(css).toMatch(/@container kit \(min-width: 901px\)/)
  })

  it('동작 줄이기 블록이 있고 레이아웃 속성을 움직이지 않는다', () => {
    const css = stripComments(cssText)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
    for (const [, value] of css.matchAll(/transition(?:-property)?:\s*([^;]+);/g)) expect(value).not.toMatch(/\b(?:width|height|inset|margin|padding|top|left)\b/)
  })

  it('레이아웃·모션 검사에서 지적이 없다', () => {
    const sources = ['screen-kit-site.css', 'ScreenKitSite.tsx'].map((name) => ({ file: name, text: readFileSync(resolve(assetsDir, name), 'utf8') }))
    expect(auditAll(sources).filter((finding) => finding.severity === 'error')).toEqual([])
  })

  it('래퍼가 쓰는 클래스가 모두 CSS에 있다', () => {
    const tsx = readFileSync(resolve(assetsDir, 'ScreenKitSite.tsx'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
    const used = new Set([...tsx.matchAll(/(?<!-)\bkit-site-[a-z-]*[a-z]\b/g)].map(([name]) => name))
    const missing = [...used].filter((name) => !new RegExp(`\\.${name}(?![\\w-])`).test(cssText))
    expect(missing).toEqual([])
    expect(existsSync(resolve(assetsDir, 'screen-kit-site.css'))).toBe(true)
  })
})
