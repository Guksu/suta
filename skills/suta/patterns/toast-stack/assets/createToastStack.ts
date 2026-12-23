/**
 * 프레임워크 무관 토스트 스택 코어 (의존성 0).
 *
 * 화면 구석의 라이브 영역에 토스트를 쌓는다: 새 토스트가 오면 기존 것이
 * transform으로 밀려나고(레이아웃 애니메이션 없음), 시간이 지나면
 * 스스로 exiting을 거쳐 사라진다. 등장/퇴장은 enter-exit 패턴과 같은
 * data-state 규약으로 CSS(toast-stack.css)가 그린다.
 * position이 'bottom'(기본)이면 최신이 아래에 오고 오래된 것이 위로 밀리며,
 * 'top'(iOS 푸시 배너처럼 위에서 내려옴)이면 최신이 위에 오고 오래된 것이 아래로 밀린다.
 */

type CreateToastStackOptions = {
  /** 토스트 자동 소멸 시간 (기본 3500ms) */
  durationMs?: number
  /** 동시에 보이는 최대 개수 — 넘치면 가장 오래된 것부터 밀려난다 (기본 3) */
  maxVisible?: number
  /** 토스트 사이 간격 px (기본 10) */
  gapPx?: number
  /** 라이브 영역을 붙일 부모 (기본 document.body) */
  parent?: HTMLElement
  /** 스택 위치 — 'bottom'(기본, 위로 쌓임) 또는 'top'(상단 배너, 아래로 쌓임) */
  position?: 'bottom' | 'top'
}

type ShowToastOptions = {
  /** 이 토스트 하나의 표시 시간 — 문장이 길면 늘린다. 없으면 스택의 durationMs */
  durationMs?: number
}

type ToastRecord = {
  element: HTMLElement
  autoTimer: ReturnType<typeof setTimeout>
}

export const createToastStack = ({
  durationMs = 3500,
  maxVisible = 3,
  gapPx = 10,
  parent = document.body,
  position = 'bottom',
}: CreateToastStackOptions = {}) => {
  const region = document.createElement('div')
  region.className = 'toast-region'
  // CSS가 고정 위치와 등장 방향을 이 속성으로 고른다
  region.dataset.position = position
  // 스크린 리더에 방해 없이 알린다 — 토스트는 본질적으로 상태 알림이다
  region.setAttribute('role', 'status')
  region.setAttribute('aria-live', 'polite')
  // role="status"는 aria-atomic이 기본 true다 — 토스트가 하나 더 쌓일 때마다 떠 있는 것 전부를 다시 읽는다.
  // false로 두어 새로 온 토스트만 읽게 한다
  region.setAttribute('aria-atomic', 'false')
  parent.appendChild(region)

  let alive: ToastRecord[] = [] // 오래된 것 → 최신 순

  // 최신이 기준점(0)에 오고, 오래된 것일수록 누적 높이+간격만큼 밀린다.
  // 하단은 위로(-), 상단은 아래로(+) — 부호만 다르다
  const direction = position === 'top' ? 1 : -1

  const reposition = () => {
    let offset = 0
    for (let i = alive.length - 1; i >= 0; i -= 1) {
      alive[i].element.style.transform = `translateY(${direction * offset}px)`
      offset += alive[i].element.offsetHeight + gapPx
    }
  }

  const dismiss = (record: ToastRecord) => {
    if (!alive.includes(record)) return
    alive = alive.filter((item) => item !== record)
    clearTimeout(record.autoTimer)
    const { element } = record
    // 아직 한 번도 보이지 않은 토스트(등장 프레임 전 — 띄우자마자 닫았거나 같은 틱에 한도를 넘김)는 흐려질 것이 없다.
    // 퇴장 시간만큼 문서에 남기면 수백 개를 한꺼번에 띄울 때 보이지 않는 토스트를 매번 다시 배치하느라 화면이 멈춘다 — 곧바로 지운다
    if (element.dataset.state === 'entering') {
      element.remove()
      reposition()
      return
    }
    element.dataset.state = 'exiting'
    const remove = () => {
      element.removeEventListener('transitionend', onTransitionEnd)
      element.remove()
      reposition()
    }
    // transitionend는 속성마다 따로 온다. 밀려 올라가던 중(transform 전이)에 퇴장하면
    // 그 전이가 먼저 끝나 반쯤 흐려진 토스트가 툭 사라진다 — 페이드(opacity)가 끝났을 때만 지운다
    const onTransitionEnd = (event: Event) => {
      if ((event as TransitionEvent).propertyName === 'opacity') remove()
    }
    element.addEventListener('transitionend', onTransitionEnd)
    setTimeout(remove, 600) // transitionend 유실 폴백
    reposition()
  }

  const show = (message: string, options: ShowToastOptions = {}) => {
    // 빈 문구(서버가 빈 메시지를 돌려준 경우 등)는 띄우지 않는다 — 글자 없는 알약만 뜨고 낭독기는 아무것도 읽지 못한다.
    // 닫기 함수를 받아 쓰는 쪽이 그대로 돌도록 아무 일도 하지 않는 함수를 돌려준다
    if (String(message ?? '').trim() === '') return () => {}
    const element = document.createElement('div')
    element.className = 'toast-item'
    element.textContent = message
    element.dataset.state = 'entering'
    region.appendChild(element)

    const record: ToastRecord = {
      element,
      autoTimer: setTimeout(() => dismiss(record), options.durationMs ?? durationMs),
    }
    alive.push(record)

    // 넘치는 만큼 가장 오래된 것부터 내보낸다
    while (alive.length > maxVisible) dismiss(alive[0])

    reposition()
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // 두 프레임 사이에 닫힌 토스트를 entered로 되살리지 않는다 — 닫은 토스트가 다 보였다가 툭 사라진다
        if (alive.includes(record)) element.dataset.state = 'entered'
      })
    })
    return () => dismiss(record)
  }

  // 화면(라우트)이 바뀔 때 부른다 — 앞 화면의 알림("담았어요")이 다음 화면까지 따라오지 않게 모두 내보낸다
  const clear = () => {
    for (const record of [...alive]) dismiss(record)
  }

  // 화면 폭이 바뀌면 긴 문구의 줄 수가 달라져 토스트 높이가 변한다 — 쌓인 간격을 다시 잰다
  window.addEventListener('resize', reposition)

  const destroy = () => {
    window.removeEventListener('resize', reposition)
    alive.forEach((record) => clearTimeout(record.autoTimer))
    alive = []
    region.remove()
  }

  return { show, clear, destroy }
}
