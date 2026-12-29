import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { CellSelect, ChoiceMenu, DeskCheck, RowMenu, SortHeader } from '@skills/screen-kit/assets/ScreenKitDesk'
import { BoardFoot, DeskActions, DeskFacts, DeskFrame, DeskLine, DeskNow, DeskWork, Kbd, SideBlock, SideForm, UndoButton, useFollow, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { CanCell, CanCheck, DeskChoice, type Can } from '@skills/screen-kit/assets/ScreenKitDeskTable'
import { listMove } from '@skills/screen-kit/assets/deskKeys'
import type { SortState } from '@skills/screen-kit/assets/deskList'
import { addDays } from '@skills/screen-kit/assets/deskTable'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { dayText, fullDayText, SHOP, shopNav, TODAY } from './manageShop'

/* 직원 계정 — 관리 도구에 들어오는 열여덟 명이 저마다 무엇을 할 수 있나.
 * 하루에 가장 많이 하는 처리: 매장에서 막힌 일 하나를 풀어 준다(권한 요청·안 들어온 초대·그만둔 사람의 계정). 가장 큰 면의 축: 사람 × 할 수 있는 일.
 * 역할이 정한 권한은 체크만 서고, 역할과 다른 칸만 채움(계속 열어 줌)·테두리(잠깐 열어 줌)·빗금(막음)·점선(열어 달라고 함)으로 도드라진다.
 * 칸은 고른 줄에서만 켜지고 꺼진다 — 다른 줄을 누르면 먼저 그 사람이 골라진다. 지나가던 손이 환불을 열지 않게 */

type Role = 'admin' | 'manager' | 'staff'
type Work = 'take' | 'stock' | 'refund' | 'sales' | 'roster' | 'price'
type Site = 'office' | 'main' | 'mangwon'
type Scope = 'once' | 'today' | 'always'
type Name = { ko: string; en: string }
type Member = {
  id: string
  name: Name | null
  email: string
  phone: string
  site: Site
  role: Role
  /** 마지막 접속 — 오늘이면 시각, 아니면 날 */
  seen: string | null
  since: string
  /** 역할과 다른 것만 적는다 */
  odd?: Partial<Record<Work, 'added' | 'shut'>>
  /** 잠깐 연 것 — 끝나면 이것만 지워져 칸이 역할대로(막아 두었으면 막힌 채로) 돌아간다 */
  brief?: Partial<Record<Work, 'once' | 'today'>>
  ask?: { work: Work; at: string; why: Name }
  /** 초대를 보낸 날 */
  invited?: string
  /** 그만둔 날 — 계정이 아직 열려 있다 */
  left?: string
}
type Change = { id: string; day: string; what: Name; by: Name }
type Book = { members: Member[]; log: Change[] }

const WORKS: Work[] = ['take', 'stock', 'refund', 'sales', 'roster', 'price']
const BASE: Record<Role, Work[]> = { staff: ['take', 'stock'], manager: ['take', 'stock', 'refund', 'sales', 'roster'], admin: WORKS }
const ROLES: Role[] = ['admin', 'manager', 'staff']
const SITES: Site[] = ['office', 'main', 'mangwon']
const SCOPES: Scope[] = ['once', 'today', 'always']
const ME = 'yoon'
const NOW = '10:40'
/** 초대 링크는 이만큼 열려 있다(일) */
const INVITE_DAYS = 7

const person = (id: string, ko: string, en: string, site: Site, role: Role, seen: string | null, since: string, phone: string, rest: Partial<Member> = {}): Member => ({
  id, name: { ko, en }, email: `${en.toLowerCase().replace(/[^a-z ]/g, '').split(' ').reverse().join('.')}@example.com`, phone, site, role, seen, since, ...rest,
})

const START: Member[] = [
  person('yoon', '윤미경', 'Yoon Mikyung', 'office', 'admin', '10:40', '2019-03-04', '010-0711-2098'),
  person('hanjw', '한지우', 'Han Jiwoo', 'office', 'manager', '10:36', '2021-08-17', '010-0245-6013', { odd: { price: 'added' } }),
  person('kimty', '김태윤', 'Kim Taeyun', 'office', 'manager', '10:12', '2022-05-02', '010-0903-4471'),
  person('kwonms', '권미숙', 'Kwon Misook', 'main', 'manager', '10:31', '2019-09-10', '010-0128-7756'),
  person('shindh', '신동훈', 'Shin Donghoon', 'main', 'manager', '2026-11-29', '2020-11-23', '010-0564-3182'),
  person('seomc', '서민철', 'Seo Minchul', 'main', 'staff', '10:32', '2025-06-16', '010-0837-1940', {
    ask: { work: 'refund', at: '10:32', why: { ko: '카운터에 손님이 서 있어요. 주문 2148번 비빔국수 한 그릇, 9,000원이에요.', en: 'The customer is at the counter. Order 2148, one spicy noodles, ₩9,000.' } },
  }),
  person('choikh', '조경희', 'Cho Kyunghee', 'main', 'staff', '10:05', '2023-02-01', '010-0476-8825', { brief: { sales: 'today' } }),
  person('limja', '임정아', 'Lim Junga', 'main', 'staff', '09:58', '2022-10-11', '010-0392-5507', { odd: { refund: 'added' } }),
  person('namgung', '남궁성진', 'Namgung Sungjin', 'main', 'staff', '2026-11-29', '2021-04-19', '010-0619-2734', { odd: { refund: 'added', roster: 'added' } }),
  person('heoyj', '허윤정', 'Heo Yoonjung', 'main', 'staff', '2026-11-28', '2024-07-08', '010-0850-6391'),
  person('songmr', '송미란', 'Song Miran', 'main', 'staff', '2026-11-28', '2026-11-02', '010-0287-4460', { odd: { stock: 'shut' } }),
  person('baejw', '배진우', 'Bae Jinwoo', 'main', 'staff', '2026-11-20', '2024-01-15', '010-0943-1286', { left: '2026-11-20' }),
  person('ohsj', '오세진', 'Oh Sejin', 'mangwon', 'manager', '10:21', '2022-03-28', '010-0165-9978'),
  person('kojw', '고재인', 'Ko Jaein', 'mangwon', 'staff', '09:50', '2026-11-16', '010-0738-5243', {
    odd: { stock: 'shut' },
    ask: { work: 'stock', at: '09:50', why: { ko: '오늘 오후 2시에 망원점 첫 재료가 들어와요. 받은 양을 적어야 해요.', en: 'The first delivery reaches Mangwon at 2 pm today and has to be counted in.' } },
  }),
  person('baesj', '배소정', 'Bae Sojung', 'mangwon', 'staff', '2026-11-27', '2026-11-23', '010-0591-3067'),
  { id: 'jung', name: null, email: 'dabin.jung@example.com', phone: '010-0322-8419', site: 'mangwon', role: 'staff', seen: null, since: '2026-12-07', invited: '2026-11-20' },
  { id: 'ryu', name: null, email: 'haneul.ryu@example.com', phone: '010-0876-0152', site: 'mangwon', role: 'staff', seen: null, since: '2026-12-07', invited: '2026-11-27' },
  { id: 'min', name: null, email: 'sora.min@example.com', phone: '010-0459-7730', site: 'mangwon', role: 'staff', seen: null, since: '2026-12-14', invited: '2026-11-29' },
]
const BOSS: Name = { ko: '윤미경', en: 'Mikyung' }
const JIWOO: Name = { ko: '한지우', en: 'Jiwoo' }
const LOG: Change[] = [
  { id: 'l6', day: TODAY, what: { ko: '조경희에게 매출 보기 열어 줌', en: 'Gave Kyunghee sales' }, by: { ko: '윤미경, 오늘 하루', en: 'Mikyung, today' } },
  { id: 'l5', day: '2026-11-29', what: { ko: '허윤정의 환불 닫힘', en: 'Yoonjung’s refunds closed' }, by: { ko: '한 번 써서 저절로', en: 'Used once, closed itself' } },
  { id: 'l1', day: '2026-11-29', what: { ko: 'sora.min 초대', en: 'Invited sora.min' }, by: JIWOO },
  { id: 'l2', day: '2026-11-24', what: { ko: '남궁성진에게 근무표 열어 줌', en: 'Gave Sungjin the rota' }, by: BOSS },
  { id: 'l3', day: '2026-11-16', what: { ko: '한지우에게 메뉴 값 열어 줌', en: 'Gave Jiwoo prices' }, by: BOSS },
  { id: 'l4', day: '2026-11-02', what: { ko: '송미란의 재고 막음', en: 'Blocked Miran’s stock' }, by: BOSS },
]

/** 메일의 앞부분 — 한 줄 자리에 주소를 다 적으면 정작 한 일이 잘린다 */
const headOf = (email: string) => email.split('@')[0]
const passed = (from: string) => Math.round((Date.parse(TODAY) - Date.parse(from)) / 86400000)

const COPY = defineCopy({
  ko: {
    navLabel: '직원 계정 화면 메뉴',
    title: '직원 계정',
    person: { seat: '점장', name: '윤미경' },
    date: '11월 30일 월요일',
    search: '직원 찾기',
    searchHint: '이름, 메일, 번호',
    tabsLabel: '직원 묶음',
    tabs: { all: '전체', todo: '해 줄 것', invited: '초대 중' },
    site: '지점',
    sites: { all: '전체', office: '사무실', main: '성수 본점', mangwon: '망원점' },
    people: (n: number) => `${n}명`,
    found: (n: number) => `${n}명`,
    opening: '12월 14일 열어요',
    undo: '되돌리기',
    invite: '직원 초대',
    columns: { name: '이름', role: '역할', seen: '마지막 접속', more: '더 보기' },
    sortLabel: '정렬',
    sorts: { role: '역할순', name: '이름순', seen: '최근 접속순' },
    works: { take: '주문 받기', stock: '재고', refund: '환불', sales: '매출 보기', roster: '근무표', price: '메뉴 값' },
    short: { take: '주문', stock: '재고', refund: '환불', sales: '매출', roster: '근무', price: '값' },
    can: { yes: '할 수 있음', no: '할 수 없음', added: '따로 열어 줌', once: '한 번 열어 줌', today: '오늘 열어 줌', shut: '막아 둠', asked: '열어 달라고 함' },
    term: { once: '한 번', today: '오늘' },
    cell: ({ who, work, can }: { who: string; work: string; can: string }) => `${who}, ${work}, ${can}`,
    you: '나',
    roles: { admin: '관리자', manager: '매니저', staff: '직원' },
    roleOf: (who: string) => `${who} 역할`,
    more: (who: string) => `${who} 더 보기`,
    items: { reset: '비밀번호 재설정 메일 보내기', close: '계정 삭제', resend: '초대 다시 보내기', cancel: '초대 취소', call: '전화하기' },
    seen: { invited: (n: number) => (n === 0 ? '오늘 초대' : `${n}일 전 초대`), expired: '링크 닫힘', left: '그만둠' },
    legend: { yes: '할 수 있음', added: '따로 열어 줌', brief: '잠깐 열어 줌', shut: '막아 둠', asked: '열어 달라고 함' },
    empty: '맞는 직원이 없어요. 찾는 말이나 지점을 바꿔 보세요.',
    side: '고른 직원',
    back: '직원 목록',
    blocks: { ask: '지금 해 줄 것', invite: '아직 안 들어온 초대', left: '그만둔 사람의 계정', plain: '고른 직원', form: '직원 초대' },
    order: (n: number, total: number) => `${total}개 중 ${n}번째`,
    why: {
      ask: ({ at, work, why }: { at: string; work: string; why: string }) => `${at}에 ${work} 권한을 열어 달라고 했어요. ${why}`,
      expired: (n: number) => `초대 링크가 ${n}일 전에 닫혔어요. 그 전에 들어오지 않았어요.`,
      waiting: (day: string, n: number) => `${day}에 초대했어요. 링크는 ${n}일 뒤에 닫혀요.`,
      left: (day: string, n: number) => `${day}에 그만뒀는데 계정이 ${n}일째 열려 있어요. 주문을 받고 재고를 고칠 수 있어요.`,
      once: (work: string) => `${work} 권한을 한 번만 열어 뒀어요. 한 번 쓰면 닫혀요.`,
      today: (work: string) => `${work} 권한을 오늘 하루만 열어 뒀어요. 밤 12시에 닫혀요.`,
      odd: (list: string) => `역할과 다른 것이 있어요. ${list}.`,
      plain: (role: string) => `${role} 역할 그대로예요. 따로 열거나 막은 것이 없어요.`,
      me: '내 계정이에요. 내 권한은 다른 관리자만 바꿀 수 있어요.',
    },
    scopeLabel: '얼마나 열어 줄까요',
    scopes: { once: '이번 한 번', today: '오늘 하루', always: '계속' },
    allow: (work: string) => `${work} 열어 주기`,
    deny: '거절하기',
    call: '전화하기',
    leaveCheck: '맡은 근무와 남은 정산이 없어요',
    inviteEnds: (day: string) => `지금 보내면 ${day}까지 열려요`,
    did: {
      allow: ({ who, work, scope }: { who: string; work: string; scope: Scope }) => `${who}, ${work} ${{ once: '한 번 ', today: '오늘 하루 ', always: '' }[scope]}열어 줌`,
      deny: ({ who, work }: { who: string; work: string }) => `${who}, ${work} 요청을 거절했어요`,
      on: ({ who, work }: { who: string; work: string }) => `${who}, ${work} 열어 줌`,
      off: ({ who, work }: { who: string; work: string }) => `${who}, ${work} 막음`,
      end: ({ who, work }: { who: string; work: string }) => `${who}, ${work} 닫음`,
      // 받침에 따라 조사가 달라진다 — 이름에 붙이지 않고 통째로 적는다
      role: (who: string, role: Role) => `${who.includes('@') ? who : `${who} 님`}의 역할을 ${{ admin: '관리자로', manager: '매니저로', staff: '직원으로' }[role]} 바꿨어요`,
      close: (who: string) => `${who} 님의 계정을 삭제했어요`,
      cancel: '초대를 취소했어요',
      reset: (who: string) => `${who} 님에게 재설정 메일을 보냈어요`,
      resend: (who: string) => `${who}에게 초대를 다시 보냈어요`,
      invite: (who: string) => `${who}에게 초대를 보냈어요`,
      undone: (what: string) => `되돌렸어요: ${what}`,
    },
    // 기록 줄은 옆 칸 한 줄 — 누르고 나서 하는 말보다 짧게 적는다
    logged: {
      on: ({ who, work }: { who: string; work: string }) => `${who}에게 ${work} 열어 줌`,
      off: ({ who, work }: { who: string; work: string }) => `${who}의 ${work} 막음`,
      end: ({ who, work }: { who: string; work: string }) => `${who}의 ${work} 닫음`,
      deny: ({ who, work }: { who: string; work: string }) => `${who}의 ${work} 거절`,
      role: (who: string, role: string) => `${who}, 이제 ${role}`,
      close: (who: string) => `${who} 계정 삭제`,
      cancel: (who: string) => `${who} 초대 취소`,
      resend: (who: string) => `${who} 다시 초대`,
      invite: (who: string) => `${who} 초대`,
    },
    todoTitle: '해 줄 것',
    todo: { ask: (work: string) => `${work} 열어 주기`, invite: '초대 다시 보내기', left: '계정 삭제' },
    todoAnchor: { expired: (n: number) => `${n}일 전`, left: (n: number) => `${n}일째` },
    noTodo: '오늘 해 줄 것을 모두 했어요',
    log: '요즘 바꾼 것',
    today: '오늘',
    facts: { phone: '전화', email: '메일', since: '일한 날', start: '첫 출근' },
    sinceText: (year: number, month: number) => (year > 0 ? `${year}년 ${month}개월` : month > 0 ? `${month}개월` : '이번 달부터'),
    form: { email: '메일 주소', role: '역할', site: '지점', send: '초대 보내기', cancel: '그만두기', why: `링크는 ${INVITE_DAYS}일 동안 열려요. 권한은 역할을 따라 정해져요.` },
    now: { label: (n: number) => `해 줄 것 ${n}개`, open: '보기' },
    keysLabel: '단축키',
    keys: [
      ['Enter', '열어 주기'],
      ['Ctrl Enter', '초대 보내기, 계정 삭제'],
      ['1 2 3', '한 번, 오늘 하루, 계속'],
      ['칸 누르기', '고른 사람의 권한 켜고 끄기'],
      ['↑ ↓', '위아래 직원'],
      ['Ctrl K', '직원 찾기'],
      ['Ctrl Z', '되돌리기'],
    ] as [string, string][],
  },
  en: {
    navLabel: 'Menu, staff accounts',
    title: 'Staff',
    person: { seat: 'Owner', name: 'Mikyung' },
    date: 'Mon, Nov 30',
    search: 'Find staff',
    searchHint: 'Name or email',
    tabsLabel: 'Staff groups',
    tabs: { all: 'All', todo: 'To do', invited: 'Invited' },
    site: 'Site',
    sites: { all: 'All', office: 'Office', main: 'Seongsu', mangwon: 'Mangwon' },
    people: (n: number) => `${n}`,
    found: (n: number) => `${n} people`,
    opening: 'Opens Dec 14',
    undo: 'Undo',
    invite: 'Invite staff',
    columns: { name: 'Name', role: 'Role', seen: 'Last active', more: 'More' },
    sortLabel: 'Sort',
    sorts: { role: 'By role', name: 'By name', seen: 'Last active' },
    works: { take: 'Orders', stock: 'Stock', refund: 'Refunds', sales: 'Sales', roster: 'Rota', price: 'Prices' },
    short: { take: 'Orders', stock: 'Stock', refund: 'Refund', sales: 'Sales', roster: 'Rota', price: 'Prices' },
    can: { yes: 'allowed', no: 'not allowed', added: 'opened for them', once: 'open once', today: 'open today', shut: 'blocked', asked: 'asking for access' },
    term: { once: 'Once', today: 'Today' },
    cell: ({ who, work, can }: { who: string; work: string; can: string }) => `${who}, ${work.toLowerCase()}, ${can}`,
    you: 'You',
    roles: { admin: 'Admin', manager: 'Manager', staff: 'Staff' },
    roleOf: (who: string) => `Role for ${who}:`,
    more: (who: string) => `More for ${who}`,
    items: { reset: 'Send password reset', close: 'Delete account', resend: 'Resend invite', cancel: 'Cancel invite', call: 'Call' },
    seen: { invited: (n: number) => (n === 0 ? 'Invited today' : `Invited ${n} d ago`), expired: 'Link expired', left: 'Left' },
    legend: { yes: 'Allowed', added: 'Opened for them', brief: 'Open for now', shut: 'Blocked', asked: 'Asking for access' },
    empty: 'No staff match. Try another search or site.',
    side: 'Selected person',
    back: 'Staff list',
    blocks: { ask: 'Do this now', invite: 'Invite not accepted', left: 'Account of someone who left', plain: 'Selected person', form: 'Invite staff' },
    order: (n: number, total: number) => `${n} of ${total}`,
    why: {
      ask: ({ at, work, why }: { at: string; work: string; why: string }) => `Asked for ${work.toLowerCase()} at ${at}. ${why}`,
      expired: (n: number) => `The invite link expired ${n} days ago without being used.`,
      waiting: (day: string, n: number) => `Invited on ${day}. The link closes in ${n} days.`,
      left: (day: string, n: number) => `Left on ${day}, but the account has been open for ${n} days. It can still take orders and edit stock.`,
      once: (work: string) => `${work} is open for one use, then it closes.`,
      today: (work: string) => `${work} is open for today and closes at midnight.`,
      odd: (list: string) => `Differs from the role: ${list}.`,
      plain: (role: string) => `Follows the ${role.toLowerCase()} role. Nothing opened or blocked.`,
      me: 'This is your account. Only another admin can change your access.',
    },
    scopeLabel: 'For how long',
    scopes: { once: 'Just once', today: 'Today', always: 'Always' },
    allow: (work: string) => `Allow ${work.toLowerCase()}`,
    deny: 'Decline',
    call: 'Call',
    leaveCheck: 'No shifts or pay left to settle',
    inviteEnds: (day: string) => `Sent now, it stays open until ${day}`,
    did: {
      allow: ({ who, work, scope }: { who: string; work: string; scope: Scope }) => `${who}: ${work.toLowerCase()} allowed${{ once: ' once', today: ' for today', always: '' }[scope]}`,
      deny: ({ who, work }: { who: string; work: string }) => `Declined ${work.toLowerCase()} for ${who}`,
      on: ({ who, work }: { who: string; work: string }) => `${who}: ${work.toLowerCase()} allowed`,
      off: ({ who, work }: { who: string; work: string }) => `${who}: ${work.toLowerCase()} blocked`,
      end: ({ who, work }: { who: string; work: string }) => `${who}: ${work.toLowerCase()} closed`,
      role: (who: string, role: Role) => `${who} is now ${{ admin: 'an admin', manager: 'a manager', staff: 'staff' }[role]}`,
      close: (who: string) => `Deleted ${who}’s account`,
      cancel: 'Invite cancelled',
      reset: (who: string) => `Password reset sent to ${who}`,
      resend: (who: string) => `Invite sent again to ${who}`,
      invite: (who: string) => `Invite sent to ${who}`,
      undone: (what: string) => `Undone: ${what}`,
    },
    logged: {
      on: ({ who, work }: { who: string; work: string }) => `Gave ${who} ${work.toLowerCase()}`,
      off: ({ who, work }: { who: string; work: string }) => `Blocked ${work.toLowerCase()} for ${who}`,
      end: ({ who, work }: { who: string; work: string }) => `Closed ${work.toLowerCase()} for ${who}`,
      deny: ({ who, work }: { who: string; work: string }) => `Declined ${work.toLowerCase()} for ${who}`,
      role: (who: string, role: string) => `${who} to ${role.toLowerCase()}`,
      close: (who: string) => `Deleted ${who}`,
      cancel: (who: string) => `Uninvited ${who}`,
      resend: (who: string) => `Reinvited ${who}`,
      invite: (who: string) => `Invited ${who}`,
    },
    todoTitle: 'To do',
    todo: { ask: (work: string) => `Allow ${work.toLowerCase()}`, invite: 'Resend invite', left: 'Delete account' },
    todoAnchor: { expired: (n: number) => `${n} d ago`, left: (n: number) => `${n} days` },
    noTodo: 'Everything is done for today',
    log: 'Recent changes',
    today: 'Today',
    facts: { phone: 'Phone', email: 'Email', since: 'Worked', start: 'First shift' },
    sinceText: (year: number, month: number) => (year > 0 ? `${year} yr ${month} mo` : month > 0 ? `${month} mo` : 'Since this month'),
    form: { email: 'Email address', role: 'Role', site: 'Site', send: 'Send the invite', cancel: 'Cancel', why: `The link stays open for ${INVITE_DAYS} days. Access follows the role.` },
    now: { label: (n: number) => `${n} to do`, open: 'Open' },
    keysLabel: 'Shortcuts',
    keys: [
      ['Enter', 'Allow'],
      ['Ctrl Enter', 'Send an invite, delete an account'],
      ['1 2 3', 'Once, today, always'],
      ['Click a cell', 'Switch access for the selected person'],
      ['↑ ↓', 'Previous or next person'],
      ['Ctrl K', 'Find staff'],
      ['Ctrl Z', 'Undo'],
    ] as [string, string][],
  },
})

type TabId = 'all' | 'todo' | 'invited'
const TABS: TabId[] = ['all', 'todo', 'invited']

const canOf = ({ member, work }: { member: Member; work: Work }): Can => {
  if (member.ask?.work === work) return 'asked'
  if (member.brief?.[work]) return 'brief'
  return member.odd?.[work] ?? (BASE[member.role].includes(work) ? 'yes' : 'no')
}
const expired = (member: Member) => (member.invited ? passed(member.invited) - INVITE_DAYS : -1)
/** 해 줄 것의 갈래 — 급한 차례가 곧 순서다: 손님이 기다리는 것, 닫힌 초대, 그만둔 사람 */
const todoOf = (member: Member) => (member.ask ? 'ask' : member.left ? 'left' : expired(member) >= 0 ? 'invite' : null)
const TODO_ORDER = { ask: 0, invite: 1, left: 2 }

export const MembersScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const day = (iso: string) => dayText({ iso, lang })
  const { state: book, act, undo, count: undoCount, last } = useUndo<Book>({ members: START, log: LOG })
  const [tab, setTab] = useState<TabId>('all')
  const [query, setQuery] = useState('')
  const [site, setSite] = useState<'all' | Site>('all')
  const [sort, setSort] = useState<SortState>(null)
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [scope, setScope] = useState<Scope>('once')
  const [checked, setChecked] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [sideOpen, setSideOpen] = useState(false)
  // back이면 결과 뒤에 되돌리기가 선다 — 되돌렸다는 말과 보내 버린 메일에는 붙이지 않는다
  const [note, setNote] = useState<{ text: string; back?: boolean } | null>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  // 지운 줄의 버튼은 사라진다 — 초점을 되돌리기로, 되돌리면 그 줄로 옮긴다(문서 처음으로 떨어지지 않게)
  const focusNext = useRef<string | null>(null)
  const press = usePressGate()

  useEffect(function 사라진줄의초점() {
    if (!focusNext.current) return
    screenRef.current?.querySelector<HTMLElement>(focusNext.current)?.focus()
    focusNext.current = null
  })

  const whoOf = (member: Member) => member.name?.[lang] ?? member.email
  const needle = query.trim().toLowerCase()
  const matched = book.members.filter((member) => (site === 'all' || member.site === site) && (!needle || [whoOf(member), member.email, member.phone].some((text) => text.toLowerCase().includes(needle))))
  const inTab = (id: TabId) => matched.filter((member) => id === 'all' || (id === 'todo' ? todoOf(member) : member.invited))
  const way = sort?.direction === 'descending' ? -1 : 1
  const bySort = (a: Member, b: Member) => {
    if (sort?.key === 'name') return whoOf(a).localeCompare(whoOf(b), lang) * way
    if (sort?.key === 'role') return (ROLES.indexOf(a.role) - ROLES.indexOf(b.role)) * way
    if (sort?.key === 'seen') return (a.seen ?? '').localeCompare(b.seen ?? '') * way
    return 0
  }
  const groups = SITES.map((id) => ({ id, members: inTab(tab).filter((member) => member.site === id).sort(bySort) })).filter((group) => group.members.length > 0)
  const rows = groups.flatMap((group) => group.members)
  const todos = book.members.filter(todoOf).sort((a, b) => TODO_ORDER[todoOf(a) ?? 'ask'] - TODO_ORDER[todoOf(b) ?? 'ask'] || (b.ask?.at ?? '').localeCompare(a.ask?.at ?? ''))
  const current = rows.find((member) => member.id === currentId) ?? rows.find((member) => member.id === todos[0]?.id) ?? rows[0] ?? null
  const currentTodo = current && todoOf(current)
  useFollow({ ref: listRef, current: current?.id })

  const goTo = (id: string) => {
    setCurrentId(id)
    setInviting(false)
    setChecked(false)
    setScope('once')
  }
  const write = ({ label, what, id, next, note }: { label: string; what: Name; id: string; next: (members: Member[]) => Member[]; note?: Name }) => {
    const by = note ? { ko: `${BOSS.ko}, ${note.ko}`, en: `${BOSS.en}, ${note.en}` } : BOSS
    act(label, (now) => ({ members: next(now.members), log: [{ id: `n${now.log.length}`, day: TODAY, what, by }, ...now.log] }), id)
    setNote({ text: label, back: true })
  }
  /** 두 언어의 기록 문장 — 언어를 바꿔도 지난 기록이 그 언어로 읽힌다 */
  const said = (make: (words: (typeof COPY)['ko'], who: string) => string, member: Member): Name => ({
    ko: make(COPY.ko, member.name?.ko ?? headOf(member.email)),
    en: make(COPY.en as unknown as (typeof COPY)['ko'], member.name?.en ?? headOf(member.email)),
  })
  const toNext = (id: string) => {
    const next = todos.find((member) => member.id !== id)?.id
    if (next) goTo(next)
  }
  const patchOne = (id: string, next: (member: Member) => Member) => (members: Member[]) => members.map((member) => (member.id === id ? next(member) : member))

  const allow = (member: Member) => {
    const { ask } = member
    if (!ask) return
    const label = said((words, who) => words.did.allow({ who, work: words.works[ask.work], scope }), member)[lang]
    const what = said((words, who) => words.logged.on({ who, work: words.works[ask.work] }), member)
    write({ label, what, note: said((words) => words.scopes[scope].toLowerCase(), member), id: member.id, next: patchOne(member.id, (item) => ({
      ...item,
      ask: undefined,
      ...(scope === 'always' ? { odd: { ...item.odd, [ask.work]: BASE[item.role].includes(ask.work) ? undefined : 'added' } } : { brief: { ...item.brief, [ask.work]: scope } }),
    })) })
    toNext(member.id)
  }
  const deny = (member: Member) => {
    const { ask } = member
    if (!ask) return
    const words = { who: whoOf(member), work: t.works[ask.work] }
    const what = said((copy, who) => copy.logged.deny({ who, work: copy.works[ask.work] }), member)
    write({ label: t.did.deny(words), what, id: member.id, next: patchOne(member.id, (item) => ({ ...item, ask: undefined })) })
    toNext(member.id)
  }
  const flip = ({ member, work }: { member: Member; work: Work }) => {
    if (member.ask?.work === work) return allow(member)
    const can = canOf({ member, work })
    if (can === 'brief') {
      const what = said((words, who) => words.logged.end({ who, work: words.works[work] }), member)
      write({ label: t.did.end({ who: whoOf(member), work: t.works[work] }), what, id: member.id, next: patchOne(member.id, (item) => ({ ...item, brief: { ...item.brief, [work]: undefined } })) })
      return
    }
    const on = can === 'no' || can === 'shut'
    const base = BASE[member.role].includes(work)
    const what = said((words, who) => words.logged[on ? 'on' : 'off']({ who, work: words.works[work] }), member)
    write({ label: t.did[on ? 'on' : 'off']({ who: whoOf(member), work: t.works[work] }), what, id: member.id, next: patchOne(member.id, (item) => ({ ...item, odd: { ...item.odd, [work]: on === base ? undefined : on ? 'added' : 'shut' } })) })
  }
  const changeRole = ({ member, role }: { member: Member; role: Role }) => {
    const what = said((words, who) => words.logged.role(who, words.roles[role]), member)
    // 새 역할이 이미 주는 것을 "따로 열어 줌"으로 남기지 않는다
    const odd = Object.fromEntries(Object.entries(member.odd ?? {}).filter(([work, mark]) => (mark === 'added') !== BASE[role].includes(work as Work)))
    const brief = Object.fromEntries(Object.entries(member.brief ?? {}).filter(([work]) => !BASE[role].includes(work as Work)))
    write({ label: t.did.role(whoOf(member), role), what, id: member.id, next: patchOne(member.id, (item) => ({ ...item, role, odd, brief })) })
  }
  const close = (member: Member) => {
    const label = member.name ? t.did.close(whoOf(member)) : t.did.cancel
    const what = said((words, who) => words.logged[member.name ? 'close' : 'cancel'](who), member)
    write({ label, what, id: member.id, next: (members) => members.filter((item) => item.id !== member.id) })
    focusNext.current = '.kit-undo'
    const next = todos.find((item) => item.id !== member.id)?.id
    setCurrentId(next ?? null)
    setChecked(false)
  }
  const resend = (member: Member) => {
    const what = said((words) => words.logged.resend(headOf(member.email)), member)
    write({ label: t.did.resend(headOf(member.email)), what, id: member.id, next: patchOne(member.id, (item) => ({ ...item, invited: TODAY })) })
    toNext(member.id)
  }
  const invite = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    if (!email) return
    const id = `new-${book.log.length}`
    const label = t.did.invite(headOf(email))
    const member: Member = { id, name: null, email, phone: '', site: invited.site, role: invited.role, seen: null, since: '2026-12-14', invited: TODAY }
    write({ label, what: { ko: COPY.ko.logged.invite(headOf(email)), en: COPY.en.logged.invite(headOf(email)) }, id, next: (members) => [...members, member] })
    setTab('all')
    goTo(id)
  }
  const [invited, setInvited] = useState<{ role: Role; site: Site }>({ role: 'staff', site: 'mangwon' })
  const takeBack = () => {
    const back = undo()
    if (!back) return
    setNote({ text: t.did.undone(back.label) })
    if (back.id) {
      goTo(back.id)
      focusNext.current = `[data-id="${back.id}"]`
    }
  }
  const run = () => {
    if (!current || inviting) return
    if (currentTodo === 'ask') allow(current)
  }
  const send = () => {
    if (!current || inviting) return
    if (currentTodo === 'invite') resend(current)
    if (currentTodo === 'left' && checked) close(current)
  }
  const move = (key: 'ArrowDown' | 'ArrowUp') => {
    const next = listMove({ key, index: rows.findIndex((member) => member.id === current?.id), count: rows.length })
    if (next !== null) goTo(rows[next].id)
  }
  const pickScope = (next: Scope) => currentTodo === 'ask' && setScope(next)

  useHotkeys(
    {
      Enter: () => press(run),
      'Ctrl+Enter': () => press(send),
      ArrowDown: () => move('ArrowDown'),
      ArrowUp: () => move('ArrowUp'),
      '1': () => pickScope('once'),
      '2': () => pickScope('today'),
      '3': () => pickScope('always'),
      'Ctrl+K': () => screenRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus(),
      'Ctrl+Z': takeBack,
    },
    { within: screenRef },
  )

  const seenCell = (member: Member) => {
    if (member.left) return <span className="kit-over">{t.seen.left}</span>
    if (member.invited) return expired(member) >= 0 ? <span className="kit-desk-em">{t.seen.expired}</span> : t.seen.invited(passed(member.invited))
    return member.seen?.includes(':') ? member.seen : member.seen && day(member.seen)
  }

  const renderRow = (member: Member) => {
    const who = whoOf(member)
    const me = member.id === ME
    const isOpen = !inviting && member.id === current?.id
    const select = () => {
      goTo(member.id)
      setSideOpen(true)
    }
    return (
      <tr key={member.id} data-open={isOpen || undefined}>
        <td className="kit-table-name">
          <button type="button" className="kit-desk-open" data-id={member.id} data-hotkey-through={isOpen || undefined} aria-current={isOpen ? 'true' : undefined} onClick={select}>
            {who}
            {me && (
              <>
                {' '}
                <span className="kit-desk-you">{t.you}</span>
              </>
            )}
          </button>
        </td>
        <td>
          {me ? (
            <span className="kit-desk-cell-text">{t.roles[member.role]}</span>
          ) : (
            <CellSelect
              label={t.roleOf(who)}
              value={member.role}
              options={ROLES.map((role) => ({ value: role, label: t.roles[role] }))}
              onChange={(value) => {
                changeRole({ member, role: value as Role })
                setCurrentId(member.id)
              }}
            />
          )}
        </td>
        {WORKS.map((work) => {
          const can = canOf({ member, work })
          const brief = member.brief?.[work] ?? 'once'
          return (
            <td key={work} className="kit-can-cell">
              <CanCell
                can={can}
                term={t.term[brief]}
                label={t.cell({ who, work: t.works[work], can: t.can[can === 'brief' ? brief : can] })}
                short={t.short[work]}
                soon={Boolean(member.invited)}
                reachable={isOpen}
                onToggle={me ? undefined : isOpen ? () => press(() => flip({ member, work })) : select}
              />
            </td>
          )
        })}
        <td>{seenCell(member)}</td>
        <td className="kit-desk-menucell">
          <RowMenu
            label={t.more(who)}
            items={
              member.name
                ? [
                    { label: t.items.reset, onSelect: () => setNote({ text: t.did.reset(whoOf(member)) }) },
                    // 내 계정은 여기서 지우지 않는다
                    ...(me ? [] : [{ label: t.items.close, onSelect: () => close(member), tone: 'danger' as const }]),
                  ]
                : [
                    { label: t.items.resend, onSelect: () => resend(member) },
                    { label: t.items.cancel, onSelect: () => close(member), tone: 'danger' as const },
                  ]
            }
          />
        </td>
      </tr>
    )
  }

  const whyOf = (member: Member): ReactNode => {
    if (member.id === ME) return t.why.me
    if (member.ask) return t.why.ask({ at: member.ask.at, work: t.works[member.ask.work], why: member.ask.why[lang] })
    if (member.left) return t.why.left(day(member.left), passed(member.left))
    if (member.invited) return expired(member) >= 0 ? t.why.expired(expired(member)) : t.why.waiting(day(member.invited), INVITE_DAYS - passed(member.invited))
    const odd = WORKS.filter((work) => member.odd?.[work]).map((work) => `${t.works[work]} ${t.can[member.odd?.[work] ?? 'added']}`)
    const brief = WORKS.flatMap((work) => (member.brief?.[work] ? [t.why[member.brief[work]](t.works[work])] : []))
    if (odd.length + brief.length === 0) return t.why.plain(t.roles[member.role])
    return [...brief, ...(odd.length > 0 ? [t.why.odd(odd.join(', '))] : [])].join(' ')
  }
  const worked = (iso: string) => {
    const months = (Number(TODAY.slice(0, 4)) - Number(iso.slice(0, 4))) * 12 + Number(TODAY.slice(5, 7)) - Number(iso.slice(5, 7)) - (TODAY.slice(8) < iso.slice(8) ? 1 : 0)
    return t.sinceText(Math.floor(months / 12), months % 12)
  }

  const sideOf = (member: Member) => {
    const who = whoOf(member)
    const todo = todoOf(member)
    const at = todos.findIndex((item) => item.id === member.id)
    const work = member.ask && t.works[member.ask.work]
    const callLink = member.phone && (
      <a className="kit-button kit-button-outline" href={`tel:${member.phone}`}>
        {t.call}
      </a>
    )
    return (
      <SideBlock title={todo ? t.blocks[todo] : member.invited ? t.blocks.invite : t.blocks.plain} end={at >= 0 ? t.order(at + 1, todos.length) : undefined}>
        <DeskActions
          name={
            <>
              {who}{' '}
              <small>
                {t.sites[member.site]} {t.roles[member.role]}
              </small>
            </>
          }
          why={whyOf(member)}
          confirm={
            todo === 'left' ? (
              <>
                <DeskCheck checked={checked} onChange={setChecked} />
                {t.leaveCheck}
              </>
            ) : todo === 'invite' ? (
              t.inviteEnds(fullDayText({ iso: addDays(TODAY, INVITE_DAYS), lang }))
            ) : undefined
          }
          main={
            todo === 'ask' ? (
              <>
                <DeskChoice label={t.scopeLabel} value={scope} options={SCOPES.map((id) => ({ value: id, label: t.scopes[id] }))} onChange={setScope} />
                <button type="button" className="kit-button" aria-keyshortcuts="Enter" onClick={() => press(run)}>
                  {t.allow(work ?? '')}
                  <Kbd>Enter</Kbd>
                </button>
              </>
            ) : todo ? (
              <button type="button" className="kit-button" aria-keyshortcuts="Control+Enter" disabled={todo === 'left' && !checked} onClick={() => press(send)}>
                {todo === 'left' ? t.items.close : t.items.resend}
                <Kbd>Ctrl Enter</Kbd>
              </button>
            ) : (
              member.id !== ME && (
                <button type="button" className="kit-button kit-button-outline" onClick={() => press(() => (member.invited ? resend(member) : setNote({ text: t.did.reset(whoOf(member)) })))}>
                  {member.invited ? t.items.resend : t.items.reset}
                </button>
              )
            )
          }
          more={
            member.id === ME ? undefined : todo === 'ask' ? (
              <>
                {callLink}
                <button type="button" className="kit-button kit-button-outline" onClick={() => press(() => deny(member))}>
                  {t.deny}
                </button>
              </>
            ) : (
              <>
                {callLink}
                {todo !== 'left' && (
                  <button type="button" className="kit-button kit-button-outline" onClick={() => press(() => close(member))}>
                    {member.invited ? t.items.cancel : t.items.close}
                  </button>
                )}
              </>
            )
          }
          result={note?.text}
          onUndo={note?.back ? takeBack : undefined}
          undoLabel={t.undo}
        />
        <DeskFacts
          items={[
            ...(member.phone ? [[t.facts.phone, member.phone] as [string, string]] : []),
            ...(member.name ? [[t.facts.email, member.email] as [string, string]] : []),
            member.name ? [t.facts.since, worked(member.since)] : [t.facts.start, day(member.since)],
          ]}
        />
      </SideBlock>
    )
  }

  const inviteForm = (
    <SideForm title={t.blocks.form} onSubmit={invite} onCancel={() => setInviting(false)}>
      <label className="kit-search">
        <span className="kit-sr">{t.form.email}</span>
        <input className="kit-search-input" type="email" name="email" placeholder={t.form.email} required autoComplete="off" />
      </label>
      <div className="kit-desk-fill-row">
        <ChoiceMenu label={t.form.role} value={invited.role} options={ROLES.map((id) => ({ value: id, label: t.roles[id] }))} onChange={(value) => setInvited({ ...invited, role: value as Role })} prefer="start" />
        <ChoiceMenu label={t.form.site} value={invited.site} options={SITES.map((id) => ({ value: id, label: t.sites[id] }))} onChange={(value) => setInvited({ ...invited, site: value as Site })} />
      </div>
      <DeskActions
        why={t.form.why}
        main={
          <button type="submit" className="kit-button">
            {t.form.send}
          </button>
        }
        more={
          <button type="button" className="kit-button kit-button-outline" onClick={() => setInviting(false)}>
            {t.form.cancel}
          </button>
        }
      />
    </SideForm>
  )

  const todoLine = (member: Member) => {
    const kind = todoOf(member) ?? 'ask'
    return (
      <DeskLine
        key={member.id}
        id={`todo-${member.id}`}
        anchor={kind === 'ask' ? member.ask?.at : kind === 'left' ? t.todoAnchor.left(passed(member.left ?? TODAY)) : t.todoAnchor.expired(expired(member))}
        name={kind === 'ask' ? t.todo.ask(t.works[member.ask?.work ?? 'take']) : t.todo[kind]}
        end={member.name?.[lang] ?? headOf(member.email)}
        current={!inviting && member.id === current?.id}
        through={member.id === current?.id}
        onSelect={() => {
          setTab('all')
          setSite('all')
          setQuery('')
          goTo(member.id)
        }}
      />
    )
  }

  const first = todos[0]

  return (
    <div className="kit-screen kit-desk" ref={screenRef}>
      <DeskFrame
        kind="side"
        brand={SHOP.brand[lang]}
        nav={shopNav({ current: 'members', lang })}
        navLabel={t.navLabel}
        lead={<SearchField label={t.search} placeholder={t.searchHint} value={query} onChange={setQuery} />}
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
          narrow={{ open: sideOpen || inviting, onBack: () => (setSideOpen(false), setInviting(false)), backLabel: t.back }}
          now={
            first && (
              <DeskNow
                label={t.now.label(todos.length)}
                title={`${whoOf(first)} ${todoOf(first) === 'ask' ? t.works[first.ask?.work ?? 'take'] : t.todo[todoOf(first) === 'left' ? 'left' : 'invite']}`}
                sub={first.ask ? `${first.ask.at} ${t.can.asked}` : seenCell(first)}
              >
                <button
                  type="button"
                  className="kit-button"
                  onClick={() => {
                    goTo(first.id)
                    setSideOpen(true)
                  }}
                >
                  {t.now.open}
                </button>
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
                      setCurrentId(null)
                    }}
                  >
                    {t.tabs[id]} <span className="kit-tab-count">{inTab(id).length}</span>
                  </button>
                ))}
              </div>
              <div className="kit-work-end">
                <ChoiceMenu
                  label={t.site}
                  value={site}
                  options={(['all', ...SITES] as const).map((id) => ({ value: id, label: t.sites[id] }))}
                  onChange={(value) => {
                    setSite(value as 'all' | Site)
                    setCurrentId(null)
                  }}
                  className="kit-button kit-button-outline kit-button-small"
                  srLabel={false}
                >
                  {t.site} <span className="kit-desk-filter-value">{t.sites[site]}</span>
                </ChoiceMenu>
                <UndoButton onUndo={takeBack} count={undoCount} last={last} label={t.undo} />
                <button type="button" className="kit-button kit-button-outline kit-button-small" onClick={() => setInviting(true)}>
                  {t.invite}
                </button>
              </div>
            </>
          }
          side={
            <>
              {inviting ? inviteForm : current && sideOf(current)}
              <SideBlock title={t.todoTitle} end={todos.length || undefined} flush>
                {todos.length > 0 ? (
                  <ul className="kit-lines" style={vars({ '--kit-line': '36px', '--kit-line-anchor': '72px' })}>
                    {todos.map(todoLine)}
                  </ul>
                ) : (
                  <p className="kit-desk-none">{t.noTodo}</p>
                )}
              </SideBlock>
              <SideBlock title={t.log} flush>
                <ul className="kit-lines" style={vars({ '--kit-line': '48px', '--kit-line-anchor': '72px' })}>
                  {book.log.slice(0, 5).map((change) => (
                    <DeskLine key={change.id} anchor={change.day === TODAY ? t.today : day(change.day)} name={change.what[lang]} sub={change.by[lang]} />
                  ))}
                </ul>
              </SideBlock>
            </>
          }
          sideLabel={t.side}
          foot={
            <BoardFoot
              legendLabel={SHOP.marks[lang]}
              legend={[
                { icon: <CanCheck />, label: t.legend.yes },
                { mark: 'added', label: t.legend.added },
                { mark: 'free', label: t.legend.brief },
                { mark: 'shut', label: t.legend.shut },
                { mark: 'want', label: t.legend.asked },
              ]}
            />
          }
        >
          <div className="kit-work-scroll" ref={listRef}>
            {/* 표 머리가 없는 폭의 정렬 — 머리의 정렬 버튼과 같은 값을 쓴다 */}
            <div className="kit-desk-pick-head">
              <span>{t.found(rows.length)}</span>
              <select className="kit-desk-sort-select" aria-label={t.sortLabel} value={sort?.key ?? 'role'} onChange={(event) => setSort({ key: event.target.value, direction: event.target.value === 'seen' ? 'descending' : 'ascending' })}>
                {(['role', 'name', 'seen'] as const).map((key) => (
                  <option key={key} value={key}>
                    {t.sorts[key]}
                  </option>
                ))}
              </select>
            </div>
            {rows.length === 0 ? (
              <p className="kit-desk-none">{t.empty}</p>
            ) : (
              <table className="kit-table kit-desk-table" data-density="tight">
                <colgroup>
                  <col style={vars({ '--kit-desk-col': '200px' })} />
                  <col style={vars({ '--kit-desk-col': '88px' })} />
                  {WORKS.map((work) => (
                    <col key={work} />
                  ))}
                  <col style={vars({ '--kit-desk-col': lang === 'ko' ? '100px' : '108px' })} />
                  <col style={vars({ '--kit-desk-col': '44px' })} />
                </colgroup>
                <thead>
                  <tr>
                    <SortHeader label={t.columns.name} sortKey="name" sort={sort} onSort={setSort} first="ascending" />
                    <SortHeader label={t.columns.role} sortKey="role" sort={sort} onSort={setSort} first="ascending" />
                    {WORKS.map((work) => (
                      <th key={work} scope="col" className="kit-can-cell">
                        {t.works[work]}
                      </th>
                    ))}
                    <SortHeader label={t.columns.seen} sortKey="seen" sort={sort} onSort={setSort} />
                    <th scope="col" className="kit-desk-menucell">
                      <span className="kit-sr">{t.columns.more}</span>
                    </th>
                  </tr>
                </thead>
                {groups.map((group) => (
                  <tbody key={group.id}>
                    <tr className="kit-table-band">
                      <th scope="rowgroup" colSpan={WORKS.length + 4}>
                        {t.sites[group.id]} <span>{t.people(group.members.length)}</span> {group.id === 'mangwon' && <span>{t.opening}</span>}
                      </th>
                    </tr>
                    {group.members.map(renderRow)}
                  </tbody>
                ))}
              </table>
            )}
          </div>
        </DeskWork>
      </DeskFrame>
    </div>
  )
}
