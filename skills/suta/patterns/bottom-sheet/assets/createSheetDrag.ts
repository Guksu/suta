import { dropDragClick } from './createPressGuard'

/**
 * 프레임워크 무관 바텀시트 드래그 코어 (의존성 0).
 *
 * 포인터로 시트를 아래로 끌면 손가락을 따라오고, 놓는 순간
 * 거리(dismissThresholdPx) 또는 속도(dismissVelocity)로 닫기/스냅백을 판정한다.
 * 드래그 중에만 transition을 꺼서 손가락에 붙고, 놓으면 CSS transition이
 * 스냅백·닫힘 이동을 처리한다 — 애니메이션 정의는 CSS 몫(bottom-sheet.css).
 */

type CreateSheetDragOptions = {
  sheet: HTMLElement
  /** 드래그를 받을 요소 — 기본은 시트 전체. 내부 스크롤이 있으면 핸들만 지정한다 */
  handle?: HTMLElement
  onDismiss: () => void
  /** 이만큼 끌어내리면 닫힘 (기본 120px) */
  dismissThresholdPx?: number
  /** 놓는 순간 속도가 이 이상이면 거리와 무관하게 닫힘 (px/ms, 기본 0.5) */
  dismissVelocity?: number
  /** 스냅 위치들(px, 0=전체 열림·클수록 낮게 열림). 지정하면 놓을 때 가까운 스냅으로 정착하고,
   *  마지막 스냅 아래로 던지거나 임계를 넘기면 닫힌다. 0을 반드시 포함하라 */
  snapOffsetsPx?: number[]
  /** 스냅 정착 시 — 현재 오프셋(px)을 알려준다 */
  onSnap?: (offsetPx: number) => void
}

export const createSheetDrag = ({
  sheet,
  handle = sheet,
  onDismiss,
  dismissThresholdPx = 120,
  dismissVelocity = 0.5,
  snapOffsetsPx,
  onSnap,
}: CreateSheetDragOptions) => {
  let dragging = false
  let startY = 0
  let deltaY = 0
  let lastY = 0
  let lastTime = 0
  let velocity = 0
  let baseOffset = 0 // 드래그 시작 시점의 스냅 오프셋 — 현재 inline transform에서 읽는다

  const snaps = snapOffsetsPx ? [...snapOffsetsPx].sort((a, b) => a - b) : null

  // 드래그 중 시트 안 텍스트가 끌려 선택되는 부작용을 막는다
  const preventSelection = (event: Event) => event.preventDefault()

  // 누른 뒤 이만큼 움직여야 끌기로 본다. 누르는 순간 포인터를 잡으면 브라우저가 뒤따르는 click을
  // 시트로 넘겨서 시트 안 버튼(담기·바로 구매)이 눌리지 않는다
  const DRAG_SLOP_PX = 8
  // 마지막 움직임에서 이만큼 지나 놓았으면 손가락이 멈춰 있던 것이다 — 그전의 속도를 던진 속도로 쓰지 않는다.
  // 움직임이 없으면 pointermove가 오지 않아 velocity는 멈추기 전 값 그대로 남는다
  const VELOCITY_STALE_MS = 100
  let pressed = false
  let dragged = false // 이번 누름이 끌기가 됐다 — 시트가 먼저 닫혀 끌기를 접어도 손을 뗄 때까지 남는다
  let pointerId: number | null = null

  /** 닫힌(닫히는 중인) 시트인가 — data-open으로 여닫는 것이 이 패턴의 약속이다. 속성이 없으면 열린 것으로 본다 */
  const isClosed = () => sheet.dataset.open === 'false'

  /**
   * 끌기를 없던 일로 한다 — 시트가 끌기와 상관없이 닫혔을 때(뒤로 가기·부모가 닫음).
   * 인라인 스타일을 걷어 CSS가 정한 닫힘 자리로 보낸다. 닫기는 이미 됐으므로 onDismiss·onSnap은 부르지 않는다
   */
  const abandonDrag = () => {
    if (pressed) document.removeEventListener('selectstart', preventSelection)
    pressed = false
    if (!dragging) return
    dragging = false
    sheet.style.transition = ''
    sheet.style.transform = ''
  }

  /** 누른 곳이 시트 안의 스크롤되는 영역인가 — 그 영역을 굴리려는 손가락이지 시트를 끄는 손가락이 아니다 */
  const startsInScrollArea = (target: EventTarget | null) => {
    let node = target instanceof Element ? target : null
    while (node && node !== handle && node !== sheet) {
      const overflowY = getComputedStyle(node).overflowY
      if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return true
      node = node.parentElement
    }
    return false
  }

  /** 지금 끌고 있는 포인터의 이벤트인가 — 두 번째 손가락이 끼어들면 시트가 그쪽으로 튄다 */
  const isOurPointer = (event: Event) => pointerId == null || !('pointerId' in event) || event.pointerId === pointerId

  const onPointerDown = (event: PointerEvent | MouseEvent) => {
    if ('button' in event && event.button !== 0) return
    if (dragging) return // 끄는 중에 닿은 다른 손가락
    // 닫히는 중인 시트는 아직 보이지만 잡히지 않는다 — 잡히면 transition이 꺼지며 내려가던 시트가
    // 손가락 자리로 튀었다가 바로 사라지고(visibility의 지연이 함께 꺼진다), 놓을 때 닫기를 한 번 더 요청한다
    if (isClosed()) return
    if (startsInScrollArea(event.target)) return
    pressed = true
    startY = event.clientY
    lastY = event.clientY
    lastTime = Date.now()
    velocity = 0
    pointerId = 'pointerId' in event ? event.pointerId : null
    // 누른 채 움직이는 동안 시트 안 글자가 선택되지 않게 — click에는 영향이 없다
    document.addEventListener('selectstart', preventSelection)
  }

  /** 실제로 끌기 시작한 순간 — 여기서 transition을 끄고 포인터를 잡는다 */
  const beginDrag = () => {
    dragging = true
    dragged = true
    deltaY = 0
    baseOffset = Number(/translateY\((-?\d+(?:\.\d+)?)px\)/.exec(sheet.style.transform)?.[1] ?? 0)
    sheet.style.transition = 'none'
    // 포인터가 요소 밖으로 나가도 move/up을 계속 받는다 (jsdom 등 미지원 환경 가드)
    if (pointerId != null && typeof handle.setPointerCapture === 'function') {
      handle.setPointerCapture(pointerId)
    }
  }

  const onPointerMove = (event: PointerEvent | MouseEvent) => {
    if (!pressed || !isOurPointer(event)) return
    if (isClosed()) {
      abandonDrag()
      return
    }
    if (!dragging) {
      if (Math.abs(event.clientY - startY) < DRAG_SLOP_PX) return
      beginDrag()
    }
    const now = Date.now()
    if (now > lastTime) velocity = (event.clientY - lastY) / (now - lastTime)
    lastY = event.clientY
    lastTime = now
    // 스냅 모드에서는 현재 오프셋 기준 상대 이동(위로 끌어 더 열 수 있다), 아니면 아래로만
    deltaY = snaps
      ? Math.max(0, baseOffset + (event.clientY - startY))
      : Math.max(0, event.clientY - startY)
    sheet.style.transform = `translateY(${deltaY}px)`
  }

  const dismissByDrag = () => {
    // 시트를 닫은 끌기의 click만 걷어 낸다. 조금 끌렸다가 되돌아간 시트의 click은 둔다 —
    // 터치로 버튼을 누르다 손가락이 조금 흔들린 것이고, 브라우저가 그 버튼에 보낸 진짜 누름이다
    dropDragClick()
    onDismiss()
    // data-open이 false로 바뀐 다음 프레임에 인라인 transform을 걷어야
    // 현재 위치에서 화면 밖까지 CSS transition으로 이어진다
    requestAnimationFrame(() => {
      sheet.style.transform = ''
    })
  }

  const onPointerUp = (event: Event) => {
    if (!isOurPointer(event)) return
    const wasDragged = dragged
    dragged = false
    if (isClosed()) {
      if (wasDragged) dropDragClick()
      abandonDrag()
      return
    }
    if (pressed) document.removeEventListener('selectstart', preventSelection)
    pressed = false
    if (!dragging) return
    dragging = false
    sheet.style.transition = ''
    if (Date.now() - lastTime > VELOCITY_STALE_MS) velocity = 0

    if (snaps) {
      settleToSnap()
      return
    }

    if (deltaY >= dismissThresholdPx || velocity >= dismissVelocity) {
      dismissByDrag()
      return
    }
    sheet.style.transform = '' // 스냅백 — CSS transition이 제자리로 되돌린다
  }

  /**
   * 브라우저가 포인터를 가져갔다(pointercancel — 시스템 제스처, 안쪽 스크롤 시작, 전화 수신 등).
   * 손을 뗀 것이 아니므로 닫지 않고, 끌기 전 자리로 돌린다. 이 처리가 없으면 시트가 끌던 자리에 transition이 꺼진 채 멈춘다
   */
  const onPointerCancel = (event: Event) => {
    if (!isOurPointer(event)) return
    dragged = false // 브라우저가 가져간 손가락은 click을 보내지 않는다
    if (isClosed()) {
      abandonDrag()
      return
    }
    if (pressed) document.removeEventListener('selectstart', preventSelection)
    pressed = false
    if (!dragging) return
    dragging = false
    sheet.style.transition = ''
    sheet.style.transform = snaps ? `translateY(${baseOffset}px)` : ''
  }

  /** 놓은 위치·속도로 정착할 스냅을 고른다. 마지막 스냅 밖은 닫힘이다 */
  const settleToSnap = () => {
    const list = snaps!
    const lowest = list[list.length - 1]
    const flingDown = velocity >= dismissVelocity
    const nudgeDown = velocity >= 0.3
    const nudgeUp = velocity <= -0.3

    const dismissByDistance = deltaY >= lowest + dismissThresholdPx
    const dismissByFling = flingDown && baseOffset >= lowest
    if (dismissByDistance || dismissByFling) {
      dismissByDrag()
      return
    }

    let target: number
    if (nudgeDown) {
      // 아래로 던짐 — 현재 위치보다 낮은(값이 큰) 첫 스냅, 없으면 닫힘
      const below = list.find((snap) => snap > deltaY)
      if (below === undefined) {
        dismissByDrag()
        return
      }
      target = below
    } else if (nudgeUp) {
      // 위로 던짐 — 현재 위치보다 높은(값이 작은) 마지막 스냅
      const above = [...list].reverse().find((snap) => snap < deltaY)
      target = above ?? list[0]
    } else {
      target = list.reduce((nearest, snap) =>
        Math.abs(snap - deltaY) < Math.abs(nearest - deltaY) ? snap : nearest,
      )
    }

    sheet.style.transform = `translateY(${target}px)`
    onSnap?.(target)
  }

  handle.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerCancel)
  return () => {
    handle.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    document.removeEventListener('selectstart', preventSelection)
  }
}
