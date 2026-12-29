import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRef, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { BoardFoot, DeskActions, DeskDeck, DeskFacts, DeskFrame, DeskLine, DeskNow, DeskStack, DeskSums, DeskWork, Kbd, SideForm, UndoButton, useFollow, useHotkeys, usePressGate, useUndo } from '@skills/screen-kit/assets/ScreenKitDeskFrame'
import { LanesBoard, StagesBoard, TicketsBoard } from '@skills/screen-kit/assets/ScreenKitDeskBoard'
import type { LaneItem, TicketsHandle } from '@skills/screen-kit/assets/ScreenKitDeskBoard'
import { CaseBoard, CaseSpread, QueueBoard, QueueHead, ReplyBox, Talk } from '@skills/screen-kit/assets/ScreenKitDeskBoardList'
import { RouteBoard, RouteLate, SeatsBoard, SpanBar, SpanBoard, SpanDays, SpanGroup } from '@skills/screen-kit/assets/ScreenKitDeskBoardMap'
import { dayMarks, minutesOf } from '@skills/screen-kit/assets/deskBoard'
import { DeskCheck, DeskPanel, DeskTableHead } from '@skills/screen-kit/assets/ScreenKitDesk'
import { LoadWeek, Tally, WhenAxis } from '@skills/screen-kit/assets/ScreenKitDeskTable'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const FILES = ['screen-kit-desk-frame.css', 'screen-kit-desk-work.css', 'screen-kit-desk-work-look.css', 'screen-kit-desk-board.css', 'screen-kit-desk-board-list.css', 'screen-kit-desk-board-map.css']
const read = (file: string) => readFileSync(resolve(assetsDir, file), 'utf8')
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/* ---------------- CSS ---------------- */

describe('판 부품의 CSS', () => {
  const all = FILES.map((file) => bare(read(file))).join('\n')

  it.each(FILES)('%s는 46,080바이트 이하이고 화면 폭을 묻지 않는다', (file) => {
    expect(Buffer.byteLength(read(file))).toBeLessThanOrEqual(46_080)
    const css = bare(read(file))
    expect(css).not.toMatch(/@media[^{]*(width|height)/)
    expect(css).not.toMatch(/\d(vw|svw|dvw)\b/)
    if (/\b(transition|animation):/.test(css)) expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('래퍼가 자기 CSS를 차례대로 부른다 — 틀 다음에 판', () => {
    const calls = (file: string) => [...read(file).matchAll(/^import '\.\/([\w-]+\.css)'/gm)].map((found) => found[1])
    expect(calls('ScreenKitDeskFrame.tsx')).toEqual(['screen-kit.css', 'screen-kit-app.css', 'screen-kit-desk.css', 'screen-kit-desk-frame.css', 'screen-kit-desk-work.css', 'screen-kit-desk-work-look.css'])
    for (const [file, own] of [['ScreenKitDeskBoard.tsx', []], ['ScreenKitDeskBoardList.tsx', ['screen-kit-desk-board-list.css']], ['ScreenKitDeskBoardMap.tsx', ['screen-kit-desk-board-map.css']]] as const) {
      expect(calls(file)).toEqual(['screen-kit-desk-board.css', ...own])
      // 틀을 먼저 부른다 — 판의 규칙이 버튼과 메뉴 규칙 뒤에 쌓인다
      expect(read(file).indexOf("from './ScreenKitDeskFrame'")).toBeLessThan(read(file).indexOf("import './screen-kit-desk-board.css'"))
    }
  })

  it('판 여덟 꼴과 바깥 틀 일곱 가지가 있다', () => {
    for (const layout of ['lanes', 'stages', 'tickets', 'queue', 'case', 'seats', 'span', 'route']) expect(all).toContain(`[data-layout='${layout}']`)
    for (const frame of ['side', 'top', 'rail', 'spine', 'panel', 'dock', 'dark-top']) expect(`${all}${frame === 'top' ? `[data-frame='top']` : ''}`).toContain(`[data-frame='${frame}']`)
  })

  it('지금 선은 막대 위를 지나는 1px 한 줄이다 — 막대마다 제 안에 따로 그리면 칸 사이에서 토막 난다', () => {
    expect(all).toMatch(/\.kit-desk-board\[data-now\] \.kit-lane-track::after \{[^}]*z-index: 1[^}]*--kit-desk-board-now[^}]*border-block-start: 1px solid var\(--color-text/)
    expect(all).not.toMatch(/\.kit-lane-item::before/)
    expect(all).not.toMatch(/\.kit-lanes-rules::after/)
  })

  it('지금 선이 지나는 막대의 글은 선에 닿지 않는다 — 세로판은 선 아래로 내리고, 가로판은 넓은 쪽에 세운다', () => {
    expect(all).toMatch(/\.kit-lane-item\[data-through\] > \.kit-lane-in \{[^}]*--kit-now[^}]*6px/)
    expect(all).toMatch(/\[data-axis='rows'\] \.kit-lane-item\[data-through='after'\] > \.kit-lane-in \{[^}]*padding-inline-start/)
    expect(all).toMatch(/\[data-axis='rows'\] \.kit-lane-item\[data-through='before'\] > \.kit-lane-in \{[^}]*max-inline-size/)
  })

  it('위 메뉴의 두 글자 항목도 누르는 폭이 24를 넘는다 — 보이는 자리는 그대로', () => {
    expect(all).toMatch(/\.kit-desk-frame-bar \.kit-desk-nav-item::before \{[^}]*inset-inline: -8px/)
  })

  it('어두운 띠의 회차는 폭이 모자라면 아래 줄의 글부터 줄인다 — 마지막 회차가 시각 옆에서 글자째 잘리지 않는다', () => {
    const wide = all.slice(all.indexOf('.kit-desk-frame-passes {', all.indexOf('.kit-desk-frame-passes {') + 1))
    expect(wide).toMatch(/\.kit-desk-frame-pass:has\(> small\) \{[^}]*flex: 0 1 auto[^}]*min-inline-size: 104px/)
    expect(all).toMatch(/\.kit-desk-frame-pass > small \{[^}]*text-overflow: ellipsis/)
  })

  it('좁은 화면의 되돌리기는 제목 줄 오른쪽에 선다 — 거르기 칩 아래로 내려가 빈 줄을 만들지 않는다', () => {
    const narrow = all.slice(all.indexOf('@container kit (width < 1024px)'))
    expect(narrow).toMatch(/\.kit-work-tools > \.kit-chips \{[^}]*order: 1/)
  })

  it('빨강은 한 줄에 하나 — 넘긴 줄의 아래 글은 물들이지 않고, 빨간 테두리는 가장 오래된 카드 하나다', () => {
    expect(all).not.toMatch(/\[data-over\] \.kit-queue-wait small/)
    expect(all).toMatch(/\.kit-stage-card\[data-over='oldest'\] \{\s*border-color: var\(--color-danger/)
    expect(all).not.toMatch(/\.kit-stage-card\[data-over\] \{/)
  })

  it('늦는 곳은 고른 경로와 상관없이 빨강이다', () => {
    expect(all).toMatch(/\.kit-route-pin\[data-quiet\]\[data-late\] \{[^}]*--color-danger/)
    expect(all).toMatch(/\.kit-route-tick\[data-late\]:not\(\[data-state='done'\]\) \{[^}]*--color-danger/)
  })

  it('대시보드의 판(.kit-board)과 이름이 겹치지 않는다', () => {
    expect(all).not.toMatch(/\.kit-board[^-\w]/)
    const others = ['screen-kit.css', 'screen-kit-app.css', 'screen-kit-desk.css', 'screen-kit-dashboard.css'].map((file) => bare(read(file))).join('\n')
    const names = (css: string) => new Set([...css.matchAll(/\.(kit-[\w-]+)/g)].map((found) => found[1]))
    const mine = names(all)
    for (const taken of ['kit-desk-board', 'kit-desk-frame', 'kit-work-side', 'kit-lane-item', 'kit-stage-card', 'kit-ticket', 'kit-queue-row', 'kit-seat', 'kit-span-bar', 'kit-route-pin']) {
      expect(mine.has(taken)).toBe(true)
      expect(names(others).has(taken)).toBe(false)
    }
  })

  it('움직이는 것은 자리와 투명도뿐이다', () => {
    for (const [, body] of all.matchAll(/@keyframes [\w-]+ \{([\s\S]*?\n)\}/g)) {
      const props = [...body.matchAll(/^\s{4}([\w-]+):/gm)].map((found) => found[1])
      expect(props.filter((prop) => !['opacity', 'transform'].includes(prop))).toEqual([])
    }
  })
})

/* ---------------- 되돌리기·두 번 누름·단축키 ---------------- */

type Job = { id: string; done: boolean }
const Shop = () => {
  const shop = useUndo<Job[]>([{ id: 'a', done: false }, { id: 'b', done: false }])
  const press = usePressGate()
  const [note, setNote] = useState('')
  const [text, setText] = useState('')
  const first = shop.state.find((job) => !job.done)
  const finish = () => first && press(() => shop.act(`${first.id} 끝내기`, (jobs) => jobs.map((job) => (job.id === first.id ? { ...job, done: true } : job)), first.id))
  const undo = () => {
    const back = shop.undo()
    if (back) setNote(`${back.label} ${back.id}`)
  }
  useHotkeys({ Enter: finish, 'Ctrl+Z': undo })
  return (
    <>
      <p data-testid="left">{shop.state.filter((job) => !job.done).length}</p>
      <p data-testid="note">{note}</p>
      <button type="button" onClick={finish}>
        끝내기<Kbd>Enter</Kbd>
      </button>
      <button type="button">다른 버튼</button>
      <input aria-label="찾기" value={text} onChange={(event) => setText(event.target.value)} />
      <UndoButton onUndo={undo} count={shop.count} last={shop.last} />
    </>
  )
}

describe('useUndo · usePressGate · useHotkeys', () => {
  let clock = 0
  beforeEach(() => {
    clock = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
  })
  afterEach(() => vi.restoreAllMocks())
  const left = () => screen.getByTestId('left').textContent

  it('화면을 열자마자 Enter를 듣고, 400ms 안의 두 번째 누름은 다음 것을 처리하지 않는다', () => {
    render(<Shop />)
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' })
    expect(left()).toBe('1')
    clock += 120
    fireEvent.click(screen.getByRole('button', { name: '끝내기' }))
    expect(left()).toBe('1')
    clock += 400
    fireEvent.click(screen.getByRole('button', { name: '끝내기' }))
    expect(left()).toBe('0')
  })

  it('Ctrl+Z는 되돌린 일의 이름과 그 줄의 id를 돌려준다', () => {
    render(<Shop />)
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' })
    expect(screen.getByRole('button', { name: '되돌리기 a 끝내기' })).toHaveAttribute('aria-disabled', 'false')
    fireEvent.keyDown(document.body, { key: 'z', code: 'KeyZ', ctrlKey: true })
    expect(left()).toBe('2')
    expect(screen.getByTestId('note')).toHaveTextContent('a 끝내기 a')
    expect(screen.getByRole('button', { name: '되돌리기' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('글자 칸·다른 버튼 위의 Enter와 누르고 있는 Enter는 처리하지 않는다', () => {
    render(<Shop />)
    fireEvent.keyDown(screen.getByRole('textbox', { name: '찾기' }), { key: 'Enter', code: 'Enter' })
    fireEvent.keyDown(screen.getByRole('button', { name: '다른 버튼' }), { key: 'Enter', code: 'Enter' })
    fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter', repeat: true })
    expect(left()).toBe('2')
  })
})

/* ---------------- 부속의 꼴 ---------------- */

describe('부속의 꼴(data-suta-desk)', () => {
  const look = bare(read('screen-kit-desk-work-look.css'))
  const part = look.slice(look.indexOf("[data-suta-desk='edge'] {"))

  it('속성이 없거나 face면 아무것도 바꾸지 않는다 — 모든 규칙이 속성에 걸려 있다', () => {
    const rules = [...part.matchAll(/([^{}]+)\{[^{}]*:[^{}]*\}/g)].map((found) => found[1].trim()).filter((one) => !one.startsWith('@'))
    expect(rules.length).toBeGreaterThan(30)
    for (const one of rules) expect(one).toMatch(/\[data-suta-desk/)
    expect(part).not.toMatch(/\[data-suta-desk='face'\][^)\]]*\{/)
  })

  it('세 꼴이 메뉴·줄·찾기·쇠·되돌리기·처리·지금 시각을 모두 정한다', () => {
    for (const id of ['edge', 'ring', 'tab']) {
      const own = [...part.matchAll(new RegExp(`[^{}]*\\[data-suta-desk='${id}'\\][^{}]*\\{`, 'g'))].map((found) => found[0]).join('\n')
      for (const name of ['kit-desk-nav-item', 'kit-key', 'kit-undo', 'kit-act-m', 'kit-lanes-axis']) expect(own, `${id} ${name}`).toContain(name)
      expect(part).toMatch(new RegExp(`\\[data-suta-desk='${id}'\\] \\{[^}]*--_pick`))
    }
  })

  it('뜻이 있는 색은 건드리지 않는다 — 채운 강조색과 빨강을 새로 칠하지 않는다', () => {
    expect(part).not.toMatch(/background(-color)?: var\(--color-(accent|danger)/)
    expect(part).not.toMatch(/--color-danger/)
  })
})

/* ---------------- 바깥 틀 ---------------- */

const nav = [{ label: '오늘', current: true, count: 3 }, { label: '예약', count: 0 }]
type FrameKind = 'side' | 'top' | 'rail' | 'spine' | 'panel' | 'dock' | 'dark-top'
const frame = (kind: FrameKind, extra = {}) => (
  <DeskFrame kind={kind} brand="모루 정비소" nav={nav} keys={[['Enter', '올리기']]} user={{ seat: '접수대', name: '노은결' }} settings={{ label: '설정', icon: '*' }} menu={{ label: '메뉴 열기', icon: '=' }} clock={{ time: '10:14' }} {...extra}>
    <DeskWork title="리프트" count="19대" now={<DeskNow label="2번이 비었어요" title="64도 3958" />}>
      판
    </DeskWork>
  </DeskFrame>
)

describe('DeskFrame', () => {
  it.each(['side', 'top', 'rail', 'spine', 'panel', 'dock', 'dark-top'] as const)('%s — 메뉴·쓰는 사람·설정·본문이 있고 지금 메뉴를 알린다', (kind) => {
    const { container } = render(frame(kind))
    expect(container.querySelector('.kit-desk-frame')).toHaveAttribute('data-frame', kind)
    const menu = screen.getByRole('navigation', { name: '메뉴' })
    expect(menu.querySelector('[aria-current="page"]')).toHaveTextContent('오늘')
    expect(screen.getByRole('main')).toHaveTextContent('판')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('리프트 19대')
    // jsdom은 컨테이너 쿼리를 읽지 않아 늘 좁은 화면이다 — 접힌 메뉴 안의 버튼은 역할로 찾히지 않는다
    expect(container.querySelector('button[title="설정"], button[aria-label="설정"]')).not.toBeNull()
    expect(screen.getAllByText('노은결').length).toBeGreaterThan(0)
  })

  it.each([['side', false], ['rail', false], ['spine', false], ['panel', false], ['dock', false], ['top', true], ['dark-top', true]] as const)('%s — 사람과 설정의 자리는 틀이 정한다(위 줄 끝 또는 메뉴 바닥)', (kind, inBar) => {
    const { container } = render(frame(kind))
    expect(container.querySelector('.kit-desk-frame-bar > .kit-desk-frame-user') !== null).toBe(inBar)
    expect(container.querySelector('.kit-desk-frame-self .kit-desk-frame-user')).not.toBeNull()
  })

  it('?를 누르면 단축키 목록이 뜨고, Esc가 닫으며 연 버튼으로 초점을 돌려준다', () => {
    render(frame('top'))
    expect(screen.queryByRole('group', { name: '단축키' })).toBeNull()
    fireEvent.keyDown(document.body, { key: '?', code: 'Slash', shiftKey: true })
    expect(screen.getByRole('group', { name: '단축키' })).toHaveTextContent('Enter올리기')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByRole('group', { name: '단축키' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '단축키', hidden: true }))
    expect(screen.getByRole('group', { name: '단축키' })).toBeInTheDocument()
  })

  it('메뉴가 이미 말한 이름은 도구 줄에서 되풀이하지 않는다 — 제목은 남고 보이지만 않는다', () => {
    const page = (title: string) => (
      <DeskFrame kind="side" brand="모루" nav={nav} user={{ seat: '접수대', name: '노은결' }} settings={{ label: '설정', icon: '*' }} menu={{ label: '메뉴 열기', icon: '=' }}>
        <DeskWork title={title}>판</DeskWork>
      </DeskFrame>
    )
    const { rerender } = render(page('오늘'))
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('data-told')
    rerender(page('리프트'))
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveAttribute('data-told')
  })

  it('메뉴 버튼이 열고, Esc가 닫으며 초점을 돌려준다', () => {
    const { container } = render(frame('rail'))
    const button = screen.getByRole('button', { name: '메뉴 열기' })
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(container.querySelector('[data-nav-open]')).not.toBeNull()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(button)
  })

  it('spine — 위 줄이 없어 찾기는 도구 줄에, 시각은 띠 바닥에 선다. 도구 줄을 숨긴 화면도 찾기가 있으면 줄을 그린다', () => {
    const search = { lead: <button type="button">차 찾기</button>, clock: { date: '10월 20일 화요일', time: '10:14' } }
    const { container, unmount } = render(frame('spine', search))
    const tools = container.querySelector('.kit-work-tools')
    expect(tools?.querySelector('.kit-desk-frame-lead')).toHaveTextContent('차 찾기')
    expect(container.querySelector('.kit-desk-frame-bar .kit-desk-frame-lead')).toBeNull()
    expect(screen.getAllByRole('button', { name: '차 찾기' })).toHaveLength(1)
    expect(container.querySelector('.kit-desk-frame-self > .kit-desk-frame-when')).toHaveTextContent('10월 20일 화요일 10:14')
    unmount()
    const bare = render(
      <DeskFrame kind="spine" brand="모루" nav={nav} user={{ seat: '접수대', name: '노은결' }} settings={{ label: '설정', icon: '*' }} menu={{ label: '메뉴 열기', icon: '=' }} {...search}>
        <DeskWork title="리프트" bare>판</DeskWork>
      </DeskFrame>,
    )
    expect(bare.container.querySelector('.kit-work-tools > .kit-desk-frame-lead')).not.toBeNull()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it.each(['top', 'rail', 'panel', 'dock'] as const)('%s — 찾기는 머리에 남는다', (kind) => {
    const { container } = render(frame(kind, { lead: <button type="button">차 찾기</button> }))
    expect(container.querySelector('.kit-desk-frame-bar > .kit-desk-frame-lead')).toHaveTextContent('차 찾기')
    expect(container.querySelector('.kit-work-tools > .kit-desk-frame-lead')).toBeNull()
  })

  it.each(['rail', 'spine'] as const)('%s — 아이콘 메뉴는 0건을 적지 않는다', (kind) => {
    const { container } = render(frame(kind))
    expect([...container.querySelectorAll('.kit-desk-nav-count')].map((one) => one.textContent)).toEqual(['3'])
  })
})

describe('DeskActions · DeskLine', () => {
  it('결과가 없으면 쇠 안내, 처리하면 같은 줄에 결과를 낭독한다', () => {
    const { rerender } = render(<DeskActions main={<button type="button">넣기</button>} hint="빈 때를 눌러요" result={null} />)
    expect(screen.getByRole('status')).toHaveTextContent('빈 때를 눌러요')
    rerender(<DeskActions main={<button type="button">넣기</button>} hint="빈 때를 눌러요" result="2번에 넣었어요" />)
    expect(screen.getByRole('status')).toHaveTextContent('2번에 넣었어요')
  })

  it('아래 띠도 처리 버튼 아래 한 줄이 늘 자리를 잡고, 처리하면 그 줄에 결과를 낭독한다', () => {
    const deck = (result: string | null) => (
      <DeskDeck name="31 보리" facts={[{ label: '몸무게', value: '9.8kg' }]} hint="카드에서 Shift+← →로도 옮겨요" result={result}>
        <button type="button">진찰로 보내기</button>
      </DeskDeck>
    )
    const { rerender } = render(deck(null))
    expect(screen.getByRole('status')).toHaveTextContent('카드에서 Shift+← →로도 옮겨요')
    rerender(deck('31 보리를 진찰로 보냈어요'))
    expect(screen.getByRole('status')).toHaveTextContent('31 보리를 진찰로 보냈어요')
    expect(screen.getByRole('button', { name: '진찰로 보내기' }).parentElement).toHaveClass('kit-deck-acts')
  })

  it('띠의 칸은 폭이 정해져 있고, 값이 없어도 칸이 남는다', () => {
    const { container } = render(
      <DeskDeck name="고른 동물이 없어요" facts={[{ label: '온 까닭', value: undefined, width: 200 }, { label: '알아 둘 것', value: '' }]}>
        <button type="button">보내기</button>
      </DeskDeck>,
    )
    expect((container.querySelector('.kit-work-deck') as HTMLElement).style.getPropertyValue('--kit-deck-cols')).toBe('minmax(0, 200px) minmax(9em, 1fr)')
    expect(container.querySelectorAll('.kit-deck-facts > [data-none]')).toHaveLength(2)
  })

  it('결과는 5초 뒤에 물러나고 그 자리에 안내가 돌아온다', () => {
    vi.useFakeTimers()
    try {
      const line = (result: string | null) => <DeskActions main={<button type="button">넣기</button>} hint="11:30에 나가요" result={result} />
      const { rerender } = render(line('4471을 넣었어요'))
      act(() => void vi.advanceTimersByTime(4900))
      expect(screen.getByRole('status')).toHaveTextContent('4471을 넣었어요')
      act(() => void vi.advanceTimersByTime(200))
      expect(screen.getByRole('status')).toHaveTextContent('11:30에 나가요')
      rerender(line('4468을 넣었어요'))
      expect(screen.getByRole('status')).toHaveTextContent('4468을 넣었어요')
    } finally {
      vi.useRealTimers()
    }
  })

  it('건마다 길이가 다른 값은 줄 수를 정해 두어 아래 버튼이 움직이지 않는다', () => {
    render(<DeskFacts items={[['맡긴 일', '엔진오일'], ['언제', '아무 때나', 2]]} />)
    const values = screen.getAllByRole('definition')
    expect(values[0]).not.toHaveAttribute('data-lines')
    expect(values[1].style.getPropertyValue('--kit-lines')).toBe('2')
  })

  it('확인 줄은 확인할 것이 없는 건에도 글로 남아 버튼 자리를 지킨다', () => {
    const acts = (confirm: ReactNode) => <DeskActions confirm={confirm} main={<button type="button">넣기</button>} />
    const { container, rerender } = render(acts(<><DeskCheck checked={false} onChange={() => {}} />깎은 까닭을 읽었어요</>))
    expect(screen.getByRole('checkbox', { name: '깎은 까닭을 읽었어요' })).toBeInTheDocument()
    rerender(acts('깎은 항목이 없어요.'))
    expect(container.querySelector('p.kit-act-confirm')).toHaveTextContent('깎은 항목이 없어요.')
  })

  it('이름과 까닭은 한 덩어리로 자리를 잡는다 — 까닭의 줄 수가 달라도 버튼이 같은 자리에 선다', () => {
    const { container } = render(<DeskActions name="서민철" under="010-0000-0000" why="환불을 열어 달라고 했어요" main={<button type="button">열어 주기</button>} />)
    const head = container.querySelector('.kit-act-head') as HTMLElement
    expect(head).toHaveTextContent('서민철010-0000-0000환불을 열어 달라고 했어요')
    expect(head.contains(screen.getByRole('button'))).toBe(false)
  })

  it('바닥 줄 견본은 판에 그린 것과 같은 이름을 쓴다', () => {
    const { container } = render(<BoardFoot legend={[{ mark: 'want', label: '넣을 자리' }, { mark: 'mine', label: '지금 자리' }]} />)
    expect([...container.querySelectorAll('.kit-desk-mark')].map((one) => one.getAttribute('data-mark'))).toEqual(['want', 'mine'])
  })

  it('고를 수 있는 줄만 버튼이고 지금 줄을 알린다', () => {
    render(
      <ul>
        <DeskLine id="a" anchor="16수 7730" name="타이어" current onSelect={() => {}} />
        <DeskLine anchor="07머 2291" name="차민호" />
      </ul>,
    )
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'true')
  })
})

/* ---------------- lanes ---------------- */

const at = minutesOf
const items: LaneItem[] = [
  { id: 'a', lane: '1', start: at('09:00'), end: at('10:30'), state: 'now', code: '52가 1834', what: '앞 브레이크' },
  { id: 'b', lane: '1', start: at('11:00'), end: at('12:00'), state: 'booked', code: '08무 5571', what: '타이어', movable: true },
  { id: 'c', lane: '2', start: at('09:00'), end: at('10:00'), state: 'late', code: '29오 8815', what: '미션오일', late: '14분 넘김' },
  { id: 'd', lane: '2', start: at('13:00'), end: at('14:00'), state: 'shut', what: '장비 점검' },
]
const lanes = [{ id: '1', no: '1', name: '2주식' }, { id: '2', no: '2', name: '4주식' }]

describe('LanesBoard', () => {
  const board = (extra = {}) => <LanesBoard label="리프트 시간표" lanes={lanes} items={items} from={at('09:00')} to={at('19:00')} now={at('10:14')} onPick={() => {}} {...extra} />

  it('줄 머리의 이름과 남은 때는 띄어 읽힌다 — "홀 3"과 "4분 지남"이 붙으면 34분이 된다', () => {
    render(<LanesBoard label="주문" axis="rows" from={0} to={60} marks={[]} lanes={[{ id: 'a', no: 27, name: '홀 3', until: '4분 지남' }]} items={[]} />)
    expect(screen.getByText('4분 지남').parentElement?.textContent).toBe('27 홀 3 4분 지남')
  })

  it('막대의 이름에 보이는 글자가 차례대로 들고, 색으로만 보이던 상태가 붙는다', () => {
    render(board())
    expect(screen.getByRole('button', { name: '52가 1834 앞 브레이크 09:00–10:30 안에 있음' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '29오 8815 14분 넘김 09:00–10:00 미션오일' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /장비 점검/ })).toBeNull()
  })

  it('Shift+화살표로 옮기고, 겹치는 자리와 지난 때에는 옮기지 않고 까닭을 준다', () => {
    const onMove = vi.fn()
    const onBlocked = vi.fn()
    render(board({ onMove, onBlocked }))
    const bar = screen.getByRole('button', { name: /08무 5571/ })
    expect(bar).toHaveAttribute('data-movable', 'true')
    fireEvent.keyDown(bar, { key: 'ArrowDown', shiftKey: true })
    expect(onMove).toHaveBeenCalledWith({ id: 'b', lane: '1', start: at('11:15') })
    fireEvent.keyDown(bar, { key: 'ArrowRight', shiftKey: true })
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b', lane: '2' }))
    expect(screen.getByRole('button', { name: /52가 1834/ })).not.toHaveAttribute('data-movable')
  })

  it('들어가는 빈 때만 누를 수 있다', () => {
    const onPlace = vi.fn()
    render(board({ gaps: { least: 30, need: 60, text: (minutes: number) => `${minutes}분 비어요`, placeText: () => '여기에 넣기', onPlace } }))
    fireEvent.click(screen.getByRole('button', { name: '1 여기에 넣기, 420분 비어요' }))
    expect(onPlace).toHaveBeenCalledWith({ lane: '1', start: at('12:00') })
    // 60분이 필요한데 30분만 빈 때는 버튼이 아니다
    expect(screen.queryByRole('button', { name: /30분 비어요$/ })).toBeNull()
  })

  it('빈 때는 줄마다 하나, 판에 여섯까지만 말한다 — 모두 적으면 막대가 묻힌다', () => {
    const many = Array.from({ length: 8 }, (_, index) => ({ id: String(index + 1), no: String(index + 1) }))
    render(board({ lanes: many, items: [], gaps: { least: 30, need: 60, text: (minutes: number) => `${minutes}분 비어요`, onPlace: () => {} } }))
    expect(screen.getAllByText(/분 비어요$/)).toHaveLength(6)
    expect(screen.getAllByRole('button', { name: /분 비어요$/ })).toHaveLength(8)
  })

  it('넘긴 일은 지금 선까지 자라고, 약속을 넘긴 만큼만 빗금이다', () => {
    const { container } = render(board())
    const late = container.querySelector<HTMLElement>('.kit-lane-item[data-state="late"]')!
    // 09:00에 시작해 10:00에 끝날 일 — 지금 10:14까지
    expect(Number(late.style.getPropertyValue('--kit-size'))).toBeCloseTo(74 / 600, 3)
    const over = container.querySelectorAll<HTMLElement>('.kit-lane-over')
    expect(over).toHaveLength(1)
    expect(Number(over[0].style.getPropertyValue('--kit-due'))).toBeCloseTo(60 / 74, 2)
  })

  it('지금 선이 지나는 막대만 어디를 지나는지 안다 — 끝난 것·앞날의 것·지금까지 자란 늦은 것은 아니다', () => {
    const { container, rerender } = render(board())
    const through = () => [...container.querySelectorAll<HTMLElement>('.kit-lane-item[data-through]')].map((bar) => [bar.dataset.id, bar.dataset.through, Number(bar.style.getPropertyValue('--kit-now')).toFixed(3)])
    // 09:00–10:30을 10:14가 지난다
    expect(through()).toEqual([['a', '', (74 / 90).toFixed(3)]])
    rerender(board({ axis: 'rows' }))
    expect(through()).toEqual([['a', 'before', (74 / 90).toFixed(3)]])
    expect(container.querySelector('.kit-desk-board')).toHaveAttribute('data-now')
    rerender(board({ now: undefined }))
    expect(through()).toEqual([])
    expect(container.querySelector('.kit-desk-board')).not.toHaveAttribute('data-now')
  })

  it('막대 안의 처리는 막대 버튼 밖에 서고, 누른 뒤 400ms는 막대도 빈 때도 고르지 않는다', () => {
    let clock = 1000
    const spy = vi.spyOn(performance, 'now').mockImplementation(() => clock)
    const onPick = vi.fn()
    const onAct = vi.fn()
    const onPlace = vi.fn()
    const { container } = render(board({ onPick, items: [{ ...items[0], acts: <button type="button" onClick={onAct}>방 비우기</button> }], gaps: { least: 30, need: 60, text: () => '빔', placeText: () => '여기에 넣기', onPlace } }))
    const act = screen.getByRole('button', { name: '방 비우기' })
    expect(act.closest('.kit-lane-item')).toBeNull()
    expect(act.closest('.kit-lane-acts')).not.toBeNull()
    fireEvent.click(act)
    expect(onAct).toHaveBeenCalledTimes(1)
    clock += 200
    fireEvent.click(container.querySelector('.kit-lane-item')!)
    fireEvent.click(screen.getAllByRole('button', { name: /여기에 넣기/ })[0])
    expect(onPick).not.toHaveBeenCalled()
    expect(onPlace).not.toHaveBeenCalled()
    clock += 300
    fireEvent.click(container.querySelector('.kit-lane-item')!)
    expect(onPick).toHaveBeenCalledWith(items[0].id)
    spy.mockRestore()
  })

  it('폰에서는 가로판을 줄 목록으로 바꿀 수 있다 — 번호·자리, 하는 일, 남은 때가 한 줄이고 누르면 고른다', () => {
    const onPick = vi.fn()
    const { container } = render(<LanesBoard label="주문" axis="rows" narrowList from={0} to={60} marks={[]} picked="a" onPick={onPick} lanes={[{ id: '1', no: 27, name: '홀 3', until: '4분 지남' }]} items={[{ id: 'a', lane: '1', start: 0, end: 20, state: 'now', what: '손만두 1' }]} />)
    const row = container.querySelector('.kit-lanes-list button')!
    expect(row.textContent).toBe('27 홀 3 손만두 1 4분 지남')
    expect(row).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(row)
    expect(onPick).toHaveBeenCalledWith('a')
    expect(bare(read('screen-kit-desk-work.css'))).toMatch(/@container kit \(width < 600px\) \{[\s\S]*?\[data-narrow-list\] > \.kit-lanes,[^{}]*\{\s*display: none/)
  })

  it('좁은 화면의 첫 자원은 넣을 자리가 있는 쪽이고, 탭으로 바꾼다', () => {
    const want: LaneItem = { id: 'want', lane: '2', start: at('15:00'), end: at('16:00'), state: 'want', code: '90허 2417' }
    const { container } = render(board({ items: [...items, want] }))
    const shown = () => container.querySelector('.kit-lane[data-shown]')?.getAttribute('aria-label')
    expect(shown()).toBe('2 4주식')
    fireEvent.click(within(screen.getByRole('group', { name: '볼 자리' })).getByRole('button', { name: '1' }))
    expect(shown()).toBe('1 2주식')
  })

  it('손가락으로는 끌리지 않는다 — 판을 넘겨야 한다', () => {
    const onMove = vi.fn()
    const { container } = render(board({ onMove }))
    const bar = screen.getByRole('button', { name: /08무 5571/ })
    const capture = vi.fn()
    bar.setPointerCapture = capture
    fireEvent(bar, new MouseEvent('pointerdown', { bubbles: true, button: 0 }) as PointerEvent)
    expect(capture).toHaveBeenCalledTimes(1)
    const touch = new MouseEvent('pointerdown', { bubbles: true, button: 0 })
    Object.defineProperty(touch, 'pointerType', { value: 'touch' })
    fireEvent(bar, touch)
    expect(capture).toHaveBeenCalledTimes(1)
    expect(container.querySelector('[data-dragging]')).toBeNull()
  })
})

/* ---------------- stages · tickets · queue · case ---------------- */

describe('StagesBoard', () => {
  it('단계의 이름과 수를 알리고, 카드에서 Shift+화살표가 단계를 옮긴다', () => {
    const onStep = vi.fn()
    const onFold = vi.fn()
    render(
      <StagesBoard
        label="단계별 환자"
        countUnit="마리"
        picked="31"
        onPick={() => {}}
        onStep={onStep}
        onFold={onFold}
        stages={[
          { id: 'wait', name: '접수 대기', cards: [{ id: '31', no: '31', name: '보리', wait: '42분', over: true }] },
          { id: 'home', name: '퇴원', cards: [], folded: true, total: 14 },
        ]}
      />,
    )
    const stage = screen.getByRole('group', { name: '접수 대기 1마리' })
    const card = within(stage).getByRole('button', { name: /31\s*보리/ })
    expect(card).toHaveAttribute('data-over')
    fireEvent.keyDown(card, { key: 'ArrowRight', shiftKey: true })
    expect(onStep).toHaveBeenCalledWith({ id: '31', by: 1 })
    fireEvent.click(screen.getByRole('button', { name: /퇴원 14/ }))
    expect(onFold).toHaveBeenCalledWith('home')
  })

  it('먼저 볼 것은 온 차례와 상관없이 열 맨 위 묶음이고, 빨간 테두리는 가장 오래 넘긴 하나다', () => {
    const { container } = render(
      <StagesBoard label="단계별 환자" picked="36" onPick={() => {}} firstText="먼저 볼 동물" stages={[{ id: 'wait', name: '접수 대기', cards: [{ id: '31', no: '31', wait: '42분', over: true }, { id: '33', no: '33', wait: '35분', over: true }, { id: '36', no: '36', wait: '6분', why: '피가 나요', first: true }] }]} />,
    )
    expect([...container.querySelectorAll('.kit-stage-card')].map((card) => card.getAttribute('data-id'))).toEqual(['36', '31', '33'])
    expect(screen.getByText('먼저 볼 동물').nextElementSibling).toHaveAttribute('data-id', '36')
    expect([...container.querySelectorAll('[data-over="oldest"]')].map((card) => card.getAttribute('data-id'))).toEqual(['31'])
    expect(container.querySelectorAll('[data-over]')).toHaveLength(2)
  })
})

describe('TicketsBoard', () => {
  it('답을 기다리는 전표는 끝낼 수 없다 — 버튼 자리는 그대로 남고 글자가 바뀐다', () => {
    const onDone = vi.fn()
    render(<TicketsBoard label="전표" tickets={[ticket('57', { state: 'hold' }), ticket('58', { first: true })]} onLine={() => {}} onDone={onDone} onRecall={() => {}} />)
    const held = screen.getByRole('button', { name: /57 기다리는 중/ })
    expect(held).toBeDisabled()
    fireEvent.click(held)
    expect(onDone).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /58 완료/ })).toBeEnabled()
  })

  const ticket = (id: string, extra = {}) => ({ id, no: id, where: '홀 7', wait: '17분', lines: [{ name: '라볶이', qty: 2, change: '− 어묵 빼고' }], ...extra })

  it('완료 버튼마다 전표 번호가 이름에 들고, 채운 버튼은 첫 전표 하나다', () => {
    const onDone = vi.fn()
    const onRecall = vi.fn()
    render(<TicketsBoard label="전표" tickets={[ticket('57', { state: 'done' }), ticket('58', { first: true, state: 'late' }), ticket('60')]} onLine={() => {}} onDone={onDone} onRecall={onRecall} doneKey={<Kbd>Enter</Kbd>} result="57번 완료" />)
    const first = screen.getByRole('button', { name: '58 완료' })
    expect(document.querySelectorAll('.kit-ticket-end .kit-button:not(.kit-button-outline)')).toHaveLength(1)
    fireEvent.click(first)
    fireEvent.click(screen.getByRole('button', { name: '57 되부르기' }))
    expect(onDone).toHaveBeenCalledWith('58')
    expect(onRecall).toHaveBeenCalledWith('57')
    expect(screen.getByRole('status')).toHaveTextContent('57번 완료')
  })

  it('화면 밖 전표만 데려온다 — 다 보이면 아무 일도 하지 않는다', () => {
    const boardRef = createRef<TicketsHandle>()
    render(<TicketsBoard label="전표" tickets={[ticket('58')]} onLine={() => {}} onDone={() => {}} onRecall={() => {}} boardRef={boardRef} />)
    expect(boardRef.current?.show('58')).toBe(false)
    expect(boardRef.current?.show('없는 번호')).toBe(false)
  })

  it('줄마다 따로 끝내고, 열린 전표가 없어도 옆 띠가 남는다', () => {
    const onLine = vi.fn()
    const { rerender } = render(<TicketsBoard label="전표" tickets={[ticket('58')]} onLine={onLine} onDone={() => {}} onRecall={() => {}} rail={<p>나간 전표</p>} />)
    fireEvent.click(screen.getByRole('button', { name: /라볶이/ }))
    expect(onLine).toHaveBeenCalledWith({ id: '58', index: 0 })
    rerender(<TicketsBoard label="전표" tickets={[]} onLine={onLine} onDone={() => {}} onRecall={() => {}} rail={<p>나간 전표</p>} none="열린 전표가 없어요" />)
    expect(screen.getByText('열린 전표가 없어요')).toBeInTheDocument()
    expect(screen.getByText('나간 전표')).toBeInTheDocument()
  })
})

describe('QueueBoard · ReplyBox', () => {
  it('새 건은 줄을 밀지 않고 띠로 모이며, 지금 줄을 알린다', () => {
    const onShow = vi.fn()
    const onPick = vi.fn()
    render(
      <QueueBoard label="받은 문의" listLabel="문의" current="a" onPick={onPick} arrived={{ text: '새로 온 문의 2건 보기', onShow }} view="list" back={<button type="button">목록</button>} openLabel="고른 문의" groups={[{ key: 'late', title: '답할 시간이 지났어요', items: [{ id: 'a', wait: '1시간', what: '타는 냄새', why: '차은솔', over: true }] }]}>
        <QueueHead title="타는 냄새" />
        <Talk label="주고받은 말" lines={[{ id: '1', from: 'them', who: '차은솔', when: '08:51', text: '냄새가 나요' }]} />
      </QueueBoard>,
    )
    fireEvent.click(screen.getByRole('button', { name: '새로 온 문의 2건 보기' }))
    expect(onShow).toHaveBeenCalled()
    const row = screen.getByRole('button', { name: /타는 냄새/ })
    expect(row).toHaveAttribute('aria-current', 'true')
    fireEvent.click(row)
    expect(onPick).toHaveBeenCalledWith('a')
    expect(screen.getByRole('region', { name: '받은 문의' })).toHaveAttribute('data-view', 'list')
  })

  it('Ctrl+Enter로 보내고, 그냥 Enter는 줄바꿈이다', () => {
    const onSend = vi.fn()
    render(
      <ReplyBox label="답장" value="네" onChange={() => {}} onSend={onSend}>
        <button type="submit">보내기</button>
      </ReplyBox>,
    )
    const box = screen.getByRole('textbox', { name: '답장' })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onSend).not.toHaveBeenCalled()
    fireEvent.keyDown(box, { key: 'Enter', ctrlKey: true })
    expect(onSend).toHaveBeenCalledTimes(1)
  })

  it('보낸 결과는 보내기 버튼과 같은 줄에 뜬다', () => {
    render(
      <ReplyBox label="답장" value="" onChange={() => {}} onSend={() => {}} result="차은솔 님께 답장을 보냈어요">
        <button type="submit">보내기</button>
      </ReplyBox>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('차은솔 님께 답장을 보냈어요')
    expect(screen.getByRole('status').parentElement).toBe(screen.getByRole('button', { name: '보내기' }).parentElement)
  })
})

describe('CaseBoard', () => {
  it('줄·본문·처리 세 칸에 이름이 있다', () => {
    render(
      <CaseBoard label="청구 심사" list="줄" listLabel="청구" bodyLabel="진료비 영수증" side="처리" sideLabel="고른 청구" current="a">
        본문
      </CaseBoard>,
    )
    expect(screen.getByRole('group', { name: '청구' })).toHaveTextContent('줄')
    expect(screen.getByRole('article', { name: '진료비 영수증' })).toHaveTextContent('본문')
    expect(screen.getByRole('group', { name: '고른 청구' })).toHaveTextContent('처리')
  })

  it('받은 그림과 옮겨 적은 표를 탭으로 바꾸고, 밖에서도 바꿀 수 있다', () => {
    const spread = (extra = {}) => (
      <CaseSpread source={<img src="/receipt.jpg" alt="영수증 사진" />} caption="진료비 영수증" sourceLabel="받은 그림" linesLabel="옮겨 적은 표" {...extra}>
        <section className="kit-paper">표</section>
      </CaseSpread>
    )
    const { container, unmount } = render(spread())
    expect(container.querySelector('.kit-case-spread')).toHaveAttribute('data-view', 'lines')
    fireEvent.click(screen.getByRole('button', { name: '받은 그림' }))
    expect(container.querySelector('.kit-case-spread')).toHaveAttribute('data-view', 'source')
    expect(screen.getByRole('button', { name: '받은 그림' })).toHaveAttribute('aria-current', 'true')
    unmount()
    const onView = vi.fn()
    render(spread({ view: 'lines', onView }))
    fireEvent.click(screen.getByRole('button', { name: '받은 그림' }))
    expect(onView).toHaveBeenCalledWith('source')
  })

  it('다른 자리의 말이 가리킨 줄을 켜고, 가려 있으면 보이는 데로 넘긴다', () => {
    const scroll = vi.fn()
    const old = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = scroll
    try {
      const page = (lit: boolean) => (
        <CaseBoard label="청구" list="줄" listLabel="줄" bodyLabel="본문" sideLabel="처리" current="a" side={<ul><DeskLine name="도수치료" sub="10월 2일" lit={lit} /><DeskLine name="감기" sub="9월 11일" /></ul>}>
          본문
        </CaseBoard>
      )
      const { container, rerender } = render(page(false))
      scroll.mockClear()
      rerender(page(true))
      expect(container.querySelectorAll('[data-lit]')).toHaveLength(1)
      expect(scroll).toHaveBeenCalled()
    } finally {
      Element.prototype.scrollIntoView = old
    }
  })
})

/* ---------------- seats · span · route ---------------- */

describe('SeatsBoard', () => {
  const rows = [
    { name: '가', seats: ['가1', '가2', '가3', null, '가4'] },
    { name: '나', seats: ['나1', '나2', '나3', null, '나4'] },
  ]
  const board = (extra = {}) => <SeatsBoard label="자리" front="무대" rows={rows} holderOf={(seat) => (['가2', '가3'].includes(seat) ? 'x' : undefined)} holder={() => ({ name: '민서윤' })} isShut={(seat) => seat === '나4'} mine="x" want={['나1']} onSeat={() => {}} {...extra} />

  it('예매 한 건은 한 덩어리이고, 이름에 자리를 함께 부른다', () => {
    const onHolder = vi.fn()
    render(board({ onHolder }))
    fireEvent.click(screen.getByRole('button', { name: '민서윤 2, 가 2–3' }))
    expect(onHolder).toHaveBeenCalledWith('x')
    expect(screen.getByRole('button', { name: '나 1 앉힐 자리' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: /나 4/ })).toBeNull()
  })

  it('초대석처럼 이름만 있는 묶음은 누를 수 없고, 휠체어 자리는 이름에 든다', () => {
    render(board({ holder: () => ({ name: '초대석', fixed: true }), isAccess: (seat: string) => seat === '나2' }))
    expect(screen.getByRole('img', { name: '초대석 2, 가 2–3' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /초대석/ })).toBeNull()
    expect(screen.getByRole('button', { name: '나 2 빈자리, 휠체어 자리' }).querySelector('.kit-seat-access')).not.toBeNull()
  })

  it('팔린 자리도 번호를 적는다 — 덩어리가 몇 번부터 몇 번인지 센다', () => {
    const { container } = render(board())
    expect([...container.querySelectorAll('.kit-seat-run .kit-seat-no')].map((one) => one.getAttribute('data-no'))).toEqual(['2', '3'])
  })

  it('Tab은 판에 한 번만 멈추고 화살표로 옮겨 다닌다', () => {
    const { container } = render(board())
    expect(container.querySelectorAll('.kit-seats [tabindex="0"]')).toHaveLength(1)
    const start = screen.getByRole('button', { name: '나 1 앉힐 자리' })
    act(() => start.focus())
    fireEvent.keyDown(start, { key: 'ArrowRight' })
    expect(document.activeElement).toHaveAccessibleName('나 2 빈자리')
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    expect(document.activeElement).toHaveAccessibleName('민서윤 2, 가 2–3')
  })
})

describe('SpanBoard', () => {
  it('축은 표의 머리이고 막대가 말하는 것을 글로 읽는다', () => {
    const days = dayMarks({ from: '2026-10-20', days: 14, closed: [0] })
    render(
      <SpanBoard label="재고" days={days} arrive={3}>
        <thead>
          <tr>
            <SpanDays days={days} label="10월 20일부터 14일" />
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="kit-span-cell">
              <SpanBar days={14} label="목요일에 떨어져 하루 비어요" parts={[{ kind: 'have', start: 0, end: 1.5 }, { kind: 'gap', start: 1.5, end: 3 }]} />
            </td>
          </tr>
        </tbody>
      </SpanBoard>,
    )
    expect(screen.getByRole('columnheader', { name: '10월 20일부터 14일' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '목요일에 떨어져 하루 비어요' }).children).toHaveLength(2)
  })
})

describe('SpanGroup', () => {
  it('묶음 머리가 이름과 그 묶음의 답을 갖는다', () => {
    render(
      <table>
        <tbody>
          <SpanGroup cols={3} name="한울공구" end="2가지, 545,000원" />
        </tbody>
      </table>,
    )
    const head = screen.getByRole('rowheader', { name: '한울공구 2가지, 545,000원' })
    expect(head).toHaveAttribute('scope', 'rowgroup')
    expect(head).toHaveAttribute('colspan', '3')
  })
})

describe('RouteBoard', () => {
  const place = (id: string, eta: string, extra = {}) => ({ id, name: `곳 ${id}`, eta: at(eta), x: 0.2, y: 0.3, ...extra })
  const route = (stops: ReturnType<typeof place>[], extra = {}) => (
    <RouteBoard label="오후 배달" listLabel="차" routes={[{ id: '1', name: '1호차', stops }, { id: '2', name: '2호차', stops: [place('r', '14:00', { due: at('13:50') })] }]} picked="1" onPick={() => {}} onStop={() => {}} map={<svg />} from={at('11:00')} to={at('16:00')} now={at('13:22')} {...extra} />
  )

  it('넣을 곳은 누르기 전에 차례와 시각까지 점선으로 서고, 수에는 아직 들지 않는다', () => {
    const { container } = render(route([place('p', '13:30'), place('n', '13:45', { draft: true }), place('q', '14:05')]))
    const list = screen.getByRole('group', { name: '차' })
    expect(list.querySelector('.kit-route-draft')).toHaveTextContent('2여기13:45')
    expect(within(list).getByRole('button', { name: /1호차/ })).toHaveTextContent('0 / 2곳')
    // 밀린 다음 곳의 차례는 넣은 뒤의 것이다
    expect(within(list).getByRole('button', { name: /곳 q/ })).toHaveTextContent('3')
    expect(container.querySelector('.kit-route-pin[data-draft]')).toHaveTextContent('2')
    expect(container.querySelectorAll('.kit-route-tick[data-draft]')).toHaveLength(1)
  })

  it('다녀온 곳은 한 줄로 접히고 누르면 펼쳐진다', () => {
    render(route([place('a', '11:00', { doneAt: at('11:08') }), place('b', '11:30', { doneAt: at('11:47') }), place('c', '13:30')]))
    const list = screen.getByRole('group', { name: '차' })
    expect(within(list).queryByText('곳 a')).toBeNull()
    fireEvent.click(within(list).getByRole('button', { name: /전달한 2곳/ }))
    expect(within(list).getByText('곳 a')).toBeInTheDocument()
  })

  it('늦는 곳은 어느 경로에 있든 지도와 시간 띠에서 알린다', () => {
    const { container } = render(route([place('p', '13:30')]))
    expect(container.querySelectorAll('.kit-route-pin[data-late]')).toHaveLength(1)
    expect(container.querySelector('.kit-route-tick[data-late]')).toHaveAttribute('title', expect.stringContaining('늦어요'))
  })

  it('늦는 곳의 줄은 고르는 자리와 할 일 버튼이 따로다', () => {
    const onSelect = vi.fn()
    render(
      <RouteLate id="d" name="우물길 21" sub="1호차 6번째, 10분 늦어요" onSelect={onSelect}>
        <a href="tel:01000000000">전화하기</a>
      </RouteLate>,
    )
    fireEvent.click(screen.getByRole('button', { name: /우물길 21/ }))
    expect(onSelect).toHaveBeenCalled()
    expect(screen.getByRole('link', { name: '전화하기' }).closest('button')).toBeNull()
  })

  it('고른 경로만 펼치고, 차 없는 곳은 지도에서도 고른다', () => {
    const onPick = vi.fn()
    const onStop = vi.fn()
    const stop = (id: string, eta: string, extra = {}) => ({ id, name: `곳 ${id}`, eta: at(eta), x: 0.2, y: 0.3, ...extra })
    render(
      <RouteBoard label="오후 배달" listLabel="차" routes={[{ id: '1', name: '1호차 함도겸', stops: [stop('p', '11:00', { doneAt: at('11:08') }), stop('q', '13:31', { due: at('13:20') })] }, { id: '2', name: '2호차 엄지율', stops: [stop('r', '14:00')] }]} picked="1" onPick={onPick} stop="q" onStop={onStop} map={<svg />} from={at('11:00')} to={at('16:00')} now={at('13:22')} unset={[{ id: 'n', name: '한결대로 41', x: 0.5, y: 0.5 }]} />,
    )
    const list = screen.getByRole('group', { name: '차' })
    expect(within(list).getByRole('button', { name: /1호차 함도겸/ })).toHaveAttribute('aria-expanded', 'true')
    expect(within(list).queryByText('곳 r')).toBeNull()
    fireEvent.click(within(list).getByRole('button', { name: /2호차 엄지율/ }))
    expect(onPick).toHaveBeenCalledWith('2')
    fireEvent.click(screen.getByRole('button', { name: /한결대로 41/ }))
    expect(onStop).toHaveBeenCalledWith('n')
  })
})

/* ---------------- 표 곁의 옆 패널 ---------------- */

describe('DeskPanel — 첫 줄이 골라진 채 시작하는 표', () => {
  const panel = (startsOpen?: boolean) => (
    <DeskPanel title="노은결" closeLabel="닫기" onClose={() => {}} startsOpen={startsOpen}>
      본문
    </DeskPanel>
  )

  it('화면과 함께 열린 패널은 초점을 가져가지 않고, 눌러서 연 패널은 가져간다', () => {
    const { unmount } = render(panel(true))
    expect(document.activeElement).toBe(document.body)
    unmount()
    const { container } = render(panel())
    expect(document.activeElement).toBe(container.querySelector('.kit-desk-panel-body'))
  })
})

/* ---------------- 올 때가 지났는데 안 온 예약 · 처리 버튼이 든 줄 · 하루 셈 한 줄 ---------------- */

describe('안 온 예약과 줄 안의 처리', () => {
  const rooms = [{ id: 'attic', no: '다락방', facts: [['안에', null]] as [string, null][] }]
  const guests: LaneItem[] = [{ id: 'g', lane: 'attic', start: minutesOf('12:00'), end: minutesOf('14:00'), state: 'missing', code: '최윤호 10명', late: '24분째 안 와요', what: '12:00에 오기로 함' }]
  const board = (now: string) => <LanesBoard label="별실" lanes={rooms} items={guests} from={minutesOf('11:00')} to={minutesOf('20:00')} now={minutesOf(now)} onPick={() => {}} noneText="Empty" />

  it('안 온 예약은 시작부터 지금까지만 빗금이고 막대의 끝은 약속 그대로다', () => {
    render(board('12:24'))
    const bar = screen.getByRole('button', { name: '최윤호 10명 24분째 안 와요 12:00–14:00 12:00에 오기로 함 아직 안 옴' })
    expect(bar.style.getPropertyValue('--kit-size')).toBe(String(120 / 540))
    const gone = bar.querySelector<HTMLElement>('.kit-lane-over')!
    expect(gone).toHaveAttribute('data-part', 'start')
    expect(Number(bar.style.getPropertyValue('--kit-due'))).toBeCloseTo(0.2)
  })

  it('빈 값의 말은 화면이 정한다 — 영어 화면에 한국어가 남지 않는다', () => {
    render(board('12:24'))
    expect(screen.getByText('Empty')).toBeInTheDocument()
    render(<BoardFoot legend={[{ mark: 'busy', label: 'Seated' }]} legendLabel="Key" />)
    expect(screen.getByRole('list', { name: 'Key' })).toBeInTheDocument()
  })

  it('처리 버튼은 줄을 고르는 버튼 안에 들지 않는다', () => {
    let clock = 1000
    const spy = vi.spyOn(performance, 'now').mockImplementation(() => clock)
    const onSelect = vi.fn()
    const onAct = vi.fn()
    render(<ul className="kit-lines"><DeskLine id="37" anchor="37" name="취소 요청" onSelect={onSelect} current acts={<button type="button" onClick={onAct}>승인하기</button>} /></ul>)
    fireEvent.click(screen.getByRole('button', { name: '승인하기' }))
    expect(onAct).toHaveBeenCalledTimes(1)
    expect(onSelect).not.toHaveBeenCalled()
    // 처리한 줄에서는 버튼이 사라진다 — 연달아 온 두 번째 누름이 그 줄을 고르지 않는다
    clock += 200
    fireEvent.click(screen.getByRole('button', { name: '37 취소 요청' }))
    expect(onSelect).not.toHaveBeenCalled()
    clock += 300
    fireEvent.click(screen.getByRole('button', { name: '37 취소 요청' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })

  it('들어가지 않는 방의 빈 때는 말하지도 누르지도 못한다', () => {
    const gaps = { least: 60, need: 60, text: (minutes: number) => `${minutes}분 비어요`, placeText: () => '여기에 넣기', onPlace: vi.fn(), fits: (lane: string) => lane === 'attic' }
    render(<LanesBoard label="별실" lanes={[...rooms, { id: 'window', no: '창가방' }]} items={[]} from={minutesOf('11:00')} to={minutesOf('20:00')} gaps={gaps} />)
    expect(screen.getAllByRole('button', { name: /여기에 넣기/ }).map((one) => one.getAttribute('aria-label'))).toEqual(['다락방 여기에 넣기, 540분 비어요'])
  })

  it('하루 셈 한 줄 — 이름, 값, 보조가 정의 목록이다', () => {
    const { container } = render(<DeskStack><DeskSums items={[{ label: '매출', value: '656,000원', sub: '지난 금요일보다 8% 많아요' }]} /></DeskStack>)
    expect(container.querySelector('.kit-work-stack > dl.kit-work-sums dt')).toHaveTextContent('매출')
    expect([...container.querySelectorAll('dd')].map((one) => one.textContent)).toEqual(['656,000원', '지난 금요일보다 8% 많아요'])
  })
})

describe('SideForm — 오른쪽 자리의 새로 적기', () => {
  const Frame = () => {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          새 작업
        </button>
        {open && (
          <SideForm title="새 작업" onSubmit={(event) => (event.preventDefault(), setOpen(false))} onCancel={() => setOpen(false)}>
            <input aria-label="이름" />
            <div onKeyDown={(event) => event.key === 'Escape' && event.preventDefault()}>
              <button type="button">열린 메뉴</button>
            </div>
          </SideForm>
        )}
      </>
    )
  }

  it('열리면 첫 칸에 초점, Esc는 그만두고 연 버튼으로 돌아간다', () => {
    render(<Frame />)
    const opener = screen.getByRole('button', { name: '새 작업' })
    opener.focus()
    fireEvent.click(opener)
    const name = screen.getByRole('textbox', { name: '이름' })
    expect(document.activeElement).toBe(name)
    fireEvent.keyDown(name, { key: 'Escape' })
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('안에서 열린 메뉴가 쓴 Esc로는 닫히지 않는다', () => {
    render(<Frame />)
    fireEvent.click(screen.getByRole('button', { name: '새 작업' }))
    fireEvent.keyDown(screen.getByRole('button', { name: '열린 메뉴' }), { key: 'Escape' })
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })
})

describe('useFollow — 고른 줄을 따라가는 초점', () => {
  const List = ({ current }: { current: string }) => {
    const ref = useRef<HTMLUListElement>(null)
    useFollow({ ref, current })
    return (
      <ul ref={ref}>
        {['a', 'b'].map((id) => (
          <li key={id}>
            <button type="button" data-id={id}>
              {id}
            </button>
            <button type="button">{id} 역할</button>
          </li>
        ))}
      </ul>
    )
  }

  it('목록 안에 있던 초점은 새 줄로 옮기되, 그 줄 안의 다른 버튼을 쓰던 초점은 뺏지 않는다', () => {
    const { rerender } = render(<List current="a" />)
    screen.getByRole('button', { name: 'a' }).focus()
    rerender(<List current="b" />)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'b' }))
    screen.getByRole('button', { name: 'a 역할' }).focus()
    rerender(<List current="a" />)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'a 역할' }))
  })
})

describe('WhenAxis — 때 띠의 머리', () => {
  const months = (today?: { date: string; label: string }) => {
    const { container } = render(<WhenAxis from="2025-12-01" to="2026-12-31" monthText={(month) => `${month}월`} today={today} />)
    return [...container.querySelectorAll('.kit-when-month')].map((item) => item.textContent)
  }

  it('오늘을 넘기면 그 자리에 오늘을 적고, 겹칠 만큼 가까운 달은 뺀다', () => {
    expect(months()).toEqual(['12월', '3월', '6월', '9월', '12월'])
    const withToday = months({ date: '2026-11-30', label: '오늘' })
    expect(withToday.at(-1)).toBe('오늘')
    expect(withToday.filter((item) => item === '12월')).toHaveLength(1)
  })
})

describe('조각과 단계의 이름 — 화면에 보이는 글자로 부른다', () => {
  it('찬 시간 조각은 짧은 이름 뒤에 시간을 읽고, 낮은 조각도 이름을 잃지 않는다', () => {
    const item = { id: 'a', name: '육수 원가표', minutes: 60, time: '1시간', label: '망원점 육수 원가표 정리하기, 1시간' }
    render(<LoadWeek label="이번 주" limit={6} current="a" onSelect={() => {}} days={[{ id: 'mon', title: '월 30', sum: '1시간 30분', items: [item, { ...item, id: 'b', name: '회의록', minutes: 30, time: '30분' }] }]} />)
    expect(screen.getByRole('button', { name: '육수 원가표 1시간' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: '회의록 30분' })).toBeInTheDocument()
  })

  it('단계의 수는 단계 이름, 수, 보조 순서로 읽는다', () => {
    render(<Tally label="망원점 홀 매니저" reachable steps={[{ id: 'new', label: '새 지원', count: 2, sub: '4일째' }]} />)
    expect(screen.getByRole('button', { name: '새 지원 2 4일째' })).toBeInTheDocument()
  })
})

describe('DeskTableHead — 좁은 창에서 빠지는 열', () => {
  it('일괄 처리 줄의 칸 수는 빠지는 열이 있을 때나 없을 때나 보이는 열 수와 같다', () => {
    const { container } = render(
      <table>
        <DeskTableHead checkState="some" onToggleAll={() => {}} allLabel="모두" selectedCount={1} selectedText="1명" actions={null} clearLabel="풀기" onClear={() => {}} span={8} spare={1}>
          {null}
        </DeskTableHead>
      </table>,
    )
    const cells = [...container.querySelectorAll<HTMLTableCellElement>('.kit-desk-bulk > *')]
    const sum = (items: HTMLTableCellElement[]) => items.reduce((total, cell) => total + cell.colSpan, 0)
    expect(sum(cells)).toBe(9)
    expect(sum(cells.filter((cell) => !cell.hasAttribute('data-spare')))).toBe(8)
  })
})
