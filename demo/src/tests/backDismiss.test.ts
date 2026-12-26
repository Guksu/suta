import { createBackDismiss } from '@skills/bottom-sheet/assets/createBackDismiss'
import { createBackDismiss as createModalBackDismiss } from '@skills/modal-dialog/assets/createBackDismiss'

/**
 * 걸려 있는 작업을 모두 흘려보낸다. 정한 시간(20ms)을 기다리면 기계가 바쁠 때 뒤로 가기가 그 안에 끝나지 않는다.
 * 0ms 타이머는 건 순서대로 돌므로, 한 바퀴를 돌면 앞서 건 작업은 기계가 느려도 끝나 있다.
 * 가장 긴 길은 여섯 바퀴다 — 닫힐 때 항목 걷기를 예약하고(1), jsdom의 history.back()이 작업 둘을 이어 건 뒤 popstate를 낸다(2·3).
 * 그 popstate가 한 번 더 이동을 부르면 다시 세 바퀴다
 */
const settle = async () => {
  for (let turn = 0; turn < 6; turn += 1) await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('createBackDismiss — 뒤로 가기로 오버레이 닫기', () => {
  // 앞 테스트가 뒤로 가면 앞쪽 항목이 남고, 다음 pushState가 그것을 지워 길이가 늘지 않는다 — 늘 맨 끝에서 시작한다
  beforeEach(() => {
    history.pushState(null, '')
  })
  afterEach(async () => {
    await settle()
  })

  it('열 때 history에 항목을 하나 쌓고, 뒤로 가기가 오면 onDismiss를 부른다', async () => {
    const onDismiss = vi.fn()
    const before = history.length
    createBackDismiss({ onDismiss })
    expect(history.length).toBe(before + 1)

    history.back()
    await settle()
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('다른 길(버튼·Esc)로 닫으면 쌓아 둔 항목을 걷는다 — 뒤로 가기를 한 번 더 누르게 하지 않는다. 이때는 onDismiss를 부르지 않는다', async () => {
    const onDismiss = vi.fn()
    const back = vi.spyOn(history, 'back')
    const release = createBackDismiss({ onDismiss })

    release()
    await settle()
    expect(back).toHaveBeenCalledTimes(1)
    expect(onDismiss).not.toHaveBeenCalled()
    back.mockRestore()
  })

  it('오버레이 안의 링크로 화면이 넘어간 뒤에는 history를 건드리지 않는다', async () => {
    const back = vi.spyOn(history, 'back')
    const release = createBackDismiss({ onDismiss: () => {} })
    history.pushState({ page: 'next' }, '') // 라우터가 다음 화면을 쌓았다

    release()
    await settle()
    expect(back).not.toHaveBeenCalled()
    back.mockRestore()
  })

  it('닫자마자 다시 열면(React StrictMode의 이중 실행 포함) 항목을 걷지 않고 물려받는다', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const back = vi.spyOn(history, 'back')
    const before = history.length

    const release = createBackDismiss({ onDismiss: first })
    release()
    createBackDismiss({ onDismiss: second })
    await settle()

    expect(back).not.toHaveBeenCalled()
    expect(history.length).toBe(before + 1)
    expect(second).not.toHaveBeenCalled()
    back.mockRestore()

    history.back()
    await settle()
    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  it('겹쳐 열린 둘 중 위의 것만 닫는다', async () => {
    const lower = vi.fn()
    const upper = vi.fn()
    createBackDismiss({ onDismiss: lower })
    createBackDismiss({ onDismiss: upper })

    history.back()
    await settle()
    expect(upper).toHaveBeenCalledTimes(1)
    expect(lower).not.toHaveBeenCalled()

    history.back()
    await settle()
    expect(lower).toHaveBeenCalledTimes(1)
  })

  it('라우터가 history.state에 둔 값을 지우지 않는다', () => {
    history.replaceState({ key: 'router-key' }, '')
    const release = createBackDismiss({ onDismiss: () => {} })
    expect(history.state.key).toBe('router-key')
    release()
  })
})

/**
 * 뒤로 가기를 몇 번 눌러야 앞 화면으로 가는지 센다. '홈 → 목록'에서 시작하고 창은 목록 위에 연다.
 * 창을 모두 닫은 뒤에는 한 번이면 홈이어야 한다 — 더 걸리면 그만큼 뒤로 가기가 헛돈 것이다
 */
describe('createBackDismiss — 뒤로 가기가 헛돌지도, 창을 두고 떠나지도 않는다', () => {
  let releases: Array<() => void> = []
  const open = ({ onDismiss = () => {}, create = createBackDismiss }: { onDismiss?: () => void; create?: typeof createBackDismiss } = {}) => {
    const release = create({ onDismiss })
    releases.push(release)
    return release
  }
  const pressBack = async () => {
    history.back()
    await settle()
  }
  const page = () => (history.state as { page?: string } | null)?.page
  /** 지금 자리에 남은 우리 항목의 표식 */
  const readMark = () => (history.state as Record<string, unknown> | null)?.__overlayBackDismiss

  beforeEach(() => {
    history.pushState({ page: 'home' }, '', '#home')
    history.pushState({ page: 'list' }, '', '#list')
  })
  afterEach(async () => {
    vi.restoreAllMocks()
    releases.forEach((release) => release())
    releases = []
    await settle()
  })

  it('겹친 창을 한 번에 닫으면 쌓은 항목을 모두 걷는다', async () => {
    const first = open()
    const second = open()
    const third = open()
    // React는 부모와 자식 가운데 어느 쪽을 먼저 정리할지 정해 주지 않는다
    first()
    third()
    second()
    await settle()
    expect(page()).toBe('list')
    await pressBack()
    expect(page()).toBe('home')
  })

  it('패턴마다 따로 복사한 파일로 연 창끼리도 하나로 센다 — 시트 위 모달을 한 번에 닫기, 시트에서 모달로 넘어가기', async () => {
    const sheet = open()
    const modal = open({ create: createModalBackDismiss })
    sheet()
    modal()
    await settle()

    const next = open()
    next()
    const swapped = open({ create: createModalBackDismiss })
    await settle()
    swapped()
    await settle()

    expect(page()).toBe('list')
    await pressBack()
    expect(page()).toBe('home')
  })

  it('아래 창을 먼저 닫아도 위 창은 뒤로 가기 한 번에 닫히고, 다음 뒤로 가기는 앞 화면으로 간다', async () => {
    const lower = vi.fn()
    const upper = vi.fn()
    const closeLower = open({ onDismiss: lower })
    open({ onDismiss: upper })
    closeLower()
    await settle()
    expect(upper).not.toHaveBeenCalled()

    await pressBack()
    expect(upper).toHaveBeenCalledTimes(1)
    expect(lower).not.toHaveBeenCalled()
    expect(page()).toBe('list')
    await pressBack()
    expect(page()).toBe('home')
  })

  it('닫기를 거부한 창이 다시 걸면 다음 뒤로 가기도 창이 받는다 — 항목을 새로 쌓지 않고 걷힌 항목으로 되돌아간다', async () => {
    const onDismiss = vi.fn()
    let release = () => {}
    const hold = () => {
      release = createBackDismiss({
        onDismiss: () => {
          hold()
          onDismiss()
        },
      })
    }
    hold()
    // 뒤로 가기 직후에 새로 쌓으면 크롬은 사용자가 화면을 만지지 않은 항목으로 보고, 다음 뒤로 가기에 앱 전체를 건너뛴다
    const push = vi.spyOn(history, 'pushState')
    await pressBack()
    await pressBack()
    await pressBack()
    expect(onDismiss).toHaveBeenCalledTimes(3)
    expect(page()).toBe('list')
    expect(push).not.toHaveBeenCalled()

    release()
    await settle()
    await pressBack()
    expect(onDismiss).toHaveBeenCalledTimes(3)
    expect(page()).toBe('home')
  })

  it('거부하면서 띄운 확인 창은 새 항목 없이 뒤로 가기를 받고, 둘 다 닫으면 한 번에 앞 화면으로 간다', async () => {
    const asked: string[] = []
    let releaseSheet = () => {}
    let releaseConfirm = () => {}
    const openConfirm = () => {
      releaseConfirm = createBackDismiss({ onDismiss: () => asked.push('확인 창') })
    }
    const holdSheet = () => {
      releaseSheet = createBackDismiss({
        onDismiss: () => {
          holdSheet()
          asked.push('시트')
          openConfirm()
        },
      })
    }
    holdSheet()
    const push = vi.spyOn(history, 'pushState')
    await pressBack()
    await pressBack()
    expect(asked).toEqual(['시트', '확인 창'])
    await pressBack()
    expect(asked).toEqual(['시트', '확인 창', '시트'])
    expect(push).not.toHaveBeenCalled()

    releaseConfirm()
    releaseSheet()
    await settle()
    await pressBack()
    expect(page()).toBe('home')
  })

  it('닫으며 부른 뒤로 가기가 끝나기 전에 다시 열어도 새 창이 닫히지 않는다', async () => {
    const onDismiss = vi.fn()
    const release = open()
    const back = vi.spyOn(history, 'back')
    release()
    await vi.waitFor(() => expect(back).toHaveBeenCalled(), { interval: 0 })
    open({ onDismiss }) // popstate는 아직 오지 않았다
    await settle()
    expect(onDismiss).not.toHaveBeenCalled()

    await pressBack()
    expect(onDismiss).toHaveBeenCalledTimes(1)
    await pressBack()
    expect(page()).toBe('home')
  })

  it('겹쳐 연 채 React StrictMode가 이중 실행해도 하나씩 닫히고 남는 항목이 없다', async () => {
    const lower = vi.fn()
    const upper = vi.fn()
    const releaseLower = open()
    const releaseUpper = open()
    releaseLower()
    releaseUpper()
    open({ onDismiss: lower })
    open({ onDismiss: upper })
    await settle()

    await pressBack()
    expect([lower.mock.calls.length, upper.mock.calls.length]).toEqual([0, 1])
    await pressBack()
    expect([lower.mock.calls.length, upper.mock.calls.length]).toEqual([1, 1])
    await pressBack()
    expect(page()).toBe('home')
  })

  it('링크를 눌러 닫힌 창은 history.back()을 부르지 않는다 — 진행 중인 이동이 취소된다', async () => {
    const link = document.createElement('a')
    link.href = '#next'
    link.innerHTML = '<span>다음 화면</span>'
    document.body.append(link)
    const release = open()
    link.addEventListener('click', (event) => {
      event.preventDefault() // 라우터가 이동을 맡는다. 자료를 받은 뒤에 주소를 바꾼다
      release()
    })
    const back = vi.spyOn(history, 'back')
    const go = vi.spyOn(history, 'go')
    link.querySelector('span')!.click()
    await settle()
    expect(back).not.toHaveBeenCalled()
    expect(go).not.toHaveBeenCalled()
    link.remove()
  })

  it.each([
    ['새 창 링크', { href: '#next', target: '_blank' }],
    ['내려받기 링크', { href: '#next', download: '' }],
    ['닫기로 쓰는 빈 링크', { href: '#' }],
  ])('%s는 화면을 옮기지 않는다 — 닫힌 창의 항목을 바로 걷는다', async (_, attributes) => {
    const link = Object.assign(document.createElement('a'), attributes)
    document.body.append(link)
    const release = open()
    link.addEventListener('click', (event) => {
      event.preventDefault()
      release()
    })
    link.click()
    await settle()
    link.remove()
    expect(readMark()).toBeUndefined()
    await pressBack()
    expect(page()).toBe('home')
  })

  it('Ctrl·Cmd를 누른 채 누른 링크는 새 탭으로 열린다 — 닫힌 창의 항목을 바로 걷는다', async () => {
    const link = Object.assign(document.createElement('a'), { href: '#next' })
    document.body.append(link)
    const release = open()
    link.addEventListener('click', (event) => {
      event.preventDefault()
      release()
    })
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }))
    await settle()
    link.remove()
    expect(readMark()).toBeUndefined()
  })

  it('전화 링크로 닫히면 항목을 조금 뒤에 걷는다 — 바로 걷으면 전화 앱을 여는 것이 취소될 수 있다', async () => {
    const link = Object.assign(document.createElement('a'), { href: 'tel:02-000-0000' })
    document.body.append(link)
    const release = open()
    link.addEventListener('click', (event) => {
      event.preventDefault()
      release()
    })
    link.click()
    await settle()
    link.remove()
    expect(readMark()).toBeDefined()
    await vi.waitFor(() => expect(readMark()).toBeUndefined(), { timeout: 3000 })
    await pressBack()
    expect(page()).toBe('home')
  })

  it('닫은 직후 화면이 1초 넘게 멈춰도 앞 화면으로 떠나지 않는다 — 늦게 온 popstate는 우리가 부른 이동이다', async () => {
    const release = open()
    const back = vi.spyOn(history, 'back')
    release()
    await vi.waitFor(() => expect(back).toHaveBeenCalled(), { interval: 0 })
    const until = performance.now() + 1100 // 긴 목록을 다시 그리거나 alert이 떠 있는 동안처럼 메인 스레드를 붙든다
    while (performance.now() < until) { /* 멈춤 */ }
    await settle()
    expect(page()).toBe('list')
  })

  it('창 안 링크로 넘어갔다 돌아온 뒤에도 뒤로 가기가 헛돌지 않는다', async () => {
    const lower = open()
    const upper = open()
    history.pushState({ page: 'next' }, '', '#next') // 라우터가 다음 화면을 쌓았다
    lower()
    upper()
    await settle()
    expect(page()).toBe('next')

    await pressBack()
    expect(page()).toBe('list')
    await pressBack()
    expect(page()).toBe('home')
  })

  it('넘어갔다 돌아온 화면에서 창을 열고 닫아도 그 자리에 머문다 — 더 뒤로 가면 스크롤이 옛 자리로 튄다', async () => {
    const release = open()
    history.pushState({ page: 'next' }, '', '#next')
    release()
    await settle()
    await pressBack()
    const here = JSON.stringify(history.state)

    const again = open()
    await settle()
    expect(JSON.stringify(history.state)).not.toBe(here)
    again()
    await settle()
    expect(JSON.stringify(history.state)).toBe(here)
    await pressBack()
    expect(page()).toBe('home')
  })

  it('뒤로 가기로 닫은 뒤 앞으로 가기를 눌러도 창은 열리지 않고, 다음 뒤로 가기는 앞 화면으로 간다', async () => {
    const onDismiss = vi.fn()
    open({ onDismiss })
    await pressBack()
    history.forward()
    await settle()
    expect(page()).toBe('list')
    expect(onDismiss).toHaveBeenCalledTimes(1)
    await pressBack()
    expect(page()).toBe('home')
  })

  it('라우터가 history.state를 베껴 다음 화면을 쌓아도 그 화면에서 뒤로 가 버리지 않는다', async () => {
    const release = open()
    history.pushState({ ...history.state, page: 'next' }, '', '#next')
    release()
    await settle()
    expect(page()).toBe('next')
  })

  it('뒤로 가기로 닫힌 뒤 release를 부르지 않는 순수 JS 코드도 갇히지 않는다', async () => {
    const onDismiss = vi.fn()
    createBackDismiss({ onDismiss })
    await pressBack()
    await pressBack()
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(page()).toBe('home')
  })
})
