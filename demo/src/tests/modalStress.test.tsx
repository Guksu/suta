import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Modal } from '@skills/modal-dialog/assets/Modal'

// 실무 에지 케이스 — 닫히는 동안(닫힘 애니메이션 약 190ms)에 들어오는 조작과 이벤트, 공백 없는 긴 글자

// 실행 위치(저장소 루트·demo)와 무관하게 이 파일 기준으로 찾는다
const cssPath = resolve(__dirname, '../../../skills/suta/patterns/modal-dialog/assets/modal-dialog.css')
const css = readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

/** 선택자가 정확히 같은 규칙들의 선언을 모은다 */
const declarationsOf = (selector: string) =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(',').some((part) => part.trim() === selector))
    .map(([, , body]) => body.replace(/\s+/g, ' ').trim())
    .join(' ')

// jsdom은 showModal/close를 구현하지 않는다 — open 속성만 흉내 낸다
const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
})
const close = vi.fn(function (this: HTMLDialogElement) {
  this.removeAttribute('open')
})

const Harness = ({ onClose }: { onClose: () => void }) => {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(true)
  return (
    <>
      <button type="button" onClick={() => setOpen((value) => !value)}>
        여닫기
      </button>
      <button type="button" onClick={() => setMounted(false)}>
        화면 전환
      </button>
      {mounted && (
        <Modal
          open={open}
          onClose={() => {
            setOpen(false)
            onClose()
          }}
          labelledBy="title"
        >
          <h2 id="title">주문을 취소할까요?</h2>
          <button type="button" onClick={() => setOpen(false)}>
            돌아가기
          </button>
        </Modal>
      )}
    </>
  )
}

const dialogEl = () => document.querySelector('dialog')!

describe('Modal — 닫히는 동안 들어오는 조작', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = showModal
    HTMLDialogElement.prototype.close = close
  })
  beforeEach(() => {
    showModal.mockClear()
    close.mockClear()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('닫히는 중에 온 Esc(cancel)는 기본 닫힘만 막고 onClose를 다시 부르지 않는다', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    fireEvent.click(screen.getByText('여닫기'))
    fireEvent.click(screen.getByText('돌아가기')) // 닫힘 시작 — onClose를 거치지 않고 부모가 닫았다
    expect(dialogEl()).not.toHaveAttribute('open')

    const cancel = new Event('cancel', { cancelable: true })
    act(() => {
      dialogEl().dispatchEvent(cancel)
    })
    expect(cancel.defaultPrevented).toBe(true) // 애니메이션 없이 바로 닫히지는 않게
    expect(onClose).not.toHaveBeenCalled()
  })

  it('막을 수 없는 Esc(크롬의 두 번째 Esc)에도 onClose는 한 번만 부른다 — 뒤이어 오는 close가 알린다', () => {
    const onClose = vi.fn()
    const Stubborn = () => <Modal open onClose={onClose}>저장 중</Modal> // 닫기를 거부하는 부모
    render(<Stubborn />)
    act(() => {
      dialogEl().dispatchEvent(new Event('cancel', { cancelable: false }))
      dialogEl().removeAttribute('open') // 브라우저가 스스로 닫는다
      dialogEl().dispatchEvent(new Event('close'))
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(dialogEl()).toHaveAttribute('open') // 거부했으므로 다시 열린다
  })

  it('닫히는 중의 백드롭 클릭은 onClose를 다시 부르지 않는다', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    fireEvent.click(screen.getByText('여닫기'))
    fireEvent.click(dialogEl()) // 백드롭 → onClose 1회 → 닫힘 시작
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(dialogEl()) // 같은 자리를 한 번 더 눌렀다
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('닫히는 도중 다시 열면 바로 다시 연다 — 늦게 도는 마무리가 방금 연 창을 닫지 않는다', () => {
    render(<Harness onClose={() => {}} />)
    fireEvent.click(screen.getByText('여닫기'))
    fireEvent.click(screen.getByText('여닫기'))
    expect(dialogEl()).not.toHaveAttribute('open')

    fireEvent.click(screen.getByText('여닫기')) // 닫히는 도중 다시 연다
    act(() => {
      dialogEl().dispatchEvent(new Event('close')) // 앞선 close()의 이벤트가 다시 연 뒤에 도착한다
      vi.advanceTimersByTime(1000)
    })
    expect(dialogEl()).toHaveAttribute('open')
    expect(showModal).toHaveBeenCalledTimes(2)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('열고 닫기를 여러 번 뒤집은 뒤에도 마지막 상태대로 끝난다', () => {
    render(<Harness onClose={() => {}} />)
    for (let count = 0; count < 8; count += 1) fireEvent.click(screen.getByText('여닫기')) // 닫힘으로 끝난다
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(showModal).toHaveBeenCalledTimes(4)
    expect(close).toHaveBeenCalledTimes(4)
    expect(dialogEl()).not.toHaveAttribute('open')
  })

  it('창 버튼을 두 번 누르면 두 번째 누름은 뒤 화면의 버튼으로 떨어지지 않는다', () => {
    const behind = vi.fn()
    render(
      <>
        <button type="button" onClick={behind}>
          뒤 버튼
        </button>
        <Harness onClose={() => {}} />
      </>,
    )
    const at = { clientX: 200, clientY: 300 }
    fireEvent.click(screen.getByText('여닫기'))
    fireEvent.click(screen.getByText('돌아가기'), { ...at, detail: 1 })
    // 창이 닫혀 같은 자리의 두 번째 누름이 여기로 온다. 새 누름은 늘 pointerdown으로 시작한다
    screen.getByText('뒤 버튼').dispatchEvent(new MouseEvent('pointerdown', { ...at, bubbles: true, cancelable: true }))
    fireEvent.click(screen.getByText('뒤 버튼'), { ...at, detail: 2 })
    expect(behind).not.toHaveBeenCalled()
    screen.getByText('뒤 버튼').dispatchEvent(new MouseEvent('pointerdown', { clientX: 600, clientY: 80, bubbles: true, cancelable: true }))
    fireEvent.click(screen.getByText('뒤 버튼'), { clientX: 600, clientY: 80, detail: 1 }) // 닫히는 동안이라도 다른 자리는 새 누름이다
    expect(behind).toHaveBeenCalledTimes(1)
  })

  it('안쪽 파일 입력의 취소(cancel이 위로 올라온다)는 창을 닫지 않는다', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    fireEvent.click(screen.getByText('여닫기'))
    act(() => {
      screen.getByText('돌아가기').dispatchEvent(new Event('cancel', { bubbles: true }))
    })
    expect(onClose).not.toHaveBeenCalled()
    expect(dialogEl()).toHaveAttribute('open')
  })
})

describe('modal-dialog.css — 닫히는 동안과 최악 데이터', () => {
  it('닫히는 중인 창은 누름을 받지 않는다 — 사라지는 버튼이 한 번 더 눌려 확인 동작이 두 번 돌지 않게', () => {
    // 내용만 막는다. 창 자신까지 막으면 두 번째 누름이 뒤 화면의 버튼으로 떨어진다
    expect(declarationsOf('.modal:not([open]) .modal-body')).toMatch(/pointer-events: none;/)
    expect(declarationsOf('.modal:not([open])')).not.toMatch(/pointer-events/)
  })

  it('닫히는 동안 어두운 배경은 누름을 막지 않는다 — 창 밖의 버튼은 바로 눌린다', () => {
    expect(declarationsOf('.modal:not([open])::backdrop')).toMatch(/pointer-events: none;/)
  })

  it('close() 뒤에도 나가는 움직임이 보인다 — display와 맨 위 층을 움직임이 끝날 때까지 붙든다', () => {
    expect(declarationsOf('.modal')).toMatch(/display [^;]*allow-discrete/)
    expect(declarationsOf('.modal')).toMatch(/overlay [^;]*allow-discrete/)
    // 맨 위 층을 붙들지 못하는 브라우저에서도 제자리에 남는다
    expect(declarationsOf('.modal')).toMatch(/position: fixed; inset: 0; margin: auto;/)
  })

  it('여는 동안에는 display를 전이하지 않는다 — 나가는 움직임이 끝나는 순간 다시 열면 첫 프레임이 none이라 포커스가 body로 떨어진다', () => {
    expect(declarationsOf('.modal[open]')).toMatch(/transition-property: opacity, transform;/)
    expect(declarationsOf('.modal[open]::backdrop')).toMatch(/transition-property: opacity;/)
  })

  it('공백 없는 긴 글자를 버튼·flex 칸 안에서도 끊는다 — 버튼이 글자 길이만큼 늘어나 패널 밖으로 나가지 않게', () => {
    // break-word는 칸의 최소 폭을 줄이지 못한다. anywhere여야 버튼 줄이 패널 폭 안에서 줄어든다
    expect(declarationsOf('.modal-body')).toMatch(/overflow-wrap: anywhere;/)
  })
})

describe('modal-dialog.css — 뒤 화면 스크롤과 상자', () => {
  it('휠이 뒤 화면으로 이어지지 않게 창과 배경에서 끊는다', () => {
    expect(declarationsOf('.modal')).toMatch(/overscroll-behavior: contain;/)
    expect(declarationsOf('.modal::backdrop')).toMatch(/overflow: hidden; overscroll-behavior: contain;/)
  })

  it('html·body의 overflow를 건드리지 않는다 — body에 overflow-x가 있는 페이지에서 sticky 머리가 사라지고 자리가 튄다', () => {
    expect(css).not.toMatch(/(^|[\s},])(html|body)\b/)
  })

  it('전역 box-sizing 초기화가 없는 프로젝트에서도 끝까지 스크롤된다', () => {
    expect(declarationsOf('.modal')).toMatch(/box-sizing: border-box;/)
    expect(declarationsOf('.modal-body')).toMatch(/box-sizing: border-box;/)
  })
})
