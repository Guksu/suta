/**
 * 끌어내려 닫기 순수 계산 (의존성 0, DOM 없음).
 * 드래그 거리 → 진행도/배율, 놓는 순간 판정, 두 프레임 사이 보간을 담당한다.
 */

export type Frame = { x: number; y: number; scale: number }

/** 드래그 거리(px)를 0~1 진행도로 — distance만큼 끌면 1 */
export const dismissProgress = ({ dy, distance = 240 }: { dy: number; distance?: number }) =>
  Math.min(1, Math.abs(dy) / distance)

/** 진행도에 따른 배율 — 1에서 minScale까지 선형 축소 (iOS Photos는 대략 0.6~0.7까지) */
export const dismissScale = ({ progress, minScale = 0.65 }: { progress: number; minScale?: number }) =>
  1 - (1 - minScale) * progress

/** 놓는 순간 닫을지 — 거리 임계 또는 세로 속도 임계(px/s) */
export const shouldDismiss = ({
  dy,
  velocityY,
  thresholdPx = 120,
  velocityThreshold = 800,
}: {
  dy: number
  velocityY: number
  thresholdPx?: number
  velocityThreshold?: number
}) => Math.abs(dy) >= thresholdPx || Math.abs(velocityY) >= velocityThreshold

/** 이보다 빠르면 스프링이 목표를 눈에 띄게 지나친다(기본 스프링에서 16이면 2%) */
const MAX_RETURN_VELOCITY = 16

/**
 * 튕긴 속도(px/s)를 보간 t의 속도(1/s)로 — 갈 길 전체의 길이로 나눈다.
 * 세로 거리로만 나누면 썸네일이 비슷한 높이에 있을 때 값이 수백이 되어, 사진이 갈 거리의 몇 배를 튀어 나갔다가 돌아온다
 */
export const returnVelocity = ({ from, to, velocityY }: { from: Frame; to: Frame; velocityY: number }) =>
  Math.min(MAX_RETURN_VELOCITY, Math.abs(velocityY) / Math.max(1, Math.hypot(to.x - from.x, to.y - from.y)))

/** 화면 좌우 가장자리에서 시작한 제스처인가 — 브라우저 뒤로/앞으로 스와이프와 겹치므로 무시한다 */
export const isEdgeStart = ({ x, viewportWidth, edgePx = 24 }: { x: number; viewportWidth: number; edgePx?: number }) =>
  x <= edgePx || x >= viewportWidth - edgePx

/** 두 프레임 사이 보간 — t 0이면 from, 1이면 to */
export const interpolateFrame = ({ from, to, t }: { from: Frame; to: Frame; t: number }): Frame => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
  scale: from.scale + (to.scale - from.scale) * t,
})

/**
 * 썸네일 rect → 뷰어 중앙 이미지 기준의 프레임. 뷰어 이미지는 화면 중앙에 (imageWidth×imageHeight)로 놓여 있고,
 * 썸네일 자리로 "돌아간" 상태를 translate+scale로 표현한다 (공유 요소 전환의 FLIP 계산).
 */
export const frameFromRect = ({
  rect,
  image,
}: {
  rect: { left: number; top: number; width: number; height: number }
  image: { left: number; top: number; width: number; height: number }
}): Frame => {
  const scale = rect.width / image.width
  const x = rect.left + rect.width / 2 - (image.left + image.width / 2)
  const y = rect.top + rect.height / 2 - (image.top + image.height / 2)
  return { x, y, scale }
}
