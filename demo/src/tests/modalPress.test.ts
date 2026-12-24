import { createModalPress } from '@skills/modal-dialog/assets/createModalPress'

// 모달의 누름 규칙 — 바깥 누름으로 닫기, 창을 닫은 누름의 두 번째가 뒤 화면으로 떨어지지 않게 하기

const setup = () => {
  document.body.innerHTML = `
    <button id="behind">뒤 버튼</button>
    <dialog open><div class="modal-body"><input id="field" /><button id="ok">확인</button></div></dialog>`
  const dialog = document.querySelector('dialog')!
  const onBackdrop = vi.fn()
  const dispose = createModalPress({ dialog, onBackdrop })
  const got: string[] = []
  const behind = document.getElementById('behind')!
  for (const type of ['pointerdown', 'mousedown', 'click', 'dblclick']) behind.addEventListener(type, () => got.push(type))
  /** 한 번 누를 때 브라우저가 보내는 이벤트들 */
  const press = ({ target, x, y, count = 1 }: { target: Element; x: number; y: number; count?: number }) => {
    const at = { bubbles: true, cancelable: true, clientX: x, clientY: y, detail: count }
    target.dispatchEvent(new MouseEvent('pointerdown', { ...at, detail: 0 }))
    target.dispatchEvent(new MouseEvent('mousedown', at))
    target.dispatchEvent(new MouseEvent('click', at))
    if (count === 2) target.dispatchEvent(new MouseEvent('dblclick', at))
  }
  const ok = document.getElementById('ok')!
  ok.addEventListener('click', () => dialog.removeAttribute('open'))
  return { dialog, onBackdrop, dispose, behind, ok, got, press }
}

describe('createModalPress — 두 번째 누름', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.runAllTimers() // 걸어 둔 것이 다음 테스트로 새지 않게
    vi.useRealTimers()
  })

  it('창을 닫은 자리의 두 번째 누름은 뒤 화면에 아무 이벤트도 보내지 않는다 — pointerdown으로 움직이는 수량 버튼까지', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 200, y: 300 })
    press({ target: behind, x: 203, y: 298, count: 2 })
    expect(got).toEqual([])
  })

  it('횟수를 세지 않는 브라우저(터치에서 detail이 늘 1)에서도 같은 자리면 삼킨다', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 200, y: 300 })
    press({ target: behind, x: 200, y: 300, count: 1 })
    expect(got).toEqual([])
  })

  it('다른 자리를 누르면 바로 받고, 그 자리를 빠르게 이어 눌러도 모두 받는다', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 200, y: 300 })
    press({ target: behind, x: 600, y: 80, count: 1 })
    press({ target: behind, x: 600, y: 80, count: 2 })
    press({ target: behind, x: 600, y: 80, count: 3 })
    expect(got.filter((type) => type === 'click')).toHaveLength(3)
  })

  it('0.5초가 지나면 같은 자리도 받는다', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 200, y: 300 })
    vi.advanceTimersByTime(500)
    press({ target: behind, x: 200, y: 300 })
    expect(got).toEqual(['pointerdown', 'mousedown', 'click'])
  })

  it('창이 열려 있는 동안의 연속 누름은 막지 않는다 — 창 안의 수량 버튼을 빠르게 누를 수 있게', () => {
    const { dialog, press } = setup()
    const inside = vi.fn()
    const plus = document.createElement('button')
    plus.addEventListener('click', inside)
    dialog.append(plus)
    for (const count of [1, 2, 3]) press({ target: plus, x: 200, y: 300, count })
    expect(inside).toHaveBeenCalledTimes(3)
  })

  it('키보드로 누른 것은 삼키지 않는다 — 자리가 없는 클릭이다', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 5, y: 5 })
    behind.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }))
    expect(got).toEqual(['click'])
  })

  it('0.5초 안에 누르기 시작했으면 뗀 것이 그 뒤여도 끝까지 삼킨다 — 뒤 버튼이 click만 받지 않게', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 200, y: 300 })
    const at = { bubbles: true, cancelable: true, clientX: 200, clientY: 300 }
    vi.advanceTimersByTime(420)
    behind.dispatchEvent(new MouseEvent('pointerdown', at))
    behind.dispatchEvent(new MouseEvent('mousedown', { ...at, detail: 2 }))
    vi.advanceTimersByTime(100)
    behind.dispatchEvent(new MouseEvent('click', { ...at, detail: 2 }))
    behind.dispatchEvent(new MouseEvent('dblclick', { ...at, detail: 2 }))
    expect(got).toEqual([])
    vi.advanceTimersByTime(0)
    expect(vi.getTimerCount()).toBe(0)
    press({ target: behind, x: 200, y: 300 })
    expect(got).toEqual(['pointerdown', 'mousedown', 'click'])
  })

  it('삼킨 누름이 click 없이 끝났으면(길게 누르기·스크롤) 0.5초 뒤의 새 누름은 받는다', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 200, y: 300 })
    vi.advanceTimersByTime(300)
    behind.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 200, clientY: 300 }))
    vi.advanceTimersByTime(400)
    press({ target: behind, x: 200, y: 300 })
    expect(got).toEqual(['pointerdown', 'mousedown', 'click'])
  })

  it('라벨을 눌러 닫으면 브라우저가 안쪽 입력에 이어 보내는 click은 받는다 — 두 번째 누름이 아니라 첫 누름의 일이다', () => {
    const { dialog, press } = setup()
    const label = document.createElement('label')
    label.innerHTML = '<input type="radio" />낮은 가격순'
    label.addEventListener('click', () => dialog.removeAttribute('open'))
    dialog.append(label)
    const radio = label.querySelector('input')!
    const changed = vi.fn()
    radio.addEventListener('change', changed)
    // 실제 브라우저의 이어진 click은 같은 자리·detail 1로 온다. jsdom은 0으로 보내므로 직접 보낸다
    label.addEventListener('click', (event) => event.target === label && event.preventDefault())
    press({ target: label, x: 200, y: 300 })
    radio.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: 200, clientY: 300, detail: 1 }))
    expect(radio.checked).toBe(true)
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('자리를 모르는 누름(좌표가 0,0 — user-event 같은 테스트 도구)은 두 번째 누름으로 치지 않는다', () => {
    const { ok, behind, got, press } = setup()
    press({ target: ok, x: 0, y: 0 })
    press({ target: behind, x: 0, y: 0 })
    expect(got).toEqual(['pointerdown', 'mousedown', 'click'])
  })

  it('창이 문서에서 빠져도(조건부로 그리기·행 삭제) 삼키고, 0.5초 뒤에는 남기는 것이 없다', () => {
    const { ok, behind, dialog, dispose, got, press } = setup()
    ok.addEventListener('click', () => {
      dispose()
      dialog.setAttribute('open', '') // 닫지 않고 바로 떼어 낸 창
      dialog.remove()
    })
    press({ target: ok, x: 200, y: 300 })
    press({ target: behind, x: 200, y: 300, count: 2 })
    expect(got).toEqual([])
    vi.advanceTimersByTime(500)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('createModalPress — 바깥 누름으로 닫기', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.runAllTimers()
    vi.useRealTimers()
  })

  it('바깥을 누르면 알리고, 패널 안쪽을 누르면 알리지 않는다', () => {
    const { dialog, onBackdrop, press } = setup()
    press({ target: document.getElementById('field')!, x: 200, y: 200 })
    expect(onBackdrop).not.toHaveBeenCalled()
    press({ target: dialog, x: 20, y: 20 })
    expect(onBackdrop).toHaveBeenCalledTimes(1)
  })

  it('창 자신의 안쪽 여백이나 테두리를 누른 것은 바깥 누름이 아니다 — 여백을 dialog에 준 창에서도', () => {
    const { dialog, onBackdrop, press } = setup()
    dialog.getBoundingClientRect = () => new DOMRect(100, 100, 400, 300)
    press({ target: dialog, x: 110, y: 200 })
    expect(onBackdrop).not.toHaveBeenCalled()
    press({ target: dialog, x: 90, y: 200 })
    expect(onBackdrop).toHaveBeenCalledTimes(1)
  })

  it('안에서 누르기 시작해 밖에서 떼면 닫지 않는다 — 글자를 끌어 고르다 입력을 잃지 않게', () => {
    const { dialog, onBackdrop } = setup()
    document.getElementById('field')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })) // 누른 곳과 뗀 곳의 공통 조상이 target이 된다
    expect(onBackdrop).not.toHaveBeenCalled()
  })

  it('여는 버튼을 더블클릭한 두 번째 누름은 바깥 누름으로 치지 않는다', () => {
    const { dialog, onBackdrop, press } = setup()
    press({ target: dialog, x: 20, y: 20, count: 2 })
    expect(onBackdrop).not.toHaveBeenCalled()
  })

  it('정리하면 더 알리지 않는다', () => {
    const { dialog, onBackdrop, dispose, press } = setup()
    dispose()
    press({ target: dialog, x: 20, y: 20 })
    expect(onBackdrop).not.toHaveBeenCalled()
  })
})

describe('createModalPress — 창을 닫은 키', () => {
  /** 한 번 누를 때 브라우저가 보내는 키 이벤트 — keydown이 막히면 keypress는 오지 않는다. 뒤이은 기본 동작이 남아 있는지 돌려준다 */
  const pressKey = ({ from, to, key, repeat = false }: { from: Element; to: () => Element; key: string; repeat?: boolean }) => {
    const at = { bubbles: true, cancelable: true, key, repeat }
    if (!from.dispatchEvent(new KeyboardEvent('keydown', at))) return false
    return key === 'Escape' || to().dispatchEvent(new KeyboardEvent('keypress', at))
  }
  const closeOn = ({ key, stop = false }: { key: string; stop?: boolean }) => {
    const all = setup()
    const field = document.getElementById('field')!
    field.addEventListener('keydown', (event) => {
      if ((event as KeyboardEvent).key !== key) return
      if (stop) event.stopPropagation()
      all.dialog.removeAttribute('open')
    })
    return { ...all, field }
  }

  it('입력칸의 Enter로 저장하고 닫으면, 같은 Enter가 포커스를 돌려받은 여는 버튼을 누르지 않는다', () => {
    const { field, behind } = closeOn({ key: 'Enter' })
    expect(pressKey({ from: field, to: () => behind, key: 'Enter' })).toBe(false)
  })

  it('프로젝트가 keydown의 전파를 멈춰도 같다', () => {
    const { field, behind } = closeOn({ key: 'Enter', stop: true })
    expect(pressKey({ from: field, to: () => behind, key: 'Enter' })).toBe(false)
  })

  it('안쪽 창을 닫은 Esc가 바깥 창까지 닫지 않는다', () => {
    const { field, dialog } = closeOn({ key: 'Escape' })
    expect(pressKey({ from: field, to: () => dialog, key: 'Escape' })).toBe(false)
  })

  it('누른 채로 있어도(자동 반복) 막고, 떼었다 새로 누르면 받는다', () => {
    const { field, behind } = closeOn({ key: 'Enter' })
    pressKey({ from: field, to: () => behind, key: 'Enter' })
    expect(pressKey({ from: behind, to: () => behind, key: 'Enter', repeat: true })).toBe(false)
    expect(pressKey({ from: behind, to: () => behind, key: 'Enter' })).toBe(true)
  })

  it('창이 열려 있는 동안의 키와, 창이 닫혀 있을 때의 키는 막지 않는다', () => {
    const { field, behind, dialog } = closeOn({ key: 'Enter' })
    expect(pressKey({ from: field, to: () => field, key: 'a' })).toBe(true)
    dialog.removeAttribute('open')
    expect(pressKey({ from: behind, to: () => behind, key: 'Enter' })).toBe(true)
  })

  it('닫으면서 창을 지워도(조건부로 그리기) 막고, 그 뒤에는 남기는 것이 없다', () => {
    vi.useFakeTimers()
    const { behind, dialog, dispose } = setup()
    const field = document.getElementById('field')!
    field.addEventListener('keydown', () => {
      dialog.remove()
      dispose()
    })
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })
    // 떼어 낸 요소에서도 브라우저는 처음 정한 길(window까지)로 이벤트를 보낸다
    expect(field.dispatchEvent(event)).toBe(false)
    vi.runAllTimers()
    const remove = vi.spyOn(Event.prototype, 'preventDefault')
    pressKey({ from: behind, to: () => behind, key: 'Enter' })
    expect(remove).not.toHaveBeenCalled()
    remove.mockRestore()
    vi.useRealTimers()
  })
})
