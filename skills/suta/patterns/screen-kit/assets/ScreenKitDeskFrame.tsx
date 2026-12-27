/* 업무 화면의 바깥 틀 넷과 일하는 자리 — screen-kit-desk-frame.css의 React 래퍼와, 되돌리기·단축키·두 번 누름 막기 훅.
 * 마크업과 접근성만 갖는다. 셈은 deskBoard.ts, 쇠 이름과 되돌리기 쌓기는 deskKeys.ts.
 * 가운데 판은 ScreenKitDeskBoard.tsx(lanes·stages·tickets·queue·case)와 ScreenKitDeskBoardMap.tsx(seats·span·route). */
import { Fragment, useEffect, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode, RefObject } from 'react'
import { ignoresHotkey, keyName, pressAllowed, undoPop, undoPush } from './deskKeys'
import type { UndoEntry } from './deskKeys'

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
 * 누르고 있어 되풀이되는 쇠는 화살표와 되돌리기만 듣는다(Enter를 누르고 있으면 줄이 통째로 처리된다) */
export const useHotkeys = (keys: Record<string, (() => void) | undefined>) => {
  const latest = useRef(keys)
  useEffect(function 최신쇠() {
    latest.current = keys
  })
  useEffect(function 단축키듣기() {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return
      const name = keyName(event)
      const run = latest.current[name]
      if (!run) return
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
      if (box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth) row.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      if (inside.current && document.activeElement !== row) row.focus({ preventScroll: true })
    },
    [ref, current],
  )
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

const UndoArrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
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
    {label}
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
  onSelect?: () => void
  /** 고른 뒤 Enter가 판의 처리로 가게 */
  through?: boolean
}

/** 줄 목록의 한 줄 — <ul className="kit-lines"> 안에. onSelect가 있으면 버튼 */
export const DeskLine = ({ id, anchor, name, sub, end, done, current, onSelect, through }: LineProps) => {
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
  const shared = { className: 'kit-line', 'data-id': id, 'data-done': done || undefined }
  return (
    <li>
      {onSelect ? (
        <button type="button" {...shared} aria-current={current ? 'true' : undefined} data-hotkey-through={through || undefined} onClick={onSelect}>
          {body}
        </button>
      ) : (
        <div {...shared}>{body}</div>
      )}
    </li>
  )
}

/* ---------------- 바닥 ---------------- */

export type DeskMark = 'past' | 'busy' | 'have' | 'gap' | 'open' | 'free' | 'shut' | 'rest' | 'want' | 'added' | 'picked' | 'unset' | 'now' | 'arrive'
/** 견본 하나 — round는 판에서 원으로 그린 것(경로의 곳) */
export type LegendItem = { mark: DeskMark; label: ReactNode; round?: boolean }

export const DeskLegend = ({ items, label = '표시' }: { items: LegendItem[]; label?: string }) => (
  <ul className="kit-desk-legend" aria-label={label}>
    {items.map((item) => (
      <li key={`${item.mark}-${item.round ? 'round' : ''}`}>
        <i className="kit-desk-mark" data-mark={item.mark} data-round={item.round || undefined} aria-hidden="true" />
        {item.label}
      </li>
    ))}
  </ul>
)

type BoardFootProps = {
  /** 하루를 닫는 합계 — 한도가 있으면 of로 함께(14 / 16대) */
  totals?: { label: string; value: ReactNode; of?: ReactNode }[]
  legend?: LegendItem[]
  /** 이 화면이 듣는 쇠 — [['Enter', '올리기'], ['Ctrl+Z', '되돌리기']]. 1360 이상에서만 보인다 */
  keys?: [string, string][]
  children?: ReactNode
}

export const BoardFoot = ({ totals, legend, keys, children }: BoardFootProps) => (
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
    {legend && legend.length > 0 && <DeskLegend items={legend} />}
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
  /** 왜 이것인가 — 늘 두 줄 자리를 잡는다 */
  why?: ReactNode
  /** 채운 버튼 하나(<button className="kit-button">). 화면에 채운 버튼은 이것 하나다 */
  main: ReactNode
  /** 다른 길 — 윤곽선 버튼 둘까지 */
  more?: ReactNode
  /** 방금 한 일 — 버튼 아래 정해진 한 줄에 남는다 */
  result?: ReactNode
  /** 결과가 없을 때 그 줄에 둘 말(쇠 안내) */
  hint?: ReactNode
}

/** 처리 버튼 묶음 — 까닭·결과의 길이가 바뀌어도 버튼은 같은 자리다 */
export const DeskActions = ({ why, main, more, result, hint }: DeskActionsProps) => (
  <div className="kit-act">
    {why !== undefined && <p className="kit-act-why">{why}</p>}
    <div className="kit-act-main">
      {main}
      {more && <div className="kit-act-more">{more}</div>}
    </div>
    <div className="kit-act-after" data-fresh={result ? true : undefined} role="status">
      <p key={typeof result === 'string' ? result : undefined}>{result ?? hint}</p>
    </div>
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

type SideBlockProps = { title: ReactNode; end?: ReactNode; children: ReactNode; flush?: boolean }

/** 옆 칸의 묶음 — flush면 안쪽 여백 없이 줄 목록이 칸 끝까지 간다 */
export const SideBlock = ({ title, end, children, flush }: SideBlockProps) => (
  <section className="kit-side" data-flush={flush || undefined}>
    <div className="kit-side-head">
      <h2 className="kit-side-title">{title}</h2>
      {end !== undefined && <span>{end}</span>}
    </div>
    {children}
  </section>
)

/* ---------------- 바깥 틀 ---------------- */

export type DeskNavItem = { label: string; icon?: ReactNode; href?: string; count?: ReactNode; current?: boolean; onSelect?: () => void }

type DeskFrameProps = {
  /** side 메뉴 일곱 이상 · top 여섯 이하 · rail 판이 넓어야 하는 일 · dark-top 어두운 곳이나 오늘의 회차·지점 */
  kind: 'side' | 'top' | 'rail' | 'dark-top'
  brand: ReactNode
  /** 지점·층 */
  place?: ReactNode
  nav: DeskNavItem[]
  navLabel?: string
  /** 옆 메뉴(side) 아래의 자리 — 오늘 마감, 지금 자리에 있는 사람 */
  navUnder?: ReactNode
  /** 위 줄 가운데 — 찾기(SearchField)와 날짜 옮기기 */
  lead?: ReactNode
  /** 어두운 띠의 회차·지점(dark-top) — 있으면 메뉴 대신 그 자리에 서고 메뉴는 버튼 안으로 */
  passes?: ReactNode
  /** 시각이 답인 일이면 — [날짜, 시각] */
  clock?: { date?: ReactNode; time: ReactNode }
  /** 쓰는 사람과 자리 — { seat: '접수대', name: '한지우' } */
  user: { seat: ReactNode; name: ReactNode; onSelect?: () => void }
  settings: { label: string; icon: ReactNode; onSelect?: () => void }
  /** 좁은 화면의 메뉴 버튼 — 아이콘과 이름 */
  menu: { label: string; icon: ReactNode }
  mainAs?: 'main' | 'div'
  children: ReactNode
}

/** 바깥 틀 — .kit-screen.kit-desk 안에 하나. 1024 이상은 창 높이에 맞추고(안쪽만 넘긴다), 그 아래는 흐르며 메뉴는 버튼이 연다 */
export const DeskFrame = ({ kind, brand, place, nav, navLabel = '메뉴', navUnder, lead, passes, clock, user, settings, menu, mainAs: Main = 'main', children }: DeskFrameProps) => {
  const [open, setOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const passesRef = useRef<HTMLDivElement>(null)

  // 좁은 띠에서 지금 회차가 오른쪽에 잘려 있지 않게
  useEffect(function 지금회차보이기() {
    const box = passesRef.current
    const now = box?.querySelector<HTMLElement>('[aria-current]')
    if (box && now) box.scrollLeft = now.offsetLeft - box.offsetLeft - 16
  }, [])

  useEffect(
    function 메뉴닫기() {
      if (!open) return
      const onDown = (event: PointerEvent) => {
        const target = event.target as Node
        if (!navRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false)
      }
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
      document.addEventListener('pointerdown', onDown)
      document.addEventListener('keydown', onKey)
      return () => {
        document.removeEventListener('pointerdown', onDown)
        document.removeEventListener('keydown', onKey)
      }
    },
    [open],
  )

  const name = (
    <p className="kit-desk-frame-brand">
      {brand}
      {place && <span className="kit-desk-frame-place">{place}</span>}
    </p>
  )
  const person = (
    <button type="button" className="kit-desk-frame-user" onClick={user.onSelect}>
      <span>{user.seat}</span> {user.name}
    </button>
  )
  const inBar = kind === 'top' || (kind === 'dark-top' && !passes)
  const menuBox = (
    <nav ref={navRef} className="kit-desk-frame-nav" aria-label={navLabel} data-tucked={kind === 'dark-top' && passes ? true : undefined}>
      {kind === 'side' && name}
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
              {item.count !== undefined && !(kind === 'rail' && item.count === 0) && <span className="kit-desk-nav-count">{item.count}</span>}
            </a>
          </li>
        ))}
      </ul>
      {navUnder && <div className="kit-desk-frame-under">{navUnder}</div>}
      <div className="kit-desk-frame-self">
        {person}
        <button type="button" className="kit-desk-frame-user" onClick={settings.onSelect}>
          {settings.label}
        </button>
      </div>
    </nav>
  )

  return (
    <div className="kit-desk-frame" data-frame={kind} data-nav-open={open || undefined}>
      <header className="kit-desk-frame-bar">
        {name}
        {inBar && menuBox}
        {passes && <div ref={passesRef} className="kit-desk-frame-passes">{passes}</div>}
        {lead && <div className="kit-desk-frame-lead">{lead}</div>}
        {clock && (
          <p className="kit-desk-frame-clock">
            {clock.date && <span>{clock.date}</span>} <time>{clock.time}</time>
          </p>
        )}
        {person}
        <button type="button" className="kit-desk-icon kit-desk-frame-settings" aria-label={settings.label} onClick={settings.onSelect}>
          {settings.icon}
        </button>
        <button ref={buttonRef} type="button" className="kit-desk-icon kit-desk-frame-open" aria-label={menu.label} aria-expanded={open} onClick={() => setOpen(!open)}>
          {menu.icon}
        </button>
      </header>
      {!inBar && menuBox}
      <Main className="kit-desk-frame-main">{children}</Main>
    </div>
  )
}

/** 어두운 띠의 회차·지점 하나 — 닻(시작 시각이나 지점 번호) + 이름 + 아래 줄(판 수 / 한도) */
export const FramePass = ({ anchor, name, sub, current, onSelect }: { anchor: ReactNode; name: ReactNode; sub?: ReactNode; current?: boolean; onSelect?: () => void }) => (
  <button type="button" className="kit-desk-frame-pass" aria-current={current ? 'true' : undefined} onClick={onSelect}>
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
  /** 제목 옆 건수 — "14대" */
  count?: ReactNode
  /** 도구 줄 없이 판만 — 제목은 낭독으로만 남는다. 되돌리기는 판 안(전표의 옆 띠)에 두어야 한다 */
  bare?: boolean
  /** 도구 줄 — 거르기·정렬·보기 바꾸기. 되돌리기(UndoButton)는 끝에 */
  tools?: ReactNode
  side?: ReactNode
  sideLabel?: string
  sideAt?: 'end' | 'start'
  /** 옆 칸 대신 아래에 가로로 펼친 띠 */
  deck?: ReactNode
  foot?: ReactNode
  style?: CSSProperties
  children: ReactNode
}

export const DeskWork = ({ now, title, count, bare, tools, side, sideLabel, sideAt = 'end', deck, foot, style, children }: DeskWorkProps) => (
  <div className="kit-work" data-side={side && sideAt === 'start' ? 'start' : undefined} style={style}>
    {now}
    {bare ? (
      <h1 className="kit-sr">{title}</h1>
    ) : (
      <div className="kit-work-tools">
        <h1 className="kit-work-title">
          {title}
          {count !== undefined && <span> {count}</span>}
        </h1>
        {tools}
      </div>
    )}
    <div className="kit-work-board">{children}</div>
    {side && (
      <aside className="kit-work-side" aria-label={sideLabel}>
        {side}
      </aside>
    )}
    {deck && <div className="kit-work-deck">{deck}</div>}
    {foot}
  </div>
)

type DeckProps = {
  name: ReactNode
  sub?: ReactNode
  facts: { label: string; value: ReactNode }[]
  /** 방금 한 일 — 버튼 아래 정해진 한 줄에 남는다 */
  result?: ReactNode
  /** 결과가 없을 때 그 줄에 둘 말(다른 길·쇠 안내) */
  hint?: ReactNode
  /** 처리 버튼. 채운 버튼은 하나이고 맨 끝에 둔다 */
  children: ReactNode
}

/** 아래 띠 — 고른 것의 이름 | 사실 | 처리 버튼. 버튼은 늘 오른쪽 끝 같은 자리 */
export const DeskDeck = ({ name, sub, facts, result, hint, children }: DeckProps) => (
  <>
    <div style={{ minInlineSize: 0 }}>
      <p className="kit-pick-name">{name}</p>
      {sub && <p className="kit-line-sub">{sub}</p>}
    </div>
    <dl className="kit-deck-facts">
      {facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
    <div className="kit-deck-end">
      <div className="kit-deck-acts">{children}</div>
      <div className="kit-act-after" data-fresh={result ? true : undefined} role="status">
        <p key={typeof result === 'string' ? result : undefined}>{result ?? hint}</p>
      </div>
    </div>
  </>
)

/** 이름과 값 — 옆 칸의 사실들(screen-kit-desk.css의 .kit-desk-facts) */
export const DeskFacts = ({ items, ...rest }: { items: [ReactNode, ReactNode][] } & ComponentPropsWithoutRef<'dl'>) => (
  <dl className="kit-desk-facts" {...rest}>
    {items.map(([label, value], index) => (
      <Fragment key={index}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </Fragment>
    ))}
  </dl>
)
