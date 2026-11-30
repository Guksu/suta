import { daysBetween, deadlineOf, dueGroup, overdueDays } from '@skills/screen-kit/assets/deadline'

/* 마감 칸과 작업 묶음의 날짜 판정 — 날짜만(시각 없이) 센다. 시간대에 따라 하루가 밀리지 않게 'YYYY-MM-DD'를 그대로 셈한다.
 * 목록 행의 닻은 지어낸 로고가 아니라 그 행의 실제 값(마감)이다 — 사용자 결정 2026-12-01 */

describe('daysBetween — 두 날짜 사이의 날 수', () => {
  it('같은 날 0, 뒤면 양수, 앞이면 음수', () => {
    expect(daysBetween({ from: '2026-11-30', to: '2026-11-30' })).toBe(0)
    expect(daysBetween({ from: '2026-11-30', to: '2026-12-02' })).toBe(2)
    expect(daysBetween({ from: '2026-11-30', to: '2026-11-27' })).toBe(-3)
  })

  it('달·해를 넘긴다, 윤년', () => {
    expect(daysBetween({ from: '2026-12-31', to: '2027-01-01' })).toBe(1)
    expect(daysBetween({ from: '2028-02-28', to: '2028-03-01' })).toBe(2)
  })

  it('시각이 붙은 값은 날짜 부분만 본다', () => {
    expect(daysBetween({ from: '2026-11-30T23:30:00+09:00', to: '2026-12-01T00:10:00+09:00' })).toBe(1)
  })
})

describe('deadlineOf — 마감 칸의 글자와 임박', () => {
  const today = '2026-11-30'

  it('3일 이하는 임박(빨강), 그보다 멀면 보통', () => {
    expect(deadlineOf({ due: '2026-12-02', today })).toEqual({ kind: 'soon', days: 2, label: 'D-2' })
    expect(deadlineOf({ due: '2026-12-03', today })).toEqual({ kind: 'soon', days: 3, label: 'D-3' })
    expect(deadlineOf({ due: '2026-12-04', today })).toEqual({ kind: 'normal', days: 4, label: 'D-4' })
  })

  it('오늘 마감은 D-day, 지난 마감은 마감', () => {
    expect(deadlineOf({ due: today, today })).toEqual({ kind: 'soon', days: 0, label: 'D-day' })
    expect(deadlineOf({ due: '2026-11-29', today })).toEqual({ kind: 'closed', days: -1, label: null })
  })

  it('마감이 없으면 상시', () => {
    expect(deadlineOf({ due: null, today })).toEqual({ kind: 'always', days: null, label: null })
  })

  it('임박 기준을 바꿀 수 있다', () => {
    expect(deadlineOf({ due: '2026-12-07', today, soon: 7 }).kind).toBe('soon')
  })
})

describe('작업 — 지난 날 수와 묶음', () => {
  const today = '2026-11-30' // 월요일

  it('지난 날 수 — 지나지 않았으면 0', () => {
    expect(overdueDays({ due: '2026-11-27', today })).toBe(3)
    expect(overdueDays({ due: today, today })).toBe(0)
    expect(overdueDays({ due: '2026-12-02', today })).toBe(0)
  })

  it('밀림·오늘·이번 주(일요일까지)·나중', () => {
    expect(dueGroup({ due: '2026-11-28', today })).toBe('overdue')
    expect(dueGroup({ due: today, today })).toBe('today')
    expect(dueGroup({ due: '2026-12-01', today })).toBe('week')
    expect(dueGroup({ due: '2026-12-06', today })).toBe('week') // 일요일
    expect(dueGroup({ due: '2026-12-07', today })).toBe('later') // 다음 주 월요일
    expect(dueGroup({ due: null, today })).toBe('later')
  })

  it('오늘이 일요일이면 이번 주는 오늘로 끝난다', () => {
    expect(dueGroup({ due: '2026-12-07', today: '2026-12-06' })).toBe('later')
  })
})
