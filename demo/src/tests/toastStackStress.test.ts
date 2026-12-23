import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createToastStack } from '@skills/toast-stack/assets/createToastStack'

// 실무 에지 케이스 — 얌전한 조작(하나씩 띄우고 기다림)에서는 드러나지 않던 것들
describe('createToastStack — 끼어들기·최악 데이터', () => {
  let stack: ReturnType<typeof createToastStack>
  const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { value: 40, configurable: true })
    stack = createToastStack({ durationMs: 3000, gapPx: 10 })
  })
  afterEach(() => {
    stack.destroy()
    if (originalOffsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight)
    vi.useRealTimers()
  })

  const toasts = () => [...document.querySelectorAll('.toast-item')] as HTMLElement[]
  /** 등장은 두 프레임 뒤에 시작된다 — 그만큼 흘려보낸다 */
  const passFrames = () => vi.advanceTimersByTime(50)

  it('띄우자마자 닫은 토스트는 화면에 나타나지 않는다', () => {
    // 닫힌 뒤에 등장 프레임이 돌아 entered가 되면, 닫은 토스트가 0.3초 동안 다 보였다가 툭 사라진다
    const dismiss = stack.show('바로 닫는 알림')
    dismiss()
    passFrames()
    expect(toasts().filter((toast) => toast.dataset.state === 'entered')).toHaveLength(0)
  })

  it('같은 틱에 한도를 넘겨 밀려난 토스트는 되살아나지 않는다 — 마지막 3개만 보인다', () => {
    for (let i = 1; i <= 5; i += 1) stack.show(`알림 ${i}`)
    passFrames()
    const entered = toasts().filter((toast) => toast.dataset.state === 'entered')
    expect(entered.map((toast) => toast.textContent)).toEqual(['알림 3', '알림 4', '알림 5'])
  })

  it('한 번도 보이지 않은 토스트는 퇴장을 기다리지 않고 지운다 — 999개를 한꺼번에 띄워도 문서에는 한도만큼만 남는다', () => {
    // 보이지 않는 토스트 996개가 퇴장 시간(0.6초) 동안 문서에 남으면, 띄울 때마다 전부를 다시 배치해 화면이 2초 넘게 멈춘다
    for (let i = 1; i <= 999; i += 1) stack.show(`알림 ${i}`)
    expect(toasts()).toHaveLength(3)
    expect(toasts().map((toast) => toast.textContent)).toEqual(['알림 997', '알림 998', '알림 999'])
  })

  it('이미 보인 토스트는 밀려날 때 흐려지며 나간다 — 곧바로 지우지 않는다', () => {
    stack.show('알림 1')
    passFrames()
    stack.show('알림 2')
    stack.show('알림 3')
    stack.show('알림 4')
    const first = toasts()[0]
    expect(first.textContent).toBe('알림 1')
    expect(first.dataset.state).toBe('exiting')
  })

  it('빈 문구는 띄우지 않는다 — 글자 없는 알약이 뜨지 않고, 떠 있던 토스트를 밀어내지도 않는다', () => {
    stack.show('알림 1')
    stack.show('알림 2')
    stack.show('알림 3')
    passFrames()
    const dismissEmpty = stack.show('')
    stack.show('   ')
    expect(toasts().map((toast) => toast.textContent)).toEqual(['알림 1', '알림 2', '알림 3'])
    expect(toasts().every((toast) => toast.dataset.state === 'entered')).toBe(true)
    // 돌려준 닫기 함수는 불러도 아무 일도 하지 않는다
    expect(() => dismissEmpty()).not.toThrow()
    expect(toasts()).toHaveLength(3)
  })
})

describe('toast-stack.css — 화면보다 긴 토스트', () => {
  // 정본 CSS를 파일로 읽는다 — jsdom은 레이아웃이 없어 높이를 잴 수 없으므로 선언이 있는지를 지킨다.
  // vitest는 demo/에서 돌지만 저장소 루트에서 --root demo로 돌려도 찾는다
  const cssPath = ['../skills', 'skills'].map((skills) => resolve(process.cwd(), skills, 'suta/patterns/toast-stack/assets/toast-stack.css')).find(existsSync)
  const css = readFileSync(cssPath ?? '', 'utf8')
  const itemRule = css.match(/\.toast-item\s*\{([^}]*)\}/)?.[1] ?? ''

  it('토스트 하나의 높이를 화면 높이 안으로 묶고 넘친 끝을 자른다 — 서버 오류 원문 같은 긴 문구의 앞머리가 화면 밖으로 나가지 않는다', () => {
    expect(itemRule).toMatch(/max-height:\s*calc\(100dvh\b/)
    expect(itemRule).toMatch(/overflow:\s*hidden/)
  })
})
