import { useState } from 'react'
import { ActionBar } from '@skills/screen-kit/assets/ScreenKit'
import { UnitGroup, curriculum, type LessonState } from '@skills/screen-kit/assets/ScreenKitLearn'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { sitePhotoSrc } from '../../shared/sitePhotos'
import { COURSE_DONE, COURSE_UNITS } from './courseData'

/* 코스 상세 — 배우는 사람이 여기서 가장 자주 묻는 것은 "다음 레슨이 무엇인가"다.
 * 그래서 차례 안에서 지금 레슨 하나만 사진과 함께 펼쳐진다(사진은 이름과 같은 선에서 시작한다). 학습 홈과 같은 사진이라 자르는 자리를 달리한다 — 여기는 멸치 쪽이다. 상단 바(뒤로·더 보기) → 코스 이름 + "레슨 13개 중 6개 끝냄" →
 * 1단원(끝냄, 접힘) → 2단원(펼침, 지금 레슨이 크다) → 3단원(잠김) → 하단 고정 "레슨 3 이어서 하기"(채운 버튼은 이것 하나).
 * %와 막대는 그리지 않는다 — 끝낸 레슨의 체크가 이미 어디까지 왔는지를 보인다.
 * 끝낸 레슨 수 하나(courseData.ts)에서 상태·버튼 글자를 모두 센다 — 2단원을 끝내야 3단원이 열린다 */

const STATE = curriculum({ units: COURSE_UNITS.map((unit) => unit.lessons.length), doneCount: COURSE_DONE })
const TOTAL = COURSE_UNITS.reduce((sum, unit) => sum + unit.lessons.length, 0)
const MINUTES = COURSE_UNITS.flatMap((unit) => unit.lessons).reduce((sum, item) => sum + item.minutes, 0)

const COPY = defineCopy({
  ko: {
    back: '뒤로',
    more: '코스 메뉴',
    title: '손칼국수 기초 코스',
    duration: (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)}시간${minutes % 60 ? ` ${minutes % 60}분` : ''}` : `${minutes}분`),
    facts: (total: number, done: number, time: string) => `레슨 ${total}개 중 ${done}개 끝냄, 모두 ${time}`,
    unitMeta: (done: boolean, lessons: number, time: string) => `${done ? '끝냄, ' : ''}레슨 ${lessons}개, ${time}`,
    lockNote: (unit: number) => `${unit}단원을 끝내면 열림`,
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
    facts: (total: number, done: number, time: string) => `${done} of ${total} lessons done, ${time} in all`,
    unitMeta: (done: boolean, lessons: number, time: string) => `${done ? 'Done, ' : ''}${lessons} lessons, ${time}`,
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
  // 지금 단원만 편다 — 끝낸 단원과 아직 잠긴 단원은 머리 줄이 할 말을 다 한다
  const [open, setOpen] = useState(() => STATE.units.map((_, index) => index === (STATE.current?.unit ?? 0)))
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
          <p className="kit-head-sub">{t.facts(TOTAL, COURSE_DONE, t.duration(MINUTES))}</p>
        </header>
        {COURSE_UNITS.map((unit, unitIndex) => {
          const state = STATE.units[unitIndex]
          const minutes = unit.lessons.reduce((sum, item) => sum + item.minutes, 0)
          return (
            <UnitGroup
              key={unitIndex}
              level={3}
              number={unitIndex + 1}
              name={lang === 'en' ? unit.nameEn : unit.name}
              meta={state.state === 'locked' ? t.lockNote(unitIndex) : t.unitMeta(state.state === 'done', unit.lessons.length, t.minutes(minutes))}
              open={open[unitIndex]}
              onToggle={() => setOpen(open.map((value, index) => (index === unitIndex ? !value : value)))}
              icons={{ done: <Icon name="check" size={12} strokeWidth={3} />, locked: <Icon name="lock" size={16} />, play: <Icon name="play" size={20} /> }}
              lessons={unit.lessons.map((item, index) => ({
                name: lang === 'en' ? item.nameEn : item.name,
                time: t.minutes(item.minutes),
                state: state.lessons[index],
                stateText: t.state[state.lessons[index]],
                href: '#/screen-kit',
                photo: state.lessons[index] === 'now' ? { src: sitePhotoSrc('broth'), position: '12% 100%', zoom: 1.35 } : undefined,
              }))}
            />
          )
        })}

        <ActionBar
          align="center"
          label={now ? t.resume(now.lesson + 1) : t.restart}
        />
      </div>
    </div>
  )
}
