/* @shared-core createBackDismiss.ts origin: bottom-sheet — 다른 패턴 assets에 복사될 때 이 헤더를 유지한다(validateSkills가 원본과 해시 비교) */
/**
 * 뒤로 가기로 오버레이(시트·모달) 닫기 (의존성 0).
 *
 * 모바일에서 시트가 열린 채 뒤로 가기를 누르면 사람은 시트가 닫히기를 기대하는데,
 * 브라우저는 시트를 모르므로 페이지를 떠난다. 그래서 열 때 history에 항목을 하나 쌓아 두고,
 * 뒤로 가기(popstate)가 그 항목을 걷으면 맨 위 창의 onDismiss를 부른다.
 * 버튼·Esc·백드롭처럼 다른 길로 닫혔을 때는 반환한 함수가 그 항목을 직접 걷는다(history.back()).
 *
 * 어느 항목이 어느 창의 것인지는 따지지 않는다. 쌓은 항목 수를 열린 창 수에 맞출 뿐이다 —
 * 겹친 창이 한꺼번에 닫히거나 아래 창이 먼저 닫혀도 남는 항목이 없다.
 *
 * 주소는 바꾸지 않는다. history.state에 표식 하나를 더할 뿐이고, 라우터가 둔 값은 그대로 둔다.
 *
 * 사용: const release = createBackDismiss({ onDismiss: close }) — 닫힐 때 release()를 부른다.
 * onDismiss를 부른 뒤에는 그 창을 닫힌 것으로 친다. 닫기를 거부할 수 있는 창이면 onDismiss 안에서 다시 건다.
 */

type CreateBackDismissOptions = {
  /** 뒤로 가기로 닫혔을 때 — 여기서 오버레이를 닫는다(open 상태를 false로) */
  onDismiss: () => void
}

/** 우리가 쌓은 항목의 표식 — 아래에서부터 몇 번째인지와 그때의 주소 */
type Mark = { depth: number; href: string }

const STATE_KEY = '__overlayBackDismiss'
/** 이 파일은 패턴마다 복사된다. 시트의 사본과 모달의 사본이 따로 세면 서로의 항목을 남긴다 — 장부를 창(window)에 하나만 둔다 */
const SHARED_KEY = Symbol.for('overlayBackDismiss')
/** 우리가 부른 이동의 popstate를 기다리는 한도(100ms씩 10번) — 갈 곳이 없으면 popstate가 오지 않는다.
 *  시계로 재지 않는다. 긴 목록을 다시 그리거나 alert이 떠 화면이 멈춘 시간까지 세면, 늦게 온 우리 이동을 사용자의 뒤로 가기로 읽고 앞 화면으로 떠난다.
 *  짧은 타이머를 이어 세면 멈춘 동안은 세지 않는다 */
const TRAVEL_TICK_MS = 100
const TRAVEL_TICKS = 10
/** 전화·메일 링크로 닫혔을 때 항목을 걷기까지 기다리는 시간 — 바로 걷으면 앱을 여는 이동이 취소될 수 있다 */
const APP_LINK_MS = 500

/** 지금 자리에 쌓인 우리 항목 수 */
const readDepth = () => {
  const state: unknown = history.state
  const mark = typeof state === 'object' && state !== null ? (state as Record<string, Mark | undefined>)[STATE_KEY] : undefined
  // 주소가 다르면 라우터가 state를 베껴 쌓은 다른 화면이다
  return mark?.href === location.href ? mark.depth : 0
}

/**
 * 링크를 눌러서 닫히는 중인가.
 * page — 곧 화면이 넘어간다. 이때 history.back()을 부르면 넘어가던 이동이 취소되어 링크가 듣지 않는다.
 * app — 전화·메일처럼 다른 앱을 연다. 화면은 그대로 남는다.
 * 새 탭·내려받기·href="#"는 이 화면을 옮기지 않으므로 링크로 치지 않는다 — 치면 닫은 횟수만큼 뒤로 가기가 헛돈다
 */
const clickedLink = (): 'page' | 'app' | null => {
  const { event } = window
  if (event?.type !== 'click' || !(event.target instanceof Element)) return null
  const link = event.target.closest('a[href]')
  if (!(link instanceof HTMLAnchorElement) || link.getAttribute('href') === '#') return null
  if (!/^https?:$/.test(link.protocol)) return 'app'
  const { ctrlKey, metaKey, shiftKey } = event as MouseEvent
  const isElsewhere = link.hasAttribute('download') || !['', '_self'].includes(link.target) || ctrlKey || metaKey || shiftKey
  return isElsewhere ? null : 'page'
}

const createKeeper = () => {
  /** 뒤로 가기를 받을 창들 — 연 순서 */
  const layers: CreateBackDismissOptions[] = []
  let depth = readDepth() // 마지막으로 본 우리 항목 수
  let href = location.href
  /** 이 중 걷지 않고 화면으로 치는 수 — 창 안 링크로 넘어갔다 돌아왔거나, 창을 연 채 새로 고친 자리다.
   *  걷으면 스크롤이 창을 열던 때로 튀고, 앞으로 가기로 갈 곳이 끊긴다 */
  let floor = depth
  let ahead = 0 // 방금 걷혀서 바로 앞에 남아 있는 항목 수
  let isTraveling = false // 우리가 부른 이동의 popstate를 기다리는 중
  let travelTimer: ReturnType<typeof setTimeout> | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const look = () => {
    depth = readDepth()
    href = location.href
    floor = Math.min(floor, depth)
  }
  const endTravel = () => {
    isTraveling = false
    clearTimeout(travelTimer)
  }
  const waitForArrival = (ticksLeft: number) => {
    isTraveling = true
    travelTimer = setTimeout(() => (ticksLeft > 1 ? waitForArrival(ticksLeft - 1) : endTravel()), TRAVEL_TICK_MS)
  }

  /** 한 번에 닫기·닫자마자 다시 열기·StrictMode의 이중 실행이 끝난 뒤의 창 수로 맞춘다 */
  const settle = () => {
    if (isTraveling) return // 도착하면 다시 부른다
    look()
    const extra = depth - (floor + layers.length)
    // 모자라면 새로 쌓지 않고 방금 걷힌 항목으로 되돌아간다. 뒤로 가기 직후에 쌓으면 크롬은 사용자가 원한 항목이 아니라고 보고,
    // 다음 뒤로 가기에 이 앱의 화면을 모두 건너뛴다. 되돌아갈 항목이 없으면 아래 창의 항목을 함께 쓴다
    const missing = Math.min(-extra, ahead)
    ahead = 0
    if (extra <= 0 && missing <= 0) return
    waitForArrival(TRAVEL_TICKS)
    if (extra === 1) history.back()
    else history.go(extra > 0 ? -extra : missing)
  }
  const scheduleSettle = (delayMs = 0) => {
    clearTimeout(timer)
    timer = setTimeout(settle, delayMs)
  }

  window.addEventListener('popstate', () => {
    const before = { depth, href, floor }
    look()
    const popped = before.depth - depth
    if (isTraveling) {
      endTravel()
      ahead = Math.max(0, popped)
      scheduleSettle() // 이동하는 사이에 열리거나 닫힌 창이 있을 수 있다
      return
    }
    if (popped <= 0) {
      // 앞으로 갔거나 다른 화면에서 돌아왔다 — 닫힌 창의 항목이면 그대로 두고 화면으로 친다
      floor = Math.max(0, depth - layers.length)
      return
    }
    const open = before.depth - Math.max(depth, before.floor)
    const dismissed = open > 0 ? layers.splice(-open) : []
    if (dismissed.length === 0) {
      // 닫힌 창의 항목만 걷혀 화면이 그대로다 — 사용자가 바란 대로 앞 화면까지 이어서 간다
      if (href === before.href) history.go(-depth - 1)
      return
    }
    ahead = popped
    scheduleSettle()
    dismissed.forEach(({ onDismiss }) => onDismiss())
  })

  return (layer: CreateBackDismissOptions) => {
    layers.push(layer)
    look()
    if (isTraveling || ahead > 0) scheduleSettle()
    else if (depth < floor + layers.length) {
      const state: unknown = history.state
      const mark: Mark = { depth: depth + 1, href }
      history.pushState({ ...(typeof state === 'object' ? state : {}), [STATE_KEY]: mark }, '')
      look()
    }

    /** 오버레이가 닫힐 때 부른다 — 뒤로 가기로 닫힌 뒤에 불러도 된다(아무 일도 하지 않는다) */
    return () => {
      const index = layers.indexOf(layer)
      if (index === -1) return
      layers.splice(index, 1)
      look()
      const link = clickedLink()
      if (link === 'page') floor = Math.max(0, depth - layers.length)
      else scheduleSettle(link === 'app' ? APP_LINK_MS : 0)
    }
  }
}

export const createBackDismiss = ({ onDismiss }: CreateBackDismissOptions) => {
  const shared = window as unknown as Record<symbol, ReturnType<typeof createKeeper> | undefined>
  const keeper = (shared[SHARED_KEY] ??= createKeeper())
  return keeper({ onDismiss })
}
