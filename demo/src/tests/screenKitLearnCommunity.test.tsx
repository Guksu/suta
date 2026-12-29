import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { ContinueCard, CourseList, GoalChart, LessonList, ReviewTerms, StreakMark, TodayGoal, UnitGroup, WeekRow, type LessonItem } from '@skills/screen-kit/assets/ScreenKitLearn'
import { Avatar, Composer, LeadPost, LikeToggle, PhotoStrip, PopularList, PostRow } from '@skills/screen-kit/assets/ScreenKitCommunity'
import { contrastExact } from '@skills/layout-principles/assets/palette'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const learnCss = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-learn.css'), 'utf8'))
const communityCss = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-community.css'), 'utf8'))

/* ---------------- 학습 홈 ---------------- */

describe('StreakMark — 머리의 연속 기록 표식', () => {
  it('보이는 숫자가 버튼 이름 안에 낱말로 든다(낭독 이름 + 보이는 글자는 숨김)', () => {
    render(<StreakMark days={23} unit="일" label={(days) => `연속 학습 ${days}일, 달력 보기`} icon={<svg />} />)
    expect(screen.getByRole('button', { name: '연속 학습 23일, 달력 보기' })).toHaveClass('kit-learn-streak')
  })
})

describe('TodayGoal — 오늘 목표 링', () => {
  it('링은 progressbar(값·최대·이름)이고, 남은 것과 마감 한 줄이 있다', () => {
    render(<TodayGoal done={12} goal={20} doneText="12분" goalText="/ 20분" ringLabel="오늘 목표 20분 중 12분" title="8분 더 하면 오늘 목표 달성" sub="오늘 밤 12시까지" label="오늘 목표" />)
    const ring = screen.getByRole('progressbar', { name: '오늘 목표 20분 중 12분' })
    expect(ring).toHaveAttribute('aria-valuenow', '12')
    expect(ring).toHaveAttribute('aria-valuemax', '20')
    expect(screen.getByRole('region', { name: '오늘 목표' })).toHaveTextContent('8분 더 하면 오늘 목표 달성')
  })

  it('목표를 넘어도 값은 최대에서 멈추고, 0이면 채움 원을 그리지 않는다', () => {
    const { container, rerender } = render(<TodayGoal done={26} goal={20} doneText="26분" goalText="/ 20분" ringLabel="링" title="채웠어요" label="오늘 목표" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20')
    rerender(<TodayGoal done={0} goal={20} doneText="0분" goalText="/ 20분" ringLabel="링" title="20분 더" label="오늘 목표" />)
    expect(container.querySelector('.kit-learn-ring-value')).toBeNull()
  })
})

describe('ContinueCard — 이어서 하기(강조색 채움 덩어리)', () => {
  it('칸 막대는 이름 있는 그림 하나, 칸마다 상태, 버튼 하나', () => {
    const { container } = render(
      <ContinueCard kicker="손칼국수 기초 코스 · 2단원" title="레슨 3 · 멸치 내장 손질하고 볶기" count={5} current={2} segmentsLabel="레슨 5개 중 2개 끝냄, 3번째 진행 중" meta="레슨 3/5 · 약 8분" action="이어서 하기" label="이어서 하기" />,
    )
    expect(screen.getByRole('img', { name: '레슨 5개 중 2개 끝냄, 3번째 진행 중' })).toBeInTheDocument()
    expect([...container.querySelectorAll('.kit-learn-segment')].map((segment) => segment.getAttribute('data-state'))).toEqual(['done', 'done', 'now', 'todo', 'todo'])
    expect(screen.getByRole('heading', { level: 2, name: '레슨 3 · 멸치 내장 손질하고 볶기' })).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('표지는 받은 것만 — 없으면 자리가 없다', () => {
    const { container, rerender } = render(<ContinueCard kicker="코스" title="레슨" count={2} current={0} segmentsLabel="칸" meta="메타" action="이어서" label="이어서 하기" />)
    expect(container.querySelector('.kit-learn-cover')).toBeNull()
    rerender(<ContinueCard kicker="코스" title="레슨" count={2} current={0} segmentsLabel="칸" meta="메타" action="이어서" label="이어서 하기" cover={{ src: '/broth.webp' }} />)
    expect(container.querySelector('img.kit-learn-cover')).toHaveAttribute('alt', '')
  })

  it('surface="soft"면 부드러운 연한 면(data-surface="soft")으로 그린다', () => {
    const { container } = render(<ContinueCard surface="soft" kicker="코스" title="레슨" count={3} current={1} segmentsLabel="칸" meta="메타" action="이어서" label="이어서 하기" />)
    expect(container.querySelector('.kit-learn-continue')).toHaveAttribute('data-surface', 'soft')
  })
})

describe('ContinueCard photo — 글 왼쪽, 지금 레슨의 사진 112 오른쪽', () => {
  it('사진은 글 뒤에 오고, 칸 막대를 주지 않으면 진행 그림이 없다(제목 아래 메타 줄이 "레슨 3/5"를 말한다)', () => {
    const { container } = render(
      <ContinueCard kicker="기초 코스 2단원" title="멸치 손질" meta="레슨 3/5, 8분" action="이어서 하기" label="이어서 하기" photo={{ src: '/broth.webp', alt: '마른 멸치와 다시마', position: '50% 42%', zoom: 1.6 }} cover={{ src: '/x.webp' }} />,
    )
    const card = container.querySelector('.kit-learn-continue')!
    expect(card).toHaveAttribute('data-photo')
    const [text, photo] = [...card.querySelector('.kit-learn-continue-top')!.children]
    expect(text).toHaveTextContent('기초 코스 2단원멸치 손질레슨 3/5, 8분')
    expect(photo).toHaveClass('kit-learn-photo')
    // 오려 당긴 자리 — 사진에서 이 레슨이 다루는 것만 남긴다
    const img = screen.getByRole('img', { name: '마른 멸치와 다시마' })
    expect(img.style.objectPosition).toBe('50% 42%')
    expect(img.closest<HTMLElement>('.kit-learn-scene')!.style.getPropertyValue('--kit-learn-zoom') || img.style.getPropertyValue('--kit-learn-zoom')).toBe('1.6')
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(container.querySelector('.kit-learn-segments')).toBeNull()
    expect(container.querySelector('.kit-learn-cover')).toBeNull()
  })

  it('레슨 이름은 앱 머리가 넘겨받을 줄이다(내려 보면 머리에 남는다)', () => {
    render(<ContinueCard kicker="코스" title="멸치 손질" meta="레슨 3/5" action="이어서" label="이어서 하기" />)
    expect(screen.getByRole('heading', { name: '멸치 손질' })).toHaveAttribute('data-head-mark')
  })

  it('강조색 채움은 그대로이고 사진은 112, 이 단원의 레슨이 이어지면 띠는 그 뒤 한 번뿐이다', () => {
    expect(learnCss).not.toMatch(/\.kit-learn-continue\[data-photo\] \{[^}]*background/)
    expect(learnCss).toMatch(/\.kit-learn-photo \{[^}]*inline-size: var\(--kit-learn-photo, 112px\);/)
    expect(learnCss).toMatch(/\.kit-learn-next \{[^}]*border-block-end: var\(--band, 8px\) solid/)
  })
})

describe('LessonList — 학습 홈의 "이 단원"', () => {
  it('행마다 상태가 낭독되고 지금 레슨만 aria-current다', () => {
    render(
      <LessonList
        icons={{ done: <svg data-testid="done" /> }}
        lessons={[
          { name: '찬물에서 시작하기', time: '7분', state: 'done', stateText: '완료', href: '#a' },
          { name: '멸치 손질하기', time: '8분', state: 'now', stateText: '지금 레슨', href: '#b' },
          { name: '불 세기', time: '9분', state: 'todo', stateText: '남음', href: '#c' },
        ]}
      />,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getAllByTestId('done')).toHaveLength(1)
    expect(screen.getByRole('link', { current: 'step' })).toHaveTextContent('02멸치 손질하기, 지금 레슨8분')
  })
})

describe('ReviewTerms look="line" — 상자 없는 글자', () => {
  it('뜻을 빼면 단어와 남은 수만 목록으로 남는다', () => {
    const { container } = render(<ReviewTerms look="line" terms={[{ term: '가수율' }, { term: '숙성' }]} more="외 6개" />)
    expect(container.querySelector('ul')).toHaveAttribute('data-look', 'line')
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['가수율', '숙성', '외 6개'])
    expect(container.querySelector('.kit-learn-term-meaning')).toBeNull()
  })
})

describe('WeekRow — 요일 줄', () => {
  it('칸마다 요일과 낭독 상태, 오늘은 aria-current="date"', () => {
    render(
      <WeekRow
        label="이번 주"
        days={[
          { label: '수', state: 'done', stateText: '학습함', mark: <svg data-testid="check" /> },
          { label: '오늘', state: 'today', today: true, stateText: '아직 목표 전' },
        ]}
      />,
    )
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('수학습함')
    expect(items[1]).toHaveAttribute('aria-current', 'date')
    expect(screen.getAllByTestId('check')).toHaveLength(1)
  })
})

describe('CourseList — 강의 진도 행', () => {
  it('행 전체가 링크, 진도는 % 글자(막대는 그림에서 뺀다), 표지는 받은 것만', () => {
    const { container } = render(
      <CourseList
        items={[
          { href: '#a', name: '손칼국수 기초 코스', sub: '성수 면공방', percent: 46, cover: { src: '/dough.webp' } },
          { href: '#b', name: '손만두 빚기', sub: '성수 면공방', complete: '수강 완료' },
        ]}
      />,
    )
    expect(screen.getByRole('link', { name: /손칼국수 기초 코스.*46%/ })).toHaveAttribute('href', '#a')
    expect(container.querySelectorAll('.kit-learn-course-cover')).toHaveLength(1)
    expect(container.querySelector<HTMLElement>('.kit-learn-bar')?.style.getPropertyValue('--kit-learn-value')).toBe('0.46')
  })
})

describe('UnitGroup — 단원 묶음', () => {
  const LESSONS: LessonItem[] = [
    { name: '멸치와 다시마 고르기', time: '6분', state: 'done', stateText: '완료', href: '#1' },
    { name: '멸치 내장 손질하고 볶기', time: '8분', state: 'now', stateText: '지금 레슨', href: '#3' },
    { name: '반죽 밀대로 밀기', time: '10분', state: 'locked', stateText: '잠김', href: '#9' },
  ]
  const Harness = () => {
    const [open, setOpen] = useState(true)
    return <UnitGroup number={2} name="멸치 육수 내기" meta="레슨 5개 · 38분" open={open} onToggle={() => setOpen(!open)} lessons={LESSONS} icons={{ done: <svg />, locked: <svg /> }} />
  }

  it('머리는 제목 안의 버튼(aria-expanded·aria-controls), 누르면 접힌다', () => {
    render(<Harness />)
    const head = screen.getByRole('button', { name: /멸치 육수 내기/ })
    expect(head.closest('h2')).not.toBeNull()
    expect(head).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(head.getAttribute('aria-controls') ?? '')
    expect(panel).not.toHaveAttribute('hidden')
    fireEvent.click(head)
    expect(head).toHaveAttribute('aria-expanded', 'false')
    expect(panel).toHaveAttribute('hidden')
  })

  it('지금 레슨은 aria-current="step", 잠긴 레슨은 링크가 아니다, 상태는 낭독 글자로도', () => {
    render(<Harness />)
    expect(screen.getByRole('link', { name: /멸치 내장 손질하고 볶기\s*, 지금 레슨/ })).toHaveAttribute('aria-current', 'step')
    expect(screen.queryByRole('link', { name: /반죽 밀대로 밀기/ })).toBeNull()
    expect(screen.getByText('반죽 밀대로 밀기').closest('.kit-learn-lesson')).toHaveAttribute('data-state', 'locked')
  })
})

describe('UnitGroup photo — 지금 레슨 하나만 펼친다', () => {
  it('사진을 준 행에만 사진과 data-photo가 붙고, 지금 레슨은 그대로 aria-current다', () => {
    const lessons: LessonItem[] = [
      { name: '찬물에서 시작하기', time: '7분', state: 'done', stateText: '완료', href: '#a' },
      { name: '멸치 손질하기', time: '8분', state: 'now', stateText: '지금 레슨', href: '#b', photo: { src: '/broth.webp', alt: '마른 멸치' } },
    ]
    const { container } = render(<UnitGroup number={2} name="육수 내기" meta="레슨 2개" open onToggle={() => {}} lessons={lessons} icons={{ done: null, locked: null, play: <svg data-testid="play" /> }} />)
    expect(container.querySelectorAll('.kit-learn-lesson[data-photo]')).toHaveLength(1)
    expect(screen.getByRole('link', { name: /멸치 손질하기/ })).toHaveAttribute('aria-current', 'step')
    expect(screen.getByRole('img', { name: '마른 멸치' }).closest('.kit-learn-lesson-photo')).not.toBeNull()
    // 재생 표시는 사진 위의 그림이다 — 행 전체가 링크라 이름을 따로 말하지 않는다
    expect(screen.getByTestId('play').closest('.kit-learn-play')).toHaveAttribute('aria-hidden', 'true')
  })

  it('사진은 이름·시간 뒤에 온다 — 앞에 오면 상태 원의 줄이 끊기고 윗 레슨의 사진으로 읽힌다', () => {
    const lessons: LessonItem[] = [{ name: '멸치 손질하기', time: '8분', state: 'now', stateText: '지금 레슨', href: '#b', photo: { src: '/broth.webp', alt: '마른 멸치' } }]
    const { container } = render(<UnitGroup number={2} name="육수 내기" meta="레슨 1개" open onToggle={() => {}} lessons={lessons} icons={{ done: null, locked: null }} />)
    expect(container.querySelector('.kit-learn-lesson')?.lastElementChild).toHaveClass('kit-learn-lesson-photo')
  })
})

describe('GoalChart — 주간 막대 + 목표선', () => {
  it('목표선 높이는 가장 큰 값에 대한 비율, 오늘(마지막 칸)이 강조', () => {
    const { container } = render(<GoalChart label="최근 7일" goal={20} legend="하루 목표 20분" data={[{ label: '일', value: 32 }, { label: '오늘', value: 12 }]} />)
    expect(container.querySelector<HTMLElement>('.kit-learn-chart')?.style.getPropertyValue('--kit-learn-goal')).toBe('0.625')
    expect(container.querySelectorAll('[data-emphasis]')).toHaveLength(1)
    expect(container.querySelectorAll('.kit-chart-col')[1]).toHaveAttribute('data-emphasis')
  })

  it('목표가 더 크면 축이 목표까지 — 막대가 그만큼 낮아지고 선은 맨 위', () => {
    const { container } = render(<GoalChart label="최근 7일" goal={20} legend="목표" data={[{ label: '월', value: 10 }]} />)
    expect(container.querySelector<HTMLElement>('.kit-chart-col')?.style.getPropertyValue('--kit-chart-value')).toBe('0.5')
    expect(container.querySelector<HTMLElement>('.kit-learn-chart')?.style.getPropertyValue('--kit-learn-goal')).toBe('1')
  })
})

/* ---------------- 커뮤니티 ---------------- */

describe('PostRow — 글 행', () => {
  it('사진 없는 글은 썸네일 자리가 없다', () => {
    const { container } = render(<PostRow href="#p" category="동네 질문" title="주차 어디가 편해요?" meta="망원1동 · 12분 전" />)
    expect(container.querySelector('.kit-comm-thumb')).toBeNull()
  })

  it('사진 있는 글은 72 썸네일 + 남은 장수 "+2"(낭독 "사진 +2")', () => {
    const { container } = render(<PostRow href="#p" title="칼국수집 후기" meta="망원2동" photo={{ src: '/kalguksu.webp', count: 3 }} />)
    expect(container.querySelector('.kit-comm-photo-count')).toHaveTextContent('사진 +2')
    render(<PostRow href="#q" title="한 장" meta="망원2동" photo={{ src: '/mandu.webp', count: 1 }} />)
    expect(container.ownerDocument.querySelectorAll('.kit-comm-photo-count')).toHaveLength(1)
  })
})

describe('LeadPost — 목록에서 가장 큰 글 하나', () => {
  it('사진이 앞에 오고, 링크의 이름은 제목만이다(누르는 자리는 글 전체)', () => {
    const { container } = render(<LeadPost href="#/post" photo={{ src: '/cat.webp', alt: '줄무늬 고양이' }} category="분실" title="줄무늬 고양이 찾아요" excerpt="어제 저녁 8시쯤 놓쳤어요" meta="망원2동 · 2시간 전" />)
    expect(container.querySelector('article')!.firstElementChild).toHaveAttribute('alt', '줄무늬 고양이')
    expect(screen.getByRole('heading', { level: 2, name: '줄무늬 고양이 찾아요' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '줄무늬 고양이 찾아요' })).toHaveAttribute('href', '#/post')
    expect(communityCss).toMatch(/\.kit-comm-lead-link::after \{\s*position: absolute;\s*inset: 0;/)
  })

  it('반응 수는 메타 바로 뒤에 선다 — 오른쪽 끝이면 떠 있는 글쓰기 버튼이 덮는다', () => {
    expect(communityCss.match(/\.kit-comm-post-foot \{[^}]*\}/)![0]).not.toContain('space-between')
  })
})

describe('첫 글과 인기 글의 크기 — 첫 화면에 글이 다섯 개 이상', () => {
  it('사진은 좌우 여백 안의 350×168(모서리 카드), 제목 20, 본문 한 줄. 인기 글 행은 44', () => {
    expect(communityCss).toMatch(/--kit-comm-lead-ratio, 350 \/ 168/)
    expect(communityCss).toMatch(/--kit-comm-lead-size, var\(--text-heading, 20px\)/)
    expect(communityCss).toMatch(/\.kit-comm-popular-row \{[^}]*min-block-size: 44px/)
  })
})

describe('PopularList — 인기 글', () => {
  it('순위는 목록 순서(ol)이고 행 전체가 링크', () => {
    render(<PopularList items={[{ href: '#1', title: '회색 고양이 찾아요', count: '52' }, { href: '#2', title: '칼국수집 비교', count: '44' }]} />)
    expect(screen.getByRole('list').tagName).toBe('OL')
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })
})

describe('Avatar — 사진이 없으면 회색 원 + 사람 선 아이콘(첫 글자 아님)', () => {
  it('사진이 있으면 사진, 없으면 넘긴 아이콘. 이름 글자를 넣지 않는다', () => {
    const { container, rerender } = render(<Avatar icon={<svg data-testid="person" />} size="comment" />)
    expect(screen.getByTestId('person')).toBeInTheDocument()
    expect(container.querySelector('.kit-comm-avatar')).toHaveAttribute('data-size', 'comment')
    expect(container.querySelector('.kit-comm-avatar')?.textContent).toBe('')
    rerender(<Avatar photo="/me.webp" icon={<svg data-testid="person" />} />)
    expect(container.querySelector('.kit-comm-avatar img')).toHaveAttribute('src', '/me.webp')
    expect(screen.queryByTestId('person')).toBeNull()
  })
})

describe('PhotoStrip — 글 사진 묶음', () => {
  const photo = (alt: string) => ({ src: `/${alt}.webp`, alt })

  it('1장·2장은 넘기지 않는 묶음, 3장부터 포커스를 받는 줄 + 사진마다 "n/3"', () => {
    const { container, rerender } = render(<PhotoStrip label="사진 2장" photos={[photo('a'), photo('b')]} />)
    expect(screen.getByRole('region', { name: '사진 2장' })).toHaveAttribute('data-layout', 'pair')
    expect(screen.getByRole('region')).not.toHaveAttribute('tabindex')
    rerender(<PhotoStrip label="사진 3장" photos={[photo('a'), photo('b'), photo('c')]} />)
    const strip = screen.getByRole('region', { name: '사진 3장' })
    expect(strip).toHaveAttribute('data-layout', 'strip')
    expect(strip).toHaveAttribute('tabindex', '0')
    expect([...container.querySelectorAll('.kit-comm-photo-pill')].map((pill) => pill.textContent)).toEqual(['1/3', '2/3', '3/3'])
  })

  it('Alt·Ctrl·Meta와 함께 누른 화살표는 가로채지 않는다 — Alt+왼쪽은 브라우저의 뒤로 가기다', () => {
    render(<PhotoStrip label="사진 3장" photos={[photo('a'), photo('b'), photo('c')]} />)
    const strip = screen.getByRole('region', { name: '사진 3장' })
    // 기본 동작을 막았으면 fireEvent가 false를 돌려준다
    for (const modifier of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) expect(fireEvent.keyDown(strip, { key: 'ArrowRight', ...modifier })).toBe(true)
  })

  it('사진이 없으면 아무것도 그리지 않는다', () => {
    const { container } = render(<PhotoStrip label="사진" photos={[]} />)
    expect(container.firstChild).toBeNull()
  })
})

describe('PhotoStrip size="wide" — 후기의 큰 사진', () => {
  it('한 장이 화면 폭의 86%라 다음 장이 살짝 보인다', () => {
    const photos = ['a', 'b', 'c'].map((id) => ({ src: `/${id}.webp`, alt: id }))
    render(<PhotoStrip size="wide" label="사진 3장" photos={photos} />)
    expect(screen.getByRole('region', { name: '사진 3장' })).toHaveAttribute('data-size', 'wide')
    expect(communityCss).toMatch(/\[data-size='wide'\] \{\s*--kit-comm-photo-size: min\(86cqi, 460px\);/)
  })
})

describe('LikeToggle — 공감', () => {
  const Harness = ({ initial }: { initial: boolean }) => {
    const [liked, setLiked] = useState(initial)
    return <LikeToggle liked={liked} count={liked ? 32 : 31} onChange={setLiked} label="공감" icon={<svg />} />
  }

  it('이름은 보이는 글자 "공감 31", 켜짐은 aria-pressed', () => {
    render(<Harness initial={false} />)
    const like = screen.getByRole('button', { name: '공감 31' })
    expect(like).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(like)
    expect(screen.getByRole('button', { name: '공감 32' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('이미 누른 채로 그려지면 튀지 않고(data-pop="false"), 방금 누르면 튄다', () => {
    render(<Harness initial />)
    const like = screen.getByRole('button')
    expect(like).toHaveAttribute('data-pop', 'false')
    fireEvent.click(like)
    fireEvent.click(like)
    expect(like).not.toHaveAttribute('data-pop')
  })
})

describe('Composer — 댓글 입력 바', () => {
  it('가리지 않을 자리(anchor)를 주지 않으면 처음부터 붙고, 주면 재기 전에는 붙지 않는다', () => {
    const { container, rerender } = render(<Composer label="댓글" sendLabel="등록" onSubmit={() => {}} />)
    expect(container.querySelector('form')).toHaveAttribute('data-docked')
    const anchor = { current: null }
    rerender(<Composer key="b" label="댓글" sendLabel="등록" onSubmit={() => {}} anchor={anchor} />)
    expect(container.querySelector('form')).not.toHaveAttribute('data-docked')
  })


  it('글이 없으면 등록이 잠기고, 보내면 다듬은 글을 넘기고 칸을 비운다', () => {
    const sent: string[] = []
    render(<Composer label="댓글" placeholder="댓글을 남겨 보세요" sendLabel="등록" onSubmit={(text) => sent.push(text)} />)
    const send = screen.getByRole('button', { name: '등록' })
    expect(send).toBeDisabled()
    const input = screen.getByRole('textbox', { name: '댓글' })
    fireEvent.change(input, { target: { value: '  주차는 공영주차장이요 ' } })
    expect(send).toBeEnabled()
    fireEvent.click(send)
    expect(sent).toEqual(['주차는 공영주차장이요'])
    expect(input).toHaveValue('')
  })
})

/* ---------------- CSS ---------------- */

describe('screen-kit-learn.css·community.css — 기존 부품은 다시 정의하지 않고, 새 색 토큰을 더하지 않는다', () => {
  it('바탕·앱·대시보드 부품의 선택자로 시작하는 규칙이 없다', () => {
    for (const css of [learnCss, communityCss]) {
      for (const part of ['.kit-card', '.kit-button', '.kit-chip', '.kit-chart', '.kit-appbar', '.kit-icon-button', '.kit-band', '.kit-actionbar']) {
        const pattern = new RegExp(`(^|[},])\\s*\\${part}[\\s{.:\\[,-]`, 'm')
        expect({ part, found: pattern.test(css) }).toEqual({ part, found: false })
      }
    }
  })

  it('새 색 토큰(--color-*)을 정의하지 않는다 — 강조색·동·빨강은 있는 토큰을 쓴다', () => {
    expect(learnCss).not.toMatch(/--color-[\w-]+\s*:/)
    expect(communityCss).not.toMatch(/--color-[\w-]+\s*:/)
  })

  it('이어서 하기 카드는 강조색 채움 + 면 위 글자색, 포커스 링은 뒤집는다', () => {
    const card = learnCss.match(/\.kit-learn-continue \{[^}]*\}/)?.[0] ?? ''
    expect(card).toMatch(/background: var\(--color-accent/)
    expect(card).toMatch(/--focus-ring-color: var\(--focus-ring-color-inverse/)
  })

  it('연속 기록 불꽃은 동 채움 + 같은 계열 잉크 윤곽', () => {
    const streak = learnCss.match(/\.kit-learn-streak \{[^}]*\}/)?.[0] ?? ''
    expect(streak).toMatch(/--_kit-flame: var\(--kit-learn-flame, var\(--color-reward-bronze,/)
    expect(streak).toMatch(/--_kit-flame-ink: var\(--kit-learn-flame-ink, var\(--color-reward-bronze-ink,/)
    const flame = learnCss.match(/\.kit-learn-streak svg \{[^}]*\}/)?.[0] ?? ''
    expect(flame).toMatch(/fill: var\(--_kit-flame\);\s*stroke: var\(--_kit-flame-ink\);/)
  })

  it('남은 레슨의 상태 원 테는 강한 선 토큰(--color-line-strong)으로 라이트·다크 표면 모두 3:1 이상 — 글자가 아닌 그래픽의 기준', () => {
    const ring = learnCss.match(/\.kit-learn-state::before \{[^}]*\}/)?.[0] ?? ''
    const line = ring.match(/var\(--kit-learn-mark-line, var\(--color-line-strong, (#[0-9a-f]{6})\)\)/)?.[1] ?? ''
    expect(line).not.toBe('')
    expect(contrastExact(line, '#ffffff')).toBeGreaterThanOrEqual(3)
    const tokens = stripComments(readFileSync(resolve(assetsDir, '../../layout-principles/assets/layout-tokens.css'), 'utf8'))
    const darkBlock = tokens.match(/\[data-theme="dark"\] \{[^}]*\}/)?.[0] ?? ''
    const darkLine = darkBlock.match(/--color-line-strong:\s*(#[0-9a-f]{6})/i)?.[1] ?? ''
    const darkSurface = darkBlock.match(/--color-surface:\s*(#[0-9a-f]{6})/i)?.[1] ?? ''
    expect(darkLine).not.toBe('')
    expect(darkSurface).not.toBe('')
    expect(contrastExact(darkLine, darkSurface)).toBeGreaterThanOrEqual(3)
  })

  it('빨강은 내가 누른 공감에만', () => {
    const reds = communityCss.match(/[^{}]*\{[^}]*--color-danger[^}]*\}/g) ?? []
    expect(reds.map((rule) => rule.split('{')[0].trim())).toEqual([".kit-comm-like[aria-pressed='true'] svg"])
  })

  it('움직이는 것(꺾쇠 회전·하트 팝·글쓰기 눌림)은 동작 줄이기에서 끈다', () => {
    expect(learnCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.kit-learn-unit-chevron svg \{\s*transition: none;/)
    const reduce = communityCss.slice(communityCss.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(reduce).toMatch(/\.kit-comm-like\[aria-pressed='true'\]:not\(\[data-pop='false'\]\) svg \{\s*animation: none;/)
    expect(reduce).toMatch(/\.kit-comm-write \{\s*transition: none;/)
  })

  it('입력 바는 붙었을 때만 sticky(반응 막대를 가리지 않게 본문 끝 제자리가 기본), 글쓰기는 목록 끝의 sticky', () => {
    expect(communityCss).toMatch(/\.kit-comm-composer \{[^}]*position: relative;/)
    expect(communityCss).toMatch(/\.kit-comm-composer\[data-docked\] \{\s*position: sticky;/)
    expect(communityCss).toMatch(/\.kit-comm-write \{[^}]*position: sticky;/)
  })
})

/* ---------------- 굵기·구역 — 실제 앱과 나란히 재서 고친 꼴(승인된 초안, 2026-12-24) ---------------- */

/** 선택자가 정확히 같은 첫 규칙의 본문 — 미디어·컨테이너 쿼리 안의 같은 선택자보다 바깥 규칙이 먼저 온다 */
const ruleOf = ({ css, selector }: { css: string; selector: string }) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return css.match(new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`))?.[1] ?? ''
}
const weightOf = ({ css, selector }: { css: string; selector: string }) => ruleOf({ css, selector }).match(/font-weight: var\(--weight-[a-z]+, (\d+)\)/)?.[1] ?? '400'

describe('학습·커뮤니티의 굵기 단계 — 400·500·600만', () => {
  it('700·800을 쓰지 않는다', () => {
    for (const css of [learnCss, communityCss]) {
      expect(css).not.toMatch(/--weight-(bold|extrabold)/)
      expect(css).not.toMatch(/font-weight:\s*(7|8|9)00/)
    }
  })

  it('제목·핵심 숫자·고른 것·주 버튼은 600', () => {
    for (const selector of ['.kit-learn-streak-days', '.kit-learn-ring-done', '.kit-learn-goal-title', '.kit-learn-lesson-title', '.kit-learn-unit-name', '.kit-learn-progress-value', '.kit-learn-day[data-today]', ".kit-learn-lesson[data-state='now'] .kit-learn-lesson-name"]) {
      expect({ selector, weight: weightOf({ css: learnCss, selector }) }).toEqual({ selector, weight: '600' })
    }
    for (const selector of ['.kit-comm-title', '.kit-comm-comments-title', '.kit-comm-write', '.kit-comm-send', '.kit-comm-rank', ".kit-comm-like[aria-pressed='true']"]) {
      expect({ selector, weight: weightOf({ css: communityCss, selector }) }).toEqual({ selector, weight: '600' })
    }
  })

  it('행 이름은 400~500 — 목록의 글 제목은 16/500, 인기 글 제목은 400', () => {
    expect(weightOf({ css: learnCss, selector: '.kit-learn-course-name' })).toBe('500')
    expect(weightOf({ css: learnCss, selector: '.kit-learn-lesson-name' })).toBe('400')
    expect(weightOf({ css: communityCss, selector: '.kit-comm-post-title' })).toBe('500')
    expect(ruleOf({ css: communityCss, selector: '.kit-comm-post-title' })).toMatch(/font-size: var\(--text-body, 16px\)/)
    expect(weightOf({ css: communityCss, selector: '.kit-comm-popular-title' })).toBe('400')
    expect(weightOf({ css: communityCss, selector: '.kit-comm-name' })).toBe('500')
    expect(weightOf({ css: communityCss, selector: '.kit-comm-comment-name' })).toBe('500')
  })

  it('보조 줄·설명·개수는 400', () => {
    for (const selector of ['.kit-learn-ring-goal', '.kit-learn-goal-sub', '.kit-learn-continue-meta', '.kit-learn-week-note', '.kit-learn-course-sub', '.kit-learn-term-meaning', '.kit-learn-legend', '.kit-learn-unit-meta', '.kit-learn-lesson-time', '.kit-learn-lesson-no']) {
      expect(ruleOf({ css: learnCss, selector })).not.toBe('')
      expect({ selector, weight: weightOf({ css: learnCss, selector }) }).toEqual({ selector, weight: '400' })
    }
    for (const selector of ['.kit-comm-category', '.kit-comm-excerpt', '.kit-comm-post-foot', '.kit-comm-count', '.kit-comm-who-meta', '.kit-comm-comment-meta', '.kit-comm-comment-body', '.kit-comm-reaction-text']) {
      expect(ruleOf({ css: communityCss, selector })).not.toBe('')
      expect({ selector, weight: weightOf({ css: communityCss, selector }) }).toEqual({ selector, weight: '400' })
    }
  })

  it('tabular-nums는 오른쪽 정렬 열(레슨 시간)과 제자리에서 바뀌는 수(공감 버튼)에만 — 제목·날짜·문장 속 숫자는 자간이 벌어져 보인다', () => {
    const users = (css: string) => [...css.matchAll(/([^{}]+)\{[^}]*tabular-nums[^}]*\}/g)].map((match) => match[1].trim())
    expect(users(learnCss)).toEqual(['.kit-learn-lesson-time'])
    expect(users(communityCss)).toEqual(['.kit-comm-like'])
  })

  it('목록 사진·썸네일의 모서리는 기본 6(--radius-media), 작은 사진은 12까지', () => {
    expect(ruleOf({ css: learnCss, selector: '.kit-learn-course-cover' })).toMatch(/border-radius: min\(var\(--radius-media, var\(--radius-tag, 6px\)\), 12px\)/)
    expect(ruleOf({ css: communityCss, selector: '.kit-comm-thumb img' })).toMatch(/border-radius: min\(var\(--radius-media, var\(--radius-tag, 6px\)\), 12px\)/)
    expect(ruleOf({ css: communityCss, selector: '.kit-comm-photo img' })).toMatch(/border-radius: var\(--radius-media, var\(--radius-tag, 6px\)\)/)
  })
})

describe('학습 홈의 구역 — 폭 가득한 흰 구역 + 8 띠', () => {
  it('머리 아래에 띠를 두지 않고, 오늘 목표와 이어서 하기가 한 흰 구역이다', () => {
    expect(ruleOf({ css: learnCss, selector: '.kit-learn-lead' })).toMatch(/background: var\(--color-surface/)
    expect(learnCss).toMatch(/\.kit-learn-board:has\(\.kit-learn-lead\) \.kit-learn-today \{\s*--kit-card-gap: 0px;/)
    expect(learnCss).not.toMatch(/\.kit-learn > \.kit-appbar \{\s*order: 0;\s*margin-block-end/)
  })

  it('오늘 목표는 kit-learn-today 흰 구역이다', () => {
    render(<TodayGoal done={12} goal={20} doneText="12분" goalText="/ 20분" ringLabel="링" title="8분 더" label="오늘 목표" />)
    expect(screen.getByRole('region', { name: '오늘 목표' })).toHaveClass('kit-card', 'kit-learn-today')
  })
})
