import { createBackDismiss } from '@skills/bottom-sheet/assets/createBackDismiss'

/**
 * 걸려 있는 작업을 모두 흘려보낸다. 정한 시간(20ms)을 기다리면 기계가 바쁠 때 뒤로 가기가 그 안에 끝나지 않는다.
 * 0ms 타이머는 건 순서대로 돌므로, 한 바퀴를 돌면 앞서 건 작업은 기계가 느려도 끝나 있다.
 * 가장 긴 길이 세 바퀴다 — 닫힐 때 항목 걷기를 예약하고(1), jsdom의 history.back()이 작업 둘을 이어 건 뒤 popstate를 낸다(2·3)
 */
const settle = async () => {
  for (let turn = 0; turn < 3; turn += 1) await new Promise((resolve) => setTimeout(resolve, 0))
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
