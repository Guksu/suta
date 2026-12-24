/* screen-kit — 데스크톱 업무 도구(관리 표·작업 목록·거르기 있는 목록)의 순수 로직(의존성 0).
 *
 * 왜 있는가: 여러 행 고르기·정렬·쪽 넘김·고른 조건·메뉴 키가 화면 코드에 흩어지면 어긋난다 — 쪽을 넘긴 뒤 머리 체크가 "전체"로
 * 남거나, 거르기로 총수가 줄었는데 쪽 번호가 범위 밖이거나("30명 중 37–48"), 조건 개수가 지금 고른 조건을 무시한다.
 * 모양은 screen-kit-desk.css, React 연결은 ScreenKitDesk.tsx다. 순수 JS면 타입 표기만 벗긴다.
 *
 * - 고르기: 고른 id 배열(고른 순서). 머리 체크는 지금 쪽의 행만 보고 없음·일부·전체(일부는 aria-checked="mixed").
 * - 정렬: 다른 열 → 그 열의 첫 방향(날짜·금액은 내림차순이 기본), 같은 열 → 뒤집기. aria-sort는 정렬한 열에만.
 * - 쪽: "N명 중 from–to". 쪽 번호는 처음·끝 + 지금 쪽 둘레, 생략이 한 쪽만 가리면 그 번호를 보인다.
 * - 조건: 같은 묶음은 또는, 묶음 사이는 그리고. 선택지마다 개수는 같은 묶음의 조건을 빼고 센다(고르면 늘어나는 수).
 * - 메뉴 키: 위아래(끝에서 처음으로), Home·End, Enter·Space, 숫자 1~N 바로 고르기, Escape·Tab 닫기.
 * - 메뉴 자리: 아래가 모자라면 위로, 바라는 쪽 끝에 맞추면 화면 틀을 넘칠 때는 반대쪽 끝에 맞춘다. */

/* ---------------- 여러 행 고르기 ---------------- */

export type CheckState = 'none' | 'some' | 'all'

/** 하나를 켜고 끈다 — 고른 순서를 지킨다 */
export const toggleId = ({ selected, id }: { selected: readonly string[]; id: string }): string[] =>
  selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]

/** 머리 체크의 상태 — 지금 쪽의 행만 본다(다른 쪽에서 고른 행은 세지 않는다) */
export const pageCheckState = ({ selected, pageIds }: { selected: readonly string[]; pageIds: readonly string[] }): CheckState => {
  if (pageIds.length === 0) return 'none'
  const picked = pageIds.filter((id) => selected.includes(id)).length
  if (picked === 0) return 'none'
  return picked === pageIds.length ? 'all' : 'some'
}

/** 머리 체크를 눌렀을 때 — 전체면 이 쪽만 풀고, 아니면 이 쪽을 모두 고른다. 다른 쪽의 고름은 그대로 둔다 */
export const togglePage = ({ selected, pageIds }: { selected: readonly string[]; pageIds: readonly string[] }): string[] =>
  pageCheckState({ selected, pageIds }) === 'all'
    ? selected.filter((id) => !pageIds.includes(id))
    : [...selected, ...pageIds.filter((id) => !selected.includes(id))]

/* ---------------- 정렬 ---------------- */

export type SortDirection = 'ascending' | 'descending'
export type SortState = { key: string; direction: SortDirection } | null

/** 열 머리를 눌렀을 때의 다음 정렬. first는 그 열의 첫 방향(이름 오름차순, 날짜·금액 내림차순) */
export const nextSort = ({ sort, key, first = 'descending' }: { sort: SortState; key: string; first?: SortDirection }): SortState =>
  sort?.key === key ? { key, direction: sort.direction === 'ascending' ? 'descending' : 'ascending' } : { key, direction: first }

/** 열 머리(th)의 aria-sort — 정렬한 열에만 방향 */
export const ariaSortOf = ({ sort, key }: { sort: SortState; key: string }): SortDirection | 'none' =>
  sort?.key === key ? sort.direction : 'none'

/* ---------------- 쪽 넘김 ---------------- */

const whole = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0)

/** 보이는 범위 — "248명 중 1–12". 쪽 번호는 1~마지막 쪽으로 맞춘다(거르기로 총수가 줄면 마지막 쪽). 항목이 없으면 0–0 */
export const pageRange = ({ total, page, perPage }: { total: number; page: number; perPage: number }) => {
  const all = whole(total)
  const size = Math.max(1, whole(perPage))
  const pageCount = Math.max(1, Math.ceil(all / size))
  const current = Math.min(pageCount, Math.max(1, whole(page)))
  if (all === 0) return { from: 0, to: 0, page: 1, pageCount: 1 }
  return { from: (current - 1) * size + 1, to: Math.min(all, current * size), page: current, pageCount }
}

export type PagerItem = number | 'gap'

/** 쪽 번호 줄 — 7쪽 이하면 모두, 넘으면 처음·끝 + 지금 쪽 둘레(앞뒤 around쪽). 생략이 한 쪽만 가리게 되면 그 번호를 보인다 */
export const pagerItems = ({ page, pageCount, around = 1 }: { page: number; pageCount: number; around?: number }): PagerItem[] => {
  const last = Math.max(1, whole(pageCount))
  const current = Math.min(last, Math.max(1, whole(page)))
  if (last <= 7) return Array.from({ length: last }, (_, index) => index + 1)
  let start = Math.max(2, current - around)
  let end = Math.min(last - 1, current + around)
  // 앞쪽·뒤쪽 끝에서는 세 칸을 보인다(1 2 3 … 21)
  if (current <= 3) end = Math.max(end, 3)
  if (current >= last - 2) start = Math.min(start, last - 2)
  // 생략이 한 쪽만 가리면 생략 대신 그 번호
  if (start === 3) start = 2
  if (end === last - 2) end = last - 1
  const items: PagerItem[] = [1]
  if (start > 2) items.push('gap')
  for (let n = start; n <= end; n += 1) items.push(n)
  if (end < last - 1) items.push('gap')
  items.push(last)
  return items
}

/* ---------------- 고른 조건 ---------------- */

/** 묶음 id → 고른 값들 */
export type FilterSelection = Readonly<Record<string, readonly string[]>>
export type FilterGroup = { id: string; label: string; options: readonly { value: string; label: string }[] }

/** 조건 하나를 켜고 끈다. 묶음이 비면 지운다(고른 조건 수를 셀 때 빈 묶음이 남지 않게) */
export const toggleFilter = ({ selected, group, value }: { selected: FilterSelection; group: string; value: string }): Record<string, string[]> => {
  const next: Record<string, string[]> = Object.fromEntries(Object.entries(selected).map(([key, values]) => [key, [...values]]))
  const values = toggleId({ selected: next[group] ?? [], id: value })
  if (values.length === 0) delete next[group]
  else next[group] = values
  return next
}

/** 목록 위 고른 조건 칩 — 묶음 순서, 그 안은 선택지 순서. 목록에 없는 값은 칩으로 만들지 않는다 */
export const chosenFilters = ({ groups, selected }: { groups: readonly FilterGroup[]; selected: FilterSelection }) =>
  groups.flatMap((group) =>
    group.options.filter((option) => (selected[group.id] ?? []).includes(option.value)).map((option) => ({ group: group.id, value: option.value, label: option.label })),
  )

type FilterValues = Readonly<Record<string, string | readonly string[]>>

const valueList = (value: string | readonly string[] | undefined): readonly string[] => (value == null ? [] : typeof value === 'string' ? [value] : value)

/** 항목이 조건에 맞는가 — 같은 묶음은 하나라도(또는), 묶음 사이는 모두(그리고). except 묶음은 보지 않는다 */
export const matchesFilters = ({ selected, values, except }: { selected: FilterSelection; values: FilterValues; except?: string }) =>
  Object.entries(selected).every(([group, picked]) => group === except || picked.length === 0 || valueList(values[group]).some((value) => picked.includes(value)))

/** 선택지마다 개수 — 다른 묶음의 조건은 지키고 같은 묶음의 조건은 빼고 센다. "개발 64"는 개발을 고르면 보일 수다 */
export const countOptions = <T,>({
  items,
  valuesOf,
  selected,
  group,
  options,
}: {
  items: readonly T[]
  valuesOf: (item: T) => FilterValues
  selected: FilterSelection
  group: string
  options: readonly string[]
}): Record<string, number> => {
  const pool = items.map(valuesOf).filter((values) => matchesFilters({ selected, values, except: group }))
  return Object.fromEntries(options.map((option) => [option, pool.filter((values) => valueList(values[group]).includes(option)).length]))
}

/* ---------------- 메뉴 키 ---------------- */

export type MenuKeyAction = { type: 'move'; index: number } | { type: 'pick'; index: number } | { type: 'close' } | null

/** 열린 메뉴에서 누른 키 — 상태 메뉴는 숫자 1~N으로 바로 고른다(작업 도구의 관례) */
export const menuKeyAction = ({ key, index, count }: { key: string; index: number; count: number }): MenuKeyAction => {
  if (count <= 0) return key === 'Escape' || key === 'Tab' ? { type: 'close' } : null
  switch (key) {
    case 'ArrowDown':
      return { type: 'move', index: (index + 1) % count }
    case 'ArrowUp':
      return { type: 'move', index: (index - 1 + count) % count }
    case 'Home':
      return { type: 'move', index: 0 }
    case 'End':
      return { type: 'move', index: count - 1 }
    case 'Enter':
    case ' ':
      return { type: 'pick', index }
    case 'Escape':
    case 'Tab':
      return { type: 'close' }
    default: {
      if (!/^[1-9]$/.test(key)) return null
      const picked = Number(key) - 1
      return picked < count ? { type: 'pick', index: picked } : null
    }
  }
}

/* ---------------- 메뉴 자리 ---------------- */

type MenuPlacementInput = {
  /** 누른 버튼의 자리(getBoundingClientRect) */
  anchor: { left: number; right: number; bottom: number }
  menu: { width: number; height: number }
  /** 창과 화면 틀(.kit-screen) 중 더 좁은 쪽 */
  bounds: { left: number; right: number; bottom: number }
  /** 어느 끝에 맞추고 싶은가 — 행 메뉴는 'end', 칸 안의 값(역할)은 글자가 시작하는 'start' */
  prefer?: 'end' | 'start'
}

/** 열린 메뉴를 놓을 자리. 메뉴와 버튼 사이 4 + 끝 여유 4를 함께 본다 */
export const menuPlacement = ({ anchor, menu, bounds, prefer = 'end' }: MenuPlacementInput): { side: 'bottom' | 'top'; align: 'end' | 'start' } => {
  const needed = menu.height + 8
  const side = needed > bounds.bottom - anchor.bottom && anchor.bottom > needed ? 'top' : 'bottom'
  const overflowsStart = anchor.right - menu.width < Math.max(0, bounds.left)
  const overflowsEnd = anchor.left + menu.width > bounds.right
  if (prefer === 'start') return { side, align: overflowsEnd && !overflowsStart ? 'end' : 'start' }
  return { side, align: overflowsStart ? 'start' : 'end' }
}
