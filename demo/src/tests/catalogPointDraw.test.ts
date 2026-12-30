import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPointLines } from '@skills/screen-kit/assets/catalogPointDraw'

/** jsdom은 자리를 재지 못한다 — 1440 화면에서 잰 것 같은 상자를 요소마다 준다 */
const box = (element: Element, [left, top, width, height]: number[]) => {
  element.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => null })
  Object.defineProperty(element, 'offsetHeight', { value: height, configurable: true })
}

const page = () => {
  document.body.innerHTML = `<section class="kit-point" style="--_look: web"><div class="kit-point-say"></div>
    <div class="kit-point-scene"><img class="kit-point-photo" data-on alt=""></div>
    <svg class="kit-point-wires"></svg><div class="kit-point-tags"><span></span><span></span></div>
    <dl class="kit-point-notes"><div class="kit-point-note" data-point="lip"></div><div class="kit-point-note" data-point="foot"></div></dl></section>`
  const root = document.querySelector<HTMLElement>('.kit-point')!
  const [lip, foot] = [...root.querySelectorAll<HTMLElement>('.kit-point-note')]
  box(root, [0, 0, 1440, 800])
  box(root.querySelector('.kit-point-say')!, [40, 40, 300, 100])
  box(root.querySelector('.kit-point-photo')!, [400, 100, 600, 600])
  box(lip, [60, 0, 220, 90])
  box(foot, [1160, 0, 220, 90])
  return { root, lip, foot }
}
const POINTS = [
  { id: 'lip', x: 0.2, y: 0.3 },
  { id: 'foot', x: 0.8, y: 0.7 },
]

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('createPointLines — React 없이 짚는 상세의 선을 긋는다', () => {
  it('글을 점의 높이에 놓고, 글 끝에서 14px 떨어진 자리부터 점까지 선을 긋는다', () => {
    const { root, lip, foot } = page()
    createPointLines({ root }).show({ points: POINTS })

    expect([lip.dataset.side, foot.dataset.side]).toEqual(['start', 'end'])
    expect([lip.style.getPropertyValue('--top'), foot.style.getPropertyValue('--top')]).toEqual(['267px', '507px'])
    const paths = [...root.querySelectorAll('.kit-point-wires path')].map((path) => path.getAttribute('d'))
    expect(paths).toHaveLength(2)
    expect(paths[0]).toMatch(/^M294 280/)
    expect(paths[1]).toMatch(/^M1146 520/)
    expect([...root.querySelectorAll('circle')].map((dot) => [dot.getAttribute('cx'), dot.getAttribute('cy')])).toEqual([
      ['520', '280'],
      ['880', '520'],
    ])
  })

  it('고른 것이 바뀌면 앞의 선을 지우고 다시 긋는다. 짚을 자리가 없으면 비운다', () => {
    const { root } = page()
    const lines = createPointLines({ root })
    lines.show({ points: POINTS })
    lines.show({ points: [POINTS[0]] })
    expect(root.querySelectorAll('.kit-point-wires path')).toHaveLength(1)
    lines.show({ points: [] })
    expect(root.querySelectorAll('.kit-point-wires path')).toHaveLength(0)
  })

  it('크기가 바뀌면 다시 재고, 멈추면 더 재지 않는다', () => {
    const observed: { fire: () => void; disconnect: () => void }[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect = vi.fn()
        observe = vi.fn()
        constructor(fire: () => void) {
          observed.push({ fire, disconnect: this.disconnect })
        }
      },
    )
    const { root } = page()
    const lines = createPointLines({ root })
    lines.show({ points: POINTS })
    box(root.querySelector('.kit-point-photo')!, [400, 100, 300, 300])
    observed[0].fire()
    expect(root.querySelector('circle')).toHaveAttribute('cx', '460')
    lines.stop()
    expect(observed[0].disconnect).toHaveBeenCalled()
  })
})
