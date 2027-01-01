import { describe, expect, it } from 'vitest'
import { eventPhase, nextSlot, slotState } from '@skills/screen-kit/assets/eventPhase'

const at = (text: string) => new Date(`${text}+09:00`)
const show = { opens: at('2027-09-01T10:00'), starts: at('2027-10-16T11:30'), ends: at('2027-10-17T20:00') }

describe('eventPhase — 행사의 때는 날짜에서 나온다', () => {
  it('예고 · 파는 중 · 여는 중 · 끝남이 경계에서 바뀐다', () => {
    expect(eventPhase({ ...show, now: at('2027-09-01T09:59') })).toBe('soon')
    expect(eventPhase({ ...show, now: at('2027-09-01T10:00') })).toBe('selling')
    expect(eventPhase({ ...show, now: at('2027-10-16T11:29') })).toBe('selling')
    expect(eventPhase({ ...show, now: at('2027-10-16T11:30') })).toBe('running')
    expect(eventPhase({ ...show, now: at('2027-10-17T20:00') })).toBe('over')
  })

  it('매진은 파는 동안에만 따로 말한다 — 연 뒤에는 여는 중이 먼저다', () => {
    expect(eventPhase({ ...show, now: at('2027-10-01T00:00'), left: 0 })).toBe('soldout')
    expect(eventPhase({ ...show, now: at('2027-10-16T12:00'), left: 0 })).toBe('running')
    expect(eventPhase({ ...show, now: at('2027-08-01T00:00'), left: 0 })).toBe('soon')
  })

  it('여러 날이면 밤에는 여는 중이 아니라 쉬는 중이다', () => {
    const days = [
      { starts: show.starts, ends: at('2027-10-16T20:00') },
      { starts: at('2027-10-17T11:30'), ends: show.ends },
    ]
    expect(eventPhase({ ...show, days, now: at('2027-10-16T19:59') })).toBe('running')
    expect(eventPhase({ ...show, days, now: at('2027-10-16T20:00') })).toBe('between')
    expect(eventPhase({ ...show, days, now: at('2027-10-17T11:30') })).toBe('running')
    expect(eventPhase({ ...show, days, now: at('2027-10-17T20:00') })).toBe('over')
  })

  it('파는 날이 없으면(무료·현장) 예고 없이 열려 있다', () => {
    expect(eventPhase({ starts: show.starts, ends: show.ends, now: at('2027-01-01T00:00') })).toBe('selling')
  })
})

describe('slotState — 회차 하나의 상태', () => {
  const slot = { starts: at('2027-10-16T13:15'), ends: at('2027-10-16T14:30') }
  it('지난 회차 · 지금 · 매진 · 몇 자리 · 남음', () => {
    expect(slotState({ ...slot, now: at('2027-10-16T14:30'), left: 9 })).toBe('over')
    expect(slotState({ ...slot, now: at('2027-10-16T13:15'), left: 0 })).toBe('now')
    expect(slotState({ ...slot, now: at('2027-10-16T10:00'), left: 0 })).toBe('full')
    expect(slotState({ ...slot, now: at('2027-10-16T10:00'), left: 4, few: 4 })).toBe('few')
    expect(slotState({ ...slot, now: at('2027-10-16T10:00'), left: 5, few: 4 })).toBe('open')
  })

  it('자리 수가 없는 회차는 열려 있다', () => {
    expect(slotState({ ...slot, now: at('2027-10-16T10:00') })).toBe('open')
  })
})

describe('nextSlot — 아직 시작하지 않은 가장 이른 회차', () => {
  it('차례가 뒤섞여 있어도 찾고, 다 지났으면 없다', () => {
    const slots = ['17:00', '11:30', '13:15'].map((time) => ({ id: time, starts: at(`2027-10-16T${time}`) }))
    expect(nextSlot({ slots, now: at('2027-10-16T12:00') })?.id).toBe('13:15')
    expect(nextSlot({ slots, now: at('2027-10-16T17:00') })).toBeUndefined()
  })
})
