/* 업무 화면의 판 — screen-kit-desk-board-list.css의 React 래퍼 두 꼴(QueueBoard · CaseBoard)과 그 안의 머리·주고받은 말·답장 칸·받은 그림.
 * 바깥 틀·되돌리기·처리 버튼은 ScreenKitDeskFrame.tsx, 급한 차례와 묶음은 deskBoard.ts(orderByWait · groupByWait · nextAfter). */
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode, RefObject } from 'react'
import { useBrief, useFollow } from './ScreenKitDeskFrame'
import './screen-kit-desk-board.css'
import './screen-kit-desk-board-list.css'

/* ---------------- queue — 급한 차례 줄 | 펼친 첫 건 ---------------- */

export type QueueItem = { id: string; wait: ReactNode; /** 아래 줄 — "약속 10:00" */ waitSub?: ReactNode; what: ReactNode; why: ReactNode; over?: boolean }

type QueueBoardProps = {
  label: string
  listLabel: string
  groups: { key: string; title: ReactNode; end?: ReactNode; items: QueueItem[] }[]
  current?: string | null
  onPick: (id: string) => void
  /** 새로 온 것 — 줄을 밀지 않고 띠로 모인다 */
  arrived?: { text: string; onShow: () => void } | null
  none?: ReactNode
  fresh?: string | null
  /** 펼친 건 — QueueHead · Talk · ReplyBox */
  children?: ReactNode
  openLabel?: string
  /** 좁은 화면에서 보이는 쪽 — 줄을 누르면 'open', back을 누르면 'list'. 없으면 줄 아래에 이어 보인다 */
  view?: 'list' | 'open'
  back?: ReactNode
}

export const QueueBoard = ({ label, listLabel, groups, current, onPick, arrived, none, fresh, children, openLabel, view, back }: QueueBoardProps) => {
  const listRef = useRef<HTMLDivElement>(null)
  useFollow({ ref: listRef, current })
  return (
    <section className="kit-desk-board" data-layout="queue" data-view={view} aria-label={label}>
      <div ref={listRef} className="kit-queue-list" role="group" aria-label={listLabel}>
        {arrived && (
          <button type="button" className="kit-queue-new" onClick={arrived.onShow}>
            {arrived.text}
          </button>
        )}
        {groups.map((group) => (
          <section key={group.key} aria-label={typeof group.title === 'string' ? group.title : undefined}>
            <h2 className="kit-queue-group">
              <span>{group.title}</span>
              <span>{group.end ?? group.items.length}</span>
            </h2>
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                className="kit-queue-row"
                data-id={item.id}
                data-over={item.over || undefined}
                data-fresh={fresh === item.id || undefined}
                data-hotkey-through={current === item.id || undefined}
                aria-current={current === item.id ? 'true' : undefined}
                onClick={() => onPick(item.id)}
              >
                <span className="kit-queue-wait">
                  {item.wait}
                  {item.waitSub && <small>{item.waitSub}</small>}
                </span>
                <span style={{ minInlineSize: 0 }}>
                  <span className="kit-queue-what">{item.what}</span>
                  <span className="kit-queue-why">{item.why}</span>
                </span>
              </button>
            ))}
          </section>
        ))}
        {groups.length === 0 && <p className="kit-desk-board-none">{none}</p>}
      </div>
      {children && (
        <article className="kit-queue-open" aria-label={openLabel}>
          {back && <div className="kit-queue-back">{back}</div>}
          {children}
        </article>
      )}
    </section>
  )
}

export const QueueHead = ({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) => (
  <header className="kit-queue-head">
    <div>
      <h2 className="kit-queue-title">{title}</h2>
      {sub && <p className="kit-queue-sub">{sub}</p>}
    </div>
    {children}
  </header>
)

export type TalkLine = { id: string; from: 'them' | 'us' | 'note'; who: string; when: string; text: ReactNode; /** 사진·파일 */ file?: ReactNode }

/** 주고받은 말 — 열면 마지막 말이 보인다(답할 말은 늘 끝에 있다) */
export const Talk = ({ lines, label }: { lines: TalkLine[]; label: string }) => {
  const listRef = useRef<HTMLOListElement>(null)
  const last = lines[lines.length - 1]?.id
  const first = lines[0]?.when + lines[0]?.who
  useEffect(
    function 마지막말보이기() {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
    },
    [last, first],
  )
  return (
    <ol ref={listRef} className="kit-talk" aria-label={label} tabIndex={0}>
      {lines.map((line) => (
        <li key={line.id} data-from={line.from}>
          <small>
            {line.who} {line.when}
          </small>
          <p>{line.text}</p>
          {line.file && <div className="kit-talk-file">{line.file}</div>}
        </li>
      ))}
    </ol>
  )
}

type ReplyBoxProps = {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  onSend: () => void
  /** 자주 쓰는 답 — 입력칸 위 */
  quick?: ReactNode
  /** 보내기 버튼 — 오른쪽 끝에 채운 것 하나 */
  children: ReactNode
  /** 방금 보낸 결과 — 버튼 왼쪽, 같은 줄에 5초 */
  result?: string | null
  /** 결과가 없을 때 그 자리에 둘 말 */
  hint?: ReactNode
  inputRef?: RefObject<HTMLTextAreaElement | null>
}

/** 답장 칸 — 늘 바닥. quick에 자주 쓰는 답, children에 보내기 버튼(type="submit"). Ctrl+Enter로도 보낸다 */
export const ReplyBox = ({ label, value, onChange, placeholder, onSend, quick, children, result, hint, inputRef }: ReplyBoxProps) => {
  const shown = useBrief(result)
  return (
    <form
      className="kit-reply"
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        onSend()
      }}
    >
      {quick && <div className="kit-reply-quick">{quick}</div>}
      <textarea
        ref={inputRef}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.repeat || event.nativeEvent.isComposing) return
          event.preventDefault()
          onSend()
        }}
      />
      <div className="kit-reply-acts">
        <p className="kit-reply-result" role="status">
          {shown || hint}
        </p>
        {children}
      </div>
    </form>
  )
}

/* ---------------- case — 줄 | 본문 | 사실과 처리 ---------------- */

type CaseBoardProps = {
  label: string
  /** 줄 — SideBlock과 DeskLine으로 */
  list: ReactNode
  listLabel: string
  /** 본문 — .kit-paper 종이와 .kit-case-lines 표 */
  children: ReactNode
  bodyLabel: string
  /** 사실과 처리(DeskFacts · DeskActions) */
  side: ReactNode
  sideLabel: string
  /** 좁은 화면에서 보이는 쪽 — 줄을 누르면 'case', 돌아가기를 누르면 'list' */
  view?: 'list' | 'case'
  back?: ReactNode
  current?: string | null
}

export const CaseBoard = ({ label, list, listLabel, children, bodyLabel, side, sideLabel, view = 'case', back, current }: CaseBoardProps) => {
  const listRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLElement>(null)
  const sideRef = useRef<HTMLDivElement>(null)
  const litRef = useRef(false)
  useFollow({ ref: listRef, current })
  // 다음 건은 맨 위부터 읽는다
  useEffect(
    function 본문맨위로() {
      if (bodyRef.current) bodyRef.current.scrollTop = 0
    },
    [current],
  )
  // 까닭이 가리킨 줄(DeskLine lit)이 접힌 아래에 있으면 보이게 — 켜졌는데 안 보이면 눌러도 아무 일이 없는 것 같다
  useEffect(function 켜진줄보이기() {
    const lines = [...(sideRef.current?.querySelectorAll<HTMLElement>('[data-lit]') ?? [])]
    if (!litRef.current) for (const line of [lines.at(-1), lines[0]]) line?.scrollIntoView?.({ block: 'nearest' })
    litRef.current = lines.length > 0
  })
  return (
    <section className="kit-desk-board" data-layout="case" data-view={view} aria-label={label}>
      <div ref={listRef} className="kit-case-list" role="group" aria-label={listLabel}>
        {list}
      </div>
      <article ref={bodyRef} className="kit-case-body" aria-label={bodyLabel} tabIndex={0}>
        {back && <div className="kit-case-back">{back}</div>}
        {children}
      </article>
      <div ref={sideRef} className="kit-case-side" role="group" aria-label={sideLabel}>
        {side}
      </div>
    </section>
  )
}

type CaseSpreadProps = {
  /** 받은 그림 — <img>나 그림 자리. 넓은 본문에서는 왼쪽 280에 늘 보인다 */
  source: ReactNode
  caption?: ReactNode
  sourceLabel: string
  /** 옮겨 적은 표(.kit-paper)와 함께 낸 서류(.kit-paper) — 넓으면 그림 오른쪽에 차례로 */
  children: ReactNode
  linesLabel: string
  /** 좁은 본문에서 보이는 쪽을 밖에서 바꿀 때 — 서류 줄을 누르면 그림 쪽으로 */
  view?: 'lines' | 'source'
  onView?: (view: 'lines' | 'source') => void
}

/** 받은 그림과 옮겨 적은 표를 견준다 — 본문이 744보다 좁으면 탭으로 하나씩(표가 먼저) */
export const CaseSpread = ({ source, caption, sourceLabel, children, linesLabel, view: given, onView }: CaseSpreadProps) => {
  const [own, setOwn] = useState<'lines' | 'source'>('lines')
  const view = given ?? own
  const boxRef = useRef<HTMLDivElement>(null)
  const seenRef = useRef(view)
  // 좁은 화면에서 서류 줄을 누르면 그림은 위쪽 탭에 있다 — 그 자리로 데려간다
  useEffect(
    function 바뀐쪽보이기() {
      if (seenRef.current === view) return
      seenRef.current = view
      const tabs = boxRef.current?.firstElementChild
      if (tabs && getComputedStyle(tabs).display !== 'none') boxRef.current?.scrollIntoView?.({ block: 'start' })
    },
    [view],
  )
  const tab = (name: 'lines' | 'source', text: string) => (
    <button type="button" className="kit-tab" aria-current={view === name ? 'true' : undefined} onClick={() => (onView ? onView(name) : setOwn(name))}>
      {text}
    </button>
  )
  return (
    <div ref={boxRef} className="kit-case-spread" data-view={view}>
      <div className="kit-tabs kit-case-tabs" role="group" aria-label={`${linesLabel}, ${sourceLabel}`}>
        {tab('lines', linesLabel)}
        {tab('source', sourceLabel)}
      </div>
      <figure className="kit-case-source" aria-label={sourceLabel}>
        {source}
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
      {children}
    </div>
  )
}
