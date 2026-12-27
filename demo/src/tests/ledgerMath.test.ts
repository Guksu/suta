import {
  answerOf,
  budgetedSpent,
  budgetState,
  categoryRows,
  compareLastMonth,
  dayLabel,
  earnedIn,
  firstDays,
  groupByDay,
  monthLabel,
  monthNav,
  overFirst,
  overTotal,
  shares,
  shiftMonth,
  slotOf,
  spentIn,
  totalBudget,
  withParticle,
  type LedgerEntry,
} from '@skills/screen-kit/assets/ledgerMath'

const out = (date: string, category: string, amount: number): LedgerEntry => ({ date, category, amount })
const income = (date: string, amount: number): LedgerEntry => ({ date, category: null, amount })

describe('shares — 몫은 반올림해도 합이 100', () => {
  it('셋이 똑같으면 33·33·34가 아니라 큰 나머지부터 1씩 더해 34·33·33', () => {
    expect(shares([1, 1, 1])).toEqual([34, 33, 33])
  })

  it('어떤 금액이든 합이 100이고 순서가 뒤집히지 않는다', () => {
    const amounts = [4193000, 2732000, 1800000, 477400, 392400, 120700, 92500, 60900]
    const result = shares(amounts)
    expect(result.reduce((sum, value) => sum + value, 0)).toBe(100)
    for (let index = 1; index < result.length; index += 1) expect(result[index]).toBeLessThanOrEqual(result[index - 1])
  })

  it('분류 하나면 100, 0원뿐이거나 비었으면 0이다', () => {
    expect(shares([5000])).toEqual([100])
    expect(shares([0, 0])).toEqual([0, 0])
    expect(shares([])).toEqual([])
  })

  it('돌려받은 돈이 더 많은 분류(음수)는 0으로 본다', () => {
    expect(shares([300, -100, 100])).toEqual([75, 0, 25])
  })
})

describe('slotOf — 색은 순위가 아니라 분류에 붙는다', () => {
  const order = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

  it('정해 둔 순서의 앞 일곱이 1~7, 나머지와 기타는 other', () => {
    expect(order.map((id) => slotOf({ id, order }))).toEqual([1, 2, 3, 4, 5, 6, 7, 'other'])
    expect(slotOf({ id: 'other', order: ['other', 'a'] })).toBe('other')
    expect(slotOf({ id: 'a', order: ['other', 'a'] })).toBe(1)
    expect(slotOf({ id: '모르는 분류', order })).toBe('other')
  })
})

describe('categoryRows — 분류별 합계', () => {
  const order = ['food', 'wage', 'rent']

  it('큰 순서로 놓고, 달이 바뀌어 순위가 뒤집혀도 색 자리는 그대로다', () => {
    const november = categoryRows({ entries: [out('2026-11-02', 'food', 500), out('2026-11-03', 'wage', 300)], order })
    const december = categoryRows({ entries: [out('2026-12-02', 'food', 100), out('2026-12-03', 'wage', 300), out('2026-12-04', 'food', 100)], order })
    expect(november.map(({ id, slot, amount }) => [id, slot, amount])).toEqual([
      ['food', 1, 500],
      ['wage', 2, 300],
    ])
    expect(december.map(({ id, slot, amount }) => [id, slot, amount])).toEqual([
      ['wage', 2, 300],
      ['food', 1, 200],
    ])
  })

  it('번 돈은 세지 않고, 돌려받은 돈(음수)은 그 분류에서 뺀다. 0원이 된 분류는 빠진다', () => {
    const rows = categoryRows({ entries: [income('2026-12-01', 9000), out('2026-12-02', 'food', 500), out('2026-12-03', 'food', -120), out('2026-12-04', 'rent', 50), out('2026-12-05', 'rent', -50)], order })
    expect(rows.map(({ id, amount }) => [id, amount])).toEqual([['food', 380]])
  })

  it('돌려받은 돈이 더 많은 분류는 음수 행으로 맨 뒤에 남긴다 — 숨기면 행을 더한 값이 쓴 돈과 어긋난다', () => {
    const entries = [out('2026-12-01', 'food', 10000), out('2026-12-02', 'wage', -5000), out('2026-12-03', 'rent', 3000)]
    const rows = categoryRows({ entries, order })
    expect(rows.map(({ id, amount }) => [id, amount])).toEqual([
      ['food', 10000],
      ['rent', 3000],
      ['wage', -5000],
    ])
    expect(rows.reduce((sum, row) => sum + row.amount, 0)).toBe(spentIn({ entries, month: '2026-12' }))
  })

  it('여덟 번째부터는 "기타" 하나로 접고, 기타는 금액이 커도 맨 뒤다', () => {
    const many = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']
    const rows = categoryRows({ entries: many.map((id, index) => out('2026-12-01', id, 100 + index)), order: many, budgets: { h: 50, i: 60, a: 100 } })
    expect(rows).toHaveLength(8)
    expect(rows.at(-1)).toMatchObject({ id: 'other', slot: 'other', amount: 107 + 108, members: ['h', 'i'], budget: 110 })
    expect(rows[0].id).toBe('g')
  })

  it('같은 금액이면 정해 둔 순서를 지킨다', () => {
    expect(categoryRows({ entries: [out('2026-12-01', 'rent', 10), out('2026-12-01', 'food', 10)], order }).map((row) => row.id)).toEqual(['food', 'rent'])
  })

  it('예산이 있으면 상태를 함께 낸다', () => {
    const [food, rent] = categoryRows({ entries: [out('2026-12-01', 'food', 620), out('2026-12-01', 'rent', 100)], order, budgets: { food: 550 } })
    expect(food.state).toMatchObject({ kind: 'over', diff: 70 })
    expect(rent).toMatchObject({ budget: null, state: { kind: 'none' } })
  })

  it('기타로 접힌 행은 예산을 정한 분류의 돈만 예산과 견준다 — 예산 없는 분류가 함께 접혀도 "넘었어요"가 되지 않는다', () => {
    const entries = [out('2026-12-01', 'other', 10000), out('2026-12-02', '선물', 300000)]
    const [row] = categoryRows({ entries, order, budgets: { other: 50000 } })
    expect(row).toMatchObject({ id: 'other', amount: 310000, budget: 50000, state: { kind: 'under', diff: 40000, percent: 20 } })
  })
})

describe('budgetState — 남음·딱 맞음·넘음·예산 없음', () => {
  it('남으면 남은 돈과 %, 막대는 쓴 만큼', () => {
    expect(budgetState({ spent: 287000, budget: 300000 })).toEqual({ kind: 'under', diff: 13000, percent: 96, fill: 287000 / 300000 })
  })

  it('딱 맞으면 100%', () => {
    expect(budgetState({ spent: 1800000, budget: 1800000 })).toEqual({ kind: 'exact', diff: 0, percent: 100, fill: 1 })
  })

  it('넘으면 넘은 돈, 막대의 눈금은 예산이 끝나는 자리(예산 ÷ 쓴 돈)', () => {
    expect(budgetState({ spent: 500, budget: 400 })).toEqual({ kind: 'over', diff: 100, percent: 125, fill: 0.8 })
  })

  it('반올림이 상태를 거짓으로 만들지 않는다 — 덜 썼는데 100%, 넘었는데 100%, 썼는데 0%는 없다', () => {
    expect(budgetState({ spent: 99999, budget: 100000 }).percent).toBe(99)
    expect(budgetState({ spent: 100001, budget: 100000 }).percent).toBe(101)
    expect(budgetState({ spent: 10, budget: 100000 }).percent).toBe(1)
    expect(budgetState({ spent: 0, budget: 100000 })).toEqual({ kind: 'under', diff: 100000, percent: 0, fill: 0 })
  })

  it('예산이 없거나 0이면 none — 0으로 나누지 않는다', () => {
    for (const budget of [null, undefined, 0, -10, Number.NaN]) expect(budgetState({ spent: 500, budget })).toEqual({ kind: 'none', diff: 0, percent: null, fill: 0 })
  })

  it('일부 분류만 예산을 정했으면 예산 막대는 그 분류에 쓴 돈만 견준다 — 월세까지 넣으면 늘 넘은 것이 된다', () => {
    const budgets = { food: 400000, cafe: 0 }
    const entries = [out('2026-12-01', 'food', 300000), out('2026-12-02', 'rent', 900000), out('2026-12-03', 'cafe', 50000), income('2026-12-04', 3000000)]
    expect(budgetedSpent({ entries, budgets })).toBe(300000)
    expect(budgetState({ spent: budgetedSpent({ entries, budgets }), budget: totalBudget(budgets) })).toMatchObject({ kind: 'under', diff: 100000 })
    expect(budgetedSpent({ entries, budgets: undefined })).toBe(0)
  })

  it('totalBudget은 분류 예산의 합, 하나도 없으면 null', () => {
    expect(totalBudget({ food: 300, wage: 200 })).toBe(500)
    expect(totalBudget({})).toBeNull()
    expect(totalBudget(undefined)).toBeNull()
  })
})

describe('overFirst·overTotal — 예산을 넘은 분류', () => {
  const order = ['food', 'wage', 'fee']
  const entries = [out('2026-12-01', 'food', 600), out('2026-12-01', 'wage', 300), out('2026-12-02', 'fee', 90), out('2026-12-02', 'other', 40)]

  it('넘은 분류가 넘은 돈이 큰 순서로 앞에 오고, 나머지는 쓴 돈 순서 그대로다', () => {
    const rows = categoryRows({ entries, order, budgets: { food: 700, wage: 280, fee: 50, other: 100 } })
    expect(overFirst(rows).map((row) => row.id)).toEqual(['fee', 'wage', 'food', 'other'])
    expect(overTotal(rows)).toBe(60)
    expect(rows.map((row) => row.id)).toEqual(['food', 'wage', 'fee', 'other']) // 넘겨받은 배열은 그대로다
  })

  it('넘은 분류가 없거나 예산이 없으면 순서가 그대로이고 0원이다', () => {
    for (const budgets of [undefined, { food: 700, wage: 300, fee: 90, other: 100 }]) {
      const rows = categoryRows({ entries, order, budgets })
      expect(overFirst(rows)).toEqual(rows)
      expect(overTotal(rows)).toBe(0)
    }
  })
})

describe('answerOf — 제목이 말할 답', () => {
  const order = ['food', 'wage']
  const rows = (budgets?: Record<string, number>) => categoryRows({ entries: [out('2026-12-01', 'food', 600), out('2026-12-01', 'wage', 300)], order, budgets })

  it('넘은 분류가 있으면 그 분류들, 없으면 모두 예산 안, 예산이 없으면 가장 많이 쓴 분류, 쓴 돈이 없으면 empty', () => {
    expect(answerOf(rows({ food: 500, wage: 200 }))).toEqual({ kind: 'over', ids: ['food', 'wage'] })
    expect(answerOf(rows({ food: 700, wage: 300 }))).toEqual({ kind: 'within', ids: [] })
    expect(answerOf(rows())).toEqual({ kind: 'most', ids: ['food'] })
    expect(answerOf([])).toEqual({ kind: 'empty', ids: [] })
  })

  it('예산이 일부 분류에만 있으면 "모든 분류"라고 말하지 않는다', () => {
    expect(answerOf(rows({ food: 700 }))).toEqual({ kind: 'withinSome', ids: [] })
    // 기타 한 행에 예산 있는 분류와 없는 분류가 함께 접혀도 같다
    const folded = categoryRows({ entries: [out('2026-12-01', 'other', 100), out('2026-12-01', '선물', 100)], order, budgets: { other: 500 } })
    expect(answerOf(folded)).toEqual({ kind: 'withinSome', ids: [] })
  })

  it('기타로 접힌 분류가 가장 크면 그 분류를 말한다 — 접힌 행이 맨 뒤라고 둘째 분류를 "가장 많이"라고 하지 않는다', () => {
    const entries = [out('2026-12-01', 'food', 1000), out('2026-12-01', '선물', 90000), out('2026-12-01', '병원', 80000)]
    expect(answerOf(categoryRows({ entries, order }))).toEqual({ kind: 'most', ids: ['선물'] })
    // 접힌 것을 모두 더해야 큰 것은 한 분류가 아니다
    const small = [out('2026-12-01', 'food', 1000), out('2026-12-01', '선물', 900), out('2026-12-01', '병원', 800)]
    expect(answerOf(categoryRows({ entries: small, order }))).toEqual({ kind: 'most', ids: ['food'] })
  })

  it('돌려받은 돈만 있는 달은 가장 많이 쓴 분류가 없다', () => {
    expect(answerOf(categoryRows({ entries: [out('2026-12-01', 'food', -500)], order }))).toEqual({ kind: 'empty', ids: [] })
  })

  it('withParticle은 받침을 보고 조사를 고르고, 한글이 아니면 둘 다 적는다', () => {
    expect(withParticle({ word: '재료비', pair: ['이', '가'] })).toBe('재료비가')
    expect(withParticle({ word: '카페·간식', pair: ['과', '와'] })).toBe('카페·간식과')
    expect(withParticle({ word: 'OTT', pair: ['이', '가'] })).toBe('OTT이(가)')
  })
})

describe('달 옮기기', () => {
  it('1월 앞은 지난해 12월, 12월 뒤는 새해 1월', () => {
    expect(shiftMonth({ month: '2026-01', by: -1 })).toBe('2025-12')
    expect(shiftMonth({ month: '2025-12', by: 1 })).toBe('2026-01')
    expect(shiftMonth({ month: '2026-03', by: -15 })).toBe('2024-12')
  })

  it('이번 달 뒤는 없고, 첫 기록 달 앞도 없다', () => {
    expect(monthNav({ month: '2026-12', today: '2026-12-18', first: '2026-10-01' })).toEqual({ prev: '2026-11', next: null })
    expect(monthNav({ month: '2026-10', today: '2026-12-18', first: '2026-10-01' })).toEqual({ prev: null, next: '2026-11' })
    expect(monthNav({ month: '2026-12', today: '2027-01-02', first: '2026-10-01' }).next).toBe('2027-01')
    expect(monthNav({ month: '2026-12', today: '2026-12-18', first: null })).toEqual({ prev: null, next: null })
  })

  it('다른 해의 달이면 해를 함께 적는다', () => {
    expect(monthLabel({ month: '2026-12', today: '2026-12-18' })).toBe('12월')
    expect(monthLabel({ month: '2025-12', today: '2026-01-05' })).toBe('2025년 12월')
    expect(monthLabel({ month: '2026-12', today: '2026-12-18', locale: 'en-US' })).toBe('December')
  })
})

describe('지난달과 견주기', () => {
  const entries = [out('2026-11-03', 'food', 100), out('2026-11-18', 'food', 200), out('2026-11-25', 'food', 400), out('2026-12-02', 'food', 450), income('2026-12-03', 9000)]

  it('spentIn·earnedIn은 그달의 쓴 돈과 번 돈만 센다', () => {
    expect(spentIn({ entries, month: '2026-11' })).toBe(700)
    expect(spentIn({ entries, month: '2026-11', untilDay: 18 })).toBe(300)
    expect(earnedIn({ entries, month: '2026-12' })).toBe(9000)
    expect(earnedIn({ entries, month: '2026-11' })).toBe(0)
  })

  it('이번 달은 지난달의 같은 날까지와 견준다 — 달이 덜 지났는데 한 달 치와 견주면 늘 덜 쓴 것이 된다', () => {
    expect(compareLastMonth({ entries, month: '2026-12', today: '2026-12-18' })).toEqual({ kind: 'more', diff: 150, basis: 'sofar' })
  })

  it('지난 달은 한 달 전체끼리 견준다', () => {
    const more = [...entries, out('2026-10-05', 'food', 900)]
    expect(compareLastMonth({ entries: more, month: '2026-11', today: '2026-12-18' })).toEqual({ kind: 'less', diff: 200, basis: 'month' })
  })

  it('31일이면 짧은 지난달 전체와 견준다', () => {
    const days = [out('2026-02-28', 'food', 100), out('2026-03-01', 'food', 100)]
    expect(compareLastMonth({ entries: days, month: '2026-03', today: '2026-03-31' })).toEqual({ kind: 'same', diff: 0, basis: 'sofar' })
  })

  it('지난달 기록이 없거나, 지난달 중간에 쓰기 시작했으면 견주지 않는다', () => {
    expect(compareLastMonth({ entries, month: '2026-11', today: '2026-12-18' })).toBeNull()
    expect(compareLastMonth({ entries, month: '2026-12', today: '2026-12-18', startedOn: '2026-11-03' })).toBeNull()
    expect(compareLastMonth({ entries, month: '2026-12', today: '2026-12-18', startedOn: '2026-11-01' })).not.toBeNull()
  })
})

describe('날짜로 묶기', () => {
  const entries = [out('2026-12-17', 'food', 1), out('2026-12-19', 'food', 2), income('2026-12-17', 3), out('2026-12-18', 'food', 4)]

  it('새 날짜가 위로, 같은 날 안의 순서는 받은 그대로', () => {
    const days = groupByDay(entries)
    expect(days.map((day) => day.date)).toEqual(['2026-12-19', '2026-12-18', '2026-12-17'])
    expect(days[2].entries.map((entry) => entry.amount)).toEqual([1, 3])
    expect(groupByDay([])).toEqual([])
  })

  it('오늘·어제, 그 앞은 월·일·요일, 다른 해면 해까지', () => {
    const today = '2024-12-20'
    expect(dayLabel({ date: '2024-12-20', today })).toBe('오늘')
    expect(dayLabel({ date: '2024-12-19', today: '2024-12-20' })).toBe('어제')
    expect(dayLabel({ date: '2024-12-19', today: '2024-12-25' })).toBe('12월 19일 목요일')
    expect(dayLabel({ date: '2024-12-31', today: '2025-01-01' })).toBe('어제')
    expect(dayLabel({ date: '2024-12-30', today: '2025-01-01' })).toBe('2024년 12월 30일 월요일')
    expect(dayLabel({ date: '2024-12-19', today: '2024-12-25', locale: 'en-US', words: { today: 'Today', yesterday: 'Yesterday' } })).toBe('Thursday, December 19')
  })

  it('firstDays는 하루를 중간에서 자르지 않는다', () => {
    const days = groupByDay(entries)
    expect(firstDays({ days, count: 2 }).map((day) => day.date)).toEqual(['2026-12-19', '2026-12-18'])
    expect(firstDays({ days, count: 3 })).toHaveLength(3)
    expect(firstDays({ days, count: 0 })).toEqual([])
  })
})
