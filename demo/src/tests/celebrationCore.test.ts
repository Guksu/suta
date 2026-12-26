import { burstPieces, guardAction } from '@skills/celebration/assets/createCelebration'

describe('burstPieces — 한 번 터지는 조각의 궤적', () => {
  it('개수만큼 만들고, 같은 seed면 같은 궤적이다(새로 그릴 때마다 모양이 바뀌지 않는다)', () => {
    const a = burstPieces({ count: 14, seed: 7 })
    expect(a).toHaveLength(14)
    expect(burstPieces({ count: 14, seed: 7 })).toEqual(a)
    expect(burstPieces({ count: 14, seed: 8 })).not.toEqual(a)
  })

  it('조각은 위와 양옆으로 퍼진다 — 아래(제목·보상 글자 쪽)로는 거의 내려가지 않는다', () => {
    const pieces = burstPieces({ count: 16, seed: 3, maxDistance: 140 })
    expect(pieces.some((p) => p.x > 20)).toBe(true)
    expect(pieces.some((p) => p.x < -20)).toBe(true)
    expect(pieces.some((p) => p.y < -20)).toBe(true)
    for (const p of pieces) expect(p.y).toBeLessThanOrEqual(140 * 0.3)
  })

  it('날아가는 거리는 정한 범위 안이고, 시작 지연은 짧다(축하가 한 박자로 끝난다)', () => {
    for (const p of burstPieces({ count: 24, seed: 11, minDistance: 70, maxDistance: 150 })) {
      const distance = Math.hypot(p.x, p.y)
      expect(distance).toBeGreaterThanOrEqual(70 - 0.01)
      expect(distance).toBeLessThanOrEqual(150 + 0.01)
      expect(p.delayMs).toBeGreaterThanOrEqual(0)
      expect(p.delayMs).toBeLessThanOrEqual(120)
    }
  })

  it('색은 세 가지를 돌아가며 쓴다 — 보상 색·강조색·은색', () => {
    const tones = burstPieces({ count: 6, seed: 1 }).map((p) => p.tone)
    expect(tones).toEqual([0, 1, 2, 0, 1, 2])
  })

  it('0개면 빈 배열이다', () => {
    expect(burstPieces({ count: 0, seed: 1 })).toEqual([])
  })
})

describe('guardAction — 축하의 버튼 하나를 지킨다', () => {
  const setup = () => {
    document.body.innerHTML = `
      <dialog open tabindex="-1"><h2>레벨 업</h2><button id="action">확인</button></dialog>`
    const dialog = document.querySelector('dialog')!
    const action = document.querySelector<HTMLButtonElement>('#action')!
    const onAction = vi.fn()
    action.addEventListener('click', onAction)
    const dispose = guardAction({ dialog, action })
    const click = (detail: number) => action.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }))
    const keydown = (init: KeyboardEventInit) => {
      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
      action.dispatchEvent(event)
      return event.defaultPrevented
    }
    return { dialog, action, onAction, dispose, click, keydown }
  }

  it('여는 버튼을 더블클릭한 두 번째는 받지 않고, 첫 누름과 키보드(detail 0)는 받는다', () => {
    const { onAction, click } = setup()
    click(2)
    expect(onAction).not.toHaveBeenCalled()
    click(1)
    click(0)
    expect(onAction).toHaveBeenCalledTimes(2)
  })

  it('여는 버튼에서 누르고 있던 Enter의 자동 반복만 막는다 — 새로 누른 Enter와 방향키는 그대로다', () => {
    const { keydown } = setup()
    expect(keydown({ key: 'Enter', repeat: true })).toBe(true)
    expect(keydown({ key: 'Enter' })).toBe(false)
    expect(keydown({ key: 'ArrowDown', repeat: true })).toBe(false)
  })

  it('패널의 빈 곳을 눌러 창이 포커스를 받으면 버튼에 돌려준다 — Enter로 이어 가고 PageDown이 뒤 화면을 굴리지 않게', () => {
    const { dialog, action } = setup()
    action.focus()
    dialog.focus()
    expect(document.activeElement).toBe(action)
  })

  it('정리하면 더 지키지 않는다', () => {
    const { dialog, onAction, dispose, click, keydown } = setup()
    dispose()
    click(2)
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(keydown({ key: 'Enter', repeat: true })).toBe(false)
    dialog.focus()
    expect(document.activeElement).toBe(dialog)
  })
})
