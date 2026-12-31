import { useId, useRef, useState } from 'react'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { ChoiceMenu, ChosenChips, DeadlineAnchor, DeskCheck, FilterRail, Pager, SortChoice } from '@skills/screen-kit/assets/ScreenKitDesk'
import { BoardFoot, DeskActions, DeskFacts, DeskFrame, DeskLine, DeskNow, DeskWork, Kbd, SideBlock, UndoButton, useFollow, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { Tally } from '@skills/screen-kit/assets/ScreenKitDeskTable'
import { deadlineOf } from '@skills/screen-kit/assets/deadline'
import { keepOrder, listMove, nextInLine } from '@skills/screen-kit/assets/deskKeys'
import { chosenFilters, countOptions, matchesFilters, pageRange, toggleFilter } from '@skills/screen-kit/assets/deskList'
import { addDays } from '@skills/screen-kit/assets/deskTable'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { APPLICANTS, JOBS, type Applicant, type Job, type Pay, type Stage } from './jobData'
import { dayText, fullDayText, SHOP, TODAY, weekdayText } from './manageShop'

/* 채용 관리 — 망원점을 여는 국수집의 열여섯 공고에 누가 와 있나.
 * 하루에 가장 많이 하는 처리: 새 지원서를 읽고 전화할 사람으로 넘기거나 돌려보낸다. 가장 큰 면의 축: 공고 × 채용 단계.
 * 줄의 닻은 마감 칸이고, 오른쪽 네 칸이 새 지원 → 전화 → 면접 → 뽑음의 수다. 칸을 누르면 그 단계의 사람이 옆 칸에 온다.
 * 넘기거나 돌려보내도 줄은 제자리다(정렬을 다시 누르면 새로 선다). 다음 지원서는 고른 공고가 아니라 가장 오래 기다린 사람이다.
 * 밖으로 나가는 말(돌려보내기·면접 알림)은 바로 보내지 않고 저녁 6시에 한꺼번에 나간다 — 잘못 눌러도 되돌릴 수 있다 */

const PER_PAGE = 10
const NOW = '10:40'
/** 새 지원서는 사흘 안에 본다 */
const READ_LIMIT = 3
const STAGES: Stage[] = ['new', 'call', 'meet', 'hired']
const GROUP_IDS = ['branch', 'role', 'career', 'kind'] as const
const OPTIONS: Record<(typeof GROUP_IDS)[number], string[]> = {
  branch: ['seongsu', 'mangwon', 'hq', 'mill'],
  role: ['kitchen', 'hall', 'delivery', 'office'],
  career: ['new', 'junior', 'senior'],
  kind: ['full', 'contract', 'part'],
}
const valuesOf = (job: Job) => ({ branch: job.branch, role: job.role, career: job.career, kind: job.kind })
const YEARS = { new: 0, junior: 1, senior: 4 }

const COPY = defineCopy({
  ko: {
    brand: '국수집 채용',
    navLabel: '채용 화면 메뉴',
    nav: { jobs: '공고', people: '지원자', meets: '면접', sent: '보낸 말' },
    title: '공고',
    person: { seat: '인사', name: '김태윤' },
    date: '11월 30일 월요일',
    search: '공고 찾기',
    searchHint: '공고, 지점, 지원자',
    filtersTitle: '거르기',
    reset: '모두 풀기',
    groups: { branch: '지점', role: '하는 일', career: '경력', kind: '일하는 꼴' },
    groupSuffix: '거르기 접기',
    countSuffix: '개',
    options: {
      branch: { seongsu: '성수 본점', mangwon: '망원점', hq: '본사', mill: '제면소' },
      role: { kitchen: '주방', hall: '홀', delivery: '배달', office: '사무' },
      career: { new: '처음도 좋아요', junior: '1~3년', senior: '4년 이상' },
      kind: { full: '정규직', contract: '계약직', part: '아르바이트' },
    } as Record<string, Record<string, string>>,
    count: (n: number) => `공고 ${n}개`,
    sortLabel: '정렬',
    sorts: { wait: '오래 기다린 순', due: '마감 임박순', new: '최신순' },
    chipsLabel: '고른 조건',
    removeSuffix: ' 조건 빼기',
    filterToggle: '조건',
    filterCount: (n: number) => `${n}개 고름`,
    stars: '별표만',
    star: (title: string) => `${title} 별표`,
    undo: '되돌리기',
    columns: { due: '마감', name: '공고', pay: '급여', star: '별표' },
    stages: { new: '새 지원', call: '전화', meet: '면접', hired: '뽑음' },
    waited: (n: number) => (n === 0 ? '오늘' : `${n}일째`),
    tallyOf: (title: string) => `${title}의 지원자`,
    pay: (pay: Pay) => (pay == null ? '만나서 정함' : pay.kind === 'hour' ? `시급 ${pay.amount.toLocaleString('ko-KR')}원` : `월 ${pay.amount}만 원`),
    posted: (day: string) => `${day} 올림`,
    always: '상시',
    alwaysLong: '상시 채용',
    dateShort: (iso: string) => `${Number(iso.slice(5, 7))}.${Number(iso.slice(8, 10))}`,
    anchorLabel: (days: number, date: string) => (days === 0 ? `오늘 마감, ${date}` : `마감 ${days}일 전, ${date}`),
    dueLine: (date: string) => `${date} 마감`,
    pagerLabel: '공고 목록 쪽',
    prev: '이전 쪽',
    next: '다음 쪽',
    pageSuffix: '쪽',
    empty: '맞는 공고가 없어요. 조건을 하나 빼 보세요.',
    side: '고른 지원자',
    back: '공고 목록',
    blocks: { new: '지금 볼 지원서', call: '전화할 사람', meet: '면접 볼 사람', hired: '뽑은 사람', none: '고른 공고' },
    order: (n: number, total: number) => `새 지원 ${total}명 중 ${n}번째`,
    facts: { time: '시간', years: '경력', away: '거리', health: '보건증' },
    time: { yes: (hours: string) => `${hours} 모두 돼요`, part: (hours: string) => `${hours} 가운데 안 되는 날이 있어요`, no: () => '시간이 맞지 않아요' },
    years: (n: number) => (n === 0 ? '처음이에요' : `${n}년`),
    asked: (career: string) => `공고는 ${career}`,
    away: (n: number) => `가게까지 ${n}분`,
    health: { yes: '있어요', no: '아직 없어요' },
    whyMeet: (day: string) => `${day}에 면접을 봐요.`,
    whyHired: '뽑은 사람이에요. 첫 출근 날은 지점에서 정해요.',
    whyNone: '아직 지원한 사람이 없어요. 마감을 늘리거나 급여를 다시 보세요.',
    whyPlain: '남긴 말이 없어요. 이력서에 적은 것만 있어요.',
    toCall: '전화할 사람으로',
    toMeet: '면접 잡기',
    toHire: '뽑기',
    hireCheck: '일할 날과 급여를 이야기했어요',
    came: ({ day, days }: { day: string; days: number }) => (days === 0 ? '오늘 지원했어요' : `${day}에 지원하고 ${days}일째 기다려요`),
    meetLabel: '면접 볼 때',
    phone: '전화하기',
    later: '나중에',
    reject: '돌려보내기',
    hintNew: '돌려보내는 말은 저녁 6시에 나가요',
    hintMeet: '면접 알림은 저녁 6시에 나가요',
    did: {
      call: (name: string) => `${name}, 전화할 사람으로 넘겼어요`,
      meet: (name: string, day: string) => `${name}, ${day} 면접을 잡았어요`,
      hired: (name: string) => `${name}, 뽑았어요`,
      reject: (name: string) => `${name}, 저녁 6시에 돌려보내요`,
      extend: (title: string, day: string) => `${title}, 마감을 ${day}로 늘렸어요`,
      close: (title: string) => `${title}, 공고를 닫았어요`,
      undone: (what: string) => `되돌렸어요: ${what}`,
    },
    people: '이 공고의 지원자',
    peopleOf: (n: number) => `${n}명`,
    job: '이 공고',
    jobFacts: { hours: '시간', pay: '급여', posted: '올린 날', due: '마감' },
    extend: '일주일 늘리기',
    close: '공고 닫기',
    totals: { wait: '새 지원', all: (n: number) => `전체 ${n}`, out: '저녁 6시에 보낼 말' },
    now: { label: (n: number) => `볼 지원서 ${n}개`, sub: (title: string, days: string) => `${title}, ${days}`, open: '보기' },
    keysLabel: '단축키',
    keys: [
      ['Enter', '넘기고 다음 지원서'],
      ['R', '돌려보내기'],
      ['← →', '앞뒤 새 지원자'],
      ['↑ ↓', '위아래 공고'],
      ['Ctrl K', '공고 찾기'],
      ['Ctrl Z', '되돌리기'],
    ] as [string, string][],
  },
  en: {
    brand: 'Noodle House Hiring',
    navLabel: 'Hiring menu',
    nav: { jobs: 'Jobs', people: 'Applicants', meets: 'Interviews', sent: 'Sent' },
    title: 'Jobs',
    person: { seat: 'Hiring', name: 'Taeyun' },
    date: 'Mon, Nov 30',
    search: 'Find a job',
    searchHint: 'Job, site or applicant',
    filtersTitle: 'Filters',
    reset: 'Clear all',
    groups: { branch: 'Site', role: 'Work', career: 'Experience', kind: 'Type' },
    groupSuffix: 'filters, collapse',
    countSuffix: ' jobs',
    options: {
      branch: { seongsu: 'Seongsu', mangwon: 'Mangwon', hq: 'Head office', mill: 'Noodle mill' },
      role: { kitchen: 'Kitchen', hall: 'Floor', delivery: 'Delivery', office: 'Office' },
      career: { new: 'None needed', junior: '1–3 years', senior: '4+ years' },
      kind: { full: 'Full time', contract: 'Contract', part: 'Part time' },
    } as Record<string, Record<string, string>>,
    count: (n: number) => `${n} jobs`,
    sortLabel: 'Sort',
    sorts: { wait: 'Longest wait', due: 'Closing soon', new: 'Newest' },
    chipsLabel: 'Chosen filters',
    removeSuffix: ', remove filter',
    filterToggle: 'Filters',
    filterCount: (n: number) => `${n} chosen`,
    stars: 'Starred',
    star: (title: string) => `Star ${title}`,
    undo: 'Undo',
    columns: { due: 'Closes', name: 'Job', pay: 'Pay', star: 'Star' },
    stages: { new: 'New', call: 'Call', meet: 'Interview', hired: 'Hired' },
    waited: (n: number) => (n === 0 ? 'Today' : `${n} d`),
    tallyOf: (title: string) => `Applicants for ${title}`,
    pay: (pay: Pay) => (pay == null ? 'To discuss' : pay.kind === 'hour' ? `₩${pay.amount.toLocaleString('en-US')}/h` : `₩${(pay.amount / 100).toFixed(1)}M/mo`),
    posted: (day: string) => `Posted ${day}`,
    always: 'Open',
    alwaysLong: 'Always open',
    dateShort: (iso: string) => dayText({ iso, lang: 'en' }),
    anchorLabel: (days: number, date: string) => (days === 0 ? `Closes today, ${date}` : `Closes in ${days} days, ${date}`),
    dueLine: (date: string) => `Closes ${date}`,
    pagerLabel: 'Job list pages',
    prev: 'Previous page',
    next: 'Next page',
    pageSuffix: '',
    empty: 'No jobs match. Try removing a filter.',
    side: 'Selected applicant',
    back: 'Job list',
    blocks: { new: 'Read this one now', call: 'To call', meet: 'Interview booked', hired: 'Hired', none: 'Selected job' },
    order: (n: number, total: number) => `New, ${n} of ${total}`,
    facts: { time: 'Hours', years: 'Experience', away: 'Distance', health: 'Health card' },
    time: { yes: (hours: string) => `${hours}, all fine`, part: (hours: string) => `${hours}, not every day`, no: () => 'Hours do not fit' },
    years: (n: number) => (n === 0 ? 'None yet' : `${n} years`),
    asked: (career: string) => `job asks ${career.toLowerCase()}`,
    away: (n: number) => `${n} minutes to the shop`,
    health: { yes: 'Yes', no: 'Not yet' },
    whyMeet: (day: string) => `Interview on ${day}.`,
    whyHired: 'Hired. The site sets the first day.',
    whyNone: 'No one has applied yet. Extend the closing date or rethink the pay.',
    whyPlain: 'Left no message, only a résumé.',
    toCall: 'Move to call',
    toMeet: 'Book the interview',
    toHire: 'Hire',
    hireCheck: 'We agreed on the start date and pay',
    came: ({ day, days }: { day: string; days: number }) => (days === 0 ? 'Applied today' : `Applied ${day}, waiting ${days} ${days === 1 ? 'day' : 'days'}`),
    meetLabel: 'Interview time',
    phone: 'Call',
    later: 'Later',
    reject: 'Decline',
    hintNew: 'Declines go out at 6 pm',
    hintMeet: 'Interview notices go out at 6 pm',
    did: {
      call: (name: string) => `${name} moved to call`,
      meet: (name: string, day: string) => `${name}: interview on ${day}`,
      hired: (name: string) => `${name} hired`,
      reject: (name: string) => `${name}: declined at 6 pm`,
      extend: (title: string, day: string) => `${title}: now closes ${day}`,
      close: (title: string) => `${title}: job closed`,
      undone: (what: string) => `Undone: ${what}`,
    },
    people: 'Applicants for this job',
    peopleOf: (n: number) => `${n}`,
    job: 'This job',
    jobFacts: { hours: 'Hours', pay: 'Pay', posted: 'Posted', due: 'Closes' },
    extend: 'Extend a week',
    close: 'Close the job',
    totals: { wait: 'New', all: (n: number) => `${n} in all`, out: 'Going out at 6 pm' },
    now: { label: (n: number) => `${n} to read`, sub: (title: string, days: string) => `${title}, ${days}`, open: 'Open' },
    keysLabel: 'Shortcuts',
    keys: [
      ['Enter', 'Move on and read the next'],
      ['R', 'Decline'],
      ['← →', 'Previous or next new applicant'],
      ['↑ ↓', 'Previous or next job'],
      ['Ctrl K', 'Find a job'],
      ['Ctrl Z', 'Undo'],
    ] as [string, string][],
  },
})

type SortId = 'wait' | 'due' | 'new'
type Book = { jobs: Job[]; people: Applicant[]; out: string[] }

/** 면접 볼 수 있는 때 — 이번 주와 다음 주의 평일 오후 */
const SLOTS = [2, 3, 4, 8, 9].map((n) => `${addDays(TODAY, n)} 14:00`)

/** 줄의 차례 — 화면을 열 때와 정렬을 누를 때만 셈한다. 처리할 때마다 셈하면 방금 본 공고가 네 줄 아래로 달아난다 */
const orderOf = ({ jobs, people, sort }: { jobs: Job[]; people: Applicant[]; sort: SortId }) => {
  const waitOf = (job: Job) => Math.max(-1, ...people.filter((person) => person.job === job.id && person.stage === 'new').map((person) => person.days))
  const byDue = (a: Job, b: Job) => (a.due ?? '9999').localeCompare(b.due ?? '9999')
  return [...jobs]
    .sort((a, b) => (sort === 'new' ? b.posted.localeCompare(a.posted) : sort === 'due' ? byDue(a, b) : waitOf(b) - waitOf(a) || byDue(a, b)))
    .map((job) => job.id)
}

export const JobsScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const railId = useId()
  const day = (iso: string) => dayText({ iso, lang })
  const { state: book, act, undo, count: undoCount, last } = useUndo<Book>({ jobs: JOBS, people: APPLICANTS, out: [] })
  const [selected, setSelected] = useState<Record<string, string[]>>({ branch: ['seongsu', 'mangwon'] })
  const [sort, setSort] = useState<SortId>('wait')
  const [order, setOrder] = useState(() => orderOf({ jobs: JOBS, people: APPLICANTS, sort: 'wait' }))
  // "나중에"로 미룬 지원서 — 다음 것을 고를 때 건너뛴다
  const [later, setLater] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [stars, setStars] = useState<string[]>(JOBS.filter((job) => job.star).map((job) => job.id))
  const [starred, setStarred] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [personId, setPersonId] = useState<string | null>(null)
  const [slot, setSlot] = useState(SLOTS[0])
  const [checked, setChecked] = useState(false)
  // back이면 결과 뒤에 되돌리기가 선다
  const [note, setNote] = useState<{ text: string; back?: boolean } | null>(null)
  const [sideOpen, setSideOpen] = useState(false)
  const screenRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const filterToggleRef = useRef<HTMLButtonElement>(null)
  const press = usePressGate()

  // 영어는 지점 뒤에 오는 이름의 첫 글자를 낮춘다 — Mangwon floor manager
  const titleOf = (job: Job) => `${t.options.branch[job.branch]} ${lang === 'en' ? job.title.en.charAt(0).toLowerCase() + job.title.en.slice(1) : job.title.ko}`
  const peopleOf = ({ job, stage }: { job: string; stage?: Stage }) => book.people.filter((person) => person.job === job && (!stage || person.stage === stage)).sort((a, b) => b.days - a.days)

  const groups = GROUP_IDS.map((id) => ({ id, label: t.groups[id], options: OPTIONS[id].map((value) => ({ value, label: t.options[id][value] })) }))
  const railGroups = groups.map((group) => {
    const counts = countOptions({ items: book.jobs, valuesOf, selected, group: group.id, options: OPTIONS[group.id] })
    return { ...group, options: group.options.map((option) => ({ ...option, count: counts[option.value] })) }
  })
  const chosen = chosenFilters({ groups, selected })
  const needle = query.trim().toLowerCase()
  const rows = keepOrder({
    items: book.jobs.filter(
      (job) =>
        matchesFilters({ selected, values: valuesOf(job) }) &&
        (!starred || stars.includes(job.id)) &&
        (!needle || `${titleOf(job)} ${peopleOf({ job: job.id }).map((person) => person.name[lang]).join(' ')}`.toLowerCase().includes(needle)),
    ),
    order,
  })
  const range = pageRange({ total: rows.length, page, perPage: PER_PAGE })
  // 새 지원서의 차례 — 정렬한 기준을 사람에게도 쓴다. 오래 기다린 순이면 공고를 넘어 오래 기다린 사람부터(같으면 줄의 차례)
  const inRows = rows.flatMap((job) => peopleOf({ job: job.id, stage: 'new' }))
  const queue = sort === 'wait' ? [...inRows].sort((a, b) => b.days - a.days) : inRows
  const job = rows.find((item) => item.id === jobId) ?? rows[range.from - 1] ?? null
  const people = job ? STAGES.flatMap((stage) => peopleOf({ job: job.id, stage })) : []
  const person = people.find((item) => item.id === personId) ?? people[0] ?? null
  useFollow({ ref: listRef, current: job?.id })

  const change = (next: Record<string, string[]>) => {
    setSelected(next)
    setPage(1)
    setJobId(null)
  }
  const goTo = ({ job: nextJob, person: nextPerson }: { job: string; person?: string }) => {
    setJobId(nextJob)
    setPersonId(nextPerson ?? null)
    setChecked(false)
    const index = rows.findIndex((item) => item.id === nextJob)
    if (index >= 0) setPage(Math.floor(index / PER_PAGE) + 1)
  }
  const goPerson = (next?: Applicant) => next && goTo({ job: next.job, person: next.id })
  const goNext = ({ from, skipped = later }: { from: Applicant; skipped?: string[] }) => {
    const next = nextInLine({ line: queue.map((item) => item.id), from: from.id, later: skipped })
    goPerson(queue.find((item) => item.id === next) ?? from)
  }
  const putLater = (who: Applicant) => {
    const skipped = [...later.filter((id) => id !== who.id), who.id]
    setLater(skipped)
    goNext({ from: who, skipped })
  }
  const patch = ({ who, label, next, out }: { who: Applicant; label: string; next: Partial<Applicant> | null; out?: boolean }) => {
    act(
      label,
      (now) => ({
        ...now,
        people: next ? now.people.map((item) => (item.id === who.id ? { ...item, ...next, days: 0 } : item)) : now.people.filter((item) => item.id !== who.id),
        out: out ? [...now.out, who.id] : now.out,
      }),
      who.id,
    )
    setNote({ text: label, back: true })
    if (who.stage === 'new' && queue.length > 1) goNext({ from: who })
    else goTo({ job: who.job, person: next ? who.id : undefined })
  }
  const advance = () => {
    if (!person) return
    const name = person.name[lang]
    if (person.stage === 'new') return patch({ who: person, label: t.did.call(name), next: { stage: 'call' } })
    if (person.stage === 'call') {
      const iso = slot.slice(0, 10)
      return patch({ who: person, label: t.did.meet(name, day(iso)), next: { stage: 'meet', meet: iso }, out: true })
    }
    if (person.stage === 'meet' && checked) patch({ who: person, label: t.did.hired(name), next: { stage: 'hired' }, out: true })
  }
  const reject = () => person && person.stage !== 'hired' && patch({ who: person, label: t.did.reject(person.name[lang]), next: null, out: true })
  const takeBack = () => {
    const back = undo()
    if (!back) return
    setNote({ text: t.did.undone(back.label) })
    const who = book.people.find((item) => item.id === back.id) ?? APPLICANTS.find((item) => item.id === back.id)
    if (who) goTo({ job: who.job, person: who.id })
    else if (back.id) goTo({ job: back.id })
  }
  const extend = (target: Job) => {
    if (!target.due) return
    const due = addDays(target.due, 7)
    const label = t.did.extend(titleOf(target), day(due))
    act(label, (now) => ({ ...now, jobs: now.jobs.map((item) => (item.id === target.id ? { ...item, due } : item)) }), target.id)
    setNote({ text: label, back: true })
    setJobId(target.id)
  }
  const closeJob = (target: Job) => {
    const label = t.did.close(titleOf(target))
    act(label, (now) => ({ ...now, jobs: now.jobs.filter((item) => item.id !== target.id) }), target.id)
    setNote({ text: label, back: true })
    setJobId(null)
    setPersonId(null)
  }
  const move = (key: 'ArrowDown' | 'ArrowUp') => {
    const next = listMove({ key, index: rows.findIndex((item) => item.id === job?.id), count: rows.length })
    if (next !== null) goTo({ job: rows[next].id })
  }
  const turn = (by: 1 | -1) => {
    const at = queue.findIndex((item) => item.id === person?.id)
    goPerson(at < 0 ? queue[0] : queue[at + by])
  }

  useHotkeys(
    {
      Enter: () => press(advance),
      R: () => press(reject),
      ArrowDown: () => move('ArrowDown'),
      ArrowUp: () => move('ArrowUp'),
      ArrowLeft: () => turn(-1),
      ArrowRight: () => turn(1),
      'Ctrl+K': () => screenRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus(),
      'Ctrl+Z': takeBack,
    },
    { within: screenRef },
  )

  const subOf = ({ stage, list }: { stage: Stage; list: Applicant[] }) => {
    if (list.length === 0 || stage === 'hired') return ''
    if (stage === 'meet') {
      const first = list.map((item) => item.meet ?? '').sort()[0]
      return `${weekdayText({ iso: first, lang })} ${Number(first.slice(8))}`
    }
    return t.waited(list[0].days)
  }

  const renderRow = (item: Job) => {
    const title = titleOf(item)
    const deadline = deadlineOf({ due: item.due, today: TODAY })
    const isOpen = item.id === job?.id
    const saved = stars.includes(item.id)
    return (
      <li key={item.id} className="kit-desk-row" data-open={isOpen || undefined}>
        <DeadlineAnchor due={item.due} today={TODAY} dateText={item.due ? t.dateShort(item.due) : undefined} alwaysText={t.always} label={item.due && deadline.days != null ? t.anchorLabel(deadline.days, day(item.due)) : t.alwaysLong} />
        <div>
          <button
            type="button"
            className="kit-desk-row-title"
            data-id={item.id}
            data-hotkey-through={isOpen || undefined}
            aria-current={isOpen ? 'true' : undefined}
            onClick={() => {
              goTo({ job: item.id })
              setSideOpen(true)
            }}
          >
            {title}
          </button>
          {/* 처음도 좋은 아르바이트가 열에 여덟이라 다른 것만 적는다 — 시급인지 월급인지는 급여 칸이 말한다 */}
          <p className="kit-desk-row-note">
            {[item.hours[lang], item.career !== 'new' && t.options.career[item.career], item.kind === 'contract' && t.options.kind.contract].filter(Boolean).join(', ')}
          </p>
        </div>
        <p className="kit-desk-row-value" data-muted={item.pay == null || undefined}>
          {t.pay(item.pay)}
          <small>{t.posted(day(item.posted))}</small>
        </p>
        <p className="kit-desk-row-due" data-tone={deadline.kind === 'soon' ? 'soon' : undefined}>
          {item.due ? (
            <>
              {t.dueLine(day(item.due))}
              <b>{deadline.label}</b>
            </>
          ) : (
            t.alwaysLong
          )}
        </p>
        <Tally
          label={t.tallyOf(title)}
          reachable={isOpen}
          steps={STAGES.map((stage) => {
            const list = peopleOf({ job: item.id, stage })
            const sub = subOf({ stage, list })
            const count = stage === 'hired' ? `${list.length}/${item.need}` : String(list.length)
            return {
              id: stage,
              label: t.stages[stage],
              count,
              sub,
              none: list.length === 0,
              wait: stage === 'new' && list.length > 0,
              over: stage === 'new' && (list[0]?.days ?? 0) > READ_LIMIT,
              current: isOpen && person?.stage === stage,
              onSelect: () => {
                goTo({ job: item.id, person: list[0]?.id })
                setSideOpen(true)
              },
            }
          })}
        />
        <button type="button" className="kit-desk-toggle" aria-pressed={saved} aria-label={t.star(title)} onClick={() => setStars(saved ? stars.filter((id) => id !== item.id) : [...stars, item.id])}>
          <Icon name="star" size={18} />
        </button>
      </li>
    )
  }

  const after = { result: note?.text, onUndo: note?.back ? takeBack : undefined, undoLabel: t.undo }

  const personBlock = ({ who, of }: { who: Applicant; of: Job }) => {
    const at = queue.findIndex((item) => item.id === who.id)
    const { stage } = who
    return (
      <SideBlock title={t.blocks[stage]} end={at >= 0 ? t.order(at + 1, queue.length) : undefined}>
        <DeskActions
          name={
            <>
              {who.name[lang]} <small>{titleOf(of)}</small>
            </>
          }
          why={stage === 'hired' ? t.whyHired : stage === 'meet' && who.meet ? t.whyMeet(fullDayText({ iso: who.meet, lang })) : (who.said?.[lang] ?? t.whyPlain)}
          confirm={
            stage === 'meet' ? (
              <>
                <DeskCheck checked={checked} onChange={setChecked} />
                {t.hireCheck}
              </>
            ) : stage === 'new' ? (
              t.came({ day: day(addDays(TODAY, -who.days)), days: who.days })
            ) : undefined
          }
          main={
            <>
              <DeskFacts
                items={[
                  [t.facts.time, <span className={who.time === 'yes' ? undefined : 'kit-desk-em'}>{t.time[who.time](of.hours[lang])}</span>, 1],
                  [t.facts.years, <span className={who.years < YEARS[of.career] ? 'kit-desk-em' : undefined}>{t.years(who.years)}{who.years < YEARS[of.career] && `, ${t.asked(t.options.career[of.career])}`}</span>, 1],
                  [t.facts.away, t.away(who.away), 1],
                  [t.facts.health, <span className={who.health ? undefined : 'kit-desk-em'}>{t.health[who.health ? 'yes' : 'no']}</span>, 1],
                ]}
              />
              {stage === 'call' && (
                <div className="kit-desk-fill-row">
                  <ChoiceMenu label={t.meetLabel} value={slot} options={SLOTS.map((value) => ({ value, label: `${fullDayText({ iso: value.slice(0, 10), lang })} ${value.slice(11)}` }))} onChange={setSlot} prefer="start" />
                </div>
              )}
              {stage !== 'hired' && (
                <button type="button" className="kit-button" aria-keyshortcuts="Enter" disabled={stage === 'meet' && !checked} onClick={() => press(advance)}>
                  {stage === 'new' ? t.toCall : stage === 'call' ? t.toMeet : t.toHire}
                  <Kbd>Enter</Kbd>
                </button>
              )}
            </>
          }
          more={
            stage === 'hired' ? undefined : (
              <>
                {stage === 'new' ? (
                  <button type="button" className="kit-button kit-button-outline" onClick={() => press(() => putLater(who))}>
                    {t.later}
                  </button>
                ) : (
                  <a className="kit-button kit-button-outline" href={`tel:${who.phone}`}>
                    {t.phone}
                  </a>
                )}
                <button type="button" className="kit-button kit-button-outline" aria-keyshortcuts="R" onClick={() => press(reject)}>
                  {t.reject}
                </button>
              </>
            )
          }
          {...after}
          hint={stage === 'new' ? t.hintNew : stage === 'call' ? t.hintMeet : undefined}
        />
      </SideBlock>
    )
  }

  const sideOf = (of: Job) => (
    <>
      {person ? (
        personBlock({ who: person, of })
      ) : (
        <SideBlock title={t.blocks.none}>
          <DeskActions name={titleOf(of)} why={t.whyNone} {...after} main={null} />
        </SideBlock>
      )}
      {people.length > 0 && (
        <SideBlock title={t.people} end={t.peopleOf(people.length)} flush>
          <ul className="kit-lines" style={vars({ '--kit-line': '36px', '--kit-line-anchor': lang === 'ko' ? '56px' : '64px' })}>
            {people.map((item) => (
              <DeskLine
                key={item.id}
                id={item.id}
                anchor={t.stages[item.stage]}
                name={item.name[lang]}
                end={item.stage === 'meet' && item.meet ? day(item.meet) : item.stage === 'hired' ? undefined : t.waited(item.days)}
                current={item.id === person?.id}
                through={item.id === person?.id}
                onSelect={() => goPerson(item)}
              />
            ))}
          </ul>
        </SideBlock>
      )}
      <SideBlock title={t.job}>
        <DeskFacts
          style={{ marginBlockStart: 0 }}
          items={[
            [t.jobFacts.pay, t.pay(of.pay)],
            [t.jobFacts.hours, of.hours[lang]],
            [t.jobFacts.due, of.due ? fullDayText({ iso: of.due, lang }) : t.alwaysLong],
          ]}
        />
        <div className="kit-act-more">
          <button type="button" className="kit-button kit-button-outline" disabled={!of.due} onClick={() => press(() => extend(of))}>
            {t.extend}
          </button>
          <button type="button" className="kit-button kit-button-outline" onClick={() => press(() => closeJob(of))}>
            {t.close}
          </button>
        </div>
      </SideBlock>
    </>
  )

  // 걸러 보는 동안에는 몇 가운데 몇인지 함께 — 옆 칸의 차례(12명 중 1번째)와 어긋나 보이지 않게
  const allNew = book.people.filter((item) => item.stage === 'new').length
  const first = queue[0]
  const firstJob = first && book.jobs.find((item) => item.id === first.job)

  // 좁은 화면에서 거르기 칸을 여는 버튼
  const filterToggle = (
    <button ref={filterToggleRef} type="button" className="kit-button kit-button-outline kit-desk-filter-toggle" aria-expanded={filtersOpen} aria-controls={railId} onClick={() => setFiltersOpen(!filtersOpen)}>
      <Icon name="filter" size={16} strokeWidth={2} />
      {t.filterToggle}
      {chosen.length > 0 && (
        <>
          <span className="kit-desk-badge" aria-hidden="true">
            {chosen.length}
          </span>
          <span className="kit-sr">{t.filterCount(chosen.length)}</span>
        </>
      )}
    </button>
  )

  return (
    <div className="kit-screen kit-desk" ref={screenRef}>
      <DeskFrame
        kind="top"
        brand={t.brand}
        nav={[
          { href: '#/screen-kit', label: t.nav.jobs, count: book.jobs.length, current: true },
          { href: '#/screen-kit', label: t.nav.people, count: book.people.length },
          { href: '#/screen-kit', label: t.nav.meets, count: book.people.filter((item) => item.stage === 'meet').length },
          { href: '#/screen-kit', label: t.nav.sent },
        ]}
        navLabel={t.navLabel}
        lead={
          <SearchField
            label={t.search}
            placeholder={t.searchHint}
            value={query}
            onChange={(value) => {
              setQuery(value)
              setPage(1)
              setJobId(null)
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
          title={t.count(rows.length)}
          style={vars({ '--kit-work-side': '376px', '--kit-work-fit': '1056px', ...(lang === 'ko' ? { '--kit-act-head': '3.5lh' } : { '--kit-desk-row-value': '92px' }) })}
          narrow={{ open: sideOpen, onBack: () => setSideOpen(false), backLabel: t.back }}
          now={
            first &&
            firstJob && (
              <DeskNow label={t.now.label(queue.length)} title={first.name[lang]} sub={t.now.sub(titleOf(firstJob), t.waited(first.days))}>
                <button
                  type="button"
                  className="kit-button"
                  onClick={() => {
                    goPerson(first)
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
              <ChosenChips
                label={t.chipsLabel}
                chosen={chosen}
                removeSuffix={t.removeSuffix}
                onRemove={({ group, value }) => change(toggleFilter({ selected, group, value }))}
                clearLabel={t.reset}
                onClear={() => change({})}
                leading={filterToggle}
              />
              <SortChoice
                label={t.sortLabel}
                value={sort}
                onChange={(value) => {
                  // 같은 정렬을 다시 눌러도 새로 세운다 — 처리하는 동안 줄은 제자리였다
                  setSort(value as SortId)
                  setOrder(orderOf({ ...book, sort: value as SortId }))
                  setLater([])
                  setJobId(null)
                  setPersonId(null)
                  setPage(1)
                }}
                options={(['wait', 'due', 'new'] as const).map((id) => ({ value: id, label: t.sorts[id] }))}
              />
              <div className="kit-work-end">
                <button type="button" className="kit-button kit-button-outline kit-button-small" aria-pressed={starred} onClick={() => { setStarred(!starred); setPage(1); setJobId(null) }}>
                  {t.stars} <span className="kit-desk-filter-value">{stars.length}</span>
                </button>
                <UndoButton onUndo={takeBack} count={undoCount} last={last} label={t.undo} />
              </div>
            </>
          }
          side={job && sideOf(job)}
          sideLabel={t.side}
          foot={
            <BoardFoot
              totals={[
                { label: t.totals.wait, value: queue.length, of: queue.length === allNew ? undefined : t.totals.all(allNew) },
                { label: t.totals.out, value: book.out.length },
              ]}
            >
              <Pager
                total={rows.length}
                page={range.page}
                perPage={PER_PAGE}
                onPage={(next) => {
                  setPage(next)
                  goTo({ job: rows[(next - 1) * PER_PAGE]?.id ?? '' })
                }}
                rangeText={({ from, to, total }) => (total > PER_PAGE ? `${from}–${to}` : '')}
                label={t.pagerLabel}
                prevLabel={t.prev}
                nextLabel={t.next}
                pageSuffix={t.pageSuffix}
              />
            </BoardFoot>
          }
        >
          <div
            className="kit-desk-browse"
            data-filters-open={filtersOpen || undefined}
            onKeyDown={(event) => {
              // 노트북 폭에서는 거르기 칸이 줄 위에 뜬다 — Esc로 닫고 연 단추로 돌아간다
              if (event.key !== 'Escape' || !filtersOpen) return
              event.stopPropagation()
              setFiltersOpen(false)
              filterToggleRef.current?.focus()
            }}
          >
            <FilterRail
              id={railId}
              title={t.filtersTitle}
              resetLabel={t.reset}
              onReset={() => change({})}
              groups={railGroups}
              selected={selected}
              onToggle={({ group, value }) => change(toggleFilter({ selected, group, value }))}
              groupSuffix={t.groupSuffix}
              countSuffix={t.countSuffix}
            />
            <div className="kit-work-scroll" ref={listRef}>
              {rows.length === 0 ? (
                <p className="kit-desk-none">{t.empty}</p>
              ) : (
                <>
                  <div className="kit-desk-row-columns" aria-hidden="true">
                    <span>{t.columns.due}</span>
                    <span>{t.columns.name}</span>
                    <span>{t.columns.pay}</span>
                    <ul className="kit-tally">
                      {STAGES.map((stage) => (
                        <li key={stage}>{t.stages[stage]}</li>
                      ))}
                    </ul>
                    <span />
                  </div>
                  <ul className="kit-desk-rows" data-density="tight">
                    {rows.slice(range.from - 1, range.to).map(renderRow)}
                  </ul>
                </>
              )}
            </div>
          </div>
        </DeskWork>
      </DeskFrame>
    </div>
  )
}
