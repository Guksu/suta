import { useState } from 'react'
import { ActionBar } from '@skills/screen-kit/assets/ScreenKit'
import { ProgressLine, UnitGroup, curriculum, percentOf, type LessonState } from '@skills/screen-kit/assets/ScreenKitLearn'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { COURSE_DONE, COURSE_UNITS } from './courseData'

/* 코스 상세 — 상단 바(뒤로·더 보기) → 쪽 머리(코스 이름 + 사실 한 줄) → 진도 줄(46% + "13개 중 6개 끝냄") →
 * 단원 묶음(번호 칸 + 이름 + 레슨 수·시간, 접고 편다) → 레슨 행(완료·지금·남음·잠김) → 하단 고정 "레슨 3 이어서 하기".
 * 끝낸 레슨 수 하나(courseData.ts)에서 상태·%·버튼 글자를 모두 센다 — 2단원을 끝내야 3단원이 열린다 */

const STATE = curriculum({ units: COURSE_UNITS.map((unit) => unit.lessons.length), doneCount: COURSE_DONE })
const TOTAL = COURSE_UNITS.reduce((sum, unit) => sum + unit.lessons.length, 0)
const MINUTES = COURSE_UNITS.flatMap((unit) => unit.lessons).reduce((sum, item) => sum + item.minutes, 0)

const COPY = defineCopy({
  ko: {
    back: '뒤로',
    more: '코스 메뉴',
    title: '손칼국수 기초 코스',
    duration: (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)}시간${minutes % 60 ? ` ${minutes % 60}분` : ''}` : `${minutes}분`),
    facts: (units: number, lessons: number, time: string) => `성수 면공방 · 단원 ${units}개 · 레슨 ${lessons}개 · ${time}`,
    progress: (total: number, done: number) => `레슨 ${total}개 중 ${done}개 끝냄`,
    unitMeta: (done: boolean, lessons: number, time: string) => `${done ? '완료 · ' : ''}레슨 ${lessons}개 · ${time}`,
    lockNote: (unit: number) => `${unit}단원을 끝내면 열려요`,
    state: { done: '완료', now: '지금 레슨', todo: '남음', locked: '잠김' } as Record<LessonState, string>,
    minutes: (n: number) => `${n}분`,
    resume: (lesson: number) => `레슨 ${lesson} 이어서 하기`,
    restart: '처음부터 다시 보기',
  },
  en: {
    back: 'Back',
    more: 'Course menu',
    title: 'Knife-cut noodle basics',
    duration: (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} min`),
    facts: (units: number, lessons: number, time: string) => `Seongsu Noodle Studio · ${units} units · ${lessons} lessons · ${time}`,
    progress: (total: number, done: number) => `${done} of ${total} lessons done`,
    unitMeta: (done: boolean, lessons: number, time: string) => `${done ? 'Done · ' : ''}${lessons} lessons · ${time}`,
    lockNote: (unit: number) => `Opens after unit ${unit}`,
    state: { done: 'done', now: 'current lesson', todo: 'not started', locked: 'locked' } as Record<LessonState, string>,
    minutes: (n: number) => `${n} min`,
    resume: (lesson: number) => `Continue lesson ${lesson}`,
    restart: 'Start over',
  },
})

export const CourseScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  // 지난 단원은 접어 두고, 지금 단원과 그 뒤는 편다
  const [open, setOpen] = useState(() => STATE.units.map((unit) => unit.state !== 'done'))
  const now = STATE.current

  return (
    <div className="kit-screen kit-app">
      <div className="kit-column">
        <nav className="kit-topbar" aria-label={t.title}>
          <a className="kit-icon-button" href="#/screen-kit" aria-label={t.back}>
            <Icon name="chevron-left" />
          </a>
          <button type="button" className="kit-icon-button" aria-label={t.more}>
            <Icon name="more" />
          </button>
        </nav>
        <header className="kit-head">
          <h2 className="kit-head-title">{t.title}</h2>
          <p className="kit-head-sub">{t.facts(COURSE_UNITS.length, TOTAL, t.duration(MINUTES))}</p>
        </header>
        <div className="kit-learn-head-progress">
          <ProgressLine percent={percentOf({ done: COURSE_DONE, total: TOTAL })} />
          <p className="kit-learn-head-note">{t.progress(TOTAL, COURSE_DONE)}</p>
        </div>
        <div className="kit-band" />

        {COURSE_UNITS.map((unit, unitIndex) => {
          const state = STATE.units[unitIndex]
          const minutes = unit.lessons.reduce((sum, item) => sum + item.minutes, 0)
          return (
            <UnitGroup
              key={unitIndex}
              level={3}
              number={unitIndex + 1}
              name={lang === 'en' ? unit.nameEn : unit.name}
              meta={t.unitMeta(state.state === 'done', unit.lessons.length, t.minutes(minutes))}
              open={open[unitIndex]}
              onToggle={() => setOpen(open.map((value, index) => (index === unitIndex ? !value : value)))}
              note={state.state === 'locked' ? t.lockNote(unitIndex) : undefined}
              icons={{ done: <Icon name="check" size={12} strokeWidth={3} />, locked: <Icon name="lock" size={16} /> }}
              lessons={unit.lessons.map((item, index) => ({
                name: lang === 'en' ? item.nameEn : item.name,
                time: t.minutes(item.minutes),
                state: state.lessons[index],
                stateText: t.state[state.lessons[index]],
                href: '#/screen-kit',
              }))}
            />
          )
        })}

        <ActionBar
          align="center"
          label={
            <span className="kit-learn-resume">
              <Icon name="play" size={18} filled />
              {now ? t.resume(now.lesson + 1) : t.restart}
            </span>
          }
        />
      </div>
    </div>
  )
}
