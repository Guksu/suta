/** 모달의 누름 규칙 — React에 의존하지 않는 바닐라 코어.
 * 1) 바깥(어두운 배경)을 누르면 알린다. 안에서 누르기 시작한 것과 더블클릭의 두 번째는 바깥 누름이 아니다.
 * 2) 창을 닫은 누름의 두 번째가 뒤 화면으로 떨어지지 않게 한다. close()를 곧바로 부르면 같은 자리의 두 번째 누름을 뒤 버튼이 받는다.
 * 3) 창을 닫은 키가 뒤 화면까지 누르지 않게 한다. close()가 포커스를 여는 버튼으로 돌려주므로, 입력칸의 Enter로 닫으면 같은 Enter가 그 버튼을 누른다. */

/** 더블클릭으로 이어지는 시간 — 운영체제 기본값이 500ms다 */
const SECOND_PRESS_MS = 500
/** 같은 자리로 보는 거리 — 손가락으로 두 번 두드릴 때 흔들리는 폭 */
const SAME_SPOT_PX = 24

/** 한 번의 누름이 보내는 이벤트들. pointerdown으로 움직이는 컨트롤(수량 버튼)도 있어 처음부터 막는다 */
const PRESS_EVENTS = ['pointerdown', 'mousedown', 'click', 'dblclick'] as const

/** 자리로 가른다 — 이어 누른 횟수(detail)는 다른 자리를 빠르게 누를 때도 올라가고, 터치에서 늘 1인 브라우저도 있다 */
const swallowAt = ({ x, y, isOpen }: { x: number; y: number; isOpen: () => boolean }) => {
  let expired = false // 0.5초가 지났다
  let pressing = false // 새 누름을 삼키는 중이다. 앞 절반만 삼키면 뒤 버튼이 click만 받는다
  const stop = () => {
    window.clearTimeout(timer)
    PRESS_EVENTS.forEach((type) => window.removeEventListener(type, swallow, true))
  }
  const swallow = (event: MouseEvent) => {
    if (isOpen()) return // 창이 열려 있으면 창 안의 연속 누름이다
    if (event.type === 'pointerdown') {
      // 다른 곳을 새로 눌렀거나, 앞서 삼킨 누름이 click 없이 끝났다(길게 누르기·스크롤)
      if (expired || Math.hypot(event.clientX - x, event.clientY - y) > SAME_SPOT_PX) return stop()
      pressing = true
    }
    // 누르기 시작 없이 온 click은 두 번째 누름이 아니다 — 라벨을 누르면 브라우저가 안쪽 입력에 이어 보내고, 키보드도 click만 보낸다
    if (!pressing || (event.type === 'click' && event.detail === 0)) return
    event.preventDefault()
    event.stopPropagation()
    if (event.type === 'click') window.setTimeout(finishPress, 0) // 바로 뒤따르는 dblclick까지 삼킨 뒤 끝낸다
  }
  const finishPress = () => {
    pressing = false
    if (expired) stop()
  }
  const timer = window.setTimeout(() => {
    expired = true
    if (!pressing) stop()
  }, SECOND_PRESS_MS)
  PRESS_EVENTS.forEach((type) => window.addEventListener(type, swallow, true))
  return stop
}

/** 창을 닫은 키를 뗄 때까지 그 키의 남은 동작(keypress·자동 반복·Esc로 바깥 창 닫기)을 막는다 */
const guardClosingKey = (isOpen: () => boolean) => {
  let openAtKey = false
  const guard = (event: KeyboardEvent) => {
    if (openAtKey && !isOpen()) event.preventDefault()
  }
  const handleKeyStart = (event: KeyboardEvent) => {
    if (event.repeat) return guard(event)
    openAtKey = isOpen()
  }
  window.addEventListener('keydown', handleKeyStart, true)
  window.addEventListener('keydown', guard)
  window.addEventListener('keypress', guard, true) // 프로젝트가 keydown의 전파를 멈추면 위의 guard가 불리지 않는다
  return () => {
    window.removeEventListener('keydown', handleKeyStart, true)
    window.removeEventListener('keydown', guard)
    window.removeEventListener('keypress', guard, true)
  }
}

/** 누른 곳이 창의 상자 안인가 — 여백이나 테두리를 dialog 자신에 준 창에서는 그곳을 눌러도 target이 dialog다 */
const isInsideBox = ({ dialog, event }: { dialog: HTMLDialogElement; event: MouseEvent }) => {
  const { left, right, top, bottom } = dialog.getBoundingClientRect()
  return event.clientX > left && event.clientX < right && event.clientY > top && event.clientY < bottom
}

/** onBackdrop은 바깥을 눌렀을 때 불린다. 돌려주는 함수로 정리한다 — 이미 걸어 둔 삼키기는 창이 사라진 뒤에도 0.5초 동안 남았다가 스스로 풀린다 */
export const createModalPress = ({ dialog, onBackdrop }: { dialog: HTMLDialogElement; onBackdrop: () => void }) => {
  let startedInside = false
  let stopSwallow = () => {}
  const isOpen = () => dialog.open && dialog.isConnected
  const stopKeyGuard = guardClosingKey(isOpen)

  const handlePointerDown = (event: MouseEvent) => {
    startedInside = event.target !== dialog || isInsideBox({ dialog, event })
  }
  // 버튼의 처리기가 창을 닫기 전에 자리를 적어 둔다(capture)
  const handleClick = (event: MouseEvent) => {
    stopSwallow()
    // 키보드 클릭(detail 0)과 좌표가 0,0인 클릭(user-event 같은 테스트 도구)은 자리를 모른다
    const hasSpot = event.detail > 0 && (event.clientX !== 0 || event.clientY !== 0)
    if (hasSpot) stopSwallow = swallowAt({ x: event.clientX, y: event.clientY, isOpen })
    // 패널 안쪽 클릭은 자식 요소가 target이고, 배경 클릭만 dialog 자신이 target이다.
    // 안에서 누르고 밖에서 떼도(글자를 끌어 고를 때) target이 dialog가 된다 — 누르기 시작한 곳으로 가른다.
    // 여는 버튼을 더블클릭하면 두 번째가 방금 뜬 배경에 떨어진다
    if (event.target === dialog && !startedInside && event.detail <= 1 && !isInsideBox({ dialog, event })) onBackdrop()
    startedInside = false
  }

  dialog.addEventListener('pointerdown', handlePointerDown, true)
  dialog.addEventListener('click', handleClick, true)
  return () => {
    dialog.removeEventListener('pointerdown', handlePointerDown, true)
    dialog.removeEventListener('click', handleClick, true)
    window.setTimeout(stopKeyGuard, 0) // 닫으면서 창을 지우면 정리가 그 키의 한가운데서 불린다
  }
}
