/* screen-kit — 상품·메뉴 목록의 꼴 판정(의존성 0): 사진 격자인가, 행 목록인가.
 *
 * 왜 있는가: 사진 없는 칸을 그림(색 바탕 접시 + 그림 아이콘·상품 장면)으로 지어 채우면 사진 옆에서 스티커처럼 튀거나
 * 무엇인지 안 읽힌다(커머스 밖 진단의 고양이 칸은 회색 덩어리로 읽혔다). 사용자가 초안 다섯 가지 중 고른 규칙(2026-12-01):
 *   - 한 목록에서 사진 없는 항목이 4개 중 1개 이하(8개면 2개 이하)면 사진 격자를 그대로 두고 빈 칸만 옅은 회색 칸 + 선 아이콘.
 *   - 그보다 많으면 목록 전체를 행 목록으로 — 글자 열 + 오른쪽 썸네일 96, 사진이 없는 행은 썸네일 자리 없음, 순위 칩은 이름 앞.
 *     격자에 사진 있는 것만 두고 나머지를 아래 행으로 내리면(초안 D) 순위·정렬 순서가 깨진다. 순서는 그대로다.
 *   - 사진이 하나도 없으면 썸네일 없는 행 목록(같은 'rows').
 * 다른 항목의 사진을 빌리지 않는다.
 * 판정은 가게(목록) 전체 항목으로 한 번만 한다 — 분류·정렬·검색으로 거른 뒤에도 그 꼴을 유지한다(사용자 결정 2026-12-01).
 * 보이는 목록마다 다시 재면 같은 화면에서 분류를 바꿀 때 격자와 행 목록이 오간다(전체 9개 중 2개는 격자인데 만두 2개 중 1개는 행 목록).
 * 거른 목록이 격자면 그 안의 사진 없는 칸은 회색 칸 + 선 아이콘이다(만두·음료를 골라도 격자).
 *
 * 순수 JS면 타입 표기만 벗긴다 — allItems는 거르기 전 가게의 전체 항목이다:
 *   const kind = listKind({ total: allItems.length, withPhoto: allItems.filter((item) => item.photo).length })
 *   list.className = kind === 'grid' ? 'kit-grid' : 'kit-list'
 */

export type ListKind = 'grid' | 'rows'

/** 격자를 지키는 사진 없는 항목의 몫 — 4개 중 1개 */
export const NO_PHOTO_GRID_SHARE = 0.25

const count = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0)

/** 사진 없는 항목이 전체의 1/4 이하면 'grid', 넘으면 'rows'. 빈 목록은 'grid'(빈 상태는 목록 밖에서 그린다) */
export const listKind = ({ total, withPhoto }: { total: number; withPhoto: number }): ListKind => {
  const all = count(total)
  if (all === 0) return 'grid'
  const missing = all - Math.min(count(withPhoto), all)
  return missing <= all * NO_PHOTO_GRID_SHARE ? 'grid' : 'rows'
}

/** 항목 목록에서 바로 센다 — items는 거르기 전 전체 항목, hasPhoto는 그 항목의 실제 사진이 있는가(다른 항목의 사진은 세지 않는다) */
export const listKindOf = <T,>({ items, hasPhoto }: { items: readonly T[]; hasPhoto: (item: T) => boolean }): ListKind =>
  listKind({ total: items.length, withPhoto: items.filter(hasPhoto).length })
