import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { ChoiceMenu, DeskCheck, DeskTableHead, Pager, RowMenu, SortHeader } from '@skills/screen-kit/assets/ScreenKitDesk'
import { BoardFoot, DeskActions, DeskFacts, DeskFrame, DeskLine, DeskNow, DeskWork, Kbd, SideBlock, UndoButton, useFollow, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { DeskChoice, WhenAxis, WhenStrip } from '@skills/screen-kit/assets/ScreenKitDeskTable'
import { listMove } from '@skills/screen-kit/assets/deskKeys'
import { pageCheckState, pageRange, toggleId, togglePage, type SortState } from '@skills/screen-kit/assets/deskList'
import { addDays, rhythmOf } from '@skills/screen-kit/assets/deskTable'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { CALLED_TODAY, CUSTOMERS, DISHES, type Customer, type Grade } from './customerData'
import { dayText, fullDayText, SHOP, shopNav, TODAY, weekdayText, wonText } from './manageShop'

/* 고객 관리 — 단체로 시키는 서른 곳에 "주문할 때가 됐나"를 묻는 화면.
 * 하루에 가장 많이 하는 처리: 때가 지난 고객에게 전화하고 결과를 적는다. 가장 큰 면의 축: 고객 × 지난 열두 달의 주문한 때.
 * 막대 하나가 주문 한 번이고 높이가 금액이다. 보통 간격으로 셈한 다음 예상이 오늘 선 왼쪽에 있으면 전화할 차례다.
 * 처음 정렬이 곧 일하는 차례다(지난 날이 많은 순). 적으면 다음 고객이 골라지고, 받은 주문은 그 줄의 띠에 바로 선다 */

type TabId = 'all' | 'due' | 'dormant' | 'leaving'
type Result = 'ordered' | 'again' | 'missed'
type Called = { at: string; result: Result; day: string; servings?: number; note?: string }
type Book = { customers: Customer[]; called: Record<string, Called> }

const AXIS = { from: '2025-12-01', to: '2026-12-31' }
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
    month: (n: number) => `${n}월`,
    strip: ({ count, last, next }: { count: number; last: string; next: string | null }) => `지난 1년 ${count}번, 마지막 ${last}${next ? `, 다음 예상 ${next}` : ''}`,
    noOrders: '아직 주문이 없어요',
    turn: { late: (n: number) => `${n}일 지남`, today: '오늘', dormant: '휴면', leaving: '탈퇴 요청', ordered: (day: string) => `${day} 배달`, again: (day: string) => `${day} 다시`, missed: '오후에 다시', month: (n: number) => `${n}월쯤`, none: '첫 주문 전' },
    pageAll: '이 쪽 모두 고르기',
    pick: (name: string) => `${name} 고르기`,
    picked: (n: number) => `${n}명 고름`,
    clear: '고르기 풀기',
    bulk: { grade: '등급 바꾸기', later: '전화 미루기', export: '내보내기' },
    rowMore: (name: string) => `${name} 더 보기`,
    row: { memo: '메모 남기기', later: '내일로 미루기', leave: '탈퇴 요청으로 옮기기' },
    range: (from: number, to: number, total: number) => `${total}명 중 ${from}–${to}`,
    pager: '고객 목록 쪽',
    prev: '이전 쪽',
    next: '다음 쪽',
    pageSuffix: '쪽',
    more: '더 보기',
    pickMode: '여럿 고르기',
    done: '끝내기',
    empty: '맞는 고객이 없어요. 찾는 말이나 등급을 바꿔 보세요.',
    legend: { mark: '주문 한 번, 높이는 금액', next: '보통 간격으로 셈한 다음', now: '오늘' },
    side: '고른 고객',
    back: '고객 목록',
    blocks: { due: '지금 전화할 고객', done: '오늘 전화한 고객', later: '아직 때가 아닌 고객', dormant: '휴면 고객', leaving: '탈퇴를 요청한 고객', new: '새 고객' },
    order: (n: number, total: number) => `${total}명 중 ${n}번째`,
    call: (name: string, phone: string) => `${name}에게 전화, ${phone}`,
    why: {
      habit: ({ dish, servings, usual }: { dish: string; servings: number; usual: number }) => `${dish} ${servings}인분 안팎을 보통 ${usual}일마다 시켜요.`,
      gap: (day: string, gone: number) => (gone === 0 ? `마지막 주문이 오늘이에요.` : `마지막이 ${day}, 그 뒤로 ${gone}일이 비었어요.`),
      later: (day: string) => `다음은 ${day}쯤이라 아직 전화하지 않아도 돼요.`,
      ordered: (at: string, day: string) => `오늘 ${at}에 주문을 받았어요. ${day}에 배달해요.`,
      again: (at: string, day: string) => `오늘 ${at}에 통화했어요. ${day}에 다시 걸기로 했어요.`,
      missed: (at: string) => `오늘 ${at}에 걸었는데 받지 않았어요. 오후 3시에 다시 올라와요.`,
      none: '아직 주문이 없어요. 첫 주문부터 간격을 셈해요.',
      left: (day: string) => `${day}에 탈퇴를 요청했어요.`,
    },
    resultLabel: '통화 결과',
    results: { ordered: '주문 받음', again: '다시 걸기', missed: '안 받음' },
    dayLabel: '받을 날',
    againLabel: '다시 걸 날',
    servingsLabel: '그릇 수',
    dishServings: (dish: string, n: number) => `${dish} ${n}인분`,
    missedHint: '오후 3시에 목록 맨 위로 다시 올라와요.',
    noteLabel: '통화 메모',
    noteHint: '한 줄 메모',
    save: '적고 다음 고객',
    saveOnly: '통화 적기',
    saveAgain: '다시 적기',
    skip: '내일로 미루기',
    skipNext: '건너뛰기',
    leaveCheck: '남은 주문이 없는 것을 봤어요',
    leave: '탈퇴 처리',
    keep: '요청 거두기',
    after: '적으면 다음 차례가 골라져요',
    did: {
      ordered: (name: string, day: string) => `${name}, ${day} 주문을 적었어요`,
      again: (name: string, day: string) => `${name}, ${day}에 다시 걸어요`,
      missed: (name: string) => `${name}, 오후에 다시 걸어요`,
      skip: (name: string) => `${name}, 내일로 미뤘어요`,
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
    memoAdd: '메모 남기기',
    today: '오늘',
    memo: '메모',
    facts: { place: '배송지' },
    form: { title: '새 고객', name: '이름', phone: '전화번호', company: '회사(없으면 비워 두세요)', save: '고객 더하기', cancel: '그만두기' },
    now: { label: (n: number) => `전화할 고객 ${n}명`, late: (n: number, usual: number) => `보통 ${usual}일마다, ${n}일 지남`, call: '전화하기', none: '오늘 걸 전화를 다 했어요' },
    keysLabel: '단축키',
    keys: [
      ['Enter', '적고 다음 고객'],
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
    person: { seat: 'Office', name: 'Ji-woo' },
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
    month: (n: number) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][n - 1],
    strip: ({ count, last, next }: { count: number; last: string; next: string | null }) => `${count} orders in the past year, last ${last}${next ? `, next expected ${next}` : ''}`,
    noOrders: 'No orders yet',
    turn: { late: (n: number) => `${n} d late`, today: 'Today', dormant: 'Dormant', leaving: 'Leaving', ordered: (day: string) => `${day} drop`, again: (day: string) => `${day} again`, missed: 'This pm', month: (n: number) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][n - 1], none: 'No order yet' },
    pageAll: 'Select everyone on this page',
    pick: (name: string) => `Select ${name}`,
    picked: (n: number) => `${n} selected`,
    clear: 'Clear',
    bulk: { grade: 'Change tier', later: 'Call later', export: 'Export' },
    rowMore: (name: string) => `More for ${name}`,
    row: { memo: 'Add a note', later: 'Call tomorrow', leave: 'Move to leaving' },
    range: (from: number, to: number, total: number) => `${from}–${to} of ${total}`,
    pager: 'Customer list pages',
    prev: 'Previous page',
    next: 'Next page',
    pageSuffix: '',
    more: 'Show more',
    pickMode: 'Select',
    done: 'Done',
    empty: 'No customers match. Try another search or tier.',
    legend: { mark: 'One order, height is the amount', next: 'Next, by their usual gap', now: 'Today' },
    side: 'Selected customer',
    back: 'Customer list',
    blocks: { due: 'Call now', done: 'Called today', later: 'Not due yet', dormant: 'Dormant customer', leaving: 'Asked to leave', new: 'New customer' },
    order: (n: number, total: number) => `${n} of ${total}`,
    call: (name: string, phone: string) => `Call ${name}, ${phone}`,
    why: {
      habit: ({ dish, servings, usual }: { dish: string; servings: number; usual: number }) => `About ${servings} × ${dish.toLowerCase()} every ${usual} days.`,
      gap: (day: string, gone: number) => (gone === 0 ? 'Last ordered today.' : `Last on ${day}, nothing for ${gone} days since.`),
      later: (day: string) => `Next is around ${day}, so no call is needed yet.`,
      ordered: (at: string, day: string) => `Took the order at ${at} today. Delivery on ${day}.`,
      again: (at: string, day: string) => `Spoke at ${at} today. We call back on ${day}.`,
      missed: (at: string) => `Called at ${at} today, no answer. Back on the list at 3 pm.`,
      none: 'No orders yet. The gap is counted from the first one.',
      left: (day: string) => `Asked to leave on ${day}.`,
    },
    resultLabel: 'Call result',
    results: { ordered: 'Ordered', again: 'Call back', missed: 'No answer' },
    dayLabel: 'Delivery day',
    againLabel: 'Call back on',
    servingsLabel: 'Servings',
    dishServings: (dish: string, n: number) => `${dish} × ${n}`,
    missedHint: 'Back at the top of the list at 3 pm.',
    noteLabel: 'Call note',
    noteHint: 'One-line note',
    save: 'Log and go to next',
    saveOnly: 'Log a call',
    saveAgain: 'Log again',
    skip: 'Call tomorrow',
    skipNext: 'Skip',
    leaveCheck: 'I checked there are no open orders',
    leave: 'Close the account',
    keep: 'Withdraw request',
    after: 'The next one is picked once you log',
    did: {
      ordered: (name: string, day: string) => `${name}: order for ${day} logged`,
      again: (name: string, day: string) => `${name}: call back on ${day}`,
      missed: (name: string) => `${name}: trying again this afternoon`,
      skip: (name: string) => `${name}: moved to tomorrow`,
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
    memoAdd: 'Add a note',
    today: 'Today',
    memo: 'Note',
    facts: { place: 'Deliver to' },
    form: { title: 'New customer', name: 'Name', phone: 'Phone', company: 'Company (leave blank if none)', save: 'Add customer', cancel: 'Cancel' },
    now: { label: (n: number) => `${n} to call`, late: (n: number, usual: number) => `Every ${usual} days, ${n} days late`, call: 'Call', none: 'All calls are done for today' },
    keysLabel: 'Shortcuts',
    keys: [
      ['Enter', 'Log and go to next'],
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
  const kind = called ? 'done' : customer.status === 'leaving' ? 'leaving' : customer.status === 'dormant' ? 'dormant' : customer.orders.length === 0 ? 'new' : late >= 0 ? 'due' : 'later'
  // 보통 간격의 두 배가 비면 이미 다른 곳에서 시키고 있을 수 있다 — 빨강은 이 한도를 넘긴 줄에만
  const over = kind === 'due' && rhythm.usual !== null && rhythm.gone !== null && rhythm.gone >= rhythm.usual * 2
  return { customer, called, rhythm, amount, late, kind, over } as const
}
type Read = ReturnType<typeof readCustomer>

const TURN: Record<Read['kind'], number> = { due: 0, leaving: 1, done: 2, new: 3, later: 4, dormant: 5 }
const byTurn = (a: Read, b: Read) => TURN[a.kind] - TURN[b.kind] || (a.kind === 'done' ? (a.called?.day ?? '').localeCompare(b.called?.day ?? '') : b.late - a.late)

/** 내일부터 열흘 — 월요일은 가게가 열지만 화요일은 쉰다(사이트의 쉬는 날과 같다) */
const DAYS = Array.from({ length: 10 }, (_, index) => addDays(TODAY, index + 1)).filter((iso) => weekdayText({ iso, lang: 'en' }) !== 'Tue')
const nextSameWeekday = (iso: string | null) => DAYS.find((day) => iso !== null && weekdayText({ iso: day, lang: 'en' }) === weekdayText({ iso, lang: 'en' })) ?? DAYS[0]

const MarkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 14V8M8 14V2M13 14V5" stroke="var(--kit-desk-board-have, currentColor)" strokeWidth="3" opacity="0.6" />
  </svg>
)

export const CustomersScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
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
  const [note, setNote] = useState<{ text: string; id: number } | null>(null)
  // 고른 고객이 바뀌면 통화 칸은 그 고객의 것으로 새로 시작한다
  const [draft, setDraft] = useState<{ id: string; result: Result; day: string; servings: number; note: string; checked: boolean } | null>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const memoRef = useRef<HTMLInputElement>(null)
  const press = usePressGate()

  const reads = book.customers.map((customer) => readCustomer({ customer, called: book.called[customer.id] }))
  const due = reads.filter((read) => read.kind === 'due').sort(byTurn)
  const calls = Object.values(book.called)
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

  const form =
    current && draft?.id === current.customer.id
      ? draft
      : current && { id: current.customer.id, result: 'ordered' as Result, day: nextSameWeekday(current.rhythm.last), servings: current.customer.orders.at(-1)?.servings ?? 10, note: '', checked: false }
  const fill = (part: Partial<NonNullable<typeof draft>>) => form && setDraft({ ...form, ...part })
  const say = (text: string) => setNote({ text, id: Date.now() })

  const goTo = (id: string) => {
    setCurrentId(id)
    setAdding(false)
    const index = rows.findIndex((read) => read.customer.id === id)
    if (index >= 0 && shown <= PER_PAGE) setPage(Math.floor(index / PER_PAGE) + 1)
  }
  const nextDue = (id: string) => due.find((read) => read.customer.id !== id)?.customer.id

  const log = ({ id, result, on, servings, text }: { id: string; result: Result; on: string; servings: number; text: string }) => {
    const read = reads.find((item) => item.customer.id === id)
    if (!read) return
    const name = read.customer.name[lang]
    const label = result === 'ordered' ? t.did.ordered(name, day(on)) : result === 'again' ? t.did.again(name, day(on)) : t.did.missed(name)
    act(label, (now) => ({ ...now, called: { ...now.called, [id]: { at: NOW, result, day: on, servings: result === 'ordered' ? servings : undefined, note: text.trim() || undefined } } }), id)
    say(label)
    setDraft(null)
    const next = nextDue(id)
    if (read.kind === 'due' && next) goTo(next)
    else setCurrentId(id)
  }
  const saveCall = () => {
    if (!current || !form || adding) return
    if (current.kind === 'leaving') {
      if (form.checked) closeAccount(current.customer)
      return
    }
    log({ id: current.customer.id, result: form.result, on: form.day, servings: form.servings, text: form.note })
  }
  const skip = (customer: Customer) => {
    const label = t.did.skip(customer.name[lang])
    act(label, (now) => ({ ...now, called: { ...now.called, [customer.id]: { at: NOW, result: 'again', day: DAYS[0] } } }), customer.id)
    say(label)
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
  const addMemo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = memoRef.current?.value.trim()
    if (!current || !text) return
    const { customer } = current
    change({
      customer,
      label: t.did.memo(customer.name[lang]),
      next: (item) => ({ ...item, calls: [{ date: TODAY, by: { ko: '한지우', en: 'Ji-woo' }, text: { ko: text, en: text } }, ...item.calls] }),
    })
    if (memoRef.current) memoRef.current.value = ''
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
    say(t.did.undone(back.label))
    setDraft(null)
    if (back.id) setCurrentId(back.id)
  }
  const exportFile = (list: Read[]) => {
    const lines = [Object.values([t.columns.name, t.columns.company, t.columns.grade, t.columns.last, t.columns.amount]), ...list.map(({ customer, rhythm, amount }) => [customer.name[lang], customer.company?.[lang] ?? t.personal, t.grades[customer.grade], rhythm.last ?? '', amount])]
    const url = URL.createObjectURL(new Blob([`﻿${lines.map((line) => line.join(',')).join('\n')}`], { type: 'text/csv' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: 'customers.csv' })
    link.click()
    URL.revokeObjectURL(url)
  }
  const move = (key: 'ArrowDown' | 'ArrowUp') => {
    const next = listMove({ key, index: rows.findIndex((read) => read.customer.id === current?.customer.id), count: rows.length })
    if (next !== null) goTo(rows[next].customer.id)
  }
  const pickResult = (result: Result) => current && current.kind !== 'leaving' && fill({ result, day: result === 'again' ? DAYS[0] : nextSameWeekday(current.rhythm.last) })

  useHotkeys(
    {
      Enter: () => press(saveCall),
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
    if (read.called) return read.called.result === 'missed' ? t.turn.missed : t.turn[read.called.result](day(read.called.day))
    if (read.kind === 'leaving')
      return (
        <span className="kit-status" data-attention="">
          {t.turn.leaving}
        </span>
      )
    if (read.kind === 'dormant') return t.turn.dormant
    if (read.kind === 'new' || !read.rhythm.next) return t.turn.none
    if (read.kind === 'due') return <span className={read.over ? 'kit-over' : 'kit-desk-em'}>{read.late === 0 ? t.turn.today : t.turn.late(read.late)}</span>
    return read.rhythm.next.startsWith('2026') ? day(read.rhythm.next) : t.turn.month(Number(read.rhythm.next.slice(5, 7)))
  }

  const strip = (read: Read) => {
    const marks = read.customer.orders.map((order) => ({ date: order.date, size: Math.sqrt(order.amount / largest) }))
    const set = read.called?.result === 'ordered' ? read.called.day : null
    const next = set ?? (read.kind === 'dormant' || read.kind === 'leaving' || read.called ? null : read.rhythm.next)
    const inside = next && next <= AXIS.to ? next : null
    return (
      <WhenStrip
        {...AXIS}
        today={TODAY}
        marks={marks}
        next={inside}
        label={read.rhythm.last ? t.strip({ count: marks.length, last: day(read.rhythm.last), next: inside && day(inside) }) : t.noOrders}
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
        <td data-spare="" className={customer.grade === 'vip' ? 'kit-desk-em' : 'kit-table-sub'}>
          {t.grades[customer.grade]}
        </td>
        <td className="kit-when-cell">{strip(read)}</td>
        <td className="kit-table-sub">{read.rhythm.last ? day(read.rhythm.last) : ''}</td>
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
              { label: t.row.later, onSelect: () => skip(customer) },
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
          act(label, (now) => ({ ...now, called: { ...now.called, ...Object.fromEntries(selected.map((id) => [id, { at: NOW, result: 'again' as const, day: iso }])) } }))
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
    if (called) return called.result === 'missed' ? t.why.missed(called.at) : t.why[called.result](called.at, fullDayText({ iso: called.day, lang }))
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
    <SideBlock title={t.form.title}>
      <form className="kit-desk-fill" onSubmit={addCustomer}>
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
      </form>
    </SideBlock>
  )

  const sideOf = (read: Read) => {
    const { customer, kind } = read
    const name = customer.name[lang]
    const place = due.findIndex((item) => item.customer.id === customer.id)
    const dish = DISHES[customer.orders.at(-1)?.dish ?? 'j'].name[lang]
    const base = customer.orders.at(-1)?.servings ?? 10
    const leaving = kind === 'leaving'
    return (
      <>
        <SideBlock title={t.blocks[kind]} end={place >= 0 ? t.order(place + 1, due.length) : t.grades[customer.grade]}>
          <p className="kit-pick-name">
            {name} {customer.company && <small>{customer.company[lang]}</small>}
          </p>
          <a className="kit-pick-call" href={`tel:${customer.phone}`} aria-label={t.call(name, customer.phone)}>
            {customer.phone}
          </a>
          <DeskActions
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
                {!leaving && form && (
                  <form
                    className="kit-desk-fill"
                    onSubmit={(event) => {
                      event.preventDefault()
                      press(saveCall)
                    }}
                  >
                    <DeskChoice label={t.resultLabel} value={form.result} options={RESULTS.map((id) => ({ value: id, label: t.results[id] }))} onChange={pickResult} />
                    <div className="kit-desk-fill-row">
                      {form.result === 'missed' ? (
                        t.missedHint
                      ) : (
                        <>
                          <ChoiceMenu
                            label={form.result === 'again' ? t.againLabel : t.dayLabel}
                            value={form.day}
                            options={DAYS.map((iso) => ({ value: iso, label: fullDayText({ iso, lang }) }))}
                            onChange={(value) => fill({ day: value })}
                            prefer="start"
                          />
                          {form.result === 'ordered' && (
                            <ChoiceMenu
                              label={t.servingsLabel}
                              value={String(form.servings)}
                              options={[...new Set([-10, -5, 0, 5, 10, 20].map((add) => Math.max(2, base + add)))].map((n) => ({ value: String(n), label: t.dishServings(dish, n) }))}
                              onChange={(value) => fill({ servings: Number(value) })}
                            />
                          )}
                        </>
                      )}
                    </div>
                    <label className="kit-search">
                      <span className="kit-sr">{t.noteLabel}</span>
                      <input className="kit-search-input" placeholder={t.noteHint} value={form.note} onChange={(event) => fill({ note: event.target.value })} />
                    </label>
                  </form>
                )}
                <button
                  type="button"
                  className={kind === 'due' || leaving ? 'kit-button' : 'kit-button kit-button-outline'}
                  aria-keyshortcuts="Enter"
                  disabled={leaving && !form?.checked}
                  onClick={() => press(saveCall)}
                >
                  {leaving ? t.leave : kind === 'due' ? t.save : kind === 'done' ? t.saveAgain : t.saveOnly}
                  <Kbd>Enter</Kbd>
                </button>
              </>
            }
            more={
              leaving ? (
                <button type="button" className="kit-button kit-button-outline" onClick={() => change({ customer, label: t.did.keep(name), next: (item) => ({ ...item, status: 'active', leave: undefined }) })}>
                  {t.keep}
                </button>
              ) : kind === 'due' ? (
                <>
                  <button type="button" className="kit-button kit-button-outline" onClick={() => press(() => skip(customer))}>
                    {t.skip}
                  </button>
                  <button type="button" className="kit-button kit-button-outline" onClick={() => move('ArrowDown')}>
                    {t.skipNext}
                  </button>
                </>
              ) : undefined
            }
            result={note?.text}
            hint={kind === 'due' ? t.after : undefined}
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
          <form className="kit-desk-inline-form" onSubmit={addMemo}>
            <label className="kit-search">
              <span className="kit-sr">{t.memoAdd}</span>
              <input ref={memoRef} className="kit-search-input" placeholder={t.memoAdd} />
            </label>
            <button type="submit" className="kit-button kit-button-outline">
              {t.memoSave}
            </button>
          </form>
        </SideBlock>
      </>
    )
  }

  // 때 띠에는 폭을 적지 않는다 — 다른 열이 가져가고 남은 폭을 모두 받아, 창이 좁아져도 표가 옆으로 밀리지 않는다
  const cols = lang === 'ko' ? [40, 72, 112, 48, null, 80, 96, 104, 44] : [40, 124, 152, 56, null, 76, 88, 104, 44]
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
              {t.todayOrders} <b>{t.servings(calls.reduce((sum, call) => sum + (call.result === 'ordered' ? (call.servings ?? 28) : 0), 0))}</b>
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
          style={vars({ '--kit-work-side': '376px' })}
          narrow={{ open: sideOpen || adding, onBack: () => (setSideOpen(false), setAdding(false)), backLabel: t.back }}
          now={
            head && (
              <DeskNow label={t.now.label(due.length)} title={`${head.customer.name[lang]} ${head.customer.company?.[lang] ?? ''}`} sub={t.now.late(head.late, head.rhythm.usual ?? 0)}>
                <a
                  className="kit-button"
                  href={`tel:${head.customer.phone}`}
                  onClick={() => {
                    goTo(head.customer.id)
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
              legend={[
                { label: t.legend.mark, icon: <MarkIcon /> },
                { mark: 'want', label: t.legend.next },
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
              <span>{picking ? <strong>{t.picked(selected.length)}</strong> : t.range(1, visible.length, rows.length)}</span>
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
                    <col key={index} data-spare={index === 3 || undefined} style={width ? vars({ '--kit-desk-col': `${width}px` }) : undefined} />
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
                >
                  <SortHeader label={t.columns.name} sortKey="name" sort={sort} onSort={setSort} first="ascending" />
                  <th scope="col">{t.columns.company}</th>
                  <th scope="col" data-spare="">
                    {t.columns.grade}
                  </th>
                  <th scope="col" className="kit-when-cell">
                    <span className="kit-sr">{t.columns.when}</span>
                    <WhenAxis {...AXIS} monthText={t.month} />
                  </th>
                  <SortHeader label={t.columns.last} sortKey="last" sort={sort} onSort={setSort} />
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
