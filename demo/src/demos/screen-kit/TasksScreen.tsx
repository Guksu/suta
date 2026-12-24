import { useState } from 'react'
import { DeskHead, DeskShell, DoneCheck, StatusSelect, TaskGroup } from '@skills/screen-kit/assets/ScreenKitDesk'
import { dueGroup, overdueDays, type DueGroup } from '@skills/screen-kit/assets/deadline'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 내 작업 — 국수집 본사 작업 공간(망원점 오픈·여름 메뉴·직원 교육). 데스크톱 업무 도구 부품으로만 그린다:
 * 옆 메뉴 · 쪽 머리(+ 새 작업) · 프로젝트 글자 탭 줄(개수) · 열 이름 줄 · 묶음 머리(접기·개수·더하기) · 작업 행(완료 원 ·
 * 함께하는 사람 이름 글자 · 우선순위 글자 · 마감 · 윤곽선 상태 선택). 좁은 틀이면 두 줄 행.
 * 우선순위는 글자만이다 — 막대 아이콘·색 점 없이, 긴급만 한 단계 진하게(500, 사용자 결정 2026-12-01: "글자 옆 동그라미"는 AI 티).
 * 빨강은 마감 칸의 "N일 지남" 한 종류의 자리. 상태는 모두 같은 윤곽선이라 주 버튼(새 작업)이 늘 가장 무겁다.
 * 묶음(밀림·오늘·이번 주)과 "N일 지남"은 오늘 날짜에서 계산한다(deadline.ts) — 견본 날짜와 묶음이 어긋나지 않는다 */

const TODAY = '2026-11-30'

type Project = 'mangwon' | 'summer' | 'training'
type Level = 'urgent' | 'high' | 'normal' | 'low'
type StatusId = 'todo' | 'doing' | 'review' | 'done'
type Person = 'jimin' | 'sehun' | 'yuna' | 'taeri'

const TASKS: { id: string; project: Project; people: Person[]; level: Level; due: string; status: StatusId }[] = [
  { id: 'kongguksu', project: 'summer', people: ['jimin'], level: 'urgent', due: '2026-11-27', status: 'doing' },
  { id: 'broth', project: 'mangwon', people: [], level: 'high', due: '2026-11-28', status: 'todo' },
  { id: 'hygiene', project: 'training', people: ['sehun'], level: 'normal', due: '2026-11-29', status: 'todo' },
  { id: 'sign', project: 'mangwon', people: ['jimin', 'yuna'], level: 'high', due: '2026-11-30', status: 'review' },
  { id: 'photo', project: 'summer', people: ['taeri'], level: 'normal', due: '2026-11-30', status: 'doing' },
  { id: 'minutes', project: 'training', people: [], level: 'low', due: '2026-11-30', status: 'done' },
  { id: 'kitchen', project: 'mangwon', people: [], level: 'high', due: '2026-12-02', status: 'todo' },
  { id: 'buckwheat', project: 'summer', people: ['yuna'], level: 'normal', due: '2026-12-03', status: 'todo' },
  { id: 'hall', project: 'training', people: ['taeri'], level: 'normal', due: '2026-12-03', status: 'doing' },
  { id: 'flyer', project: 'mangwon', people: [], level: 'low', due: '2026-12-04', status: 'todo' },
  { id: 'price', project: 'summer', people: ['taeri'], level: 'normal', due: '2026-12-04', status: 'todo' },
  { id: 'knife', project: 'training', people: ['jimin'], level: 'low', due: '2026-12-05', status: 'todo' },
]
const STATUSES: StatusId[] = ['todo', 'doing', 'review', 'done']
const GROUPS: DueGroup[] = ['overdue', 'today', 'week', 'later']

const COPY = defineCopy({
  ko: {
    brand: '성수 국수집 본사',
    navLabel: '작업 공간',
    menu: '메뉴 열기',
    alarm: '받은 알림',
    mine: '내 작업',
    inbox: '받은 알림',
    projectsLabel: '프로젝트',
    projects: { mangwon: '망원점 오픈', summer: '여름 메뉴', training: '직원 교육' },
    title: '내 작업',
    sub: (left: number) => `11월 30일 월요일 · 남은 작업 ${left}개`,
    add: '새 작업',
    tabsLabel: '프로젝트',
    all: '전체',
    columns: { name: '작업', project: '프로젝트', people: '함께하는 사람', level: '우선순위', due: '마감', status: '상태' },
    groups: { overdue: '밀린 작업', today: '오늘 마감', week: '이번 주', later: '나중에' },
    fold: (title: string) => `${title} 접기`,
    addTo: (title: string) => `${title}에 작업 추가`,
    tasks: {
      kongguksu: '콩국수 시식 피드백 반영',
      broth: '육수 원가표 정리',
      hygiene: '신입 위생 교육 자료 갱신',
      sign: '망원점 간판 시안 확인',
      photo: '여름 메뉴 사진 촬영 일정',
      minutes: '주간 회의록 올리기',
      kitchen: '망원점 주방 동선 점검',
      buckwheat: '메밀면 납품처 견적 비교',
      hall: '홀 응대 교육 일정 잡기',
      flyer: '오픈 행사 전단 문구',
      price: '콩국수 가격 정하기',
      knife: '칼 다루기 안전 수칙 정리',
    },
    people: { jimin: '한지우', sehun: '오세진', yuna: '장윤아', taeri: '김태윤' },
    nobody: '—',
    levels: { urgent: '긴급', high: '높음', normal: '보통', low: '낮음' },
    statuses: { todo: '할 일', doing: '진행 중', review: '검토 중', done: '완료' },
    statusOf: (task: string) => `${task} 상태`,
    doneOf: (task: string) => `${task} 완료`,
    today: '오늘',
    late: (days: number) => `${days}일 지남`,
    due: (iso: string) => {
      const [, month, date] = iso.split('-').map(Number)
      const week = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(2026, month - 1, date)).getUTCDay()]
      return `${month}월 ${date}일 (${week})`
    },
    dueShort: (iso: string) => {
      const [, month, date] = iso.split('-').map(Number)
      return `${month}월 ${date}일`
    },
    sr: { project: '프로젝트 ', people: '함께하는 사람 ', level: '우선순위 ', due: '마감 ' },
  },
  en: {
    brand: 'Seongsu Noodle HQ',
    navLabel: 'Workspace',
    menu: 'Open menu',
    alarm: 'Inbox',
    mine: 'My tasks',
    inbox: 'Inbox',
    projectsLabel: 'Projects',
    projects: { mangwon: 'Mangwon opening', summer: 'Summer menu', training: 'Staff training' },
    title: 'My tasks',
    sub: (left: number) => `Monday, November 30 · ${left} left`,
    add: 'New task',
    tabsLabel: 'Projects',
    all: 'All',
    columns: { name: 'Task', project: 'Project', people: 'With', level: 'Priority', due: 'Due', status: 'Status' },
    groups: { overdue: 'Overdue', today: 'Due today', week: 'This week', later: 'Later' },
    fold: (title: string) => `Collapse ${title}`,
    addTo: (title: string) => `Add a task to ${title}`,
    tasks: {
      kongguksu: 'Apply soy-noodle tasting notes',
      broth: 'Tidy the broth cost sheet',
      hygiene: 'Update hygiene training for new staff',
      sign: 'Review the Mangwon sign draft',
      photo: 'Book the summer menu photo shoot',
      minutes: 'Post weekly meeting notes',
      kitchen: 'Walk the Mangwon kitchen layout',
      buckwheat: 'Compare buckwheat noodle quotes',
      hall: 'Schedule floor service training',
      flyer: 'Write the opening flyer',
      price: 'Set the soy-noodle price',
      knife: 'Write knife safety rules',
    },
    // 함께하는 사람 열(104)은 이름만 — 영어 성·이름 두 사람("Han Ji-woo, Jang Yun-a" 157px)이 열을 넘어 잘렸다. 팀 안에서 부르는 이름이 영어 화면의 관례다
    people: { jimin: 'Ji-woo', sehun: 'Se-jin', yuna: 'Yun-a', taeri: 'Tae-yun' },
    nobody: '—',
    levels: { urgent: 'Urgent', high: 'High', normal: 'Normal', low: 'Low' },
    statuses: { todo: 'To do', doing: 'In progress', review: 'In review', done: 'Done' },
    statusOf: (task: string) => `${task} status`,
    doneOf: (task: string) => `Mark ${task} done`,
    today: 'Today',
    late: (days: number) => `${days}d overdue`,
    due: (iso: string) => {
      const [, month, date] = iso.split('-').map(Number)
      const day = new Date(Date.UTC(2026, month - 1, date))
      return day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
    },
    dueShort: (iso: string) => {
      const [, month, date] = iso.split('-').map(Number)
      return new Date(Date.UTC(2026, month - 1, date)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
    },
    sr: { project: 'Project ', people: 'With ', level: 'Priority ', due: 'Due ' },
  },
})

export const TasksScreen = () => {
  const t = COPY[useDemoLang()]
  const [project, setProject] = useState<'all' | Project>('all')
  const [status, setStatus] = useState<Record<string, StatusId>>(Object.fromEntries(TASKS.map((task) => [task.id, task.status])))
  const left = TASKS.filter((task) => status[task.id] !== 'done').length
  const visible = TASKS.filter((task) => project === 'all' || task.project === project)

  const dueCell = (due: string) => {
    const late = overdueDays({ due, today: TODAY })
    if (due === TODAY)
      return (
        <span className="kit-desk-due" data-today="">
          <span className="kit-sr">{t.sr.due}</span>
          {t.today}
        </span>
      )
    return (
      <span className="kit-desk-due">
        <span className="kit-sr">{t.sr.due}</span>
        <span className="kit-desk-due-date">{late > 0 ? t.dueShort(due) : t.due(due)}</span>
        {late > 0 && <span className="kit-desk-late">{t.late(late)}</span>}
      </span>
    )
  }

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
              { href: '#/screen-kit', label: t.mine, icon: <Icon name="calendar-check" size={18} />, count: left, current: true },
              { href: '#/screen-kit', label: t.inbox, icon: <Icon name="inbox" size={18} />, count: 3 },
            ],
          },
          {
            label: t.projectsLabel,
            items: (['mangwon', 'summer', 'training'] as const).map((id) => ({ href: '#/screen-kit', label: t.projects[id], icon: <Icon name="hash" size={18} /> })),
          },
        ]}
      >
        <DeskHead
          title={t.title}
          sub={t.sub(left)}
          level={2}
          actions={
            <button type="button" className="kit-button">
              <Icon name="plus" size={16} strokeWidth={2} />
              {t.add}
            </button>
          }
        />
        <div className="kit-tabs" role="tablist" aria-label={t.tabsLabel}>
          {(['all', 'mangwon', 'summer', 'training'] as const).map((id) => (
            <button key={id} type="button" role="tab" className="kit-tab" aria-selected={project === id} onClick={() => setProject(id)}>
              {id === 'all' ? t.all : t.projects[id]}
              <span className="kit-tab-count">{id === 'all' ? TASKS.length : TASKS.filter((task) => task.project === id).length}</span>
            </button>
          ))}
        </div>
        <div className="kit-desk-columns" aria-hidden="true">
          <span />
          <span>{t.columns.name}</span>
          <span>{t.columns.project}</span>
          <span>{t.columns.people}</span>
          <span>{t.columns.level}</span>
          <span>{t.columns.due}</span>
          <span>{t.columns.status}</span>
        </div>
        {GROUPS.map((group) => {
          const items = visible.filter((task) => dueGroup({ due: task.due, today: TODAY }) === group)
          if (items.length === 0) return null
          return (
            <TaskGroup key={group} title={t.groups[group]} count={items.length} foldLabel={t.fold(t.groups[group])} addLabel={t.addTo(t.groups[group])} onAdd={() => {}}>
              {items.map((task) => {
                const name = t.tasks[task.id as keyof typeof t.tasks]
                const done = status[task.id] === 'done'
                return (
                  <li key={task.id} className="kit-desk-task" data-done={done || undefined}>
                    <DoneCheck checked={done} onChange={(next) => setStatus({ ...status, [task.id]: next ? 'done' : 'todo' })} label={t.doneOf(name)} />
                    <span className="kit-desk-task-name">{name}</span>
                    <span className="kit-desk-task-meta">
                      <span className="kit-desk-project">
                        <span className="kit-sr">{t.sr.project}</span>
                        {t.projects[task.project]}
                      </span>
                      <span className="kit-desk-people">
                        <span className="kit-sr">{t.sr.people}</span>
                        {task.people.length > 0 ? task.people.map((person) => t.people[person]).join(', ') : t.nobody}
                      </span>
                      <span className="kit-desk-priority" data-level={task.level}>
                        <span className="kit-sr">{t.sr.level}</span>
                        {t.levels[task.level]}
                      </span>
                      {dueCell(task.due)}
                    </span>
                    <div>
                      <StatusSelect
                        label={t.statusOf(name)}
                        value={t.statuses[status[task.id]]}
                        options={STATUSES.map((id) => t.statuses[id])}
                        onChange={(label) => setStatus({ ...status, [task.id]: STATUSES.find((id) => t.statuses[id] === label) ?? 'todo' })}
                        done={done}
                      />
                    </div>
                  </li>
                )
              })}
            </TaskGroup>
          )
        })}
      </DeskShell>
    </div>
  )
}
