import { Fragment, useId, type CSSProperties, type ReactNode } from 'react'
import { faceKind, issueShots, linePath, linePoints, lineScale, shotSize, splitFaces, type LineScale, type MediaSeries } from './mediaLine'
import type { SiteAction, SiteLink, SitePhoto } from './ScreenKitSite'
import './screen-kit.css'
import './screen-kit-site.css'
import './screen-kit-media.css'

/** 매체(웹진·매거진·읽을거리)의 홈 — 여섯 꼴 가운데 하나로 첫 덩어리를 열고, 다른 꼴의 목록을 잇는다.
 *  - 값(높이·온도·길이)이 기사마다 있으면 IssueProfile, 이달의 묶음을 내면 IssueContents, 짧은 글이 날마다 오면 IssueRead,
 *    음반·책·작품을 다루면 IssueWall, 대표 한 편이 분명하면 IssueLead, 사진이 센 기사 대여섯 편이면 IssueSpread
 *  - 둘째 구역은 IssueSection 안에 IssueRows(날짜 행)·IssueStrip(선으로 나눈 칸)·IssueBacks(지난 호의 선) 가운데 첫 덩어리와 다른 것
 *  기사의 몸은 ScreenKitMediaArticle.tsx, 셈은 mediaLine.ts. 꼴과 까닭은 screen-kit-media.css 머리 주석에 있다. */

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

export type MediaPhoto = SitePhoto

/** 글 하나. 꼴마다 쓰는 칸만 그린다 */
export type MediaStory = {
  href: string
  onClick?: () => void
  title: ReactNode
  /** 한 줄 앞글 */
  lead?: ReactNode
  /** 만든 사람 — "글 윤해솔"처럼 역할로 */
  by?: ReactNode
  /** 분류나 값 하나 */
  note?: ReactNode
  /** 앞 칸 — 날짜, 조리 시간, 쪽. 세지 않는 글에 01·02를 매기지 않는다 */
  mark?: ReactNode
  photo?: MediaPhoto
}

type PicProps = { photo: MediaPhoto; bleed?: boolean; eager?: boolean; className?: string; style?: CSSProperties }

export const MediaPic = ({ photo, bleed, eager, className, style }: PicProps) => (
  <picture
    className={cx('kit-media-pic', className)}
    data-bleed={bleed ? '' : undefined}
    style={
      {
        ...(photo.position && { '--kit-media-focus': photo.position }),
        ...(photo.phonePosition && { '--kit-media-focus-phone': photo.phonePosition }),
        ...style,
      } as CSSProperties
    }
  >
    {photo.phoneSrc && <source media="(max-width: 600px)" srcSet={photo.phoneSrc} />}
    <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} />
  </picture>
)

const picRatio = (photo?: MediaPhoto) => (photo?.width && photo.height ? photo.width / photo.height : 1)

/** 밑줄 글자 링크 — 매체의 행동은 네모난 버튼이 아니다 */
export const MediaMore = ({ label, href = '#', onClick }: SiteAction) => (
  <a className="kit-media-more" href={href} onClick={onClick}>
    {label}
  </a>
)

/** 사진이 링크 안에서 글과 함께 읽힐 때 — 제목이 이미 이름이라 사진은 낭독하지 않는다 */
const quiet = (photo: MediaPhoto): MediaPhoto => ({ ...photo, alt: '' })

const Copy = ({ story, mark = false }: { story: MediaStory; mark?: boolean }) => (
  <span className="kit-issue-copy">
    {mark && story.mark && <span className="kit-issue-by">{story.mark}</span>}
    <span className="kit-issue-name">{story.title}</span> {story.lead && <span className="kit-issue-lead">{story.lead}</span>}{' '}
    {(story.by || story.note) && (
      <span className="kit-issue-by">
        {story.by}
        {story.by && story.note ? ', ' : ''}
        {story.note}
      </span>
    )}
  </span>
)

const Story = ({ story, mark, style }: { story: MediaStory; mark?: boolean; style?: CSSProperties }) => (
  <a className="kit-issue-story" href={story.href} onClick={story.onClick} style={style}>
    {story.photo && <MediaPic photo={quiet(story.photo)} style={{ '--pic': picRatio(story.photo) } as CSSProperties} />}
    <Copy story={story} mark={mark} />
  </a>
)

/* ---------------- 값이 자리를 정하는 표지 ---------------- */

export type ProfileShot = {
  /** 선에서의 자리. series.at과 같은 단위(시각·km)이고, at이 없으면 값의 차례다 */
  at: number
  photo: MediaPhoto
  href: string
  onClick?: () => void
  /** 사진 아래 한 줄 — 그 자리의 값까지 적는다. "밀물 끝, 오전 6시 12분, 7.2m" */
  caption: ReactNode
  /** 가장 큰 사진 — 하나만. 없으면 첫 사진이다 */
  lead?: boolean
}

type IssueProfileProps = {
  title: ReactNode
  href?: string
  lead?: ReactNode
  more?: SiteAction
  /** 이번 호의 값. 지난 호와 견주는 화면이면 같은 scale을 IssueBacks에도 준다 */
  series: MediaSeries
  scale?: LineScale
  /** 둘에서 넷 */
  shots: ProfileShot[]
  /** 선이 무엇인지 낭독할 문장 */
  lineLabel: string
}

const PLATE = 1328
const LINE = 200
/** 사진 아래 설명 한 줄(8 + 20)과 선까지의 틈 */
const LIFT = 52

const PHONE_SIZES = ['72%', '86%', '60%']

export const IssueProfile = ({ title, href, lead, more, series, scale = lineScale([series]), shots, lineLabel }: IssueProfileProps) => {
  const id = useId()
  const points = linePoints({ ...series, scale, width: PLATE, height: LINE })
  const leadIndex = Math.max(0, shots.findIndex((shot) => shot.lead))
  const plate = issueShots({
    shots: shots.map((shot, index) => ({ at: scale.end > 0 ? shot.at / scale.end : 0.5, ...shotSize({ photo: shot.photo, lead: index === leadIndex }) })),
    points,
    width: PLATE,
    lift: LIFT,
  })
  // 화면 끝까지 이어지는 만큼(여백 56)도 같은 축척으로 늘린다
  const edge = 56
  const height = plate.line + LINE
  return (
    <section className="kit-issue" data-layout="profile" aria-labelledby={id} style={{ '--room': plate.room[plate.room.side] / PLATE } as CSSProperties}>
      <div className="kit-issue-front" data-side={plate.room.side}>
        <h1 className="kit-issue-title" id={id}>
          {href ? <a href={href}>{title}</a> : title}
        </h1>
        {lead && <p className="kit-issue-say">{lead}</p>}
        {more && <MediaMore {...more} />}
      </div>
      <div className="kit-issue-plate" style={{ '--ratio': `${PLATE} / ${Math.round(height)}` } as CSSProperties}>
        <svg
          className="kit-issue-line"
          role="img"
          aria-label={lineLabel}
          viewBox={`${-edge} 0 ${PLATE + edge * 2} ${LINE}`}
          preserveAspectRatio="none"
          style={{ '--line': `${(LINE / height) * 100}%` } as CSSProperties}
        >
          <path d={linePath(points, { extend: edge })} />
        </svg>
        {shots.map((shot, index) => {
          const spot = plate.shots[index]
          const big = index === leadIndex
          return (
            <a
              key={`${shot.href}-${shot.at}`}
              className="kit-issue-shot"
              data-size={big ? 'lead' : undefined}
              data-phone={!big && index % 2 === 1 ? 'end' : undefined}
              href={shot.href}
              onClick={shot.onClick}
              style={
                {
                  '--x': spot.left / PLATE,
                  '--y': spot.top / height,
                  '--w': spot.width / PLATE,
                  '--pic': spot.width / spot.height,
                  '--phone': PHONE_SIZES[index % PHONE_SIZES.length],
                } as CSSProperties
              }
            >
              <MediaPic photo={quiet(shot.photo)} eager={big} />
              <span className="kit-issue-value">{shot.caption}</span>
            </a>
          )
        })}
      </div>
    </section>
  )
}

/* ---------------- 묶음의 차례 ---------------- */

type IssueContentsProps = {
  /** 이달의 묶음 이름 */
  title: ReactNode
  lead?: ReactNode
  cover?: MediaPhoto
  /** 이 묶음의 대표 글 — 셋까지 사진과 함께 */
  picks?: MediaStory[]
  /** 나머지 — 사진 없는 차례. 넷부터 두 단 */
  entries?: MediaStory[]
}

export const IssueContents = ({ title, lead, cover, picks = [], entries = [] }: IssueContentsProps) => {
  const id = useId()
  const copy = (
    <div className="kit-issue-cover-copy">
      <h1 className="kit-issue-title" id={id}>
        {title}
      </h1>
      {lead && <p className="kit-issue-say">{lead}</p>}
    </div>
  )
  return (
    <section className="kit-issue" data-layout="contents" aria-labelledby={id}>
      {cover ? (
        <div className="kit-issue-cover">
          <MediaPic photo={cover} bleed eager />
          {copy}
        </div>
      ) : (
        copy
      )}
      {picks.length > 0 && (
        <ul className="kit-issue-trio" data-count={picks.length}>
          {picks.map((story) => (
            <li key={story.href}>
              <Story story={story} />
            </li>
          ))}
        </ul>
      )}
      {entries.length > 0 && (
        <ol
          className="kit-issue-toc"
          data-count={entries.length}
          data-marks={entries.some((story) => story.mark) ? undefined : 'none'}
          style={{ '--rows': Math.ceil(entries.length / 2) } as CSSProperties}
        >
          {entries.map((story) => (
            <li key={story.href}>
              <a className="kit-issue-entry" href={story.href} onClick={story.onClick}>
                {story.mark && <span className="kit-issue-mark">{story.mark}</span>} <Copy story={story} />
              </a>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/* ---------------- 홈에서 읽기 시작 ---------------- */

type IssueReadProps = {
  title: ReactNode
  href: string
  by?: ReactNode
  photo?: MediaPhoto
  /** 본문의 첫 세 문단 — 요약이 아니라 글 그대로 */
  children: ReactNode
  /** 문단이 끝난 자리의 링크 */
  more?: string
}

export const IssueRead = ({ title, href, by, photo, children, more = '이어서 읽기' }: IssueReadProps) => {
  const id = useId()
  return (
    <section className="kit-issue" data-layout="read" aria-labelledby={id}>
      <article className="kit-issue-read">
        <div className="kit-issue-read-title">
          <h1 className="kit-issue-title" id={id}>
            <a href={href}>{title}</a>
          </h1>
          {by && <p className="kit-issue-by">{by}</p>}
        </div>
        {photo && (
          <div className="kit-issue-read-photo">
            <MediaPic photo={photo} eager />
          </div>
        )}
        <div className="kit-issue-opening">
          {children}
          <MediaMore label={more} href={href} />
        </div>
      </article>
    </section>
  )
}

/* ---------------- 대상의 벽 ---------------- */

export type WallItem = {
  href: string
  onClick?: () => void
  /** 음반·책·작품의 이름 */
  name: ReactNode
  by?: ReactNode
  /** 값 하나 — 길이, 해, 쪽 */
  value?: ReactNode
  photo?: MediaPhoto
  /** 사진 대신 자료에서 그린 그림. 비율은 벽이 정한다 */
  art?: ReactNode
}

type IssueWallProps = {
  title: ReactNode
  /** 고르는 글자 줄 */
  picks?: SiteLink[]
  picksLabel?: string
  ratio?: 'square' | 'poster' | 'work' | 'mixed'
  /** 웹의 열 수. 비우면 정사각 3, 포스터 5, 작품·섞임 6 */
  columns?: number
  items?: WallItem[]
  /** 서른 편을 넘으면 해·호로 묶는다 */
  groups?: { name: ReactNode; items: WallItem[] }[]
}

export const IssueWall = ({ title, picks, picksLabel = '고르기', ratio = 'square', columns, items = [], groups }: IssueWallProps) => {
  const id = useId()
  const cells = (list: WallItem[]) =>
    list.map((item) => (
      <li key={item.href} style={item.photo && ratio === 'mixed' ? ({ '--pic': picRatio(item.photo) } as CSSProperties) : undefined}>
        <a className="kit-issue-story kit-issue-item" href={item.href} onClick={item.onClick}>
          {item.photo ? (
            <MediaPic photo={quiet(item.photo)} />
          ) : item.art ? (
            <span className="kit-issue-art" aria-hidden="true">
              {item.art}
            </span>
          ) : (
            <span className="kit-issue-art kit-issue-blank" aria-hidden="true">
              {item.name}
            </span>
          )}
          <span className="kit-issue-copy">
            <span className="kit-issue-name">{item.name}</span> {item.by && <span className="kit-issue-by">{item.by}</span>}{' '}
            {item.value && <span className="kit-issue-value">{item.value}</span>}
          </span>
        </a>
      </li>
    ))
  return (
    <section className="kit-issue" data-layout="wall" aria-labelledby={id}>
      <div className="kit-issue-wall-head">
        <h1 className="kit-issue-title" id={id}>
          {title}
        </h1>
        {picks && (
          <nav aria-label={picksLabel}>
            <ul className="kit-issue-picks">
              {picks.map((pick) => (
                <li key={pick.label}>
                  <a className="kit-issue-pick" href={pick.href} aria-current={pick.current ? 'true' : undefined} onClick={pick.onClick}>
                    {pick.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <ul className="kit-issue-wall" data-ratio={ratio} style={columns ? ({ '--kit-issue-wall-columns': columns } as CSSProperties) : undefined}>
        {groups
          ? groups.map((group, index) => (
              <Fragment key={index}>
                <li className="kit-issue-wall-year">{group.name}</li>
                {cells(group.items)}
              </Fragment>
            ))
          : cells(items)}
      </ul>
    </section>
  )
}

/* ---------------- 대표 하나와 둘째 단 ---------------- */

type IssueLeadProps = {
  story: MediaStory
  /** 넷에서 여섯. 넷 가운데 하나는 사진 없이 두어도 된다 */
  aside: MediaStory[]
  /** wide는 가로 사진 아래 제목, tall은 왼쪽 끝에 붙은 세로 사진과 내려앉은 둘째 단 */
  shape?: 'wide' | 'tall'
  /** 사진의 아래쪽이 비어 있고 어둡거나(light) 밝을 때(dark) 제목을 사진에 앉힌다. 직접 보고 준다 */
  over?: 'light' | 'dark'
}

/** 둘째 단의 두 열 — 앞 절반이 왼쪽이라 폰에서 이어 붙여도 준 차례 그대로다 */
const halves = (stories: MediaStory[]) => {
  const middle = Math.ceil(stories.length / 2)
  return [stories.slice(0, middle), stories.slice(middle)].filter((column) => column.length > 0)
}

export const IssueLead = ({ story, aside, shape = 'wide', over }: IssueLeadProps) => {
  const id = useId()
  return (
    <section className="kit-issue" data-layout="lead" data-lead={shape} aria-labelledby={id}>
      <div className="kit-issue-lead-in">
        <a className="kit-issue-main" href={story.href} onClick={story.onClick} data-over={story.photo ? over : undefined}>
          {story.photo && <MediaPic photo={quiet(story.photo)} eager />}
          <div className="kit-issue-copy">
            <h1 className="kit-issue-title" id={id}>
              {story.title}
            </h1>
            {story.lead && <p className="kit-issue-lead">{story.lead}</p>}
            {story.by && <p className="kit-issue-by">{story.by}</p>}
          </div>
        </a>
        <div className="kit-issue-aside">
          {halves(aside).map((column, index) => (
            <ul key={index}>
              {column.map((item) => (
                <li key={item.href}>
                  <Story story={item} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------- 기사마다 자기 면 ---------------- */

type IssueSpreadProps = {
  /** 이 매체나 호의 이름 — 화면에는 머리의 로고가 보이고 낭독에만 쓴다 */
  title: string
  stories: MediaStory[]
  /** 큰 면은 여섯 편까지, 나머지는 날짜 행 */
  limit?: number
}

export const IssueSpread = ({ title, stories, limit = 6 }: IssueSpreadProps) => {
  const { faces, rows } = splitFaces(stories, limit)
  return (
    <>
      <section className="kit-issue" data-layout="spread" aria-label={title}>
        <h1 className="kit-sr">{title}</h1>
        {faces.map((story, index) => (
          <article
            key={story.href}
            className="kit-issue-face"
            data-face={faceKind({ index, photo: story.photo })}
            data-tall={story.photo && picRatio(story.photo) < 1.15 ? '' : undefined}
          >
            {story.photo && <MediaPic photo={story.photo} bleed eager={index === 0} />}
            <div className="kit-issue-face-copy">
              <h2 className="kit-issue-face-title">
                <a href={story.href} onClick={story.onClick}>
                  {story.title}
                </a>
              </h2>
              {story.lead && <p className="kit-issue-face-say">{story.lead}</p>}
              {(story.by || story.note) && (
                <p className="kit-issue-face-note">
                  {story.by}
                  {story.by && story.note ? ', ' : ''}
                  {story.note}
                </p>
              )}
            </div>
          </article>
        ))}
      </section>
      {rows.length > 0 && (
        <IssueSection>
          <IssueRows stories={rows} />
        </IssueSection>
      )}
    </>
  )
}

/* ---------------- 이어지는 구역 ---------------- */

type IssueSectionProps = {
  title?: ReactNode
  more?: SiteAction
  /** 첫 덩어리 바로 뒤이거나 바탕이 바뀔 때 위의 선을 뺀다 */
  line?: boolean
  children: ReactNode
  id?: string
}

export const IssueSection = ({ title, more, line = true, children, id }: IssueSectionProps) => {
  const titleId = useId()
  return (
    <section className="kit-issue-section" id={id} data-line={line ? undefined : 'none'} aria-labelledby={title ? titleId : undefined}>
      {(title || more) && (
        <div className="kit-issue-section-head">
          {title && (
            <h2 className="kit-issue-section-title" id={titleId}>
              {title}
            </h2>
          )}
          {more && <MediaMore {...more} />}
        </div>
      )}
      {children}
    </section>
  )
}

/** 날짜 행 — 달이 바뀌는 줄에만 month를 준다. 사진을 넣지 않는다 */
export const IssueRows = ({ stories }: { stories: (MediaStory & { month?: ReactNode })[] }) => (
  <ol className="kit-issue-rows" data-marks={stories.some((story) => story.mark) ? undefined : 'none'}>
    {stories.map((story) => (
      <Fragment key={story.href}>
        {story.month && (
          <li className="kit-issue-month">
            <p>{story.month}</p>
          </li>
        )}
        <li>
          <a className="kit-issue-row" href={story.href} onClick={story.onClick}>
            {story.mark && <span className="kit-issue-mark">{story.mark}</span>} <span className="kit-issue-name">{story.title}</span>{' '}
            {(story.by || story.note) && <span className="kit-issue-by">{story.by ?? story.note}</span>}
          </a>
        </li>
      </Fragment>
    ))}
  </ol>
)

/** 선으로 나눈 칸 줄 — 한 줄에 다섯까지. 열 편이면 두 줄이 된다 */
export const IssueStrip = ({ stories }: { stories: MediaStory[] }) => (
  <ul className="kit-issue-strip" style={{ '--count': Math.min(5, stories.length) } as CSSProperties}>
    {stories.map((story) => (
      <li key={story.href}>
        <a className="kit-issue-cell" href={story.href} onClick={story.onClick}>
          {story.photo && <MediaPic photo={quiet(story.photo)} />}
          <Copy story={story} mark />
        </a>
      </li>
    ))}
  </ul>
)

export type BackIssue = { href: string; onClick?: () => void; name: ReactNode; series: MediaSeries; value: ReactNode; note?: ReactNode }

/** 지난 호 — 이번 호와 같은 scale로 그린다. 폭은 가장 긴 것이 칸을 채우고, 짧은 것은 짧게 끝난다 */
export const IssueBacks = ({ issues, scale = lineScale(issues.map((issue) => issue.series)) }: { issues: BackIssue[]; scale?: LineScale }) => (
  <ol className="kit-issue-backs">
    {issues.map((issue) => (
      <li key={issue.href}>
        <a className="kit-issue-back" href={issue.href} onClick={issue.onClick}>
          <span className="kit-issue-name">{issue.name}</span>{' '}
          <svg className="kit-issue-back-line" viewBox="0 0 800 64" preserveAspectRatio="none" aria-hidden="true">
            <path d={linePath(linePoints({ ...issue.series, scale, width: 800, height: 64 }))} />
          </svg>{' '}
          <span className="kit-issue-value">
            {issue.value} {issue.note && <span>{issue.note}</span>}
          </span>
        </a>
      </li>
    ))}
  </ol>
)
