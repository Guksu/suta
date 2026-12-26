/* @shared-core createPressGuard.ts origin: modal-dialog — 다른 패턴 assets에 복사될 때 이 헤더를 유지한다(validateSkills가 원본과 해시 비교) */
/**
 * 창을 닫은 누름의 두 번째 막기 (의존성 0).
 *
 * 창이 닫히면 뒤 화면이 바로 눌려야 한다. 그러면 닫기 버튼을 두 번 누른 사람의 두 번째 누름이 뒤 화면의 버튼으로 떨어지거나,
 * 제자리에서 옅어지는 창의 버튼을 한 번 더 실행한다. 그래서 창을 닫은 자리의 다음 누름 하나를 0.5초 동안 삼킨다.
 * 다른 자리를 누르면 그 자리에서 삼키기를 끝낸다 — 닫자마자 다른 곳을 누르는 것은 막지 않는다.
 *
 * 창이 <dialog>인지 시트인지는 모른다. 누르면 닫힐 수 있는 요소들(창·배경막)과 지금 열려 있는지만 받는다.
 *
 * 사용: const dispose = createPressGuard({ targets: [sheet, backdrop], isOpen: () => sheet.dataset.open === 'true' })
 * 끌어서도 닫히는 창이면 끌기 코드가 닫을 때 dropDragClick()을 함께 부른다.
 */

/** 더블클릭으로 이어지는 시간 — 운영체제 기본값이 500ms다 */
const SECOND_PRESS_MS = 500
/** 같은 자리로 보는 거리 — 손가락으로 두 번 두드릴 때 흔들리는 폭 */
const SAME_SPOT_PX = 24

/** 한 번의 누름이 보내는 이벤트들. pointerdown으로 움직이는 컨트롤(수량 버튼)도 있어 처음부터 막는다 */
const PRESS_EVENTS = ['pointerdown', 'mousedown', 'click', 'dblclick'] as const

type Spot = { x: number; y: number }

/** 자리로 가른다 — 이어 누른 횟수(detail)는 다른 자리를 빠르게 누를 때도 올라가고, 터치에서 늘 1인 브라우저도 있다 */
const swallowAt = ({ spot, isOpen }: { spot: Spot; isOpen: () => boolean }) => {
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
      if (expired || Math.hypot(event.clientX - spot.x, event.clientY - spot.y) > SAME_SPOT_PX) return stop()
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

/**
 * 창을 닫은 끌기가 남긴 click 하나를 걷어 낸다 — 끌기 코드가 손을 떼는 순간(pointerup), 닫기로 정했을 때만 부른다.
 * 손을 떼면 브라우저가 그 자리에 click을 이어 보낸다(마우스는 늘, 터치는 아주 짧게 튕겼을 때).
 * 두면 뒤 화면의 버튼이 눌리거나, 아래 createPressGuard가 누름으로 보고 놓은 자리의 다음 누름을 삼킨다.
 * 누름인지 끌기인지를 거리나 창이 닫힌 때로 짐작하지 않는다 — 버튼을 누른 채 미끄러지기도 하고, 창이 늦게 닫히기도 한다
 */
export const dropDragClick = () => {
  const stop = () => {
    window.clearTimeout(timer)
    window.removeEventListener('click', drop, true)
    window.removeEventListener('pointerdown', stop, true)
  }
  const drop = (event: MouseEvent) => {
    if (event.detail === 0) return // 키보드로 누른 click
    event.preventDefault()
    event.stopPropagation()
    stop()
  }
  const timer = window.setTimeout(stop, SECOND_PRESS_MS)
  window.addEventListener('click', drop, true)
  window.addEventListener('pointerdown', stop, true) // click 없이 끝난 끌기다 — 새 누름은 건드리지 않는다
}

type CreatePressGuardOptions = {
  /** 누르면 창이 닫힐 수 있는 요소들 — 창과, 창 밖에 따로 둔 배경막 */
  targets: HTMLElement[]
  /** 지금 열려 있는가. 닫히기 시작하면 false여야 한다. 창이 문서에서 빠진 것은 따로 보지 않아도 된다 */
  isOpen: () => boolean
}

/** 돌려주는 함수로 정리한다 — 이미 걸어 둔 삼키기는 창이 사라진 뒤에도 0.5초 동안 남았다가 스스로 풀린다 */
export const createPressGuard = ({ targets, isOpen }: CreatePressGuardOptions) => {
  let stopSwallow = () => {}
  const isShown = () => isOpen() && targets.some((target) => target.isConnected)

  // 버튼의 처리기가 창을 닫기 전에 자리를 적어 둔다(capture)
  const handleClick = (event: MouseEvent) => {
    stopSwallow()
    // 키보드 클릭(detail 0)과 좌표가 0,0인 클릭(user-event 같은 테스트 도구)은 자리를 모른다
    const hasSpot = event.detail > 0 && (event.clientX !== 0 || event.clientY !== 0)
    if (hasSpot) stopSwallow = swallowAt({ spot: { x: event.clientX, y: event.clientY }, isOpen: isShown })
  }

  targets.forEach((target) => target.addEventListener('click', handleClick, true))
  return () => targets.forEach((target) => target.removeEventListener('click', handleClick, true))
}
