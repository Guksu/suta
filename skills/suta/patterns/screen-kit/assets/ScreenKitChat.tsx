import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from 'react'
import './screen-kit.css'
import './screen-kit-chat.css'

import { atEnd, barLabels, canStop, composerState, enterAction, needsRows, outsideAlign, questionOffset, type ChatBucket } from './chatLog'

export { atEnd, barLabels, chatBuckets, composerState, enterAction, textWidth, type ChatBucket, type ComposerState } from './chatLog'

/* screen-kit AI 채팅 부품의 얇은 React 래퍼 — 마크업과 접근성 연결, 스크롤 자리만 맡는다. 모양은 screen-kit-chat.css, 판정은 chatLog.ts가 정한다.
 * 답을 가져오는 일(요청·스트리밍)은 프로젝트의 것이다. 아이콘과 문구는 넘겨받는다. */

/* ---------------- 틀 ---------------- */

type ChatFrameProps = {
  side: ReactNode
  children: ReactNode
  /** 좁은 폭에서 보이는 쪽. 넓으면 둘 다 보인다 */
  view: 'talk' | 'list'
  className?: string
}

/** 좁은 폭에서 쪽이 바뀌면 누른 단추가 함께 사라진다 — 초점을 보이는 쪽으로 옮긴다 */
export const ChatFrame = ({ side, children, view, className }: ChatFrameProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useRef(view)

  useLayoutEffect(
    function followView() {
      const frame = ref.current
      if (!frame || shown.current === view) return
      shown.current = view
      const [from, to] = view === 'list' ? ['.kit-chat-main', '.kit-chat-side'] : ['.kit-chat-side', '.kit-chat-main']
      // 넓은 틀에서는 둘 다 보인다 — 초점을 건드리지 않는다
      const gone = frame.querySelector(`:scope > ${from}`)
      if (gone && getComputedStyle(gone).display !== 'none') return
      const pane = frame.querySelector(`:scope > ${to}`)
      const target = pane?.querySelector<HTMLElement>('[aria-current]') ?? pane?.querySelector<HTMLElement>('button, a[href]')
      target?.focus()
    },
    [view],
  )

  return (
    <div className={className ? `kit-chat ${className}` : 'kit-chat'} data-view={view} ref={ref}>
      {side}
      <div className="kit-chat-main">{children}</div>
    </div>
  )
}

export type PastChat = {
  id: string
  /** 사람이 실제로 물었을 말 */
  title: string
  /** 답의 결론 한 줄 */
  note?: string
  /** 그 대화가 다룬 물건의 작은 그림 */
  art?: string
  at: Date
}

type ChatSideProps = {
  /** 목록의 이름 — "지난 대화" */
  label: string
  brand: ReactNode
  /** 새 대화 단추의 안(아이콘 + 이름) */
  newChat: ReactNode
  onNew: () => void
  groups: ChatBucket<PastChat>[]
  groupTitle: (group: ChatBucket<PastChat>) => string
  current?: string
  onOpen: (id: string) => void
  /** 지난 대화가 없을 때 한 줄 */
  empty: string
  /** 로그인이 있는 서비스에만 */
  account?: ReactNode
  /** 좁은 폭에서 대화로 돌아가는 단추(.kit-icon-button.kit-chat-close) */
  close?: ReactNode
}

export const ChatSide = ({ label, brand, newChat, onNew, groups, groupTitle, current, onOpen, empty, account, close }: ChatSideProps) => (
  <nav className="kit-chat-side" aria-label={label}>
    <div className="kit-chat-brand">
      {brand}
      {close}
    </div>
    <button type="button" className="kit-chat-new" onClick={onNew}>
      {newChat}
    </button>
    <div className="kit-chat-past">
      {groups.length === 0 && <p className="kit-chat-group-title">{empty}</p>}
      {groups.map((group) => (
        <section className="kit-chat-group" key={group.month ?? group.kind}>
          <h2 className="kit-chat-group-title">{groupTitle(group)}</h2>
          <ul className="kit-chat-list">
            {group.chats.map(({ id, title, note, art }) => (
              <li key={id}>
                <button type="button" className="kit-chat-item" aria-current={id === current ? 'page' : undefined} onClick={() => onOpen(id)}>
                  {art && <img className="kit-chat-item-art" src={art} alt="" width={40} height={40} loading="lazy" />}
                  <span className="kit-chat-item-text">
                    <span className="kit-chat-item-title">{title}</span>
                    {note && <span className="kit-chat-item-note">{note}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
    {account}
  </nav>
)

/* ---------------- 빈 화면의 고를 것 ---------------- */

export type ChatPick = {
  id: string
  name: string
  /** 언제 이것을 고르는지, 또는 얼마인지 한 줄 */
  note?: string
  /** 같은 축척으로 만든 그림. 하나라도 없으면 글자 줄로 그린다 */
  art?: { src: string; width: number; height: number }
}

type ChatPicksProps = { label: string; picks: ChatPick[]; picked?: string; onPick: (id: string) => void; mark?: ReactNode }

export const ChatPicks = ({ label, picks, picked, onPick, mark }: ChatPicksProps) => (
  <ul className="kit-chat-picks" aria-label={label} data-kind={picks.every(({ art }) => art) ? 'art' : 'text'}>
    {picks.map(({ id, name, note, art }) => (
      <li key={id}>
        <button type="button" className="kit-chat-pick" aria-pressed={id === picked} onClick={() => onPick(id)}>
          {art && <img className="kit-chat-pick-art" {...art} alt="" />}
          <span className="kit-chat-pick-name">
            {name}
            {id === picked && mark}
          </span>
          {note && <span className="kit-chat-pick-note">{note}</span>}
        </button>
      </li>
    ))}
  </ul>
)

/* ---------------- 대화 ---------------- */

type ChatScrollProps = {
  label: string
  /** 묶음의 수나 대화의 이름 — 바뀌면 마지막 질문을 창 위로 올린다 */
  turnKey: string
  children: ReactNode
  /** 입력창(바닥에 선다) */
  dock: ReactNode
  /** 맨 아래로 가는 단추의 이름과 아이콘 */
  down: { label: string; icon: ReactNode }
}

/** 답이 길어지는 동안 화면을 끌고 내려가지 않는다 — 질문을 위에 두고, 읽는 사람이 스스로 내린다 */
export const ChatScroll = ({ label, turnKey, children, dock, down }: ChatScrollProps) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const [end, setEnd] = useState(true)

  useLayoutEffect(
    function raiseLastQuestion() {
      const scroll = scrollRef.current
      const turn = logRef.current?.lastElementChild
      if (!scroll || !turn) return
      // scrollIntoView는 화면 바깥의 스크롤까지 움직인다 — 이 칸만 옮긴다
      const top = turn.getBoundingClientRect().top
      const mine = turn.querySelector('.kit-chat-mine')?.getBoundingClientRect().bottom ?? top
      scroll.scrollTop += top - scroll.getBoundingClientRect().top + questionOffset({ question: mine - top, view: scroll.clientHeight })
    },
    [turnKey],
  )

  useEffect(function watchEnd() {
    const scroll = scrollRef.current
    const log = logRef.current
    if (!scroll || !log) return undefined
    const check = () => setEnd(atEnd(scroll))
    check()
    scroll.addEventListener('scroll', check, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check)
    observer?.observe(scroll)
    observer?.observe(log)
    return () => {
      scroll.removeEventListener('scroll', check)
      observer?.disconnect()
    }
  }, [])

  const goDown = () => {
    const scroll = scrollRef.current
    if (!scroll) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    scroll.scrollTo({ top: scroll.scrollHeight, behavior: calm ? 'auto' : 'smooth' })
    // 단추가 사라지며 초점을 잃지 않게 대화로 옮긴다
    scroll.focus({ preventScroll: true })
  }

  return (
    <>
      <div className="kit-chat-scroll" ref={scrollRef} tabIndex={-1}>
        <div className="kit-chat-log" ref={logRef} role="log" aria-label={label}>
          {children}
        </div>
      </div>
      <div className="kit-chat-dock">
        {!end && (
          <button type="button" className="kit-chat-down" aria-label={down.label} onClick={goDown}>
            {down.icon}
          </button>
        )}
        {dock}
      </div>
    </>
  )
}

type ChatTurnProps = {
  /** 내 말 */
  mine: ReactNode
  /** 낭독에만 — "내가 한 말" */
  mineLabel: string
  /** 말과 함께 보낸 사진 */
  sent?: ReactNode
  children: ReactNode
}

export const ChatTurn = ({ mine, mineLabel, sent, children }: ChatTurnProps) => (
  <section className="kit-chat-turn">
    {sent && <div className="kit-chat-sent">{sent}</div>}
    <p className="kit-chat-mine">
      <span className="kit-sr">{mineLabel} </span>
      {mine}
    </p>
    {children}
  </section>
)

type ChatAnswerProps = {
  /** 결론 한 문장 */
  lead?: ReactNode
  children?: ReactNode
  /** 아직 쓰는 중 — 낭독은 다 쓴 뒤에 한 번 읽는다 */
  writing?: boolean
}

export const ChatAnswer = ({ lead, children, writing = false }: ChatAnswerProps) => (
  <div className="kit-chat-answer" data-writing={writing ? '' : undefined} aria-busy={writing}>
    {lead && <h2 className="kit-chat-lead">{lead}</h2>}
    {children}
  </div>
)

type ChatStateProps = { kind: 'busy' | 'stopped' | 'error'; icon?: ReactNode; children: ReactNode; action?: { label: string; onClick: () => void } }

/** 기다림·멈춤·오류 한 줄 */
export const ChatState = ({ kind, icon, children, action }: ChatStateProps) => (
  <div className="kit-chat-state" data-kind={kind}>
    {icon}
    <span>{children}</span>
    {action && (
      <button type="button" className="kit-chat-state-button" onClick={action.onClick}>
        {action.label}
      </button>
    )}
  </div>
)

type ChatGuessProps<Value extends string> = { legend: string; options: { value: Value; label: string }[]; value: Value; onChange: (value: Value) => void }

/** 짐작한 값을 답 안에서 고친다 */
export const ChatGuess = <Value extends string>({ legend, options, value, onChange }: ChatGuessProps<Value>) => {
  const name = useId()
  return (
    <fieldset className="kit-chat-guess">
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input type="radio" name={name} checked={option.value === value} onChange={() => onChange(option.value)} />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}

export type BarPart = {
  /** 이름과 값을 함께 — "삶기 3분" */
  label: string
  value: number
  /** 답이 가리키는 조각 하나 */
  key?: boolean
}

/** 전체 가운데 얼마인지 보이는 막대. 좁아서 글자가 들어가지 않는 조각은 막대 아래에 적는다. 조각은 넷까지 — 더 많으면 값 줄(ChatFacts)이 낫다 */
export const ChatBar = ({ label, parts: given }: { label: string; parts: BarPart[] }) => {
  const parts = given.filter(({ value }) => value > 0)
  const ref = useRef<HTMLUListElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(function watchWidth() {
    const bar = ref.current
    if (!bar) return undefined
    const measure = () => setWidth(bar.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  const inside = barLabels({ parts, width })
  const rows = needsRows(inside)
  const longest = Math.max(...parts.map(({ value }) => value))
  const out = rows ? [] : parts.filter((_, at) => !inside[at])

  return (
    <div>
      <ul className="kit-chat-bar" data-rows={rows ? '' : undefined} ref={ref} aria-label={label}>
        {parts.map((part, at) => (
          <li key={part.label} data-key={part.key ? '' : undefined} data-out={rows || inside[at] ? undefined : ''} style={{ '--part': rows ? part.value / longest : part.value } as CSSProperties}>
            {rows || inside[at] ? part.label : <span className="kit-sr">{part.label}</span>}
          </li>
        ))}
      </ul>
      {out.length > 0 && (
        <p className="kit-chat-bar-out" data-align={outsideAlign(inside)} aria-hidden="true">
          {out.map((part) => (
            <span key={part.label}>{part.label}</span>
          ))}
        </p>
      )}
    </div>
  )
}

export const ChatFacts = ({ rows }: { rows: { name: string; value: ReactNode }[] }) => (
  <dl className="kit-chat-facts">
    {rows.map(({ name, value }) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
)

export const ChatAction = ({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: () => void }) => (
  <button type="button" className="kit-chat-action" aria-label={label} title={label} onClick={onClick}>
    {icon}
  </button>
)

/** 이어서 할 말 — 마지막 답에만 둔다 */
export const ChatNext = ({ label, says, onSay }: { label: string; says: string[]; onSay: (say: string) => void }) => (
  <ul className="kit-chat-next" aria-label={label}>
    {says.map((say) => (
      <li key={say}>
        <button type="button" className="kit-chat-next-button" onClick={() => onSay(say)}>
          {say}
        </button>
      </li>
    ))}
  </ul>
)

/* ---------------- 입력창 ---------------- */

type ChatComposerProps = {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  onStop: () => void
  busy: boolean
  label: string
  placeholder: string
  send: { label: string; icon: ReactNode }
  stopLabel: string
  /** 도구 단추(.kit-chat-tool) — 둘까지 */
  tools?: ReactNode
  /** 붙인 것(ChatChip) */
  chips?: ReactNode
  /** 붙인 것의 수 — 글 없이도 보낼 수 있는 것만 센다 */
  attached?: number
  inputRef?: Ref<HTMLTextAreaElement>
}

export const ChatComposer = ({ value, onChange, onSend, onStop, busy, label, placeholder, send, stopLabel, tools, chips, attached = 0, inputRef }: ChatComposerProps) => {
  const ownRef = useRef<HTMLTextAreaElement | null>(null)
  const sentAt = useRef<number | null>(null)
  const state = composerState({ text: value, attached, busy })

  useLayoutEffect(
    function growWithText() {
      const input = ownRef.current
      // field-sizing을 아는 브라우저는 CSS가 맞춘다
      if (!input || CSS?.supports?.('field-sizing', 'content')) return
      input.style.blockSize = 'auto'
      input.style.blockSize = `${input.scrollHeight}px`
    },
    [value],
  )

  const setRefs = (input: HTMLTextAreaElement | null) => {
    ownRef.current = input
    if (typeof inputRef === 'function') inputRef(input)
    else if (inputRef) inputRef.current = input
  }

  const isTouch = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

  const sendNow = () => {
    sentAt.current = performance.now()
    onSend()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (state === 'empty') return
    if (state === 'send') sendNow()
    else if (canStop({ sentAt: sentAt.current, now: performance.now() })) onStop()
    // 폰에서는 옮기지 않는다 — 화면 자판이 올라와 답을 가린다
    if (!isTouch()) ownRef.current?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const { key, shiftKey, keyCode, nativeEvent } = event
    if (enterAction({ key, shiftKey, keyCode, isComposing: nativeEvent.isComposing, touch: isTouch() }) !== 'send') return
    event.preventDefault()
    // 답을 만드는 동안의 Enter는 멈추기가 아니다 — 적던 말만 남긴다
    if (state === 'send') sendNow()
  }

  /** 상자의 빈 자리를 눌러도 적기 시작한다 */
  const focusInput = (event: PointerEvent<HTMLFormElement>) => {
    if ((event.target as Element).closest('button, textarea, input, a, label')) return
    event.preventDefault()
    ownRef.current?.focus()
  }

  return (
    <form className="kit-chat-composer" onSubmit={submit} onPointerDown={focusInput}>
      {chips && <div className="kit-chat-chips">{chips}</div>}
      <textarea
        ref={setRefs}
        className="kit-chat-input"
        rows={1}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <div className="kit-chat-tools">
        {tools}
        {/* 같은 단추가 뜻만 바꾸고, disabled 대신 aria-disabled다 — 갈아 끼우거나 잠그면 누른 뒤 초점이 사라진다 */}
        <button type="submit" className="kit-chat-send" aria-label={state === 'stop' ? stopLabel : send.label} aria-disabled={state === 'empty'}>
          {state === 'stop' ? <span className="kit-chat-stop" /> : send.icon}
        </button>
      </div>
    </form>
  )
}

export const ChatChip = ({ children, image, remove }: { children: ReactNode; image?: string; remove: { label: string; icon: ReactNode; onClick: () => void } }) => (
  <span className="kit-chat-chip">
    {image && <img src={image} alt="" />}
    <span>{children}</span>
    <button type="button" className="kit-chat-chip-remove" aria-label={remove.label} onClick={remove.onClick}>
      {remove.icon}
    </button>
  </span>
)
