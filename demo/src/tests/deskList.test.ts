import {
  ariaSortOf,
  chosenFilters,
  countOptions,
  matchesFilters,
  menuKeyAction,
  menuPlacement,
  nextSort,
  pageCheckState,
  pageRange,
  pagerItems,
  toggleFilter,
  toggleId,
  togglePage,
} from '@skills/screen-kit/assets/deskList'

/* 데스크톱 업무 도구(관리 표·작업 목록·거르기 있는 목록)의 순수 로직 — 여러 행 고르기, 정렬, 쪽 넘김, 고른 조건, 메뉴 키.
 * 화면 코드에 흩어지면 "쪽을 넘긴 뒤 머리 체크가 전체로 보인다"·"마지막 쪽의 범위가 총수를 넘는다" 같은 어긋남이 생긴다. */

describe('여러 행 고르기', () => {
  it('하나를 켜고 끈다 — 고른 순서를 지킨다', () => {
    expect(toggleId({ selected: [], id: 'a' })).toEqual(['a'])
    expect(toggleId({ selected: ['a', 'b'], id: 'c' })).toEqual(['a', 'b', 'c'])
    expect(toggleId({ selected: ['a', 'b', 'c'], id: 'b' })).toEqual(['a', 'c'])
  })

  it('머리 체크의 상태는 지금 쪽의 행만 본다 — 없음·일부·전체', () => {
    const pageIds = ['a', 'b', 'c']
    expect(pageCheckState({ selected: [], pageIds })).toBe('none')
    expect(pageCheckState({ selected: ['b'], pageIds })).toBe('some')
    expect(pageCheckState({ selected: ['a', 'b', 'c'], pageIds })).toBe('all')
    // 다른 쪽에서 고른 행은 이 쪽의 머리 체크에 영향을 주지 않는다
    expect(pageCheckState({ selected: ['x', 'y'], pageIds })).toBe('none')
    expect(pageCheckState({ selected: ['x', 'a', 'b', 'c'], pageIds })).toBe('all')
  })

  it('빈 쪽은 없음이다', () => {
    expect(pageCheckState({ selected: ['a'], pageIds: [] })).toBe('none')
  })

  it('머리 체크를 누르면 — 전체면 이 쪽만 풀고, 아니면 이 쪽을 모두 고른다(다른 쪽 고름은 그대로)', () => {
    expect(togglePage({ selected: ['x', 'b'], pageIds: ['a', 'b', 'c'] })).toEqual(['x', 'b', 'a', 'c'])
    expect(togglePage({ selected: ['x', 'a', 'b', 'c'], pageIds: ['a', 'b', 'c'] })).toEqual(['x'])
    expect(togglePage({ selected: [], pageIds: [] })).toEqual([])
  })
})

describe('정렬', () => {
  it('다른 열을 누르면 그 열의 첫 방향(기본 내림차순), 같은 열을 다시 누르면 뒤집는다', () => {
    expect(nextSort({ sort: null, key: 'date' })).toEqual({ key: 'date', direction: 'descending' })
    expect(nextSort({ sort: { key: 'date', direction: 'descending' }, key: 'date' })).toEqual({ key: 'date', direction: 'ascending' })
    expect(nextSort({ sort: { key: 'date', direction: 'ascending' }, key: 'date' })).toEqual({ key: 'date', direction: 'descending' })
    expect(nextSort({ sort: { key: 'date', direction: 'ascending' }, key: 'name', first: 'ascending' })).toEqual({ key: 'name', direction: 'ascending' })
  })

  it('aria-sort는 정렬한 열에만 방향, 나머지는 none', () => {
    const sort = { key: 'amount', direction: 'ascending' } as const
    expect(ariaSortOf({ sort, key: 'amount' })).toBe('ascending')
    expect(ariaSortOf({ sort, key: 'date' })).toBe('none')
    expect(ariaSortOf({ sort: null, key: 'date' })).toBe('none')
  })
})

describe('쪽 넘김 범위 — "30명 중 13–24"', () => {
  it('보이는 범위와 쪽 수', () => {
    expect(pageRange({ total: 248, page: 1, perPage: 12 })).toEqual({ from: 1, to: 12, page: 1, pageCount: 21 })
    expect(pageRange({ total: 248, page: 21, perPage: 12 })).toEqual({ from: 241, to: 248, page: 21, pageCount: 21 })
  })

  it('쪽 번호를 범위 안으로 맞춘다 — 거르기로 총수가 줄면 마지막 쪽으로', () => {
    expect(pageRange({ total: 30, page: 9, perPage: 12 })).toEqual({ from: 25, to: 30, page: 3, pageCount: 3 })
    expect(pageRange({ total: 30, page: 0, perPage: 12 })).toEqual({ from: 1, to: 12, page: 1, pageCount: 3 })
  })

  it('항목이 없으면 0–0, 쪽은 1', () => {
    expect(pageRange({ total: 0, page: 3, perPage: 12 })).toEqual({ from: 0, to: 0, page: 1, pageCount: 1 })
  })

  it('잘못된 수는 범위 안으로(음수·소수·0 쪽 크기)', () => {
    expect(pageRange({ total: -5, page: 1, perPage: 12 })).toEqual({ from: 0, to: 0, page: 1, pageCount: 1 })
    expect(pageRange({ total: 10.7, page: 1.9, perPage: 0 })).toEqual({ from: 1, to: 1, page: 1, pageCount: 10 })
  })
})

describe('쪽 번호 줄 — 처음·끝 + 지금 쪽 둘레, 사이는 생략', () => {
  it('7쪽 이하면 모두', () => {
    expect(pagerItems({ page: 1, pageCount: 1 })).toEqual([1])
    expect(pagerItems({ page: 3, pageCount: 7 })).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('앞쪽 — 1 2 3 … 21', () => {
    expect(pagerItems({ page: 1, pageCount: 21 })).toEqual([1, 2, 3, 'gap', 21])
    expect(pagerItems({ page: 2, pageCount: 21 })).toEqual([1, 2, 3, 'gap', 21])
    expect(pagerItems({ page: 3, pageCount: 21 })).toEqual([1, 2, 3, 4, 'gap', 21])
  })

  it('가운데 — 1 … 9 10 11 … 21', () => {
    expect(pagerItems({ page: 10, pageCount: 21 })).toEqual([1, 'gap', 9, 10, 11, 'gap', 21])
  })

  it('생략이 한 쪽만 가리게 되면 그 번호를 보인다', () => {
    expect(pagerItems({ page: 4, pageCount: 21 })).toEqual([1, 2, 3, 4, 5, 'gap', 21])
    expect(pagerItems({ page: 18, pageCount: 21 })).toEqual([1, 'gap', 17, 18, 19, 20, 21])
  })

  it('뒤쪽 — 1 … 19 20 21', () => {
    expect(pagerItems({ page: 21, pageCount: 21 })).toEqual([1, 'gap', 19, 20, 21])
    expect(pagerItems({ page: 20, pageCount: 21 })).toEqual([1, 'gap', 19, 20, 21])
  })
})

describe('고른 조건 — 같은 묶음은 또는, 묶음 사이는 그리고', () => {
  const groups = [
    { id: 'role', label: '직군', options: [{ value: 'kitchen', label: '주방' }, { value: 'hall', label: '홀' }] },
    { id: 'area', label: '지역', options: [{ value: 'seoul', label: '서울' }, { value: 'gyeonggi', label: '경기' }] },
  ]

  it('켜고 끄고, 묶음이 비면 지운다', () => {
    expect(toggleFilter({ selected: {}, group: 'role', value: 'kitchen' })).toEqual({ role: ['kitchen'] })
    expect(toggleFilter({ selected: { role: ['kitchen'] }, group: 'role', value: 'hall' })).toEqual({ role: ['kitchen', 'hall'] })
    expect(toggleFilter({ selected: { role: ['kitchen'], area: ['seoul'] }, group: 'role', value: 'kitchen' })).toEqual({ area: ['seoul'] })
  })

  it('고른 조건 칩은 묶음·선택지 순서대로, 이름과 함께', () => {
    expect(chosenFilters({ groups, selected: { area: ['seoul'], role: ['hall', 'kitchen'] } })).toEqual([
      { group: 'role', value: 'kitchen', label: '주방' },
      { group: 'role', value: 'hall', label: '홀' },
      { group: 'area', value: 'seoul', label: '서울' },
    ])
    // 목록에 없는 값은 칩으로 만들지 않는다
    expect(chosenFilters({ groups, selected: { role: ['ghost'] } })).toEqual([])
  })

  it('항목이 조건에 맞는가', () => {
    const item = { role: 'kitchen', area: 'seoul' }
    expect(matchesFilters({ selected: {}, values: item })).toBe(true)
    expect(matchesFilters({ selected: { role: ['kitchen', 'hall'] }, values: item })).toBe(true)
    expect(matchesFilters({ selected: { role: ['hall'] }, values: item })).toBe(false)
    expect(matchesFilters({ selected: { role: ['kitchen'], area: ['gyeonggi'] }, values: item })).toBe(false)
    // 값이 여럿인 항목(지역 둘)은 하나라도 맞으면
    expect(matchesFilters({ selected: { area: ['gyeonggi'] }, values: { area: ['seoul', 'gyeonggi'] } })).toBe(true)
  })

  it('선택지마다 개수 — 다른 묶음의 조건은 지키고 같은 묶음의 조건은 빼고 센다', () => {
    const items = [
      { role: 'kitchen', area: 'seoul' },
      { role: 'kitchen', area: 'gyeonggi' },
      { role: 'hall', area: 'seoul' },
      { role: 'hall', area: 'seoul' },
    ]
    const selected = { role: ['kitchen'], area: ['seoul'] }
    expect(countOptions({ items, valuesOf: (item) => item, selected, group: 'role', options: ['kitchen', 'hall'] })).toEqual({ kitchen: 1, hall: 2 })
    expect(countOptions({ items, valuesOf: (item) => item, selected, group: 'area', options: ['seoul', 'gyeonggi'] })).toEqual({ seoul: 1, gyeonggi: 1 })
  })
})

describe('메뉴 키 — 위아래로 옮기고 숫자로 바로 고른다', () => {
  it('화살표는 끝에서 처음으로 돈다, Home·End', () => {
    expect(menuKeyAction({ key: 'ArrowDown', index: 0, count: 4 })).toEqual({ type: 'move', index: 1 })
    expect(menuKeyAction({ key: 'ArrowDown', index: 3, count: 4 })).toEqual({ type: 'move', index: 0 })
    expect(menuKeyAction({ key: 'ArrowUp', index: 0, count: 4 })).toEqual({ type: 'move', index: 3 })
    expect(menuKeyAction({ key: 'Home', index: 2, count: 4 })).toEqual({ type: 'move', index: 0 })
    expect(menuKeyAction({ key: 'End', index: 0, count: 4 })).toEqual({ type: 'move', index: 3 })
  })

  it('Enter·Space는 지금 항목, 숫자 1~N은 그 항목을 고른다', () => {
    expect(menuKeyAction({ key: 'Enter', index: 2, count: 4 })).toEqual({ type: 'pick', index: 2 })
    expect(menuKeyAction({ key: ' ', index: 1, count: 4 })).toEqual({ type: 'pick', index: 1 })
    expect(menuKeyAction({ key: '3', index: 0, count: 4 })).toEqual({ type: 'pick', index: 2 })
    expect(menuKeyAction({ key: '5', index: 0, count: 4 })).toBeNull()
    expect(menuKeyAction({ key: '0', index: 0, count: 4 })).toBeNull()
  })

  it('Escape·Tab은 닫는다, 다른 키는 아무것도 하지 않는다', () => {
    expect(menuKeyAction({ key: 'Escape', index: 0, count: 4 })).toEqual({ type: 'close' })
    expect(menuKeyAction({ key: 'Tab', index: 0, count: 4 })).toEqual({ type: 'close' })
    expect(menuKeyAction({ key: 'a', index: 0, count: 4 })).toBeNull()
  })
})

describe('메뉴 자리', () => {
  const bounds = { left: 0, right: 1280, bottom: 800 }
  const menu = { width: 180, height: 120 }

  it('아래에 펼치고, 바라는 쪽 끝에 맞춘다 — 행 메뉴는 오른쪽 끝, 칸 안의 값은 왼쪽 끝', () => {
    const anchor = { left: 600, right: 680, bottom: 300 }
    expect(menuPlacement({ anchor, menu, bounds })).toEqual({ side: 'bottom', align: 'end' })
    expect(menuPlacement({ anchor, menu, bounds, prefer: 'start' })).toEqual({ side: 'bottom', align: 'start' })
  })

  it('아래가 모자라면 위로 — 위도 모자라면 아래 그대로', () => {
    expect(menuPlacement({ anchor: { left: 600, right: 680, bottom: 740 }, menu, bounds }).side).toBe('top')
    expect(menuPlacement({ anchor: { left: 600, right: 680, bottom: 90 }, menu, bounds: { ...bounds, bottom: 150 } }).side).toBe('bottom')
  })

  it('바라는 쪽으로 넘치면 반대쪽에 맞춘다 — 좁은 폭의 왼쪽 버튼·오른쪽 값', () => {
    const phone = { left: 0, right: 390, bottom: 800 }
    expect(menuPlacement({ anchor: { left: 16, right: 96, bottom: 200 }, menu, bounds: phone }).align).toBe('start')
    expect(menuPlacement({ anchor: { left: 260, right: 330, bottom: 200 }, menu, bounds: phone, prefer: 'start' }).align).toBe('end')
  })
})
