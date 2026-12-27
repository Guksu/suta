import { useId, type CSSProperties, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-app.css'
import './screen-kit-dashboard.css'
import './screen-kit-learn.css'

import { BarChart } from './ScreenKitDashboard'
import { goalLineShare, goalProgress, lessonSegments, ringStroke, type DayState, type LessonState } from './learnProgress'

export { curriculum, goalLineShare, goalProgress, lessonSegments, percentOf, ringStroke, streakOf, weekRow } from './learnProgress'
export type { DayState, LessonState, SegmentState, UnitState, WeekDay } from './learnProgress'

/* screen-kit 학습 홈·코스 상세 부품의 얇은 React 래퍼 — 마크업과 접근성 연결만 한다. 모양은 CSS(screen-kit-learn.css)가 정한다.
 * 숫자(링·남은 분·칸 막대·요일·연속 일수·%)는 learnProgress.ts가 한 값에서 센다 — 화면의 숫자끼리 어긋나지 않게.
 * 아이콘은 넘겨받는다(layout-principles의 icons.ts·Icon.tsx — flame·play·check·lock·chevron-down). 이 파일은 아이콘 한 벌을 묶지 않는다.
 * 학습 홈 판(.kit-learn → .kit-learn-board → .kit-learn-main | .kit-learn-side)은 마크업이 짧아 래퍼 없이 클래스로 쓴다(PATTERN.md). */

/* ---------------- L1 연속 기록 표식 ---------------- */

type StreakMarkProps = {
  days: number
  /** "일"·"days" — 숫자 옆 단위 */
  unit: string
  /** 버튼의 이름 — 보이는 숫자를 낱말로 담는다. "연속 학습 23일, 달력 보기" */
  label: (days: number) => string
  /** flame 아이콘(채움) — 동 채움 + 같은 계열 잉크 윤곽은 CSS가 칠한다 */
  icon: ReactNode
  onClick?: () => void
  className?: string
}

/** 앱 머리 오른쪽의 작은 표식 — 누르면 달력 시트를 연다. 보이는 "23 일"이 이름 안에 낱말로 들게 낭독 이름을 쓴다 */
export const StreakMark = ({ days, unit, label, icon, onClick, className }: StreakMarkProps) => (
  <button type="button" className={className ? `kit-learn-streak ${className}` : 'kit-learn-streak'} onClick={onClick}>
    {icon}
    <span className="kit-sr">{label(days)}</span>
    <span className="kit-learn-streak-days" aria-hidden="true">
      {days}
    </span>
    <span className="kit-learn-streak-unit" aria-hidden="true">
      {unit}
    </span>
  </button>
)

/* ---------------- L2 오늘 목표 ---------------- */

type TodayGoalProps = {
  /** 오늘 한 양과 목표(같은 단위 — 분) */
  done: number
  goal: number
  /** 링 가운데 큰 글자와 작은 글자 — "12분" · "/ 20분" */
  doneText: string
  goalText: string
  /** 링의 이름 — "오늘 목표 20분 중 12분" */
  ringLabel: string
  /** 남은 것 한 줄 — goalProgress의 remaining·reached로 고른다("8분 더 하면 오늘 목표 달성" / "오늘 목표를 채웠어요") */
  title: ReactNode
  /** 마감 한 줄 — 시각만 <b> */
  sub?: ReactNode
  /** 구역 이름 — "오늘 목표" */
  label: string
  size?: number
  stroke?: number
  className?: string
}

/** 진행 링(role="progressbar") + 남은 것 + 마감. 폭 가득한 흰 구역(.kit-card). 바로 아래에 이어서 하기(.kit-learn-lead)가 오면 띠 없이 한 구역으로 이어진다 */
export const TodayGoal = ({ done, goal, doneText, goalText, ringLabel, title, sub, label, size = 96, stroke = 10, className }: TodayGoalProps) => {
  const { progress } = goalProgress({ done, goal })
  const ring = ringStroke({ size, stroke, progress })
  return (
    <section className={className ? `kit-card kit-learn-today ${className}` : 'kit-card kit-learn-today'} aria-label={label}>
      <div className="kit-learn-goal">
        <div
          className="kit-learn-ring"
          role="progressbar"
          aria-label={ringLabel}
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={Math.min(Math.max(0, done), goal)}
          style={{ '--kit-learn-ring-size': `${size}px` } as CSSProperties}
        >
          <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
            <circle className="kit-learn-ring-track" cx={size / 2} cy={size / 2} r={ring.radius} fill="none" strokeWidth={stroke} />
            {progress > 0 && (
              <circle
                className="kit-learn-ring-value"
                cx={size / 2}
                cy={size / 2}
                r={ring.radius}
                fill="none"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={ring.circumference}
                strokeDashoffset={ring.offset}
              />
            )}
          </svg>
          <span className="kit-learn-ring-label" aria-hidden="true">
            <span className="kit-learn-ring-done">{doneText}</span>
            <span className="kit-learn-ring-goal">{goalText}</span>
          </span>
        </div>
        <div className="kit-learn-goal-text">
          <p className="kit-learn-goal-title">{title}</p>
          {sub && <p className="kit-learn-goal-sub">{sub}</p>}
        </div>
      </div>
    </section>
  )
}

/* ---------------- L3 이어서 하기 ---------------- */

type SegmentsProps = {
  /** 레슨 수와 지금 레슨(0부터) */
  count: number
  current: number
  /** 그림의 이름 — "레슨 5개 중 2개 끝냄, 3번째 진행 중" */
  label: string
  className?: string
}

/** 칸 막대 — 값을 말하는 그림 하나(role="img"). 칸은 낭독하지 않는다 */
export const Segments = ({ count, current, label, className }: SegmentsProps) => (
  <div className={className ? `kit-learn-segments ${className}` : 'kit-learn-segments'} role="img" aria-label={label}>
    {lessonSegments({ count, current }).map((state, index) => (
      <span key={index} className="kit-learn-segment" data-state={state} />
    ))}
  </div>
)

/** 장면 사진 — zoom으로 당겨 이 레슨이 다루는 것만 남긴다. position은 당기는 자리("100% 100%"면 오른쪽 아래) */
export type ScenePhoto = { src: string; alt?: string; position?: string; zoom?: number }

const Scene = ({ photo, className, children }: { photo: ScenePhoto; className: string; children?: ReactNode }) => (
  <span className={`kit-learn-scene ${className}`}>
    <img src={photo.src} alt={photo.alt ?? ''} style={{ objectPosition: photo.position, transformOrigin: photo.position, '--kit-learn-zoom': photo.zoom } as CSSProperties} decoding="async" />
    {children}
  </span>
)

type ContinueCardProps = {
  /** 코스·단원 한 줄 — "손칼국수 기초 코스, 2단원" */
  kicker: ReactNode
  /** 레슨 이름 — "멸치 내장 손질하고 볶기" */
  title: ReactNode
  /** 칸 막대 — 이 단원의 레슨 수와 지금 레슨(0부터), 막대의 이름. 메타 줄이 "레슨 3/5"를 이미 말하면 셋 다 뺀다(같은 진행을 두 번 그리지 않는다) */
  count?: number
  current?: number
  segmentsLabel?: string
  /** "레슨 3/5, 8분" — 앞 숫자만 <b> */
  meta: ReactNode
  /** 버튼 글자(아이콘 포함) — "이어서 하기" */
  action: ReactNode
  onAction?: () => void
  /** 받은 표지만 — 없으면 자리가 없다 */
  cover?: { src: string; alt?: string }
  /** 지금 레슨의 장면 사진 — 카드 오른쪽 112(--kit-learn-photo). 메타 줄이 제목 바로 아래로 온다. cover와 함께 쓰지 않는다 */
  photo?: ScenePhoto
  /** 구역 이름 — "이어서 하기" */
  label: string
  /** 제목 수준 — 앱 머리가 h1이면 2 */
  level?: 2 | 3
  /** 카드 면 스타일 — solid(강조색 채움, 기본) 또는 soft(연한 강조 바탕 + 먹색 글자 + 강조색 버튼) */
  surface?: 'solid' | 'soft'
  className?: string
}

/** 이어서 하기 카드 — 화면의 주 행동(주 행동 버튼의 확장). 화면에 하나만 둔다 */
export const ContinueCard = ({ kicker, title, count, current, segmentsLabel, meta, action, onAction, cover, photo, label, level = 2, surface = 'solid', className }: ContinueCardProps) => {
  const Heading = level === 2 ? 'h2' : 'h3'
  const metaLine = <p className="kit-learn-continue-meta">{meta}</p>
  const segments = count !== undefined && current !== undefined && <Segments count={count} current={current} label={segmentsLabel ?? ''} />
  return (
    <section
      className={className ? `kit-learn-continue ${className}` : 'kit-learn-continue'}
      data-surface={surface === 'soft' ? 'soft' : undefined}
      data-photo={photo ? '' : undefined}
      aria-label={label}
    >
      <div className="kit-learn-continue-top">
        {cover && !photo && <img className="kit-learn-cover" src={cover.src} alt={cover.alt ?? ''} width={64} height={64} loading="lazy" decoding="async" />}
        <div className="kit-learn-continue-text">
          <p className="kit-learn-kicker">{kicker}</p>
          {/* 내려 보면 앱 머리가 이 이름을 넘겨받는다(AppBar answer) */}
          <Heading className="kit-learn-lesson-title" data-head-mark="">
            {title}
          </Heading>
          {photo && metaLine}
        </div>
        {photo && <Scene photo={photo} className="kit-learn-photo" />}
      </div>
      <div className="kit-learn-continue-row">
        {(!photo || segments) && (
          <div>
            {segments}
            {!photo && metaLine}
          </div>
        )}
        <button type="button" className="kit-button kit-learn-go" onClick={onAction}>
          {action}
        </button>
      </div>
    </section>
  )
}

/* ---------------- L4 요일 줄 ---------------- */

export type WeekCell = {
  /** 요일 글자 — 오늘이면 "오늘" */
  label: string
  state: DayState
  today?: boolean
  /** 낭독 상태 — "학습함"·"아직 목표 전"·"쉰 날"·"예정" */
  stateText: string
  /** 한 날의 체크 아이콘 — 없으면 빈 원 */
  mark?: ReactNode
}

/** 7칸 목록 — 칸마다 요일 + 원 + 낭독 상태. 원은 그림(aria-hidden), 상태는 글자로 읽힌다 */
export const WeekRow = ({ days, label, className }: { days: WeekCell[]; label: string; className?: string }) => (
  <ol className={className ? `kit-learn-week ${className}` : 'kit-learn-week'} aria-label={label}>
    {days.map((day, index) => (
      <li key={index} className="kit-learn-day" data-state={day.state} data-today={day.today ? '' : undefined} aria-current={day.today ? 'date' : undefined}>
        <span>{day.label}</span>
        <span className="kit-learn-day-mark" aria-hidden="true">
          {day.state === 'done' ? day.mark : null}
        </span>
        <span className="kit-sr">{day.stateText}</span>
      </li>
    ))}
  </ol>
)

/* ---------------- L5 강의 진도 행 ---------------- */

type ProgressLineProps = {
  /** 0~100 — percentOf로 센다 */
  percent: number
  className?: string
}

/** "46%" + 가는 막대 — 막대는 글자와 같은 값이라 그림에서 뺀다(aria-hidden) */
export const ProgressLine = ({ percent, className }: ProgressLineProps) => (
  <div className={className ? `kit-learn-progress ${className}` : 'kit-learn-progress'}>
    <b className="kit-learn-progress-value">{percent}%</b>
    <span className="kit-learn-bar" aria-hidden="true" style={{ '--kit-learn-value': String(percent / 100) } as CSSProperties} />
  </div>
)

export type CourseItem = {
  href: string
  name: ReactNode
  /** 강사·단원 한 줄 — "성수 면공방 · 3단원 중 2단원" */
  sub: ReactNode
  /** 진도(0~100). 다 들었으면 complete */
  percent?: number
  /** 다 들은 코스의 한 줄(체크 아이콘 + "수강 완료") */
  complete?: ReactNode
  /** 받은 표지(16:9)만 — 없으면 자리가 없다 */
  cover?: { src: string; alt?: string }
}

export const CourseList = ({ items, className }: { items: CourseItem[]; className?: string }) => (
  <ul className={className ? `kit-learn-courses ${className}` : 'kit-learn-courses'}>
    {items.map((item, index) => (
      <li key={index}>
        <a className="kit-learn-course" href={item.href}>
          {item.cover && <img className="kit-learn-course-cover" src={item.cover.src} alt={item.cover.alt ?? ''} width={96} height={54} loading="lazy" decoding="async" />}
          <div className="kit-learn-course-text">
            <p className="kit-learn-course-name">{item.name}</p>
            <p className="kit-learn-course-sub">{item.sub}</p>
            {item.complete ? <p className="kit-learn-complete">{item.complete}</p> : <ProgressLine percent={item.percent ?? 0} />}
          </div>
        </a>
      </li>
    ))}
  </ul>
)

/* ---------------- L6 단원 묶음 ---------------- */

export type LessonItem = {
  name: ReactNode
  /** 오른쪽 시간 — "8분" */
  time: ReactNode
  state: LessonState
  /** 낭독 상태 — "완료"·"지금 레슨"·"남음"·"잠김" */
  stateText: string
  /** 잠기지 않은 레슨의 주소 — 잠긴 레슨은 링크가 아니다 */
  href?: string
  /** 지금 레슨에만 — 그 레슨의 장면 사진. 이름 17/600, 그 아래 이름과 같은 선에서 사진이 선다(목록에 하나) */
  photo?: ScenePhoto
}

/** 상태 원 안의 아이콘 — 완료 check, 잠김 lock. play는 사진 가운데 재생 원 44(사진이 있을 때만) */
type LessonIcons = { done: ReactNode; locked?: ReactNode; play?: ReactNode }

/** 한 단원의 레슨 행 — 상태 원 → 번호와 이름 → 시간, 행 48. 학습 홈에서는 이어서 하기 바로 아래에 이 단원만 둔다(다음에 무엇을 하나).
 * 지금 레슨은 aria-current="step" */
export const LessonList = ({ lessons, icons, className }: { lessons: LessonItem[]; icons: LessonIcons; className?: string }) => (
  <ol className={className ? `kit-learn-lessons ${className}` : 'kit-learn-lessons'}>
    {lessons.map((lesson, index) => {
      const body = (
        <>
          <span className="kit-learn-state" aria-hidden="true">
            {lesson.state === 'done' ? icons.done : lesson.state === 'locked' ? icons.locked : null}
          </span>
          <span className="kit-learn-lesson-name">
            <span className="kit-learn-lesson-no">{String(index + 1).padStart(2, '0')}</span>
            {lesson.name}
            <span className="kit-sr">, {lesson.stateText}</span>
          </span>
          <span className="kit-learn-lesson-time">{lesson.time}</span>
          {lesson.photo && (
            <Scene photo={lesson.photo} className="kit-learn-lesson-photo">
              {icons.play && (
                <span className="kit-learn-play" aria-hidden="true">
                  {icons.play}
                </span>
              )}
            </Scene>
          )}
        </>
      )
      return (
        <li key={index}>
          {lesson.href && lesson.state !== 'locked' ? (
            <a className="kit-learn-lesson" data-state={lesson.state} data-photo={lesson.photo ? '' : undefined} href={lesson.href} aria-current={lesson.state === 'now' ? 'step' : undefined}>
              {body}
            </a>
          ) : (
            <div className="kit-learn-lesson" data-state={lesson.state}>
              {body}
            </div>
          )}
        </li>
      )
    })}
  </ol>
)

type UnitGroupProps = {
  number: number
  name: ReactNode
  /** "레슨 5개 · 38분" */
  meta: ReactNode
  open: boolean
  onToggle: () => void
  /** 잠긴 단원의 여는 조건 — "2단원을 끝내면 열려요" */
  note?: ReactNode
  lessons: LessonItem[]
  icons: LessonIcons
  /** 단원 제목 수준 — 쪽 머리가 h1이면 2 */
  level?: 2 | 3
  className?: string
}

/** 단원 머리(접고 펴는 버튼, aria-expanded) + 레슨 행 목록. 지금 레슨은 aria-current="step" */
export const UnitGroup = ({ number, name, meta, open, onToggle, note, lessons, icons, level = 2, className }: UnitGroupProps) => {
  const panelId = useId()
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className={className ? `kit-learn-unit ${className}` : 'kit-learn-unit'}>
      <Heading className="kit-learn-unit-title">
        <button type="button" className="kit-learn-unit-head" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
          <span className="kit-learn-unit-no" aria-hidden="true">
            {number}
          </span>
          <span className="kit-learn-unit-text">
            <span className="kit-learn-unit-name">{name}</span>
            <span className="kit-learn-unit-meta">{meta}</span>
          </span>
          <span className="kit-learn-unit-chevron" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" focusable="false">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      </Heading>
      <div id={panelId} hidden={!open}>
        {note && <p className="kit-learn-unit-note">{note}</p>}
        <LessonList lessons={lessons} icons={icons} />
      </div>
    </section>
  )
}

/* ---------------- L7 복습 묶음 ---------------- */

type ReviewTermsProps = {
  terms: { term: ReactNode; meaning?: ReactNode }[]
  /** "외 4개" — 보인 것 말고 남은 수 */
  more?: ReactNode
  /** line — 칩 상자 없이 쉼표로 이은 글자 한두 줄. 복습이 그 화면의 첫 일이 아닐 때(학습 홈의 아래쪽) */
  look?: 'line'
  className?: string
}

/** 단어(요점) 칩 3~5개 + "외 N개". 표 행으로 펼치지 않는다 */
export const ReviewTerms = ({ terms, more, look, className }: ReviewTermsProps) => (
  <ul className={className ? `kit-learn-terms ${className}` : 'kit-learn-terms'} data-look={look}>
    {terms.map((item, index) => (
      <li key={index} className="kit-learn-term">
        {item.term}
        {item.meaning && <span className="kit-learn-term-meaning">{item.meaning}</span>}
      </li>
    ))}
    {more && <li className="kit-learn-term-more">{more}</li>}
  </ul>
)

/* ---------------- 주간 막대 + 목표선 ---------------- */

type GoalChartProps = {
  /** 그림의 이름 — 값을 말하는 문장. "최근 7일 학습 시간. 가장 많은 날 일요일 32분, 오늘 12분, 하루 목표 20분" */
  label: string
  /** 지난 7일 — 오늘이 오른쪽 끝 */
  data: { label: ReactNode; value: number | null }[]
  goal: number
  /** 목표선 범례 — "하루 목표 20분" */
  legend: string
  /** 강조할 칸(오늘) — 기본 마지막 칸 */
  emphasis?: number
  className?: string
}

/** 대시보드 파일의 BarChart(값 글자는 가장 높은 막대와 오늘만) 위에 점선 목표선. 축은 목표까지 늘린다(goalLineShare) */
export const GoalChart = ({ label, data, goal, legend, emphasis = data.length - 1, className }: GoalChartProps) => {
  const { max, share } = goalLineShare({ values: data.map((item) => item.value), goal })
  return (
    <>
      <div className={className ? `kit-learn-chart ${className}` : 'kit-learn-chart'} style={{ '--kit-learn-goal': String(share) } as CSSProperties}>
        <BarChart label={label} data={data} emphasis={emphasis} max={max} />
        <span className="kit-learn-goal-line" aria-hidden="true" />
      </div>
      <p className="kit-learn-legend" aria-hidden="true">
        {legend}
      </p>
    </>
  )
}
