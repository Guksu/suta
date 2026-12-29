import { useEffect, useId, useRef, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'

import { fitCategoryRow } from './categoryRow'
import { watchHead } from './stickyHead'

export { categoryLabelEm, categoryRowGap, categoryRowKind, fitCategoryRow, CATEGORY_LABEL_MAX_EM, CATEGORY_MAX_COUNT, type CategoryRowKind } from './categoryRow'

/* screen-kit 앱 화면 부품의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다. 모양은 CSS(screen-kit-app.css)가 정한다.
 * 폭 가득한 흰 구역(.kit-card)·카드 머리(.kit-card-head)·큰 상태 글자(.kit-state-title)·행동 버튼 줄(.kit-actions)은
 * 마크업이 짧아 래퍼 없이 클래스로 쓴다(PATTERN.md). 꼬리표(.kit-tag)·개수 배지(.kit-count)는 바탕 CSS(screen-kit.css)의 부품이다.
 * 사진 분류 줄(CategoryRow)은 목록 CSS(screen-kit-list.css)의 부품이다 — 그 파일을 함께 불러온다.
 * 사진 분류 줄을 쓸지 칩 줄로 그릴지는 categoryRow.ts의 categoryRowKind가 정한다. */

/* ---------------- 상단 바 — 하위 화면의 머리 ---------------- */

const BackIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m15 18-6-6 6-6" />
  </svg>
)

type TopBarProps = {
  /** 화면 이름 — 가운데 17/600. 이 이름을 본문에 큰 제목으로 다시 쓰지 않는다 */
  title: ReactNode
  /** 뒤로 — 주소가 있으면 링크, 없으면 버튼 */
  backHref?: string
  onBack?: () => void
  /** 뒤로 버튼의 이름 */
  backLabel?: string
  /** 오른쪽 아이콘 버튼 하나(.kit-icon-button) — 없어도 제목은 가운데다 */
  action?: ReactNode
  /** 화면의 첫 제목이면 1(기본) */
  level?: 1 | 2
  className?: string
}

/** 하위 화면(장바구니·예약·상세·설정)의 머리 — 뒤로 + 가운데 제목. 탭의 첫 화면은 AppBar */
export const TopBar = ({ title, backHref, onBack, backLabel = '뒤로', action, level = 1, className }: TopBarProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <header className={className ? `kit-topbar ${className}` : 'kit-topbar'}>
      {backHref ? (
        <a className="kit-icon-button" href={backHref} aria-label={backLabel}>
          <BackIcon />
        </a>
      ) : (
        <button type="button" className="kit-icon-button" onClick={onBack} aria-label={backLabel}>
          <BackIcon />
        </button>
      )}
      <Heading className="kit-topbar-title">{title}</Heading>
      {action}
    </header>
  )
}

/* ---------------- 앱 머리 — 탭의 첫 화면 ---------------- */

type AppBarProps = {
  /** 쪽 제목 — 24/600. 가게 이름 + 꺾쇠처럼 버튼을 넣어도 된다 */
  title: ReactNode
  /** 제목 앞 — 뒤로 버튼이 필요한 하위 화면은 AppBar 대신 TopBar를 쓴다 */
  leading?: ReactNode
  /** 오른쪽 아이콘 버튼들(.kit-icon-button) */
  actions?: ReactNode
  /** page(24/600) — 탭의 첫 화면 이름, sub(20/600) — "11월"처럼 바뀌는 제목 */
  size?: 'page' | 'sub'
  /** 내려도 머리에 남길 답 한 줄(17/600) — "18:57에 가져가세요"·"오늘 1,284,000원". 주면 머리가 위에 붙고(52), 첫 덩어리의 큰 글자가 지나간 뒤 제목 자리를 넘겨받는다.
   * 화면에 이미 있는 말을 다시 보이는 것이라 낭독기는 읽지 않는다. 답 하나가 없는 화면(글 목록)은 주지 않는다 */
  answer?: ReactNode
  /** 화면의 첫 제목이면 1(기본) */
  level?: 1 | 2
  className?: string
}

/** 답이 적힌 줄은 stickyHead.ts의 HEAD_MARKS가 찾는다 — 다른 줄이면 그 줄에 data-head-mark를 단다 */
export const AppBar = ({ title, leading, actions, size = 'page', answer, level = 1, className }: AppBarProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  const headRef = useRef<HTMLElement>(null)
  const sticky = answer !== undefined
  useEffect(
    function keepAnswer() {
      if (sticky && headRef.current) return watchHead({ head: headRef.current })
    },
    [sticky],
  )
  return (
    <header ref={headRef} className={className ? `kit-appbar ${className}` : 'kit-appbar'}>
      {leading}
      <Heading className="kit-appbar-title" data-size={size === 'sub' ? 'sub' : undefined}>
        {title}
      </Heading>
      {sticky && (
        <p className="kit-appbar-answer" aria-hidden="true">
          {answer}
        </p>
      )}
      {actions}
    </header>
  )
}

/* ---------------- 채운 칩 줄 ---------------- */

type ChipOption = { value: string; label: ReactNode; icon?: ReactNode }

type ChipRowProps = {
  /** 묶음 이름 — "주문 거르기"·"기간" */
  label: string
  options: ChipOption[]
  value: string
  onChange: (value: string) => void
  /** 줄 끝이 아닌 앞에 두는 버튼(필터 시트 열기 등) — 고름이 아니라 행동이라 aria-pressed가 없다 */
  leading?: ReactNode
  className?: string
}

/** 고른 칩은 aria-pressed + 강조색 채움 + 그 위 글자. 한 화면 위쪽에 채운 고름 줄은 하나다. 정렬은 칩이 아니라 목록 머리의 글자 버튼이다 */
export const ChipRow = ({ label, options, value, onChange, leading, className }: ChipRowProps) => (
  <div className={className ? `kit-chips ${className}` : 'kit-chips'} role="group" aria-label={label}>
    {leading}
    {options.map((option) => (
      <button key={option.value} type="button" className="kit-chip" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
        {option.icon}
        {option.label}
      </button>
    ))}
  </div>
)

/* ---------------- 검색칸 ---------------- */

const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

type SearchFieldProps = {
  /** 입력칸의 이름 — 보이지 않는 라벨(돋보기와 안내 문구가 보이는 단서다) */
  label: string
  placeholder?: string
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
  className?: string
}

export const SearchField = ({ label, placeholder, value, onChange, onSubmit, className }: SearchFieldProps) => (
  <label className={className ? `kit-search ${className}` : 'kit-search'}>
    <SearchIcon />
    <span className="kit-sr">{label}</span>
    <input
      className="kit-search-input"
      type="search"
      enterKeyHint="search"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onSubmit?.()
      }}
    />
  </label>
)

/* ---------------- 사진 분류 줄 ---------------- */

/** 분류 칸 하나 — 사진이 있으면 photo(그 분류에 속한 항목의 사진), 없으면 icon(icons.ts의 선 아이콘 26).
 * "전체"는 icon에 category(2×2 격자). 그림 아이콘(illustrations)·첫 글자는 넣지 않는다 */
export type CategoryOption = { value: string; label: string } & ({ photo: string; icon?: never } | { photo?: undefined; icon: ReactNode })

type CategoryRowProps = {
  label: string
  options: CategoryOption[]
  value: string
  onChange: (value: string) => void
  className?: string
}

/** 고른 분류는 사진 둘레 고리 + 굵은 이름(채우지 않는다). 정렬은 아래 목록 머리(ScreenKit.tsx의 ListHead)가 맡는다.
 * 쓸지 말지는 categoryRowKind(categoryRow.ts)로 정한다 — 'chips'면 이 줄 대신 ChipRow */
export const CategoryRow = ({ label, options, value, onChange, className }: CategoryRowProps) => {
  const rowRef = useRef<HTMLDivElement>(null)

  // 끝 칸이 반쯤 보이게 간격을 맞추고, 키보드로 걸친 칸에 가면 줄을 넘긴다. 칸 수가 바뀌면 다시 붙인다
  useEffect(
    function 끝칸맞추기() {
      if (!rowRef.current) return
      return fitCategoryRow(rowRef.current)
    },
    [options.length],
  )

  return (
    <div ref={rowRef} className={className ? `kit-categories ${className}` : 'kit-categories'} role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" className="kit-category" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
          <span className="kit-category-media" aria-hidden="true">
            {option.photo ? <img src={option.photo} alt="" loading="lazy" decoding="async" /> : option.icon}
          </span>
          <span className="kit-category-label">{option.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------------- 상태 칩 ---------------- */

type StateChipProps = {
  children: ReactNode
  /** 손봐야 할 것·되돌린 것(취소·실패·대기 초과)만 danger — 빨강 글자 */
  tone?: 'danger'
  className?: string
}

/** 점 없이 옅은 회색 작은 칩 + 글자. 상태의 뜻은 글자가 전한다. 강조색으로 채우지 않고, 행이 많은 관리 표에서는 예외 값에만 단다 */
export const StateChip = ({ children, tone, className }: StateChipProps) => (
  <span className={className ? `kit-state ${className}` : 'kit-state'} data-tone={tone}>
    {children}
  </span>
)

/* ---------------- 진행 단계 ---------------- */

export type StepState = 'done' | 'current' | 'todo'

/** 단계마다 지남·지금·남음. current가 -1이면 시작 전(모두 todo), count 이상이면 끝난 뒤(모두 done) */
export const stepStates = ({ count, current }: { count: number; current: number }): StepState[] =>
  Array.from({ length: Math.max(0, count) }, (_, index) => (index < current ? 'done' : index === current ? 'current' : 'todo'))

type StepsProps = {
  /** 목록의 이름 — "주문 진행" */
  label: string
  steps: ReactNode[]
  /** 지금 단계의 위치(0부터) */
  current: number
  /** 지난 단계에 덧붙이는 낭독 글자 — 기본 "완료" */
  doneLabel?: string
  className?: string
}

export const Steps = ({ label, steps, current, doneLabel = '완료', className }: StepsProps) => {
  const states = stepStates({ count: steps.length, current })
  return (
    <ol className={className ? `kit-steps ${className}` : 'kit-steps'} aria-label={label}>
      {steps.map((step, index) => (
        <li key={index} className="kit-step" data-state={states[index]} aria-current={states[index] === 'current' ? 'step' : undefined}>
          {step}
          {states[index] === 'done' && <span className="kit-sr"> {doneLabel}</span>}
        </li>
      ))}
    </ol>
  )
}

/* ---------------- 사진 줄 ---------------- */

type ItemRowProps = {
  /** PhotoFrame(alt="" — 이름이 옆 글자로 있다) */
  media: ReactNode
  name: ReactNode
  sub?: ReactNode
  /** 오른쪽 값(금액) — 16/600 */
  value?: ReactNode
  /** 상세로 가는 줄이면 줄 전체가 링크다 */
  href?: string
  className?: string
}

export const ItemRow = ({ media, name, sub, value, href, className }: ItemRowProps) => {
  const nameId = useId()
  const classes = className ? `kit-item ${className}` : 'kit-item'
  const body = (
    <>
      {media}
      <span className="kit-item-text">
        <span id={nameId} className="kit-item-name">
          {name}
        </span>
        {sub && <span className="kit-item-sub">{sub}</span>}
      </span>
      {value !== undefined && <span className="kit-item-value">{value}</span>}
    </>
  )
  return href ? (
    <a className={classes} href={href}>
      {body}
    </a>
  ) : (
    <div className={classes} aria-labelledby={nameId} role="group">
      {body}
    </div>
  )
}
