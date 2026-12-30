import { useEffect, useId, useRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-list.css'
import './screen-kit-form.css'

import { watchFold } from './takeFold'

/* screen-kit의 얇은 React 래퍼 — 마크업과 접근성 연결(라벨·설명·낭독 문구)만 한다. 모양은 모두 CSS가 정한다.
 * 쪽 머리·사진 틀·목록 머리(개수 + 정렬)·상품 칸·하단 고정 바(홈의 주문 바·상세의 담기 바)·입력칸·요약 패널.
 * 탭 줄·날짜 띠·시간 칸·사진 카드는 마크업이 짧고 프로젝트마다 상태 연결이 달라 래퍼 없이 클래스로 쓴다(PATTERN.md). */

/* ---------------- 쪽 머리 ---------------- */

type PageHeadProps = {
  title: ReactNode
  /** 보조 한 줄 — 이유·조건·숫자. 제목을 되풀이하면 뺀다 */
  sub?: ReactNode
  /** 화면의 첫 제목이면 1(기본). 사이트 머리 안에 h1이 이미 있으면 2 */
  level?: 1 | 2
  className?: string
}

export const PageHead = ({ title, sub, level = 1, className }: PageHeadProps) => {
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <div className={className ? `kit-head ${className}` : 'kit-head'}>
      <Heading className="kit-head-title">{title}</Heading>
      {sub && <p className="kit-head-sub">{sub}</p>}
    </div>
  )
}

/* ---------------- 사진 틀 ---------------- */

type PhotoFrameProps = {
  /** 사진 주소 — 그 항목의 실제 사진만. 없으면 이 틀을 두지 않는다(격자의 빈 칸은 NoPhoto, 행 목록·상세는 자리 없음) */
  src: string
  /** 사진이 무엇인지. 옆에 같은 이름이 글자로 있으면 ""(장식으로 숨긴다) */
  alt: string
  /** CSS aspect-ratio 값 — 1(기본)·"4 / 3"(장소)·"4 / 5"(옷). 상품 칸 안에서는 5 / 4(--kit-cell-ratio)가 기본 */
  ratio?: string
  /** 모서리 — 기본 6(--radius-media). 화면 폭 가득한 사진·넓은 화면 웹은 0 */
  radius?: string
  width?: number
  height?: number
  loading?: 'lazy' | 'eager'
  className?: string
}

export const PhotoFrame = ({ src, alt, ratio, radius, width, height, loading = 'lazy', className }: PhotoFrameProps) => {
  const style = { '--kit-frame-ratio': ratio, '--kit-frame-radius': radius } as CSSProperties
  return <img className={className ? `kit-frame ${className}` : 'kit-frame'} src={src} alt={alt} width={width} height={height} loading={loading} decoding="async" style={style} />
}

type NoPhotoProps = {
  /** 선 아이콘(icons.ts) — 그 항목과 뜻이 가장 가까운 것, 없으면 음식 utensils·물건 package. 그림 아이콘·장면 그림은 넣지 않는다 */
  icon?: ReactNode
  /** 비율 — 상품 칸 안에서는 5 / 4(--kit-cell-ratio)가 기본 */
  ratio?: string
  className?: string
}

/** 사진 격자의 사진 없는 칸 하나 — 같은 틀의 옅은 회색 칸 + 선 아이콘. 가게 전체 항목에서 사진 없는 항목이 4개 중 1개 이하일 때만 쓴다
 * (넘으면 행 목록 — productList.ts의 listKind). 이름이 바로 아래 글자로 있으니 장식으로 숨긴다 */
export const NoPhoto = ({ icon, ratio, className }: NoPhotoProps) => (
  <div className={className ? `kit-frame kit-cell-none ${className}` : 'kit-frame kit-cell-none'} aria-hidden="true" style={{ '--kit-frame-ratio': ratio } as CSSProperties}>
    {icon}
  </div>
)

/* ---------------- 목록 머리 ---------------- */

type ListHeadProps = {
  /** "메뉴 9개" — 14/400 옅게 */
  count: ReactNode
  /** 정렬 — 채운 칩이 아니라 오른쪽 글자("주문 많은 순" + 꺾쇠). 누르면 기기의 고르기 창이 열린다 */
  sort?: {
    /** 고르기의 이름 — "정렬" */
    label: string
    options: { value: string; label: string }[]
    value: string
    onChange: (value: string) => void
  }
  className?: string
}

/** 상품 목록 위 한 줄. 보이는 글자 위에 투명한 select를 덮어 JS 없이 키보드·낭독·기기 고르기 창이 그대로 된다 */
export const ListHead = ({ count, sort, className }: ListHeadProps) => (
  <div className={className ? `kit-list-head ${className}` : 'kit-list-head'}>
    <p className="kit-list-count">{count}</p>
    {sort && (
      <span className="kit-list-sort">
        <span className="kit-list-sort-label" aria-hidden="true">
          {sort.options.find((option) => option.value === sort.value)?.label}
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="m6 9 6 6 6-6" />
        </svg>
        <select aria-label={sort.label} value={sort.value} onChange={(event) => sort.onChange(event.target.value)}>
          {sort.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </span>
    )}
  </div>
)

/* ---------------- 상품 칸 ---------------- */

const PlusIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M12 5v14M5 12h14" />
  </svg>
)

const MinusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M5 12h14" />
  </svg>
)

/** 화면 낭독기가 읽는 문구 — 기본은 한국어. 다른 언어 화면이면 바꾼다 */
type ProductCellLabels = {
  add: (name: string) => string
  /** 상세로 가는 원(pickHref)의 이름 */
  pick: (name: string) => string
  /** 수량 조절의 이름과 두 버튼의 이름 */
  quantity: (name: string) => string
  more: (name: string) => string
  less: (name: string) => string
  /** 담은 수 앞뒤의 낭독 글자 — 보이는 숫자가 버튼 이름 안에 낱말로 들어간다("잔치국수 담기, 담은 수 1개") */
  inCart: { before: string; after: string }
  soldOut: string
  discount: string
  original: string
  /** 순위 표 — 보이는 글자("1위")와 그 앞 낭독 글자("인기 ") */
  rank: { before: string; mark: (rank: number) => string }
}

const DEFAULT_CELL_LABELS: ProductCellLabels = {
  add: (name) => `${name} 담기`,
  pick: (name) => `${name} 옵션 고르기`,
  quantity: (name) => `${name} 담은 수`,
  more: (name) => `${name} 하나 더 담기`,
  less: (name) => `${name} 하나 빼기`,
  inCart: { before: ', 담은 수 ', after: '개' },
  soldOut: '품절',
  discount: '할인',
  original: '정가',
  rank: { before: '인기 ', mark: (rank) => `${rank}위` },
}

type ProductCellProps = {
  name: string
  /** 형식을 맞춘 판매가("8,000원") — 숫자 서식은 프로젝트 몫 */
  price: ReactNode
  /** 할인율("10%") — 오류 빨강 한 곳 */
  discount?: ReactNode
  /** 정가 — 옅은 글자 취소선 */
  originalPrice?: ReactNode
  /** 숫자 줄 — 받은 값이고 이 목록을 고르는 기준(정렬·순위)일 때만("주문 412 · 후기 186"). 지어내지 않는다 */
  meta?: ReactNode
  /** 특징·사실 한 줄("멸치 육수 · 곱빼기 가능"·"오늘 3그릇 남음"·"내일 다시 팔아요") — 회색. 칩으로 만들지 않는다 */
  note?: ReactNode
  /** 순위 표(1·2·3) — 순위가 화면의 뜻일 때만(인기 목록). 격자는 사진 왼쪽 위 모서리, 행 목록은 이름 앞 */
  rank?: number
  /** 격자: PhotoFrame(그 항목의 실제 사진) 또는 NoPhoto(사진 없는 칸 — 회색 칸 + 선 아이콘). 이름이 바로 아래 글자로 있으니 alt="".
   * 행 목록: 사진이 있으면 PhotoFrame(오른쪽 썸네일 96), 없으면 비운다(썸네일 자리 없음) */
  media?: ReactNode
  /** grid(기본) — ul.kit-grid 안 사진 칸. rows — ul.kit-list 안 행(가게 전체에서 사진 없는 항목이 4개 중 1개를 넘을 때 — productList.ts의 listKind, 거른 뒤에도 그대로) */
  layout?: 'grid' | 'rows'
  /** 품절 — 사진 위 알약 하나(사진이 없는 행은 보조 줄 앞의 굵은 꼬리표 "품절"). 같은 사실을 note에 다시 쓰지 않는다 — 거기에는 다시 파는 때·품절 사유만 */
  soldOut?: boolean
  /** 담기 — 없으면 버튼을 두지 않는다 */
  onAdd?: () => void
  /** 하나 빼기 — 주면 누른 칸이 − 수 + 로 펼쳐지고, 3초 뒤나 다른 곳을 누르면 담은 수가 든 검은 원으로 접힌다(takeFold.ts).
   * 옵션을 고르는 메뉴는 주지 않는다 — 어느 옵션을 뺄지 알 수 없다. onAdd에서 옵션 시트를 열거나 pickHref로 상세를 연다 */
  onRemove?: () => void
  /** 옵션을 골라야 담기는 메뉴의 상세 주소 — 원이 담지 않고 상세를 연다(링크). 고치는 일도 상세나 장바구니가 맡는다 */
  pickHref?: string
  /** 장바구니에 담은 수 — 1 이상이면 원이 검게 차고 숫자가 선다(숫자는 버튼 이름 안에 낱말로 들어간다) */
  count?: number
  /** 담기 아이콘 — aria-hidden을 단다(이름은 낭독 글자가 맡는다) */
  addIcon?: ReactNode
  /** 상세로 가는 주소 — 이름 링크가 칸 전체를 덮는다 */
  href?: string
  labels?: Partial<ProductCellLabels>
  className?: string
}

/** ul.kit-grid(격자)나 ul.kit-list(행 목록) 안의 li 하나 */
export const ProductCell = ({ name, price, discount, originalPrice, meta, note, rank, media, layout = 'grid', soldOut = false, onAdd, onRemove, pickHref, count = 0, addIcon, href, labels, className }: ProductCellProps) => {
  const text = { ...DEFAULT_CELL_LABELS, ...labels }
  const rows = layout === 'rows'
  const classes = ['kit-cell', soldOut && 'kit-cell-soldout', className].filter(Boolean).join(' ')
  // 행 목록에서 사진이 없으면 썸네일 자리를 두지 않는다. 격자는 늘 사진 자리가 있다(사진이 없으면 NoPhoto)
  const hasMedia = rows ? media != null : true

  const [open, setOpen] = useState(false)
  const stepping = open && onRemove !== undefined && count > 0
  const boxRef = useRef<HTMLSpanElement>(null)
  const follow = useRef(false)

  // 원 ↔ 수량 조절이 바뀌면 방금 누른 버튼이 사라진다 — 초점이 페이지 맨 앞으로 튀지 않게 그 자리의 새 버튼으로 옮긴다
  useEffect(
    function followFocus() {
      if (follow.current) boxRef.current?.querySelector<HTMLElement>('[data-take-focus]')?.focus({ preventScroll: true })
      follow.current = false
      if (!stepping || !boxRef.current) return
      return watchFold({
        box: boxRef.current,
        onFold: ({ focused }) => {
          follow.current = focused
          setOpen(false)
        },
      })
    },
    [stepping],
  )

  const rankMark = rank !== undefined && (
    <span className="kit-cell-rank">
      <span className="kit-sr">{text.rank.before}</span>
      {text.rank.mark(rank)}
    </span>
  )
  // 이름은 aria-label이 아니라 낭독 글자로 쓴다 — 보이는 숫자가 이름 안에 낱말로 들어가야
  // 음성 명령·낭독이 화면과 맞는다(WCAG 2.5.3, axe label-content-name-mismatch)
  const circle = {
    className: 'kit-cell-add',
    'data-count': count > 0 ? '' : undefined,
    'data-take-focus': '',
    children: (
      <>
        {count === 0 && (addIcon ?? <PlusIcon />)}
        <span className="kit-sr">
          {pickHref ? text.pick(name) : text.add(name)}
          {count > 0 && text.inCart.before}
        </span>
        {count > 0 && <span>{count}</span>}
        {count > 0 && text.inCart.after && <span className="kit-sr">{text.inCart.after}</span>}
      </>
    ),
  }
  const quantity = (
    <span className="kit-cell-qty" role="group" aria-label={text.quantity(name)}>
      <button
        type="button"
        aria-label={text.less(name)}
        onClick={() => {
          follow.current = count === 1
          onRemove?.()
        }}
      >
        <MinusIcon />
      </button>
      <span role="status">{count}</span>
      <button type="button" data-take-focus="" aria-label={text.more(name)} onClick={onAdd}>
        <PlusIcon size={16} />
      </button>
    </span>
  )
  const control = !soldOut && (onAdd || pickHref) && (
    <span ref={boxRef} className="kit-cell-take">
      {stepping ? (
        quantity
      ) : pickHref ? (
        <a href={pickHref} {...circle} />
      ) : (
        <button
          type="button"
          {...circle}
          onClick={() => {
            follow.current = onRemove !== undefined
            setOpen(onRemove !== undefined)
            // 담은 수가 든 원은 펼치기만 한다 — 숫자를 누를 때마다 하나씩 늘면 고치려던 사람이 놀란다
            if (count === 0 || !onRemove) onAdd?.()
          }}
        />
      )}
    </span>
  )
  const mediaBox = hasMedia && (
    <div className="kit-cell-media">
      {media ?? <NoPhoto />}
      {!rows && rankMark}
      {soldOut ? <span className="kit-cell-flag">{text.soldOut}</span> : control}
    </div>
  )
  // 사진이 없는 행의 품절은 보조 줄 맨 앞 — 채운 알약이 아니라 굵은 꼬리표(상태 값은 채우지 않는다)
  const soldOutTag = rows && soldOut && !hasMedia

  const body = (
    <>
      <p className="kit-cell-name">
        {rows && rankMark}
        {href ? (
          <a className="kit-cell-link" href={href}>
            {name}
          </a>
        ) : (
          name
        )}
      </p>
      <p className="kit-cell-price">
        {discount && (
          <span className="kit-cell-discount">
            {discount}
            <span className="kit-sr"> {text.discount}</span>
          </span>
        )}
        <span>{price}</span>
        {originalPrice && (
          <del className="kit-cell-original">
            <span className="kit-sr">{text.original} </span>
            {originalPrice}
          </del>
        )}
      </p>
      {meta && <p className="kit-cell-note">{meta}</p>}
      {(note || soldOutTag) && (
        <p className="kit-cell-note">
          {soldOutTag && (
            <>
              <span className="kit-tag" data-tone="strong">
                {text.soldOut}
              </span>{' '}
            </>
          )}
          {note}
        </p>
      )}
    </>
  )

  if (!rows) {
    return (
      <li className={classes}>
        {mediaBox}
        {body}
      </li>
    )
  }
  // 행: 글자 열이 먼저(읽는 순서), 사진은 오른쪽 썸네일. 사진이 없으면 담기 버튼이 행 끝에 그대로 선다
  return (
    <li className={classes}>
      <div className="kit-cell-text">{body}</div>
      {mediaBox}
      {!hasMedia && control}
    </li>
  )
}

/* ---------------- 하단 고정 바 ---------------- */

type ActionBarProps = {
  /** 행동 이름 — "담기"·"예약하기"·"46,500원 주문하기" */
  label: ReactNode
  /** 담은 수 — 버튼 안 흰 원. 숫자의 뜻은 countLabel이 읽는다 */
  count?: number
  /** 담은 수 뒤의 낭독 글자 — "개" */
  countLabel?: string
  /** 형식을 맞춘 합계 — 버튼 오른쪽 끝 */
  total?: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
  /** 창에 고정(position: fixed) — 본문 끝에 <div className="kit-actionbar-space" />를 둔다. 기본은 sticky */
  fixed?: boolean
  /** center — 합계를 행동 이름에 넣은 한 줄((6) "46,500원 주문하기")을 가운데에 */
  align?: 'center'
  className?: string
}

/** 화면의 맨 끝 요소로 둔다 — sticky라 스크롤하는 동안 아래에 붙고, 끝에서는 마지막 내용 아래 제자리로 온다 */
export const ActionBar = ({ label, count, countLabel = '개', total, onClick, type = 'button', disabled, fixed, align, className }: ActionBarProps) => (
  <div className={className ? `kit-actionbar ${className}` : 'kit-actionbar'} data-fixed={fixed ? '' : undefined} data-align={align}>
    <button type={type} className="kit-button" onClick={onClick} disabled={disabled}>
      {count !== undefined && (
        <span className="kit-actionbar-count">
          {count}
          <span className="kit-sr">{countLabel} </span>
        </span>
      )}
      <span>{label}</span>
      {total !== undefined && <span className="kit-actionbar-total"> {total}</span>}
    </button>
  </div>
)

/* ---------------- 입력칸 묶음 ---------------- */

type FieldGroupProps = {
  /** 묶음의 이름 — 보이는 구역 제목이 있으면 그 id를 labelledBy로 */
  label?: string
  labelledBy?: string
  children: ReactNode
  className?: string
}

export const FieldGroup = ({ label, labelledBy, children, className }: FieldGroupProps) => (
  <div className={className ? `kit-fields ${className}` : 'kit-fields'} role="group" aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy}>
    {children}
  </div>
)

type FieldBase = {
  /** 보이는 라벨(14/500) — 입력칸의 이름이다. 안내 문구(placeholder)는 예시만 */
  label: ReactNode
  /** 안내 한 줄(선택 여부·형식) */
  hint?: ReactNode
  /** 무엇을 어떻게 고칠지 한 줄 — 있으면 오류 상태 */
  error?: ReactNode
  /** 칸 안 오른쪽 단추 하나(.kit-field-action) — 비밀번호 보기·주소 찾기 */
  action?: ReactNode
  className?: string
}

type FieldProps = FieldBase &
  (({ multiline?: false } & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>) | ({ multiline: true } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>))

export const Field = (props: FieldProps) => {
  const { label, hint, error, action, className, multiline, ...control } = props
  const autoId = useId()
  const inputId = control.id ?? autoId
  const message = error ?? hint
  const messageId = `${inputId}-message`
  const wiring = {
    id: inputId,
    className: 'kit-field-input',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': message ? messageId : undefined,
  }
  return (
    <div className={className ? `kit-field ${className}` : 'kit-field'} data-invalid={error ? '' : undefined}>
      <label className="kit-field-label" htmlFor={inputId}>
        {label}
      </label>
      {multiline ? (
        <textarea {...(control as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...wiring} />
      ) : (
        // 빈칸 하나 — 예시 글자가 없는 칸은 비었을 때 라벨이 가운데 앉는다(screen-kit-form.css)
        <input placeholder=" " {...(control as InputHTMLAttributes<HTMLInputElement>)} {...wiring} />
      )}
      {action}
      {message && (
        <p id={messageId} className="kit-field-message">
          {message}
        </p>
      )}
    </div>
  )
}

type PasswordFieldProps = FieldBase &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'> & {
    /** 단추 글자와, 앞에 붙여 낭독하는 대상(기본은 라벨) — 이름은 "비밀번호 보기"가 된다 */
    showText?: string
    hideText?: string
    actionSubject?: string
  }

/** 비밀번호 칸 — 오른쪽 "보기" 단추가 글자를 보였다 숨긴다. autoComplete는 로그인이면 current-password, 가입이면 new-password */
export const PasswordField = ({ showText = '보기', hideText = '숨기기', actionSubject, ...field }: PasswordFieldProps) => {
  // 새 비밀번호와 확인 칸이 함께 있으면 단추 이름도 달라야 한다
  const subject = actionSubject ?? (typeof field.label === 'string' ? field.label : '비밀번호')
  const [shown, setShown] = useState(false)
  return (
    <Field
      {...field}
      type={shown ? 'text' : 'password'}
      action={
        <button type="button" className="kit-field-action" onClick={() => setShown((now) => !now)}>
          <span className="kit-sr">{subject} </span>
          {shown ? hideText : showText}
        </button>
      }
    />
  )
}

/** 한 줄에 두 칸 — 유효기간과 비밀번호처럼 짧은 값 둘. FieldGroup 안에 Field 둘을 담는다 */
export const FieldPair = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={className ? `kit-field-pair ${className}` : 'kit-field-pair'}>{children}</div>
)

/* ---------------- 요약 패널 ---------------- */

type SummaryPanelProps = {
  /** 패널 이름("예약 요약") — 보조 영역(aside)의 이름이 된다 */
  title: string
  /** 화면이 답하는 값(날짜·시간) — 20/600. 아직 없으면 null */
  answer: ReactNode
  /** answer가 없을 때 같은 자리에 적는 할 일 */
  placeholder?: ReactNode
  /** 답 아래 한 줄(장소·인원) */
  sub?: ReactNode
  /** 항목별 내역 — 라벨 · 값 */
  rows?: { label: ReactNode; value: ReactNode }[]
  totalLabel?: ReactNode
  /** 형식을 맞춘 합계 — 20/600 */
  total?: ReactNode
  /** 주 버튼 하나(.kit-button) */
  action?: ReactNode
  /** 버튼 아래 한 줄(취소 조건·잠긴 이유) */
  note?: ReactNode
  className?: string
}

export const SummaryPanel = ({ title, answer, placeholder, sub, rows = [], totalLabel, total, action, note, className }: SummaryPanelProps) => {
  const titleId = useId()
  return (
    <aside className={className ? `kit-summary ${className}` : 'kit-summary'} aria-labelledby={titleId}>
      <h2 id={titleId} className="kit-summary-title">
        {title}
      </h2>
      <p className="kit-summary-answer" data-empty={answer ? undefined : ''}>
        {answer ?? placeholder}
      </p>
      {sub && <p className="kit-summary-sub">{sub}</p>}
      {rows.length > 0 && (
        <dl className="kit-summary-rows">
          {rows.map((row, index) => (
            <div key={index}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {total !== undefined && (
        <p className="kit-summary-total">
          <span>{totalLabel}</span>
          <b>{total}</b>
        </p>
      )}
      {action}
      {note && <p className="kit-summary-note">{note}</p>}
    </aside>
  )
}
