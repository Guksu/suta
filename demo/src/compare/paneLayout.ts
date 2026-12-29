/* 데스크톱 화면의 크기 — 만든 폭(1280)보다 자리가 좁으면 1280으로 그려서 줄인다. 넓으면 자리 폭 그대로 그린다.
 * 휴대폰 화면의 폭은 compare.css가 정한다(390으로 그려 칸에 맞춘다) */

export const DESKTOP_WIDTH = 1280
/** 캡처(wide-*.webp)와 같은 비율. 눌러서 살아나도 자리가 흔들리지 않는다 */
const RATIO = 800 / 1360

export type DesktopFit = { width: number; height: number; scale: number }

export const desktopFit = (room: number): DesktopFit => {
  const width = Math.max(DESKTOP_WIDTH, room)
  return { width, height: width * RATIO, scale: room / width }
}
