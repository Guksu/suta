import { useState, type CSSProperties } from 'react'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { Metrics } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { ChoiceMenu, DeskCheck, DeskHead, DeskPanel, DeskShell, DeskTableHead, Pager, RowMenu, SortHeader } from '@skills/screen-kit/assets/ScreenKitDesk'
import { pageCheckState, pageRange, toggleId, togglePage, type SortState } from '@skills/screen-kit/assets/deskList'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 고객 관리 — 국수집 단체 주문 고객(웨딩홀 잔치국수·회사 점심·학교 행사). 데스크톱 업무 도구 부품으로만 그린다:
 * 옆 메뉴 · 쪽 머리(+ 개수·행동) · 상태 탭 줄(개수) · 도구 줄(검색 36·등급 거르기·정렬) · 데이터 표(체크·두 줄 이름·정렬 머리·
 * 예외만 표시하는 상태·행 메뉴) · 일괄 처리 줄 · 옆 패널 · 쪽 넘김. 좁은 틀(390)이면 두 줄 행과 고르기 모드·아래 행동 줄.
 * 이름 첫 글자 원을 두지 않는다 — 이름(14/500) + 회사(12/400) 두 줄만(사용자 결정 2026-12-01, 정보 없는 꾸밈 칸).
 * 등급은 글자(VIP만 한 단계 진하게), 상태는 정상 값 "활성"은 회색 글자, 휴면은 회색 칩, 탈퇴 요청만 빨강(이 화면의 빨강 자리).
 * 견본 숫자는 이 한곳에서 센다 — 탭 개수·"30명 중 1–12"·패널의 평균 주문은 같은 데이터에서 계산한다 */

type Grade = 'vip' | 'gold' | 'basic'
type Status = 'active' | 'dormant' | 'leaving'

/** [이름, 영어 이름, 회사(없으면 개인), 영어 회사, 등급, 최근 주문일, 누적 금액, 상태, 주문 수, 가입 연도] */
const RAW: [string, string, string | null, string | null, Grade, string, number, Status, number, number][] = [
  ['강도현', 'Kang Do-hyun', null, null, 'basic', '2026-11-30', 54000, 'active', 4, 2025],
  ['김서연', 'Kim Seo-yeon', '플로라디자인', 'Flora Design', 'vip', '2026-11-28', 4820000, 'active', 18, 2023],
  ['서유경', 'Seo Yu-kyung', '호텔 리안', 'Hotel Rian', 'vip', '2026-11-27', 6240000, 'active', 21, 2022],
  ['이경준', 'Lee Kyung-jun', null, null, 'gold', '2026-11-25', 1240000, 'active', 9, 2024],
  ['박지아', 'Park Ji-a', '한빛웨딩홀', 'Hanbit Wedding Hall', 'vip', '2026-11-21', 9350000, 'active', 22, 2023],
  ['정하은', 'Jung Ha-eun', '스튜디오 온', 'Studio On', 'gold', '2026-11-19', 2015000, 'active', 11, 2024],
  ['한정임', 'Han Jung-im', '정임네 카페', "Jungim's Cafe", 'gold', '2026-11-11', 1460000, 'active', 10, 2024],
  ['박시우', 'Park Si-woo', null, null, 'basic', '2026-10-26', 522000, 'active', 6, 2025],
  ['윤채원', 'Yoon Chae-won', '그린오피스', 'Green Office', 'gold', '2026-10-14', 1780000, 'active', 12, 2023],
  ['최민재', 'Choi Min-jae', null, null, 'basic', '2026-08-02', 86000, 'dormant', 4, 2025],
  ['오승민', 'Oh Seung-min', null, null, 'basic', '2026-06-30', 47000, 'dormant', 4, 2025],
  // 탈퇴 요청은 최근에 주문한 고객도 한다(이사 등) — 기본 정렬(최근 주문순) 첫 쪽에 예외 행이 하나 보이게 둔다.
  // 휴면은 마지막 주문 뒤 오래 접속이 없는 상태라 최근 주문일(첫 쪽은 11월 11~30일)과 맞지 않아 첫 쪽에 두지 않는다
  ['임태윤', 'Lim Tae-yoon', null, null, 'basic', '2026-11-26', 132000, 'leaving', 5, 2024],
  ['장미정', 'Jang Mi-jung', '성수초등학교', 'Seongsu Elementary', 'gold', '2026-11-26', 2380000, 'active', 8, 2024],
  ['노현우', 'Noh Hyun-woo', '연무장 공방', 'Yeonmujang Workshop', 'basic', '2026-11-20', 412000, 'active', 5, 2025],
  ['배수민', 'Bae Su-min', null, null, 'basic', '2026-11-17', 96000, 'active', 4, 2026],
  ['문지호', 'Moon Ji-ho', '뚝섬 요가', 'Ttukseom Yoga', 'basic', '2026-11-09', 365000, 'active', 5, 2025],
  ['홍예린', 'Hong Ye-rin', '서울숲 교회', 'Seoul Forest Church', 'gold', '2026-11-02', 1920000, 'active', 9, 2023],
  ['송다인', 'Song Da-in', null, null, 'basic', '2026-10-30', 78000, 'active', 4, 2026],
  ['유건우', 'Yoo Geon-woo', '성수 디자인랩', 'Seongsu Design Lab', 'gold', '2026-10-21', 1310000, 'active', 8, 2024],
  ['권나연', 'Kwon Na-yeon', null, null, 'basic', '2026-10-05', 64000, 'active', 4, 2026],
  ['조민서', 'Cho Min-seo', '한강 사진관', 'Hangang Photo', 'basic', '2026-09-28', 288000, 'active', 4, 2025],
  ['신재훈', 'Shin Jae-hoon', null, null, 'basic', '2026-07-15', 59000, 'dormant', 4, 2025],
  ['안소율', 'Ahn So-yul', '빛나 플라워', 'Bitna Flowers', 'gold', '2026-09-12', 1150000, 'dormant', 7, 2023],
  ['황도윤', 'Hwang Do-yoon', null, null, 'basic', '2026-05-20', 42000, 'dormant', 4, 2025],
  ['전하람', 'Jeon Ha-ram', '무드 스튜디오', 'Mood Studio', 'basic', '2026-09-03', 210000, 'active', 4, 2025],
  ['고은채', 'Ko Eun-chae', null, null, 'basic', '2026-08-24', 71000, 'active', 4, 2026],
  ['남궁현', 'Namgung Hyun', '성동구 체육회', 'Seongdong Sports Club', 'vip', '2026-11-29', 5120000, 'active', 16, 2022],
  ['류시안', 'Ryu Si-an', null, null, 'basic', '2026-04-18', 38000, 'leaving', 4, 2025],
  ['차서진', 'Cha Seo-jin', '뚝섬 브루어리', 'Ttukseom Brewery', 'gold', '2026-11-14', 1680000, 'active', 9, 2024],
  ['석지후', 'Seok Ji-hoo', null, null, 'basic', '2026-07-30', 55000, 'dormant', 4, 2025],
]

const CUSTOMERS = RAW.map(([ko, en, companyKo, companyEn, grade, lastOrder, amount, status, orders, joined], index) => ({
  id: `c${index + 1}`,
  name: { ko, en },
  company: companyKo && companyEn ? { ko: companyKo, en: companyEn } : null,
  grade,
  lastOrder,
  amount,
  status,
  orders,
  joined,
  phone: `010-${String(2400 + index * 37).padStart(4, '0')}-${String(5530 - index * 113).padStart(4, '0')}`,
}))
type Customer = (typeof CUSTOMERS)[number]

/** 패널의 최근 주문 — 평균 주문 금액 둘레(× 1.2·0.8·1.1·0.9)를 메뉴 단가로 나눠 인분 수로. 주문 수가 4 미만이면 그만큼만 */
const DISHES = [
  { ko: '잔치국수', en: 'Banquet noodles', unit: 7000 },
  { ko: '비빔국수', en: 'Spicy mixed noodles', unit: 7200 },
  { ko: '손만두', en: 'Handmade dumplings', unit: 7500 },
  { ko: '들깨칼국수', en: 'Perilla knife-cut noodles', unit: 9500 },
]
const recentOrders = (customer: Customer) =>
  [1.2, 0.8, 1.1, 0.9].slice(0, Math.min(4, customer.orders)).map((share, index) => {
    const dish = DISHES[(index + customer.orders) % DISHES.length]
    const servings = Math.max(1, Math.round(((customer.amount / customer.orders) * share) / dish.unit))
    const [year, month, day] = customer.lastOrder.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day) - index * 17 * 86400000)
    return {
      date: `${String(date.getUTCMonth() + 1).padStart(2, '0')}.${String(date.getUTCDate()).padStart(2, '0')}`,
      dish,
      servings,
      value: servings * dish.unit,
      cancelled: index === 2 && customer.orders % 3 === 1,
    }
  })

const PER_PAGE = 12

const COPY = defineCopy({
  ko: {
    brand: '성수 국수집 관리자',
    navLabel: '고객 화면 관리 메뉴',
    menu: '메뉴 열기',
    alarm: '알림',
    nav: { orders: '주문', menu: '메뉴', customers: '고객', settle: '정산' },
    title: '고객',
    count: (n: number) => `${n}명`,
    export: '내보내기',
    add: '고객 추가',
    tabsLabel: '고객 상태',
    tabs: { all: '전체', active: '활성', dormant: '휴면', leaving: '탈퇴 요청' },
    searchLabel: '고객 검색',
    searchPlaceholder: '이름, 회사, 전화번호',
    gradeLabel: '등급',
    grades: { all: '전체', vip: 'VIP', gold: '골드', basic: '일반' },
    sortLabel: '정렬',
    sorts: { date: '최근 주문순', amount: '누적 금액순', name: '이름순' },
    columns: { name: '이름 · 회사', grade: '등급', date: '최근 주문일', amount: '누적 금액', status: '상태', more: '더 보기' },
    personal: '개인 고객',
    status: { active: '활성', dormant: '휴면', leaving: '탈퇴 요청' },
    pageAll: '이 쪽 모두 선택',
    pick: (name: string) => `${name} 선택`,
    picked: (n: number) => `${n}명 선택`,
    bulk: { grade: '등급 바꾸기', message: '메시지 보내기', export: '내보내기' },
    bulkShort: { grade: '등급 바꾸기', message: '메시지', export: '내보내기' },
    bulkDone: (action: string, n: number) => `${n}명 — ${action}를 준비했어요`,
    clear: '선택 해제',
    rowMore: (name: string) => `${name} 더 보기`,
    rowItems: { memo: '메모 남기기', message: '메시지 보내기', leave: '탈퇴 처리' },
    range: (from: number, to: number, total: number) => `${total}명 중 ${from}–${to}`,
    pagerLabel: '고객 목록 쪽',
    prev: '이전 쪽',
    next: '다음 쪽',
    pageSuffix: '쪽',
    more: '더 보기',
    selectMode: '선택',
    done: '완료',
    empty: '조건에 맞는 고객이 없어요. 검색어나 등급을 바꿔 보세요.',
    panelTitle: '고객 정보',
    prevCustomer: '이전 고객',
    nextCustomer: '다음 고객',
    edit: '편집',
    close: '닫기',
    joined: (year: number) => `${year}년 가입`,
    facts: { phone: '전화', email: '이메일', place: '배송지' },
    place: '서울 성동구 왕십리로 88',
    metrics: { amount: '누적 금액', orders: '주문', average: '평균 주문' },
    manwon: (n: number) => (n >= 10000 ? `${Math.round(n / 1000) / 10}만 원` : `${n.toLocaleString('ko-KR')}원`),
    times: (n: number) => `${n}건`,
    recent: '최근 주문',
    recentAll: (n: number) => `전체 ${n}건`,
    servings: (dish: string, n: number) => `${dish} ${n}인분`,
    cancelled: '취소',
    memo: '메모',
    memoText: '주말 단체 주문은 이틀 전까지 받아요. 육수는 따로 포장해 달라고 하셨어요.',
    memoBy: '김도윤 · 11월 22일',
    memoLabel: '메모 남기기',
    save: '저장',
    won: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    date: (iso: string) => iso.replaceAll('-', '.'),
  },
  en: {
    brand: 'Seongsu Noodle Admin',
    navLabel: 'Admin menu, customers',
    menu: 'Open menu',
    alarm: 'Notifications',
    nav: { orders: 'Orders', menu: 'Menu', customers: 'Customers', settle: 'Payouts' },
    title: 'Customers',
    count: (n: number) => `${n}`,
    export: 'Export',
    add: 'Add customer',
    tabsLabel: 'Customer status',
    tabs: { all: 'All', active: 'Active', dormant: 'Dormant', leaving: 'Leaving' },
    searchLabel: 'Search customers',
    searchPlaceholder: 'Name, company, phone',
    gradeLabel: 'Tier',
    grades: { all: 'All', vip: 'VIP', gold: 'Gold', basic: 'Basic' },
    sortLabel: 'Sort',
    sorts: { date: 'Latest order', amount: 'Total spent', name: 'Name' },
    columns: { name: 'Name · Company', grade: 'Tier', date: 'Last order', amount: 'Total spent', status: 'Status', more: 'More' },
    personal: 'Individual',
    status: { active: 'Active', dormant: 'Dormant', leaving: 'Leaving' },
    pageAll: 'Select all on this page',
    pick: (name: string) => `Select ${name}`,
    picked: (n: number) => `${n} selected`,
    bulk: { grade: 'Change tier', message: 'Send message', export: 'Export' },
    bulkShort: { grade: 'Tier', message: 'Message', export: 'Export' },
    bulkDone: (action: string, n: number) => `${action}: ready for ${n} customers`,
    clear: 'Clear selection',
    rowMore: (name: string) => `More for ${name}`,
    rowItems: { memo: 'Add a note', message: 'Send message', leave: 'Close account' },
    range: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
    pagerLabel: 'Customer list pages',
    prev: 'Previous page',
    next: 'Next page',
    pageSuffix: '',
    more: 'Show more',
    selectMode: 'Select',
    done: 'Done',
    empty: 'No customers match. Try another search or tier.',
    panelTitle: 'Customer',
    prevCustomer: 'Previous customer',
    nextCustomer: 'Next customer',
    edit: 'Edit',
    close: 'Close',
    joined: (year: number) => `joined ${year}`,
    facts: { phone: 'Phone', email: 'Email', place: 'Ship to' },
    place: '88 Wangsimni-ro, Seongdong-gu, Seoul',
    metrics: { amount: 'Total spent', orders: 'Orders', average: 'Avg. order' },
    manwon: (n: number) => `₩${n.toLocaleString('en-US')}`,
    times: (n: number) => `${n}`,
    recent: 'Recent orders',
    recentAll: (n: number) => `All ${n}`,
    servings: (dish: string, n: number) => `${dish} ×${n}`,
    cancelled: 'Cancelled',
    memo: 'Notes',
    memoText: 'Weekend group orders need two days’ notice. They asked for the broth packed separately.',
    memoBy: 'Kim Do-yoon · Nov 22',
    memoLabel: 'Add a note',
    save: 'Save',
    won: (n: number) => `₩${n.toLocaleString('en-US')}`,
    date: (iso: string) => iso,
  },
})

type TabId = 'all' | Status
type GradeFilter = 'all' | Grade

export const CustomersScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [tab, setTab] = useState<TabId>('all')
  const [query, setQuery] = useState('')
  const [grade, setGrade] = useState<GradeFilter>('all')
  const [sort, setSort] = useState<SortState>({ key: 'date', direction: 'descending' })
  const [page, setPage] = useState(1)
  const [shown, setShown] = useState(PER_PAGE)
  const [selected, setSelected] = useState<string[]>([])
  const [picking, setPicking] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')

  // 검색·등급으로 거른 뒤 탭 개수를 센다 — 탭은 상태만 바꾼다
  const needle = query.trim().toLowerCase()
  const matched = CUSTOMERS.filter(
    (customer) =>
      (grade === 'all' || customer.grade === grade) &&
      (!needle || [customer.name[lang], customer.company?.[lang] ?? '', customer.phone].some((text) => text.toLowerCase().includes(needle))),
  )
  const countOf = (id: TabId) => (id === 'all' ? matched.length : matched.filter((customer) => customer.status === id).length)
  const direction = sort?.direction === 'ascending' ? 1 : -1
  const rows = matched
    .filter((customer) => tab === 'all' || customer.status === tab)
    .sort((a, b) => {
      if (sort?.key === 'amount') return (a.amount - b.amount) * direction
      if (sort?.key === 'name') return a.name[lang].localeCompare(b.name[lang], lang) * direction
      return a.lastOrder.localeCompare(b.lastOrder) * direction
    })
  const range = pageRange({ total: rows.length, page, perPage: PER_PAGE })
  // 넓은 폭은 쪽 넘김, 좁은 폭은 "더 보기"로 늘린다(쪽 넘김은 좁은 폭에서 숨는다) — 같은 행을 같은 순서로
  const pageRows = rows.slice(range.from - 1, range.to)
  const visibleRows = shown > PER_PAGE ? rows.slice(0, shown) : pageRows
  const pageIds = pageRows.map((customer) => customer.id)
  const open = CUSTOMERS.find((customer) => customer.id === openId) ?? null
  const openIndex = open ? rows.findIndex((customer) => customer.id === open.id) : -1

  const resetPage = () => {
    setPage(1)
    setShown(PER_PAGE)
  }
  const bulkAction = (action: string) => setNotice(t.bulkDone(action, selected.length))
  const statusCell = (status: Status) =>
    status === 'active' ? (
      <span className="kit-status">{t.status.active}</span>
    ) : (
      <span className="kit-status" data-attention={status === 'dormant' ? 'quiet' : ''}>
        {t.status[status]}
      </span>
    )

  const renderRow = (customer: Customer) => {
    const isPicked = selected.includes(customer.id)
    return (
      <tr key={customer.id} data-selected={isPicked || undefined} data-open={customer.id === openId || undefined}>
        <td className="kit-desk-checkcell">
          <DeskCheck checked={isPicked} onChange={() => setSelected(toggleId({ selected, id: customer.id }))} label={t.pick(customer.name[lang])} />
        </td>
        <td className="kit-table-name">
          <button type="button" id={`skd-cus-${customer.id}`} className="kit-desk-open" onClick={() => setOpenId(customer.id)}>
            {customer.name[lang]}
          </button>
          <span className="kit-desk-sub">{customer.company?.[lang] ?? t.personal}</span>
        </td>
        <td className={customer.grade === 'vip' ? 'kit-desk-em' : 'kit-table-sub'}>{t.grades[customer.grade]}</td>
        <td className="kit-table-sub">{t.date(customer.lastOrder)}</td>
        <td className="kit-table-key kit-table-num">{t.won(customer.amount)}</td>
        <td>{statusCell(customer.status)}</td>
        <td className="kit-desk-menucell">
          <RowMenu
            label={t.rowMore(customer.name[lang])}
            items={[
              { label: t.rowItems.memo, onSelect: () => setOpenId(customer.id) },
              { label: t.rowItems.message, onSelect: () => setNotice(t.bulkDone(t.rowItems.message, 1)) },
              { label: t.rowItems.leave, onSelect: () => setNotice(t.bulkDone(t.rowItems.leave, 1)), tone: 'danger' },
            ]}
          />
        </td>
      </tr>
    )
  }

  const panel = open && (
    <DeskPanel
      title={t.panelTitle}
      closeLabel={t.close}
      onClose={() => setOpenId(null)}
      returnFocus={() => document.getElementById(`skd-cus-${open.id}`)}
      prevLabel={t.prevCustomer}
      nextLabel={t.nextCustomer}
      onPrev={openIndex > 0 ? () => setOpenId(rows[openIndex - 1].id) : null}
      onNext={openIndex >= 0 && openIndex < rows.length - 1 ? () => setOpenId(rows[openIndex + 1].id) : null}
      actions={
        <button type="button" className="kit-button kit-button-outline kit-button-small">
          {t.edit}
        </button>
      }
    >
      <p className="kit-desk-panel-name">{open.name[lang]}</p>
      <p className="kit-desk-panel-sub">{[open.company?.[lang] ?? t.personal, t.grades[open.grade], t.joined(open.joined)].join(' · ')}</p>
      <dl className="kit-desk-facts">
        <dt>{t.facts.phone}</dt>
        <dd>{open.phone}</dd>
        <dt>{t.facts.email}</dt>
        <dd>{`${open.name.en.toLowerCase().replace(/[^a-z]/g, '')}@example.com`}</dd>
        <dt>{t.facts.place}</dt>
        <dd>{t.place}</dd>
      </dl>
      <Metrics
        items={[
          { label: t.metrics.amount, value: t.manwon(open.amount) },
          { label: t.metrics.orders, value: t.times(open.orders) },
          { label: t.metrics.average, value: t.manwon(Math.round(open.amount / open.orders / 100) * 100) },
        ]}
      />
      <section className="kit-desk-section" aria-labelledby="skd-cus-recent">
        <div className="kit-desk-section-head">
          <h3 id="skd-cus-recent" className="kit-desk-section-title">
            {t.recent}
          </h3>
          <a className="kit-desk-text-button" href="#/screen-kit">
            {t.recentAll(open.orders)}
          </a>
        </div>
        <ul className="kit-desk-lines">
          {recentOrders(open).map((order) => (
            <li key={order.date + order.dish.ko}>
              <span className="kit-desk-line-date">{order.date}</span>
              <span className="kit-desk-line-name">
                <span>{t.servings(order.dish[lang], order.servings)}</span>
                {order.cancelled && <span className="kit-tag">{t.cancelled}</span>}
              </span>
              <span className="kit-desk-line-value" data-void={order.cancelled || undefined}>
                {t.won(order.value)}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="kit-desk-section" aria-labelledby="skd-cus-memo">
        <h3 id="skd-cus-memo" className="kit-desk-section-title">
          {t.memo}
        </h3>
        <div className="kit-desk-note">
          <p>{t.memoText}</p>
          <small>{t.memoBy}</small>
        </div>
        <form className="kit-desk-inline-form" onSubmit={(event) => event.preventDefault()}>
          <label className="kit-search">
            <span className="kit-sr">{t.memoLabel}</span>
            <input className="kit-search-input" name="memo" placeholder={t.memoLabel} />
          </label>
          <button type="submit" className="kit-button kit-button-outline">
            {t.save}
          </button>
        </form>
      </section>
    </DeskPanel>
  )

  return (
    <div className="kit-screen kit-desk">
      <DeskShell
        brand={t.brand}
        navLabel={t.navLabel}
        menuLabel={t.menu}
        mainAs="div"
        barActions={
          <button type="button" className="kit-icon-button" aria-label={t.alarm}>
            <Icon name="bell" size={22} />
          </button>
        }
        nav={[
          {
            items: [
              { href: '#/screen-kit', label: t.nav.orders, icon: <Icon name="receipt" size={18} />, count: 12 },
              { href: '#/screen-kit', label: t.nav.menu, icon: <Icon name="bowl" size={18} /> },
              { href: '#/screen-kit', label: t.nav.customers, icon: <Icon name="users" size={18} />, current: true },
              { href: '#/screen-kit', label: t.nav.settle, icon: <Icon name="wallet" size={18} /> },
            ],
          },
        ]}
        overlay={panel}
      >
        <DeskHead
          title={t.title}
          count={t.count(CUSTOMERS.length)}
          level={2}
          actions={
            <>
              <button type="button" className="kit-button kit-button-outline">
                <Icon name="download" size={16} strokeWidth={2} />
                {t.export}
              </button>
              <button type="button" className="kit-button">
                <Icon name="plus" size={16} strokeWidth={2} />
                {t.add}
              </button>
            </>
          }
        />
        <div className="kit-tabs" role="tablist" aria-label={t.tabsLabel}>
          {(['all', 'active', 'dormant', 'leaving'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              className="kit-tab"
              aria-selected={tab === id}
              onClick={() => {
                setTab(id)
                resetPage()
              }}
            >
              {t.tabs[id]}
              <span className="kit-tab-count">{countOf(id)}</span>
            </button>
          ))}
        </div>
        <div className="kit-desk-tools">
          <SearchField
            label={t.searchLabel}
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={(value) => {
              setQuery(value)
              resetPage()
            }}
          />
          <ChoiceMenu
            label={t.gradeLabel}
            value={grade}
            options={(['all', 'vip', 'gold', 'basic'] as const).map((id) => ({ value: id, label: t.grades[id] }))}
            onChange={(value) => {
              setGrade(value as GradeFilter)
              resetPage()
            }}
            className="kit-button kit-button-outline"
            srLabel={false}
          >
            {t.gradeLabel} <span className="kit-desk-filter-value">{t.grades[grade]}</span>
          </ChoiceMenu>
          <div className="kit-desk-push">
            <ChoiceMenu
              label={t.sortLabel}
              value={sort?.key ?? 'date'}
              options={(['date', 'amount', 'name'] as const).map((id) => ({ value: id, label: t.sorts[id] }))}
              onChange={(value) => setSort({ key: value, direction: value === 'name' ? 'ascending' : 'descending' })}
              className="kit-desk-text-button"
            />
          </div>
        </div>
        {notice && (
          <p className="kit-head-sub" role="status">
            {notice}
          </p>
        )}
        <div className="kit-desk-pick-head">
          {picking ? <strong>{t.picked(selected.length)}</strong> : <span>{t.range(range.from, Math.min(shown, rows.length), rows.length)}</span>}
          <button
            type="button"
            className="kit-desk-text-button"
            onClick={() => {
              if (picking) setSelected([])
              setPicking(!picking)
            }}
          >
            {picking ? t.done : t.selectMode}
          </button>
        </div>
        {rows.length === 0 ? (
          <p className="kit-head-sub">{t.empty}</p>
        ) : (
          <table className="kit-table kit-desk-table" data-picking={picking || undefined}>
            <colgroup>
              <col className="kit-desk-col-check" />
              <col />
              <col style={{ '--kit-desk-col': '96px' } as CSSProperties} />
              <col style={{ '--kit-desk-col': '128px' } as CSSProperties} />
              <col style={{ '--kit-desk-col': '144px' } as CSSProperties} />
              <col style={{ '--kit-desk-col': '120px' } as CSSProperties} />
              <col style={{ '--kit-desk-col': '56px' } as CSSProperties} />
            </colgroup>
            <DeskTableHead
              checkState={pageCheckState({ selected, pageIds })}
              onToggleAll={() => setSelected(togglePage({ selected, pageIds }))}
              allLabel={t.pageAll}
              checkLabel={t.selectMode}
              selectedCount={selected.length}
              selectedText={t.picked(selected.length)}
              actions={(['grade', 'message', 'export'] as const).map((id) => (
                <button key={id} type="button" className="kit-button kit-button-outline kit-button-small" onClick={() => bulkAction(t.bulk[id])}>
                  {t.bulk[id]}
                </button>
              ))}
              clearLabel={t.clear}
              onClear={() => setSelected([])}
              span={6}
            >
              <th scope="col">{t.columns.name}</th>
              <th scope="col">{t.columns.grade}</th>
              <SortHeader label={t.columns.date} sortKey="date" sort={sort} onSort={setSort} />
              <SortHeader label={t.columns.amount} sortKey="amount" sort={sort} onSort={setSort} numeric />
              <th scope="col">{t.columns.status}</th>
              <th scope="col" className="kit-desk-menucell">
                <span className="kit-sr">{t.columns.more}</span>
              </th>
            </DeskTableHead>
            <tbody>{visibleRows.map(renderRow)}</tbody>
          </table>
        )}
        <Pager
          total={rows.length}
          page={range.page}
          perPage={PER_PAGE}
          onPage={setPage}
          rangeText={({ from, to, total }) => t.range(from, to, total)}
          label={t.pagerLabel}
          prevLabel={t.prev}
          nextLabel={t.next}
          pageSuffix={t.pageSuffix}
          moreLabel={t.more}
          onMore={() => setShown(shown + PER_PAGE)}
          hasMore={shown < rows.length}
        />
        {picking && (
          <div className="kit-desk-bulkbar">
            {(['grade', 'message', 'export'] as const).map((id) => (
              <button key={id} type="button" className="kit-button kit-button-outline" disabled={selected.length === 0} onClick={() => bulkAction(t.bulk[id])}>
                {t.bulkShort[id]}
              </button>
            ))}
          </div>
        )}
      </DeskShell>
    </div>
  )
}
