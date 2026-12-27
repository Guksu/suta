/* screen-kit — 커뮤니티 목록·글 상세의 작은 판정(의존성 0).
 *
 * 왜 있는가: 사진 수 배지("+2")·글 사진 묶음의 꼴(1장·2장·3장부터 줄)·"1/3" 알약·키보드 넘김·공감 토글·댓글 등록은
 * 화면마다 손으로 쓰면 어긋난다 — 배지가 "3"(전체)인지 "+2"(남은 수)인지, 끝에서 돌아가는지, 공감 수가 −1이 되는지.
 * 사진 줄의 스크롤·스냅과 지금 사진 추적은 carouselCore.ts(carousel에서 복사한 공유 코어)가 맡는다.
 * 순수 JS면 타입 표기만 벗긴다. */

/** 목록 썸네일 위 사진 수 — 보이는 한 장 말고 남은 수만("+2"). 한 장 이하면 배지 없음 */
export const thumbCount = ({ count }: { count: number }) => (count > 1 ? `+${count - 1}` : null)

export type PhotoLayout = 'none' | 'single' | 'pair' | 'strip'

/** 글 사진 묶음 — 1장 폭 가득(4:3), 2장 나란히(1:1), 3장부터 가로로 넘기는 줄(끝 칸 반쯤 보임 + "1/3") */
export const photoLayout = ({ count }: { count: number }): PhotoLayout => (count <= 0 ? 'none' : count === 1 ? 'single' : count === 2 ? 'pair' : 'strip')

/** 사진 줄의 "1/3" — 번호는 범위 안으로 */
export const photoPill = ({ index, count }: { index: number; count: number }) => `${Math.min(Math.max(index, 0), Math.max(count - 1, 0)) + 1}/${count}`

/** 사진 줄에 포커스가 있을 때의 키 — 옮길 번호, 옮기지 않으면 null. 끝에서 멈춘다(돌지 않는다).
 * 오른쪽에서 왼쪽으로 쓰는 화면(rtl)은 화살표가 반대다 */
export const photoKey = ({ key, index, count, rtl = false }: { key: string; index: number; count: number; rtl?: boolean }) => {
  const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
  const backward = rtl ? 'ArrowRight' : 'ArrowLeft'
  const next = key === forward ? index + 1 : key === backward ? index - 1 : key === 'Home' ? 0 : key === 'End' ? count - 1 : null
  if (next === null || next < 0 || next > count - 1 || next === index) return null
  return next
}

/** 공감 토글 — 켜면 +1, 끄면 −1(0 아래로 내려가지 않는다). 서버 동기화·낙관적 갱신은 부르는 쪽 몫 */
export const toggleLike = ({ liked, count }: { liked: boolean; count: number }) => ({ liked: !liked, count: Math.max(0, count + (liked ? -1 : 1)) })

/** 댓글 입력 바를 화면 아래에 붙여도 되는가 — 반응 막대(anchor)의 아래 끝이 바 높이만큼 위로 올라가 있을 때만.
 * 그 전(본문을 읽는 중)에는 바가 본문 끝 제자리에 있어 반응 막대를 가리지 않는다(진단 2026-12-01: 고정 바가 공감 버튼을 반쯤 가렸다).
 * 막대를 아직 재지 못했으면(NaN) 붙이지 않는다 */
export const composerDock = ({ anchorBottom, viewBottom, barHeight }: { anchorBottom: number; viewBottom: number; barHeight: number }) =>
  Number.isFinite(anchorBottom) && anchorBottom <= viewBottom - barHeight + 0.5

/** 댓글 등록 버튼 — 공백만 있으면 누를 수 없다(옅은 글자) */
export const canSend = (text: string) => text.trim().length > 0

/** "댓글 N개 더 보기"의 N */
export const hiddenComments = ({ total, shown }: { total: number; shown: number }) => Math.max(0, total - shown)

/** 인기 글 순위 — 값이 큰 순으로 위 limit개. 같은 값은 원래 순서(안정 정렬), 원래 배열은 그대로 */
export const rankBy = <T>({ items, value, limit }: { items: T[]; value: (item: T) => number; limit: number }) =>
  items
    .map((item, index) => ({ item, index, score: value(item) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, limit))
    .map(({ item }) => item)

export type FoldState = {
  folded: boolean
  /** 방향을 바꾼 자리 — 펼친 동안은 가장 위, 접힌 동안은 가장 아래 */
  turn: number
}

export const FOLD_START: FoldState = { folded: false, turn: 0 }

/** 떠 있는 글쓰기 버튼을 접을까 — 24px 이상 내려가면 아이콘 원으로 접고, 8px 이상 올리면 다시 펼친다.
 * 끝에서 튕기는 스크롤(음수·max 너머)은 움직임으로 세지 않는다 — 바닥에서 튕겨 올라온 것을 위로 올린 것으로 읽으면 버튼이 저절로 커진다 */
export const foldNext = ({ state, top, max }: { state: FoldState; top: number; max: number }): FoldState => {
  const at = Math.min(Math.max(top, 0), Math.max(max, 0))
  if (at === 0) return FOLD_START
  if (!state.folded) {
    const turn = Math.min(state.turn, at)
    return at - turn >= 24 ? { folded: true, turn: at } : { folded: false, turn }
  }
  const turn = Math.max(state.turn, at)
  return turn - at >= 8 ? { folded: false, turn: at } : { folded: true, turn }
}
