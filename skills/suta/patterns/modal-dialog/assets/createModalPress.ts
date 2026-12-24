/** 모달의 누름 규칙 — React에 의존하지 않는 바닐라 코어.
 * 1) 바깥(어두운 배경)을 누르면 알린다. 안에서 누르기 시작한 것과 더블클릭의 두 번째는 바깥 누름이 아니다.
 * 2) 창을 닫은 누름의 두 번째가 뒤 화면으로 떨어지지 않게 한다. close()를 곧바로 부르면 같은 자리의 두 번째 누름을 뒤 버튼이 받는다. */

/** 더블클릭으로 이어지는 시간 — 운영체제 기본값이 500ms다 */
const SECOND_PRESS_MS = 500
/** 같은 자리로 보는 거리 — 손가락으로 두 번 두드릴 때 흔들리는 폭 */
const SAME_SPOT_PX = 24

/** 한 번의 누름이 보내는 이벤트들. pointerdown으로 움직이는 컨트롤(수량 버튼)도 있어 처음부터 막는다 */
const PRESS_EVENTS = ['pointerdown', 'mousedown', 'click', 'dblclick'] as const

/** 자리로 가른다 — 이어 누른 횟수(detail)는 다른 자리를 빠르게 누를 때도 올라가고, 터치에서 늘 1인 브라우저도 있다 */
const swallowAt = ({ x, y, isOpen }: { x: number; y: number; isOpen: () => boolean }) => {
  const stop = () => {
    window.clearTimeout(timer)
    PRESS_EVENTS.forEach((type) => window.removeEventListener(type, swallow, true))
  }
  const swallow = (event: MouseEvent) => {
    if (isOpen()) return // 창이 열려 있으면 창 안의 연속 누름이다
    if (event.type === 'click' && event.detail === 0) return // 키보드로 누른 클릭에는 자리가 없다
    if (Math.hypot(event.clientX - x, event.clientY - y) > SAME_SPOT_PX) return stop() // 다른 곳을 새로 눌렀다
    event.preventDefault()
    event.stopPropagation()
  }
  const timer = window.setTimeout(stop, SECOND_PRESS_MS)
  PRESS_EVENTS.forEach((type) => window.addEventListener(type, swallow, true))
  return stop
}

/** onBackdrop은 바깥을 눌렀을 때 불린다. 돌려주는 함수로 정리한다 — 이미 걸어 둔 삼키기는 창이 사라진 뒤에도 0.5초 동안 남았다가 스스로 풀린다 */
export const createModalPress = ({ dialog, onBackdrop }: { dialog: HTMLDialogElement; onBackdrop: () => void }) => {
  let startedInside = false
  let stopSwallow = () => {}

  const handlePointerDown = (event: Event) => {
    startedInside = event.target !== dialog
  }
  // 버튼의 처리기가 창을 닫기 전에 자리를 적어 둔다(capture)
  const handleClick = (event: MouseEvent) => {
    stopSwallow()
    if (event.detail > 0) stopSwallow = swallowAt({ x: event.clientX, y: event.clientY, isOpen: () => dialog.open && dialog.isConnected })
    // 패널 안쪽 클릭은 자식 요소가 target이고, 배경 클릭만 dialog 자신이 target이다.
    // 안에서 누르고 밖에서 떼도(글자를 끌어 고를 때) target이 dialog가 된다 — 누르기 시작한 곳으로 가른다.
    // 여는 버튼을 더블클릭하면 두 번째가 방금 뜬 배경에 떨어진다
    if (event.target === dialog && !startedInside && event.detail <= 1) onBackdrop()
    startedInside = false
  }

  dialog.addEventListener('pointerdown', handlePointerDown, true)
  dialog.addEventListener('click', handleClick, true)
  return () => {
    dialog.removeEventListener('pointerdown', handlePointerDown, true)
    dialog.removeEventListener('click', handleClick, true)
  }
}
