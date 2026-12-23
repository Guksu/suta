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
    expect(dialogEl()).toHaveAttribute('data-closing')

    const cancel = new Event('cancel', { cancelable: true })
    act(() => {
      dialogEl().dispatchEvent(cancel)
    })
    expect(cancel.defaultPrevented).toBe(true) // 애니메이션 없이 바로 닫히지는 않게
    expect(onClose).not.toHaveBeenCalled()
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

  it('닫히는 중에 안쪽 요소의 animationend가 올라와도 닫힘을 앞당기지 않는다 — 창 자신의 애니메이션이 끝나야 닫는다', () => {
    render(<Harness onClose={() => {}} />)
    fireEvent.click(screen.getByText('여닫기'))
    fireEvent.click(screen.getByText('돌아가기'))

    fireEvent.animationEnd(screen.getByText('돌아가기')) // 버튼 안 스피너·체크 표시의 애니메이션이 끝났다
    expect(close).not.toHaveBeenCalled()
    expect(dialogEl()).toHaveAttribute('data-closing')

    fireEvent.animationEnd(dialogEl())
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('닫히는 도중 다시 열면 data-closing을 걷고 닫지 않는다 — 폴백 타이머도 남지 않는다', () => {
    render(<Harness onClose={() => {}} />)
    fireEvent.click(screen.getByText('여닫기'))
    fireEvent.click(screen.getByText('여닫기'))
    expect(dialogEl()).toHaveAttribute('data-closing')

    fireEvent.click(screen.getByText('여닫기')) // 닫히는 도중 다시 연다
    expect(dialogEl()).not.toHaveAttribute('data-closing')
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    fireEvent.animationEnd(dialogEl()) // 다시 열리는 애니메이션의 끝 — 닫힘 리스너가 남아 있으면 여기서 닫힌다
    expect(close).not.toHaveBeenCalled()
    expect(dialogEl()).toHaveAttribute('open')
    expect(showModal).toHaveBeenCalledTimes(1) // 창은 닫힌 적이 없다
  })

  it('열고 닫기를 여러 번 뒤집은 뒤에도 마지막 상태대로 끝난다', () => {
    render(<Harness onClose={() => {}} />)
    for (let count = 0; count < 8; count += 1) fireEvent.click(screen.getByText('여닫기')) // 닫힘으로 끝난다
    expect(dialogEl()).toHaveAttribute('data-closing')
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(close).toHaveBeenCalledTimes(1)
    expect(dialogEl()).not.toHaveAttribute('open')
    expect(dialogEl()).not.toHaveAttribute('data-closing')
  })

  it('닫히는 도중 언마운트되면(화면 전환) 폴백 타이머가 남지 않는다', () => {
    render(<Harness onClose={() => {}} />)
    fireEvent.click(screen.getByText('여닫기'))
    fireEvent.click(screen.getByText('돌아가기'))
    fireEvent.click(screen.getByText('화면 전환'))
    expect(document.querySelector('dialog')).toBeNull()
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(close).not.toHaveBeenCalled()
  })
})

describe('modal-dialog.css — 닫히는 동안과 최악 데이터', () => {
  it('닫히는 중인 창은 누름을 받지 않는다 — 사라지는 버튼이 한 번 더 눌려 확인 동작이 두 번 돌지 않게', () => {
    expect(declarationsOf('.modal[data-closing]')).toMatch(/pointer-events: none;/)
  })

  it('공백 없는 긴 글자를 버튼·flex 칸 안에서도 끊는다 — 버튼이 글자 길이만큼 늘어나 패널 밖으로 나가지 않게', () => {
    // break-word는 칸의 최소 폭을 줄이지 못한다. anywhere여야 버튼 줄이 패널 폭 안에서 줄어든다
    expect(declarationsOf('.modal-body')).toMatch(/overflow-wrap: anywhere;/)
  })
})
