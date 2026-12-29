import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-dashboard.css'
import './screen-kit-desk.css'
import { ariaSortOf, menuKeyAction, menuPlacement, nextSort, pageRange, pagerItems, type CheckState, type SortDirection, type SortState } from './deskList'
import { deadlineOf } from './deadline'

/* screen-kit — 데스크톱 업무 도구(관리 표·직원 계정·작업 목록·거르기 있는 목록)의 React 래퍼.
 * 모양은 CSS(screen-kit.css·-app.css·-dashboard.css·-desk.css)가 맡고, 여기서는 고르기·정렬·쪽·메뉴 키·패널 포커스만 잇는다.
 * 로직은 deskList.ts·deadline.ts(의존성 0)에 있다 — 순수 JS 프로젝트는 그 둘과 CSS만 복사해 같은 마크업을 쓴다(references/markup.md).
 * 메뉴는 dropdown-menu·select 패턴을 가져오지 않고 상태 선택·행 메뉴에 필요한 최소(위아래·숫자 키·Esc·바깥 누름·포커스 되돌리기)만 둔다.
 * 하위 메뉴·검색 같은 것이 필요하면 dropdown-menu 패턴을 쓴다. */

const Svg = ({ size = 16, children }: { size?: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

const ChevronDown = ({ size = 14, up = false }: { size?: number; up?: boolean }) => (
  <Svg size={size}>
    <path d={up ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6'} />
  </Svg>
)
const ChevronLeft = () => (
  <Svg>
    <path d="m15 18-6-6 6-6" />
  </Svg>
)
const ChevronRight = () => (
  <Svg>
    <path d="m9 18 6-6-6-6" />
  </Svg>
)
const CheckMark = () => (
  <Svg>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
)
const MoreIcon = () => (
  <Svg>
    <circle cx="5" cy="12" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
  </Svg>
)
const CloseIcon = ({ size = 16 }: { size?: number }) => (
  <Svg size={size}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Svg>
)
const PlusIcon = () => (
  <Svg>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
const MenuIcon = () => (
  <Svg size={22}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </Svg>
)

/* ---------------- 앱 바깥 틀 — 옆 메뉴 + 위 막대(좁은 폭) + 본문 ---------------- */

export type DeskNavItem = { href: string; label: string; icon?: ReactNode; count?: number | string; current?: boolean }
export type DeskNavGroup = { label?: string; items: DeskNavItem[] }

type DeskShellProps = {
  /** 작업 공간 이름 — 지어낸 로고 칸 없이 이름만 */
  brand: ReactNode
  navLabel: string
  nav: DeskNavGroup[]
  /** 좁은 폭(1024 미만) 위 막대의 메뉴 버튼 이름 */
  menuLabel: string
  /** 위 막대의 메뉴 버튼 앞(알림 같은 아이콘 버튼) */
  barActions?: ReactNode
  /** 본문 요소 — 페이지에 main이 이미 있으면 'div' */
  mainAs?: 'main' | 'div'
  /** 본문 밖(옆 패널 등) — 바깥 틀 기준으로 놓인다 */
  overlay?: ReactNode
  children: ReactNode
}

/** 바깥 요소(.kit-screen.kit-desk)에 넣는다. 1024 이상 옆 메뉴 224, 아래는 위 막대(왼쪽 이름 · 오른쪽 끝 메뉴 버튼)의 메뉴 버튼이 옆 메뉴를 본문 위에 연다(Esc·바깥 누름으로 닫힘) */
export const DeskShell = ({ brand, navLabel, nav, menuLabel, barActions, mainAs = 'main', overlay, children }: DeskShellProps) => {
  const [open, setOpen] = useState(false)
  const navId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const Main = mainAs

  useEffect(
    function 열린메뉴닫기() {
      if (!open) return
      const onKey = (event: globalThis.KeyboardEvent) => {
        if (event.key !== 'Escape') return
        setOpen(false)
        buttonRef.current?.focus()
      }
      const onDown = (event: PointerEvent) => {
        const target = event.target as Node
        if (navRef.current?.contains(target) || buttonRef.current?.contains(target)) return
        setOpen(false)
      }
      document.addEventListener('keydown', onKey)
      document.addEventListener('pointerdown', onDown)
      return () => {
        document.removeEventListener('keydown', onKey)
        document.removeEventListener('pointerdown', onDown)
      }
    },
    [open],
  )

  return (
    <div className="kit-desk-shell" data-nav-open={open || undefined}>
      <div className="kit-desk-bar">
        <span className="kit-desk-bar-title">{brand}</span>
        {barActions}
        <button ref={buttonRef} type="button" className="kit-icon-button" aria-label={menuLabel} aria-expanded={open} aria-controls={navId} onClick={() => setOpen(!open)}>
          <MenuIcon />
        </button>
      </div>
      <nav ref={navRef} id={navId} className="kit-desk-nav" aria-label={navLabel}>
        <p className="kit-desk-brand">{brand}</p>
        {nav.map((group, index) => (
          <div key={group.label ?? index}>
            {group.label && <p className="kit-desk-nav-label">{group.label}</p>}
            <ul className="kit-desk-nav-list">
              {group.items.map((item) => (
                <li key={item.href + item.label}>
                  <a className="kit-desk-nav-item" href={item.href} aria-current={item.current ? 'page' : undefined}>
                    {item.icon}
                    {item.label}
                    {item.count != null && <span className="kit-desk-nav-count">{item.count}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <Main className="kit-desk-main">{children}</Main>
      {overlay}
    </div>
  )
}

/* ---------------- 쪽 머리 ---------------- */

type DeskHeadProps = { title: ReactNode; count?: ReactNode; sub?: ReactNode; actions?: ReactNode; level?: 1 | 2 }

/** 제목 20/600 + 개수(14/400 옅게) + 보조 한 줄, 오른쪽 행동(주 버튼 하나 + 윤곽선) */
export const DeskHead = ({ title, count, sub, actions, level = 1 }: DeskHeadProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className="kit-desk-head">
      <div>
        <Heading className="kit-head-title">
          {title}
          {count != null && (
            <>
              {' '}
              <span className="kit-desk-count">{count}</span>
            </>
          )}
        </Heading>
        {sub && <p className="kit-head-sub">{sub}</p>}
      </div>
      {actions && <div className="kit-desk-actions">{actions}</div>}
    </div>
  )
}

/* ---------------- 체크 상자 — 보이는 16, 누르는 칸 32(좁은 폭 22·44) ---------------- */

type DeskCheckProps = {
  checked: boolean | 'mixed'
  onChange: (next: boolean) => void
  /** 보이는 라벨이 없을 때만(행 체크 "김서연 선택"). 라벨(label 요소) 안에 두면 비운다 */
  label?: string
  inputRef?: RefObject<HTMLInputElement | null>
  disabled?: boolean
}

export const DeskCheck = ({ checked, onChange, label, inputRef, disabled }: DeskCheckProps) => {
  const ownRef = useRef<HTMLInputElement>(null)
  const ref = inputRef ?? ownRef

  // 일부만 고름 — indeterminate는 속성으로만 켤 수 있다(브라우저가 aria-checked="mixed"로 알린다)
  useEffect(
    function 일부고름() {
      if (ref.current) ref.current.indeterminate = checked === 'mixed'
    },
    [checked, ref],
  )

  return (
    <span className="kit-desk-check">
      <input
        ref={ref}
        type="checkbox"
        className="kit-desk-check-input"
        checked={checked === true}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="kit-desk-check-box" aria-hidden="true" />
    </span>
  )
}

/* ---------------- 표 머리 — 열 머리 줄 ↔ 일괄 처리 줄(같은 자리) ---------------- */

type DeskTableHeadProps = {
  /** 머리 체크의 상태(pageCheckState) — 지금 쪽만 본다 */
  checkState: CheckState
  onToggleAll: () => void
  allLabel: string
  /** 틀 600 미만에서 낭독할 체크 열의 이름("선택") — 그 폭에는 머리 체크가 없다. 비우면 allLabel */
  checkLabel?: string
  /** 고른 행 수 — 1 이상이면 열 머리 줄이 일괄 처리 줄로 바뀐다 */
  selectedCount: number
  /** "3명 선택" */
  selectedText: ReactNode
  /** 일괄 행동 — 작은 윤곽선 버튼(.kit-button.kit-button-outline.kit-button-small) */
  actions: ReactNode
  clearLabel: string
  onClear: () => void
  /** 체크 칸을 뺀 열의 수(일괄 처리 줄이 덮는 칸) */
  span: number
  /** span 가운데 좁은 창에서 빠지는 열(data-spare)의 수. 비우면 그 폭에서 없는 열까지 덮어 표 오른쪽이 빈다 */
  spare?: number
  /** 그 열이 data-spare="early"면 true — 덮는 칸도 같은 폭에서 빠진다 */
  spareEarly?: boolean
  /** 열 머리 칸(th) — SortHeader나 th */
  children: ReactNode
}

/** 고른 행이 생기면 머리 줄이 같은 자리에서 "N명 선택 · 행동 · 선택 해제"로 바뀐다. 머리 체크는 두 줄에서 같은 요소라 포커스가 그대로다.
 * "선택 해제"를 누르면 그 버튼이 사라지므로 포커스를 머리 체크로 옮긴다 */
export const DeskTableHead = ({ checkState, onToggleAll, allLabel, checkLabel = allLabel, selectedCount, selectedText, actions, clearLabel, onClear, span, spare = 0, spareEarly, children }: DeskTableHeadProps) => {
  const checkRef = useRef<HTMLInputElement>(null)
  const refocus = useRef(false)

  useEffect(
    function 해제뒤포커스() {
      if (selectedCount > 0 || !refocus.current) return
      refocus.current = false
      checkRef.current?.focus()
    },
    [selectedCount],
  )

  const check = (
    <th className="kit-desk-checkcell" scope="col">
      <span className="kit-table-head-name">{checkLabel}</span>
      <DeskCheck checked={checkState === 'all' ? true : checkState === 'some' ? 'mixed' : false} onChange={onToggleAll} label={allLabel} inputRef={checkRef} />
    </th>
  )

  return (
    <thead>
      {selectedCount > 0 ? (
        <tr className="kit-desk-bulk">
          {check}
          <th colSpan={span - spare} scope="colgroup">
            <div className="kit-desk-bulk-inner">
              <span className="kit-desk-bulk-count" role="status">
                {selectedText}
              </span>
              {actions}
              <button
                type="button"
                className="kit-desk-text-button kit-desk-push"
                onClick={() => {
                  refocus.current = true
                  onClear()
                }}
              >
                {clearLabel}
              </button>
            </div>
          </th>
          {/* 빠지는 열과 함께 사라지는 빈 칸 — 줄의 칸 수가 어느 폭에서나 보이는 열 수와 같다 */}
          {spare > 0 && <td data-spare={spareEarly ? 'early' : ''} colSpan={spare} />}
        </tr>
      ) : (
        <tr>
          {check}
          {children}
        </tr>
      )}
    </thead>
  )
}

/* ---------------- 정렬 머리 ---------------- */

type SortHeaderProps = {
  label: string
  sortKey: string
  sort: SortState
  onSort: (next: SortState) => void
  /** 이 열의 첫 방향 — 이름은 오름차순, 날짜·금액은 내림차순 */
  first?: SortDirection
  numeric?: boolean
  /** 창이 좁으면 빠지는 열 — 그 열의 td·col의 data-spare와 짝이다. 'early'는 한 단 넓은 창에서부터 빠진다 */
  spare?: boolean | 'early'
}

/** th에 aria-sort(정렬한 열에만), 안에 버튼. 정렬된 열만 주 글자색 + 화살표.
 * 틀 600 미만에서는 버튼이 사라지고 .kit-table-head-name만 낭독된다(정렬은 도구 줄의 메뉴로) */
export const SortHeader = ({ label, sortKey, sort, onSort, first = 'descending', numeric, spare }: SortHeaderProps) => (
  <th scope="col" data-spare={spare === 'early' ? spare : spare ? '' : undefined} className={numeric ? 'kit-table-num' : undefined} aria-sort={ariaSortOf({ sort, key: sortKey })}>
    <span className="kit-table-head-name">{label}</span>
    <button type="button" className="kit-desk-sort" onClick={() => onSort(nextSort({ sort, key: sortKey, first }))}>
      {label}
      <ChevronDown />
    </button>
  </th>
)

/* ---------------- 메뉴 — 상태 선택·행 메뉴의 공통 ---------------- */

type MenuItem = { label: string; checked?: boolean; tone?: 'danger'; hint?: string }

type DeskMenuProps = {
  label: string
  items: MenuItem[]
  /** 'menuitemradio'면 고른 항목에 체크(상태 선택) */
  itemRole: 'menuitem' | 'menuitemradio'
  initialIndex: number
  /** 어느 끝에 맞출까 — 넘치면 반대쪽(menuPlacement) */
  prefer?: 'end' | 'start'
  anchorRef: RefObject<HTMLElement | null>
  onPick: (index: number) => void
  onClose: (refocus: boolean) => void
}

const DeskMenu = ({ label, items, itemRole, initialIndex, prefer = 'end', anchorRef, onPick, onClose }: DeskMenuProps) => {
  const listRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(initialIndex)
  const [side, setSide] = useState<'bottom' | 'top'>('bottom')
  const [align, setAlign] = useState<'end' | 'start'>(prefer)

  // 열리면 자리를 잰다 — 창과 화면 틀(.kit-screen) 중 더 좁은 쪽 안에(판정은 menuPlacement)
  useEffect(
    function 자리재기() {
      const list = listRef.current
      const anchor = anchorRef.current
      if (!list || !anchor) return
      const box = anchor.getBoundingClientRect()
      const screen = anchor.closest('.kit-screen')?.getBoundingClientRect()
      const place = menuPlacement({
        anchor: box,
        menu: { width: list.offsetWidth, height: list.offsetHeight },
        bounds: {
          left: Math.max(0, screen?.left ?? 0),
          right: Math.min(window.innerWidth, screen?.right ?? window.innerWidth),
          bottom: Math.min(window.innerHeight, screen?.bottom ?? window.innerHeight),
        },
        prefer,
      })
      setSide(place.side)
      setAlign(place.align)
    },
    [anchorRef, prefer],
  )

  useEffect(
    function 항목에포커스() {
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]')[index]?.focus()
    },
    [index],
  )

  useEffect(
    function 바깥누르면닫기() {
      const onDown = (event: PointerEvent) => {
        const target = event.target as Node
        if (listRef.current?.contains(target) || anchorRef.current?.contains(target)) return
        onClose(false)
      }
      document.addEventListener('pointerdown', onDown)
      return () => document.removeEventListener('pointerdown', onDown)
    },
    [anchorRef, onClose],
  )

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return // Alt+←(뒤로 가기) 같은 브라우저 단축키는 넘긴다
    const action = menuKeyAction({ key: event.key, index, count: items.length })
    if (!action) return
    if (action.type !== 'close' || event.key === 'Escape') event.preventDefault()
    if (action.type === 'move') setIndex(action.index)
    else if (action.type === 'pick') onPick(action.index)
    else onClose(event.key === 'Escape')
  }

  return (
    <ul ref={listRef} className="kit-desk-menu" role="menu" aria-label={label} data-side={side === 'top' ? 'top' : undefined} data-align={align === 'start' ? 'start' : undefined} onKeyDown={onKeyDown}>
      {items.map((item, itemIndex) => (
        <li key={item.label} role="none">
          <button
            type="button"
            role={itemRole}
            aria-checked={itemRole === 'menuitemradio' ? Boolean(item.checked) : undefined}
            className="kit-desk-menu-item"
            data-tone={item.tone}
            tabIndex={itemIndex === index ? 0 : -1}
            onClick={() => onPick(itemIndex)}
          >
            {item.label}
            {itemRole === 'menuitemradio' && (
              <span className="kit-desk-menu-end" aria-hidden="true">
                {item.checked ? <CheckMark /> : itemIndex < 9 ? itemIndex + 1 : null}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}

/* ---------------- 하나 고르는 메뉴 버튼 — 행 안 상태 선택(윤곽선 28)·도구 줄의 거르기·정렬(윤곽선 36) ---------------- */

type ChoiceMenuProps = {
  /** 무엇을 고르는가 — 낭독 글자로 보이는 값 앞에 붙는다("메인 배너 시안 피드백 반영 상태 진행 중") */
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  /** 버튼 클래스 — 기본은 행 안 상태 선택(.kit-desk-select) */
  className?: string
  /** 버튼 안 보이는 글자 — 기본은 고른 값의 이름. 도구 줄은 "등급 <b>전체</b>"처럼 */
  children?: ReactNode
  /** 낭독 글자를 보이는 글자 앞에 붙일지(보이는 글자가 이미 무엇인지 말하면 false) */
  srLabel?: boolean
  /** 메뉴를 버튼의 어느 끝에 맞출까 — 기본은 오른쪽 끝 */
  prefer?: 'end' | 'start'
  buttonProps?: { 'data-done'?: true; 'data-blank'?: true }
}

/** 고른 값에 체크, 나머지는 숫자 키 1~N. 고르면 닫고 버튼으로 포커스가 돌아온다. 지금 값을 다시 고르면 닫기만 한다(바뀐 것이 없다) */
export const ChoiceMenu = ({ label, value, options, onChange, className = 'kit-desk-select', children, srLabel = true, prefer, buttonProps }: ChoiceMenuProps) => {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const current = options.find((option) => option.value === value)
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
  }

  return (
    <div className="kit-desk-menu-wrap">
      <button
        ref={buttonRef}
        type="button"
        className={className}
        aria-haspopup="menu"
        aria-expanded={open}
        {...buttonProps}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
          }
        }}
      >
        <span>
          {srLabel && <span className="kit-sr">{label} </span>}
          {children ?? current?.label}
        </span>
        <ChevronDown />
      </button>
      {open && (
        <DeskMenu
          label={label}
          items={options.map((option) => ({ label: option.label, checked: option.value === value }))}
          itemRole="menuitemradio"
          initialIndex={Math.max(0, options.findIndex((option) => option.value === value))}
          prefer={prefer}
          anchorRef={buttonRef}
          onPick={(index) => {
            if (options[index].value !== value) onChange(options[index].value)
            close(true)
          }}
          onClose={close}
        />
      )}
    </div>
  )
}

type StatusSelectProps = {
  /** 무엇의 상태인가 — "결제 오류 로그 정리 상태" */
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
  /** 완료처럼 끝난 상태 — 글자를 보조색으로 */
  done?: boolean
}

/** 행 안 상태 선택 — 모든 상태가 같은 윤곽선 꼴이다. 어떤 상태도 채우지 않는다(검사 규칙 filled-status) */
export const StatusSelect = ({ label, value, options, onChange, done }: StatusSelectProps) => (
  <ChoiceMenu
    label={label}
    value={value}
    options={options.map((option) => ({ value: option, label: option }))}
    onChange={onChange}
    buttonProps={done ? { 'data-done': true } : undefined}
  />
)

type CellSelectProps = {
  /** 누구의 무엇인가 — "권미숙 역할". 보이는 값 앞에 낭독 글자로 붙는다 */
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

/** 표 칸 안에서 값 바꾸기(역할·담당자) — 테두리 없이 글자 + 꺾쇠. 값이 열마다 줄줄이 서는 표에서 상자가 값보다 먼저 보이지 않게 */
export const CellSelect = ({ label, value, options, onChange }: CellSelectProps) => (
  <ChoiceMenu label={label} value={value} options={options} onChange={onChange} className="kit-desk-cell-select" prefer="start" />
)

/* ---------------- 행 메뉴 — 더 보기 32 ---------------- */

type RowMenuProps = { label: string; items: { label: string; onSelect: () => void; tone?: 'danger' }[] }

export const RowMenu = ({ label, items }: RowMenuProps) => {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
  }

  return (
    <div className="kit-desk-menu-wrap">
      <button ref={buttonRef} type="button" className="kit-desk-icon" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <MoreIcon />
      </button>
      {open && (
        <DeskMenu
          label={label}
          items={items.map((item) => ({ label: item.label, tone: item.tone }))}
          itemRole="menuitem"
          initialIndex={0}
          anchorRef={buttonRef}
          onPick={(index) => {
            // 포커스를 버튼으로 돌려준 뒤 부른다 — 행을 지우는 항목이면 화면이 그 다음 자리(되돌리기)로 옮긴다
            close(true)
            items[index].onSelect()
          }}
          onClose={close}
        />
      )}
    </div>
  )
}

/* ---------------- 옆 패널 — 400, 스크림 없음 ---------------- */

type DeskPanelProps = {
  title: string
  onClose: () => void
  closeLabel: string
  /** 이전·다음 항목(표의 위·아래 행) — 없으면 그 버튼을 두지 않는다. 끝이면 null을 넘겨 잠근다 */
  onPrev?: (() => void) | null
  onNext?: (() => void) | null
  prevLabel?: string
  nextLabel?: string
  /** 머리 줄의 다른 버튼(편집) — 닫기 앞에 놓인다 */
  actions?: ReactNode
  /** 닫은 뒤 포커스를 돌려줄 요소 — 없으면 패널을 열 때 포커스가 있던 요소 */
  returnFocus?: () => HTMLElement | null
  /** 창에 고정(position: fixed) — 앱 셸처럼 본문이 창 높이를 넘지 않을 때 */
  fixed?: boolean
  /** 화면과 함께 열린 채 시작한 패널(가장 급한 첫 줄) — 초점을 옮기지 않는다. 사용자가 다른 줄을 누른 뒤에는 뺀다 */
  startsOpen?: boolean
  children: ReactNode
}

/** 열려 있는 동안만 그린다(조건부 렌더). 열면 패널 본문으로 포커스, Esc·닫기로 닫으면 연 요소로 되돌린다.
 * 모달이 아니다(aria-modal="false") — 표는 계속 눌리고, 다른 행을 누르면 패널 내용만 바뀐다 */
export const DeskPanel = ({ title, onClose, closeLabel, onPrev, onNext, prevLabel = '', nextLabel = '', actions, returnFocus, fixed, startsOpen, children }: DeskPanelProps) => {
  const titleId = useId()
  const bodyRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const returnRef = useRef(returnFocus)
  const stayRef = useRef(startsOpen)

  // 닫을 때 쓸 되돌릴 곳 — 패널이 열린 채 다른 행을 누르면 그 행으로 바뀐다
  useEffect(function 되돌릴곳갱신() {
    returnRef.current = returnFocus
  })

  useEffect(function 열고닫을때포커스() {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!stayRef.current) bodyRef.current?.focus()
    return () => {
      const target = returnRef.current?.() ?? openerRef.current
      if (target?.isConnected) target.focus()
    }
  }, [])

  return (
    <div
      className="kit-desk-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-fixed={fixed || undefined}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        event.preventDefault()
        onClose()
      }}
    >
      <div className="kit-desk-panel-inner">
        <div className="kit-desk-panel-bar">
          <h2 id={titleId} className="kit-desk-panel-title">
            {title}
          </h2>
          {onPrev !== undefined && (
            <button type="button" className="kit-desk-icon" aria-label={prevLabel} disabled={!onPrev} onClick={() => onPrev?.()}>
              <ChevronDown size={16} up />
            </button>
          )}
          {onNext !== undefined && (
            <button type="button" className="kit-desk-icon" aria-label={nextLabel} disabled={!onNext} onClick={() => onNext?.()}>
              <ChevronDown size={16} />
            </button>
          )}
          {actions}
          <button type="button" className="kit-desk-icon" aria-label={closeLabel} onClick={onClose}>
            <CloseIcon size={18} />
          </button>
        </div>
        <div ref={bodyRef} className="kit-desk-panel-body" tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  )
}

/* ---------------- 쪽 넘김 ---------------- */

type PagerProps = {
  total: number
  page: number
  perPage: number
  onPage: (page: number) => void
  /** "248명 중 1–12" */
  rangeText: (range: { from: number; to: number; total: number }) => ReactNode
  label: string
  prevLabel: string
  nextLabel: string
  /** 쪽 번호의 낭독 꼬리 — "2" 뒤에 "쪽" */
  pageSuffix?: string
  /** 좁은 폭의 "더 보기"(윤곽선 48 폭 가득). 없으면 좁은 폭에서도 번호 */
  moreLabel?: string
  onMore?: () => void
  /** 더 볼 것이 남았는가 — 기본은 지금 쪽 뒤에 항목이 있는가. 좁은 폭에서 행을 이어 붙이면 그 수로 */
  hasMore?: boolean
  align?: 'between' | 'center'
}

export const Pager = ({ total, page, perPage, onPage, rangeText, label, prevLabel, nextLabel, pageSuffix = '', moreLabel, onMore, hasMore, align = 'between' }: PagerProps) => {
  const range = pageRange({ total, page, perPage })
  const items = pagerItems({ page: range.page, pageCount: range.pageCount })
  // 좁은 폭에서 번호 대신 "더 보기"를 쓰는가(쓰면 번호를 숨긴다) — 다 보여 준 뒤에는 버튼도 없다
  const moreMode = Boolean(moreLabel && onMore)
  const more = moreMode && (hasMore ?? range.to < total)
  return (
    <div className="kit-desk-pager" data-align={align === 'center' ? 'center' : undefined} data-more={moreMode || undefined}>
      {align === 'between' && <span className="kit-desk-range">{rangeText({ from: range.from, to: range.to, total })}</span>}
      {range.pageCount > 1 && (
        <nav aria-label={label}>
          <ul className="kit-desk-pages">
            <li>
              <button type="button" className="kit-desk-icon" aria-label={prevLabel} disabled={range.page === 1} onClick={() => onPage(range.page - 1)}>
                <ChevronLeft />
              </button>
            </li>
            {items.map((item, index) =>
              item === 'gap' ? (
                <li key={`gap-${index}`} className="kit-desk-gap" aria-hidden="true">
                  …
                </li>
              ) : (
                <li key={item}>
                  <button type="button" className="kit-desk-page" aria-current={item === range.page ? 'page' : undefined} onClick={() => onPage(item)}>
                    {item}
                    {pageSuffix && <span className="kit-sr">{pageSuffix}</span>}
                  </button>
                </li>
              ),
            )}
            <li>
              <button type="button" className="kit-desk-icon" aria-label={nextLabel} disabled={range.page === range.pageCount} onClick={() => onPage(range.page + 1)}>
                <ChevronRight />
              </button>
            </li>
          </ul>
        </nav>
      )}
      {more && (
        <button type="button" className="kit-button kit-button-outline kit-desk-more" onClick={onMore}>
          {moreLabel}
        </button>
      )}
    </div>
  )
}

/* ---------------- 거르기 옆 칸 + 고른 조건 칩 ---------------- */

export type FilterRailGroup = { id: string; label: string; options: { value: string; label: string; count: number }[] }

type FilterRailProps = {
  title: string
  resetLabel: string
  onReset: () => void
  groups: FilterRailGroup[]
  selected: Readonly<Record<string, readonly string[]>>
  onToggle: (change: { group: string; value: string }) => void
  /** 접기 버튼의 낭독 꼬리 — "직군 조건" */
  groupSuffix?: string
  countSuffix?: string
  id?: string
}

/** 조건마다 접히는 묶음, 선택지마다 개수(countOptions — 고르면 보일 수). 줄 전체가 라벨이라 어디를 눌러도 체크된다 */
export const FilterRail = ({ title, resetLabel, onReset, groups, selected, onToggle, groupSuffix = '', countSuffix = '', id }: FilterRailProps) => {
  const [folded, setFolded] = useState<string[]>([])
  const baseId = useId()
  return (
    <aside id={id} className="kit-desk-filters" aria-labelledby={`${baseId}-title`}>
      <div className="kit-desk-filters-head">
        <h2 id={`${baseId}-title`} className="kit-desk-filters-title">
          {title}
        </h2>
        <button type="button" className="kit-desk-text-button" onClick={onReset}>
          {resetLabel}
        </button>
      </div>
      {groups.map((group) => {
        const open = !folded.includes(group.id)
        const listId = `${baseId}-${group.id}`
        return (
          <div key={group.id} className="kit-desk-filter-group">
            <h3 className="kit-desk-filter-group-title">
              <button
                type="button"
                className="kit-desk-filter-group-head"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => setFolded(open ? [...folded, group.id] : folded.filter((item) => item !== group.id))}
              >
                <span>
                  {group.label}
                  {groupSuffix && <span className="kit-sr"> {groupSuffix}</span>}
                </span>
                <ChevronDown size={16} />
              </button>
            </h3>
            <ul id={listId} className="kit-desk-options" hidden={!open}>
              {group.options.map((option) => (
                <li key={option.value}>
                  <label className="kit-desk-option">
                    <DeskCheck checked={(selected[group.id] ?? []).includes(option.value)} onChange={() => onToggle({ group: group.id, value: option.value })} />
                    {option.label}
                    <span className="kit-desk-option-count">
                      {option.count}
                      {countSuffix && <span className="kit-sr">{countSuffix}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </aside>
  )
}

type ChosenChipsProps = {
  label: string
  chosen: { group: string; value: string; label: string }[]
  /** 칩 이름의 낭독 꼬리 — "개발" 뒤 " 조건 빼기" */
  removeSuffix: string
  onRemove: (chip: { group: string; value: string }) => void
  clearLabel: string
  onClear: () => void
  /** 칩 줄 맨 앞(좁은 폭의 "조건 N" 알약) */
  leading?: ReactNode
}

/** 목록 위 고른 조건 — 회색 칩 32(.kit-chip) + × , 끝에 "모두 지우기". 고른 조건이 없으면 leading만 */
export const ChosenChips = ({ label, chosen, removeSuffix, onRemove, clearLabel, onClear, leading }: ChosenChipsProps) => {
  if (chosen.length === 0 && !leading) return null
  return (
    <div className="kit-chips" role="group" aria-label={label}>
      {leading}
      {chosen.map((chip) => (
        <button key={`${chip.group}:${chip.value}`} type="button" className="kit-chip" onClick={() => onRemove({ group: chip.group, value: chip.value })}>
          {chip.label}
          <span className="kit-sr">{removeSuffix}</span>
          <CloseIcon size={14} />
        </button>
      ))}
      {chosen.length > 0 && (
        <button type="button" className="kit-desk-text-button" onClick={onClear}>
          {clearLabel}
        </button>
      )}
    </div>
  )
}

/* ---------------- 정렬 고르기 — 넓은 폭은 글자 라디오, 좁은 폭은 네이티브 선택 ---------------- */

type SortChoiceProps = { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }

export const SortChoice = ({ label, value, options, onChange }: SortChoiceProps) => {
  const groupRef = useRef<HTMLDivElement>(null)
  // 라디오 묶음 — 화살표로 옮기면서 고른다(탭 순서에는 고른 것 하나)
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (options.findIndex((option) => option.value === value) + step + options.length) % options.length
    onChange(options[next].value)
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
  }
  return (
    <>
      <div ref={groupRef} className="kit-desk-sorts" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
        {options.map((option) => (
          <button key={option.value} type="button" role="radio" aria-checked={option.value === value} tabIndex={option.value === value ? 0 : -1} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
      <select className="kit-desk-sort-select" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  )
}

/* ---------------- 마감 칸 — 목록 행의 닻 ---------------- */

type DeadlineAnchorProps = {
  due: string | null
  today: string
  /** 칸 아래 작은 날짜 — "12.2" */
  dateText?: ReactNode
  /** 마감이 없을 때 — "상시" */
  alwaysText: string
  /** 낭독 문장 — "마감 2일 전, 12월 2일". 보이는 칸은 숨긴다 */
  label: string
  soon?: number
}

/** 3일 이하는 빨강(data-tone="soon"), 마감이 없으면 "상시". 로고·사진이 없는 행의 닻은 그 행의 실제 값이다 */
export const DeadlineAnchor = ({ due, today, dateText, alwaysText, label, soon }: DeadlineAnchorProps) => {
  const deadline = deadlineOf({ due, today, soon })
  return (
    <div className="kit-desk-anchor" data-tone={deadline.kind}>
      <span className="kit-sr">{label}</span>
      <span className="kit-desk-anchor-value" aria-hidden="true">
        {deadline.kind === 'always' ? alwaysText : deadline.label}
      </span>
      {deadline.kind !== 'always' && dateText && (
        <span className="kit-desk-anchor-sub" aria-hidden="true">
          {dateText}
        </span>
      )}
    </div>
  )
}

/* ---------------- 작업 묶음과 완료 원 ---------------- */

type TaskGroupProps = {
  title: string
  count: number
  /** 접기 버튼 이름 — "밀린 작업 접기" */
  foldLabel: string
  addLabel?: string
  onAdd?: () => void
  /** 첫 열이 마감 칸 — 날이 답인 목록(screen-kit-desk-table.css). 함께 쓰는 열 폭은 --kit-desk-task-columns */
  lead?: 'due'
  children: ReactNode
}

/** 묶음 머리 40(접기 · 제목 15/600 · 개수 · 오른쪽 더하기) + 작업 행 목록. 접으면 목록을 숨긴다(hidden) */
export const TaskGroup = ({ title, count, foldLabel, addLabel, onAdd, lead, children }: TaskGroupProps) => {
  const [open, setOpen] = useState(true)
  const titleId = useId()
  const listId = useId()
  return (
    <section className="kit-desk-group" aria-labelledby={titleId}>
      <div className="kit-desk-group-head">
        <button type="button" className="kit-desk-icon kit-desk-fold" aria-label={foldLabel} aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
          <ChevronDown size={16} />
        </button>
        <h2 id={titleId} className="kit-desk-group-title">
          {title} <span className="kit-desk-group-count">{count}</span>
        </h2>
        {onAdd && addLabel && (
          <button type="button" className="kit-desk-icon" aria-label={addLabel} onClick={onAdd}>
            <PlusIcon />
          </button>
        )}
      </div>
      <ul id={listId} className="kit-desk-tasks" data-lead={lead} hidden={!open}>
        {children}
      </ul>
    </section>
  )
}

type DoneCheckProps = { checked: boolean; onChange: (next: boolean) => void; label: string }

/** 완료 원 — 보이는 18(좁은 폭 22), 누르는 칸 32(44). 실제 체크 상자다 */
export const DoneCheck = ({ checked, onChange, label }: DoneCheckProps) => (
  <span className="kit-desk-done">
    <input type="checkbox" className="kit-desk-done-input" checked={checked} aria-label={label} onChange={(event) => onChange(event.target.checked)} />
    <span className="kit-desk-done-mark" aria-hidden="true" />
  </span>
)
