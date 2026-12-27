import { useRef, useState, type FormEvent } from 'react'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { ChoiceMenu, DeskCheck, DoneCheck, StatusSelect, TaskGroup } from '@skills/screen-kit/assets/ScreenKitDesk'
import { BoardFoot, DeskActions, DeskFacts, DeskFrame, DeskLine, DeskNow, DeskWork, Kbd, SideBlock, UndoButton, useFollow, useHotkeys, usePressGate, useUndo, vars } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { LoadWeek } from '@skills/screen-kit/assets/ScreenKitDeskTable'
import { dueGroup, overdueDays, type DueGroup } from '@skills/screen-kit/assets/deadline'
import { listMove } from '@skills/screen-kit/assets/deskKeys'
import { addDays, dayLoads } from '@skills/screen-kit/assets/deskTable'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { dayText, SHOP, TODAY, weekdayText } from './manageShop'
import { PEOPLE, PERSON, TASKS, type Person, type Project, type Task, type TaskStatus } from './taskData'

/* 내 작업 — 본사 네 사람이 망원점을 여는 두 주.
 * 하루에 가장 많이 하는 처리: 가장 급한 일을 끝내거나, 오늘 못 할 일을 빈 날로 옮긴다. 가장 큰 면의 축: 마감 날.
 * 위 띠는 이번 주 날마다 찬 시간이다. 조각 높이가 드는 시간이고 점선이 하루 여섯 시간이라, 넘친 오늘과 빈 화요일이 한눈에 보인다.
 * 옮길 날의 "2시간 30분 남아요"도 같은 셈(dayLoads)이라 띠와 어긋나지 않는다. 목록의 첫 열은 마감, 그다음이 이름이다 */

type Tab = 'all' | Project
const TABS: Tab[] = ['all', 'mangwon', 'winter', 'training']
const STATUSES: TaskStatus[] = ['todo', 'doing', 'review', 'done']
const GROUPS: DueGroup[] = ['overdue', 'today', 'week', 'later']
const LIMIT = 6
const NOW = '10:40'
/** 이번 주 월~금 — 주말에는 일을 놓지 않는다 */
const DAYS = Array.from({ length: 5 }, (_, index) => addDays(TODAY, index))
const NEXT_DAYS = Array.from({ length: 5 }, (_, index) => addDays(TODAY, index + 7))

const COPY = defineCopy({
  ko: {
    brand: '성수 국수집 본사',
    navLabel: '본사 작업 공간 메뉴',
    nav: { mine: '내 작업', inbox: '받은 말', files: '자료', people: '사람' },
    title: '내 작업',
    person: { seat: '본사', name: '한지우' },
    date: '11월 30일 월요일',
    search: '작업 찾기',
    searchHint: '작업 이름',
    tabsLabel: '프로젝트',
    projects: { all: '전체', mangwon: '망원점 오픈', winter: '겨울 메뉴', training: '직원 교육' },
    owner: '누구',
    undo: '되돌리기',
    add: '새 작업',
    week: '이번 주에 찬 시간, 하루 여섯 시간까지',
    nextWeek: '다음 주',
    columns: { due: '마감', name: '작업', project: '프로젝트', with: '함께', time: '시간', level: '급한 정도', status: '상태' },
    groups: { overdue: '지난 것', today: '오늘', week: '이번 주', later: '다음 주' },
    fold: (title: string) => `${title} 접기`,
    addTo: (title: string) => `${title}에 작업 추가`,
    levels: { urgent: '긴급', high: '높음', normal: '' },
    statuses: { todo: '할 일', doing: '하는 중', review: '검토', done: '끝냄' },
    statusOf: (name: string) => `${name} 상태`,
    doneOf: (name: string) => `${name} 끝냄`,
    late: (n: number) => `${n}일 지남`,
    today: '오늘',
    time: ({ hours, minutes }: { hours: number; minutes: number }) => [hours > 0 && `${hours}시간`, minutes > 0 && `${minutes}분`].filter(Boolean).join(' ') || '0분',
    over: (time: string) => `${time} 넘쳐요`,
    item: ({ name, time }: { name: string; time: string }) => `${name}, ${time}`,
    side: '고른 작업',
    back: '작업 목록',
    blocks: { now: '지금 할 일', plain: '고른 작업', done: '끝낸 작업', form: '새 작업' },
    order: (n: number, total: number) => `남은 ${total}개 중 ${n}번째`,
    whyPlain: ({ day, time }: { day: string; time: string }) => `${day}까지, ${time}쯤 걸려요.`,
    whyLate: (n: number) => `마감이 ${n}일 지났어요.`,
    finish: '끝냈어요',
    reopen: '다시 열기',
    tomorrow: '내일로',
    hand: '맡기기',
    after: '끝내면 다음 일이 골라져요',
    did: {
      done: (name: string) => `${name}, 끝냈어요`,
      reopen: (name: string) => `${name}, 다시 열었어요`,
      move: (name: string, day: string) => `${name}, ${day}로 옮겼어요`,
      hand: (name: string, who: string) => `${name}, ${who}에게 맡겼어요`,
      status: (name: string, status: string) => `${name}, ${status}`,
      add: (name: string) => `${name}, 더했어요`,
      undone: (what: string) => `되돌렸어요: ${what}`,
    },
    move: '다른 날로 옮기기',
    moveHint: '← →',
    left: (time: string) => `${time} 남아요`,
    full: '꽉 찼어요',
    here: '지금 여기',
    fits: '가장 빨리 비어요',
    steps: '할 일 조각',
    stepsOf: (n: number, total: number) => `${total}개 중 ${n}개`,
    talk: '주고받은 말',
    talkAdd: '한 줄 남기기',
    send: '남기기',
    facts: { due: '마감', time: '드는 시간', with: '함께' },
    nobody: '혼자',
    form: { name: '무엇을 하나요', project: '프로젝트', day: '마감', time: '드는 시간', save: '작업 더하기', cancel: '그만두기' },
    empty: '맞는 작업이 없어요. 찾는 말이나 프로젝트를 바꿔 보세요.',
    now: { label: (n: number) => `지금 할 일, 남은 ${n}개` },
    foot: { done: '오늘 끝낸 것', left: '이번 주 남은 것' },
    legend: { item: '높이가 드는 시간', late: '마감 지난 것', limit: '하루 여섯 시간' },
    keysLabel: '단축키',
    keys: [
      ['Enter', '끝냈어요'],
      ['← →', '하루 앞으로, 뒤로 옮기기'],
      ['↑ ↓', '위아래 작업'],
      ['N', '새 작업'],
      ['Ctrl K', '작업 찾기'],
      ['Ctrl Z', '되돌리기'],
    ] as [string, string][],
  },
  en: {
    brand: 'Seongsu Noodles HQ',
    navLabel: 'HQ workspace menu',
    nav: { mine: 'My tasks', inbox: 'Messages', files: 'Files', people: 'People' },
    title: 'My tasks',
    person: { seat: 'HQ', name: 'Jiwoo' },
    date: 'Mon, Nov 30',
    search: 'Find a task',
    searchHint: 'Task name',
    tabsLabel: 'Projects',
    projects: { all: 'All', mangwon: 'Mangwon opening', winter: 'Winter menu', training: 'Training' },
    owner: 'Who',
    undo: 'Undo',
    add: 'New task',
    week: 'Hours booked this week, six a day',
    nextWeek: 'Next week',
    columns: { due: 'Due', name: 'Task', project: 'Project', with: 'With', time: 'Time', level: 'Priority', status: 'Status' },
    groups: { overdue: 'Overdue', today: 'Today', week: 'This week', later: 'Next week' },
    fold: (title: string) => `Collapse ${title}`,
    addTo: (title: string) => `Add a task to ${title}`,
    levels: { urgent: 'Urgent', high: 'High', normal: '' },
    statuses: { todo: 'To do', doing: 'Doing', review: 'Review', done: 'Done' },
    statusOf: (name: string) => `${name} status`,
    doneOf: (name: string) => `Mark ${name} done`,
    late: (n: number) => `${n} d late`,
    today: 'Today',
    time: ({ hours, minutes }: { hours: number; minutes: number }) => [hours > 0 && `${hours} h`, minutes > 0 && `${minutes} m`].filter(Boolean).join(' ') || '0 m',
    over: (time: string) => `${time} over`,
    item: ({ name, time }: { name: string; time: string }) => `${name}, ${time}`,
    side: 'Selected task',
    back: 'Task list',
    blocks: { now: 'Do this now', plain: 'Selected task', done: 'Finished task', form: 'New task' },
    order: (n: number, total: number) => `${n} of ${total} left`,
    whyPlain: ({ day, time }: { day: string; time: string }) => `Due ${day}, about ${time}.`,
    whyLate: (n: number) => `${n} days past due.`,
    finish: 'Done',
    reopen: 'Reopen',
    tomorrow: 'Tomorrow',
    hand: 'Hand over',
    after: 'The next task is picked once you finish',
    did: {
      done: (name: string) => `Finished: ${name}`,
      reopen: (name: string) => `Reopened: ${name}`,
      move: (name: string, day: string) => `Moved to ${day}: ${name}`,
      hand: (name: string, who: string) => `Handed to ${who}: ${name}`,
      status: (name: string, status: string) => `${status}: ${name}`,
      add: (name: string) => `Added: ${name}`,
      undone: (what: string) => `Undone: ${what}`,
    },
    move: 'Move to another day',
    moveHint: '← →',
    left: (time: string) => `${time} free`,
    full: 'Full',
    here: 'It is here',
    fits: 'First free day',
    steps: 'Steps',
    stepsOf: (n: number, total: number) => `${n} of ${total}`,
    talk: 'Messages',
    talkAdd: 'Leave a line',
    send: 'Add',
    facts: { due: 'Due', time: 'Takes', with: 'With' },
    nobody: 'Just you',
    form: { name: 'What needs doing', project: 'Project', day: 'Due', time: 'Takes', save: 'Add task', cancel: 'Cancel' },
    empty: 'No tasks match. Try another search or project.',
    now: { label: (n: number) => `Do this now, ${n} left` },
    foot: { done: 'Finished today', left: 'Left this week' },
    legend: { item: 'Height is the time it takes', late: 'Past due', limit: 'Six hours a day' },
    keysLabel: 'Shortcuts',
    keys: [
      ['Enter', 'Finish the task'],
      ['← →', 'Move a day earlier or later'],
      ['↑ ↓', 'Previous or next task'],
      ['N', 'New task'],
      ['Ctrl K', 'Find a task'],
      ['Ctrl Z', 'Undo'],
    ] as [string, string][],
  },
})

const LEVEL = { urgent: 0, high: 1, normal: 2 }
/** 목록의 차례 — 마감 → 끝낸 것은 뒤로 → 급한 것 */
const byDue = (a: Task, b: Task) => a.due.localeCompare(b.due) || Number(a.status === 'done') - Number(b.status === 'done') || LEVEL[a.level] - LEVEL[b.level]
/** 하루 옮기기 — 주말은 건너뛰고, 지난 일은 오늘이 첫 자리다 */
const shiftDay = ({ due, by }: { due: string; by: 1 | -1 }) => {
  const from = due < TODAY ? addDays(TODAY, -1) : due
  if (due < TODAY && by === -1) return due
  let next = addDays(from, by)
  while (['Sat', 'Sun'].includes(weekdayText({ iso: next, lang: 'en' }))) next = addDays(next, by)
  return next < TODAY ? due : next
}

export const TasksScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const { state: tasks, act, undo, count: undoCount, last } = useUndo<Task[]>(TASKS)
  const [owner, setOwner] = useState<Person>('jiwoo')
  const [tab, setTab] = useState<Tab>('all')
  const [query, setQuery] = useState('')
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [moved, setMoved] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [adding, setAdding] = useState<{ project: Project; due: string; minutes: number } | null>(null)
  const [sideOpen, setSideOpen] = useState(false)
  const screenRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const talkRef = useRef<HTMLInputElement>(null)
  const press = usePressGate()

  const timeText = (minutes: number) => t.time({ hours: Math.floor(minutes / 60), minutes: minutes % 60 })
  const day = (iso: string) => dayText({ iso, lang })
  const dayName = (iso: string) => (iso === TODAY ? t.today : `${weekdayText({ iso, lang })} ${Number(iso.slice(8))}`)

  const mine = tasks.filter((task) => task.owner === owner)
  const needle = query.trim().toLowerCase()
  const matched = mine.filter((task) => !needle || task.name[lang].toLowerCase().includes(needle))
  const rows = matched.filter((task) => tab === 'all' || task.project === tab).sort(byDue)
  const left = mine.filter((task) => task.status !== 'done').sort(byDue)
  const current = rows.find((task) => task.id === currentId) ?? rows.find((task) => task.status !== 'done') ?? rows[0] ?? null
  useFollow({ ref: listRef, current: current?.id })

  // 지난 일은 오늘 해야 하므로 오늘 칸에 얹힌다
  const loads = dayLoads({ items: mine.map((task) => ({ id: task.id, day: task.due < TODAY ? TODAY : task.due, minutes: task.minutes })), days: [...DAYS, ...NEXT_DAYS], limit: LIMIT * 60 })
  const itemOf = (id: string) => {
    const task = mine.find((item) => item.id === id)!
    return { id, name: task.short[lang], minutes: task.minutes, late: task.due < TODAY && task.status !== 'done', done: task.status === 'done', label: t.item({ name: task.name[lang], time: timeText(task.minutes) }) }
  }
  const stackOrder = (a: string, b: string) => {
    const [x, y] = [a, b].map((id) => mine.find((task) => task.id === id)!)
    return Number(y.status === 'done') - Number(x.status === 'done') || Number(x.due < TODAY) - Number(y.due < TODAY) || LEVEL[x.level] - LEVEL[y.level]
  }
  const later = loads.slice(5)

  const goTo = (id: string) => {
    setCurrentId(id)
    setAdding(null)
  }
  const patch = ({ id, label, next }: { id: string; label: string; next: (task: Task) => Task }) => {
    act(label, (now) => now.map((task) => (task.id === id ? next(task) : task)), id)
    setNote(label)
  }
  const setDone = ({ task, done }: { task: Task; done: boolean }) => {
    patch({
      id: task.id,
      label: t.did[done ? 'done' : 'reopen'](task.name[lang]),
      next: (item) => ({ ...item, status: done ? 'done' : 'todo', doneAt: done ? NOW : undefined }),
    })
    if (!done) return setCurrentId(task.id)
    const next = left.find((item) => item.id !== task.id)
    setCurrentId(next?.id ?? null)
  }
  const moveTo = ({ task, due }: { task: Task; due: string }) => {
    if (due === task.due || task.status === 'done') return
    patch({ id: task.id, label: t.did.move(task.name[lang], dayName(due)), next: (item) => ({ ...item, due }) })
    setMoved(task.id)
    setCurrentId(task.id)
  }
  const handTo = ({ task, who }: { task: Task; who: Person }) => {
    patch({ id: task.id, label: t.did.hand(task.name[lang], PERSON[who][lang]), next: (item) => ({ ...item, owner: who, with: [...item.with.filter((person) => person !== who), item.owner].slice(0, 2) }) })
    setCurrentId(null)
  }
  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    if (!name || !adding) return
    const id = `new-${tasks.length}`
    const label = t.did.add(name)
    const text = { ko: name, en: name }
    act(label, (now) => [...now, { id, owner, name: text, short: text, with: [], level: 'normal', status: 'todo', ...adding }], id)
    setNote(label)
    setTab('all')
    goTo(id)
  }
  const startAdd = (due = TODAY) => {
    setAdding({ project: tab === 'all' ? 'mangwon' : tab, due, minutes: 60 })
    setTimeout(() => screenRef.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus())
  }
  const takeBack = () => {
    const back = undo()
    if (!back) return
    setNote(t.did.undone(back.label))
    setMoved(null)
    if (back.id) goTo(back.id)
  }
  const move = (key: 'ArrowDown' | 'ArrowUp') => {
    const next = listMove({ key, index: rows.findIndex((task) => task.id === current?.id), count: rows.length })
    if (next !== null) goTo(rows[next].id)
  }
  const shift = (by: 1 | -1) => current && !adding && moveTo({ task: current, due: shiftDay({ due: current.due, by }) })
  const say = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = talkRef.current?.value.trim()
    if (!text || !current) return
    patch({ id: current.id, label: text, next: (item) => ({ ...item, talk: [{ who: 'jiwoo', at: NOW, text: { ko: text, en: text } }, ...(item.talk ?? [])] }) })
    if (talkRef.current) talkRef.current.value = ''
  }

  useHotkeys(
    {
      Enter: () => press(() => current && !adding && current.status !== 'done' && setDone({ task: current, done: true })),
      ArrowDown: () => move('ArrowDown'),
      ArrowUp: () => move('ArrowUp'),
      ArrowLeft: () => shift(-1),
      ArrowRight: () => shift(1),
      N: () => startAdd(),
      'Ctrl+K': () => screenRef.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus(),
      'Ctrl+Z': takeBack,
    },
    { within: screenRef },
  )

  const dueCell = (task: Task) => {
    const late = overdueDays({ due: task.due, today: TODAY })
    const over = late > 0 && task.status !== 'done'
    return (
      <span className="kit-desk-due" data-over={over || undefined} data-today={task.due === TODAY || undefined}>
        <span className="kit-sr">{t.columns.due} </span>
        {task.doneAt ?? (over ? t.late(late) : task.due <= addDays(TODAY, 6) ? dayName(task.due) : day(task.due))}
      </span>
    )
  }

  const renderTask = (task: Task) => {
    const name = task.name[lang]
    const done = task.status === 'done'
    const isOpen = !adding && task.id === current?.id
    return (
      <li key={task.id} className="kit-desk-task" data-done={done || undefined} data-open={isOpen || undefined}>
        <DoneCheck checked={done} onChange={(next) => press(() => setDone({ task, done: next }))} label={t.doneOf(name)} />
        <span className="kit-desk-task-name">
          <button
            type="button"
            className="kit-desk-open"
            data-id={task.id}
            data-hotkey-through={isOpen || undefined}
            aria-current={isOpen ? 'true' : undefined}
            onClick={() => {
              goTo(task.id)
              setSideOpen(true)
            }}
          >
            {name}
          </button>
        </span>
        <span className="kit-desk-task-meta">
          <span className="kit-desk-project">
            <span className="kit-sr">{t.columns.project} </span>
            {t.projects[task.project]}
          </span>
          <span className="kit-desk-people">
            <span className="kit-sr">{t.columns.with} </span>
            {task.with.map((person) => PERSON[person][lang]).join(', ')}
          </span>
          <span className="kit-desk-time">
            <span className="kit-sr">{t.columns.time} </span>
            {timeText(task.minutes)}
          </span>
          <span className="kit-desk-priority" data-level={task.level}>
            {task.level !== 'normal' && <span className="kit-sr">{t.columns.level} </span>}
            {t.levels[task.level]}
          </span>
          {dueCell(task)}
        </span>
        <div>
          <StatusSelect
            label={t.statusOf(name)}
            value={t.statuses[task.status]}
            options={STATUSES.map((id) => t.statuses[id])}
            onChange={(picked) => {
              const status = STATUSES.find((id) => t.statuses[id] === picked) ?? 'todo'
              if (status === 'done') return setDone({ task, done: true })
              patch({ id: task.id, label: t.did.status(name, picked), next: (item) => ({ ...item, status, doneAt: undefined }) })
            }}
            done={done}
          />
        </div>
      </li>
    )
  }

  const moveDays = [...DAYS, NEXT_DAYS[0]]
  const sideOf = (task: Task) => {
    const done = task.status === 'done'
    const at = left.findIndex((item) => item.id === task.id)
    const late = overdueDays({ due: task.due, today: TODAY })
    const isNow = at === 0
    const steps = task.steps ?? []
    const fitting = moveDays.find((iso) => iso > TODAY && iso !== task.due && (loads.find((load) => load.day === iso)?.free ?? 0) >= task.minutes)
    return (
      <>
        <SideBlock title={done ? t.blocks.done : isNow ? t.blocks.now : t.blocks.plain} end={at >= 0 ? t.order(at + 1, left.length) : undefined}>
          <p className="kit-pick-name">
            {task.name[lang]} <small>{t.projects[task.project]}</small>
          </p>
          <DeskActions
            why={
              <>
                {late > 0 && !done && `${t.whyLate(late)} `}
                {task.why?.[lang] ?? t.whyPlain({ day: day(task.due), time: timeText(task.minutes) })}
              </>
            }
            main={
              <button
                type="button"
                className={isNow || task.due <= TODAY ? (done ? 'kit-button kit-button-outline' : 'kit-button') : 'kit-button kit-button-outline'}
                aria-keyshortcuts={done ? undefined : 'Enter'}
                onClick={() => press(() => setDone({ task, done: !done }))}
              >
                {done ? t.reopen : t.finish}
                {!done && <Kbd>Enter</Kbd>}
              </button>
            }
            more={
              done ? undefined : (
                <>
                  <button type="button" className="kit-button kit-button-outline" disabled={task.due === DAYS[1]} onClick={() => press(() => moveTo({ task, due: DAYS[1] }))}>
                    {t.tomorrow}
                  </button>
                  <ChoiceMenu
                    label={t.hand}
                    value=""
                    options={PEOPLE.filter((who) => who !== task.owner).map((who) => ({ value: who, label: PERSON[who][lang] }))}
                    onChange={(who) => handTo({ task, who: who as Person })}
                    className="kit-button kit-button-outline"
                    srLabel={false}
                  >
                    {t.hand}
                  </ChoiceMenu>
                </>
              )
            }
            result={note}
            hint={done ? undefined : t.after}
          />
        </SideBlock>
        {!done && (
          <SideBlock title={t.move} end={<Kbd>{t.moveHint}</Kbd>} flush>
            <ul className="kit-lines" style={vars({ '--kit-line': '32px', '--kit-line-anchor': '56px' })}>
              {moveDays.map((iso) => {
                const load = loads.find((item) => item.day === iso)!
                const here = iso === task.due || (late > 0 && iso === TODAY)
                return (
                  <DeskLine
                    key={iso}
                    anchor={iso === NEXT_DAYS[0] ? day(iso) : dayName(iso)}
                    name={load.over > 0 ? <span className={iso === TODAY ? undefined : 'kit-over'}>{t.over(timeText(load.over))}</span> : load.free === 0 ? t.full : t.left(timeText(load.free))}
                    end={here ? t.here : iso === fitting && loads[0].over > 0 && task.due === TODAY && !isNow ? t.fits : undefined}
                    current={here}
                    onSelect={() => press(() => moveTo({ task, due: iso }))}
                  />
                )
              })}
            </ul>
          </SideBlock>
        )}
        {steps.length > 0 && (
          <SideBlock title={t.steps} end={t.stepsOf(steps.filter((step) => step.done).length, steps.length)}>
            <div className="kit-desk-steps">
              {steps.map((step, index) => (
                <label key={step.text.ko} data-done={step.done || undefined}>
                  <DeskCheck
                    checked={step.done}
                    onChange={(next) => patch({ id: task.id, label: step.text[lang], next: (item) => ({ ...item, steps: item.steps?.map((one, at) => (at === index ? { ...one, done: next } : one)) }) })}
                  />
                  {step.text[lang]}
                </label>
              ))}
            </div>
          </SideBlock>
        )}
        <SideBlock title={t.talk}>
          <DeskFacts items={(task.talk ?? []).map((line): [string, string] => [`${PERSON[line.who][lang]} ${line.at}`, line.text[lang]])} style={{ marginBlockStart: 0 }} />
          <form className="kit-desk-inline-form" onSubmit={say}>
            <label className="kit-search">
              <span className="kit-sr">{t.talkAdd}</span>
              <input ref={talkRef} className="kit-search-input" placeholder={t.talkAdd} />
            </label>
            <button type="submit" className="kit-button kit-button-outline">
              {t.send}
            </button>
          </form>
        </SideBlock>
      </>
    )
  }

  const addForm = adding && (
    <SideBlock title={t.blocks.form}>
      <form className="kit-desk-fill" onSubmit={add}>
        <label className="kit-search">
          <span className="kit-sr">{t.form.name}</span>
          <input className="kit-search-input" name="name" placeholder={t.form.name} required autoComplete="off" />
        </label>
        <div className="kit-desk-fill-row">
          <ChoiceMenu label={t.form.project} value={adding.project} options={(['mangwon', 'winter', 'training'] as const).map((id) => ({ value: id, label: t.projects[id] }))} onChange={(project) => setAdding({ ...adding, project: project as Project })} prefer="start" />
          <ChoiceMenu label={t.form.time} value={String(adding.minutes)} options={[30, 60, 90, 120, 180].map((n) => ({ value: String(n), label: timeText(n) }))} onChange={(n) => setAdding({ ...adding, minutes: Number(n) })} />
        </div>
        <div className="kit-desk-fill-row">
          <ChoiceMenu
            label={t.form.day}
            value={adding.due}
            options={[...DAYS, ...NEXT_DAYS].map((iso) => ({ value: iso, label: `${dayName(iso)}, ${t.left(timeText(loads.find((load) => load.day === iso)?.free ?? 0))}` }))}
            onChange={(due) => setAdding({ ...adding, due })}
            prefer="start"
          />
        </div>
        <div className="kit-act-main">
          <button type="submit" className="kit-button">
            {t.form.save}
          </button>
          <button type="button" className="kit-button kit-button-outline" onClick={() => setAdding(null)}>
            {t.form.cancel}
          </button>
        </div>
      </form>
    </SideBlock>
  )

  const first = left[0]
  const doneToday = mine.filter((task) => task.doneAt).length
  const weekLeft = left.filter((task) => task.due <= DAYS[4]).reduce((sum, task) => sum + task.minutes, 0)

  return (
    <div className="kit-screen kit-desk" ref={screenRef}>
      <DeskFrame
        kind="rail"
        brand={t.brand}
        nav={[
          { href: '#/screen-kit', label: t.nav.mine, icon: <Icon name="calendar-check" size={20} />, current: true },
          { href: '#/screen-kit', label: t.nav.inbox, icon: <Icon name="message" size={20} />, count: 3 },
          { href: '#/screen-kit', label: t.nav.files, icon: <Icon name="file" size={20} /> },
          { href: '#/screen-kit', label: t.nav.people, icon: <Icon name="users" size={20} /> },
        ]}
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
          style={vars({ '--kit-work-side': '376px', '--kit-work-fit': '1008px' })}
          narrow={{ open: sideOpen || Boolean(adding), onBack: () => (setSideOpen(false), setAdding(null)), backLabel: t.back }}
          now={
            first && (
              <DeskNow label={t.now.label(left.length)} title={first.name[lang]} sub={dueCell(first)}>
                <button type="button" className="kit-button" onClick={() => press(() => setDone({ task: first, done: true }))}>
                  {t.finish}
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
                    {t.projects[id]} <span className="kit-tab-count">{matched.filter((task) => id === 'all' || task.project === id).length}</span>
                  </button>
                ))}
              </div>
              <div className="kit-work-end">
                <ChoiceMenu
                  label={t.owner}
                  value={owner}
                  options={PEOPLE.map((who) => ({ value: who, label: PERSON[who][lang] }))}
                  onChange={(who) => {
                    setOwner(who as Person)
                    setCurrentId(null)
                  }}
                  className="kit-button kit-button-outline kit-button-small"
                  srLabel={false}
                >
                  {t.owner} <span className="kit-desk-filter-value">{PERSON[owner][lang]}</span>
                </ChoiceMenu>
                <UndoButton onUndo={takeBack} count={undoCount} last={last} label={t.undo} />
                <button type="button" className="kit-button kit-button-outline kit-button-small" aria-keyshortcuts="N" onClick={() => startAdd()}>
                  {t.add}
                </button>
              </div>
            </>
          }
          side={adding ? addForm : current && sideOf(current)}
          sideLabel={t.side}
          foot={
            <BoardFoot
              totals={[
                { label: t.foot.done, value: doneToday },
                { label: t.foot.left, value: timeText(weekLeft) },
              ]}
              legend={[
                { mark: 'past', label: t.legend.item },
                { mark: 'busy', label: t.legend.late },
              ]}
            />
          }
        >
          <div className="kit-work-scroll" ref={listRef}>
            <LoadWeek
              label={t.week}
              limit={LIMIT}
              current={adding ? null : current?.id}
              moved={moved}
              onSelect={(id) => {
                setTab('all')
                setQuery('')
                goTo(id)
              }}
              days={[
                ...loads.slice(0, 5).map((load) => ({
                  id: load.day,
                  title: `${weekdayText({ iso: load.day, lang })} ${Number(load.day.slice(8))}`,
                  sum: load.over > 0 ? t.over(timeText(load.over)) : timeText(load.minutes),
                  over: load.over > 0,
                  today: load.day === TODAY,
                  items: [...load.ids].sort(stackOrder).map(itemOf),
                })),
                { id: 'next', title: t.nextWeek, sum: timeText(later.reduce((sum, load) => sum + load.minutes, 0)), open: true, items: later.flatMap((load) => load.ids).map(itemOf) },
              ]}
            />
            {rows.length === 0 && <p className="kit-desk-none">{t.empty}</p>}
            {GROUPS.map((group) => {
              const items = rows.filter((task) => dueGroup({ due: task.due, today: TODAY }) === group)
              if (items.length === 0) return null
              const due = group === 'week' ? DAYS[1] : group === 'later' ? NEXT_DAYS[0] : TODAY
              return (
                <TaskGroup
                  key={group}
                  lead="due"
                  title={t.groups[group]}
                  count={items.length}
                  foldLabel={t.fold(t.groups[group])}
                  addLabel={group === 'overdue' ? undefined : t.addTo(t.groups[group])}
                  onAdd={group === 'overdue' ? undefined : () => startAdd(due)}
                >
                  {items.map(renderTask)}
                </TaskGroup>
              )
            })}
          </div>
        </DeskWork>
      </DeskFrame>
    </div>
  )
}
