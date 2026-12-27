import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type Ref, type RefObject } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-community.css'

import { observeActiveSlide, scrollToSlide } from './carouselCore'
import { FOLD_START, canSend, composerDock, foldNext, photoKey, photoLayout, photoPill, thumbCount } from './communityFeed'

export { canSend, composerDock, foldNext, hiddenComments, photoKey, photoLayout, photoPill, rankBy, thumbCount, toggleLike, type PhotoLayout } from './communityFeed'

/* screen-kit 커뮤니티 목록·글 상세 부품의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다. 모양은 CSS(screen-kit-community.css)가 정한다.
 * 아이콘은 넘겨받는다(layout-principles의 icons.ts·Icon.tsx — message·heart·user·bookmark·share·more·pencil). 이 파일은 아이콘 한 벌을 묶지 않는다.
 * 사진 줄의 스냅·지금 사진 추적은 carouselCore.ts(carousel에서 복사한 공유 코어), 숫자 판정은 communityFeed.ts가 맡는다. */

/* ---------------- 반응 수 ---------------- */

type CountProps = {
  icon: ReactNode
  value: number
  /** 낭독 이름 — "댓글"·"공감" */
  label: string
  className?: string
}

/** 회색 선 아이콘 + 숫자. 목록에서는 빨강을 쓰지 않는다 */
export const ReactionCount = ({ icon, value, label, className }: CountProps) => (
  <span className={className ? `kit-comm-count ${className}` : 'kit-comm-count'}>
    {icon}
    <span className="kit-sr">{label} </span>
    {value.toLocaleString()}
  </span>
)

/* ---------------- C1 글 행 ---------------- */

type PostRowProps = {
  href: string
  /** 분류 — 글자(색 꼬리표 아님) */
  category?: ReactNode
  title: ReactNode
  /** 본문 첫 줄 */
  excerpt?: ReactNode
  /** "망원2동 · 1시간 전" */
  meta: ReactNode
  /** 반응 수(ReactionCount 둘 — 댓글·공감) */
  counts?: ReactNode
  /** 받은 사진이 있는 글만 — 첫 장 + 전체 장수. 없으면 썸네일 자리가 없다 */
  photo?: { src: string; alt?: string; count: number }
  /** 사진 수 배지의 낭독 앞말 — "사진" */
  photoLabel?: string
  className?: string
}

/** 행 전체가 링크. 사진 수 배지는 "+2"(보이는 한 장 말고 남은 수, thumbCount) */
export const PostRow = ({ href, category, title, excerpt, meta, counts, photo, photoLabel = '사진', className }: PostRowProps) => {
  const extra = photo ? thumbCount({ count: photo.count }) : null
  return (
    <a className={className ? `kit-comm-post ${className}` : 'kit-comm-post'} href={href}>
      <div className="kit-comm-post-text">
        {category && <p className="kit-comm-category">{category}</p>}
        <p className="kit-comm-post-title">{title}</p>
        {excerpt && <p className="kit-comm-excerpt">{excerpt}</p>}
        <div className="kit-comm-post-foot">
          <span className="kit-comm-meta">{meta}</span>
          {counts && <span className="kit-comm-counts">{counts}</span>}
        </div>
      </div>
      {photo && (
        <div className="kit-comm-thumb">
          <img src={photo.src} alt={photo.alt ?? ''} width={72} height={72} loading="lazy" decoding="async" />
          {extra && (
            <span className="kit-comm-photo-count">
              <span className="kit-sr">{photoLabel} </span>
              {extra}
            </span>
          )}
        </div>
      )}
    </a>
  )
}

/* ---------------- C10 머리 글 ---------------- */

type LeadPostProps = {
  href: string
  /** 받은 사진 — 사진이 없는 글은 머리 글이 되지 않는다(글 행으로 둔다) */
  photo: { src: string; alt: string; position?: string }
  category?: ReactNode
  title: ReactNode
  /** 본문 첫 줄 */
  excerpt?: ReactNode
  meta: ReactNode
  counts?: ReactNode
  /** 제목 수준 — 앱 머리가 h1이면 2 */
  level?: 2 | 3
  className?: string
}

/** 목록에서 가장 큰 글 하나 — 좌우 여백 안의 사진(350×168, 모서리 12)과 제목 20/600. 화면에 하나만, 분류 탭 바로 아래에 둔다.
 * 덩어리는 300 안에 든다 — 커지면 다음 글이 첫 화면에서 밀려난다. 본문은 한 줄, 분류는 meta 앞에 함께 적으면 한 줄을 아낀다.
 * 링크의 이름은 제목이고(제목 안의 a), 누르는 자리는 글 전체다 */
export const LeadPost = ({ href, photo, category, title, excerpt, meta, counts, level = 2, className }: LeadPostProps) => {
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <article className={className ? `kit-comm-lead ${className}` : 'kit-comm-lead'}>
      <img className="kit-comm-lead-photo" src={photo.src} alt={photo.alt} style={photo.position ? { objectPosition: photo.position } : undefined} decoding="async" />
      {category && <p className="kit-comm-category">{category}</p>}
      <Heading className="kit-comm-lead-title">
        <a className="kit-comm-lead-link" href={href}>
          {title}
        </a>
      </Heading>
      {excerpt && <p className="kit-comm-lead-excerpt">{excerpt}</p>}
      <div className="kit-comm-post-foot">
        <span className="kit-comm-meta">{meta}</span>
        {counts && <span className="kit-comm-counts">{counts}</span>}
      </div>
    </article>
  )
}

/* ---------------- C6 인기 글 ---------------- */

type PopularListProps = {
  items: { href: string; title: ReactNode; count: ReactNode }[]
  className?: string
}

/** 상자 없이 순위 숫자 + 제목 한 줄 + 반응 수. 순위는 목록 순서(ol)가 말하고 숫자는 보이는 글자다 */
export const PopularList = ({ items, className }: PopularListProps) => (
  <ol className={className ? `kit-comm-popular-list ${className}` : 'kit-comm-popular-list'}>
    {items.map((item, index) => (
      <li key={index}>
        <a className="kit-comm-popular-row" href={item.href}>
          <span className="kit-comm-rank" aria-hidden="true">
            {index + 1}
          </span>
          <span className="kit-comm-popular-title">{item.title}</span>
          {item.count}
        </a>
      </li>
    ))}
  </ol>
)

/* ---------------- C3 아바타·작성자 줄 ---------------- */

type AvatarProps = {
  /** 받은 사진 — 없으면 옅은 회색 원 + 사람 선 아이콘(icon). 이름 첫 글자·색은 넣지 않는다 */
  photo?: string
  /** 사람 선 아이콘(user) — 크기는 자리마다 22·18·14 */
  icon: ReactNode
  /** 글쓴이 40 · 댓글 32 · 답글 24 */
  size?: 'author' | 'comment' | 'reply'
}

/** 이름이 옆 글자로 있으니 그림은 장식이다(aria-hidden) */
export const Avatar = ({ photo, icon, size = 'author' }: AvatarProps) => (
  <span className="kit-comm-avatar" data-size={size === 'author' ? undefined : size} aria-hidden="true">
    {photo ? <img src={photo} alt="" loading="lazy" decoding="async" /> : icon}
  </span>
)

type AuthorLineProps = {
  avatar: ReactNode
  name: ReactNode
  meta: ReactNode
  /** 오른쪽 끝 더 보기(.kit-icon-button 44) */
  menu?: ReactNode
  className?: string
}

export const AuthorLine = ({ avatar, name, meta, menu, className }: AuthorLineProps) => (
  <div className={className ? `kit-comm-author ${className}` : 'kit-comm-author'}>
    {avatar}
    <div className="kit-comm-who">
      <p className="kit-comm-name">{name}</p>
      <p className="kit-comm-who-meta">{meta}</p>
    </div>
    {menu}
  </div>
)

/* ---------------- C8 글 사진 묶음 ---------------- */

type PhotoStripProps = {
  photos: { src: string; alt: string }[]
  /** 묶음의 이름 — "사진 3장" */
  label: string
  /** wide — 3장부터의 줄에서 한 장이 화면 폭의 86%(다음 장이 살짝 보인다). 사진이 글보다 먼저 답하는 글(후기)에. 기본 240 */
  size?: 'wide'
  /** 오른쪽에서 왼쪽으로 쓰는 화면 */
  rtl?: boolean
  className?: string
}

/** 1장 폭 가득·2장 나란히·3장부터 가로 줄(photoLayout). 줄은 포커스를 받아 화살표·Home·End로 넘기고,
 * 손으로 넘긴 자리에서 이어 넘긴다(observeActiveSlide가 지금 사진을 따라간다). 사진마다 "1/3" 알약 */
export const PhotoStrip = ({ photos, label, size, rtl = false, className }: PhotoStripProps) => {
  const layout = photoLayout({ count: photos.length })
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  useEffect(
    function 지금사진따라가기() {
      if (layout !== 'strip' || !trackRef.current) return
      return observeActiveSlide({ track: trackRef.current, onChange: setActive })
    },
    [layout, photos.length],
  )

  if (layout === 'none') return null

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // 수식 키와 함께 누른 화살표는 브라우저 것이다(Alt+왼쪽 = 뒤로 가기)
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const next = photoKey({ key: event.key, index: active, count: photos.length, rtl })
    if (next === null || !trackRef.current) return
    event.preventDefault()
    setActive(next)
    scrollToSlide({ track: trackRef.current, index: next })
  }

  const strip = layout === 'strip'
  return (
    <div
      ref={trackRef}
      className={className ? `kit-comm-photos ${className}` : 'kit-comm-photos'}
      data-layout={layout}
      data-size={size}
      role="region"
      aria-label={label}
      tabIndex={strip ? 0 : undefined}
      onKeyDown={strip ? onKeyDown : undefined}
    >
      {photos.map((photo, index) => (
        <figure key={index} className="kit-comm-photo">
          <img src={photo.src} alt={photo.alt} loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />
          {strip && (
            <span className="kit-comm-photo-pill" aria-hidden="true">
              {photoPill({ index, count: photos.length })}
            </span>
          )}
        </figure>
      ))}
    </div>
  )
}

/* ---------------- C4 반응 막대 ---------------- */

type LikeToggleProps = {
  liked: boolean
  count: number
  onChange: (liked: boolean) => void
  /** 보이는 글자 — "공감" (수는 뒤에 붙는다) */
  label: string
  /** 하트 선 아이콘(heart) — 누르면 CSS가 빨강으로 채운다 */
  icon: ReactNode
  className?: string
}

/** 윤곽선 버튼 36(누르는 영역 44), 모서리는 기본 알약(--radius-chip). 이름은 보이는 글자 "공감 31" 그대로(aria-pressed가 켜짐을 말한다).
 * 하트는 방금 누른 때만 한 번 튄다 — 이미 누른 채로 그려진 화면은 튀지 않는다 */
export const LikeToggle = ({ liked, count, onChange, label, icon, className }: LikeToggleProps) => {
  const [seen, setSeen] = useState(liked)
  const [changed, setChanged] = useState(false)
  if (liked !== seen) {
    setSeen(liked)
    setChanged(true)
  }
  return (
    <button
      type="button"
      className={className ? `kit-comm-like ${className}` : 'kit-comm-like'}
      aria-pressed={liked}
      data-pop={changed ? undefined : 'false'}
      onClick={() => onChange(!liked)}
    >
      {icon}
      {label} {count.toLocaleString()}
    </button>
  )
}

type ReactionBarProps = {
  /** 댓글 입력 바(Composer의 anchor)가 가리지 않을 자리 */
  ref?: Ref<HTMLDivElement>
  like: ReactNode
  /** "댓글 14" */
  comments?: ReactNode
  /** 오른쪽 끝 저장·공유(.kit-icon-button 44) */
  actions?: ReactNode
  className?: string
}

export const ReactionBar = ({ ref, like, comments, actions, className }: ReactionBarProps) => (
  <div ref={ref} className={className ? `kit-comm-reactions ${className}` : 'kit-comm-reactions'}>
    {like}
    {comments && <span className="kit-comm-reaction-text">{comments}</span>}
    {actions && <span className="kit-comm-reaction-end">{actions}</span>}
  </div>
)

/* ---------------- C5 댓글 ---------------- */

export type CommentItem = {
  name: ReactNode
  meta: ReactNode
  body: ReactNode
  /** 글쓴이가 단 댓글이면 이름 옆 칩 글자("글쓴이") */
  writer?: ReactNode
  avatar: ReactNode
  /** "공감 2 · 답글 달기" — 글자 버튼(.kit-comm-text-button) */
  actions?: ReactNode
  replies?: Omit<CommentItem, 'replies'>[]
}

const CommentBody = ({ item }: { item: Omit<CommentItem, 'replies'> }) => (
  <>
    {item.avatar}
    <div className="kit-comm-comment-main">
      <p className="kit-comm-comment-head">
        <span className="kit-comm-comment-name">{item.name}</span>
        {item.writer && <span className="kit-comm-writer">{item.writer}</span>}
      </p>
      <p className="kit-comm-comment-meta">{item.meta}</p>
      <p className="kit-comm-comment-body">{item.body}</p>
      {item.actions && <div className="kit-comm-comment-actions">{item.actions}</div>}
    </div>
  </>
)

/** 댓글 목록 — 답글은 44 들여쓴 안쪽 목록(아바타 24) */
export const CommentThread = ({ items, className }: { items: CommentItem[]; className?: string }) => (
  <ul className={className ? `kit-comm-thread ${className}` : 'kit-comm-thread'}>
    {items.map((item, index) => (
      <li key={index}>
        <div className="kit-comm-comment">
          <CommentBody item={item} />
        </div>
        {item.replies && item.replies.length > 0 && (
          <ul className="kit-comm-replies">
            {item.replies.map((reply, replyIndex) => (
              <li key={replyIndex} className="kit-comm-comment">
                <CommentBody item={reply} />
              </li>
            ))}
          </ul>
        )}
      </li>
    ))}
  </ul>
)

/* ---------------- C9 댓글 입력 바 ---------------- */

/** 세로로 넘기는 가장 가까운 조상 — 없으면 null(창). 앱 셸·미리보기 틀처럼 화면 안의 스크롤 칸에서도 아래 끝을 맞게 잰다.
 * short — 지금 넘길 것이 없는 칸도 센다(글이 줄어 칸이 다 차지 않은 순간에 창의 스크롤을 이 칸의 것으로 읽지 않게) */
const scrollParent = (node: HTMLElement, { short = false }: { short?: boolean } = {}) => {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent)
    if (/(auto|scroll)/.test(overflowY) && (short || parent.scrollHeight > parent.clientHeight)) return parent
  }
  return null
}

type ComposerProps = {
  /** 입력칸의 이름 — 보이지 않는 라벨(자리표시 글자는 라벨이 아니다) */
  label: string
  placeholder?: string
  sendLabel: string
  onSubmit: (text: string) => void
  /** 가리지 않을 자리(반응 막대). 주면 그 아래 끝이 바 높이만큼 올라간 뒤에만 바가 화면 아래에 붙는다(data-docked).
   * 주지 않으면 늘 붙는다(sticky — 본문 끝에서는 제자리) */
  anchor?: RefObject<HTMLElement | null>
  className?: string
}

/** 회색 입력 44(16px) + "등록". 글이 없으면 등록이 잠긴다(옅은 글자, canSend). 보낸 뒤 칸을 비운다.
 * 화면의 맨 끝 요소로 둔다 — 붙지 않은 동안은 마지막 댓글 아래 제자리라 아무것도 가리지 않는다 */
export const Composer = ({ label, placeholder, sendLabel, onSubmit, anchor, className }: ComposerProps) => {
  const [text, setText] = useState('')
  const [docked, setDocked] = useState(!anchor)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(
    function 반응막대아래에서만붙이기() {
      const target = anchor?.current
      const form = formRef.current
      if (!target || !form) return
      let frame = 0
      const measure = () => {
        frame = 0
        // 스크롤 칸은 잴 때마다 찾는다 — 틀의 폭·높이가 바뀌면(넓은 화면 ↔ 휴대폰 틀) 넘기는 곳이 창과 칸 사이를 오간다
        const root = scrollParent(form)
        const viewBottom = root ? root.getBoundingClientRect().bottom : window.innerHeight
        setDocked(composerDock({ anchorBottom: target.getBoundingClientRect().bottom, viewBottom, barHeight: form.offsetHeight }))
      }
      // 스크롤마다 한 프레임에 한 번만 잰다 — 막대 하나의 위치만 읽는다. 어느 칸이 넘겨도 받게 문서에서 capture로 듣는다
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(measure)
      }
      measure()
      document.addEventListener('scroll', onScroll, { capture: true, passive: true })
      window.addEventListener('resize', onScroll)
      return () => {
        cancelAnimationFrame(frame)
        document.removeEventListener('scroll', onScroll, { capture: true })
        window.removeEventListener('resize', onScroll)
      }
    },
    [anchor],
  )

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSend(text)) return
    onSubmit(text.trim())
    setText('')
  }
  return (
    <form ref={formRef} className={className ? `kit-comm-composer ${className}` : 'kit-comm-composer'} data-docked={docked ? '' : undefined} onSubmit={submit}>
      <input className="kit-comm-composer-input" type="text" aria-label={label} placeholder={placeholder} value={text} onChange={(event) => setText(event.target.value)} enterKeyHint="send" />
      <button type="submit" className="kit-comm-send" disabled={!canSend(text)}>
        {sendLabel}
      </button>
    </form>
  )
}

/* ---------------- C7 글쓰기 ---------------- */

type WriteButtonProps = {
  label: ReactNode
  /** 연필 선 아이콘(pencil) 18 */
  icon: ReactNode
  href?: string
  onClick?: () => void
  /** 창에 고정(앱 셸) — 기본은 목록 끝의 sticky */
  fixed?: boolean
  className?: string
}

/** 목록 끝에 둔다 — 스크롤하는 동안 오른쪽 아래에 뜨고, 끝에서는 마지막 글 아래 제자리.
 * 내려 읽는 동안(24px 이상)에는 연필만 든 원 52로 접히고, 위로 올리면 다시 펼친다(foldNext) — 글과 공감 수를 가리지 않게. 접혀도 이름은 그대로 읽힌다 */
export const WriteButton = ({ label, icon, href, onClick, fixed, className }: WriteButtonProps) => {
  const anchorRef = useRef<HTMLAnchorElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [folded, setFolded] = useState(false)

  useEffect(function 내려읽는동안접기() {
    const node = anchorRef.current ?? buttonRef.current
    if (!node) return
    let state = FOLD_START
    const onScroll = () => {
      const root = scrollParent(node, { short: true }) ?? document.documentElement
      state = foldNext({ state, top: root.scrollTop, max: root.scrollHeight - root.clientHeight })
      setFolded(state.folded)
    }
    // 어느 칸이 넘겨도 받게 문서에서 capture로 듣는다(댓글 입력 바와 같다)
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', onScroll, { capture: true })
  }, [])

  const shared = { className: className ? `kit-comm-write ${className}` : 'kit-comm-write', 'data-fixed': fixed ? '' : undefined, 'data-folded': folded ? '' : undefined }
  const content = (
    <>
      {icon}
      <span className="kit-comm-write-label">{label}</span>
    </>
  )
  return href ? (
    <a {...shared} ref={anchorRef} href={href}>
      {content}
    </a>
  ) : (
    <button {...shared} ref={buttonRef} type="button" onClick={onClick}>
      {content}
    </button>
  )
}
