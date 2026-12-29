import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { ChoiceMenu, DeskCheck, DeskTableHead, Pager, RowMenu, SortHeader } from '@skills/screen-kit/assets/ScreenKitDesk'
import { BoardFoot, DeskActions, DeskFacts, DeskFrame, DeskLine, DeskNow, DeskWork, Kbd, SideBlock, SideForm, UndoButton, useFollow, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { DeskChoice, WhenAxis, WhenStrip } from '@skills/screen-kit/assets/ScreenKitDeskTable'
import { listMove } from '@skills/screen-kit/assets/deskKeys'
import { pageCheckState, pageRange, toggleId, togglePage, type SortState } from '@skills/screen-kit/assets/deskList'
import { addDays, rhythmOf } from '@skills/screen-kit/assets/deskTable'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { CALLED_TODAY, CUSTOMERS, DISHES, type Customer, type Grade } from './customerData'
import { dayText, fullDayText, SHOP, shopNav, TODAY, weekdayText, wonText } from './manageShop'

/* 고객 관리 — 단체로 시키는 서른 곳에 "주문할 때가 됐나"를 묻는 화면.
 * 하루에 가장 많이 하는 처리: 때가 지난 고객에게 전화하고 결과를 적는다. 가장 큰 면의 축: 고객 × 지난 여섯 달의 주문한 때.
 * 막대 하나가 주문 한 번이고 높이가 금액이다. 시켰어야 할 때에 점선 상자가 서고, 오늘 선까지의 옅은 면이 늦은 만큼이다.
 * 처음 정렬이 곧 일하는 차례다(지난 날이 많은 순). 통화 결과는 전화한 사람만 아는 일이라 비워 두고, 채운 버튼은 "전화하기"에서 "결과 적기"로 바뀐다 —
 * 전화하지 않은 결과가 Enter 한 번에 적히면 오늘 전화 수와 받은 주문이 모두 거짓이 된다 */

type TabId = 'all' | 'due' | 'dormant' | 'leaving'
type Result = 'ordered' | 'again' | 'missed'
/** put은 전화하지 않고 미룬 것 — 오늘 전화한 수에 넣지 않는다 */
type Called = { at: string; result: Result | 'put'; day: string; servings?: number; note?: string }
type Book = { customers: Customer[]; called: Record<string, Called> }
type Draft = { dialed: boolean; result: Result | null; day: string; servings: number; note: string; checked: boolean }

/** 여섯 달 — 일 년을 넣으면 보름이 8px이라 간격도 늦은 만큼도 읽히지 않는다 */
const AXIS = { from: '2026-06-15', to: '2026-12-14' }
const PER_PAGE = 20
const NOW = '10:40'
const TABS: TabId[] = ['all', 'due', 'dormant', 'leaving']
const GRADES: Grade[] = ['vip', 'gold', 'basic']

const COPY = defineCopy({
  ko: {
    navLabel: '고객 화면 메뉴',
    title: '고객',
    person: { seat: '사무실', name: '한지우' },
    date: '11월 30일 월요일',
    search: '고객 찾기',
    searchHint: '이름, 회사, 번호',
    todayCalls: '오늘 전화',
    todayOf: (n: number) => ` / ${n}명`,
    todayOrders: '받은 주문',
    servings: (n: number) => `${n}인분`,
    tabsLabel: '고객 묶음',
    tabs: { all: '전체', due: '전화할 고객', dormant: '휴면', leaving: '탈퇴 요청' },
    grade: '등급',
    grades: { all: '전체', vip: 'VIP', gold: '골드', basic: '일반' },
    undo: '되돌리기',
    export: '파일로 내보내기',
    add: '고객 추가',
    columns: { name: '이름', company: '회사', grade: '등급', when: '주문한 때', last: '최근 주문', turn: '전화할 때', amount: '1년 금액', more: '더 보기' },
    personal: '개인',
    sortLabel: '정렬',
    sorts: { turn: '전화할 때가 된 순', last: '최근 주문순', amount: '1년 금액순', name: '이름순' },
    month: (n: number) => `${n}월`,
    strip: ({ count, last, next }: { count: number; last: string; next: string | null }) => `지난 1년 ${count}번, 마지막 ${last}${next ? `, 다음 예상 ${next}` : ''}`,
    noOrders: '아직 주문이 없어요',
    turn: { late: (n: number) => `${n}일 지남`, today: '오늘', dormant: '휴면', leaving: '탈퇴 요청', ordered: (day: string) => `${day} 배달`, again: (day: string) => `${day} 다시`, missed: '오후에 다시', none: '첫 주문 전' },
    pageAll: '이 쪽 모두 고르기',
    pick: (name: string) => `${name} 고르기`,
    picked: (n: number) => `${n}명 고름`,
    clear: '고르기 풀기',
    bulk: { grade: '등급 바꾸기', later: '전화 미루기', export: '내보내기' },
    rowMore: (name: string) => `${name} 더 보기`,
    row: { memo: '메모 남기기', leave: '탈퇴 요청으로 옮기기' },
    range: (from: number, to: number, total: number) => `${total}명 중 ${from}–${to}`,
    pager: '고객 목록 쪽',
    prev: '이전 쪽',
    next: '다음 쪽',
    pageSuffix: '쪽',
    more: '더 보기',
    pickMode: '여럿 고르기',
    done: '끝내기',
    empty: '맞는 고객이 없어요. 찾는 말이나 등급을 바꿔 보세요.',
    legend: { mark: '주문 한 번, 높이는 금액', late: '시켰어야 할 때', next: '다음 예상', now: '오늘' },
    side: '고른 고객',
    back: '고객 목록',
    blocks: { due: '지금 전화할 고객', done: '오늘 전화한 고객', put: '전화를 미룬 고객', later: '아직 때가 아닌 고객', dormant: '휴면 고객', leaving: '탈퇴를 요청한 고객', new: '새 고객' },
    order: (n: number, total: number) => `${total}명 중 ${n}번째`,
    call: (name: string, phone: string) => `${name}에게 전화, ${phone}`,
    why: {
      habit: ({ dish, servings, usual }: { dish: string; servings: number; usual: number }) => `${dish} ${servings}인분 안팎을 보통 ${usual}일마다 시켜요.`,
      gap: (day: string, gone: number) => (gone === 0 ? `마지막 주문이 오늘이에요.` : `마지막이 ${day}, 그 뒤로 ${gone}일이 비었어요.`),
      later: (day: string) => `다음은 ${day}쯤이에요.`,
      ordered: (at: string, day: string) => `오늘 ${at}에 주문을 받았어요. ${day}에 배달해요.`,
      again: (at: string, day: string) => `오늘 ${at}에 통화했어요. ${day}에 다시 걸기로 했어요.`,
      missed: (at: string) => `오늘 ${at}에 걸었는데 받지 않았어요. 오후 3시에 다시 올라와요.`,
      put: (day: string) => `아직 전화하지 않았어요. ${day}에 다시 올라와요.`,
      none: '아직 주문이 없어요. 첫 주문부터 간격을 셈해요.',
      left: (day: string) => `${day}에 탈퇴를 요청했어요.`,
    },
    resultLabel: '통화 결과',
    results: { ordered: '주문 받음', again: '다시 걸기', missed: '안 받음', put: '전화 미룸' },
    askResult: '통화 결과를 먼저 골라 주세요',
    dayLabel: '받을 날',
    againLabel: '다시 걸 날',
    servingsLabel: '몇 인분',
    dishServings: (dish: string, n: number) => `${dish} ${n}인분`,
    missedHint: '오후 3시에 목록 맨 위로 다시 올라와요.',
    noteLabel: '통화 메모',
    noteHint: '한 줄 메모',
    dial: '전화하기',
    save: '결과 적기',
    saveAgain: '다시 적기',
    skip: (weekday: string) => `${weekday}요일로 미루기`,
    skipNext: '건너뛰기',
    leaveCheck: '남은 주문이 없는 것을 봤어요',
    leave: '탈퇴 처리',
    keep: '요청 거두기',
    did: {
      ordered: (name: string, day: string) => `${name}, ${day} 주문을 적었어요`,
      again: (name: string, day: string) => `${name}, ${day}에 다시 걸어요`,
      missed: (name: string) => `${name}, 오후에 다시 걸어요`,
      skip: (name: string, day: string) => `${name}, ${day}로 미뤘어요`,
      leave: (name: string) => `${name} 탈퇴를 처리했어요`,
      keep: (name: string) => `${name} 요청을 거뒀어요`,
      leaving: (name: string) => `${name}, 탈퇴 요청으로 옮겼어요`,
      memo: (name: string) => `${name} 메모를 남겼어요`,
      grade: (n: number, grade: string) => `${n}명을 ${grade}로 바꿨어요`,
      later: (n: number, day: string) => `${n}명 전화를 ${day}로 미뤘어요`,
      add: (name: string) => `${name} 고객을 더했어요`,
      undone: (what: string) => `되돌렸어요: ${what}`,
    },
    orders: '지난 주문',
    ordersOf: (n: number) => `1년 ${n}번`,
    calls: '통화와 메모',
    memoSave: '남기기',
    today: '오늘',
    memo: '메모',
    facts: { place: '배송지' },
    form: { title: '새 고객', name: '이름', phone: '전화번호', company: '회사(없으면 비워 두세요)', save: '고객 더하기', cancel: '그만두기' },
    now: { label: (n: number) => `전화할 고객 ${n}명`, late: (n: number, usual: number) => `보통 ${usual}일마다, ${n}일 지남`, call: '전화하기', none: '오늘 걸 전화를 다 했어요' },
    keysLabel: '단축키',
    keys: [
      ['Enter', '전화하기, 결과 적고 다음 고객'],
      ['1 2 3', '주문 받음, 다시 걸기, 안 받음'],
      ['↑ ↓', '위아래 고객'],
      ['X', '여럿 고르기'],
      ['Ctrl K', '고객 찾기'],
      ['Ctrl Z', '되돌리기'],
    ] as [string, string][],
  },
  en: {
    navLabel: 'Menu, customers',
    title: 'Customers',
    person: { seat: 'Office', name: 'Jiwoo' },
    date: 'Mon, Nov 30',
    search: 'Find a customer',
    searchHint: 'Name or company',
    todayCalls: 'Calls today',
    todayOf: (n: number) => ` / ${n}`,
    todayOrders: 'Orders taken',
    servings: (n: number) => `${n} servings`,
    tabsLabel: 'Customer groups',
    tabs: { all: 'All', due: 'To call', dormant: 'Dormant', leaving: 'Leaving' },
    grade: 'Tier',
    grades: { all: 'All', vip: 'VIP', gold: 'Gold', basic: 'Basic' },
    undo: 'Undo',
    export: 'Export to a file',
    add: 'Add customer',
    columns: { name: 'Name', company: 'Company', grade: 'Tier', when: 'When they ordered', last: 'Last order', turn: 'Call', amount: 'Past year', more: 'More' },
    personal: 'Individual',
    sortLabel: 'Sort',
    sorts: { turn: 'Due to call', last: 'Last order', amount: 'Past year', name: 'By name' },
    month: (n: number) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][n - 1],
    strip: ({ count, last, next }: { count: number; last: string; next: string | null }) => `${count} orders in the past year, last ${last}${next ? `, next expected ${next}` : ''}`,
    noOrders: 'No orders yet',
    turn: { late: (n: number) => `${n} d late`, today: 'Today', dormant: 'Dormant', leaving: 'Leaving', ordered: (day: string) => `${day} drop`, again: (day: string) => `${day} again`, missed: 'This pm', none: 'No order yet' },
    pageAll: 'Select everyone on this page',
    pick: (name: string) => `Select ${name}`,
    picked: (n: number) => `${n} selected`,
    clear: 'Clear',
    bulk: { grade: 'Change tier', later: 'Call later', export: 'Export' },
    rowMore: (name: string) => `More for ${name}`,
    row: { memo: 'Add a note', leave: 'Move to leaving' },
    range: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
    pager: 'Customer list pages',
    prev: 'Previous page',
    next: 'Next page',
    pageSuffix: '',
    more: 'Show more',
    pickMode: 'Select',
    done: 'Done',
    empty: 'No customers match. Try another search or tier.',
    legend: { mark: 'One order, by amount', late: 'Was due', next: 'Next expected', now: 'Today' },
    side: 'Selected customer',
    back: 'Customer list',
    blocks: { due: 'Call now', done: 'Called today', put: 'Call moved', later: 'Not due yet', dormant: 'Dormant customer', leaving: 'Asked to leave', new: 'New customer' },
    order: (n: number, total: number) => `${n} of ${total}`,
    call: (name: string, phone: string) => `Call ${name}, ${phone}`,
    why: {
      habit: ({ dish, servings, usual }: { dish: string; servings: number; usual: number }) => `About ${servings} × ${dish.toLowerCase()} every ${usual} days.`,
      gap: (day: string, gone: number) => (gone === 0 ? 'Last ordered today.' : `Last on ${day}, nothing for ${gone} days since.`),
      later: (day: string) => `Next around ${day}.`,
      ordered: (at: string, day: string) => `Took the order at ${at} today. Delivery on ${day}.`,
      again: (at: string, day: string) => `Spoke at ${at} today. We call back on ${day}.`,
      missed: (at: string) => `Called at ${at} today, no answer. Back on the list at 3 pm.`,
      put: (day: string) => `Not called yet. Back on the list on ${day}.`,
      none: 'No orders yet. The gap is counted from the first one.',
      left: (day: string) => `Asked to leave on ${day}.`,
    },
    resultLabel: 'Call result',
    results: { ordered: 'Ordered', again: 'Call back', missed: 'No answer', put: 'Call moved' },
    askResult: 'Pick the call result first',
    dayLabel: 'Delivery day',
    againLabel: 'Call back on',
    servingsLabel: 'Servings',
    dishServings: (dish: string, n: number) => `${dish} × ${n}`,
    missedHint: 'Back at the top of the list at 3 pm.',
    noteLabel: 'Call note',
    noteHint: 'One-line note',
    dial: 'Call',
    save: 'Log the result',
    saveAgain: 'Log again',
    skip: (weekday: string) => `Move to ${weekday}`,
    skipNext: 'Skip',
    leaveCheck: 'I checked there are no open orders',
    leave: 'Close the account',
    keep: 'Withdraw request',
    did: {
      ordered: (name: string, day: string) => `${name}: order for ${day} logged`,
      again: (name: string, day: string) => `${name}: call back on ${day}`,
      missed: (name: string) => `${name}: trying again this afternoon`,
      skip: (name: string, day: string) => `${name}: moved to ${day}`,
      leave: (name: string) => `Closed ${name}’s account`,
      keep: (name: string) => `${name} is staying`,
      leaving: (name: string) => `Moved ${name} to leaving`,
      memo: (name: string) => `Note added for ${name}`,
      grade: (n: number, grade: string) => `${n} moved to ${grade}`,
      later: (n: number, day: string) => `${n} calls moved to ${day}`,
      add: (name: string) => `Added ${name}`,
      undone: (what: string) => `Undone: ${what}`,
    },
    orders: 'Past orders',
    ordersOf: (n: number) => `${n} this year`,
    calls: 'Calls and notes',
    memoSave: 'Add',
    today: 'Today',
    memo: 'Note',
    facts: { place: 'Deliver to' },
    form: { title: 'New customer', name: 'Name', phone: 'Phone', company: 'Company (leave blank if none)', save: 'Add customer', cancel: 'Cancel' },
    now: { label: (n: number) => `${n} to call`, late: (n: number, usual: number) => `Every ${usual} days, ${n} days late`, call: 'Call', none: 'All calls are done for today' },
    keysLabel: 'Shortcuts',
    keys: [
      ['Enter', 'Call, then log and go to next'],
      ['1 2 3', 'Ordered, call back, no answer'],
      ['↑ ↓', 'Previous or next customer'],
      ['X', 'Select several'],
      ['Ctrl K', 'Find a customer'],
      ['Ctrl Z', 'Undo'],
    ] as [string, string][],
  },
})

const RESULTS: Result[] = ['ordered', 'again', 'missed']

/** 한 고객의 셈 — 표의 줄·차례·옆 칸이 모두 이것을 읽는다 */
const readCustomer = ({ customer, called }: { customer: Customer; called?: Called }) => {
  const rhythm = rhythmOf({ dates: customer.orders.map((order) => order.date), today: TODAY })
  const amount = customer.orders.reduce((sum, order) => sum + order.amount, 0)
  const late = rhythm.late ?? -Infinity
  const kind = called ? (called.result === 'put' ? 'put' : 'done') : customer.status === 'leaving' ? 'leaving' : customer.status === 'dormant' ? 'dormant' : customer.orders.length === 0 ? 'new' : late >= 0 ? 'due' : 'later'
  // 보통 간격의 두 배가 비면 이미 다른 곳에서 시키고 있을 수 있다 — 빨강은 이 한도를 넘긴 줄에만
  const over = kind === 'due' && rhythm.usual !== null && rhythm.gone !== null && rhythm.gone >= rhythm.usual * 2
  return { customer, called, rhythm, amount, late, kind, over } as const
}
type Read = ReturnType<typeof readCustomer>

const TURN: Record<Read['kind'], number> = { due: 0, leaving: 1, done: 2, put: 3, new: 4, later: 5, dormant: 6 }
const byTurn = (a: Read, b: Read) => TURN[a.kind] - TURN[b.kind] || (a.called ? (a.called?.day ?? '').localeCompare(b.called?.day ?? '') : b.late - a.late)

/** 내일부터 열흘 — 월요일은 가게가 열지만 화요일은 쉰다(사이트의 쉬는 날과 같다) */
const DAYS = Array.from({ length: 10 }, (_, index) => addDays(TODAY, index + 1)).filter((iso) => weekdayText({ iso, lang: 'en' }) !== 'Tue')
const nextSameWeekday = (iso: string | null) => DAYS.find((day) => iso !== null && weekdayText({ iso: day, lang: 'en' }) === weekdayText({ iso, lang: 'en' })) ?? DAYS[0]

/** 옆 칸의 처음 값 — 이미 적은 고객은 적힌 대로, 아니면 결과를 비운다. 날과 인분은 "주문 받음"을 고른 뒤에 권하는 값이다 */
const blankDraft = ({ customer, called, rhythm }: Read): Draft => {
  const usual = { day: nextSameWeekday(rhythm.last), servings: customer.orders.at(-1)?.servings ?? 10, checked: false }
  if (!called || called.result === 'put') return { ...usual, dialed: false, result: null, note: '' }
  return { ...usual, dialed: true, result: called.result, day: called.day, servings: called.servings ?? usual.servings, note: called.note ?? '' }
}

const TickIcon = () => (
  <svg width="7" height="16" viewBox="0 0 7 16" aria-hidden="true">
    <path d="M3.5 3v10" stroke="currentColor" />
  </svg>
)

const MarkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 14V8M8 14V2M13 14V5" stroke="var(--kit-desk-board-have, currentColor)" strokeWidth="3" opacity="0.6" />
  </svg>
)

export const CustomersScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  // 영어는 이름과 회사가 길어 때 띠가 좁아진다 — 보름이 16px은 되게 최근 주문 열을 한 단 먼저 뺀다
  const spare = lang === 'en' ? 'early' : ''
  const day = (iso: string) => dayText({ iso, lang })
  const { state: book, act, undo, count: undoCount, last } = useUndo<Book>({ customers: CUSTOMERS, called: CALLED_TODAY })
  const [tab, setTab] = useState<TabId>('all')
  const [query, setQuery] = useState('')
  const [grade, setGrade] = useState<'all' | Grade>('all')
  const [sort, setSort] = useState<SortState>({ key: 'turn', direction: 'descending' })
  const [page, setPage] = useState(1)
  const [shown, setShown] = useState(PER_PAGE)
  const [selected, setSelected] = useState<string[]>([])
  const [picking, setPicking] = useState(false)
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [sideOpen, setSideOpen] = useState(false)
  const [note, setNote] = useState<{ text: string; back?: boolean } | null>(null)
  // 적다 만 통화는 고객마다 남긴다 — 다른 고객을 보고 돌아와도 전화한 것을 잊지 않는다
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const screenRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const memoRef = useRef<HTMLInputElement>(null)
  const dialRef = useRef<HTMLAnchorElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)
  const press = usePressGate()

  const reads = book.customers.map((customer) => readCustomer({ customer, called: book.called[customer.id] }))
  const due = reads.filter((read) => read.kind === 'due').sort(byTurn)
  const calls = Object.values(book.called).filter((call) => call.result !== 'put')
  const callTotal = due.length + calls.length
  const largest = Math.max(...reads.flatMap((read) => read.customer.orders.map((order) => order.amount)))

  const needle = query.trim().toLowerCase()
  const matched = reads.filter(
    ({ customer }) =>
      (grade === 'all' || customer.grade === grade) && (!needle || [customer.name[lang], customer.company?.[lang] ?? '', customer.phone].some((text) => text.toLowerCase().includes(needle))),
  )
  const inTab = (id: TabId) => matched.filter((read) => id === 'all' || read.kind === id)
  const way = sort?.direction === 'ascending' ? 1 : -1
  const rows = inTab(tab).sort((a, b) => {
    if (sort?.key === 'amount') return (a.amount - b.amount) * way
    if (sort?.key === 'last') return (a.rhythm.last ?? '').localeCompare(b.rhythm.last ?? '') * way
    if (sort?.key === 'name') return a.customer.name[lang].localeCompare(b.customer.name[lang], lang) * way
    return byTurn(a, b) * -way
  })
  const range = pageRange({ total: rows.length, page, perPage: PER_PAGE })
  const visible = shown > PER_PAGE ? rows.slice(0, shown) : rows.slice(range.from - 1, range.to)
  const pageIds = visible.map((read) => read.customer.id)
  const current = rows.find((read) => read.customer.id === currentId) ?? visible[0] ?? null
  useFollow({ ref: listRef, current: current?.customer.id })

  const form = current && (drafts[current.customer.id] ?? blankDraft(current))
  const fillFor = (read: Read, part: Partial<Draft>) => setDrafts((now) => ({ ...now, [read.customer.id]: { ...(now[read.customer.id] ?? blankDraft(read)), ...part } }))
  const fill = (part: Partial<Draft>) => current && fillFor(current, part)
  const dropDraft = (id: string) => setDrafts((now) => Object.fromEntries(Object.entries(now).filter(([key]) => key !== id)))
  // back이면 결과 뒤에 되돌리기가 선다 — 되돌렸다는 말이나 부탁하는 말에는 붙이지 않는다
  const say = (text: string, back = true) => setNote({ text, back })
  // 이미 적은 통화를 바꾼 것이 없으면 다시 적지 않는다 — 고르기만 하고 Enter를 누르면 같은 기록이 하나 더 생긴다
  const written = current?.called
  const same = Boolean(written && written.result !== 'put' && form && form.result === written.result && form.day === written.day && (written.result !== 'ordered' || form.servings === written.servings) && form.note.trim() === (written.note ?? ''))

  const goTo = (id: string) => {
    setCurrentId(id)
    setAdding(false)
    const index = rows.findIndex((read) => read.customer.id === id)
    if (index >= 0 && shown <= PER_PAGE) setPage(Math.floor(index / PER_PAGE) + 1)
  }
  // 결과 칸에 있던 초점은 새 고객의 "전화하기"로 — 라디오에 남으면 아래 화살표가 다음 고객이 아니라 걸지도 않은 전화의 결과를 고른다
  const leaveFill = () => {
    if (document.activeElement?.closest('.kit-desk-fill')) setTimeout(() => (dialRef.current ?? saveRef.current)?.focus({ preventScroll: true }))
  }
  const nextDue = (id: string) => due.find((read) => read.customer.id !== id)?.customer.id

  const log = ({ id, result, on, servings, text }: { id: string; result: Result; on: string; servings: number; text: string }) => {
    const read = reads.find((item) => item.customer.id === id)
    if (!read) return
    const name = read.customer.name[lang]
    const label = result === 'ordered' ? t.did.ordered(name, day(on)) : result === 'again' ? t.did.again(name, day(on)) : t.did.missed(name)
    act(label, (now) => ({ ...now, called: { ...now.called, [id]: { at: NOW, result, day: on, servings: result === 'ordered' ? servings : undefined, note: text.trim() || undefined } } }), id)
    say(label)
    dropDraft(id)
    leaveFill()
    const next = nextDue(id)
    if (read.kind === 'due' && next) goTo(next)
    else setCurrentId(id)
  }
  /** 결과 칸으로 — 고르지 않은 결과를 대신 정하지 않는다 */
  const askResult = () => {
    say(t.askResult, false)
    screenRef.current?.querySelector<HTMLInputElement>('.kit-desk-choice input')?.focus()
  }
  const dial = (read: Read) => {
    // 초점이 있던 링크가 같은 자리의 버튼으로 바뀐다 — 초점도 그 버튼으로 옮긴다
    const held = document.activeElement === dialRef.current
    fillFor(read, { dialed: true })
    if (held) setTimeout(() => saveRef.current?.focus())
  }
  const saveCall = () => {
    if (!current || !form || adding || same) return
    if (current.kind === 'leaving') {
      if (form.checked) closeAccount(current.customer)
      return
    }
    if (!form.result) return askResult()
    log({ id: current.customer.id, result: form.result, on: form.day, servings: form.servings, text: form.note })
  }
  const putOff = DAYS[0]
  const skip = (customer: Customer) => {
    const label = t.did.skip(customer.name[lang], day(putOff))
    act(label, (now) => ({ ...now, called: { ...now.called, [customer.id]: { at: NOW, result: 'put', day: putOff } } }), customer.id)
    say(label)
    dropDraft(customer.id)
    leaveFill()
    const next = nextDue(customer.id)
    if (next) goTo(next)
  }
  const closeAccount = (customer: Customer) => {
    const label = t.did.leave(customer.name[lang])
    act(label, (now) => ({ ...now, customers: now.customers.filter((item) => item.id !== customer.id) }), customer.id)
    say(label)
    setSelected(selected.filter((id) => id !== customer.id))
    const next = rows.filter((read) => read.kind === 'leaving' && read.customer.id !== customer.id)[0]?.customer.id ?? due[0]?.customer.id
    if (next) goTo(next)
  }
  const change = ({ customer, label, next }: { customer: Customer; label: string; next: (item: Customer) => Customer }) => {
    act(label, (now) => ({ ...now, customers: now.customers.map((item) => (item.id === customer.id ? next(item) : item)) }), customer.id)
    say(label)
  }
  const addMemo = () => {
    const text = form?.note.trim()
    if (!current || !text) return
    const { customer } = current
    change({
      customer,
      label: t.did.memo(customer.name[lang]),
      next: (item) => ({ ...item, calls: [{ date: TODAY, by: { ko: '한지우', en: 'Jiwoo' }, text: { ko: text, en: text } }, ...item.calls] }),
    })
    fill({ note: '' })
  }
  const addCustomer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const value = (key: string) => String(data.get(key) ?? '').trim()
    if (!value('name') || !value('phone')) return
    const id = `new-${book.customers.length + undoCount}`
    const both = (text: string) => ({ ko: text, en: text })
    const label = t.did.add(value('name'))
    const customer: Customer = { id, name: both(value('name')), company: value('company') ? both(value('company')) : null, grade: 'basic', status: 'active', joined: 2026, phone: value('phone'), place: both(''), memo: null, calls: [], orders: [] }
    act(label, (now) => ({ ...now, customers: [customer, ...now.customers] }), id)
    say(label)
    setTab('all')
    setAdding(false)
    setCurrentId(id)
  }
  const takeBack = () => {
    const back = undo()
    if (!back) return
    say(t.did.undone(back.label), false)
    if (!back.id) return
    dropDraft(back.id)
    leaveFill()
    goTo(back.id)
  }
  const exportFile = (list: Read[]) => {
    const lines = [Object.values([t.columns.name, t.columns.company, t.columns.grade, t.columns.last, t.columns.amount]), ...list.map(({ customer, rhythm, amount }) => [customer.name[lang], customer.company?.[lang] ?? t.personal, t.grades[customer.grade], rhythm.last ?? '', amount])]
    const url = URL.createObjectURL(new Blob([`\uFEFF${lines.map((line) => line.join(',')).join('\n')}`], { type: 'text/csv' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: 'customers.csv' })
    link.click()
    URL.revokeObjectURL(url)
  }
  const move = (key: 'ArrowDown' | 'ArrowUp') => {
    const next = listMove({ key, index: rows.findIndex((read) => read.customer.id === current?.customer.id), count: rows.length })
    if (next !== null) goTo(rows[next].customer.id)
  }
  // 결과를 골랐으면 이미 통화한 것이다(자리 전화로 걸었을 때)
  const pickResult = (result: Result) => {
    if (!current || current.kind === 'leaving') return
    if (note && !note.back) setNote(null) // "결과를 먼저 골라 주세요"는 고르는 순간 할 일이 끝난 말이다
    fill({ result, dialed: true, day: written?.result === result ? written.day : result === 'again' ? DAYS[0] : nextSameWeekday(current.rhythm.last) })
  }

  useHotkeys(
    {
      Enter: () => (dialRef.current ? dialRef.current.click() : press(saveCall)),
      ArrowDown: () => move('ArrowDown'),
      ArrowUp: () => move('ArrowUp'),
      '1': () => pickResult('ordered'),
      '2': () => pickResult('again'),
      '3': () => pickResult('missed'),
      X: () => current && setSelected(toggleId({ selected, id: current.customer.id })),
      'Ctrl+K': () => screenRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus(),
      'Ctrl+Z': takeBack,
    },
    { within: screenRef },
  )

  const resetPage = () => {
    setPage(1)
    setShown(PER_PAGE)
    setCurrentId(null)
  }

  const turnCell = (read: Read) => {
    if (read.called?.result === 'missed') return t.turn.missed
    if (read.called?.result === 'put') return day(read.called.day)
    if (read.called) return t.turn[read.called.result](day(read.called.day))
    if (read.kind === 'leaving')
      return (
        <span className="kit-status" data-attention="">
          {t.turn.leaving}
        </span>
      )
    if (read.kind === 'dormant') return t.turn.dormant
    if (read.kind === 'new' || !read.rhythm.next) return t.turn.none
    if (read.kind === 'due') return <span className={read.over ? 'kit-over' : 'kit-desk-em'}>{read.late === 0 ? t.turn.today : t.turn.late(read.late)}</span>
    return day(read.rhythm.next)
  }

  const strip = (read: Read) => {
    const { customer, called, rhythm } = read
    const mark = (date: string, amount: number) => ({ date, size: Math.sqrt(amount / largest) })
    const marks = customer.orders.map((order) => mark(order.date, order.amount))
    // 방금 받은 주문은 오늘 선 오른쪽에 막대로 선다
    if (called?.result === 'ordered') marks.push(mark(called.day, (called.servings ?? 0) * DISHES[customer.orders.at(-1)?.dish ?? 'j'].unit))
    const next = called || read.kind === 'dormant' || read.kind === 'leaving' ? null : rhythm.next
    const inside = next && next <= AXIS.to ? next : null
    return (
      <WhenStrip
        {...AXIS}
        today={TODAY}
        marks={marks}
        next={inside}
        label={rhythm.last ? t.strip({ count: customer.orders.length, last: day(rhythm.last), next: inside && day(inside) }) : t.noOrders}
      />
    )
  }

  const renderRow = (read: Read) => {
    const { customer } = read
    const name = customer.name[lang]
    const isPicked = selected.includes(customer.id)
    const isOpen = !adding && customer.id === current?.customer.id
    return (
      <tr key={customer.id} data-selected={isPicked || undefined} data-open={isOpen || undefined}>
        <td className="kit-desk-checkcell">
          <DeskCheck checked={isPicked} onChange={() => setSelected(toggleId({ selected, id: customer.id }))} label={t.pick(name)} />
        </td>
        <td className="kit-table-name">
          <button
            type="button"
            className="kit-desk-open"
            data-id={customer.id}
            data-hotkey-through={isOpen || undefined}
            aria-current={isOpen ? 'true' : undefined}
            onClick={() => {
              goTo(customer.id)
              setSideOpen(true)
            }}
          >
            {name}
          </button>
        </td>
        <td className="kit-table-sub">{customer.company?.[lang] ?? t.personal}</td>
        <td className={customer.grade === 'vip' ? 'kit-desk-em' : 'kit-table-sub'}>
          {t.grades[customer.grade]}
        </td>
        <td className="kit-when-cell">{strip(read)}</td>
        <td data-spare={spare} className="kit-table-sub">{read.rhythm.last ? day(read.rhythm.last) : ''}</td>
        <td>{turnCell(read)}</td>
        <td className="kit-table-key kit-table-num">{read.amount > 0 ? wonText({ amount: read.amount, lang }) : ''}</td>
        <td className="kit-desk-menucell">
          <RowMenu
            label={t.rowMore(name)}
            items={[
              {
                label: t.row.memo,
                onSelect: () => {
                  goTo(customer.id)
                  setSideOpen(true)
                  setTimeout(() => memoRef.current?.focus())
                },
              },
              { label: t.skip(weekdayText({ iso: putOff, lang })), onSelect: () => skip(customer) },
              ...(customer.status === 'leaving'
                ? []
                : [
                    {
                      label: t.row.leave,
                      tone: 'danger' as const,
                      onSelect: () => {
                        change({ customer, label: t.did.leaving(name), next: (item) => ({ ...item, status: 'leaving', leave: { date: TODAY, why: { ko: '', en: '' } } }) })
                        setCurrentId(customer.id)
                      },
                    },
                  ]),
            ]}
          />
        </td>
      </tr>
    )
  }

  const bulk = (
    <>
      <ChoiceMenu
        label={t.bulk.grade}
        value=""
        options={GRADES.map((id) => ({ value: id, label: t.grades[id] }))}
        onChange={(value) => {
          const label = t.did.grade(selected.length, t.grades[value as Grade])
          act(label, (now) => ({ ...now, customers: now.customers.map((item) => (selected.includes(item.id) ? { ...item, grade: value as Grade } : item)) }))
          say(label)
        }}
        className="kit-button kit-button-outline kit-button-small"
        srLabel={false}
        prefer="start"
      >
        {t.bulk.grade}
      </ChoiceMenu>
      <ChoiceMenu
        label={t.bulk.later}
        value=""
        options={DAYS.slice(0, 5).map((iso) => ({ value: iso, label: fullDayText({ iso, lang }) }))}
        onChange={(iso) => {
          const label = t.did.later(selected.length, day(iso))
          act(label, (now) => ({ ...now, called: { ...now.called, ...Object.fromEntries(selected.map((id) => [id, { at: NOW, result: 'put' as const, day: iso }])) } }))
          say(label)
          setSelected([])
        }}
        className="kit-button kit-button-outline kit-button-small"
        srLabel={false}
        prefer="start"
      >
        {t.bulk.later}
      </ChoiceMenu>
      <button type="button" className="kit-button kit-button-outline kit-button-small" onClick={() => exportFile(reads.filter((read) => selected.includes(read.customer.id)))}>
        {t.bulk.export}
      </button>
    </>
  )

  const why = (read: Read): ReactNode => {
    const { rhythm, called, customer } = read
    if (called?.result === 'missed') return t.why.missed(called.at)
    if (called?.result === 'put') return t.why.put(fullDayText({ iso: called.day, lang }))
    if (called) return t.why[called.result](called.at, fullDayText({ iso: called.day, lang }))
    if (customer.leave)
      return (
        <>
          {t.why.left(day(customer.leave.date))} {customer.leave.why[lang]}
        </>
      )
    if (!rhythm.last || rhythm.usual === null || rhythm.gone === null) return t.why.none
    const lastOrder = customer.orders[customer.orders.length - 1]
    return (
      <>
        {t.why.habit({ dish: DISHES[lastOrder.dish].name[lang], servings: lastOrder.servings, usual: rhythm.usual })} {read.kind === 'later' && rhythm.next ? t.why.later(day(rhythm.next)) : t.why.gap(day(rhythm.last), rhythm.gone)}
      </>
    )
  }

  const addForm = (
    <SideForm title={t.form.title} onSubmit={addCustomer} onCancel={() => setAdding(false)}>
      {(['name', 'phone', 'company'] as const).map((key) => (
        <label key={key} className="kit-search">
          <span className="kit-sr">{t.form[key]}</span>
          <input className="kit-search-input" name={key} placeholder={t.form[key]} required={key !== 'company'} autoComplete="off" type={key === 'phone' ? 'tel' : 'text'} />
        </label>
      ))}
      <div className="kit-act-main">
        <button type="submit" className="kit-button">
          {t.form.save}
        </button>
        <button type="button" className="kit-button kit-button-outline" onClick={() => setAdding(false)}>
          {t.form.cancel}
        </button>
      </div>
    </SideForm>
  )

  const sideOf = (read: Read) => {
    const { customer, kind } = read
    const name = customer.name[lang]
    const place = due.findIndex((item) => item.customer.id === customer.id)
    const dish = DISHES[customer.orders.at(-1)?.dish ?? 'j'].name[lang]
    const base = customer.orders.at(-1)?.servings ?? 10
    const leaving = kind === 'leaving'
    // 전화하기 전의 메모는 통화 기록이 아니다 — 그것만 남긴다
    const noteOnly = leaving || !form?.dialed
    const blank = form?.result ? undefined : ({ 'data-blank': true } as const)
    return (
      <>
        <SideBlock title={t.blocks[kind]} end={place >= 0 ? t.order(place + 1, due.length) : t.grades[customer.grade]}>
          <DeskActions
            name={
              <>
                {name} {customer.company && <small>{customer.company[lang]}</small>}
              </>
            }
            under={
              <a className="kit-pick-call" href={`tel:${customer.phone}`} aria-label={t.call(name, customer.phone)} onClick={() => !leaving && dial(read)}>
                {customer.phone}
              </a>
            }
            why={why(read)}
            confirm={
              leaving && form ? (
                <>
                  <DeskCheck checked={form.checked} onChange={(checked) => fill({ checked })} />
                  {t.leaveCheck}
                </>
              ) : undefined
            }
            main={
              <>
                {form && (
                  <form
                    className="kit-desk-fill"
                    onSubmit={(event) => {
                      event.preventDefault()
                      press(noteOnly ? addMemo : saveCall)
                    }}
                  >
                    {!leaving && (
                      <>
                        <DeskChoice label={t.resultLabel} value={form.result} options={RESULTS.map((id) => ({ value: id, label: t.results[id] }))} onChange={pickResult} />
                        <div className="kit-desk-fill-row" style={lang === 'en' ? vars({ '--kit-desk-fill-cols': '9fr 11fr' }) : undefined}>
                          {form.result === 'missed' ? (
                            t.missedHint
                          ) : (
                            <>
                              <ChoiceMenu
                                label={form.result === 'again' ? t.againLabel : t.dayLabel}
                                value={form.result ? form.day : ''}
                                options={DAYS.map((iso) => ({ value: iso, label: fullDayText({ iso, lang }) }))}
                                onChange={(value) => fill({ day: value, result: form.result ?? 'ordered', dialed: true })}
                                srLabel={form.result !== null}
                                buttonProps={blank}
                                prefer="start"
                              >
                                {form.result ? undefined : t.dayLabel}
                              </ChoiceMenu>
                              {form.result !== 'again' && (
                                <ChoiceMenu
                                  label={t.servingsLabel}
                                  value={form.result ? String(form.servings) : ''}
                                  options={[...new Set([-10, -5, 0, 5, 10, 20].map((add) => Math.max(2, base + add)))].map((n) => ({ value: String(n), label: t.dishServings(dish, n) }))}
                                  onChange={(value) => fill({ servings: Number(value), result: 'ordered', dialed: true })}
                                  srLabel={form.result !== null}
                                  buttonProps={blank}
                                >
                                  {form.result ? undefined : t.servingsLabel}
                                </ChoiceMenu>
                              )}
                            </>
                          )}
                        </div>
                      </>
                    )}
                    <div className="kit-desk-fill-note">
                      <label className="kit-search">
                        <span className="kit-sr">{t.noteLabel}</span>
                        <input ref={memoRef} className="kit-search-input" placeholder={t.noteHint} value={form.note} onChange={(event) => fill({ note: event.target.value })} />
                      </label>
                      {noteOnly && form.note.trim() && (
                        <button type="submit" className="kit-desk-text-button">
                          {t.memoSave}
                        </button>
                      )}
                    </div>
                  </form>
                )}
                {leaving || form?.dialed ? (
                  <button
                    ref={saveRef}
                    type="button"
                    className={kind === 'done' ? 'kit-button kit-button-outline' : 'kit-button'}
                    aria-keyshortcuts="Enter"
                    disabled={leaving ? !form?.checked : same}
                    onClick={() => press(saveCall)}
                  >
                    {leaving ? t.leave : kind === 'done' ? t.saveAgain : t.save}
                    <Kbd>Enter</Kbd>
                  </button>
                ) : (
                  <a ref={dialRef} className={kind === 'due' ? 'kit-button' : 'kit-button kit-button-outline'} href={`tel:${customer.phone}`} aria-keyshortcuts="Enter" onClick={() => press(() => dial(read))}>
                    {t.dial}
                    <Kbd>Enter</Kbd>
                  </a>
                )}
              </>
            }
            more={
              leaving ? (
                <button type="button" className="kit-button kit-button-outline" onClick={() => change({ customer, label: t.did.keep(name), next: (item) => ({ ...item, status: 'active', leave: undefined }) })}>
                  {t.keep}
                </button>
              ) : kind === 'due' ? (
                <>
                  <button type="button" className="kit-desk-text-button" onClick={() => press(() => skip(customer))}>
                    {t.skip(weekdayText({ iso: putOff, lang }))}
                  </button>
                  <button type="button" className="kit-desk-text-button" onClick={() => move('ArrowDown')}>
                    {t.skipNext}
                  </button>
                </>
              ) : undefined
            }
            result={note?.text}
            onUndo={note?.back ? takeBack : undefined}
            undoLabel={t.undo}
          />
        </SideBlock>
        <SideBlock title={t.orders} end={t.ordersOf(customer.orders.length)} flush>
          <ul className="kit-lines" style={vars({ '--kit-line': '36px', '--kit-line-anchor': '64px' })}>
            {customer.orders
              .slice(-5)
              .reverse()
              .map((order) => (
                <DeskLine key={order.date} anchor={day(order.date)} name={t.dishServings(DISHES[order.dish].name[lang], order.servings)} end={wonText({ amount: order.amount, lang })} />
              ))}
          </ul>
        </SideBlock>
        <SideBlock title={t.calls}>
          <DeskFacts
            style={{ marginBlockStart: 0 }}
            items={[
              ...(book.called[customer.id] ? [[t.today, [t.results[book.called[customer.id].result], book.called[customer.id].note].filter(Boolean).join(', ')] as [string, string]] : []),
              ...customer.calls.map((call): [string, string] => [call.date === TODAY ? t.today : day(call.date), call.text[lang]]),
              ...(customer.memo ? [[t.memo, customer.memo[lang]] as [string, string]] : []),
              ...(customer.place[lang] ? [[t.facts.place, customer.place[lang]] as [string, string]] : []),
            ]}
          />
        </SideBlock>
      </>
    )
  }

  // 때 띠에는 폭을 적지 않는다 — 보름이 16px은 되게 200 안팎을 남기고, 좁은 창에서는 최근 주문 열이 먼저 빠진다(data-spare).
  // 다른 열이 가져가고 남은 폭을 모두 받아, 창이 좁아져도 표가 옆으로 밀리지 않는다
  const cols = lang === 'ko' ? [40, 72, 108, 48, null, 80, 96, 104, 44] : [40, 116, 132, 52, null, 76, 84, 104, 44]
  const head = due[0]

  return (
    <div className="kit-screen kit-desk" ref={screenRef}>
      <DeskFrame
        kind="side"
        brand={SHOP.brand[lang]}
        nav={shopNav({ current: 'customers', lang })}
        navLabel={t.navLabel}
        navUnder={
          <>
            <p className="kit-work-note">
              {t.todayCalls} <b>{calls.length}</b>
              {t.todayOf(callTotal)}
            </p>
            <p className="kit-work-note">
              {t.todayOrders} <b>{t.servings(calls.reduce((sum, call) => sum + (call.result === 'ordered' ? (call.servings ?? 0) : 0), 0))}</b>
            </p>
          </>
        }
        lead={
          <SearchField
            label={t.search}
            placeholder={t.searchHint}
            value={query}
            onChange={(value) => {
              setQuery(value)
              resetPage()
            }}
          />
        }
        clock={{ date: t.date, time: NOW }}
        user={t.person}
        settings={{ label: SHOP.settings[lang], icon: <Icon name="settings" size={18} /> }}
        keys={t.keys}
        keysLabel={t.keysLabel}
        menu={{ label: SHOP.open[lang], icon: SHOP.icon }}
        mainAs="div"
      >
        <DeskWork
          fit="table"
          title={t.title}
          style={vars({ '--kit-work-side': '376px', '--kit-act-head': '3.5lh' })}
          narrow={{ open: sideOpen || adding, onBack: () => (setSideOpen(false), setAdding(false)), backLabel: t.back }}
          now={
            head && (
              <DeskNow label={t.now.label(due.length)} title={`${head.customer.name[lang]} ${head.customer.company?.[lang] ?? ''}`} sub={t.now.late(head.late, head.rhythm.usual ?? 0)}>
                <a
                  className="kit-button"
                  href={`tel:${head.customer.phone}`}
                  onClick={() => {
                    goTo(head.customer.id)
                    dial(head)
                    setSideOpen(true)
                  }}
                >
                  {t.now.call}
                </a>
              </DeskNow>
            )
          }
          tools={
            <>
              <div className="kit-tabs" role="tablist" aria-label={t.tabsLabel}>
                {TABS.map((id) => (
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
                    {t.tabs[id]} <span className="kit-tab-count">{inTab(id).length}</span>
                  </button>
                ))}
              </div>
              <div className="kit-work-end">
                <ChoiceMenu
                  label={t.grade}
                  value={grade}
                  options={(['all', ...GRADES] as const).map((id) => ({ value: id, label: t.grades[id] }))}
                  onChange={(value) => {
                    setGrade(value as 'all' | Grade)
                    resetPage()
                  }}
                  className="kit-button kit-button-outline kit-button-small"
                  srLabel={false}
                >
                  {t.grade} <span className="kit-desk-filter-value">{t.grades[grade]}</span>
                </ChoiceMenu>
                <UndoButton onUndo={takeBack} count={undoCount} last={last} label={t.undo} />
                <button type="button" className="kit-desk-icon" aria-label={t.export} title={t.export} onClick={() => exportFile(rows)}>
                  <Icon name="download" size={18} />
                </button>
                <button type="button" className="kit-desk-icon" aria-label={t.add} title={t.add} onClick={() => setAdding(true)}>
                  <Icon name="plus" size={18} />
                </button>
              </div>
            </>
          }
          side={adding ? addForm : current && sideOf(current)}
          sideLabel={t.side}
          foot={
            <BoardFoot
              legendLabel={SHOP.marks[lang]}
              legend={[
                { label: t.legend.mark, icon: <MarkIcon /> },
                { mark: 'want', label: t.legend.late },
                { icon: <TickIcon />, label: t.legend.next },
                { mark: 'now', label: t.legend.now },
              ]}
            >
              <Pager
                total={rows.length}
                page={range.page}
                perPage={PER_PAGE}
                onPage={(next) => {
                  setPage(next)
                  setCurrentId(rows[(next - 1) * PER_PAGE]?.customer.id ?? null)
                }}
                rangeText={({ from, to, total }) => t.range(from, to, total)}
                label={t.pager}
                prevLabel={t.prev}
                nextLabel={t.next}
                pageSuffix={t.pageSuffix}
                moreLabel={t.more}
                onMore={() => setShown(shown + PER_PAGE)}
                hasMore={shown < rows.length}
              />
            </BoardFoot>
          }
        >
          <div className="kit-work-scroll" ref={listRef}>
            <div className="kit-desk-pick-head">
              {picking ? (
                <strong>{t.picked(selected.length)}</strong>
              ) : (
                // 표 머리가 없는 폭의 정렬 — 머리의 정렬 버튼과 같은 값을 쓴다
                <select className="kit-desk-sort-select" aria-label={t.sortLabel} value={sort?.key ?? 'turn'} onChange={(event) => setSort({ key: event.target.value, direction: event.target.value === 'name' ? 'ascending' : 'descending' })}>
                  {(['turn', 'last', 'amount', 'name'] as const).map((key) => (
                    <option key={key} value={key}>
                      {t.sorts[key]}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="kit-desk-text-button"
                onClick={() => {
                  setPicking(!picking)
                  setSelected([])
                }}
              >
                {picking ? t.done : t.pickMode}
              </button>
            </div>
            {rows.length === 0 ? (
              <p className="kit-desk-none">{t.empty}</p>
            ) : (
              <table className="kit-table kit-desk-table" data-density="tight" data-picking={picking || undefined}>
                <colgroup>
                  {cols.map((width, index) => (
                    <col key={index} data-spare={index === 5 ? spare : undefined} style={width ? vars({ '--kit-desk-col': `${width}px` }) : undefined} />
                  ))}
                </colgroup>
                <DeskTableHead
                  checkState={pageCheckState({ selected, pageIds })}
                  onToggleAll={() => setSelected(togglePage({ selected, pageIds }))}
                  allLabel={t.pageAll}
                  selectedCount={selected.length}
                  selectedText={t.picked(selected.length)}
                  actions={bulk}
                  clearLabel={t.clear}
                  onClear={() => setSelected([])}
                  span={8}
                  spare={1}
                  spareEarly={spare === 'early'}
                >
                  <SortHeader label={t.columns.name} sortKey="name" sort={sort} onSort={setSort} first="ascending" />
                  <th scope="col">{t.columns.company}</th>
                  <th scope="col">{t.columns.grade}</th>
                  <th scope="col" className="kit-when-cell">
                    <span className="kit-sr">{t.columns.when}</span>
                    <WhenAxis {...AXIS} every={2} monthText={t.month} today={{ date: TODAY, label: t.today }} />
                  </th>
                  <SortHeader label={t.columns.last} sortKey="last" sort={sort} onSort={setSort} spare={spare || true} />
                  <SortHeader label={t.columns.turn} sortKey="turn" sort={sort} onSort={setSort} />
                  <SortHeader label={t.columns.amount} sortKey="amount" sort={sort} onSort={setSort} numeric />
                  <th scope="col" className="kit-desk-menucell">
                    <span className="kit-sr">{t.columns.more}</span>
                  </th>
                </DeskTableHead>
                <tbody>{visible.map(renderRow)}</tbody>
              </table>
            )}
            {picking && selected.length > 0 && <div className="kit-desk-bulkbar">{bulk}</div>}
          </div>
        </DeskWork>
      </DeskFrame>
    </div>
  )
}
