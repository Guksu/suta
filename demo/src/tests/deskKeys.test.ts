import { describe, expect, it } from 'vitest'
import { hearsHotkey, ignoresHotkey, keyName, listMove, pressAllowed, scrollToShow, undoPop, undoPush, type UndoEntry } from '@skills/screen-kit/assets/deskKeys'

const press = (over: Partial<{ key: string; code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }>) => keyName({ key: '', code: '', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...over })

describe('keyName — 버튼에 적은 이름과 같은 글자', () => {
  it('한글 자판에서도 글자쇠는 자판의 자리로 읽는다', () => {
    expect(press({ key: 'ㅋ', code: 'KeyZ', ctrlKey: true })).toBe('Ctrl+Z')
    expect(press({ key: 'z', code: 'KeyZ', metaKey: true })).toBe('Ctrl+Z')
    expect(press({ key: 'ㅗ', code: 'KeyH' })).toBe('H')
  })

  it('숫자는 윗줄과 오른쪽 숫자판이 같다', () => {
    expect(press({ key: '2', code: 'Digit2' })).toBe('2')
    expect(press({ key: '2', code: 'Numpad2' })).toBe('2')
    expect(press({ key: 'Enter', code: 'NumpadEnter' })).toBe('Enter')
  })

  it('누르고 있는 쇠를 앞에 붙인다. 글자쇠의 Shift도 구별한다', () => {
    expect(press({ key: 'ArrowDown', code: 'ArrowDown', shiftKey: true })).toBe('Shift+ArrowDown')
    expect(press({ key: 'Z', code: 'KeyZ', ctrlKey: true, shiftKey: true })).toBe('Ctrl+Shift+Z')
    expect(press({ key: 'Escape', code: 'Escape' })).toBe('Escape')
    expect(press({ key: '/', code: 'Slash' })).toBe('/')
  })
})

describe('ignoresHotkey — 입력칸과 버튼', () => {
  it('글자를 넣는 칸에서는 한 글자 쇠와 되돌리기를 가로채지 않는다', () => {
    expect(ignoresHotkey({ name: 'Ctrl+Z', tag: 'TEXTAREA' })).toBe(true)
    expect(ignoresHotkey({ name: '2', tag: 'INPUT', type: 'search' })).toBe(true)
    expect(ignoresHotkey({ name: 'H', tag: 'DIV', editable: true })).toBe(true)
    // 찾기로 가는 쇠와 나가는 쇠는 입력칸에서도 듣는다
    expect(ignoresHotkey({ name: 'Ctrl+K', tag: 'INPUT', type: 'text' })).toBe(false)
    expect(ignoresHotkey({ name: 'Escape', tag: 'INPUT', type: 'text' })).toBe(false)
  })

  it('체크 상자는 글자 칸이 아니다 — 되돌리기와 숫자가 듣고, 스페이스는 그 칸의 것이다', () => {
    expect(ignoresHotkey({ name: 'Ctrl+Z', tag: 'INPUT', type: 'checkbox' })).toBe(false)
    expect(ignoresHotkey({ name: ' ', tag: 'INPUT', type: 'checkbox' })).toBe(true)
    // 체크 상자에서 Enter는 하는 일이 없다 — "읽었어요"를 켜고 바로 Enter로 처리한다
    expect(ignoresHotkey({ name: 'Enter', tag: 'INPUT', type: 'checkbox' })).toBe(false)
    expect(ignoresHotkey({ name: 'Enter', tag: 'INPUT', type: 'submit' })).toBe(true)
  })

  it('다른 버튼에 초점이 있으면 Enter는 그 버튼의 것이다. 고른 줄(through)은 판의 Enter가 듣는다', () => {
    expect(ignoresHotkey({ name: 'Enter', tag: 'BUTTON' })).toBe(true)
    expect(ignoresHotkey({ name: 'Enter', tag: 'A' })).toBe(true)
    expect(ignoresHotkey({ name: 'Enter', tag: 'BUTTON', through: true })).toBe(false)
    expect(ignoresHotkey({ name: 'Enter', tag: 'BODY' })).toBe(false)
    expect(ignoresHotkey({ name: '2', tag: 'BUTTON' })).toBe(false)
  })
})

describe('hearsHotkey — 한 페이지에 업무 화면이 여럿일 때', () => {
  const box = { top: 0, bottom: 900 }
  it('초점이 있는 화면만 듣는다', () => {
    expect(hearsHotkey({ focus: 'inside', box: { top: 2000, bottom: 2900 }, viewHeight: 900 })).toBe(true)
    expect(hearsHotkey({ focus: 'outside', box, viewHeight: 900 })).toBe(false)
  })

  it('초점이 없으면 창의 가운데를 덮은 화면이 듣는다', () => {
    expect(hearsHotkey({ focus: 'none', box, viewHeight: 900 })).toBe(true)
    expect(hearsHotkey({ focus: 'none', box: { top: 500, bottom: 1400 }, viewHeight: 900 })).toBe(false)
    expect(hearsHotkey({ focus: 'none', box: { top: -500, bottom: 440 }, viewHeight: 900 })).toBe(false)
  })

  it('아직 자리를 잡지 않은 화면(크기 0)은 듣는다', () => {
    expect(hearsHotkey({ focus: 'none', box: { top: 0, bottom: 0 }, viewHeight: 768 })).toBe(true)
  })
})

describe('pressAllowed — 처리한 뒤 같은 자리의 두 번째 누름', () => {
  it('400ms 안의 누름은 받지 않는다', () => {
    expect(pressAllowed({ last: null, now: 10 })).toBe(true)
    expect(pressAllowed({ last: 1000, now: 1399 })).toBe(false)
    expect(pressAllowed({ last: 1000, now: 1400 })).toBe(true)
    expect(pressAllowed({ last: 1000, now: 1200, hold: 150 })).toBe(true)
  })
})

describe('되돌리기 쌓기', () => {
  it('나중 것부터 풀린다. 넘치면 오래된 것부터 버린다', () => {
    let past: UndoEntry<number>[] = []
    for (const state of [1, 2, 3, 4]) past = undoPush({ past, state, label: `일 ${state}`, limit: 3 })
    expect(past.map((entry) => entry.state)).toEqual([2, 3, 4])
    const popped = undoPop(past)!
    expect(popped.entry).toEqual({ state: 4, label: '일 4' })
    expect(popped.past.map((entry) => entry.state)).toEqual([2, 3])
    expect(undoPop([])).toBeNull()
  })

  it('되돌린 뒤 다시 고를 줄의 id를 함께 갖는다', () => {
    const past = undoPush({ past: [], state: 1, label: '58번 완료', id: 't58', limit: 3 })
    expect(undoPop(past)!.entry).toEqual({ state: 1, label: '58번 완료', id: 't58' })
  })
})

describe('listMove — 줄에서 위아래', () => {
  it('끝에서 멈추고, 아무것도 고르지 않았으면 첫 줄부터', () => {
    expect(listMove({ key: 'ArrowDown', index: 0, count: 3 })).toBe(1)
    expect(listMove({ key: 'ArrowDown', index: 2, count: 3 })).toBe(2)
    expect(listMove({ key: 'ArrowUp', index: -1, count: 3 })).toBe(0)
    expect(listMove({ key: 'End', index: 0, count: 3 })).toBe(2)
    expect(listMove({ key: 'a', index: 0, count: 3 })).toBeNull()
    expect(listMove({ key: 'ArrowDown', index: -1, count: 0 })).toBeNull()
  })
})

describe('scrollToShow — 고른 줄을 보이는 자리로', () => {
  const view = { viewStart: 72, viewEnd: 600 }
  it('다 보이면 그대로, 가린 만큼만 넘긴다', () => {
    expect(scrollToShow({ start: 100, end: 136, ...view })).toBe(0)
    expect(scrollToShow({ start: 580, end: 616, ...view })).toBe(16)
  })

  it('위에 붙은 머리 밑에 숨은 줄은 그 아래로 내린다', () => {
    expect(scrollToShow({ start: 40, end: 76, ...view })).toBe(-32)
  })

  it('줄이 창보다 크면 줄의 처음이 보인다', () => {
    expect(scrollToShow({ start: 300, end: 1000, ...view })).toBe(228)
  })
})
