import { ContinueCard, CourseList, GoalChart, ReviewTerms, StreakMark, TodayGoal, WeekRow, curriculum, goalProgress, percentOf, streakOf, weekRow, type WeekCell } from '@skills/screen-kit/assets/ScreenKitLearn'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { photoSrc } from '../../shared/dishes'
import { defineCopy, useDemoLang } from '../../demoLang'
import { COURSE_UNITS, COURSE_DONE, lessonMinutes } from './courseData'

/* 학습 홈 — 국수 요리 교실. 앱 머리(제목 + 연속 기록 불꽃) → 오늘 목표 링 → 이어서 하기(강조색 채움) → 이번 주 요일 줄 →
 * 내 코스(표지는 받은 코스 하나만) → 복습할 요점 칩 → 최근 7일 막대 + 목표선. 화면 틀 960 이상이면 본문 | 360 두 열.
 * 모든 숫자는 한 값에서 센다 — 오늘 한 분, 공부한 날 목록, 코스의 끝낸 레슨 수(learnProgress.ts) */

const TODAY = '2026-12-03' // 목요일
const GOAL = 20
const TODAY_MINUTES = 12

/** 'YYYY-MM-DD'부터 days일 */
const range = (from: string, days: number) =>
  Array.from({ length: days }, (_, index) => {
    const date = new Date(`${from}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)
    return date.toISOString().slice(0, 10)
  })

/** 목표를 채운 날 — 9월 20일부터 41일(최장), 11월 10일부터 어제(12월 2일)까지 23일 */
const DONE_DATES = [...range('2026-09-20', 41), ...range('2026-11-10', 23)]
/** 지난 7일(오늘이 오른쪽 끝)의 분 — 어제까지는 모두 목표(20분) 이상이라 연속 기록과 맞는다 */
const LAST7 = [22, 24, 32, 20, 21, 22, TODAY_MINUTES]
const LAST7_DATES = range('2026-11-27', 7)

const STREAK = streakOf({ today: TODAY, doneDates: DONE_DATES })
const WEEK = weekRow({ today: TODAY, doneDates: DONE_DATES })
const GOAL_STATE = goalProgress({ done: TODAY_MINUTES, goal: GOAL })
const COURSE = curriculum({ units: COURSE_UNITS.map((unit) => unit.lessons.length), doneCount: COURSE_DONE })
const NOW = COURSE.current ?? { unit: 0, lesson: 0 }
const NOW_UNIT = COURSE_UNITS[NOW.unit]
const TOTAL_LESSONS = COURSE_UNITS.reduce((sum, unit) => sum + unit.lessons.length, 0)
const WEEK_TOTAL = LAST7.reduce((sum, value) => sum + value, 0)

type TermId = 'ratio' | 'rest' | 'dust' | 'gut' | 'cold'
const TERMS: TermId[] = ['ratio', 'rest', 'dust', 'gut', 'cold']
const TERM_TOTAL = 9

const COPY = defineCopy({
  ko: {
    title: '오늘의 수업',
    streakUnit: '일',
    streakLabel: (days: number) => `연속 학습 ${days}일, 이번 주 기록 보기`,
    goalLabel: '오늘 목표',
    ringDone: (n: number) => `${n}분`,
    ringGoal: (n: number) => `/ ${n}분`,
    ringLabel: (goal: number, done: number) => `오늘 목표 ${goal}분 중 ${done}분`,
    goalTitle: (left: number, reached: boolean) => (reached ? '오늘 목표를 채웠어요' : `${left}분 더 하면 오늘 목표 달성`),
    goalSub: (
      <>
        오늘 <b>밤 12시</b>까지 하면 연속 기록이 이어져요
      </>
    ),
    continueLabel: '이어서 하기',
    course: '손칼국수 기초 코스',
    unitLine: (unit: number, name: string) => `${unit}단원 ${name}`,
    lessonTitle: (lesson: number, name: string) => `레슨 ${lesson} · ${name}`,
    segments: (count: number, done: number) => `레슨 ${count}개 중 ${done}개 끝냄, ${done + 1}번째 진행 중`,
    lessonMeta: (lesson: number, count: number, minutes: number) => (
      <>
        <b>
          레슨 {lesson}/{count}
        </b>{' '}
        · 약 {minutes}분
      </>
    ),
    go: '이어서 하기',
    weekLabel: '이번 주 기록',
    weekTitle: (days: number) => `연속 ${days}일째`,
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    today: '오늘',
    dayState: { done: '학습함', missed: '쉰 날', today: '아직 목표 전', future: '예정' },
    weekNote: (longest: number, next: number) => (
      <>
        최장 <b>{longest}일</b> · 오늘 목표를 채우면 {next}일
      </>
    ),
    coursesLabel: '수강 중인 코스',
    coursesTitle: '내 코스',
    all: '전체 보기',
    courses: [
      { name: '손칼국수 기초 코스', sub: (unit: number, units: number) => `성수 면공방 · ${units}단원 중 ${unit}단원` },
      { name: '잔치국수 한 그릇 완성', sub: () => '망원 국수 교실 · 1단원 소면 삶기' },
      { name: '손만두 빚기', sub: () => '성수 면공방 · 4단원' },
    ],
    complete: '수강 완료',
    reviewLabel: '복습',
    reviewTitle: (n: number) => `복습할 요점 ${n}`,
    reviewAside: '5분이면 끝나요',
    terms: {
      ratio: ['가수율', '밀가루 대비 물'],
      rest: ['숙성', '반죽 쉬기 30분'],
      dust: ['덧가루', '붙지 않게'],
      gut: ['내장 빼기', '쓴맛 줄이기'],
      cold: ['찬물 시작', '맑은 육수'],
    } as Record<TermId, [string, string]>,
    more: (n: number) => `외 ${n}개`,
    review: '복습 시작하기',
    chartLabel: '최근 7일',
    chartTitle: (total: number) => `최근 7일 ${total}분`,
    chartAside: (average: number) => `하루 평균 ${average}분`,
    chartSr: (values: string, goal: number) => `최근 7일 학습 시간. ${values}. 하루 목표 ${goal}분`,
    chartDay: (label: string, minutes: number) => `${label} ${minutes}분`,
    legend: (goal: number) => `하루 목표 ${goal}분`,
  },
  en: {
    title: 'Today’s class',
    streakUnit: 'days',
    streakLabel: (days: number) => `${days}-day streak, see this week`,
    goalLabel: 'Today’s goal',
    ringDone: (n: number) => `${n}`, // 링 안지름이 76이라 단위는 아랫줄(/ 20 min)에만 쓴다
    ringGoal: (n: number) => `/ ${n} min`,
    ringLabel: (goal: number, done: number) => `${done} of ${goal} minutes today`,
    goalTitle: (left: number, reached: boolean) => (reached ? 'Today’s goal is done' : `${left} more minutes to today’s goal`),
    goalSub: (
      <>
        Finish by <b>midnight</b> to keep your streak
      </>
    ),
    continueLabel: 'Continue',
    course: 'Knife-cut noodle basics',
    unitLine: (unit: number, name: string) => `Unit ${unit} ${name}`,
    lessonTitle: (lesson: number, name: string) => `Lesson ${lesson} · ${name}`,
    segments: (count: number, done: number) => `${done} of ${count} lessons done, lesson ${done + 1} in progress`,
    lessonMeta: (lesson: number, count: number, minutes: number) => (
      <>
        <b>
          Lesson {lesson}/{count}
        </b>{' '}
        · about {minutes} min
      </>
    ),
    go: 'Continue',
    weekLabel: 'This week',
    weekTitle: (days: number) => `${days}-day streak`,
    weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    today: 'Today',
    dayState: { done: 'studied', missed: 'rest day', today: 'goal not met yet', future: 'upcoming' },
    weekNote: (longest: number, next: number) => (
      <>
        Longest <b>{longest} days</b> · meet today’s goal for {next}
      </>
    ),
    coursesLabel: 'Courses in progress',
    coursesTitle: 'My courses',
    all: 'See all',
    courses: [
      { name: 'Knife-cut noodle basics', sub: (unit: number, units: number) => `Seongsu Noodle Studio · unit ${unit} of ${units}` },
      { name: 'One bowl of feast noodles', sub: () => 'Mangwon Noodle Class · unit 1 boiling somen' },
      { name: 'Handmade dumplings', sub: () => 'Seongsu Noodle Studio · 4 units' },
    ],
    complete: 'Completed',
    reviewLabel: 'Review',
    reviewTitle: (n: number) => `${n} points to review`,
    reviewAside: 'Takes 5 minutes',
    terms: {
      ratio: ['Hydration', 'water to flour'],
      rest: ['Resting', '30 min'],
      dust: ['Dusting flour', 'no sticking'],
      gut: ['Gutting', 'less bitter'],
      cold: ['Cold start', 'clear broth'],
    } as Record<TermId, [string, string]>,
    more: (n: number) => `${n} more`,
    review: 'Start review',
    chartLabel: 'Last 7 days',
    chartTitle: (total: number) => `Last 7 days ${total} min`,
    chartAside: (average: number) => `${average} min a day`,
    chartSr: (values: string, goal: number) => `Study time over the last 7 days. ${values}. Daily goal ${goal} minutes`,
    chartDay: (label: string, minutes: number) => `${label} ${minutes} minutes`,
    legend: (goal: number) => `Daily goal ${goal} min`,
  },
})

const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()

export const LearnScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const unitName = lang === 'en' ? NOW_UNIT.nameEn : NOW_UNIT.name
  const lessonName = lang === 'en' ? NOW_UNIT.lessons[NOW.lesson].nameEn : NOW_UNIT.lessons[NOW.lesson].name

  const days: WeekCell[] = WEEK.map((day) => ({
    label: day.today ? t.today : t.weekdays[day.weekday],
    state: day.state,
    today: day.today,
    stateText: t.dayState[day.state],
    mark: <Icon name="check" size={18} strokeWidth={2.5} />,
  }))
  const chartLabels = LAST7_DATES.map((date, index) => (index === LAST7.length - 1 ? t.today : t.weekdays[weekdayOf(date)]))

  return (
    <div className="kit-screen kit-app kit-canvas">
      <div className="kit-learn">
        <AppBar
          title={t.title}
          actions={
            <StreakMark
              days={STREAK.current}
              unit={t.streakUnit}
              label={t.streakLabel}
              icon={<Icon name="flame" size={20} strokeWidth={1.5} filled />}
              onClick={() => document.getElementById('skd-learn-week')?.scrollIntoView({ block: 'center' })}
            />
          }
        />
        <div className="kit-learn-board">
          <div className="kit-learn-main">
            {/* 머리·오늘 목표와 이어지는 흰 구역 — 카드를 회색 바탕에 띄우지 않는다 */}
            <div className="kit-learn-lead" data-order="2">
              <ContinueCard
                surface="soft"
                label={t.continueLabel}
                kicker={`${t.course} · ${t.unitLine(NOW.unit + 1, unitName)}`}
                title={t.lessonTitle(NOW.lesson + 1, lessonName)}
                count={NOW_UNIT.lessons.length}
                current={NOW.lesson}
                segmentsLabel={t.segments(NOW_UNIT.lessons.length, NOW.lesson)}
                meta={t.lessonMeta(NOW.lesson + 1, NOW_UNIT.lessons.length, lessonMinutes(NOW_UNIT.lessons[NOW.lesson]))}
                cover={{ src: photoSrc('dough') }}
                action={
                  <>
                    <Icon name="play" size={18} />
                    {t.go}
                  </>
                }
              />
            </div>
            <section className="kit-card" data-order="4" aria-label={t.coursesLabel}>
              <div className="kit-block-head">
                <h2 className="kit-block-title">{t.coursesTitle}</h2>
                <a className="kit-block-aside" href="#/screen-kit">
                  {t.all}
                </a>
              </div>
              <CourseList
                items={[
                  { href: '#/screen-kit', name: t.courses[0].name, sub: t.courses[0].sub(NOW.unit + 1, COURSE_UNITS.length), percent: percentOf({ done: COURSE_DONE, total: TOTAL_LESSONS }), cover: { src: photoSrc('dough') } },
                  { href: '#/screen-kit', name: t.courses[1].name, sub: t.courses[1].sub(0, 0), percent: percentOf({ done: 1, total: 8 }) },
                  {
                    href: '#/screen-kit',
                    name: t.courses[2].name,
                    sub: t.courses[2].sub(0, 0),
                    complete: (
                      <>
                        <Icon name="check" size={16} strokeWidth={2.25} />
                        {t.complete}
                      </>
                    ),
                  },
                ]}
              />
            </section>
            <section className="kit-card" data-order="5" aria-label={t.reviewLabel}>
              <div className="kit-block-head">
                <h2 className="kit-block-title">{t.reviewTitle(TERM_TOTAL)}</h2>
                <p className="kit-block-aside">{t.reviewAside}</p>
              </div>
              <ReviewTerms terms={TERMS.map((id) => ({ term: t.terms[id][0], meaning: t.terms[id][1] }))} more={t.more(TERM_TOTAL - TERMS.length)} />
              <button type="button" className="kit-button kit-button-outline kit-learn-review-action">
                {t.review}
              </button>
            </section>
          </div>
          <div className="kit-learn-side">
            <div data-order="1">
              <TodayGoal
                label={t.goalLabel}
                done={TODAY_MINUTES}
                goal={GOAL}
                doneText={t.ringDone(TODAY_MINUTES)}
                goalText={t.ringGoal(GOAL)}
                ringLabel={t.ringLabel(GOAL, TODAY_MINUTES)}
                title={t.goalTitle(GOAL_STATE.remaining, GOAL_STATE.reached)}
                sub={t.goalSub}
              />
            </div>
            <section className="kit-card" data-order="3" id="skd-learn-week" aria-label={t.weekLabel}>
              <div className="kit-block-head">
                <h2 className="kit-block-title">{t.weekTitle(STREAK.current)}</h2>
              </div>
              <WeekRow label={t.weekLabel} days={days} />
              <p className="kit-learn-week-note">{t.weekNote(STREAK.longest, STREAK.ifTodayDone)}</p>
            </section>
            <section className="kit-card" data-order="6" aria-label={t.chartLabel}>
              <div className="kit-block-head">
                <h2 className="kit-block-title">{t.chartTitle(WEEK_TOTAL)}</h2>
                <p className="kit-block-aside">{t.chartAside(Math.round(WEEK_TOTAL / LAST7.length))}</p>
              </div>
              <GoalChart
                label={t.chartSr(LAST7.map((value, index) => t.chartDay(chartLabels[index], value)).join(', '), GOAL)}
                goal={GOAL}
                legend={t.legend(GOAL)}
                data={LAST7.map((value, index) => ({ label: chartLabels[index], value }))}
              />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
