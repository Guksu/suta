import { animateSpring, type SpringHandle } from './animateSpring'
import { createPressGuard, dropDragClick } from './createPressGuard'
import type { SpringConfig } from './spring'
import { dismissProgress, dismissScale, frameFromRect, interpolateFrame, isEdgeStart, returnVelocity, shouldDismiss, type Frame } from './dismissCore'

/**
 * 프레임워크 무관 "끌어내려 닫기" 코어 (의존성 0).
 *
 * 뷰어 이미지를 아무 방향으로 끌면 손가락을 따라가며 거리만큼 작아지고 배경이 투명해진다.
 * 놓는 순간 거리·속도로 판정해 (a) 닫기 — 썸네일 자리(returnTo)로 스프링 복귀 후 onDismiss, 또는
 * (b) 취소 — 화면 중앙으로 스프링 복귀. 열 때도 같은 스프링으로 썸네일에서 중앙으로 커진다(공유 요소 전환).
 * 진행도는 뷰어 요소의 --dismiss-progress(0~1)로 쓰여 배경 딤·UI 페이드를 CSS가 담당한다.
 */

type CreateSwipeDismissOptions = {
  /** 뷰어 루트 — 포인터를 받고 --dismiss-progress가 쓰인다 */
  viewer: HTMLElement
  /** 움직이는 이미지 요소 */
  image: HTMLElement
  /** 닫을 때 돌아갈 썸네일 — 없으면 끌던 방향으로 빠져나간다 */
  returnTo?: () => HTMLElement | null
  /** 닫기가 정해진 순간 — 뒤 화면은 이때부터 눌린다. 포커스는 여기서 돌려보낸다 */
  onDismissStart?: () => void
  /** 복귀 애니메이션이 끝난 뒤 — 뷰어를 지운다 */
  onDismiss: () => void
  thresholdPx?: number
  velocityThreshold?: number
  spring?: SpringConfig
  /** 닫기 판정 거리(px)에서 진행도 1 (기본 240) */
  progressDistance?: number
  minScale?: number
}

/** 이만큼도 움직이지 않았으면 끌기가 아니라 누름이다 */
const TAP_SLOP_PX = 8

const IDENTITY: Frame = { x: 0, y: 0, scale: 1 }

export const createSwipeDismiss = ({
  viewer,
  image,
  returnTo,
  onDismissStart,
  onDismiss,
  thresholdPx,
  velocityThreshold,
  spring = { stiffness: 260, damping: 28 },
  progressDistance,
  minScale,
}: CreateSwipeDismissOptions) => {
  let dragging = false
  let held = false // 손가락이 붙어 있다 — 끄는 중에 Esc로 닫으면 끌기는 끝나도 손은 아직 떼지 않았다
  let downX = 0
  let downY = 0
  let startX = 0
  let startY = 0
  let lastY = 0
  let lastTime = 0
  let velocityY = 0
  let frame: Frame = IDENTITY
  let handle: SpringHandle | null = null
  let closed = false
  let pointerId: number | null = null

  /** 지금 끄는 포인터의 이벤트인가 — 두 번째 손가락이 끼어들면 사진이 그쪽으로 튄다 */
  const isOurPointer = (event: PointerEvent) => pointerId == null || event.pointerId == null || event.pointerId === pointerId

  const write = ({ next, progress }: { next: Frame; progress: number }) => {
    frame = next
    image.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.scale})`
    viewer.style.setProperty('--dismiss-progress', String(progress))
  }

  const thumbnailFrame = (): Frame | null => {
    const target = returnTo?.()
    if (!target) return null
    // 이미지의 "기본 자리"(transform 없는 rect) 기준으로 계산해야 하므로 현재 transform을 걷어낸 rect를 쓴다
    const previous = image.style.transform
    image.style.transform = ''
    const imageRect = image.getBoundingClientRect()
    image.style.transform = previous
    // 큰 사진이 아직 내려받는 중이면 크기가 0이다 — 0으로 나눈 배율(Infinity)을 쓰지 않고 페이드로 넘긴다
    if (imageRect.width === 0 || imageRect.height === 0) return null
    return frameFromRect({ rect: target.getBoundingClientRect(), image: imageRect })
  }

  /** from→to 프레임을 스프링 t(0→1)로 보간. progress는 progressFrom→progressTo. to가 함수면 프레임마다 다시 묻는다(움직이는 목표) */
  const animateTo = ({
    to,
    progressTo,
    velocity = 0,
    onComplete,
  }: {
    to: Frame | (() => Frame)
    progressTo: number
    velocity?: number
    onComplete?: () => void
  }) => {
    handle?.stop()
    const from = frame
    const progressFrom = Number(viewer.style.getPropertyValue('--dismiss-progress') || 0)
    handle = animateSpring({
      from: 0,
      to: 1,
      velocity,
      config: { restDelta: 0.001, restVelocity: 0.01, ...spring },
      onUpdate: (t) =>
        write({ next: interpolateFrame({ from, to: typeof to === 'function' ? to() : to, t }), progress: progressFrom + (progressTo - progressFrom) * t }),
      onComplete: () => {
        handle = null
        onComplete?.()
      },
    })
  }

  const dismiss = () => {
    if (closed) return
    closed = true
    dragging = false // 끄는 중에 Esc로 닫았다 — 손을 뗄 때 제자리로 돌리면 닫히던 움직임이 멈춘 채 남는다
    // 돌아가는 움직임이 끝날 때까지 뷰어가 화면을 덮고 있다 — 그동안 누른 것이 사라지지 않게 뒤 화면으로 넘긴다
    viewer.style.pointerEvents = 'none'
    const target = thumbnailFrame() ?? { x: frame.x, y: frame.y + Math.sign(frame.y || 1) * window.innerHeight, scale: 0.5 }
    // 누름과 함께 스크롤도 뒤 화면에 닿는다 — 썸네일이 움직인 만큼 목표를 옮겨 빈자리로 돌아가지 않게 한다
    const thumbnail = returnTo?.()
    const startRect = thumbnail?.getBoundingClientRect()
    const followThumbnail = (): Frame => {
      if (!thumbnail?.isConnected || !startRect) return target
      const { left, top } = thumbnail.getBoundingClientRect()
      return { ...target, x: target.x + left - startRect.left, y: target.y + top - startRect.top }
    }
    animateTo({ to: followThumbnail, progressTo: 1, velocity: returnVelocity({ from: frame, to: target, velocityY }), onComplete: onDismiss })
    onDismissStart?.()
  }

  const cancel = () => {
    velocityY = 0 // 남겨 두면 다음에 ✕로 닫을 때 이 속도로 출발한다
    animateTo({ to: IDENTITY, progressTo: 0, velocity: 0 })
  }

  const onPointerDown = (event: PointerEvent) => {
    if (closed || event.button !== 0) return
    if (dragging) return // 끄는 중에 닿은 다른 손가락
    // 닫기 버튼·링크에서 시작한 누름은 끌기가 아니다 — 여기서 포인터를 잡으면 click이 버튼에 닿지 않는다
    if (event.target instanceof Element && event.target.closest('button, a, input, [role="button"]')) return
    if (isEdgeStart({ x: event.clientX, viewportWidth: window.innerWidth })) return
    handle?.stop()
    handle = null
    dragging = true
    held = true
    pointerId = event.pointerId ?? null
    downX = event.clientX
    downY = event.clientY
    startX = event.clientX - frame.x
    startY = event.clientY - frame.y
    lastY = event.clientY
    lastTime = event.timeStamp
    velocityY = 0
    // 요소 밖으로 나가도 move/up을 계속 받는다. 합성 이벤트(활성 포인터 없음)에서는 던지므로 삼킨다
    try {
      viewer.setPointerCapture(event.pointerId)
    } catch {
      /* 캡처 실패는 치명적이지 않다 — 리스너가 요소에 있어 안에서는 계속 동작한다 */
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!dragging || !isOurPointer(event)) return
    const dt = event.timeStamp - lastTime
    if (dt > 0) velocityY = ((event.clientY - lastY) / dt) * 1000
    lastY = event.clientY
    lastTime = event.timeStamp
    const dx = event.clientX - startX
    const dy = event.clientY - startY
    const progress = dismissProgress({ dy, distance: progressDistance })
    write({ next: { x: dx, y: dy, scale: dismissScale({ progress, minScale }) }, progress })
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!held || !isOurPointer(event)) return
    held = false
    if (dragging) {
      dragging = false
      if (event.timeStamp - lastTime > 80) velocityY = 0
      // 열리는 중에 누르면(썸네일 더블클릭) 사진이 아직 가운데에서 멀다 — 그 거리를 끈 거리로 읽으면 열리자마자 닫힌다
      if (Math.hypot(event.clientX - downX, event.clientY - downY) < TAP_SLOP_PX) return cancel()
      if (!shouldDismiss({ dy: frame.y, velocityY, thresholdPx, velocityThreshold })) return cancel()
    }
    // 창을 닫은 끌기다(끄는 중에 Esc로 이미 닫은 것도) — 이어 오는 click이 뒤 화면을 누르지 않게 한다
    dropDragClick()
    dismiss()
  }

  /**
   * 손을 뗀 것이 아니라 끌기가 끊겼다 — pointercancel(시스템 제스처·전화 수신)이거나
   * 포인터 캡처를 잃었다(끄는 중에 창이 포커스를 잃음). 닫지 않고 중앙으로 돌린다
   */
  const onPointerLost = (event: PointerEvent) => {
    if (!isOurPointer(event)) return
    held = false
    if (!dragging) return
    dragging = false
    cancel()
  }

  const stopPressGuard = createPressGuard({ targets: [viewer], isOpen: () => !closed })
  viewer.addEventListener('pointerdown', onPointerDown)
  viewer.addEventListener('pointermove', onPointerMove)
  viewer.addEventListener('pointerup', onPointerUp)
  viewer.addEventListener('pointercancel', onPointerLost)
  viewer.addEventListener('lostpointercapture', onPointerLost)

  return {
    /** 썸네일 자리에서 중앙으로 커지며 열기 — 썸네일이 없으면 살짝 작은 상태에서 페이드 */
    open: () => {
      // 같은 요소를 다시 연다 — 닫을 때 넘긴 누름을 되돌려 받지 않으면 닫을 수 없는 창이 된다
      closed = false
      held = false
      velocityY = 0
      viewer.style.pointerEvents = ''
      const from = thumbnailFrame() ?? { x: 0, y: 0, scale: 0.9 }
      write({ next: from, progress: 1 })
      animateTo({ to: IDENTITY, progressTo: 0 })
    },
    /** 버튼·Esc로 닫기 — 드래그 없이도 같은 복귀 애니메이션 */
    close: dismiss,
    get frame() {
      return frame
    },
    destroy: () => {
      handle?.stop()
      stopPressGuard()
      viewer.removeEventListener('pointerdown', onPointerDown)
      viewer.removeEventListener('pointermove', onPointerMove)
      viewer.removeEventListener('pointerup', onPointerUp)
      viewer.removeEventListener('pointercancel', onPointerLost)
      viewer.removeEventListener('lostpointercapture', onPointerLost)
    },
  }
}
