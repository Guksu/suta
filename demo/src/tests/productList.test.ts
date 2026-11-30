import { listKind, listKindOf, NO_PHOTO_GRID_SHARE } from '@skills/screen-kit/assets/productList'

/* 사진 없는 상품·메뉴 칸 — 한 목록에서 사진 없는 항목이 4개 중 1개 이하(8개면 2개 이하)면 사진 격자를 그대로 두고 빈 칸만
 * 회색 칸 + 선 아이콘으로, 그보다 많으면 목록 전체를 행 목록(오른쪽 썸네일 96, 사진이 없는 행은 썸네일 자리 없음)으로 그린다.
 * 사진이 하나도 없으면 썸네일 없는 행 목록이다(같은 'rows'). 사용자 결정(2026-12-01).
 * 판정 단위는 가게(목록) 전체 항목이다 — 분류·정렬·검색으로 거른 뒤에도 그 꼴을 유지한다(사용자 결정 2026-12-01). */

describe('listKind — 사진 격자인가 행 목록인가', () => {
  it('사진 없는 항목이 4개 중 1개 이하면 격자다(경계 포함)', () => {
    expect(NO_PHOTO_GRID_SHARE).toBe(0.25)
    expect(listKind({ total: 4, withPhoto: 3 })).toBe('grid')
    expect(listKind({ total: 8, withPhoto: 6 })).toBe('grid')
    expect(listKind({ total: 9, withPhoto: 7 })).toBe('grid') // 데모 홈 — 김치만두·유자차
  })

  it('그보다 많으면 행 목록이다', () => {
    expect(listKind({ total: 4, withPhoto: 2 })).toBe('rows')
    expect(listKind({ total: 8, withPhoto: 5 })).toBe('rows')
    expect(listKind({ total: 3, withPhoto: 2 })).toBe('rows') // 1/3 > 1/4
    expect(listKind({ total: 2, withPhoto: 1 })).toBe('rows') // 2개 중 1개 — 가게 전체가 이렇다면
  })

  it('사진이 모두 있으면 격자, 하나도 없으면 행 목록(썸네일 없는 행)이다', () => {
    expect(listKind({ total: 8, withPhoto: 8 })).toBe('grid')
    expect(listKind({ total: 8, withPhoto: 0 })).toBe('rows')
    expect(listKind({ total: 1, withPhoto: 0 })).toBe('rows')
    expect(listKind({ total: 1, withPhoto: 1 })).toBe('grid')
  })

  it('빈 목록은 격자다 — 빈 상태는 목록 밖에서 그린다', () => {
    expect(listKind({ total: 0, withPhoto: 0 })).toBe('grid')
  })

  it('잘못된 수는 범위 안으로 맞춘다(사진 수가 전체보다 많거나 음수·소수)', () => {
    expect(listKind({ total: 4, withPhoto: 9 })).toBe('grid')
    expect(listKind({ total: 4, withPhoto: -2 })).toBe('rows')
    expect(listKind({ total: 4.6, withPhoto: 3.2 })).toBe('grid') // 4개 중 3개
    expect(listKind({ total: -3, withPhoto: 0 })).toBe('grid')
  })
})

describe('listKindOf — 항목 목록에서 바로 센다', () => {
  it('사진이 있는지 묻는 함수로 센다', () => {
    const items = [{ photo: 'a' }, { photo: 'b' }, { photo: undefined }, { photo: 'c' }]
    expect(listKindOf({ items, hasPhoto: (item) => Boolean(item.photo) })).toBe('grid')
    expect(listKindOf({ items: items.slice(2), hasPhoto: (item) => Boolean(item.photo) })).toBe('rows')
  })
})

describe('판정 단위 — 가게 전체 항목으로 한 번', () => {
  /* 데모 홈의 메뉴 9개 — 김치만두·유자차만 사진이 없다 */
  const MENU = [
    { id: 'janchi', category: 'noodle', photo: 'a' },
    { id: 'bibim', category: 'noodle', photo: 'b' },
    { id: 'deulkkae', category: 'kalguksu', photo: 'c' },
    { id: 'memil', category: 'noodle', photo: 'd' },
    { id: 'bajirak', category: 'kalguksu', photo: 'e' },
    { id: 'mandu', category: 'mandu', photo: 'f' },
    { id: 'kimchiMandu', category: 'mandu', photo: undefined },
    { id: 'gamjajeon', category: 'side', photo: 'g' },
    { id: 'yuja', category: 'drink', photo: undefined },
  ]
  const hasPhoto = (item: { photo?: string }) => Boolean(item.photo)

  it('전체 항목으로 잰 꼴이 거른 목록에도 그대로다 — 만두·음료를 골라도 격자', () => {
    const kind = listKindOf({ items: MENU, hasPhoto })
    expect(kind).toBe('grid')
    // 거른 목록으로 다시 재면 만두(2개 중 1개)·음료(1개 중 1개)가 행 목록이 된다 — 그래서 거른 목록으로 재지 않는다
    expect(listKindOf({ items: MENU.filter((item) => item.category === 'mandu'), hasPhoto })).toBe('rows')
    expect(listKindOf({ items: MENU.filter((item) => item.category === 'drink'), hasPhoto })).toBe('rows')
  })
})
