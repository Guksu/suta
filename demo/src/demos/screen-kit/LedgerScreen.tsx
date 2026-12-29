import { useId, useState } from 'react'
import {
  answerOf,
  budgetedSpent,
  BudgetBar,
  budgetState,
  categoryRows,
  compareLastMonth,
  DayGroup,
  dayLabel,
  earnedIn,
  firstDays,
  groupByDay,
  IncomeBox,
  LedgerRow,
  MonthBar,
  monthLabel,
  monthNav,
  MoreButton,
  overFirst,
  shares,
  spentIn,
  totalBudget,
  withParticle,
  type CategoryRow,
  type LedgerEntry,
  type MonthCompare,
} from '@skills/screen-kit/assets/ScreenKitLedger'
import { FirstAnswer } from '@skills/screen-kit/assets/ScreenKitAppFirst'
import { Icon } from '@skills/layout-principles/assets/Icon'
import type { IconName } from '@skills/layout-principles/assets/icons'
import { defineCopy, useDemoLang } from '../../demoLang'
import { OwnerTabs } from './AppTabs'

/* 이번 달 장부 — 사장님이 가장 자주 묻는 것은 "돈이 어디서 샜나"다. 그 답이 문장으로 가장 크게 선다.
 * 달 옮기기 → 답 문장(22) → 쓴 돈(34, 가장 큰 글자) → 예산 막대 한 줄 → 분류 행(넘은 것 먼저, 넘은 행에만 넘은 몫이 빨강인 막대, 색 원 없이) →
 * 번 돈 한 줄 → 띠 한 번 → 날짜로 묶은 내역(이름과 금액만) → 하단 탭 바.
 * 숫자는 모두 아래 내역에서 센다(ledgerMath) — 총액·분류 합·몫·지난달 비교가 서로 맞는다.
 * 12월에 번 돈은 매출 화면의 1~21일 매출(18,080,000원)과 같다 — 22일부터 판 돈은 다음 주에 들어온다.
 * 세 달이 저마다 다른 상태다: 12월은 두 분류가 예산을 넘었고, 11월은 모두 예산 안, 10월은 장부를 쓰기 시작한 달이라 견줄 달도 예산도 없다 */

type CategoryId = 'food' | 'wage' | 'rent' | 'utility' | 'delivery' | 'card' | 'supply' | 'other'
type PlaceId = 'produce' | 'flour' | 'meat' | 'dried' | 'cook' | 'weekend' | 'rent' | 'power' | 'gas' | 'water' | 'app' | 'cardFee' | 'bowls' | 'soap' | 'purifier' | 'insurance' | 'cardIn' | 'appIn'

const TODAY = '2026-12-24'
/** 이번 달 입금이 어느 날 판 돈까지인가 — 매출 화면과 견줄 때 나는 차이를 이 한마디가 푼다 */
const SETTLED_UNTIL = '2026-12-21'

/** 분류의 색 자리 순서 — 한 번 정해 두고 달마다 순위가 바뀌어도 그대로 쓴다. 기타는 늘 회색이다 */
const ORDER: CategoryId[] = ['food', 'wage', 'rent', 'utility', 'delivery', 'card', 'supply', 'other']
const ICON: Record<CategoryId, IconName> = { food: 'shopping-basket', wage: 'users', rent: 'home', utility: 'receipt', delivery: 'truck', card: 'credit-card', supply: 'package', other: 'more' }
const PLACE: Record<PlaceId, CategoryId | null> = {
  produce: 'food', flour: 'food', meat: 'food', dried: 'food', cook: 'wage', weekend: 'wage', rent: 'rent', power: 'utility', gas: 'utility', water: 'utility',
  app: 'delivery', cardFee: 'card', bowls: 'supply', soap: 'supply', purifier: 'other', insurance: 'other', cardIn: null, appIn: null,
}

/** 분류 예산은 11월부터 정했다 */
const BUDGET: Record<CategoryId, number> = { food: 4000000, wage: 3400000, rent: 1800000, utility: 560000, delivery: 350000, card: 180000, supply: 150000, other: 100000 }
const BUDGET_FROM = '2026-11'

/** 내역 — [날, 곳, 금액]. 새 날짜부터 */
const BOOK: Record<string, [number, PlaceId, number][]> = {
  '2026-12': [
    [24, 'produce', 186000], [23, 'appIn', 1414000], [23, 'app', 141400], [23, 'flour', 540000], [22, 'cardIn', 4616000], [22, 'cardFee', 38200], [21, 'meat', 468000],
    [20, 'weekend', 144000], [19, 'produce', 214000], [18, 'dried', 632000], [18, 'gas', 148700], [17, 'power', 286400], [16, 'appIn', 1186000], [16, 'app', 118600],
    [15, 'cardIn', 4654000], [15, 'cardFee', 40900], [14, 'produce', 178000], [13, 'weekend', 144000], [12, 'meat', 452000], [11, 'flour', 540000], [10, 'cook', 2300000],
    [10, 'water', 42300], [9, 'appIn', 1324000], [9, 'app', 132400], [9, 'bowls', 68000], [8, 'cardIn', 4886000], [8, 'cardFee', 41600], [7, 'dried', 386000], [6, 'weekend', 144000],
    [5, 'rent', 1800000], [4, 'flour', 405000], [4, 'soap', 24500], [3, 'purifier', 32900], [2, 'produce', 192000], [2, 'insurance', 28000],
  ],
  '2026-11': [
    [29, 'weekend', 216000], [28, 'produce', 202000], [26, 'cardIn', 4478000], [26, 'cardFee', 41000], [25, 'appIn', 849000], [25, 'app', 84900], [23, 'produce', 156000],
    [22, 'weekend', 216000], [20, 'soap', 24500], [19, 'cardIn', 4604000], [19, 'cardFee', 39400], [18, 'appIn', 786000], [18, 'app', 78600], [18, 'meat', 446000],
    [16, 'flour', 405000], [15, 'weekend', 216000], [15, 'power', 231800], [14, 'produce', 174000], [13, 'flour', 405000], [12, 'cardIn', 4512000], [12, 'meat', 430000],
    [12, 'cardFee', 40100], [12, 'gas', 96400], [11, 'appIn', 812000], [11, 'app', 81200], [11, 'dried', 402000], [10, 'cook', 2300000], [9, 'water', 40100], [8, 'weekend', 216000],
    [8, 'produce', 168000], [7, 'flour', 405000], [6, 'bowls', 54000], [5, 'cardIn', 4386000], [5, 'cardFee', 38200], [5, 'rent', 1800000], [4, 'appIn', 724000], [4, 'app', 72400],
    [4, 'meat', 438000], [3, 'purifier', 32900], [2, 'produce', 182000], [2, 'insurance', 28000], [1, 'weekend', 216000],
  ],
  '2026-10': [
    [30, 'produce', 171000], [29, 'cardIn', 4312000], [29, 'cardFee', 37800], [28, 'appIn', 753000], [28, 'app', 75300], [26, 'flour', 405000], [25, 'weekend', 216000],
    [23, 'dried', 386000], [22, 'cardIn', 4406000], [22, 'cardFee', 38400], [21, 'appIn', 708000], [21, 'app', 70800], [19, 'meat', 424000], [18, 'weekend', 216000],
    [16, 'produce', 164000], [15, 'cardIn', 4264000], [15, 'cardFee', 36900], [15, 'power', 224600], [14, 'appIn', 642000], [14, 'app', 64200], [14, 'flour', 405000], [12, 'gas', 72100],
    [11, 'weekend', 216000], [10, 'cook', 2300000], [9, 'water', 39800], [8, 'cardIn', 4188000], [8, 'cardFee', 36300], [7, 'dried', 374000], [5, 'rent', 1800000], [4, 'weekend', 216000],
    [3, 'purifier', 32900], [2, 'produce', 158000], [1, 'insurance', 28000],
  ],
}

type Entry = LedgerEntry & { id: string; place: PlaceId }
const ENTRIES: Entry[] = Object.entries(BOOK).flatMap(([month, list]) =>
  list.map(([day, place, amount]) => ({ id: `${month}-${day}-${place}`, date: `${month}-${String(day).padStart(2, '0')}`, category: PLACE[place], amount, place })),
)
const FIRST = ENTRIES.reduce((first, entry) => (entry.date < first ? entry.date : first), TODAY)

/** 처음 보이는 분류 수, 처음 보이는 내역 수(하루를 중간에서 자르지 않는다) */
const SHOWN_CATEGORIES = 5
const SHOWN_ENTRIES = 7

const COPY = defineCopy({
  ko: {
    locale: 'ko-KR',
    days: { today: '오늘', yesterday: '어제' },
    won: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    show: (month: string) => `${month} 보기`,
    noPrev: '이전 달 없음',
    noNext: '다음 달 없음',
    /** 큰 금액의 뒷말 — "9,868,900원 썼어요" */
    spent: ' 썼어요',
    compare: ({ kind, basis, amount, lastMonth }: { kind: MonthCompare['kind']; basis: MonthCompare['basis']; amount: string; lastMonth: string }) => {
      const than = basis === 'sofar' ? '지난달 이맘때' : lastMonth
      return kind === 'same' ? `${than}과 같음` : `${than}보다 ${amount} ${kind === 'more' ? '더' : '덜'}`
    },
    firstMonth: '장부를 쓰기 시작한 달',
    budget: ({ amount, percent }: { amount: string; percent: number }) => `${amount} 중 ${percent}%`,
    /** 막대 오른쪽 — 위 문장이 분류의 초과를 말하므로 무엇이 남았는지까지 적는다 */
    total: { none: () => '', under: (amount: string) => `전체 예산은 ${amount} 남음`, exact: () => '전체 예산에 딱 맞음', over: (amount: string) => `전체 예산을 ${amount} 넘음` },
    over: (amount: string) => `${amount} 초과`,
    earned: '번 돈',
    earnedSub: ({ count, until }: { count: number; until?: string }) => (until ? `매출 입금 ${count}번, ${until} 매출까지` : `매출 입금 ${count}번`),
    answer: ({ kind, names }: { kind: ReturnType<typeof answerOf>['kind']; names: string[] }) => {
      if (kind === 'empty') return '아직 쓴 돈이 없어요'
      if (kind === 'within') return '모든 분류가 예산 안이에요'
      if (kind === 'withinSome') return '예산 정한 분류는 모두 예산 안이에요'
      if (kind === 'most') return `${names[0]}에 가장 많이 썼어요`
      const subject = names.length === 2 ? `${withParticle({ word: names[0], pair: ['과', '와'] })} ${names[1]}` : names.length === 1 ? names[0] : `${names[0]} 외 ${names.length - 1}개 분류`
      return `${withParticle({ word: subject, pair: ['이', '가'] })} 예산을 넘었어요`
    },
    categories: '분류별 쓴 돈',
    bar: (percent: number) => `전체 예산의 ${percent}%를 썼어요`,
    ofBudget: (percent: number) => `예산의 ${percent}%`,
    ofSpent: (percent: number) => `쓴 돈의 ${percent}%`,
    moreCategories: (count: number) => `분류 ${count}개 더 보기`,
    lessCategories: '분류 접기',
    recent: '최근 내역',
    entriesOf: (month: string) => `${month} 내역`,
    moreEntries: (count: number) => `내역 ${count}개 더 보기`,
    lessEntries: '내역 접기',
    category: { food: '재료비', wage: '인건비', rent: '가게세', utility: '공과금', delivery: '배달 수수료', card: '카드 수수료', supply: '소모품', other: '기타' } as Record<CategoryId, string>,
    sales: '매출',
    place: {
      produce: ['청과 도매', '대파, 애호박'], flour: ['제분 도매', '밀가루'], meat: ['정육 도매', '만두소 고기'], dried: ['건어물 도매', '멸치, 다시마'], cook: ['주방 직원 월급', ''], weekend: ['주말 아르바이트', '홀 서빙'],
      rent: ['가게 월세', ''], power: ['전기 요금', ''], gas: ['도시가스 요금', ''], water: ['수도 요금', ''], app: ['배달앱 수수료', '지난 한 주'], cardFee: ['카드 수수료', '지난 한 주'], bowls: ['포장 용기', '국수 그릇'],
      soap: ['주방 세제', ''], purifier: ['정수기 대여', ''], insurance: ['가게 보험', ''], cardIn: ['카드 매출 입금', '지난 한 주'], appIn: ['배달 매출 입금', '지난 한 주'],
    } as Record<PlaceId, [string, string]>,
  },
  en: {
    locale: 'en-US',
    days: { today: 'Today', yesterday: 'Yesterday' },
    won: (n: number) => `₩${n.toLocaleString('en-US')}`,
    show: (month: string) => `Show ${month}`,
    noPrev: 'No earlier month',
    noNext: 'No later month',
    spent: ' spent',
    compare: ({ kind, basis, amount, lastMonth }: { kind: MonthCompare['kind']; basis: MonthCompare['basis']; amount: string; lastMonth: string }) => {
      const than = basis === 'sofar' ? 'this time last month' : lastMonth
      return kind === 'same' ? `Same as ${than}` : `${amount} ${kind === 'more' ? 'more' : 'less'} than ${than}`
    },
    firstMonth: 'First month in your books',
    budget: ({ amount, percent }: { amount: string; percent: number }) => `${percent}% of ${amount}`,
    total: { none: () => '', under: (amount: string) => `${amount} left overall`, exact: () => 'Right on budget overall', over: (amount: string) => `${amount} over overall` },
    over: (amount: string) => `${amount} over`,
    earned: 'Money in',
    earnedSub: ({ count, until }: { count: number; until?: string }) => (until ? `${count} deposits, sales through ${until}` : `${count} sales deposits`),
    answer: ({ kind, names }: { kind: ReturnType<typeof answerOf>['kind']; names: string[] }) => {
      if (kind === 'empty') return 'Nothing spent yet'
      if (kind === 'within') return 'Every category is within budget'
      if (kind === 'withinSome') return 'Every category with a budget is within it'
      if (kind === 'most') return `${names[0]} cost the most`
      return names.length === 1 ? `${names[0]} went over budget` : names.length === 2 ? `${names[0]} and ${names[1].toLowerCase()} went over budget` : `${names[0]} and ${names.length - 1} more went over budget`
    },
    categories: 'Spending by category',
    bar: (percent: number) => `${percent}% of the whole budget spent`,
    ofBudget: (percent: number) => `${percent}% of budget`,
    ofSpent: (percent: number) => `${percent}% of spending`,
    moreCategories: (count: number) => `Show ${count} more categories`,
    lessCategories: 'Show fewer categories',
    recent: 'Recent entries',
    entriesOf: (month: string) => `${month} entries`,
    moreEntries: (count: number) => `Show ${count} more entries`,
    lessEntries: 'Show fewer entries',
    category: { food: 'Ingredients', wage: 'Wages', rent: 'Rent', utility: 'Utilities', delivery: 'Delivery fees', card: 'Card fees', supply: 'Supplies', other: 'Other' } as Record<CategoryId, string>,
    sales: 'Sales',
    place: {
      produce: ['Produce wholesaler', 'scallions, zucchini'], flour: ['Flour wholesaler', 'flour'], meat: ['Meat wholesaler', 'dumpling filling'], dried: ['Dried fish wholesaler', 'anchovies, kelp'], cook: ['Cook’s monthly pay', ''],
      weekend: ['Weekend server', 'hall'], rent: ['Shop rent', ''], power: ['Electricity', ''], gas: ['Gas', ''], water: ['Water', ''], app: ['Delivery app fee', 'past week'], cardFee: ['Card fee', 'past week'],
      bowls: ['Takeout bowls', 'noodle bowls'], soap: ['Kitchen soap', ''], purifier: ['Water purifier', ''], insurance: ['Shop insurance', ''], cardIn: ['Card sales deposit', 'past week'], appIn: ['Delivery sales deposit', 'past week'],
    } as Record<PlaceId, [string, string]>,
  },
})


const LedgerMonth = ({ month }: { month: string }) => {
  const t = COPY[useDemoLang()]
  const ids = useId()
  const [allCategories, setAllCategories] = useState(false)
  const [allEntries, setAllEntries] = useState(false)

  const entries = ENTRIES.filter((entry) => entry.date.startsWith(month))
  const label = (value: string) => monthLabel({ month: value, today: TODAY, locale: t.locale })
  const current = TODAY.startsWith(month)
  const dayOf = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString(t.locale, { day: 'numeric', month: t.locale === 'en-US' ? 'short' : undefined, timeZone: 'UTC' })
  const budgets = month >= BUDGET_FROM ? BUDGET : undefined

  const spent = spentIn({ entries, month })
  const earned = earnedIn({ entries, month })
  const budget = totalBudget(budgets)
  // 예산 막대는 예산을 정한 분류에 쓴 돈만 견준다 — 여기서는 모든 분류에 예산이 있어 쓴 돈과 같다
  const budgeted = budgetedSpent({ entries, budgets })
  const state = budgetState({ spent: budgeted, budget })
  const compare = compareLastMonth({ entries: ENTRIES, month, today: TODAY, startedOn: FIRST })
  const lastMonth = monthNav({ month, today: TODAY, first: FIRST }).prev

  const rows = overFirst(categoryRows({ entries, order: ORDER, budgets }))
  const parts = shares(rows.map((row) => row.amount))
  const nameOf = (id: string) => t.category[id as CategoryId]
  const answer = answerOf(rows)
  const hidden = rows.length - SHOWN_CATEGORIES
  const subOf = (row: CategoryRow, index: number) =>
    row.state.kind === 'none' ? t.ofSpent(parts[index]) : row.state.kind === 'over' ? t.over(t.won(row.state.diff)) : t.ofBudget(row.state.percent)

  const days = groupByDay(entries)
  const shownDays = allEntries ? days : firstDays({ days, count: SHOWN_ENTRIES })
  const hiddenEntries = entries.length - firstDays({ days, count: SHOWN_ENTRIES }).reduce((sum, day) => sum + day.entries.length, 0)

  return (
    <>
      <FirstAnswer sentence={t.answer({ kind: answer.kind, names: answer.ids.map(nameOf) })}>
        <p className="kit-ledger-spend">
          <span className="kit-ledger-amount">{t.won(spent)}</span>
          {t.spent}
        </p>
        <p className="kit-ledger-compare">
          {compare && lastMonth ? t.compare({ kind: compare.kind, basis: compare.basis, amount: t.won(compare.diff), lastMonth: label(lastMonth) }) : t.firstMonth}
        </p>
        {state.kind !== 'none' && budget !== null && (
          <BudgetBar
            look="ink"
            spent={budgeted}
            budget={budget}
            label={t.bar(state.percent)}
            budgetText={t.budget({ amount: t.won(budget), percent: state.percent })}
            restText={t.total[state.kind](t.won(state.diff))}
          />
        )}
      </FirstAnswer>

      <section className="kit-ledger-section" aria-label={t.categories}>
        <ul id={`${ids}-categories`} className="kit-ledger-rows" data-list="categories" data-marks="plain">
          {rows.slice(0, allCategories ? undefined : SHOWN_CATEGORIES).map((row, index) => (
            <LedgerRow
              key={row.id}
              slot={row.slot}
              icon={<Icon name={ICON[row.id as CategoryId]} />}
              name={nameOf(row.id)}
              sub={subOf(row, index)}
              subTone={row.state.kind === 'over' ? 'over' : undefined}
              state={row.state}
              value={t.won(row.amount)}
            />
          ))}
        </ul>
        {hidden > 0 && (
          <MoreButton expanded={allCategories} controls={`${ids}-categories`} onToggle={() => setAllCategories(!allCategories)}>
            {allCategories ? t.lessCategories : t.moreCategories(hidden)}
          </MoreButton>
        )}
      </section>
      <IncomeBox look="row" title={t.earned} sub={t.earnedSub({ count: entries.filter((entry) => entry.category == null).length, until: current ? dayOf(SETTLED_UNTIL) : undefined })} amount={`+${t.won(earned)}`} />

      <div className="kit-band" />
      <section className="kit-ledger-section" aria-labelledby={`${ids}-recent`}>
        <h2 id={`${ids}-recent`} className="kit-block-title">
          {current ? t.recent : t.entriesOf(label(month))}
        </h2>
        <div id={`${ids}-entries`} data-list="entries">
          {shownDays.map((day) => (
            <DayGroup key={day.date} label={dayLabel({ date: day.date, today: TODAY, locale: t.locale, words: t.days })}>
              {day.entries.map((entry) => {
                const [name, note] = t.place[entry.place]
                const kind = entry.category == null ? t.sales : nameOf(entry.category)
                // 이름이 분류와 같은 말이면("카드 수수료") 보조 줄은 덧붙는 말만 남긴다
                const sub = [kind === name ? '' : kind, note].filter(Boolean).join(' · ')
                const income = entry.category == null
                return <LedgerRow key={entry.id} name={name} sub={sub} value={`${income ? '+' : ''}${t.won(entry.amount)}`} valueTone={income ? 'in' : undefined} />
              })}
            </DayGroup>
          ))}
        </div>
        {hiddenEntries > 0 && (
          <MoreButton expanded={allEntries} controls={`${ids}-entries`} onToggle={() => setAllEntries(!allEntries)}>
            {allEntries ? t.lessEntries : t.moreEntries(hiddenEntries)}
          </MoreButton>
        )}
      </section>
    </>
  )
}

export const LedgerScreen = () => {
  const t = COPY[useDemoLang()]
  const [month, setMonth] = useState(TODAY.slice(0, 7))
  const nav = monthNav({ month, today: TODAY, first: FIRST })
  const label = (value: string) => monthLabel({ month: value, today: TODAY, locale: t.locale })

  return (
    <div className="kit-screen kit-app skd-app">
      <MonthBar
        title={label(month)}
        prevLabel={nav.prev ? t.show(label(nav.prev)) : t.noPrev}
        nextLabel={nav.next ? t.show(label(nav.next)) : t.noNext}
        onPrev={nav.prev ? () => setMonth(nav.prev ?? month) : undefined}
        onNext={nav.next ? () => setMonth(nav.next ?? month) : undefined}
      />
      {/* 달마다 새로 펼친다 — 지난 달에서 펼친 목록이 다음 달까지 이어지지 않게 */}
      <LedgerMonth key={month} month={month} />
      <OwnerTabs current="sales" />
    </div>
  )
}
