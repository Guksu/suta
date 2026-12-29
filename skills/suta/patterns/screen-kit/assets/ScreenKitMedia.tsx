import { Fragment, useId, type CSSProperties, type ReactNode } from 'react'
import { faceKind, issueCover, linePath, linePoints, lineScale, splitFaces, type LineScale, type MediaSeries } from './mediaLine'
import type { SiteAction, SiteLink, SitePhoto } from './ScreenKitSite'
import './screen-kit.css'
import './screen-kit-site.css'
import './screen-kit-media.css'

/** 매체(웹진·매거진·읽을거리)의 홈 — 일곱 꼴(제호가 표지인 여덟째 꼴은 screen-kit-media-cover.css) 가운데 하나로 첫 덩어리를 열고, 다른 꼴의 목록을 잇는다.
 *  - 값(높이·온도·길이)이 기사마다 있으면 IssueProfile, 이달의 묶음을 내면 IssueContents, 짧은 글이 날마다 오면 IssueRead,
 *    음반·책·작품을 다루면 IssueWall, 대표 한 편이 분명하면 IssueLead, 사진이 센 기사 대여섯 편이면 IssueSpread,
 *    글이 값 두셋으로 갈리면(읽는 시간·거리·인원) IssueShares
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

const Story = ({ story, mark, eager, style }: { story: MediaStory; mark?: boolean; eager?: boolean; style?: CSSProperties }) => (
  <a className="kit-issue-story" href={story.href} onClick={story.onClick} style={style}>
    {story.photo && <MediaPic photo={quiet(story.photo)} eager={eager} style={{ '--pic': picRatio(story.photo) } as CSSProperties} />}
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
  /** 사진 위 한 줄 — 자리의 이름과 값. "얼음 공장 옆 <b>87칸</b>", "밀물 끝, 7.2m" */
  caption: ReactNode
  /** 가장 큰 사진 — 하나만. 없으면 첫 사진이다 */
  lead?: boolean
}

/** 선 위에 굵게 그을 구간과 그 이름 — 글이 세는 것(계단·급류·정전)만 */
export type ProfileMark = { from: number; to: number; label: ReactNode }

type IssueProfileProps = {
  title: ReactNode
  href?: string
  lead?: ReactNode
  more?: SiteAction
  /** 밑줄 글자 옆의 값 한 줄 — "3.1km, 1시간 20분" */
  note?: ReactNode
  /** 이번 호의 값. 지난 호와 견주는 화면이면 같은 scale을 IssueBacks에도 준다 */
  series: MediaSeries
  scale?: LineScale
  /** 셋이 알맞다. 하나나 둘이어도 서고, 넷이면 제목이 판 위로 올라간다 */
  shots: ProfileShot[]
  marks?: ProfileMark[]
  /** 선이 무엇인지 낭독할 문장 */
  lineLabel: string
}

const part = (value: number, whole: number) => Math.round((value / whole) * 1e5) / 1e5

export const IssueProfile = ({ title, href, lead, more, note, series, scale, shots, marks = [], lineLabel }: IssueProfileProps) => {
  const id = useId()
  const cover = issueCover({ series, scale, shots, marks })
  const { phone } = cover
  const leadIndex = Math.max(0, shots.findIndex((shot) => shot.lead))
  const line = (kind: 'web' | 'phone') => {
    const { width, height, line: path, marks: slices } = kind === 'web' ? cover : phone
    return (
      <svg className="kit-issue-line" data-for={kind} role="img" aria-label={lineLabel} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <path d={path} />
        {slices.map((slice, index) => (
          <path key={index} className="kit-issue-line-mark" d={slice} />
        ))}
      </svg>
    )
  }
  return (
    <section className="kit-issue" data-layout="profile" aria-labelledby={id} style={{ '--drop': part(cover.drop, cover.width) } as CSSProperties}>
      <div className="kit-issue-front" data-side={cover.drop > 0 ? cover.side : 'top'}>
        <h1 className="kit-issue-title" id={id}>
          {href ? <a href={href}>{title}</a> : title}
        </h1>
        {lead && <p className="kit-issue-say">{lead}</p>}
        {(more || note) && (
          <p className="kit-issue-go">
            {more && <MediaMore {...more} />} {note && <span>{note}</span>}
          </p>
        )}
      </div>
      <div className="kit-issue-plate" style={{ '--plate': `${cover.width} / ${cover.height}`, '--tall': phone.height } as CSSProperties}>
        {line('web')}
        {line('phone')}
        {marks.map((mark, index) =>
          ([['web', cover], ['phone', phone]] as const).map(([kind, { labels, width, height }]) => {
            const label = labels[index]
            return (
              label && (
                <span
                  key={`${kind}-${index}`}
                  className="kit-issue-line-name"
                  data-for={kind}
                  data-before={label.before ? '' : undefined}
                  style={{ '--x': part(label.left, width), '--y': part(label.top, height) } as CSSProperties}
                >
                  {mark.label}
                </span>
              )
            )
          }),
        )}
        {shots.map((shot, index) => {
          const [web, narrow] = [cover.shots[index], phone.shots[index]]
          return (
            <a
              key={`${shot.href}-${shot.at}`}
              className="kit-issue-shot"
              data-bleed={web.bleed ? '' : undefined}
              href={shot.href}
              onClick={shot.onClick}
              style={
                {
                  '--x': part(web.left, cover.width),
                  '--y': part(web.top, cover.height),
                  '--w': part(web.width, cover.width),
                  '--h': part(web.height, cover.height),
                  '--px': part(narrow.left, phone.width),
                  '--py': part(narrow.top, phone.height),
                  '--pw': part(narrow.width, phone.width),
                  '--ph': part(narrow.height, phone.height),
                } as CSSProperties
              }
            >
              <span className="kit-issue-shot-name">{shot.caption}</span>
              <MediaPic photo={quiet(shot.photo)} eager={index === leadIndex} />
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
              {picks.map((pick, index) => (
                <li key={index}>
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

/* ---------------- 값의 비가 단의 폭 ---------------- */

export type IssueShare = {
  /** 이 단의 값 — 8 · 6 · 3. 단과 사진의 폭, 숫자의 크기가 이 비를 따른다 */
  amount: number
  /** 크게 적을 값 — "8분" */
  name: ReactNode
  /** 값의 뜻 — "손만두가 나올 때까지" */
  note?: ReactNode
  stories: MediaStory[]
}

type IssueSharesProps = {
  /** 이 매체나 호의 이름 — 화면에는 머리의 로고가 보이고 낭독에만 쓴다 */
  title: string
  /** 두 단이나 세 단, 큰 값부터. 가장 작은 값이 가장 큰 값의 1/3보다 작으면 사진이 우표만 해진다 */
  shares: IssueShare[]
}

/** 단이 큰지 작은지 — 이름의 크기 단계와 폰에서 이름이 서는 자리를 가른다 */
const shareSize = (share: number) => (share >= 0.9 ? 'large' : share > 0.5 ? 'middle' : 'small')

export const IssueShares = ({ title, shares }: IssueSharesProps) => {
  const id = useId()
  const top = Math.max(...shares.map(({ amount }) => amount))
  return (
    <section className="kit-issue" data-layout="shares" aria-labelledby={id}>
      <h1 className="kit-sr" id={id}>
        {title}
      </h1>
      <div className="kit-issue-shares" style={{ '--shares': shares.map(({ amount }) => `minmax(0, ${amount}fr)`).join(' ') } as CSSProperties}>
        {shares.map(({ amount, name, note, stories }, index) => (
          <section key={amount} className="kit-issue-share" data-size={shareSize(amount / top)} style={{ '--share': part(amount, top) } as CSSProperties} aria-labelledby={`${id}-${index}`}>
            <h2 className="kit-issue-share-head" id={`${id}-${index}`}>
              <b>{name}</b> {note}
            </h2>
            <ul>
              {stories.map((story, at) => (
                <li key={story.href}>
                  <Story story={story} eager={index === 0 && at === 0} />
                </li>
              ))}
            </ul>
          </section>
        ))}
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
                <p className="kit-issue-by kit-issue-face-note">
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
  /** 웹에서 제목을 왼쪽에 세우고 목록을 오른쪽 단에 둔다. 단의 폭은 --kit-issue-side(기본 53%) — 첫 덩어리의 단에 맞춘다 */
  side?: boolean
  children: ReactNode
  id?: string
}

export const IssueSection = ({ title, more, line = true, side = false, children, id }: IssueSectionProps) => {
  const titleId = useId()
  return (
    <section className="kit-issue-section" id={id} data-line={line ? undefined : 'none'} data-side={side ? '' : undefined} aria-labelledby={title ? titleId : undefined}>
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

/** 날짜 행 — 달이 바뀌는 줄에만 month를 준다. 사진을 넣지 않는다. large는 선 없이 큰 제목만 — 여섯 줄 안팎일 때 */
export const IssueRows = ({ stories, size }: { stories: (MediaStory & { month?: ReactNode })[]; size?: 'large' }) => (
  <ol className="kit-issue-rows" data-size={size} data-marks={stories.some((story) => story.mark) ? undefined : 'none'}>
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

export type BackIssue = {
  href: string
  onClick?: () => void
  /** 앞 칸 — "9월", "12호" */
  mark?: ReactNode
  photo?: MediaPhoto
  /** 다룬 곳이나 대상 — "버들내" */
  place?: ReactNode
  /** 글의 제목 */
  title: ReactNode
  /** 값 한 줄 — "4.6km, 1시간 10분, 계단 12칸" */
  value?: ReactNode
  /** 이번 호와 같은 단위의 값 */
  series: MediaSeries
}

/** 지난 호 — 이번 호와 같은 scale로 그린다. 가장 긴 것이 칸을 채우고 짧은 것은 짧게 끝난다.
 * 아래의 옅은 선이 가장 낮은 값이라 높이도 견줄 수 있다. 한 화면에 선이 서는 것은 이 목록이 마지막이다 — 다른 매체는 IssueRows나 IssueStrip을 쓴다 */
export const IssueBacks = ({ issues, scale = lineScale(issues.map((issue) => issue.series)) }: { issues: BackIssue[]; scale?: LineScale }) => (
  <ol className="kit-issue-backs" data-marks={issues.some((issue) => issue.mark) ? undefined : 'none'} data-photos={issues.some((issue) => issue.photo) ? undefined : 'none'}>
    {issues.map((issue) => {
      const points = linePoints({ ...issue.series, scale, width: 640, height: 88 })
      return (
        <li key={issue.href}>
          <a className="kit-issue-back" href={issue.href} onClick={issue.onClick}>
            {issue.mark && <span className="kit-issue-mark">{issue.mark}</span>} {issue.photo && <MediaPic photo={quiet(issue.photo)} />}
            <span className="kit-issue-copy">
              {issue.place && <span className="kit-issue-place">{issue.place}</span>} <span className="kit-issue-name">{issue.title}</span>{' '}
              {issue.value && <span className="kit-issue-by">{issue.value}</span>}
            </span>{' '}
            <svg className="kit-issue-back-line" viewBox="0 0 640 88" preserveAspectRatio="none" aria-hidden="true">
              <path className="kit-issue-back-base" d={`M0 88H${Math.round(points.at(-1)?.x ?? 0)}`} />
              <path d={linePath(points)} />
            </svg>
          </a>
        </li>
      )
    })}
  </ol>
)

type IssueComingProps = {
  photo: MediaPhoto
  title: ReactNode
  /** 나오는 날 — "11월 5일 목요일에 나와요" */
  when: ReactNode
  /** 웹에서도 사진이 화면 끝까지. 원본의 폭이 1200은 되어야 한다 */
  wide?: boolean
}

/** 다음 호 — 홈을 닫는 큰 사진 한 장과 문장. 나오는 날이 정해진 매체에만 */
export const IssueComing = ({ photo, title, when, wide = false }: IssueComingProps) => (
  <section className="kit-issue-coming" data-wide={wide ? '' : undefined}>
    <MediaPic photo={photo} />
    <div>
      <h2 className="kit-issue-coming-title">{title}</h2>
      <p>{when}</p>
    </div>
  </section>
)
