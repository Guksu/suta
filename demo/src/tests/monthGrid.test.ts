import { addDays, addMonths, calendarDay, dayParts, monthDays, monthGrid, monthOf, moveDay, shiftMonth, tabStopDay } from '@skills/screen-kit/assets/monthGrid'

/* 한 달 달력의 판정 — 날짜는 'YYYY-MM-DD' 글자로만 다룬다. Date의 시각으로 세면 시간대·서머타임에 따라 하루가 밀린다 */

const ZONES = ['Asia/Seoul', 'UTC', 'America/Los_Angeles', 'Pacific/Kiritimati', 'America/Sao_Paulo']
const originalZone = process.env.TZ

/** 같은 확인을 여러 시간대에서 되풀이한다 */
const inEveryZone = (check: () => void) => {
  for (const zone of ZONES) {
    process.env.TZ = zone
    check()
  }
}

afterEach(() => {
  if (originalZone === undefined) delete process.env.TZ
  else process.env.TZ = originalZone
})

describe('dayParts — 날짜 글자를 그대로 나눠 읽는다', () => {
  it('년·월·일·요일, 어느 시간대에서나 같다', () => {
    inEveryZone(() => {
      expect(dayParts('2027-01-09')).toEqual({ year: 2027, month: 1, day: 9, weekday: 6 })
      expect(dayParts('2026-12-31')).toEqual({ year: 2026, month: 12, day: 31, weekday: 4 })
      expect(dayParts('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29, weekday: 2 })
    })
  })
})

describe('calendarDay — 지금을 가게 시간대의 날짜로', () => {
  it('손님의 시계가 아니라 가게의 달력 날짜다', () => {
    // 서울의 12월 27일 00:30은 UTC로 아직 26일이다
    const at = new Date('2026-12-26T15:30:00Z')
    inEveryZone(() => {
      expect(calendarDay({ at, timeZone: 'Asia/Seoul' })).toBe('2026-12-27')
      expect(calendarDay({ at, timeZone: 'UTC' })).toBe('2026-12-26')
    })
  })
})

describe('addDays · addMonths · shiftMonth', () => {
  it('달과 해를 넘긴다', () => {
    inEveryZone(() => {
      expect(addDays({ date: '2026-12-31', days: 1 })).toBe('2027-01-01')
      expect(addDays({ date: '2027-03-01', days: -1 })).toBe('2027-02-28')
      expect(addDays({ date: '2026-11-01', days: 1 })).toBe('2026-11-02') // 서머타임이 끝나는 날
    })
  })

  it('없는 날짜는 그 달의 마지막 날로', () => {
    expect(addMonths({ date: '2027-01-31', months: 1 })).toBe('2027-02-28')
    expect(addMonths({ date: '2028-01-31', months: 1 })).toBe('2028-02-29')
    expect(addMonths({ date: '2027-01-15', months: -1 })).toBe('2026-12-15')
    expect(addMonths({ date: '2028-02-29', months: 12 })).toBe('2029-02-28')
  })

  it('달만 옮긴다', () => {
    expect(shiftMonth({ month: '2026-12', by: 1 })).toBe('2027-01')
    expect(shiftMonth({ month: '2027-01', by: -1 })).toBe('2026-12')
    expect(shiftMonth({ month: '2027-01', by: 24 })).toBe('2029-01')
    expect(monthOf('2027-01-09')).toBe('2027-01')
  })
})

describe('monthGrid — 여섯 줄 넘지 않는 한 달', () => {
  it('일요일부터, 앞뒤 빈칸은 null이고 다른 달의 날을 섞지 않는다', () => {
    const weeks = monthGrid({ month: '2027-01' })
    expect(weeks).toHaveLength(6)
    expect(weeks.every((week) => week.length === 7)).toBe(true)
    expect(weeks[0].slice(0, 5)).toEqual([null, null, null, null, null])
    expect(weeks[0][5]).toMatchObject({ date: '2027-01-01', day: 1, weekday: 5 })
    expect(weeks[5][0]).toMatchObject({ date: '2027-01-31', day: 31, weekday: 0 })
    expect(weeks[5].slice(1)).toEqual([null, null, null, null, null, null])
  })

  it('월요일부터 시작할 수 있다', () => {
    const weeks = monthGrid({ month: '2027-01', weekStart: 1 })
    expect(weeks).toHaveLength(5)
    expect(weeks[0][4]).toMatchObject({ date: '2027-01-01' })
    expect(weeks[4][6]).toMatchObject({ date: '2027-01-31', weekday: 0 })
  })

  it('네 줄로 끝나는 달과 윤년', () => {
    expect(monthGrid({ month: '2026-02' })).toHaveLength(4)
    expect(monthDays({ month: '2028-02' })).toHaveLength(29)
  })
})

describe('monthDays — 하루의 상태', () => {
  const rules = {
    min: '2026-12-26',
    max: '2027-02-28',
    isClosed: (day: { weekday: number; date: string }) => day.weekday === 0 || day.date === '2027-01-01',
    isFull: (day: { date: string }) => ['2026-12-20', '2026-12-31', '2027-01-03', '2027-01-16'].includes(day.date),
  }
  const stateOf = (date: string) => monthDays({ month: monthOf(date), ...rules }).find((day) => day.date === date)?.state

  it('지난 날·쉬는 날·찬 날·고를 수 있는 날', () => {
    expect(stateOf('2026-12-25')).toBe('past')
    expect(stateOf('2026-12-26')).toBe('open')
    expect(stateOf('2027-01-01')).toBe('closed')
    expect(stateOf('2027-01-10')).toBe('closed')
    expect(stateOf('2027-01-16')).toBe('full')
    expect(stateOf('2027-01-09')).toBe('open')
  })

  it('겹치면 더 앞선 까닭 하나 — 지난 날 > 쉬는 날 > 찬 날', () => {
    expect(stateOf('2026-12-20')).toBe('past') // 지났고, 일요일이고, 찼다
    expect(stateOf('2027-01-03')).toBe('closed') // 일요일이고, 찼다
  })

  it('예약을 받지 않는 먼 날은 beyond다', () => {
    expect(monthDays({ month: '2027-03', ...rules })[0].state).toBe('beyond')
    expect(stateOf('2027-02-27')).toBe('open')
  })

  it('규칙이 없으면 모두 고를 수 있다', () => {
    expect(monthDays({ month: '2027-01' }).every((day) => day.state === 'open')).toBe(true)
  })
})

describe('moveDay — 방향키·Home/End·PageUp/Down', () => {
  const from = (key: string, more = {}) => moveDay({ date: '2027-01-13', key, ...more }) // 수요일

  it('좌우는 하루, 위아래는 한 주', () => {
    expect(from('ArrowLeft')).toBe('2027-01-12')
    expect(from('ArrowRight')).toBe('2027-01-14')
    expect(from('ArrowUp')).toBe('2027-01-06')
    expect(from('ArrowDown')).toBe('2027-01-20')
  })

  it('오른쪽에서 왼쪽으로 쓰는 화면은 좌우가 뒤집힌다', () => {
    expect(from('ArrowLeft', { rtl: true })).toBe('2027-01-14')
    expect(from('ArrowRight', { rtl: true })).toBe('2027-01-12')
  })

  it('Home·End는 그 주의 처음과 끝 — 주의 시작 요일을 따른다', () => {
    expect(from('Home')).toBe('2027-01-10')
    expect(from('End')).toBe('2027-01-16')
    expect(from('Home', { weekStart: 1 })).toBe('2027-01-11')
    expect(from('End', { weekStart: 1 })).toBe('2027-01-17')
    expect(moveDay({ date: '2027-01-10', key: 'Home' })).toBe('2027-01-10')
  })

  it('PageUp·PageDown은 달, Shift와 함께면 해', () => {
    expect(from('PageUp')).toBe('2026-12-13')
    expect(from('PageDown')).toBe('2027-02-13')
    expect(from('PageDown', { shift: true })).toBe('2028-01-13')
    expect(moveDay({ date: '2027-03-31', key: 'PageUp' })).toBe('2027-02-28')
  })

  it('달을 넘어 옮겨 간다', () => {
    expect(moveDay({ date: '2027-01-30', key: 'ArrowDown' })).toBe('2027-02-06')
    expect(moveDay({ date: '2027-01-01', key: 'ArrowLeft' })).toBe('2026-12-31')
  })

  it('예약을 받는 처음과 끝 날에서 멈춘다', () => {
    const bounds = { min: '2026-12-26', max: '2027-02-28' }
    expect(moveDay({ date: '2026-12-26', key: 'ArrowLeft', ...bounds })).toBe('2026-12-26')
    expect(moveDay({ date: '2027-01-05', key: 'PageUp', ...bounds })).toBe('2026-12-26')
    expect(moveDay({ date: '2027-02-25', key: 'ArrowDown', ...bounds })).toBe('2027-02-28')
  })

  it('달력이 쓰지 않는 키는 null — 브라우저의 기본 동작을 막지 않는다', () => {
    expect(from('Enter')).toBeNull()
    expect(from('Tab')).toBeNull()
    expect(from('a')).toBeNull()
  })
})

describe('tabStopDay — Tab으로 들어올 때 서는 날 하나', () => {
  const bounds = { min: '2026-12-26', max: '2027-02-28' }

  it('보이는 달에 고른 날이 있으면 그 날', () => {
    expect(tabStopDay({ month: '2027-01', selected: '2027-01-09', ...bounds })).toBe('2027-01-09')
  })

  it('방향키로 옮긴 날이 고른 날보다 먼저다', () => {
    expect(tabStopDay({ month: '2027-01', selected: '2027-01-09', focused: '2027-01-12', ...bounds })).toBe('2027-01-12')
  })

  it('보이는 달에 둘 다 없으면 그 달에서 예약을 받는 첫날', () => {
    expect(tabStopDay({ month: '2027-02', selected: '2027-01-09', focused: '2027-01-12', ...bounds })).toBe('2027-02-01')
    expect(tabStopDay({ month: '2026-12', selected: null, ...bounds })).toBe('2026-12-26')
  })
})
