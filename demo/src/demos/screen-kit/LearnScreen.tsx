import { ContinueCard, CourseList, GoalChart, LessonList, ReviewTerms, StreakMark, curriculum, goalProgress, percentOf, streakOf } from '@skills/screen-kit/assets/ScreenKitLearn'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { photoSrc } from '../../shared/dishes'
import { sitePhotoAlt, sitePhotoSrc } from '../../shared/sitePhotos'
import { defineCopy, useDemoLang } from '../../demoLang'
import { ClassMenu, ClassTabs } from './AppTabs'
import { COURSE_UNITS, COURSE_DONE, lessonMinutes } from './courseData'

/* 학습 홈 — 국수 요리 교실. 배우는 사람이 여기서 가장 자주 묻는 것은 "어디부터 이어서 하지"와 "다음은 뭐지"다.
 * 그래서 지금 레슨이 강조색 카드 하나로 가장 크고(왼쪽 제목, 오른쪽 사진 112, 흰 버튼), 바로 아래에 오늘 목표 한 줄과 이 단원의 레슨 다섯이 이어진다.
 * 띠 한 번 → 내 코스(진행 막대는 여기에만) → 복습할 요점 → 최근 7일 막대. 연속 기록은 머리의 두 톤 불꽃 하나다.
 * 사진을 화면 폭으로 깔지 않는다 — 손님 앱의 첫 화면과 뼈대가 같아지고, 홍보 배너로 읽힌다. 사진은 멸치와 다시마만 남게 오른쪽 아래를 당겨 자른다.
 * 목표 링·요일 원 일곱·레슨 칸 막대를 함께 두지 않는다 — 같은 "얼마나 했나"를 네 번 그리면 무엇을 누를지가 묻힌다.
 * 오늘 남은 분은 "8분 더 하면 24일째"로 적는다 — 자정까지 남은 시간과 섞어 적으면 8분밖에 안 남은 것으로 읽힌다.
 * 화면 틀 960 이상이면 본문 | 360 두 열이고, 하단 탭 바 대신 머리의 글자 메뉴다. 모든 숫자는 한 값에서 센다 — 오늘 한 분, 공부한 날 목록, 코스의 끝낸 레슨 수(learnProgress.ts) */

const TODAY = '2026-12-24' // 목요일 — 앱 데모의 오늘은 모두 이 날이다
const GOAL = 20
const TODAY_MINUTES = 12

/** 'YYYY-MM-DD'부터 days일 */
const range = (from: string, days: number) =>
  Array.from({ length: days }, (_, index) => {
    const date = new Date(`${from}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)
    return date.toISOString().slice(0, 10)
  })

/** 목표를 채운 날 — 10월 5일부터 41일(최장), 12월 1일부터 어제(12월 23일)까지 23일 */
const DONE_DATES = [...range('2026-10-05', 41), ...range('2026-12-01', 23)]
/** 지난 7일(오늘이 오른쪽 끝)의 분 — 어제까지는 모두 목표(20분) 이상이라 연속 기록과 맞는다 */
const LAST7 = [22, 24, 32, 20, 21, 22, TODAY_MINUTES]
const LAST7_DATES = range('2026-12-18', 7)

const STREAK = streakOf({ today: TODAY, doneDates: DONE_DATES })
const GOAL_STATE = goalProgress({ done: TODAY_MINUTES, goal: GOAL })
const COURSE = curriculum({ units: COURSE_UNITS.map((unit) => unit.lessons.length), doneCount: COURSE_DONE })
const NOW = COURSE.current ?? { unit: 0, lesson: 0 }
const NOW_UNIT = COURSE_UNITS[NOW.unit]
const TOTAL_LESSONS = COURSE_UNITS.reduce((sum, unit) => sum + unit.lessons.length, 0)
const WEEK_TOTAL = LAST7.reduce((sum, value) => sum + value, 0)

type TermId = 'ratio' | 'rest' | 'dust'
const TERMS: TermId[] = ['ratio', 'rest', 'dust']
const TERM_TOTAL = 9

const COPY = defineCopy({
  ko: {
    title: '오늘의 수업',
    streakUnit: '일',
    streakLabel: (days: number) => `연속 학습 ${days}일, 최근 7일 보기`,
    goalDone: (done: number, goal: number) => (
      <>
        오늘 <b>{done}분</b> / 목표 {goal}분
      </>
    ),
    goalLeft: (left: number, reached: boolean, next: number) => (reached ? '오늘 목표 끝' : `${left}분 더 하면 ${next}일째`),
    continueLabel: '이어서 하기',
    course: '손칼국수 기초 코스',
    kicker: (course: string, unit: number) => `${course} ${unit}단원`,
    lessonMeta: (lesson: number, count: number, minutes: number) => (
      <>
        <b>
          레슨 {lesson}/{count}
        </b>
        , {minutes}분
      </>
    ),
    go: '이어서 하기',
    unitTitle: (unit: number, name: string) => `${unit}단원 ${name}`,
    courseLink: '코스 보기',
    minutes: (n: number) => `${n}분`,
    states: { done: '완료', now: '지금 레슨', todo: '남음', locked: '잠김' },
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    today: '오늘',
    coursesLabel: '수강 중인 코스',
    coursesTitle: '내 코스',
    all: '전체 보기',
    courses: [
      { name: '손칼국수 기초 코스', sub: (unit: number, units: number) => `성수 면공방, ${units}단원 중 ${unit}단원` },
      { name: '잔치국수 한 그릇 완성', sub: () => '망원 국수 교실, 1단원 소면 삶기' },
      { name: '손만두 빚기', sub: () => '성수 면공방, 4단원' },
    ],
    complete: '수강 완료',
    reviewLabel: '복습',
    reviewTitle: (n: number) => `복습할 요점 ${n}`,
    reviewAside: '약 5분',
    terms: { ratio: '가수율', rest: '숙성', dust: '덧가루' } as Record<TermId, string>,
    more: (n: number) => `외 ${n}개`,
    review: '복습 시작',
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
    streakLabel: (days: number) => `${days}-day streak, see the last 7 days`,
    goalDone: (done: number, goal: number) => (
      <>
        <b>{done} min</b> of {goal} today
      </>
    ),
    goalLeft: (left: number, reached: boolean, next: number) => (reached ? 'Goal reached' : `${left} min more for day ${next}`),
    continueLabel: 'Continue',
    course: 'Knife-cut noodle basics',
    kicker: (course: string, unit: number) => `${course}, unit ${unit}`,
    lessonMeta: (lesson: number, count: number, minutes: number) => (
      <>
        <b>
          Lesson {lesson}/{count}
        </b>
        , {minutes} min
      </>
    ),
    go: 'Continue',
    unitTitle: (unit: number, name: string) => `Unit ${unit}: ${name}`,
    courseLink: 'See course',
    minutes: (n: number) => `${n} min`,
    states: { done: 'Done', now: 'Current lesson', todo: 'To do', locked: 'Locked' },
    weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    today: 'Today',
    coursesLabel: 'Courses in progress',
    coursesTitle: 'My courses',
    all: 'See all',
    courses: [
      { name: 'Knife-cut noodle basics', sub: (unit: number, units: number) => `Seongsu Noodle Studio, unit ${unit} of ${units}` },
      { name: 'One bowl of feast noodles', sub: () => 'Mangwon Noodle Class, unit 1' },
      { name: 'Handmade dumplings', sub: () => 'Seongsu Noodle Studio, 4 units' },
    ],
    complete: 'Completed',
    reviewLabel: 'Review',
    reviewTitle: (n: number) => `${n} points to review`,
    reviewAside: 'About 5 min',
    terms: { ratio: 'Hydration', rest: 'resting', dust: 'dusting flour' } as Record<TermId, string>,
    more: (n: number) => `and ${n} more`,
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
  const nameOf = (item: { name: string; nameEn: string }) => (lang === 'en' ? item.nameEn : item.name)
  const lessonName = nameOf(NOW_UNIT.lessons[NOW.lesson])

  const chartLabels = LAST7_DATES.map((date, index) => (index === LAST7.length - 1 ? t.today : t.weekdays[weekdayOf(date)]))

  return (
    <div className="kit-screen kit-app kit-canvas skd-app skd-class">
      <div className="kit-learn">
        <AppBar
          title={t.title}
          answer={lessonName}
          actions={
            <>
              <ClassMenu current="today" />
              <StreakMark
                days={STREAK.current}
                unit={t.streakUnit}
                label={t.streakLabel}
                icon={<Icon name="flame" size={20} strokeWidth={1.5} filled />}
                onClick={() => document.getElementById('skd-learn-days')?.scrollIntoView({ block: 'center' })}
              />
            </>
          }
        />
        <div className="kit-learn-board">
          <div className="kit-learn-main">
            {/* 첫 덩어리 — 강조색 카드 하나. 오늘 목표는 그 아래 글자 한 줄 */}
            <div className="kit-learn-lead" data-order="2">
              <ContinueCard
                label={t.continueLabel}
                kicker={t.kicker(t.course, NOW.unit + 1)}
                title={lessonName}
                meta={t.lessonMeta(NOW.lesson + 1, NOW_UNIT.lessons.length, lessonMinutes(NOW_UNIT.lessons[NOW.lesson]))}
                photo={{ src: sitePhotoSrc('broth'), alt: sitePhotoAlt({ id: 'broth', lang }), position: '72% 100%', zoom: 1.5 }}
                action={t.go}
              />
              <p className="kit-learn-goal-line-text">
                <span>{t.goalDone(TODAY_MINUTES, GOAL)}</span>
                <span>{t.goalLeft(GOAL_STATE.remaining, GOAL_STATE.reached, STREAK.current + 1)}</span>
              </p>
            </div>
            <section className="kit-learn-next" data-order="3" aria-labelledby="skd-learn-unit">
              <div className="kit-block-head">
                <h2 className="kit-block-title" id="skd-learn-unit">
                  {t.unitTitle(NOW.unit + 1, nameOf(NOW_UNIT))}
                </h2>
                <a className="kit-block-aside" href="#/screen-kit">
                  {t.courseLink}
                </a>
              </div>
              <LessonList
                icons={{ done: <Icon name="check" size={14} strokeWidth={2.5} /> }}
                lessons={NOW_UNIT.lessons.map((item, index) => {
                  const state = COURSE.units[NOW.unit].lessons[index]
                  return { name: nameOf(item), time: t.minutes(lessonMinutes(item)), state, stateText: t.states[state], href: '#/screen-kit' }
                })}
              />
            </section>
            <section className="kit-card" data-order="4" aria-label={t.coursesLabel}>
              <div className="kit-block-head">
                <h2 className="kit-block-title">{t.coursesTitle}</h2>
                <a className="kit-block-aside" href="#/screen-kit">
                  {t.all}
                </a>
              </div>
              <CourseList
                items={[
                  { href: '#/screen-kit', name: t.courses[0].name, sub: t.courses[0].sub(NOW.unit + 1, COURSE_UNITS.length), percent: percentOf({ done: COURSE_DONE, total: TOTAL_LESSONS }), cover: { src: sitePhotoSrc('cut') } },
                  { href: '#/screen-kit', name: t.courses[1].name, sub: t.courses[1].sub(0, 0), percent: percentOf({ done: 1, total: 8 }), cover: { src: photoSrc('janchi') } },
                  {
                    href: '#/screen-kit',
                    name: t.courses[2].name,
                    sub: t.courses[2].sub(0, 0),
                    cover: { src: photoSrc('mandu') },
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
          </div>
          <div className="kit-learn-side">
            <section className="kit-card" data-order="5" aria-label={t.reviewLabel}>
              <div className="kit-block-head">
                <h2 className="kit-block-title">{t.reviewTitle(TERM_TOTAL)}</h2>
                <p className="kit-block-aside">{t.reviewAside}</p>
              </div>
              <ReviewTerms look="line" terms={TERMS.map((id) => ({ term: t.terms[id] }))} more={t.more(TERM_TOTAL - TERMS.length)} />
              <button type="button" className="kit-button kit-button-outline kit-learn-review-action">
                {t.review}
              </button>
            </section>
            <section className="kit-card" data-order="6" id="skd-learn-days" aria-label={t.chartLabel}>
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
      <ClassTabs current="today" />
    </div>
  )
}
