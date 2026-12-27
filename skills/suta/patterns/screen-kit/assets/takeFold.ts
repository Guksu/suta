/* screen-kit — 펼친 수량 조절을 접는 때. 의존성 0, 순수 JS로도 쓴다(타입 표기만 벗긴다).
 *
 * 왜 접는가: 담은 칸마다 − 수 +가 서 있으면 목록에서 사진보다 버튼이 먼저 보인다. 담기의 접힌 꼴은 둘(안 담은 흰 원 +, 담은 검은 원 숫자)이고,
 * 누른 칸 하나만 잠깐 펼쳐진다. 다른 곳을 누르거나 초점이 다른 곳으로 가면 바로, 그대로 두면 3초 뒤에 접는다.
 * 키보드로 고치는 중이거나 마우스를 올려 둔 동안은 시간이 지나도 접지 않는다 — 누르려던 버튼이 사라지지 않게. */

export const FOLD_AFTER = 3000

type WatchFoldInput = {
  /** 이 안을 누르는 것은 고치는 중으로 본다 */
  box: HTMLElement
  /** focused — 접는 순간 초점이 안에 있었다. 사라지는 버튼 대신 접힌 원으로 초점을 옮긴다 */
  onFold: (state: { focused: boolean }) => void
  after?: number
}

const busy = (box: HTMLElement) => {
  // 폰에서는 손을 뗀 뒤에도 :hover가 남는다 — 진짜 마우스일 때만 본다
  const hovered = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches && box.matches(':hover')
  return hovered || box.querySelector(':focus-visible') !== null
}

export const watchFold = ({ box, onFold, after = FOLD_AFTER }: WatchFoldInput) => {
  let timer = 0
  const fold = () => onFold({ focused: box.contains(document.activeElement) })
  const arm = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => (busy(box) ? arm() : fold()), after)
  }
  const onPress = (event: Event) => (event.target instanceof Node && box.contains(event.target) ? arm() : onFold({ focused: false }))
  arm()
  document.addEventListener('pointerdown', onPress)
  document.addEventListener('focusin', onPress)
  return () => {
    window.clearTimeout(timer)
    document.removeEventListener('pointerdown', onPress)
    document.removeEventListener('focusin', onPress)
  }
}
