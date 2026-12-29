/* 업무 화면의 바깥 틀 일곱과 일하는 자리 — screen-kit-desk-frame.css·screen-kit-desk-work.css·screen-kit-desk-work-look.css의 React 래퍼와, 되돌리기·단축키·두 번 누름 막기 훅.
 * 마크업과 접근성만 갖는다. 셈은 deskBoard.ts, 쇠 이름과 되돌리기 쌓기는 deskKeys.ts.
 * 가운데 판은 ScreenKitDeskBoard.tsx(lanes·stages·tickets) · ScreenKitDeskBoardList.tsx(queue·case) · ScreenKitDeskBoardMap.tsx(seats·span·route). */
import { createContext, Fragment, useContext, useEffect, useId, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef, CSSProperties, FormEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from 'react'
import { hearsHotkey, ignoresHotkey, keyName, pressAllowed, scrollToShow, undoPop, undoPush } from './deskKeys'
import type { UndoEntry } from './deskKeys'
// 부르는 차례가 곧 쌓이는 차례다 — 바뀌면 버튼 높이와 찾기 칸 폭이 틀어진다
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-desk.css'
import './screen-kit-desk-frame.css'
import './screen-kit-desk-work.css'
import './screen-kit-desk-work-look.css'

/* ---------------- 훅 ---------------- */

/** 되돌리기 — act(한 일의 이름, 다음 상태, 그 줄의 id)로 바꾸고 undo로 되돌린다. undo는 되돌린 일 { label, id }를 돌려준다(없으면 null)
 * — id로 그 줄을 다시 고르고, label로 "58번 완료를 되돌렸어요"를 보인다. 상태는 처리마다 새 객체여야 한다(제자리에서 고치지 않는다) */
export const useUndo = <T,>(initial: T | (() => T), limit = 20) => {
  const [held, setHeld] = useState<{ state: T; past: UndoEntry<T>[]; undone: string | null }>(() => ({ state: initial instanceof Function ? initial() : initial, past: [], undone: null }))
  const act = (label: string, next: T | ((state: T) => T), id?: string) =>
    setHeld((now) => {
      const state = next instanceof Function ? next(now.state) : next
      return state === now.state ? now : { state, past: undoPush({ past: now.past, state: now.state, label, id, limit }), undone: null }
    })
  const undo = (): { label: string; id?: string } | null => {
    setHeld((now) => {
      const back = undoPop(now.past)
      return back ? { state: back.entry.state, past: back.past, undone: back.entry.label } : now
    })
    const last = held.past.at(-1)
    return last ? { label: last.label, id: last.id } : null
  }
  /** 되돌릴 것이 아닌 변화(고른 줄·시간이 흐름) — 쌓지 않는다 */
  const patch = (next: (state: T) => T) => setHeld((now) => ({ ...now, state: next(now.state) }))
  return { state: held.state, act, undo, patch, count: held.past.length, last: held.past.at(-1)?.label ?? null, undone: held.undone }
}

/** 처리한 뒤 400ms 안의 누름을 버린다 — press(() => 완료하기()). 버튼과 단축키가 같은 press를 함께 써야 한다 */
export const usePressGate = (hold = 400) => {
  const last = useRef<number | null>(null)
  return (run: () => void) => {
    const now = performance.now()
    if (!pressAllowed({ last: last.current, now, hold })) return
    last.current = now
    run()
  }
}

/** 화면의 단축키 — { Enter: 처리, 'Ctrl+Z': 되돌리기, ArrowDown: 다음 }. 화면을 열자마자 듣고, 글자 칸·다른 버튼·열린 메뉴의 쇠는 가져가지 않는다.
 * 누르고 있어 되풀이되는 쇠는 화살표와 되돌리기만 듣는다(Enter를 누르고 있으면 줄이 통째로 처리된다).
 * within — 화면의 바깥 요소. 한 페이지에 업무 화면이 여럿이면(소개 페이지·나란히 연 창) 꼭 넘긴다. 없으면 모두가 같은 Enter를 듣는다 */
export const useHotkeys = (keys: Record<string, (() => void) | undefined>, { within }: { within?: RefObject<HTMLElement | null> } = {}) => {
  const latest = useRef({ keys, within })
  useEffect(function 최신쇠() {
    latest.current = { keys, within }
  })
  useEffect(function 단축키듣기() {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return
      const name = keyName(event)
      const run = latest.current.keys[name]
      if (!run) return
      const box = latest.current.within?.current
      const held = document.activeElement
      const focus = !held || held === document.body ? 'none' : box?.contains(held) ? 'inside' : 'outside'
      if (box && !hearsHotkey({ focus, box: box.getBoundingClientRect(), viewHeight: window.innerHeight })) return
      if (event.repeat && !name.includes('Arrow') && name !== 'Ctrl+Z') return
      const target = event.target instanceof HTMLElement ? event.target : document.body
      if (target.closest('[role="menu"], [role="listbox"], dialog')) return
      const through = target.closest('[data-hotkey-through]') !== null
      if (ignoresHotkey({ name, tag: target.tagName, type: (target as HTMLInputElement).type, editable: target.isContentEditable, through })) return
      event.preventDefault()
      run()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}

/** 옆으로 넘기는 시간판을 열 때 지금(또는 볼 자리)이 창 안에 있게 — at은 판 폭의 비율(0~1) */
export const useShowNow = ({ ref, at, axis }: { ref: RefObject<HTMLElement | null>; at?: number; axis?: string }) => {
  const first = useRef(at)
  useEffect(
    function 지금보이기() {
      const box = ref.current
      if (!box || first.current === undefined || box.scrollWidth <= box.clientWidth + 1) return
      box.scrollLeft = first.current * box.scrollWidth - box.clientWidth * 0.35
    },
    [ref, axis],
  )
}

/** 고른 것이 바뀌면 그 줄을 보이는 자리로 — 초점이 목록 안에 있었으면(처리돼 사라진 줄이라도) 초점도 새 줄로 옮긴다 */
export const useFollow = ({ ref, current }: { ref: RefObject<HTMLElement | null>; current: string | null | undefined }) => {
  const inside = useRef(false)
  useEffect(
    function 초점지켜보기() {
      const box = ref.current
      if (!box) return
      const onIn = () => (inside.current = true)
      const onOut = (event: FocusEvent) => {
        if (event.relatedTarget instanceof Node && !box.contains(event.relatedTarget)) inside.current = false
      }
      const onDown = (event: PointerEvent) => {
        if (event.target instanceof Node && !box.contains(event.target)) inside.current = false
      }
      box.addEventListener('focusin', onIn)
      box.addEventListener('focusout', onOut)
      document.addEventListener('pointerdown', onDown, true)
      return () => {
        box.removeEventListener('focusin', onIn)
        box.removeEventListener('focusout', onOut)
        document.removeEventListener('pointerdown', onDown, true)
      }
    },
    [ref],
  )
  useEffect(
    function 고른줄따라가기() {
      const box = ref.current
      if (!box || !current) return
      const row = box.querySelector<HTMLElement>(`[data-id="${CSS.escape(current)}"]`)
      if (!row) return
      const line = row.closest('tr, li') ?? row
      // scrollIntoView는 바깥 페이지까지 끌고 간다 — 목록 칸만 넘긴다. 줄 전체가, 위에 붙은 표 머리와 묶음 이름 아래로 보이게
      if (box.scrollHeight > box.clientHeight) {
        const { top, bottom } = line.getBoundingClientRect()
        const view = box.getBoundingClientRect()
        const stuck = parseFloat(getComputedStyle(box).scrollPaddingBlockStart) || 0
        box.scrollTop += scrollToShow({ start: top, end: bottom, viewStart: view.top + stuck, viewEnd: view.top + box.clientHeight })
      }
      // 그 줄 안의 다른 것(역할 고르기·행 메뉴)을 쓰던 초점은 뺏지 않는다
      if (inside.current && !line.contains(document.activeElement)) row.focus({ preventScroll: true })
    },
    [ref, current],
  )
}

/** 결과 한 줄을 잠깐만 — hold(5초)가 지나면 null. 글자일 때만 센다(노드는 쓰는 쪽이 지운다). 되돌리기는 도구 줄에 늘 있으므로 결과가 사라져도 길은 남는다 */
export const useBrief = (text: ReactNode, hold = 5000) => {
  const [gone, setGone] = useState<ReactNode>(null)
  if (gone !== null && gone !== text) setGone(null)
  useEffect(
    function 잠시뒤지우기() {
      if (typeof text !== 'string' || !text) return
      const timer = setTimeout(() => setGone(text), hold)
      return () => clearTimeout(timer)
    },
    [text, hold],
  )
  return gone !== null && gone === text ? null : text
}

/* ---------------- 작은 부품 ---------------- */

/** 이 부품 파일들에서 인라인 변수를 넘길 때 — style={vars({ '--kit-at': 0.2 })} */
export const vars = (values: Record<`--${string}`, string | number | undefined>) => values as CSSProperties

/** 버튼 속 쇠 이름 — 낭독에서는 뺀다(버튼 이름이 "완료 Enter"가 되지 않게). 쇠는 버튼의 aria-keyshortcuts로 알린다 */
export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="kit-key" aria-hidden="true">
    {children}
  </kbd>
)

const LINE = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

const UndoArrow = () => (
  <svg {...LINE} width="16" height="16">
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
  </svg>
)

const BackArrow = () => (
  <svg {...LINE} width="18" height="18">
    <path d="m15 18-6-6 6-6" />
  </svg>
)

const PersonIcon = () => (
  <svg {...LINE}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
  </svg>
)

const HelpIcon = () => (
  <svg {...LINE}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.2-2.6 3.8" />
    <path d="M12 17h.01" />
  </svg>
)

type UndoButtonProps = {
  onUndo: () => void
  /** 되돌릴 수 있는 수(useUndo의 count). 0이면 잠겨 보이지만 자리는 그대로다 */
  count: number
  /** 되돌릴 일의 이름(useUndo의 last) — 마우스를 올리면 보이고 낭독된다 */
  last?: string | null
  label?: string
}

export const UndoButton = ({ onUndo, count, last, label = '되돌리기' }: UndoButtonProps) => (
  <button
    type="button"
    className="kit-button kit-button-outline kit-button-small kit-undo"
    aria-disabled={count === 0}
    aria-keyshortcuts="Control+Z"
    title={last ? `${last} (Ctrl+Z)` : undefined}
    onClick={() => count > 0 && onUndo()}
  >
    <UndoArrow />
    <span className="kit-undo-label">{label}</span>
    {last && <span className="kit-sr"> {last}</span>}
  </button>
)

type LineProps = {
  id?: string
  /** 앞 칸 — 부르는 번호나 시각. 줄마다 폭을 맞추려면 목록에 --kit-line-anchor */
  anchor?: ReactNode
  name: ReactNode
  sub?: ReactNode
  end?: ReactNode
  done?: boolean
  current?: boolean
  /** 다른 자리의 말이 가리키는 줄 — "이번 달 네 번째"의 앞선 세 건 */
  lit?: boolean
  onSelect?: () => void
  /** 고른 뒤 Enter가 판의 처리로 가게 */
  through?: boolean
  /** 그 줄에서 바로 하는 처리 — 버튼 하나둘(kit-button-small). 줄을 고르는 버튼 옆에 따로 선다 */
  acts?: ReactNode
}

/** 줄 목록의 한 줄 — <ul className="kit-lines"> 안에. onSelect가 있으면 버튼.
 * 줄의 처리(acts)를 누르면 400ms 동안 그 줄을 고르지 않는다 — 처리한 줄에서 버튼이 사라지면 두 번째 누름이 밑의 줄에 닿아 끝난 줄이 다시 골라진다 */
export const DeskLine = ({ id, anchor, name, sub, end, done, current, lit, onSelect, through, acts }: LineProps) => {
  const acted = useRef<number | null>(null)
  const body = (
    <>
      <span className="kit-line-key">{anchor}</span>
      <span style={{ minInlineSize: 0 }}>
        <span className="kit-line-name">{name}</span>
        {sub && <span className="kit-line-sub">{sub}</span>}
      </span>
      <span className="kit-line-end">{end}</span>
    </>
  )
  const shared = { className: 'kit-line', 'data-id': id, 'data-done': done || undefined, 'data-lit': lit || undefined }
  return (
    <li data-acts={acts !== undefined || undefined}>
      {onSelect ? (
        <button type="button" {...shared} aria-current={current ? 'true' : undefined} data-hotkey-through={through || undefined} onClick={() => pressAllowed({ last: acted.current, now: performance.now() }) && onSelect()}>
          {body}
        </button>
      ) : (
        <div {...shared}>{body}</div>
      )}
      {acts !== undefined && (
        <div className="kit-line-acts" onClickCapture={() => (acted.current = performance.now())}>
          {acts}
        </div>
      )}
    </li>
  )
}

/** 판 위에 먼저 볼 것을 쌓는 자리 — DeskWork 안에 <DeskStack>(손댈 줄)(DeskSums)(판)</DeskStack>. 넓은 화면에서 남는 높이는 판이 갖는다.
 * boxRef를 useFollow에 주면 처리한 뒤 초점이 다음 줄로 간다 */
export const DeskStack = ({ children, boxRef }: { children: ReactNode; boxRef?: RefObject<HTMLDivElement | null> }) => (
  <div className="kit-work-stack" ref={boxRef}>
    {children}
  </div>
)

/** 하루 셈 한 줄 — 높이 56, 값 20/600. 지표를 상자 넷으로 세우면 판보다 먼저 읽힌다 */
export const DeskSums = ({ items }: { items: { label: string; value: ReactNode; sub?: ReactNode }[] }) => (
  <dl className="kit-work-sums">
    {items.map((item) => (
      <div key={item.label}>
        <dt>{item.label}</dt>
        <dd>{item.value}</dd>
        {item.sub && <dd className="kit-work-sums-sub">{item.sub}</dd>}
      </div>
    ))}
  </dl>
)

/* ---------------- 바닥 ---------------- */

export type DeskMark = 'past' | 'busy' | 'have' | 'gap' | 'open' | 'free' | 'shut' | 'rest' | 'want' | 'added' | 'load' | 'late' | 'picked' | 'mine' | 'in' | 'unset' | 'now' | 'arrive' | 'limit'
/** 견본 하나 — round는 판에서 원으로 그린 것(경로의 곳), icon은 판에 그림으로 선 것(휠체어 자리) */
export type LegendItem = { mark?: DeskMark; label: string; round?: boolean; icon?: ReactNode }

export const DeskLegend = ({ items, label = '표시' }: { items: LegendItem[]; label?: string }) => (
  <ul className="kit-desk-legend" aria-label={label}>
    {items.map((item) => (
      <li key={item.label}>
        {item.icon ?? <i className="kit-desk-mark" data-mark={item.mark} data-round={item.round || undefined} aria-hidden="true" />}
        {item.label}
      </li>
    ))}
  </ul>
)

type BoardFootProps = {
  /** 하루를 닫는 합계 — 한도가 있으면 of로 함께(14 / 16대) */
  totals?: { label: string; value: ReactNode; of?: ReactNode }[]
  legend?: LegendItem[]
  legendLabel?: string
  /** 이 화면이 듣는 쇠 — [['Enter', '올리기'], ['Ctrl+Z', '되돌리기']]. 1360 이상에서만 보인다 */
  keys?: [string, string][]
  children?: ReactNode
}

export const BoardFoot = ({ totals, legend, legendLabel, keys, children }: BoardFootProps) => (
  <footer className="kit-work-foot">
    {totals && (
      <p className="kit-totals">
        {totals.map((total) => (
          <span key={total.label}>
            {total.label} <b>{total.value}</b>
            {total.of !== undefined && <> / {total.of}</>}
          </span>
        ))}
      </p>
    )}
    {legend && legend.length > 0 && <DeskLegend items={legend} label={legendLabel} />}
    {children}
    {keys && (
      <p className="kit-keys">
        {keys.map(([key, does]) => (
          <span key={key}>
            <kbd>{key}</kbd>
            {does}
          </span>
        ))}
      </p>
    )}
  </footer>
)

/* ---------------- 처리 ---------------- */

type DeskActionsProps = {
  /** 고른 것의 이름(<>서민철 <small>성수 본점 직원</small></>) — 여기 넘기면 이름과 까닭이 함께 자리를 잡아, 이름이 두 줄로 넘어가도 버튼은 같은 자리다 */
  name?: ReactNode
  /** 이름 바로 아래에 둘 한 줄 — 전화번호 같은 것 */
  under?: ReactNode
  /** 왜 이것인가 — 늘 두 줄 자리를 잡는다 */
  why?: ReactNode
  /** 채운 버튼 하나(<button className="kit-button">). 화면에 채운 버튼은 이것 하나다 */
  main: ReactNode
  /** 누르기 전에 확인할 것(체크 + 글) — 깎은 까닭을 읽었는지. 켜기 전에는 main을 disabled로 둔다. 확인할 것이 없는 건에는 글만("깎은 항목이 없어요") 넘겨 버튼 자리를 지킨다 */
  confirm?: ReactNode
  /** 다른 길 — 윤곽선 버튼 둘까지 */
  more?: ReactNode
  /** 방금 한 일 — 버튼 아래 정해진 한 줄에 5초 남는다 */
  result?: ReactNode
  /** 결과가 없을 때 그 줄에 둘 말 — 누르면 언제 나가는가 같은 사실만. "하고 나면 다음 것이 골라져요"처럼 화면이 제 쓰는 법을 말하지 않는다(그때는 비운다) */
  hint?: ReactNode
  /** 결과 뒤에 서는 되돌리기 — 되돌릴 수 있는 결과에만 넘긴다(되돌렸다는 말에는 넘기지 않는다) */
  onUndo?: () => void
  undoLabel?: string
}

/** 처리한 결과 한 줄 — 누른 버튼 곁에 5초, 그 자리에서 되돌린다 */
export const ActAfter = ({ result, hint, onUndo, undoLabel = '되돌리기' }: Pick<DeskActionsProps, 'result' | 'hint' | 'onUndo' | 'undoLabel'>) => {
  const shown = useBrief(result)
  return (
    <div className="kit-act-after" data-fresh={shown ? true : undefined}>
      <div role="status">
        <p key={typeof shown === 'string' ? shown : undefined}>{shown || hint}</p>
      </div>
      {shown && onUndo && (
        <button type="button" className="kit-desk-text-button" onClick={onUndo}>
          {undoLabel}
        </button>
      )}
    </div>
  )
}

/** 처리 버튼 묶음 — 까닭·결과의 길이가 바뀌어도 버튼은 같은 자리다 */
export const DeskActions = ({ name, under, why, main, confirm, more, ...after }: DeskActionsProps) => (
  <div className="kit-act">
    {name !== undefined ? (
      <div className="kit-act-head">
        <p className="kit-pick-name">{name}</p>
        {under}
        {why !== undefined && <p className="kit-act-why">{why}</p>}
      </div>
    ) : (
      why !== undefined && <p className="kit-act-why">{why}</p>
    )}
    {typeof confirm === 'string' ? <p className="kit-act-confirm">{confirm}</p> : confirm && <label className="kit-act-confirm">{confirm}</label>}
    <div className="kit-act-main">
      {main}
      {more && <div className="kit-act-more">{more}</div>}
    </div>
    <ActAfter {...after} />
  </div>
)

type DeskNowProps = { label: ReactNode; title: ReactNode; sub?: ReactNode; children?: ReactNode }

/** 좁은 화면의 첫 자리 — 지금 할 일 하나. 1024 이상에서는 사라진다(판의 버튼이 같은 일을 한다) */
export const DeskNow = ({ label, title, sub, children }: DeskNowProps) => (
  <section className="kit-now" aria-label={typeof label === 'string' ? label : undefined}>
    <div>
      <p className="kit-now-label">{label}</p>
      <p className="kit-now-title">{title}</p>
      {sub && <p className="kit-now-sub">{sub}</p>}
    </div>
    {children}
  </section>
)

type SideBlockProps = { title: ReactNode; end?: ReactNode; children: ReactNode; flush?: boolean; bottom?: boolean }

/** 옆 칸의 묶음 — flush면 안쪽 여백 없이 줄 목록이 칸 끝까지 간다. bottom이면 넓은 화면에서 옆 칸의 바닥에 붙는다(위의 내용이 길어지고 짧아져도 그래프가 오르내리지 않는다) */
export const SideBlock = ({ title, end, children, flush, bottom }: SideBlockProps) => (
  <section className="kit-side" data-flush={flush || undefined} data-bottom={bottom || undefined}>
    <div className="kit-side-head">
      <h2 className="kit-side-title">{title}</h2>
      {end !== undefined && <span>{end}</span>}
    </div>
    {children}
  </section>
)

type SideFormProps = { title: ReactNode; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel: () => void; children: ReactNode }

/** 오른쪽 자리에 뜨는 새로 적기(초대·새 작업·새 고객) — 열리면 첫 칸에 초점, Esc는 그만두기, 닫히면 연 버튼으로 돌아간다 */
export const SideForm = ({ title, onSubmit, onCancel, children }: SideFormProps) => {
  const ref = useRef<HTMLFormElement>(null)
  useEffect(function 첫칸과돌아갈자리() {
    const opener = document.activeElement
    const form = ref.current
    let inside = false
    // 닫힐 때는 폼이 이미 문서에서 빠져 초점이 어디 있었는지 물을 수 없다 — 들고 나는 것을 지켜본다
    const onIn = () => (inside = true)
    const onOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !form?.contains(event.relatedTarget)) inside = false
    }
    form?.addEventListener('focusin', onIn)
    form?.addEventListener('focusout', onOut)
    form?.querySelector<HTMLElement>('input, textarea, select')?.focus()
    return () => {
      form?.removeEventListener('focusin', onIn)
      form?.removeEventListener('focusout', onOut)
      if (inside && opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  const onKeyDown = (event: ReactKeyboardEvent) => {
    // 열린 고르기 메뉴의 Esc는 메뉴만 닫는다
    if (event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    onCancel()
  }
  return (
    <SideBlock title={title}>
      <form ref={ref} className="kit-desk-fill" onSubmit={onSubmit} onKeyDown={onKeyDown}>
        {children}
      </form>
    </SideBlock>
  )
}

/* ---------------- 바깥 틀 ---------------- */

export type DeskNavItem = { label: string; icon?: ReactNode; href?: string; count?: ReactNode; current?: boolean; onSelect?: () => void }

/** 틀이 일하는 자리(DeskWork)에 건네는 것 — 지금 메뉴의 이름과 수(같은 말을 되풀이하지 않게), 위 줄이 없는 틀(spine)이면 도구 줄에 설 찾기 */
const FrameNow = createContext<{ label?: string; counted?: boolean; lead?: ReactNode }>({})

/** 뜬 것을 바깥 누름과 Esc로 닫는다 — Esc면 연 버튼으로 초점을 돌린다 */
const useDismiss = ({ open, boxes, back, onClose }: { open: boolean; boxes: RefObject<HTMLElement | null>[]; back: RefObject<HTMLElement | null>; onClose: () => void }) => {
  const latest = useRef({ boxes, onClose })
  useEffect(function 최신닫기() {
    latest.current = { boxes, onClose }
  })
  useEffect(
    function 바깥누름닫기() {
      if (!open) return
      const onDown = (event: PointerEvent) => {
        if (!latest.current.boxes.some((box) => box.current?.contains(event.target as Node))) latest.current.onClose()
      }
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        latest.current.onClose()
        back.current?.focus()
      }
      document.addEventListener('pointerdown', onDown)
      document.addEventListener('keydown', onKey)
      return () => {
        document.removeEventListener('pointerdown', onDown)
        document.removeEventListener('keydown', onKey)
      }
    },
    [open, back],
  )
}

type DeskFrameProps = {
  /** 일의 조건으로 거르고 남은 것은 서비스 이름이 고른다(scripts/identity.mjs '이름' --menus 3 --side). 한 도구의 모든 화면이 같은 틀이다.
   * side 옆 메뉴 224(메뉴 일곱 이상) · top 위 줄의 글자 메뉴 · rail 위 줄 + 아이콘 56 · spine 위 줄 없이 왼쪽 띠 72 · panel 옆 칸의 머리(sideAt과 상관없이 옆 칸이 왼쪽)
   * · dock 큰 날짜 + 아래 띠 · dark-top 어두운 곳이나 오늘의 회차·지점 */
  kind: 'side' | 'top' | 'rail' | 'spine' | 'panel' | 'dock' | 'dark-top'
  brand: ReactNode
  /** 지점·층 */
  place?: ReactNode
  nav: DeskNavItem[]
  navLabel?: string
  /** 옆 메뉴(side) 아래의 자리 — 오늘 마감, 지금 자리에 있는 사람 */
  navUnder?: ReactNode
  /** 찾기(SearchField)와 날짜 옮기기 — 자리는 틀이 정한다(side·panel은 이름과 메뉴 아래, spine은 도구 줄, 나머지는 위 줄) */
  lead?: ReactNode
  /** 어두운 띠의 회차·지점(dark-top) — 있으면 메뉴 대신 그 자리에 서고 메뉴는 버튼 안으로 */
  passes?: ReactNode
  /** 시각이 답인 일이면 — side·spine은 메뉴 바닥, panel은 이름 아래, dock은 위 줄 가운데 크게, 나머지는 위 줄 오른쪽 끝(rail·dark-top은 18) */
  clock?: { date?: ReactNode; time: ReactNode }
  /** 쓰는 사람과 자리 — { seat: '접수대', name: '한지우' }. top·dark-top은 위 줄 끝, dock은 아래 띠 끝, panel은 이름 오른쪽, 나머지는 메뉴 바닥 */
  user: { seat: string; name: string; icon?: ReactNode; onSelect?: () => void }
  settings: { label: string; icon: ReactNode; onSelect?: () => void }
  /** 단축키 목록 — [['Enter', '보내고 닫기'], …]. "?" 버튼과 ? 쇠가 연다. 바닥 줄(BoardFoot)에 쇠 안내가 없는 판에 */
  keys?: [string, string][]
  keysLabel?: string
  /** 좁은 화면의 메뉴 버튼 — 아이콘과 이름 */
  menu: { label: string; icon: ReactNode }
  mainAs?: 'main' | 'div'
  children: ReactNode
}

/** 바깥 틀 — .kit-screen.kit-desk 안에 하나. 1024 이상은 창 높이에 맞추고(안쪽만 넘긴다), 그 아래는 흐르며 메뉴는 버튼이 연다 */
export const DeskFrame = ({ kind, brand, place, nav, navLabel = '메뉴', navUnder, lead, passes, clock, user, settings, keys, keysLabel = '단축키', menu, mainAs: Main = 'main', children }: DeskFrameProps) => {
  const [open, setOpen] = useState(false)
  const [help, setHelp] = useState(false)
  const helpId = useId()
  const navRef = useRef<HTMLElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const passesRef = useRef<HTMLDivElement>(null)
  const keysRef = useRef<HTMLDivElement>(null)
  const helpRef = useRef<HTMLButtonElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const now = nav.find((item) => item.current)
  const atEnd = kind === 'top' || kind === 'dark-top' // 사람과 설정이 위 줄 끝에 서는 틀 — 나머지는 메뉴의 끝
  const leadInWork = kind === 'spine' // 위 줄이 없는 틀 — 찾기가 도구 줄로 간다
  const inBar = kind === 'top' || (kind === 'dark-top' && !passes)

  // 좁은 띠에서 지금 회차가 오른쪽에 잘려 있지 않게
  useEffect(function 지금회차보이기() {
    const box = passesRef.current
    const now = box?.querySelector<HTMLElement>('[aria-current]')
    if (box && now) box.scrollLeft = now.offsetLeft - box.offsetLeft - 16
  }, [])

  useDismiss({ open, boxes: [navRef, buttonRef], back: buttonRef, onClose: () => setOpen(false) })
  useDismiss({ open: help, boxes: [keysRef, helpRef], back: helpRef, onClose: () => setHelp(false) })
  useHotkeys({ 'Shift+?': keys ? () => setHelp(!help) : undefined, '?': keys ? () => setHelp(!help) : undefined }, { within: frameRef })

  const name = (
    <p className="kit-desk-frame-brand">
      {brand}
      {place && <span className="kit-desk-frame-place">{place}</span>}
    </p>
  )
  const person = (
    <button type="button" className="kit-desk-frame-user" title={`${user.seat} ${user.name}`} onClick={user.onSelect}>
      {user.icon ?? <PersonIcon />}
      <span>{user.seat}</span> {user.name}
    </button>
  )
  const helpState = { 'aria-expanded': help, 'aria-controls': help ? helpId : undefined, onClick: () => setHelp(!help) }
  const menuBox = (
    <nav ref={navRef} className="kit-desk-frame-nav" aria-label={navLabel} data-tucked={kind === 'dark-top' && passes ? true : undefined}>
      <ul className="kit-desk-frame-list">
        {nav.map((item) => (
          <li key={item.label}>
            <a
              className="kit-desk-nav-item"
              href={item.href ?? '#'}
              aria-current={item.current ? 'page' : undefined}
              onClick={(event) => {
                if (!item.href) event.preventDefault()
                setOpen(false)
                item.onSelect?.()
              }}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.count !== undefined && !((kind === 'rail' || kind === 'spine') && item.count === 0) && <span className="kit-desk-nav-count">{item.count}</span>}
            </a>
          </li>
        ))}
      </ul>
      {navUnder && <div className="kit-desk-frame-under">{navUnder}</div>}
      <div className="kit-desk-frame-self">
        {(kind === 'side' || kind === 'spine') && clock && (
          <p className="kit-desk-frame-when">
            <span>{clock.date}</span> <time>{clock.time}</time>
          </p>
        )}
        {person}
        {keys && !atEnd && (
          <button ref={helpRef} type="button" className="kit-desk-frame-tool" data-keys="" title={keysLabel} {...helpState}>
            <HelpIcon />
            <span>{keysLabel}</span>
          </button>
        )}
        <button type="button" className="kit-desk-frame-tool" title={settings.label} onClick={settings.onSelect}>
          {settings.icon}
          <span>{settings.label}</span>
        </button>
      </div>
    </nav>
  )

  return (
    <div ref={frameRef} className="kit-desk-frame" data-frame={kind} data-nav-open={open || undefined}>
      <header className="kit-desk-frame-bar">
        {name}
        {inBar && menuBox}
        {passes && <div ref={passesRef} className="kit-desk-frame-passes">{passes}</div>}
        {lead && !leadInWork && <div className="kit-desk-frame-lead">{lead}</div>}
        {clock && (
          <p className="kit-desk-frame-clock">
            {clock.date && <span>{clock.date}</span>} <time>{clock.time}</time>
          </p>
        )}
        {atEnd && (
          <>
            {person}
            {keys && (
              <button ref={helpRef} type="button" className="kit-desk-icon kit-desk-frame-help" aria-label={keysLabel} {...helpState}>
                <HelpIcon />
              </button>
            )}
            <button type="button" className="kit-desk-icon kit-desk-frame-settings" aria-label={settings.label} onClick={settings.onSelect}>
              {settings.icon}
            </button>
          </>
        )}
        <button ref={buttonRef} type="button" className="kit-desk-icon kit-desk-frame-open" aria-label={menu.label} aria-expanded={open} onClick={() => setOpen(!open)}>
          {menu.icon}
        </button>
      </header>
      {!inBar && menuBox}
      {help && keys && (
        <div ref={keysRef} id={helpId} className="kit-desk-frame-keys" role="group" aria-label={keysLabel}>
          <p>{keysLabel}</p>
          <dl>
            {keys.map(([key, does]) => (
              <Fragment key={key}>
                <dt>{key}</dt>
                <dd>{does}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
      )}
      <FrameNow.Provider value={{ ...(now && !passes && { label: now.label, counted: now.count !== undefined }), lead: leadInWork ? lead : undefined }}>
        <Main className="kit-desk-frame-main">{children}</Main>
      </FrameNow.Provider>
    </div>
  )
}

/** 어두운 띠의 회차·지점 하나 — 닻(시작 시각이나 지점 번호) + 이름 + 아래 줄(판 수 / 한도) */
export const FramePass = ({ anchor, name, sub, strong, current, onSelect }: { anchor: ReactNode; name: ReactNode; sub?: ReactNode; /** 이름이 곧 답일 때(솥에 넣을 것) 17/600 — 기본은 14 */ strong?: boolean; current?: boolean; onSelect?: () => void }) => (
  <button type="button" className="kit-desk-frame-pass" data-strong={strong || undefined} aria-current={current ? 'true' : undefined} onClick={onSelect}>
    <b>{anchor}</b>
    <span>{name}</span>
    {sub && <small>{sub}</small>}
  </button>
)

/* ---------------- 일하는 자리 ---------------- */

type DeskWorkProps = {
  /** 좁은 화면의 지금 할 일(DeskNow) */
  now?: ReactNode
  title: ReactNode
  /** 제목 옆 건수 — "14대". 메뉴에 지금 화면의 이름(과 수)이 같은 말로 서 있으면 넓은 화면에서는 제목이 낭독으로만 남는다 */
  count?: ReactNode
  /** 도구 줄 없이 판만 — 제목은 낭독으로만 남는다. 되돌리기는 판 안(전표의 옆 띠)에 두어야 한다 */
  bare?: boolean
  /** 도구 줄 — 거르기·정렬·보기 바꾸기. 되돌리기(UndoButton)는 끝에 */
  tools?: ReactNode
  side?: ReactNode
  sideLabel?: string
  sideAt?: 'end' | 'start'
  /** 판이 관리 표면 'table' — 표가 --kit-work-fit(840)에서 멈추고 남는 폭은 옆 칸이 받는다(1680 이상이면 옆 칸이 두 열) */
  fit?: 'table'
  /** 줄이 많은 판(표·목록) — 좁은 화면에서 옆 칸이 판 아래로 흐르면 닿지 못한다. 줄을 누르면 옆 칸이 한 화면이 되고 이 버튼으로 돌아온다.
   * 넓은 화면에서는 늘 나란하고 open은 쓰이지 않는다 */
  narrow?: { open: boolean; onBack: () => void; backLabel: string }
  /** 옆 칸 대신 아래에 가로로 펼친 띠 */
  deck?: ReactNode
  foot?: ReactNode
  style?: CSSProperties
  children: ReactNode
}

export const DeskWork = ({ now, title, count, bare, tools, side, sideLabel, sideAt = 'end', fit, narrow, deck, foot, style, children }: DeskWorkProps) => {
  const menu = useContext(FrameNow)
  const backRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const opened = narrow?.open ?? false

  // 좁은 화면에서 옆 칸이 한 화면으로 열리면 초점은 돌아가는 버튼으로, 닫으면 누른 줄로. 넓은 화면은 버튼이 없어 아무 일도 하지 않는다
  useEffect(
    function 옆칸을오갈때초점() {
      const back = backRef.current
      if (!opened || !back || back.offsetParent === null) return
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      back.scrollIntoView?.({ block: 'nearest' })
      back.focus({ preventScroll: true })
      return () => {
        const opener = openerRef.current
        if (!opener?.isConnected) return
        opener.scrollIntoView?.({ block: 'center' })
        opener.focus({ preventScroll: true })
      }
    },
    [opened],
  )
  const told = menu.label !== undefined && menu.label === title && (count === undefined || menu.counted)
  return (
    <div className="kit-work" data-side={side && sideAt === 'start' ? 'start' : undefined} data-fit={fit} data-narrow={narrow ? (opened ? 'side' : 'board') : undefined} style={style}>
      {now}
      {bare && <h1 className="kit-sr">{title}</h1>}
      {(!bare || menu.lead) && (
        <div className="kit-work-tools">
          {!bare && (
            <h1 className="kit-work-title" data-told={told || undefined}>
              {title}
              {count !== undefined && <span> {count}</span>}
            </h1>
          )}
          {menu.lead && <div className="kit-desk-frame-lead">{menu.lead}</div>}
          {!bare && tools}
        </div>
      )}
      <div className="kit-work-board">{children}</div>
      {side && (
        <aside className="kit-work-side" aria-label={sideLabel}>
          {narrow && (
            <button ref={backRef} type="button" className="kit-desk-text-button kit-work-back" onClick={narrow.onBack}>
              <BackArrow />
              {narrow.backLabel}
            </button>
          )}
          {side}
        </aside>
      )}
      {deck}
      {foot}
    </div>
  )
}

/** 띠의 칸 하나 — width는 넓은 화면의 폭(px, 없으면 남는 폭을 나눈다). 값이 비면 이름까지 비우고 자리는 남긴다. strong은 누르면 생기는 나쁜 일 */
export type DeckFact = { label: string; value: ReactNode; width?: number; strong?: boolean }

type DeckProps = {
  name: ReactNode
  sub?: ReactNode
  /** 이름 칸의 폭(292) */
  nameWidth?: number
  /** 어느 건을 골라도 같은 칸을 같은 차례로 넘긴다 — 칸의 폭이 값이 아니라 화면을 따른다 */
  facts: DeckFact[]
  /** 방금 한 일 — 버튼 아래 정해진 한 줄에 5초 남는다 */
  result?: ReactNode
  /** 결과가 없을 때 그 줄에 둘 말(다른 길·쇠 안내) */
  hint?: ReactNode
  /** 처리 버튼. 채운 버튼은 하나이고 맨 끝에 둔다 */
  children: ReactNode
}

/** 아래 띠 — 고른 것의 이름 | 사실 | 처리 버튼. 버튼은 늘 오른쪽 끝 같은 자리 */
export const DeskDeck = ({ name, sub, nameWidth, facts, result, hint, children }: DeckProps) => (
  <div
    className="kit-work-deck"
    style={vars({ '--kit-deck-name': nameWidth && `${nameWidth}px`, '--kit-deck-cols': facts.map((fact) => (fact.width ? `minmax(0, ${fact.width}px)` : 'minmax(9em, 1fr)')).join(' ') || undefined })}
  >
    <div style={{ minInlineSize: 0 }}>
      <p className="kit-pick-name">{name}</p>
      {sub && <p className="kit-line-sub">{sub}</p>}
    </div>
    <dl className="kit-deck-facts">
      {facts.map((fact) => (
        <div key={fact.label} data-none={fact.value === undefined || fact.value === null || fact.value === '' ? true : undefined}>
          <dt>{fact.label}</dt>
          <dd data-strong={fact.strong || undefined}>{fact.value}</dd>
        </div>
      ))}
    </dl>
    <div className="kit-deck-end">
      <div className="kit-deck-acts">{children}</div>
      <ActAfter result={result} hint={hint} />
    </div>
  </div>
)

/** 이름과 값 — 옆 칸의 사실들(screen-kit-desk.css의 .kit-desk-facts).
 * 처리 버튼 위에 두는 값 가운데 건마다 한 줄이었다 두 줄이었다 하는 것은 셋째 자리에 줄 수를 적는다 — 버튼이 오르내리지 않는다 */
export const DeskFacts = ({ items, ...rest }: { items: [label: ReactNode, value: ReactNode, lines?: number][] } & ComponentPropsWithoutRef<'dl'>) => (
  <dl className="kit-desk-facts" {...rest}>
    {items.map(([label, value, lines], index) => (
      <Fragment key={index}>
        <dt>{label}</dt>
        <dd data-lines={lines} style={lines ? vars({ '--kit-lines': lines }) : undefined}>
          {value}
        </dd>
      </Fragment>
    ))}
  </dl>
)
