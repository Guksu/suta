import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { bandGroups, bigEm, groupPins, moveOf, openedAfter, pickedPin, ratioOf, sheetOpen, shelfPlan, shelfSpans, slotRows, timeStates, type ShelfKind, type TimeState } from './appFirst'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-app-first.css'
import './screen-kit-app-first-map.css'
import './screen-kit-app-first-wide.css'

export { SHELF_MAX, TIME_LEAD, bandGroups, bigEm, groupPins, orderBands, pickedPin, ratioOf, shelfPlan, slotsLeft, timeStates, toggleSlot, type PinGroup, type ShelfKind, type TimeState } from './appFirst'

/* 앱의 첫 덩어리 아홉 꼴 — 마크업과 접근성 연결만 한다. 모양은 screen-kit-app-first.css(지도는 -map, 넓은 화면은 -wide), 무엇을 펼치고 칠할지는 appFirst.ts가 정한다.
 * 한 화면에 하나만 쓴다. 아이콘은 넘겨받는다(layout-principles의 Icon). 버튼은 .kit-button을 그대로 넘긴다. 아래 둘째 구역은 ScreenKitAppNext.tsx */

/** 물건 사진 — 이름이 글자로 곁에 있으면 alt를 비운다(기본) */
export type FirstPhoto = { src: string; alt?: string }

type FirstProps = { layout: string; label?: string; labelledBy?: string; state?: string; className?: string; children: ReactNode }

const First = ({ layout, label, labelledBy, state, className, children }: FirstProps) => (
  <section className={className ? `kit-first ${className}` : 'kit-first'} data-layout={layout} data-state={state} aria-label={label} aria-labelledby={labelledBy}>
    {children}
  </section>
)

const Chevron = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m9 18 6-6-6-6" />
  </svg>
)

/** 담기·빼기 — 수량 조절과 함께 다니는 두 획이라 여기서 그린다 */
const Stroke = ({ plus = false }: { plus?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d={plus ? 'M5 12h14M12 5v14' : 'M5 12h14'} />
  </svg>
)

const em = (text: string) => ({ '--kit-first-em': bigEm(text) }) as CSSProperties

/* ---------------- answer ---------------- */

type FirstAnswerProps = {
  /** 무엇의 값인가 — 14/400, 영역의 이름. 문장(sentence)이 스스로 다 말하면 비운다 — 그때는 문장이 제목이다 */
  label?: string
  /** 값 — "3,420,000원". 자릿수가 늘면 크기가 저절로 준다 */
  value?: string
  /** 값 대신 문장이 답일 때(값이 아직 없는 날 포함) — 30/600 두 줄까지. 0을 크게 세우지 않는다 */
  sentence?: ReactNode
  /** 견주는 한 줄 — 무엇과 견줬는지까지. 강조할 숫자는 <b> */
  sub?: ReactNode
  /** 나란한 버튼 둘(.kit-button + .kit-button-outline) 또는 하나 */
  actions?: ReactNode
  /** 값을 바로 풀어 주는 그림 하나 — 시간대 막대(<BarChart>)·예산 막대(<CategoryStack>). 값과 한 덩어리라 제목을 따로 달지 않는다 */
  children?: ReactNode
  className?: string
}

/** 묻는 값이 하나 — 얼마·며칠·몇 도 */
export const FirstAnswer = ({ label, value, sentence, sub, actions, children, className }: FirstAnswerProps) => {
  const id = useId()
  return (
    <First layout="answer" labelledBy={id} className={className}>
      {label && (
        <h2 className="kit-first-label" id={id}>
          {label}
        </h2>
      )}
      {value && (
        <p className="kit-first-value" style={em(value)}>
          {value}
        </p>
      )}
      {!value && sentence && label && <p className="kit-first-line">{sentence}</p>}
      {!value && sentence && !label && (
        <h2 className="kit-first-line" id={id}>
          {sentence}
        </h2>
      )}
      {sub && <p className="kit-first-sub">{sub}</p>}
      {children}
      {actions && <div className="kit-first-actions">{actions}</div>}
    </First>
  )
}

/* ---------------- status ---------------- */

type FirstStatusProps = {
  /** 지금 하는 일 — "지금 다리는 중" */
  doing: string
  /** 언제 끝나는지 — 30/600 문장. 화면에서 가장 큰 글자이자 상세로 가는 링크다 */
  when?: ReactNode
  /** 때 하나가 답일 때 문장 대신 — "18:57"을 56까지 키운다. 뒤따르는 말은 valueNote로("에 가져가세요", 20) */
  value?: string
  valueNote?: string
  href: string
  onOpen?: () => void
  /** 내 물건의 사진 — 화면 양 끝까지 선다. 남은 수가 사진에서 보이면 가장 좋다(걸린 옷 8벌과 빈 옷걸이 2개). 다른 사람의 물건이나 꾸밈 그림을 넣지 않는다 */
  photo?: FirstPhoto
  /** 시킨 것이 둘셋일 때 한 판에 모은 사진 — 첫째가 크다. 셋까지만 그린다 */
  photos?: FirstPhoto[]
  /** 남은 거리 한 줄 — 그 일의 단위로("8점 다림, 2점 남음"). 퍼센트로 적지 않는다 */
  left?: ReactNode
  /** 3px 선의 길이 — 사진이 없을 때만 그린다(같은 진행을 두 번 그리지 않는다) */
  done?: number
  total?: number
  /** 기다리는 동안 할 일 — 길 안내·전화(.kit-button-outline 둘까지) */
  actions?: ReactNode
  className?: string
}

/** 남이 하는 일을 기다린다 — 배송·세탁·수리·조리 */
export const FirstStatus = ({ doing, when, value, valueNote = '', href, onOpen, photo, photos = [], left, done, total, actions, className }: FirstStatusProps) => {
  const id = useId()
  const shots = photo ? [photo] : photos.slice(0, 3)
  return (
    <First layout="status" labelledBy={id} className={className}>
      <p className="kit-first-label">{doing}</p>
      {/* 뒤따르는 말은 값의 0.36배 — 글자 폭도 그만큼만 더해 한 줄에 든다 */}
      <h2 className={value ? 'kit-first-value' : 'kit-first-line'} id={id} style={value ? ({ '--kit-first-em': bigEm(value) + (valueNote ? bigEm(valueNote) * 0.36 : 0) } as CSSProperties) : undefined}>
        <a className="kit-first-open" href={href} onClick={onOpen}>
          {value ? (
            <>
              {value}
              {valueNote && <small>{valueNote}</small>}
            </>
          ) : (
            when
          )}
        </a>
      </h2>
      {shots.length > 1 ? (
        <div className="kit-first-photos">
          {shots.map(({ src, alt = '' }) => (
            <img key={src} src={src} alt={alt} />
          ))}
        </div>
      ) : shots.length === 1 ? (
        <img className="kit-first-photo" src={shots[0].src} alt={shots[0].alt ?? ''} />
      ) : (
        done !== undefined &&
        total !== undefined && <span className="kit-first-progress" style={{ '--kit-first-ratio': ratioOf({ done, total }) } as CSSProperties} aria-hidden="true" />
      )}
      {left && (
        <p className="kit-first-left">
          <span>{left}</span>
          <Chevron />
        </p>
      )}
      {actions && <div className="kit-first-actions">{actions}</div>}
    </First>
  )
}

export type FirstChoice = { id: string; name: string; sub?: ReactNode; photo?: FirstPhoto }

type FirstStatusNoneProps = {
  /** 고르게 하는 물음 — "무엇을 맡길까요?" */
  title: string
  /** 셋이 알맞다(여섯까지) */
  choices: FirstChoice[]
  picked: string[]
  onPick: (id: string) => void
  /** 주 버튼 하나 */
  action: ReactNode
  /** 방금 끝난 일 한 줄(FirstDone) — 큰 덩어리가 줄어든 자리 */
  done?: ReactNode
  className?: string
}

/** 맡긴 것이 없는 날 — 같은 자리가 고르는 칸이 된다 */
export const FirstStatusNone = ({ title, choices, picked, onPick, action, done, className }: FirstStatusNoneProps) => {
  const id = useId()
  return (
    <First layout="status" state="none" labelledBy={id} className={className}>
      {done}
      <h2 className="kit-first-line" id={id}>
        {title}
      </h2>
      <ul className="kit-first-choices">
        {choices.map(({ id: choice, name, sub, photo }) => (
          <li key={choice}>
            <button type="button" className="kit-first-choice" aria-pressed={picked.includes(choice)} onClick={() => onPick(choice)}>
              {photo && <img src={photo.src} alt={photo.alt ?? ''} />}
              <span className="kit-first-choice-name">{name}</span> {sub && <span className="kit-first-choice-sub">{sub}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div className="kit-first-actions">{action}</div>
    </First>
  )
}

/** 끝난 일 한 줄 — FirstStatusNone의 done에 넣는다 */
export const FirstDone = ({ href, title, sub, photo, onOpen }: { href: string; title: string; sub?: ReactNode; photo?: FirstPhoto; onOpen?: () => void }) => (
  <a className="kit-first-done" href={href} onClick={onOpen}>
    {photo && <img src={photo.src} alt={photo.alt ?? ''} />}
    <span className="kit-first-done-text">
      {title} {sub && <small>{sub}</small>}
    </span>
    <Chevron />
  </a>
)

/* ---------------- shelf ---------------- */

export type ShelfItem = {
  id: string
  /** 파는 단위까지 — "체리 500g". 낱알로 세는 이름("체리 40알")은 사진의 수와 어긋난다 */
  name: string
  price?: string
  /** 큰 자리의 통사진(390/220) — 그 물건이 상자나 매대에 가득한 장면. 누끼를 겹쳐 만들지 않는다 */
  scene?: string
  /** 배경을 지운 물건 사진 — 작은 칸에 선다. 아래 끝이 바닥에 닿게 자른 것 */
  photo?: string
  /** 실물 크기의 차례(0~1, 기본 1) — 가장 큰 것이 1. 작은 것부터 0.7 안팎까지 */
  size?: number
  /** 큰 자리의 값 옆에만 적는 짧은 말 — "6개 안팎", "예산 이호 농장" */
  note?: ReactNode
  href?: string
  soldOut?: boolean
  /** 다 팔린 까닭 — 이름 밑에 적는다("비로 못 땀") */
  reason?: string
}

export type ShelfWords = { add: string; more: string; less: string; quantity: (name: string) => string; /** 접힌 담은 수의 낭독 문장 — 보이는 숫자가 들어 있어야 한다 */ picked: (item: { name: string; count: number }) => string }

const SHELF_WORDS: ShelfWords = { add: '담기', more: '하나 더', less: '하나 빼기', quantity: (name) => `${name} 수량`, picked: ({ name, count }) => `${name} ${count}개 담음, 수량 바꾸기` }

type TakeProps = { item: ShelfItem; count: number; open: boolean; big?: boolean; /** 이미 담은 것이 있다 — 하단 주문 바가 주 버튼이니 큰 자리의 담기는 윤곽선이다 */ quiet?: boolean; words: ShelfWords; onOpen: () => void; onAdd: () => void; onRemove?: () => void }

/** 담기 → 수량 조절 → 담은 수. 셋이 같은 자리에서 바뀌므로 누르던 초점을 다음 버튼으로 옮긴다 */
const Take = ({ item: { name }, count, open, big, quiet, words, onOpen, onAdd, onRemove }: TakeProps) => {
  const box = useRef<HTMLSpanElement>(null)
  const follow = useRef(false)
  const stepping = open && count > 0
  useEffect(
    function followFocus() {
      if (!follow.current) return
      follow.current = false
      box.current?.querySelector<HTMLElement>('[data-take-focus]')?.focus({ preventScroll: true })
    },
    [stepping],
  )
  const press = (act: () => void) => () => {
    follow.current = true
    act()
  }
  if (stepping) {
    return (
      <span ref={box} className="kit-first-take" data-take="">
        <span className="kit-first-qty" role="group" aria-label={words.quantity(name)}>
          <button type="button" onClick={count === 1 ? press(() => onRemove?.()) : onRemove}>
            <Stroke />
            <span className="kit-sr">{words.less}</span>
          </button>
          <span role="status">{count}</span>
          <button type="button" data-take-focus="" onClick={onAdd}>
            <Stroke plus />
            <span className="kit-sr">{words.more}</span>
          </button>
        </span>
      </span>
    )
  }
  return (
    <span ref={box} className="kit-first-take" data-take="">
      {count > 0 ? (
        <button type="button" className="kit-first-add" data-count="" data-take-focus="" onClick={press(onOpen)}>
          <span aria-hidden="true">{count}</span>
          <span className="kit-sr">{words.picked({ name, count })}</span>
        </button>
      ) : (
        <button
          type="button"
          className={big ? `kit-button kit-button-small${quiet ? ' kit-button-outline' : ''}` : 'kit-first-add'}
          data-take-focus=""
          onClick={press(() => {
            onOpen()
            onAdd()
          })}
        >
          {big ? (
            <span>
              <span className="kit-sr">{name} </span>
              {words.add}
            </span>
          ) : (
            <>
              <Stroke plus />
              <span className="kit-sr">
                {name} {words.add}
              </span>
            </>
          )}
        </button>
      )}
    </span>
  )
}

type FirstShelfProps = {
  label: string
  /** 먼저 팔 것부터 — 첫 항목(팔 수 있고 사진이 있는)이 큰 자리에 선다 */
  items: ShelfItem[]
  /** 있으면 칸마다 담기가 선다 */
  onAdd?: (id: string) => void
  /** 담은 수 — 있으면 담은 칸이 수량 조절로 바뀐다. 장바구니의 숫자와 같은 값을 준다 */
  counts?: Record<string, number>
  onRemove?: (id: string) => void
  words?: Partial<ShelfWords>
  /** 다 팔린 날의 문장과 다음 한 줄 — "오늘 과일은 다 팔렸어요". 칸마다의 까닭(reason)은 되풀이하지 않는다 */
  outTitle?: string
  outSub?: ReactNode
  /** 사진 없는 칸의 선 아이콘(28) */
  noPhotoIcon?: ReactNode
  /** 여섯을 넘거나(grid) 사진이 모자라거나(rows) 팔 것이 없을 때(none) 대신 그릴 것 — .kit-grid·.kit-list·빈 상태 */
  fallback?: (kind: Exclude<ShelfKind, 'shelf'>) => ReactNode
  className?: string
}

/** 고를 것이 여섯 안팎 — 먼저 팔 것은 통사진으로 크게, 나머지는 한 벽 앞에 */
export const FirstShelf = ({ label, items, onAdd, counts, onRemove, words: given, outTitle, outSub, noPhotoIcon, fallback, className }: FirstShelfProps) => {
  const [open, setOpen] = useState<string | null>(null)
  useEffect(
    function closeOutside() {
      if (!open) return
      // 다른 곳을 누르거나 초점이 떠나면 접는다 — 열린 조절이 화면에 여럿 남지 않는다
      const leave = (event: Event) => {
        const target = event.target instanceof Element ? event.target.closest('[data-take]') : null
        if (!target || target.closest('[data-shelf-id]')?.getAttribute('data-shelf-id') !== open) setOpen(null)
      }
      document.addEventListener('pointerdown', leave)
      document.addEventListener('focusin', leave)
      return () => {
        document.removeEventListener('pointerdown', leave)
        document.removeEventListener('focusin', leave)
      }
    },
    [open],
  )
  const { kind, lead, rest } = shelfPlan({ items })
  if (kind !== 'shelf') return <>{fallback?.(kind)}</>
  const words = { ...SHELF_WORDS, ...given }
  const out = !lead && outTitle
  const spans = shelfSpans(rest.length)
  // 줄의 첫 칸과 끝 칸 — 화면 끝에서 떨어지는 거리가 다르다
  const edgeOf = (index: number) => {
    const from = spans.slice(0, index).reduce((sum, span) => sum + span, 0)
    const [start, end] = [from % 6 === 0, (from + spans[index]) % 6 === 0]
    return start && end ? 'both' : start ? 'start' : end ? 'end' : undefined
  }
  const nameOf = ({ name, href }: ShelfItem) =>
    href ? (
      <a className="kit-first-open" href={href}>
        {name}
      </a>
    ) : (
      name
    )
  const quiet = Object.values(counts ?? {}).some((count) => count > 0)
  const isOpen = (id: string) => open === id && (counts?.[id] ?? 0) > 0
  const take = ({ item, big }: { item: ShelfItem; big?: boolean }) =>
    onAdd && (
      <Take item={item} big={big} quiet={quiet} count={counts?.[item.id] ?? 0} open={open === item.id} words={words} onOpen={() => setOpen(item.id)} onAdd={() => onAdd(item.id)} onRemove={onRemove && (() => onRemove(item.id))} />
    )
  return (
    <First layout="shelf" label={label} className={className}>
      {lead && (
        <article className="kit-first-lead" data-shelf-id={lead.id}>
          {lead.scene ? (
            <img className="kit-first-scene" src={lead.scene} alt="" />
          ) : (
            <span className="kit-first-stand">
              <img src={lead.photo} alt="" />
            </span>
          )}
          <div className="kit-first-tag">
            <h2 className="kit-first-tag-name">{nameOf(lead)}</h2>
            {(lead.price || lead.note) && (
              <p className="kit-first-tag-value">
                {lead.price} {lead.note && <small>{lead.note}</small>}
              </p>
            )}
            {take({ item: lead, big: true })}
          </div>
        </article>
      )}
      {out && (
        <div className="kit-first-who">
          <h2 className="kit-first-line">{outTitle}</h2>
          {outSub && <p className="kit-first-sub">{outSub}</p>}
        </div>
      )}
      {rest.length > 0 && (
        <ul className="kit-first-rest">
          {rest.map((item, index) => (
            <li
              key={item.id}
              className="kit-first-item"
              data-shelf-id={item.id}
              data-span={spans[index]}
              data-edge={edgeOf(index)}
              data-empty={item.soldOut ? '' : undefined}
              data-long={(item.price?.length ?? 0) > 7 ? '' : undefined}
              data-open={isOpen(item.id) ? '' : undefined}
              style={item.size ? ({ '--kit-first-size': item.size } as CSSProperties) : undefined}
            >
              <span className="kit-first-stand">{item.soldOut ? null : item.photo ? <img src={item.photo} alt="" /> : noPhotoIcon}</span>
              <span className="kit-first-tag-name">{nameOf(item)}</span>
              {item.soldOut ? !out && item.reason && <span className="kit-first-tag-note">{item.reason}</span> : item.price && <span className="kit-first-tag-value">{item.price}</span>}
              {!item.soldOut && take({ item })}
            </li>
          ))}
        </ul>
      )}
    </First>
  )
}

/* ---------------- now ---------------- */

export type TimeItem = {
  id: string
  /** 자정부터 센 분 — 12:30은 750 */
  at: number
  /** 때의 이름 — "점심 12:30" */
  when: string
  /** 접었을 때의 한 줄 — "해무린정, 보미랄정" */
  what: string
  done: boolean
  /** 실제로 한 때 — "8:04" */
  doneText?: string
  /** 펼쳤을 때의 물건 — 하나에서 넷. 사진은 모두 같은 배율로 그려 같은 크기(104×92)의 투명 바탕에 얹은 것 */
  things: { name: string; sub?: ReactNode; photo?: FirstPhoto }[]
}

type FirstNowProps = {
  label: string
  times: TimeItem[]
  /** 지금 — 자정부터 센 분 */
  now: number
  /** 지금 때의 제목 밑 한 줄 — "4분 지남". 때가 바뀌면 사라져야 하므로 때마다 다르면 함수로 준다 */
  nowText?: ReactNode | ((time: TimeItem) => ReactNode)
  /** 끝내기 버튼의 글자 — "먹었어요" */
  action: string
  onDone: (id: string) => void
  /** 주 버튼 밑의 글자 버튼 — 미루기·건너뛰기. 둘까지 */
  extras?: { label: string; onClick: (id: string) => void }[]
  /** 있으면 방금 끝낸 줄에 되돌리기가 선다 */
  onUndo?: (id: string) => void
  undoLabel?: string
  /** 놓친 줄의 글자 */
  missedText?: string
  /** 다 끝낸 뒤 — 큰 글자와 다음 한 줄 */
  restTitle: string
  restSub?: ReactNode
  /** 때가 되기 몇 분 전부터 지금으로 치는가 — 기본 30 */
  lead?: number
  className?: string
}

const placeOf = (row: HTMLElement) => {
  const when = row.querySelector<HTMLElement>('.kit-first-when')
  const box = when?.getBoundingClientRect()
  return { row: { top: row.getBoundingClientRect().top }, when: { left: box?.left ?? 0, top: box?.top ?? 0, size: when ? parseFloat(getComputedStyle(when).fontSize) : NaN } }
}

const rowsOf = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.kit-first-time')]
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** 펼친 때의 물건과 버튼을 복제해 제자리에서 사라지게 둔다 — 진짜는 이미 다음 때로 바뀌어 있다. 읽히지도 눌리지도 않는다 */
const leaveGhosts = ({ root, row, into }: { root: HTMLElement; row: HTMLElement; into: HTMLElement }) => {
  const origin = root.getBoundingClientRect()
  into.replaceChildren(
    ...[...row.children]
      .filter((child) => !child.classList.contains('kit-first-when'))
      .map((child) => {
        const { top, left, width } = child.getBoundingClientRect()
        const ghost = child.cloneNode(true) as HTMLElement
        ghost.classList.add('kit-first-gone')
        ghost.setAttribute('aria-hidden', 'true')
        ghost.setAttribute('inert', '')
        ghost.style.cssText = `top:${top - origin.top}px;left:${left - origin.left}px;width:${width}px`
        ghost.addEventListener('animationend', () => ghost.remove())
        return ghost
      }),
  )
}

/** 정해진 때에 할 일이 하루 여러 번 — 지난 때는 한 줄, 지금 때만 펼친다 */
export const FirstNow = ({ label, times, now, nowText, action, onDone, extras, onUndo, undoLabel = '되돌리기', missedText = '놓침', restTitle, restSub, lead, className }: FirstNowProps) => {
  const states = timeStates({ times, now, lead })
  const root = useRef<HTMLDivElement>(null)
  const leaving = useRef<HTMLDivElement>(null)
  // 누른 순간의 상태와 자리 — 바뀐 뒤 새로 펼친 때로 초점을 옮기고, 줄을 예전 자리에서 제자리로 움직인다(누른 버튼은 접히며 사라진다)
  const before = useRef<{ states: TimeState[]; places: Map<string, ReturnType<typeof placeOf>> } | null>(null)
  const [pressed, setPressed] = useState<string | null>(null)
  const opened = states.indexOf('now')

  useLayoutEffect(function settleRows() {
    const from = before.current
    if (!from || !root.current) return
    const to = openedAfter({ before: from.states, after: states })
    if (to === null) return
    before.current = null
    const closed = from.states.indexOf('now')
    if (still()) leaving.current?.replaceChildren()
    else {
      rowsOf(root.current).forEach((row, index) => {
        row.removeAttribute('data-moved') // 지난번 움직임이 남아 있으면 같은 이름의 움직임이 다시 시작되지 않는다
        const place = from.places.get(times[index].id)
        if (!place) return
        const { slide, dx, dy, scale } = moveOf({ from: place, to: placeOf(row) })
        for (const [name, value] of Object.entries({ slide: `${slide}px`, dx: `${dx}px`, dy: `${dy}px`, scale: String(scale) })) row.style.setProperty(`--_${name}`, value)
        row.setAttribute('data-moved', index === to ? 'open' : index === closed ? 'close' : 'slide')
      })
    }
    root.current.querySelector<HTMLElement>('[data-first-focus]')?.focus({ preventScroll: true })
  })

  const remember = () => {
    const box = root.current
    before.current = { states, places: new Map(box ? rowsOf(box).map((row, index) => [times[index].id, placeOf(row)]) : []) }
    const row = box?.querySelector<HTMLElement>('[data-state="now"]')
    if (box && row && leaving.current && !still()) leaveGhosts({ root: box, row, into: leaving.current })
  }
  const finish = (id: string) => {
    remember()
    setPressed(id)
    onDone(id)
  }
  const undo = (id: string) => {
    remember()
    onUndo?.(id)
  }

  return (
    <First layout="now" label={label} state={opened < 0 ? 'rest' : undefined} className={className}>
      <div className="kit-first-day" ref={root}>
        {opened < 0 && (
          <div className="kit-first-rested" data-opened={pressed ? '' : undefined}>
            <h2 className="kit-first-line" tabIndex={-1} data-first-focus="">
              {restTitle}
            </h2>
            {restSub && <p className="kit-first-sub">{restSub}</p>}
          </div>
        )}
        {times.length > 0 && (
          <ol className="kit-first-times">
            {times.map((time, index) => {
              const state = states[index]
              if (state === 'now') {
                const text = typeof nowText === 'function' ? nowText(time) : pressed ? null : nowText
                return (
                  <li key={time.id} className="kit-first-time" data-state="now" aria-current="step">
                    <h2 className="kit-first-when" tabIndex={-1} data-first-focus="">
                      {time.when}
                    </h2>
                    {text && <p className="kit-first-aside">{text}</p>}
                    <ul className="kit-first-doses">
                      {time.things.map((thing) => (
                        <li key={thing.name} className="kit-first-dose">
                          {thing.photo && <img src={thing.photo.src} alt={thing.photo.alt ?? ''} />}
                          <span className="kit-first-dose-name">{thing.name}</span> {thing.sub && <span className="kit-first-dose-sub">{thing.sub}</span>}
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="kit-button" onClick={() => finish(time.id)}>
                      {action}
                    </button>
                    {extras && extras.length > 0 && (
                      <div className="kit-first-texts">
                        {extras.slice(0, 2).map((extra) => (
                          <button key={extra.label} type="button" className="kit-first-text" onClick={() => extra.onClick(time.id)}>
                            {extra.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </li>
                )
              }
              const undoable = state === 'done' && onUndo && time.id === pressed
              const did = state === 'done' ? time.doneText : state === 'missed' ? missedText : null
              return (
                <li key={time.id} className="kit-first-time" data-state={state}>
                  <span className="kit-first-when">{time.when}</span> <span className="kit-first-what">{time.what}</span>{' '}
                  {(did || undoable) && (
                    <span className="kit-first-did">
                      {did && <span>{did}</span>}
                      {undoable && (
                        <button type="button" className="kit-first-text" onClick={() => undo(time.id)}>
                          <span className="kit-sr">{time.when} </span>
                          {undoLabel}
                        </button>
                      )}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
        )}
        <div ref={leaving} />
      </div>
    </First>
  )
}

/* ---------------- thing ---------------- */

export type FirstTool = { label: string; icon: ReactNode; /** 지금 해야 하는 일 — 맨 앞 하나만 칠한다 */ primary?: boolean; onClick?: () => void; href?: string }

type FirstThingProps = {
  name: string
  /** 지금 상태 — 세는 값으로 18/600. "물 준 지 9일", 한 뒤에는 "오늘 10:05에 물 줌" */
  condition: ReactNode
  /** 상태가 뜻하는 것 한 줄 — "흙이 말랐어요" */
  sub?: ReactNode
  /** 내 물건 사진(배경을 지운 것). 없으면 자리도 없다 */
  photo?: FirstPhoto
  /** 한 뒤의 사진 — photo와 같은 크기·같은 자리로 자른 것(젖은 흙). shown이 true면 photo 위에 겹쳐 나타난다 */
  after?: { src: string; shown: boolean }
  /** 바로 하는 일 — 넷까지 */
  tools: FirstTool[]
  className?: string
}

/** 내 것 하나를 돌본다 — 차·화분·반려동물·기기 */
export const FirstThing = ({ name, condition, sub, photo, after, tools, className }: FirstThingProps) => {
  const id = useId()
  const four = tools.slice(0, 4)
  const primary = four.findIndex((tool) => tool.primary)
  return (
    <First layout="thing" labelledBy={id} className={className}>
      <div className="kit-first-who">
        <h2 className="kit-first-name" id={id}>
          {name}
        </h2>
        <p className="kit-first-state">{condition}</p>
        {sub && <p className="kit-first-sub">{sub}</p>}
      </div>
      {photo && (
        <span className="kit-first-object">
          <img src={photo.src} alt={photo.alt ?? ''} />
          {after && <img src={after.src} alt="" data-off={after.shown ? undefined : ''} />}
        </span>
      )}
      {four.length > 0 && (
        <ul className="kit-first-tools">
          {four.map(({ label, icon, onClick, href }, index) => {
            const body = (
              <>
                <span className="kit-first-tool-icon" aria-hidden="true">
                  {icon}
                </span>
                {label}
              </>
            )
            const marked = index === primary ? '' : undefined
            // 자리로 센다 — 누른 뒤 이름이 바뀌어도(물 주기 → 되돌리기) 같은 버튼이라 초점이 남는다
            return (
              <li key={index}>
                {href ? (
                  <a className="kit-first-tool" data-primary={marked} href={href} onClick={onClick}>
                    {body}
                  </a>
                ) : (
                  <button type="button" className="kit-first-tool" data-primary={marked} onClick={onClick}>
                    {body}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </First>
  )
}

/* ---------------- bands ---------------- */

export type Band = {
  id: string
  /** 이름 — 40/600. 여섯 자를 넘으면 저절로 준다 */
  name: string
  /** 둘째 줄 — 어디로 */
  to?: string
  /** 셋째 줄 — 지금 어디에. 이름씨와 숫자로 12자 안쪽("2정류장 전, 여유"). 값이 이미 "곧 도착"이면 도착을 되풀이하지 않는다("여유") */
  at?: ReactNode
  /** 견줄 값. 지금 고를 수 없으면(운행 끝·준비 중) null — 맨 아래 56 한 줄로 간다 */
  value: number | null
  /** 값의 단위 — 숫자 옆에 16으로 */
  unit?: string
  /** 숫자 대신 적을 말 — "곧 도착". value가 null이면 언제 다시 되는지("23:40부터") */
  word?: string
  href?: string
}

type FirstBandsProps = {
  label: string
  bands: Band[]
  /** 작을수록 좋은가(몇 분·얼마 — 기본), 클수록 좋은가(남은 자리) */
  better?: 'low' | 'high'
  /** 고를 수 있는 것이 하나도 없을 때 — 다음이 언제인지를 40/600으로("첫차 5:10") */
  restTitle?: string
  restSub?: ReactNode
  className?: string
}

const BandName = ({ name, href }: { name: string; href?: string }) =>
  href ? (
    <a className="kit-first-band-name kit-first-open" href={href} style={em(name)}>
      {name}
    </a>
  ) : (
    <span className="kit-first-band-name" style={em(name)}>
      {name}
    </span>
  )

/** 지금 값으로 견준다 — 맨 앞 띠 하나만 칠한다 */
export const FirstBands = ({ label, bands, better, restTitle, restSub, className }: FirstBandsProps) => {
  const { live, ended } = bandGroups({ bands, better })
  return (
    <First layout="bands" label={label} state={live.length === 0 ? 'rest' : undefined} className={className}>
      {live.length === 0 && restTitle && <h2 className="kit-first-next">{restTitle}</h2>}
      {live.length === 0 && restSub && <p className="kit-first-sub">{restSub}</p>}
      <ol className="kit-first-bands" style={{ '--kit-first-live': live.length || 1 } as CSSProperties}>
        {live.map(({ id, name, to, at, value, unit, word, href }, index) => (
          <li key={id} className="kit-first-band" data-first={index === 0 ? '' : undefined}>
            <BandName name={name} href={href} />{' '}
            <span className="kit-first-band-value" data-word={word ? '' : undefined}>
              {word ?? value?.toLocaleString()}
              {!word && unit && <small>{unit}</small>}
            </span>{' '}
            {to && <span className="kit-first-band-to">{to}</span>} {at && <span className="kit-first-band-at">{at}</span>}
          </li>
        ))}
        {ended.map(({ id, name, word, href }) => (
          <li key={id} className="kit-first-band" data-ended="">
            <BandName name={name} href={href} /> <span className="kit-first-band-value">{word}</span>
          </li>
        ))}
      </ol>
    </First>
  )
}

/* ---------------- slots ---------------- */

type FirstSlotsProps = {
  /** 남은 수를 말하는 문장 — "3번만 더 오면 / 식빵을 드려요". 줄은 뜻이 끊기는 곳에서 <br>로 나눈다 */
  title: ReactNode
  sub?: ReactNode
  /** 물건이 있으면 true, 빈 자리면 false */
  slots: readonly boolean[]
  /** 실물의 한 줄 칸 수 */
  perRow: number
  /** 칸에 놓인 물건의 사진 */
  object: (index: number) => FirstPhoto
  /** 있으면 칸을 누를 수 있다 */
  onToggle?: (index: number) => void
  /** 누르는 칸의 이름 — "월요일 아침 약" */
  slotLabel?: (index: number) => string
  /** 보기만 하는 판의 이름 — "열 칸 중 일곱 칸을 채웠어요" */
  boardLabel?: string
  /** 줄 이름(요일)과 맨 위의 열 이름("아침 8시") */
  rowLabels?: string[]
  colLabels?: string[]
  /** 오늘 줄(0부터) */
  nowRow?: number
  /** 빈 칸 안의 글자(칸 번호·선물) */
  mark?: (index: number) => ReactNode
  /** 누를 수 없는 칸 — 아직 오지 않은 날. 물건이 흐려지고 눌리지 않는다 */
  locked?: (index: number) => boolean
  /** 칸 밑의 작은 글 — 찍은 날짜("12/3"). 하나라도 주면 모든 칸이 그 높이를 비워 둔다 */
  note?: (index: number) => ReactNode
  /** pill은 옆으로 긴 칸(3:1) — 오늘 줄이 크고 다른 날은 작다. 기본은 둥근 칸 */
  shape?: 'pill'
  /** 물건 크기(--kit-first-slot-object)·칸 간격·판의 색 같은 CSS 변수 */
  style?: CSSProperties
  /** 판 밑의 한 줄 */
  foot?: ReactNode
  /** 버튼 하나(.kit-button) — 번호 보여 주기·받기 */
  actions?: ReactNode
  className?: string
}

/** 정해진 개수를 없애거나 채운다 — 약 판·도장판·횟수권 */
export const FirstSlots = ({ title, sub, slots, perRow, object, onToggle, slotLabel, boardLabel, rowLabels, colLabels, nowRow, mark, locked, note, shape, style, foot, actions, className }: FirstSlotsProps) => {
  const id = useId()
  const noted = slots.some((_, index) => note?.(index))
  const cell = ({ index, slot }: { index: number; slot: boolean }) => {
    const state = slot ? 'full' : 'empty'
    const photo = object(index)
    if (!onToggle) {
      return (
        <span className="kit-first-slot" data-state={state}>
          {slot ? <img src={photo.src} alt="" /> : mark && <span>{mark(index)}</span>}
        </span>
      )
    }
    // 누르는 판은 사진을 늘 두고 CSS가 숨긴다 — 눌렀을 때 가라앉고, 다시 누르면 올라온다
    return (
      <button type="button" className="kit-first-slot" data-state={state} aria-pressed={slot} aria-label={slotLabel?.(index)} disabled={locked?.(index)} onClick={() => onToggle(index)}>
        {mark && <span aria-hidden="true">{mark(index)}</span>}
        <img src={photo.src} alt="" />
      </button>
    )
  }
  return (
    <First layout="slots" labelledBy={id} className={className}>
      <div className="kit-first-who">
        <h2 className="kit-first-line" id={id}>
          {title}
        </h2>
        {sub && <p className="kit-first-sub">{sub}</p>}
      </div>
      <div className="kit-first-board" data-shape={shape} data-named={rowLabels ? '' : undefined} style={{ '--kit-first-columns': perRow, ...style } as CSSProperties} role={onToggle ? undefined : 'img'} aria-label={onToggle ? undefined : boardLabel}>
        {colLabels && (
          <div className="kit-first-slot-cols">
            {colLabels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        )}
        {slotRows({ slots, perRow }).map((row, rowIndex) => (
          <div key={row[0].index} className="kit-first-slot-row" data-now={rowIndex === nowRow ? '' : undefined}>
            {rowLabels && <span className="kit-first-slot-label">{rowLabels[rowIndex]}</span>}
            {row.map((one) => (
              <span key={one.index} className="kit-first-slot-cell">
                {cell(one)}
                {noted && <small className="kit-first-slot-note">{note?.(one.index)}</small>}
              </span>
            ))}
          </div>
        ))}
      </div>
      {foot && <p className="kit-first-foot">{foot}</p>}
      {actions && <div className="kit-first-actions">{actions}</div>}
    </First>
  )
}

/* ---------------- resume ---------------- */

type FirstResumeProps = {
  /** 하던 것의 이름. 하던 것이 없으면 물음("어디부터 걸을까요?") */
  name: string
  /** 남은 양 — 이름 오른쪽 끝에 28/600. "5.4km" + valueNote "남음" */
  value?: string
  valueNote?: string
  /** 마지막 자리 한 줄 — "가마솥 쉼터까지 걸음" */
  sub?: ReactNode
  /** 그 물건의 사진 — 화면 양 끝까지. 없으면 이름이 커져 자리를 채운다 */
  photo?: FirstPhoto
  /** 버튼 하나(.kit-button) */
  action: ReactNode
  className?: string
}

/** 하던 것 하나를 잇는다 — 강의·길·책·게임. 진행 막대를 그리지 않는다(남은 양을 숫자가 이미 말한다) */
export const FirstResume = ({ name, value, valueNote, sub, photo, action, className }: FirstResumeProps) => {
  const id = useId()
  return (
    <First layout="resume" labelledBy={id} className={className}>
      {photo && <img className="kit-first-photo" src={photo.src} alt={photo.alt ?? ''} />}
      <div className="kit-first-who">
        <h2 className="kit-first-name" id={id}>
          {name}
        </h2>
        {value && (
          <p className="kit-first-amount">
            {value} {valueNote && <small>{valueNote}</small>}
          </p>
        )}
        {sub && <p className="kit-first-sub">{sub}</p>}
      </div>
      {action}
    </First>
  )
}

/* ---------------- map ---------------- */

export type FirstPin = {
  id: string
  /** 지도 안의 자리(%) — 알약의 꼬리 끝이 그 자리다 */
  x: number
  y: number
  /** 핀에 적는 값 — "3대"·"292원" */
  value: string
  /** 낭독 이름 — 보이는 값이 들어 있어야 한다("성수 공영주차장, 빈 자리 3대") */
  label: string
  /** 지금 못 쓰는 자리 */
  off?: boolean
}

type FirstMapProps<T extends FirstPin> = {
  label: string
  /** 지도 그림 — svg·img·지도 라이브러리의 바깥 요소 */
  map: ReactNode
  /** 켜 둔 조건에 맞는 핀만 넘긴다 — 맞지 않는 핀은 흐리게 남기지 않는다 */
  pins: readonly T[]
  picked: string | null
  onPick: (id: string) => void
  /** 있으면 48px 안에서 겹치는 핀을 "3곳"으로 묶는다 — 누르면 그 핀들의 id를 준다(가까이 당겨 보여 준다) */
  onCluster?: (ids: string[]) => void
  clusterText?: { count: (count: number) => string; hint: string }
  /** 있으면 시트 위 오른쪽에 내 위치 버튼이 선다 */
  onLocate?: () => void
  locateLabel?: string
  /** 지도 위의 검색칸·칩 줄 */
  top?: ReactNode
  /** 고른 자리의 이름·거리·버튼 */
  sheet: (pin: T) => ReactNode
  /** 손잡이를 끌거나 누르면 펼치는 자세한 내용. 없으면 손잡이도 없다 */
  more?: (pin: T) => ReactNode
  moreLabel?: string
  /** 핀이 하나도 없을 때 시트에 적는 까닭과 길 */
  empty?: ReactNode
  className?: string
}

const Handle = ({ open, label, controls, onChange }: { open: boolean; label: string; controls: string; onChange: (open: boolean) => void }) => {
  const from = useRef<number | null>(null)
  const pulled = useRef(false)
  const start = ({ clientY, pointerId, currentTarget }: PointerEvent<HTMLButtonElement>) => {
    from.current = clientY
    pulled.current = false
    currentTarget.setPointerCapture?.(pointerId)
  }
  const end = ({ clientY }: PointerEvent<HTMLButtonElement>) => {
    const dy = from.current === null ? 0 : clientY - from.current
    from.current = null
    if (Math.abs(dy) < 24) return
    pulled.current = true // 끌기가 남긴 click이 방금 펼친 것을 도로 접지 않게
    onChange(sheetOpen({ open, dy }))
  }
  return (
    <button
      type="button"
      className="kit-first-handle"
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      onPointerDown={start}
      onPointerUp={end}
      onPointerCancel={() => (from.current = null)}
      onClick={({ detail }) => {
        if (pulled.current && detail > 0) return
        onChange(sheetOpen({ open, dy: 0 }))
      }}
    >
      <span className="kit-sr">{label}</span>
    </button>
  )
}

/** 위치가 답이다 — 값이 든 핀과 아래 시트 */
export const FirstMap = <T extends FirstPin>({
  label,
  map,
  pins,
  picked,
  onPick,
  onCluster,
  clusterText = { count: (count) => `${count}곳`, hint: '가까이 보기' },
  onLocate,
  locateLabel = '내 위치',
  top,
  sheet,
  more,
  moreLabel = '자세히',
  empty,
  className,
}: FirstMapProps<T>) => {
  const id = useId()
  const area = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [open, setOpen] = useState(false)
  useEffect(function measure() {
    if (!area.current || typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(([{ contentRect }]) => setSize({ width: contentRect.width, height: contentRect.height }))
    watch.observe(area.current)
    return () => watch.disconnect()
  }, [])
  const pin = pickedPin({ pins, picked })
  const groups = groupPins({ pins, ...(onCluster ? size : { width: 0, height: 0 }), picked: pin?.id })
  const at = ({ x, y }: { x: number; y: number }) => ({ '--x': `${x}%`, '--y': `${y}%` }) as CSSProperties
  const detail = pin && more?.(pin)
  return (
    <First layout="map" label={label} className={className}>
      <div className="kit-first-map" ref={area}>
        {map}
        {groups.map(({ ids, x, y }) => {
          const one = pins.find((candidate) => candidate.id === ids[0])
          if (ids.length > 1) {
            return (
              <button key={ids.join('+')} type="button" className="kit-first-pin" data-group="" style={at({ x, y })} onClick={() => onCluster?.(ids)}>
                {clusterText.count(ids.length)}
                <span className="kit-sr"> {clusterText.hint}</span>
              </button>
            )
          }
          return (
            one && (
              <button key={one.id} type="button" className="kit-first-pin" style={at({ x, y })} data-off={one.off ? '' : undefined} aria-pressed={one.id === pin?.id} aria-label={one.label} onClick={() => onPick(one.id)}>
                {one.value}
              </button>
            )
          )
        })}
        {top && <div className="kit-first-map-top">{top}</div>}
        {onLocate && (
          <button type="button" className="kit-first-locate" aria-label={locateLabel} onClick={onLocate}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>
          </button>
        )}
      </div>
      <div className="kit-first-sheet">
        {detail && <Handle open={open} label={moreLabel} controls={id} onChange={setOpen} />}
        <div aria-live="polite">{pin ? sheet(pin) : empty}</div>
        {detail && open && (
          <div className="kit-first-more" id={id}>
            {detail}
          </div>
        )}
      </div>
    </First>
  )
}
