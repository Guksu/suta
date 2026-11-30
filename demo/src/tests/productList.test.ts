import { listKind, listKindOf, NO_PHOTO_GRID_SHARE } from '@skills/screen-kit/assets/productList'

/* 사진 없는 상품·메뉴 칸 — 한 목록에서 사진 없는 항목이 4개 중 1개 이하(8개면 2개 이하)면 사진 격자를 그대로 두고 빈 칸만
 * 회색 칸 + 선 아이콘으로, 그보다 많으면 목록 전체를 행 목록(오른쪽 썸네일 96, 사진이 없는 행은 썸네일 자리 없음)으로 그린다.
 * 사진이 하나도 없으면 썸네일 없는 행 목록이다(같은 'rows'). 사용자 결정(2026-12-01). */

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
    expect(listKind({ total: 2, withPhoto: 1 })).toBe('rows') // 데모 홈의 만두 분류
  })

  it('사진이 모두 있으면 격자, 하나도 없으면 행 목록(썸네일 없는 행)이다', () => {
    expect(listKind({ total: 8, withPhoto: 8 })).toBe('grid')
    expect(listKind({ total: 8, withPhoto: 0 })).toBe('rows')
    expect(listKind({ total: 1, withPhoto: 0 })).toBe('rows') // 데모 홈의 음료 분류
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
