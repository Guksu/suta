import { describe, expect, it } from 'vitest'
import { addDays, axisAt, axisMonths, dayLoads, rhythmOf } from '@skills/screen-kit/assets/deskTable'

describe('rhythmOf — 보통 며칠마다 오는가, 지금 늦었는가', () => {
  it('사이의 가운데 값으로 다음 때를 잡는다. 한 번 크게 벌어진 때(방학)에 끌려가지 않는다', () => {
    const rhythm = rhythmOf({ dates: ['2026-07-01', '2026-07-15', '2026-09-20', '2026-10-04', '2026-10-18', '2026-11-01'], today: '2026-11-30' })
    expect(rhythm).toEqual({ usual: 14, last: '2026-11-01', gone: 29, next: '2026-11-15', late: 15 })
  })

  it('아직 때가 아니면 late는 0보다 작다 — 남은 날 수', () => {
    expect(rhythmOf({ dates: ['2026-11-01', '2026-11-29'], today: '2026-11-30' })).toMatchObject({ usual: 28, next: '2026-12-27', late: -27 })
  })

  it('두 번이 안 되면 다음 때를 지어내지 않는다', () => {
    expect(rhythmOf({ dates: ['2026-11-01'], today: '2026-11-30' })).toEqual({ usual: null, last: '2026-11-01', gone: 29, next: null, late: null })
    expect(rhythmOf({ dates: [], today: '2026-11-30' })).toEqual({ usual: null, last: null, gone: null, next: null, late: null })
  })

  it('순서가 섞여 들어와도 같다', () => {
    expect(rhythmOf({ dates: ['2026-11-15', '2026-11-01'], today: '2026-11-30' }).usual).toBe(14)
  })
})

describe('때의 자리 — 축 위의 비율', () => {
  it('처음은 0, 끝은 1. 밖으로 나가면 끝에 멈춘다', () => {
    const axis = { from: '2026-01-01', to: '2026-01-11' }
    expect(axisAt({ date: '2026-01-01', ...axis })).toBe(0)
    expect(axisAt({ date: '2026-01-06', ...axis })).toBe(0.5)
    expect(axisAt({ date: '2026-02-01', ...axis })).toBe(1)
    expect(axisAt({ date: '2025-12-01', ...axis })).toBe(0)
  })

  it('달의 첫날마다 눈금 하나 — 해가 바뀌어도 이어진다', () => {
    const months = axisMonths({ from: '2025-11-15', to: '2026-02-15' })
    expect(months.map((month) => month.month)).toEqual([12, 1, 2])
    expect(months[0].at).toBeCloseTo(16 / 92, 4)
  })

  it('addDays는 달과 해를 넘긴다', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('dayLoads — 날마다 찬 시간', () => {
  const items = [
    { id: 'a', day: '2026-11-30', minutes: 90 },
    { id: 'b', day: '2026-11-30', minutes: 60 },
    { id: 'c', day: '2026-12-01', minutes: 400 },
    { id: 'd', day: null, minutes: 30 },
  ]

  it('날마다 더하고 한도를 넘긴 만큼을 말한다', () => {
    expect(dayLoads({ items, days: ['2026-11-30', '2026-12-01', '2026-12-02'], limit: 360 })).toEqual([
      { day: '2026-11-30', minutes: 150, over: 0, free: 210, ids: ['a', 'b'] },
      { day: '2026-12-01', minutes: 400, over: 40, free: 0, ids: ['c'] },
      { day: '2026-12-02', minutes: 0, over: 0, free: 360, ids: [] },
    ])
  })
})
