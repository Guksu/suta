/* 업무 화면의 단축키 · 되돌리기 · 두 번 누름 막기 — 의존성 0. React 훅은 ScreenKitDeskFrame.tsx(useHotkeys·useUndo·usePressGate).
 * 버튼에 적은 쇠 이름과 여기의 이름이 같다: 'Enter' · '2' · 'H' · 'Ctrl+Z' · 'Shift+ArrowDown'. 맥의 Command도 'Ctrl+'다 */

type KeyParts = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>

/** 누른 쇠의 이름 — 글자쇠와 숫자는 자판의 자리(code)로 읽어 한글 자판('ㅋ')에서도 Ctrl+Z가 듣는다 */
export const keyName = ({ key, code, ctrlKey, metaKey, altKey, shiftKey }: KeyParts): string => {
  const base = /^Key[A-Z]$/.test(code) ? code.slice(3) : /^(?:Digit|Numpad)\d$/.test(code) ? code.slice(-1) : key
  return `${ctrlKey || metaKey ? 'Ctrl+' : ''}${altKey ? 'Alt+' : ''}${shiftKey ? 'Shift+' : ''}${base}`
}

type Target = {
  name: string
  tag: string
  /** input의 type */
  type?: string
  editable?: boolean
  /** 고른 줄처럼 판의 Enter를 그대로 들을 자리(data-hotkey-through) */
  through?: boolean
}

const TEXTLESS = new Set(['checkbox', 'radio', 'button', 'submit', 'range'])

/** 이 자리에서는 판의 단축키가 아니라 그 칸의 것인가 — 글자 칸은 Ctrl+K와 Escape만 판이 듣고, 다른 버튼의 Enter·스페이스는 그 버튼이 듣는다 */
export const ignoresHotkey = ({ name, tag, type = 'text', editable = false, through = false }: Target): boolean => {
  const writing = editable || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !TEXTLESS.has(type))
  if (writing) return name !== 'Ctrl+K' && name !== 'Escape'
  // 체크 상자와 라디오에서 Enter는 하는 일이 없다 — 확인을 켜고 바로 Enter로 처리할 수 있게 판에 넘긴다
  // 라디오의 화살표는 갈래를 옮기는 쇠다 — 판이 가져가면 고르려다 다음 줄로 넘어간다
  if (tag === 'INPUT' && (type === 'checkbox' || type === 'radio')) return name === ' ' || (type === 'radio' && name.startsWith('Arrow'))
  const pressable = tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || tag === 'INPUT'
  return pressable && !through && (name === 'Enter' || name === ' ')
}

/** 이 화면이 지금 쇠를 들을 차례인가 — 한 페이지에 업무 화면이 여럿이면 Enter 한 번에 모두가 처리한다.
 * 초점이 든 화면이 듣고, 초점이 아무 데도 없으면 창의 가운데를 덮은 화면이 듣는다. 크기가 0이면(아직 그리기 전) 듣는 것으로 본다 */
export const hearsHotkey = ({ focus, box, viewHeight }: { focus: 'inside' | 'outside' | 'none'; box: { top: number; bottom: number }; viewHeight: number }) =>
  focus === 'inside' || (focus === 'none' && (box.bottom <= box.top || (box.top <= viewHeight / 2 && box.bottom > viewHeight / 2)))

/** 처리한 뒤 hold(400ms) 안의 누름은 받지 않는다 — 다음 것이 같은 자리에 와서 두 번째 누름이 다른 일을 한다 */
export const pressAllowed = ({ last, now, hold = 400 }: { last: number | null; now: number; hold?: number }) => last === null || now - last >= hold

/** id는 되돌린 뒤 다시 고를 줄 — 되돌린 것이 어디로 돌아왔는지 눈으로 찾지 않게 */
export type UndoEntry<T> = { state: T; label: string; id?: string }

/** 되돌리기 쌓기 — 처리하기 앞의 상태와 한 일의 이름. limit을 넘으면 오래된 것부터 버린다 */
export const undoPush = <T>({ past, state, label, id, limit = 20 }: { past: readonly UndoEntry<T>[]; state: T; label: string; id?: string; limit?: number }): UndoEntry<T>[] =>
  [...past, id === undefined ? { state, label } : { state, label, id }].slice(-limit)

export const undoPop = <T>(past: readonly UndoEntry<T>[]): { entry: UndoEntry<T>; past: UndoEntry<T>[] } | null => (past.length === 0 ? null : { entry: past[past.length - 1], past: past.slice(0, -1) })

/** 줄에서 위아래·처음·끝. 화살표가 아니거나 줄이 비었으면 null */
export const listMove = ({ key, index, count }: { key: string; index: number; count: number }): number | null => {
  if (count === 0) return null
  if (key === 'ArrowDown') return Math.min(index + 1, count - 1)
  if (key === 'ArrowUp') return Math.max(index - 1, 0)
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}

/** 처리하는 동안 줄의 차례를 지킨다 — order는 정렬을 누른 때 세워 둔 id의 차례. 처리할 때마다 다시 세우면 방금 본 줄이 아래로 달아난다.
 * 세울 때 없던 줄은 끝에 선다. 다시 세우는 것은 사람이 정렬을 누르거나 화면을 새로 열 때뿐이다 */
export const keepOrder = <T extends { id: string }>({ items, order }: { items: readonly T[]; order: readonly string[] }): T[] => {
  const at = new Map(order.map((id, index) => [id, index]))
  return [...items].sort((a, b) => (at.get(a.id) ?? order.length) - (at.get(b.id) ?? order.length))
}

/** 처리한 다음 것 — 늘 줄(line)의 맨 앞. 중간의 것을 골라 처리했다고 그 뒤로 이어 가면 앞의 급한 것이 묻힌다.
 * later는 "나중에"로 미룬 것 — 건너뛰고, 모두 미뤘으면 그 가운데 맨 앞. 남은 것이 없으면 null */
export const nextInLine = ({ line, from, later = [] }: { line: readonly string[]; from: string; later?: readonly string[] }): string | null => {
  const rest = line.filter((id) => id !== from)
  return rest.find((id) => !later.includes(id)) ?? rest[0] ?? null
}

/** 줄이 보이게 하려면 목록을 얼마나 넘기나(px) — 이미 다 보이면 0, 위에 가렸으면 음수, 아래에 가렸으면 양수. 줄이 창보다 크면 줄의 처음을 맞춘다 */
export const scrollToShow = ({ start, end, viewStart, viewEnd }: { start: number; end: number; viewStart: number; viewEnd: number }): number => {
  if (start < viewStart || end - start > viewEnd - viewStart) return start - viewStart
  return end > viewEnd ? end - viewEnd : 0
}
