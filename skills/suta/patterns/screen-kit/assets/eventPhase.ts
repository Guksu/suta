/* 행사 사이트의 때 — 화면의 말(표 사기 · 지금 여는 중 · 내년에 만나요)을 손으로 바꾸지 않고 날짜에서 셈한다.
 * 끝난 행사가 계속 표를 파는 쪽이 이 일에서 가장 흔한 고장이다. 의존성 없음. */

export type EventPhase = 'soon' | 'selling' | 'soldout' | 'running' | 'between' | 'over'

type EventPhaseInput = {
  now: Date
  /** 표를 여는 때. 없으면 늘 열려 있다(무료·현장) */
  opens?: Date
  starts: Date
  ends: Date
  /** 날마다 여닫는 때. 주면 밤이나 쉬는 날은 'between'이다 — 첫날 밤에 "지금 여는 중"이라고 하지 않는다 */
  days?: { starts: Date; ends: Date }[]
  /** 모든 회차를 더한 남은 자리. 없으면 매진을 말하지 않는다 */
  left?: number
}

export const eventPhase = ({ now, opens, starts, ends, days, left }: EventPhaseInput): EventPhase => {
  if (now >= ends) return 'over'
  if (now >= starts) return !days || days.some((day) => now >= day.starts && now < day.ends) ? 'running' : 'between'
  if (opens && now < opens) return 'soon'
  return left === 0 ? 'soldout' : 'selling'
}

export type SlotState = 'over' | 'now' | 'full' | 'few' | 'open'

type SlotStateInput = {
  now: Date
  starts: Date
  ends: Date
  left?: number
  /** 이 수 이하로 남으면 수를 눈에 띄게 적는다 */
  few?: number
}

export const slotState = ({ now, starts, ends, left, few = 4 }: SlotStateInput): SlotState => {
  if (now >= ends) return 'over'
  if (now >= starts) return 'now'
  if (left === undefined) return 'open'
  if (left <= 0) return 'full'
  return left <= few ? 'few' : 'open'
}

/** 아직 시작하지 않은 가장 이른 회차 */
export const nextSlot = <Slot extends { starts: Date }>({ slots, now }: { slots: Slot[]; now: Date }): Slot | undefined =>
  slots.filter(({ starts }) => starts > now).sort((a, b) => a.starts.getTime() - b.starts.getTime())[0]
