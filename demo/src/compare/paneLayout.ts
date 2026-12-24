/* 비교 칸 배치 — 화면 폭이 아니라 칸이 놓일 자리의 폭으로 정한다(사이드바가 있고 없고에 따라 같은 창에서도 달라진다) */

export type View = 'phone' | 'desktop'

/** 나란히 둘 때 한 칸의 최소 폭 — 만든 화면들이 지키는 가장 좁은 폭(320px)이다 */
const MIN_PANE = 320
export const PANE_GAP = 24
export const DESKTOP_WIDTH = 1280
export const DESKTOP_HEIGHT = 800

export type PaneLayout = {
  view: View
  /** true면 둘을 나란히, false면 한 번에 하나씩 바꿔 본다 */
  sideBySide: boolean
  /** 데스크톱 화면을 자리에 맞게 줄이는 비율. 휴대폰 화면은 줄이지 않는다 */
  scale: number
}

/**
 * 데스크톱 화면은 반으로 줄여 나란히 두면 글자를 읽을 수 없어 하나씩 크게 보인다.
 * 자리가 좁으면(휴대폰) 데스크톱 화면은 고를 수 없다 — 줄여도 누를 수 없는 크기가 된다
 */
export const paneLayout = ({ width, desktop, view }: { width: number; desktop: boolean; view: View }): PaneLayout => {
  const roomy = width >= MIN_PANE * 2 + PANE_GAP
  if (desktop && roomy && view === 'desktop') return { view: 'desktop', sideBySide: false, scale: Math.min(1, width / DESKTOP_WIDTH) }
  return { view: 'phone', sideBySide: roomy, scale: 1 }
}

export const canShowDesktop = ({ width, desktop }: { width: number; desktop: boolean }) => desktop && width >= MIN_PANE * 2 + PANE_GAP
