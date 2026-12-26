/* @shared-core createModalPress.ts origin: modal-dialog — 다른 패턴 assets에 복사될 때 이 헤더를 유지한다(validateSkills가 원본과 해시 비교) */
/** 모달의 누름 규칙 — React에 의존하지 않는 바닐라 코어.
 * 1) 바깥(어두운 배경)을 누르면 알린다. 안에서 누르기 시작한 것과 더블클릭의 두 번째는 바깥 누름이 아니다.
 * 2) 창을 닫은 누름의 두 번째가 뒤 화면으로 떨어지지 않게 한다. close()를 곧바로 부르면 같은 자리의 두 번째 누름을 뒤 버튼이 받는다(createPressGuard.ts).
 * 3) 창을 닫은 키가 뒤 화면까지 누르지 않게 한다. close()가 포커스를 여는 버튼으로 돌려주므로, 입력칸의 Enter로 닫으면 같은 Enter가 그 버튼을 누른다. */

import { createPressGuard } from './createPressGuard'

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
  const isOpen = () => dialog.open && dialog.isConnected
  const stopPressGuard = createPressGuard({ targets: [dialog], isOpen })
  const stopKeyGuard = guardClosingKey(isOpen)

  const handlePointerDown = (event: MouseEvent) => {
    startedInside = event.target !== dialog || isInsideBox({ dialog, event })
  }
  const handleClick = (event: MouseEvent) => {
    // 패널 안쪽 클릭은 자식 요소가 target이고, 배경 클릭만 dialog 자신이 target이다.
    // 안에서 누르고 밖에서 떼도(글자를 끌어 고를 때) target이 dialog가 된다 — 누르기 시작한 곳으로 가른다.
    // 여는 버튼을 더블클릭하면 두 번째가 방금 뜬 배경에 떨어진다
    if (event.target === dialog && !startedInside && event.detail <= 1 && !isInsideBox({ dialog, event })) onBackdrop()
    startedInside = false
  }

  dialog.addEventListener('pointerdown', handlePointerDown, true)
  dialog.addEventListener('click', handleClick, true)
  return () => {
    stopPressGuard()
    dialog.removeEventListener('pointerdown', handlePointerDown, true)
    dialog.removeEventListener('click', handleClick, true)
    window.setTimeout(stopKeyGuard, 0) // 닫으면서 창을 지우면 정리가 그 키의 한가운데서 불린다
  }
}
