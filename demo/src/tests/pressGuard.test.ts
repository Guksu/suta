import { createPressGuard, dropDragClick } from '@skills/modal-dialog/assets/createPressGuard'

// 창을 닫은 누름의 두 번째 — <dialog>가 아닌 창(시트·드로어·사진 창)에서도 뒤 화면으로 떨어지지 않게 하기.
// <dialog>로 쓸 때의 세부(라벨·경계 시간·키보드)는 modalPress.test.ts가 본다

/** 한 번 누를 때 브라우저가 보내는 이벤트들. to를 주면 그 자리까지 끌고 나서 뗀다 */
const press = ({ target, x, y, to = { x, y } }: { target: Element; x: number; y: number; to?: { x: number; y: number } }) => {
  const at = { bubbles: true, cancelable: true, clientX: x, clientY: y, detail: 1 }
  target.dispatchEvent(new MouseEvent('pointerdown', { ...at, detail: 0 }))
  target.dispatchEvent(new MouseEvent('mousedown', at))
  target.dispatchEvent(new MouseEvent('pointerup', { ...at, clientX: to.x, clientY: to.y, detail: 0 }))
  target.dispatchEvent(new MouseEvent('click', { ...at, clientX: to.x, clientY: to.y }))
}

const setup = () => {
  document.body.innerHTML = `
    <button id="behind">뒤 버튼</button>
    <div id="backdrop"></div>
    <section id="panel" data-open="true"><button id="add">담기</button></section>`
  const [behind, backdrop, panel, add] = ['behind', 'backdrop', 'panel', 'add'].map((id) => document.getElementById(id)!)
  const dispose = createPressGuard({ targets: [panel, backdrop], isOpen: () => panel.dataset.open === 'true' })
  const got: string[] = []
  for (const type of ['pointerdown', 'mousedown', 'click']) behind.addEventListener(type, () => got.push(type))
  const close = () => (panel.dataset.open = 'false')
  return { behind, backdrop, panel, add, got, close, dispose }
}

describe('createPressGuard — <dialog>가 아닌 창', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.runAllTimers() // 걸어 둔 것이 다음 테스트로 새지 않게
    vi.useRealTimers()
  })

  it('창 안의 버튼으로 닫아도, 창 밖의 배경막으로 닫아도 같은 자리의 두 번째 누름을 삼킨다', () => {
    for (const from of ['add', 'backdrop'] as const) {
      const all = setup()
      all[from].addEventListener('click', all.close)
      press({ target: all[from], x: 200, y: 300 })
      press({ target: all.behind, x: 204, y: 297 })
      expect(all.got).toEqual([])
    }
  })

  it('닫히는 동안 아직 보이는 창의 버튼에 떨어진 두 번째 누름도 삼킨다 — 담기가 두 번 돌지 않게', () => {
    const { add, close } = setup()
    const added = vi.fn(close)
    add.addEventListener('click', added)
    press({ target: add, x: 200, y: 300 })
    press({ target: add, x: 200, y: 300 })
    expect(added).toHaveBeenCalledTimes(1)
  })

  it('부모가 닫기를 거부해 창이 열려 있으면 다음 누름을 막지 않는다', () => {
    const { backdrop } = setup()
    const asked = vi.fn()
    backdrop.addEventListener('click', asked)
    press({ target: backdrop, x: 200, y: 300 })
    press({ target: backdrop, x: 200, y: 300 })
    expect(asked).toHaveBeenCalledTimes(2)
  })

  it('끌기가 남긴 click은 걷어 낸다 — 창이 늦게 닫혀도 손을 뗀 자리를 바로 누를 수 있다', () => {
    const { panel, behind, got, close } = setup()
    // 끌기 코드는 손을 떼는 순간 dropDragClick을 부르고, 부모는 한 박자 늦게 닫는다(라우터·전환·저장 뒤 닫기)
    panel.addEventListener('pointerup', () => {
      dropDragClick()
      setTimeout(close, 0)
    })
    press({ target: panel, x: 200, y: 300, to: { x: 200, y: 460 } })
    vi.advanceTimersByTime(150)
    press({ target: behind, x: 200, y: 460 })
    expect(got).toEqual(['pointerdown', 'mousedown', 'click'])
  })

  it('걷어 내는 것은 그 click 하나뿐이다 — 다음 누름과 키보드 click은 지나간다', () => {
    const { behind, got } = setup()
    dropDragClick()
    behind.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })) // Enter로 누른 click
    expect(got).toEqual(['click'])
    behind.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: 5, clientY: 5 }))
    expect(got).toEqual(['click'])
    dropDragClick() // 터치로 멀리 끌면 click이 오지 않는다 — 새로 누르기 시작하면 그만둔다
    press({ target: behind, x: 5, y: 5 })
    expect(got).toEqual(['click', 'pointerdown', 'mousedown', 'click'])
  })

  it('라벨이 든 행의 click으로 닫으면, 브라우저가 안쪽 입력에 이어 보낸 click이 와도 두 번째 누름을 삼킨다', () => {
    const { panel, behind, got, close } = setup()
    panel.insertAdjacentHTML('beforeend', '<ul><li><label id="row">매운맛 <input type="radio" id="radio"></label></li></ul>')
    panel.querySelector('li')!.addEventListener('click', close)
    press({ target: document.getElementById('row')!, x: 200, y: 300 }) // jsdom이 이어 보내는 click에는 자리가 없다
    document.getElementById('radio')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: 200, clientY: 300 }))
    press({ target: behind, x: 200, y: 300 })
    expect(got).toEqual([])
  })

  it('누른 채 버튼 안에서 미끄러졌어도 click으로 닫았으면 두 번째 누름을 삼킨다', () => {
    const { add, behind, got, close } = setup()
    add.addEventListener('click', close)
    press({ target: add, x: 200, y: 300, to: { x: 240, y: 300 } })
    press({ target: behind, x: 240, y: 300 })
    expect(got).toEqual([])
  })

  it('창이 열림 표시를 그대로 둔 채 문서에서 빠져도(조건부로 그리기) 삼킨다', () => {
    const { add, panel, backdrop, behind, got, dispose } = setup()
    add.addEventListener('click', () => {
      dispose()
      panel.remove()
      backdrop.remove()
    })
    press({ target: add, x: 200, y: 300 })
    press({ target: behind, x: 200, y: 300 })
    expect(got).toEqual([])
    vi.advanceTimersByTime(500)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('정리한 뒤의 누름은 보지 않는다', () => {
    const { add, behind, got, close, dispose } = setup()
    add.addEventListener('click', close)
    dispose()
    press({ target: add, x: 200, y: 300 })
    press({ target: behind, x: 200, y: 300 })
    expect(got).toEqual(['pointerdown', 'mousedown', 'click'])
  })
})
