/* screen-kit — 앱의 첫 덩어리(screen-kit-app-first.css)가 쓰는 판정(의존성 0, 화면을 건드리지 않는 순수 함수).
 * 무엇을 크게 펼치고 무엇을 칠할지는 여기서 하나로 정한다 — 화면마다 다시 정하면 펼친 것이나 칠한 것이 둘이 된다.
 * 순수 JS면 타입 표기만 벗긴다. 함께 옮길 파일: fitText.ts(bigEm이 글자 폭을 잰다) */
import { textEm } from './fitText'
import { listKindOf } from './productList'

/* ---------------- 큰 글자의 폭 — answer의 값, bands의 이름과 값 ----------------
 * CSS가 `폭 ÷ --kit-first-em`으로 크기를 정한다(가장 큰 값에서 멈춘다). 자릿수가 늘거나 이름이 길어도 줄이 바뀌거나 잘리지 않는다 */

const TRACKING = -0.02
/** 굵기 600의 숫자는 어림표(400 기준)보다 넓다 — Pretendard 600의 "3,420,000원"을 재면 5.58em, 어림은 5.48em */
const BOLD = 1.03

/** 글자 한 줄의 폭(em) — style={{ '--kit-first-em': bigEm(value) }}. 어림값이라 조금 넓게 잡혀 있다. 빈 글자는 1 */
export const bigEm = (text: string) => Math.max(1, Math.round(textEm({ text, tracking: TRACKING }) * BOLD * 100) / 100)

/* ---------------- now — 정해진 때에 할 일이 하루 여러 번 ---------------- */

/** done 끝냄(한 줄) · missed 놓침(한 줄) · now 지금(펼친 하나) · next 다음(한 줄) */
export type TimeState = 'done' | 'missed' | 'now' | 'next'

/** 때가 되기 이만큼 전부터 지금으로 친다(분) */
export const TIME_LEAD = 30

/** 하루의 때를 나눈다. at과 now는 자정부터 센 분. 펼치는 것은 늘 하나이고, 다 끝냈으면 없다.
 * 때가 된 것이 여럿 남았으면 가장 늦은 것이 지금이고 앞의 것은 놓친 것이다. 때가 된 것이 없으면 다음 하나를 펼쳐 둔다 */
export const timeStates = ({ times, now, lead = TIME_LEAD }: { times: readonly { at: number; done: boolean }[]; now: number; lead?: number }): TimeState[] => {
  const left = times.map(({ at, done }, index) => ({ at, done, index })).filter(({ done }) => !done).sort((a, b) => a.at - b.at)
  const due = left.filter(({ at }) => at - lead <= now)
  const open = due.at(-1) ?? left[0]
  const missed = new Set(due.slice(0, -1).map(({ index }) => index))
  return times.map(({ done }, index) => {
    if (done) return 'done'
    if (index === open?.index) return 'now'
    return missed.has(index) ? 'missed' : 'next'
  })
}

/** 끝내기를 누른 뒤 초점이 갈 자리 — 누른 버튼은 접히며 사라진다. 새로 펼친 때의 자리, 다 끝났으면 -1(쉬는 글), 그대로면 null */
export const openedAfter = ({ before, after }: { before: readonly TimeState[]; after: readonly TimeState[] }): number | null => {
  const from = before.indexOf('now')
  const to = after.indexOf('now')
  return from === to ? null : to
}

type TimePlace = { row: { top: number }; when: { left: number; top: number; /** 글자 크기(px) */ size: number } }

const near = (value: number) => (Number.isFinite(value) ? Math.round(value * 100) / 100 + 0 : 0)

/** 끝내기를 누르기 전과 뒤의 자리로 움직일 거리를 낸다 — 줄은 slide만큼 밀리고, 제목은 줄 안에서 dx·dy만큼 옮기며 scale에서 1로 바뀐다.
 * CSS가 이 값에서 제자리까지 transform으로만 움직인다(크기·높이를 전이하지 않는다) */
export const moveOf = ({ from, to }: { from: TimePlace; to: TimePlace }) => {
  const slide = near(from.row.top - to.row.top)
  const scale = from.when.size / to.when.size
  return {
    slide,
    dx: near(from.when.left - to.when.left),
    dy: near(from.when.top - from.row.top - (to.when.top - to.row.top)),
    scale: Number.isFinite(scale) && scale > 0 ? near(scale) : 1,
  }
}

/* ---------------- bands — 지금 값으로 견준다 ---------------- */

const hasValue = (value: number | null) => value !== null && Number.isFinite(value)

/** 값이 좋은 것부터 늘어놓고, 칠할 띠(first) 하나를 정한다. 값이 같으면 받은 순서, 값이 없는 것(운행 끝)은 맨 뒤 */
export const orderBands = <T extends { value: number | null }>({ bands, better = 'low' }: { bands: readonly T[]; better?: 'low' | 'high' }) => {
  const sign = better === 'low' ? 1 : -1
  const live = bands.filter(({ value }) => hasValue(value)).sort((a, b) => ((a.value as number) - (b.value as number)) * sign)
  const ended = bands.filter(({ value }) => !hasValue(value))
  return [...live, ...ended].map((band, index) => ({ band, first: index === 0 && live.length > 0 }))
}

/** 띠로 세울 것(값이 있는 것 — 좋은 순서)과 얇은 줄로 모을 것(운행 끝·준비 중 — 받은 순서)으로 나눈다. live가 비면 모두 끝난 때다 */
export const bandGroups = <T extends { value: number | null }>({ bands, better }: { bands: readonly T[]; better?: 'low' | 'high' }): { live: T[]; ended: T[] } => {
  const ordered = orderBands({ bands, better }).map(({ band }) => band)
  return { live: ordered.filter(({ value }) => hasValue(value)), ended: ordered.filter(({ value }) => !hasValue(value)) }
}

/* ---------------- shelf — 고를 것이 여섯 안팎 ---------------- */

/** 이보다 많으면 크기를 달리해 한 화면에 둘 수 없다 — 두 열 격자(.kit-grid)로 */
export const SHELF_MAX = 6

/** shelf 이 부품 · grid 사진 격자(.kit-grid) · rows 행 목록(.kit-list — 사진이 모자란다) · none 팔 것이 없다 */
export type ShelfKind = 'shelf' | 'grid' | 'rows' | 'none'

/** 큰 자리에 세울 하나를 고른다 — 받은 순서에서 팔 수 있고 사진(통사진 scene이나 누끼 photo)이 있는 첫 항목. 나머지는 받은 순서 그대로 */
export const shelfPlan = <T extends { soldOut?: boolean; photo?: unknown; scene?: unknown }>({ items }: { items: readonly T[] }): { kind: ShelfKind; lead: T | null; rest: T[] } => {
  if (items.length === 0) return { kind: 'none', lead: null, rest: [] }
  // 다 팔린 자리는 비우니 사진이 없어도 모자란 것이 아니다
  const photos = listKindOf({ items, hasPhoto: ({ soldOut, photo, scene }) => Boolean(soldOut || photo || scene) })
  const kind: ShelfKind = photos === 'rows' ? 'rows' : items.length > SHELF_MAX ? 'grid' : 'shelf'
  const lead = items.find(({ soldOut, photo, scene }) => !soldOut && Boolean(scene || photo)) ?? null
  return { kind, lead, rest: items.filter((item) => item !== lead) }
}

/** 나머지 칸이 여섯 칸 바닥에서 차지하는 칸 수 — 다섯이면 중간 둘(3칸씩) 다음에 작은 셋(2칸씩)이라 아래로 갈수록 작아진다.
 * 셋씩 나누고 남은 둘을 아래에 두면 마지막 줄이 비고 선반이 끊긴다 */
export const shelfSpans = (count: number): number[] => {
  if (count === 1) return [6]
  const wide = count % 3 === 0 ? 0 : count === 4 ? 4 : 2
  return Array.from({ length: count }, (_, index) => (index < wide ? 3 : 2))
}

/* ---------------- slots — 정해진 개수를 없애거나 채운다 ---------------- */

/** 판의 칸을 실물의 줄대로 나눈다. index는 판 전체에서의 자리다(누름·이름이 쓴다) */
export const slotRows = <T,>({ slots, perRow }: { slots: readonly T[]; perRow: number }): { index: number; slot: T }[][] => {
  const size = Number.isFinite(perRow) ? Math.max(1, Math.floor(perRow)) : 1
  const rows: { index: number; slot: T }[][] = []
  slots.forEach((slot, index) => {
    if (index % size === 0) rows.push([])
    rows[rows.length - 1].push({ index, slot })
  })
  return rows
}

/** 누른 칸 하나를 뒤집는다 — 다시 누르면 돌아온다 */
export const toggleSlot = ({ slots, index }: { slots: readonly boolean[]; index: number }) => slots.map((full, i) => (i === index ? !full : full))

/** 빈 칸의 수 — 채우는 판에서는 남은 수, 없애는 판에서는 쓴 수 */
export const slotsLeft = (slots: readonly boolean[]) => slots.filter((full) => !full).length

/* ---------------- status·map ---------------- */

/** 3px 진행 선의 길이(0~1) */
export const ratioOf = ({ done, total }: { done: number; total: number }) => {
  const ratio = done / total
  return total > 0 && Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0
}

/** 시트에 띄울 핀 — 고른 것, 없으면 쓸 수 있는 첫 핀, 그것도 없으면 첫 핀. 거르기로 고른 핀이 사라져도 시트가 비지 않는다 */
export const pickedPin = <T extends { id: string; off?: boolean }>({ pins, picked }: { pins: readonly T[]; picked: string | null }): T | null =>
  pins.find(({ id }) => id === picked) ?? pins.find(({ off }) => !off) ?? pins[0] ?? null

/** 핀이 이 거리(px) 안에 있으면 겹쳐 읽히지 않는다 — 핀 하나의 폭 */
export const PIN_GAP = 48

export type PinGroup = { ids: string[]; x: number; y: number }

/** 겹치는 핀을 "3곳"으로 묶는다. x·y는 지도의 %, width·height는 지도의 px(모르면 0 — 묶지 않는다).
 * 고른 핀은 묶이지 않는다 — 시트에 뜬 자리가 지도에서 사라지면 안 된다 */
export const groupPins = ({ pins, width, height, picked = null, gap = PIN_GAP }: { pins: readonly { id: string; x: number; y: number }[]; width: number; height: number; picked?: string | null; gap?: number }): PinGroup[] => {
  const groups: { members: { id: string; x: number; y: number }[]; alone: boolean }[] = []
  for (const pin of pins) {
    const alone = pin.id === picked || !(width > 0 && height > 0)
    const home = alone ? undefined : groups.find((group) => !group.alone && Math.hypot(((group.members[0].x - pin.x) / 100) * width, ((group.members[0].y - pin.y) / 100) * height) < gap)
    if (home) home.members.push(pin)
    else groups.push({ members: [pin], alone })
  }
  const middle = (values: number[]) => near(values.reduce((sum, value) => sum + value, 0) / values.length)
  return groups.map(({ members }) => ({ ids: members.map(({ id }) => id), x: middle(members.map(({ x }) => x)), y: middle(members.map(({ y }) => y)) }))
}

/** 손잡이를 이만큼(px) 끌어야 끈 것이다 — 그보다 짧으면 누른 것이라 뒤집는다 */
const SHEET_PULL = 24

/** 시트 손잡이를 놓았을 때 펼칠지 — dy는 아래로 끈 거리(위로 끌면 음수) */
export const sheetOpen = ({ open, dy }: { open: boolean; dy: number }) => (Math.abs(dy) < SHEET_PULL ? !open : dy < 0)
