import { useId, useState } from 'react'
import { SearchField } from '@skills/screen-kit/assets/ScreenKitApp'
import { ChosenChips, DeadlineAnchor, FilterRail, Pager, SortChoice } from '@skills/screen-kit/assets/ScreenKitDesk'
import { chosenFilters, countOptions, matchesFilters, pageRange, toggleFilter } from '@skills/screen-kit/assets/deskList'
import { deadlineOf } from '@skills/screen-kit/assets/deadline'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 채용 공고 — 국수집 지점·본사의 채용 게시판. 데스크톱 업무 도구 부품으로만 그린다:
 * 사이트 머리(데모 틀) · 거르기 옆 칸(조건마다 개수·접기) · 목록 머리(개수·정렬 글자 라디오) · 고른 조건 칩 + 모두 지우기 ·
 * 마감 칸이 닻인 공고 행(D-day와 날짜, 3일 이하 빨강) · 쪽 넘김. 좁은 틀이면 "조건 N" 알약 + 칩 줄, 행은 세 줄 + 아래 줄.
 * 행의 닻은 지어낸 로고(지점 첫 글자 칸)가 아니라 그 행의 실제 값(마감)이다 — 사용자 결정 2026-12-01.
 * 조건 옆 개수는 같은 묶음의 조건을 빼고 센다(countOptions — 고르면 보일 수). 마감은 오늘에서 계산한다(deadline.ts) */

const TODAY = '2026-11-30'
const PER_PAGE = 8

type Role = 'kitchen' | 'hall' | 'delivery' | 'office'
type Career = 'new' | 'junior' | 'senior'
type Area = 'seongdong' | 'mapo' | 'jung' | 'gangnam'
type Kind = 'full' | 'contract' | 'part'
type Branch = 'seongsu' | 'mangwon' | 'hq' | 'yeonnam' | 'euljiro' | 'gangnam'
type Pay = { kind: 'hour' | 'month'; amount: number } | null

const JOBS: { id: string; branch: Branch; role: Role; career: Career; area: Area; kind: Kind; pay: Pay; due: string | null; posted: string; scrap?: boolean }[] = [
  { id: 'kitchenAm', branch: 'seongsu', role: 'kitchen', career: 'new', area: 'seongdong', kind: 'part', pay: { kind: 'hour', amount: 12000 }, due: '2026-12-02', posted: '2026-11-28', scrap: true },
  { id: 'hallLead', branch: 'mangwon', role: 'hall', career: 'senior', area: 'mapo', kind: 'full', pay: { kind: 'month', amount: 320 }, due: '2026-12-01', posted: '2026-11-27' },
  { id: 'chef', branch: 'hq', role: 'kitchen', career: 'senior', area: 'seongdong', kind: 'full', pay: null, due: '2026-12-14', posted: '2026-11-29' },
  { id: 'noodle', branch: 'yeonnam', role: 'kitchen', career: 'junior', area: 'mapo', kind: 'full', pay: { kind: 'month', amount: 300 }, due: '2026-12-20', posted: '2026-11-26' },
  { id: 'rider', branch: 'euljiro', role: 'delivery', career: 'new', area: 'jung', kind: 'part', pay: { kind: 'hour', amount: 13000 }, due: '2026-12-09', posted: '2026-11-25', scrap: true },
  { id: 'ops', branch: 'hq', role: 'office', career: 'junior', area: 'seongdong', kind: 'full', pay: { kind: 'month', amount: 340 }, due: null, posted: '2026-11-20' },
  { id: 'headCook', branch: 'gangnam', role: 'kitchen', career: 'senior', area: 'gangnam', kind: 'full', pay: { kind: 'month', amount: 420 }, due: '2026-12-06', posted: '2026-11-24' },
  { id: 'weekend', branch: 'seongsu', role: 'hall', career: 'new', area: 'seongdong', kind: 'part', pay: { kind: 'hour', amount: 12500 }, due: '2026-12-11', posted: '2026-11-23' },
  { id: 'kitchenPm', branch: 'mangwon', role: 'kitchen', career: 'new', area: 'mapo', kind: 'part', pay: { kind: 'hour', amount: 12000 }, due: '2026-12-03', posted: '2026-11-29' },
  { id: 'account', branch: 'hq', role: 'office', career: 'senior', area: 'seongdong', kind: 'contract', pay: { kind: 'month', amount: 360 }, due: '2026-12-18', posted: '2026-11-22' },
  { id: 'hallEul', branch: 'euljiro', role: 'hall', career: 'junior', area: 'jung', kind: 'full', pay: { kind: 'month', amount: 310 }, due: '2026-12-12', posted: '2026-11-21' },
  { id: 'dispatch', branch: 'gangnam', role: 'delivery', career: 'junior', area: 'gangnam', kind: 'contract', pay: { kind: 'month', amount: 290 }, due: null, posted: '2026-11-19' },
  { id: 'floor', branch: 'yeonnam', role: 'hall', career: 'new', area: 'mapo', kind: 'part', pay: { kind: 'hour', amount: 12000 }, due: '2026-12-05', posted: '2026-11-28' },
  { id: 'buyer', branch: 'hq', role: 'office', career: 'junior', area: 'seongdong', kind: 'full', pay: null, due: '2026-12-16', posted: '2026-11-18' },
]
type Job = (typeof JOBS)[number]

const GROUP_IDS = ['role', 'career', 'area', 'kind'] as const
const OPTIONS: Record<(typeof GROUP_IDS)[number], string[]> = {
  role: ['kitchen', 'hall', 'delivery', 'office'],
  career: ['new', 'junior', 'senior'],
  area: ['seongdong', 'mapo', 'jung', 'gangnam'],
  kind: ['full', 'contract', 'part'],
}
const valuesOf = (job: Job) => ({ role: job.role, career: job.career, area: job.area, kind: job.kind })

const COPY = defineCopy({
  ko: {
    site: '국수집 채용',
    siteNav: { jobs: '채용 공고', branches: '지점 소개' },
    siteNavLabel: '채용 사이트 주 메뉴',
    searchLabel: '공고 검색',
    searchPlaceholder: '직무, 지점 이름',
    scraps: (n: number) => `스크랩 ${n}`,
    login: '로그인',
    search: '검색',
    menu: '메뉴',
    filtersTitle: '조건',
    reset: '초기화',
    groups: { role: '직군', career: '경력', area: '지역', kind: '고용 형태' },
    groupSuffix: '조건 접기',
    countSuffix: '개',
    options: {
      role: { kitchen: '주방', hall: '홀', delivery: '배달', office: '본사 사무' },
      career: { new: '신입', junior: '1~3년', senior: '4년 이상' },
      area: { seongdong: '성동구', mapo: '마포구', jung: '중구', gangnam: '강남구' },
      kind: { full: '정규직', contract: '계약직', part: '아르바이트' },
    } as Record<string, Record<string, string>>,
    title: '채용 공고',
    count: (n: number) => `${n}개`,
    sortLabel: '정렬',
    sorts: { pick: '추천순', new: '최신순', due: '마감 임박순' },
    chipsLabel: '고른 조건',
    removeSuffix: ' 조건 빼기',
    clear: '모두 지우기',
    filterToggle: '조건',
    filterCount: (n: number) => `${n}개 고름`,
    branches: { seongsu: '성수 본점', mangwon: '망원점', hq: '본사', yeonnam: '연남점', euljiro: '을지로점', gangnam: '강남점' },
    titles: {
      kitchenAm: '주방 보조 (오전)',
      hallLead: '홀 매니저',
      chef: '메뉴 개발 셰프',
      noodle: '제면사',
      rider: '점심 배달 라이더',
      ops: '매장 운영 담당',
      headCook: '주방장',
      weekend: '주말 홀 서빙',
      kitchenPm: '주방 보조 (저녁)',
      account: '회계 담당',
      hallEul: '홀 매니저',
      dispatch: '배달 관리',
      floor: '홀 서빙',
      buyer: '식자재 구매',
    } as Record<string, string>,
    area: (area: string) => `서울 ${area}`,
    pay: (pay: Pay) => (pay == null ? '회사 내규' : pay.kind === 'hour' ? `시급 ${pay.amount.toLocaleString('ko-KR')}원` : `월 ${pay.amount}만 원`),
    always: '상시',
    alwaysLong: '상시 채용',
    dateShort: (iso: string) => `${Number(iso.slice(5, 7))}.${Number(iso.slice(8, 10))}`,
    dateLong: (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`,
    anchorLabel: (days: number, date: string) => (days === 0 ? `오늘 마감, ${date}` : `마감 ${days}일 전, ${date}`),
    dueLine: (date: string) => `${date} 마감`,
    scrap: (title: string, branch: string) => `${branch} ${title} 스크랩`,
    pagerLabel: '공고 목록 쪽',
    prev: '이전 쪽',
    next: '다음 쪽',
    pageSuffix: '쪽',
    empty: '조건에 맞는 공고가 없어요. 조건을 하나 빼 보세요.',
  },
  en: {
    site: 'Noodle House Jobs',
    siteNav: { jobs: 'Jobs', branches: 'Our branches' },
    siteNavLabel: 'Jobs site main menu',
    searchLabel: 'Search jobs',
    searchPlaceholder: 'Role, branch',
    scraps: (n: number) => `Saved ${n}`,
    login: 'Log in',
    search: 'Search',
    menu: 'Menu',
    filtersTitle: 'Filters',
    reset: 'Reset',
    groups: { role: 'Role', career: 'Experience', area: 'Area', kind: 'Type' },
    groupSuffix: 'filters, collapse',
    countSuffix: ' jobs',
    options: {
      role: { kitchen: 'Kitchen', hall: 'Floor', delivery: 'Delivery', office: 'HQ office' },
      career: { new: 'Entry level', junior: '1–3 years', senior: '4+ years' },
      area: { seongdong: 'Seongdong', mapo: 'Mapo', jung: 'Jung', gangnam: 'Gangnam' },
      kind: { full: 'Full time', contract: 'Contract', part: 'Part time' },
    } as Record<string, Record<string, string>>,
    title: 'Jobs',
    count: (n: number) => `${n}`,
    sortLabel: 'Sort',
    sorts: { pick: 'Recommended', new: 'Newest', due: 'Closing soon' },
    chipsLabel: 'Chosen filters',
    removeSuffix: ', remove filter',
    clear: 'Clear all',
    filterToggle: 'Filters',
    filterCount: (n: number) => `${n} chosen`,
    branches: { seongsu: 'Seongsu main', mangwon: 'Mangwon', hq: 'HQ', yeonnam: 'Yeonnam', euljiro: 'Euljiro', gangnam: 'Gangnam' },
    titles: {
      kitchenAm: 'Kitchen assistant (mornings)',
      hallLead: 'Floor manager',
      chef: 'Menu development chef',
      noodle: 'Noodle maker',
      rider: 'Lunch delivery rider',
      ops: 'Store operations',
      headCook: 'Head cook',
      weekend: 'Weekend floor staff',
      kitchenPm: 'Kitchen assistant (evenings)',
      account: 'Accountant',
      hallEul: 'Floor manager',
      dispatch: 'Delivery coordinator',
      floor: 'Floor staff',
      buyer: 'Ingredient buyer',
    } as Record<string, string>,
    area: (area: string) => `${area}, Seoul`,
    pay: (pay: Pay) => (pay == null ? 'Negotiable' : pay.kind === 'hour' ? `₩${pay.amount.toLocaleString('en-US')} an hour` : `₩${pay.amount * 10000 / 1000000}M a month`),
    always: 'Open',
    alwaysLong: 'Always open',
    dateShort: (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
    dateLong: (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
    anchorLabel: (days: number, date: string) => (days === 0 ? `Closes today, ${date}` : `Closes in ${days} days, ${date}`),
    dueLine: (date: string) => `Closes ${date}`,
    scrap: (title: string, branch: string) => `Save ${title}, ${branch}`,
    pagerLabel: 'Job list pages',
    prev: 'Previous page',
    next: 'Next page',
    pageSuffix: '',
    empty: 'No jobs match. Try removing a filter.',
  },
})

type SortId = 'pick' | 'new' | 'due'

export const JobsScreen = () => {
  const t = COPY[useDemoLang()]
  const railId = useId()
  const [selected, setSelected] = useState<Record<string, string[]>>({ area: ['seongdong', 'mapo'] })
  const [sort, setSort] = useState<SortId>('pick')
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [scraps, setScraps] = useState<string[]>(JOBS.filter((job) => job.scrap).map((job) => job.id))

  const groups = GROUP_IDS.map((id) => ({ id, label: t.groups[id], options: OPTIONS[id].map((value) => ({ value, label: t.options[id][value] })) }))
  const railGroups = groups.map((group) => {
    const counts = countOptions({ items: JOBS, valuesOf, selected, group: group.id, options: OPTIONS[group.id] })
    return { ...group, options: group.options.map((option) => ({ ...option, count: counts[option.value] })) }
  })
  const chosen = chosenFilters({ groups, selected })
  const needle = query.trim().toLowerCase()
  const rows = JOBS.filter(
    (job) => matchesFilters({ selected, values: valuesOf(job) }) && (!needle || `${t.titles[job.id]} ${t.branches[job.branch]}`.toLowerCase().includes(needle)),
  ).sort((a, b) => {
    if (sort === 'new') return b.posted.localeCompare(a.posted)
    if (sort === 'due') return (a.due ?? '9999').localeCompare(b.due ?? '9999')
    return 0
  })
  const range = pageRange({ total: rows.length, page, perPage: PER_PAGE })
  const change = (next: Record<string, string[]>) => {
    setSelected(next)
    setPage(1)
  }

  return (
    <div className="kit-screen kit-desk skd-jobs">
      <header className="skd-jobs-head">
        <div className="skd-jobs-inner">
          <span className="skd-logo">{t.site}</span>
          <nav className="skd-jobs-nav" aria-label={t.siteNavLabel}>
            <a href="#/screen-kit" aria-current="page">
              {t.siteNav.jobs}
            </a>
            <a href="#/screen-kit">{t.siteNav.branches}</a>
          </nav>
          <div className="skd-jobs-tools">
            <SearchField
              label={t.searchLabel}
              placeholder={t.searchPlaceholder}
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
            />
            <a className="kit-desk-text-button skd-jobs-scraps" href="#/screen-kit">
              <Icon name="bookmark" size={16} strokeWidth={2} />
              {t.scraps(scraps.length)}
            </a>
            <a className="kit-button kit-button-outline" href="#/screen-kit">
              {t.login}
            </a>
          </div>
          <div className="skd-jobs-icons">
            <a className="kit-icon-button" href="#/screen-kit" aria-label={t.scraps(scraps.length)}>
              <Icon name="bookmark" size={22} />
            </a>
            <button type="button" className="kit-icon-button" aria-label={t.menu}>
              <Icon name="menu" size={22} />
            </button>
          </div>
        </div>
      </header>
      <div className="skd-jobs-inner skd-jobs-body">
        <div className="kit-desk-browse" data-filters-open={open || undefined}>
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
          <section aria-labelledby="skd-jobs-title">
            <div className="kit-desk-list-head">
              <h2 id="skd-jobs-title" className="kit-head-title">
                {t.title} <span className="kit-desk-count">{t.count(rows.length)}</span>
              </h2>
              <SortChoice label={t.sortLabel} value={sort} onChange={(value) => setSort(value as SortId)} options={(['pick', 'new', 'due'] as const).map((id) => ({ value: id, label: t.sorts[id] }))} />
            </div>
            <ChosenChips
              label={t.chipsLabel}
              chosen={chosen}
              removeSuffix={t.removeSuffix}
              onRemove={({ group, value }) => change(toggleFilter({ selected, group, value }))}
              clearLabel={t.clear}
              onClear={() => change({})}
              leading={
                <button type="button" className="kit-button kit-button-outline kit-desk-filter-toggle" aria-expanded={open} aria-controls={railId} onClick={() => setOpen(!open)}>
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
              }
            />
            {rows.length === 0 ? (
              <p className="kit-head-sub">{t.empty}</p>
            ) : (
              <ul className="kit-desk-rows">
                {rows.slice(range.from - 1, range.to).map((job) => {
                  const title = t.titles[job.id]
                  const branch = t.branches[job.branch]
                  const deadline = deadlineOf({ due: job.due, today: TODAY })
                  const saved = scraps.includes(job.id)
                  return (
                    <li key={job.id} className="kit-desk-row">
                      <DeadlineAnchor
                        due={job.due}
                        today={TODAY}
                        dateText={job.due ? t.dateShort(job.due) : undefined}
                        alwaysText={t.always}
                        label={job.due && deadline.days != null ? t.anchorLabel(deadline.days, t.dateLong(job.due)) : t.alwaysLong}
                      />
                      <div>
                        <p className="kit-desk-row-org">
                          {branch}
                        </p>
                        <a className="kit-desk-row-title" href="#/screen-kit">
                          {title}
                        </a>
                        <ul className="kit-tags">
                          <li className="kit-tag">{t.options.career[job.career]}</li>
                          <li className="kit-tag">{t.area(t.options.area[job.area])}</li>
                          <li className="kit-tag">{t.options.kind[job.kind]}</li>
                        </ul>
                      </div>
                      <p className="kit-desk-row-value" data-muted={job.pay == null || undefined}>
                        {t.pay(job.pay)}
                      </p>
                      <p className="kit-desk-row-due" data-tone={deadline.kind === 'soon' ? 'soon' : undefined}>
                        {job.due ? (
                          <>
                            {t.dueLine(t.dateLong(job.due))}
                            <b>{deadline.label}</b>
                          </>
                        ) : (
                          t.alwaysLong
                        )}
                      </p>
                      <button
                        type="button"
                        className="kit-desk-toggle"
                        aria-pressed={saved}
                        aria-label={t.scrap(title, branch)}
                        onClick={() => setScraps(saved ? scraps.filter((id) => id !== job.id) : [...scraps, job.id])}
                      >
                        <Icon name="bookmark" size={20} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            <Pager
              total={rows.length}
              page={range.page}
              perPage={PER_PAGE}
              onPage={setPage}
              rangeText={() => null}
              label={t.pagerLabel}
              prevLabel={t.prev}
              nextLabel={t.next}
              pageSuffix={t.pageSuffix}
              align="center"
            />
          </section>
        </div>
      </div>
    </div>
  )
}
