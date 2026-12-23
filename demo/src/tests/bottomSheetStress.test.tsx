import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { BottomSheet } from '@skills/bottom-sheet/assets/BottomSheet'
import { createSheetDrag } from '@skills/bottom-sheet/assets/createSheetDrag'

// 실무 에지 케이스 — 얌전한 조작과 견본 데이터에서는 드러나지 않는 것들:
// 끌다가 멈추기, 닫히는 시트를 다시 잡기, 끄는 중에 밖에서 닫히기, 겹친 시트를 한 번에 닫기, 공백 없는 긴 글자

// 실행 위치(저장소 루트·demo)와 무관하게 이 파일 기준으로 찾는다
const cssPath = resolve(__dirname, '../../../skills/suta/patterns/bottom-sheet/assets/bottom-sheet.css')
const css = readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** 선택자가 정확히 같은 규칙들의 선언을 모은다(미디어 쿼리 안의 같은 선택자 포함) */
const declarationsOf = (selector: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(',').some((part) => part.trim() === selector))
    .map(([, , body]) => body.replace(/\s+/g, ' ').trim())
    .join(' ')

const pointer = ({ el, type, y }: { el: HTMLElement; type: string; y: number }) => {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, clientY: y, button: 0 }))
}

describe('createSheetDrag — 거친 조작', () => {
  let sheet: HTMLElement
  let dismissed: number
  let snapped: number[]
  const cleanups: Array<() => void> = []

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    sheet = document.createElement('div')
    document.body.appendChild(sheet)
    dismissed = 0
    snapped = []
  })
  afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup())
    vi.useRealTimers()
    sheet.remove()
  })

  const register = ({ snaps }: { snaps?: number[] } = {}) => {
    cleanups.push(
      createSheetDrag({
        sheet,
        onDismiss: () => (dismissed += 1),
        snapOffsetsPx: snaps,
        onSnap: (offset) => snapped.push(offset),
      }),
    )
  }

  it('짧게 끈 뒤 손가락을 멈췄다가 놓으면 닫지 않는다 — 멈추기 전의 속도로 판정하지 않는다', () => {
    register()
    pointer({ el: sheet, type: 'pointerdown', y: 100 })
    vi.advanceTimersByTime(16)
    pointer({ el: sheet, type: 'pointermove', y: 112 })
    vi.advanceTimersByTime(10)
    pointer({ el: sheet, type: 'pointermove', y: 140 }) // 10ms에 28px — 던지는 속도
    vi.advanceTimersByTime(900) // 손가락을 댄 채 멈춰 있다
    pointer({ el: sheet, type: 'pointerup', y: 140 })
    expect(dismissed).toBe(0)
    expect(sheet.style.transform).toBe('')
  })

  it('스냅 — 마지막 스냅에서 조금 끈 뒤 멈췄다가 놓으면 던진 것으로 보지 않고 그 스냅으로 돌아간다', () => {
    sheet.style.transform = 'translateY(200px)'
    register({ snaps: [0, 200] })
    pointer({ el: sheet, type: 'pointerdown', y: 300 })
    vi.advanceTimersByTime(16)
    pointer({ el: sheet, type: 'pointermove', y: 320 })
    vi.advanceTimersByTime(900)
    pointer({ el: sheet, type: 'pointerup', y: 320 })
    expect(dismissed).toBe(0)
    expect(snapped).toEqual([200])
    expect(sheet.style.transform).toBe('translateY(200px)')
  })

  it('닫힌(닫히는 중인) 시트는 끌리지 않는다 — 내려가던 시트가 손가락 자리로 튀거나 닫기를 한 번 더 요청하지 않는다', () => {
    register()
    sheet.dataset.open = 'false'
    pointer({ el: sheet, type: 'pointerdown', y: 100 })
    pointer({ el: sheet, type: 'pointermove', y: 300 })
    expect(sheet.style.transition).toBe('')
    expect(sheet.style.transform).toBe('')
    pointer({ el: sheet, type: 'pointerup', y: 300 })
    expect(dismissed).toBe(0)
  })

  it('끄는 중에 밖에서 닫히면(뒤로 가기·부모) 끌기를 그만두고, 놓을 때 닫기를 다시 요청하지 않는다', () => {
    register()
    sheet.dataset.open = 'true'
    pointer({ el: sheet, type: 'pointerdown', y: 100 })
    pointer({ el: sheet, type: 'pointermove', y: 300 }) // 임계(120px)를 넘겼다
    sheet.dataset.open = 'false'
    pointer({ el: sheet, type: 'pointermove', y: 320 })
    // 인라인을 걷어야 CSS의 닫힘 자리(화면 밖)로 간다
    expect(sheet.style.transition).toBe('')
    expect(sheet.style.transform).toBe('')
    pointer({ el: sheet, type: 'pointerup', y: 320 })
    expect(dismissed).toBe(0)
  })

  it('스냅 — 끄는 중에 닫히면 놓은 뒤 인라인 transform이 남지 않는다(남으면 다음에 열 때 아래에서 올라오지 않고 그 자리에 바로 나타난다)', () => {
    sheet.style.transform = 'translateY(200px)'
    register({ snaps: [0, 200] })
    sheet.dataset.open = 'true'
    pointer({ el: sheet, type: 'pointerdown', y: 300 })
    vi.advanceTimersByTime(300)
    pointer({ el: sheet, type: 'pointermove', y: 240 })
    sheet.dataset.open = 'false'
    sheet.style.transform = '' // 래퍼가 닫을 때 인라인을 걷는다
    vi.advanceTimersByTime(300)
    pointer({ el: sheet, type: 'pointermove', y: 200 })
    pointer({ el: sheet, type: 'pointerup', y: 200 })
    expect(sheet.style.transform).toBe('')
    expect(snapped).toEqual([])
    expect(dismissed).toBe(0)
  })

  it('닫혔던 시트가 다시 열리면 전처럼 끌린다', () => {
    register()
    sheet.dataset.open = 'false'
    pointer({ el: sheet, type: 'pointerdown', y: 100 })
    pointer({ el: sheet, type: 'pointerup', y: 100 })
    sheet.dataset.open = 'true'
    pointer({ el: sheet, type: 'pointerdown', y: 100 })
    pointer({ el: sheet, type: 'pointermove', y: 300 })
    expect(sheet.style.transform).toBe('translateY(200px)')
    pointer({ el: sheet, type: 'pointerup', y: 300 })
    expect(dismissed).toBe(1)
  })
})

const Stack = ({ onClose }: { onClose?: () => void }) => {
  const [lower, setLower] = useState(false)
  const [upper, setUpper] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setLower((value) => !value)}>
        주문 옵션 열기
      </button>
      <BottomSheet
        open={lower}
        onClose={() => {
          setLower(false)
          onClose?.()
        }}
        label="주문 옵션"
      >
        <button type="button" onClick={() => setUpper(true)}>
          포장 옵션
        </button>
      </BottomSheet>
      <BottomSheet open={upper} onClose={() => setUpper(false)} label="포장 옵션">
        <button
          type="button"
          onClick={() => {
            setLower(false)
            setUpper(false)
          }}
        >
          주문 완료
        </button>
        <button type="button" onClick={() => setLower(false)}>
          아래 시트만 닫기
        </button>
      </BottomSheet>
    </>
  )
}

/** jsdom의 click은 포커스를 옮기지 않는다 — 실제 브라우저처럼 누른 버튼에 포커스를 준 뒤 누른다 */
const press = (name: string) => {
  const button = screen.getByText(name)
  button.focus()
  fireEvent.click(button)
}

describe('BottomSheet — 겹친 시트와 빠른 여닫기', () => {
  beforeEach(() => {
    // 스크롤바 15px: 잠그기 전 985, 잠근 뒤 1000
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      get: () => (document.body.style.overflow === 'hidden' ? 1000 : 985),
    })
  })
  afterEach(() => {
    // @ts-expect-error 테스트가 덮어쓴 값을 걷는다
    delete document.documentElement.clientWidth
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
  })

  it('시트 위 시트를 한 번에 닫아도 body 스크롤 잠금이 남지 않는다', () => {
    render(<Stack />)
    press('주문 옵션 열기')
    press('포장 옵션')
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.paddingRight).toBe('15px')

    press('주문 완료')
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingRight).toBe('')
  })

  it('아래 시트만 먼저 닫히면 위 시트가 열려 있는 동안은 잠긴 채이고, 마지막 시트가 닫힐 때 풀린다', () => {
    render(<Stack />)
    press('주문 옵션 열기')
    press('포장 옵션')
    press('아래 시트만 닫기')
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.paddingRight).toBe('15px')

    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingRight).toBe('')
  })

  it('시트 위 시트를 한 번에 닫으면 포커스가 닫힌 시트 안이 아니라 맨 처음 연 버튼으로 돌아간다', () => {
    render(<Stack />)
    press('주문 옵션 열기')
    press('포장 옵션')
    press('주문 완료')
    expect(document.activeElement).toBe(screen.getByText('주문 옵션 열기'))
  })

  it('열고 닫기를 여러 번 뒤집어도 잠금·포커스·Esc가 어긋나지 않는다', () => {
    const onClose = vi.fn()
    render(<Stack onClose={onClose} />)
    const opener = screen.getByText('주문 옵션 열기')
    opener.focus()
    for (let count = 0; count < 7; count += 1) fireEvent.click(opener) // 열림으로 끝난다
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingRight).toBe('')
    expect(document.activeElement).toBe(opener)

    // 닫힌 뒤의 Esc는 아무 시트에도 닿지 않는다 — 리스너가 남아 있지 않다
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('열린 채 언마운트되면(화면 전환) 잠금과 Esc 리스너를 푼다', () => {
    const onClose = vi.fn()
    const { unmount } = render(<Stack onClose={onClose} />)
    press('주문 옵션 열기')
    expect(document.body.style.overflow).toBe('hidden')

    unmount()
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingRight).toBe('')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('bottom-sheet.css — 최악 데이터', () => {
  it('공백 없는 긴 글자(주소·파일 이름)가 시트를 옆으로 스크롤되는 영역으로 만들지 않게 끊는다 — 버튼·flex 칸 안의 글자까지', () => {
    // break-word는 칸의 최소 폭을 줄이지 못해 버튼·flex 칸이 글자 길이만큼 늘어난다. anywhere여야 한다
    expect(declarationsOf('.bottom-sheet')).toMatch(/overflow-wrap: anywhere;/)
  })

  it('안쪽 스크롤 영역의 최대 높이에서 시트 위 테두리 1px을 뺀다 — 빼지 않으면 시트 자신이 1px 넘쳐 스크롤바가 하나 더 생긴다', () => {
    const maxHeight = /max-height: calc\(([^;]+)\);/.exec(declarationsOf('.sheet-scroll'))?.[1] ?? ''
    expect(maxHeight).toMatch(/- 1px/)
  })
})
