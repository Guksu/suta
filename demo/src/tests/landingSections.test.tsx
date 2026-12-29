import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import {
  LandingBefore,
  LandingBlank,
  LandingClosing,
  LandingEndFooter,
  LandingEssay,
  LandingFeeFaces,
  LandingFeeSeats,
  LandingFeeTable,
  LandingLine,
  LandingLowClosing,
  LandingPieces,
  LandingRecords,
  LandingSignRow,
  LandingSteps,
  LandingWall,
  LandingWide,
  firstProblem,
  markWidths,
  seatFee,
  seatsFromText,
  stepAt,
  wallColumns,
} from '@skills/screen-kit/assets/ScreenKitLandingSections'
import { auditAll } from '../../../skills/suta/scripts/auditAll'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const css = readFileSync(resolve(assetsDir, 'screen-kit-landing-sections.css'), 'utf8')
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')

/* ---------------- 순수 로직 ---------------- */

describe('stepAt — 지금 보는 항목', () => {
  it('기준선을 지난 항목 가운데 마지막을 고른다', () => {
    expect(stepAt({ tops: [-900, -100, 600, 1400], line: 320 })).toBe(1)
    expect(stepAt({ tops: [-900, -100, 320, 1400], line: 320 })).toBe(2)
  })

  it('아직 아무것도 지나지 않았으면 첫 항목, 다 지났으면 마지막 항목이다', () => {
    expect(stepAt({ tops: [700, 1500], line: 320 })).toBe(0)
    expect(stepAt({ tops: [-3000, -1500], line: 320 })).toBe(1)
    expect(stepAt({ tops: [], line: 320 })).toBe(0)
  })
})

describe('seatFee — 사람 수에 따라 낼 돈', () => {
  it('한 사람 값에 사람 수를 곱한다', () => {
    expect(seatFee({ seats: 5, each: 4000 })).toEqual({ seats: 5, paid: 5, total: 20000 })
  })

  it('무료로 쓰는 사람은 빼고, 모두 무료면 0원이다', () => {
    expect(seatFee({ seats: 5, each: 4000, free: 2 })).toEqual({ seats: 5, paid: 3, total: 12000 })
    expect(seatFee({ seats: 2, each: 4000, free: 2 }).total).toBe(0)
  })

  it('범위를 넘은 수와 셀 수 없는 수는 범위 안으로 묶는다', () => {
    expect(seatFee({ seats: 0, each: 4000, min: 1 }).seats).toBe(1)
    expect(seatFee({ seats: 9000, each: 4000, max: 300 })).toEqual({ seats: 300, paid: 300, total: 1200000 })
    expect(seatFee({ seats: Number.NaN, each: 4000, min: 1 })).toEqual({ seats: 1, paid: 1, total: 4000 })
  })
})

describe('seatsFromText — 직접 적은 사람 수', () => {
  it('숫자만 읽고 범위로 묶는다', () => {
    expect(seatsFromText({ text: '12명', min: 1, max: 300 })).toBe(12)
    expect(seatsFromText({ text: '1,200', min: 1, max: 300 })).toBe(300)
    expect(seatsFromText({ text: '0', min: 1, max: 300 })).toBe(1)
  })

  it('비었거나 숫자가 없으면 null — 적는 동안 값을 뺏지 않는다', () => {
    expect(seatsFromText({ text: '', min: 1, max: 300 })).toBeNull()
    expect(seatsFromText({ text: '여섯', min: 1, max: 300 })).toBeNull()
  })
})

describe('wallColumns — 벽에 나눠 거는 차례', () => {
  it('가운데 열부터 왼쪽, 오른쪽으로 하나씩 돌려 건다 — 첫 결과물이 화면 밖 열에 걸리지 않는다', () => {
    expect(wallColumns({ count: 7, columns: 3 })).toEqual([[1, 4], [0, 3, 6], [2, 5]])
    expect(wallColumns({ count: 5, columns: 5 })).toEqual([[3], [1], [0], [2], [4]])
  })

  it('짝수 열에서도 하나도 빠지거나 겹치지 않는다', () => {
    for (const columns of [2, 3, 4, 5, 6]) {
      const hung = wallColumns({ count: 11, columns }).flat()
      expect([...hung].sort((a, b) => a - b)).toEqual(Array.from({ length: 11 }, (_, index) => index))
    }
  })

  it('결과물이 열보다 적으면 빈 열을 만들지 않는다', () => {
    expect(wallColumns({ count: 2, columns: 5 })).toEqual([[1], [0]])
    expect(wallColumns({ count: 0, columns: 5 })).toEqual([])
  })
})

describe('firstProblem — 신청 칸에서 먼저 고칠 것', () => {
  const fields = [
    { name: 'shop', label: '가게 이름', value: '', check: (text: string) => (text.trim() ? undefined : '가게 이름을 적어 주세요') },
    { name: 'phone', label: '휴대폰 번호', value: '', check: (text: string) => (text.length > 8 ? undefined : '번호를 다시 봐 주세요') },
  ]

  it('앞 칸부터 보고, 모두 맞으면 undefined다', () => {
    expect(firstProblem({ fields, values: { shop: ' ', phone: '' } })).toEqual({ name: 'shop', message: '가게 이름을 적어 주세요' })
    expect(firstProblem({ fields, values: { shop: '성수 국수집', phone: '010' } })?.name).toBe('phone')
    expect(firstProblem({ fields, values: { shop: '성수 국수집', phone: '010-0000-0000' } })).toBeUndefined()
  })
})

describe('markWidths — 큰 한마디의 폭', () => {
  it('앞의 한마디들은 가장 넓은 것에 맞춰 같은 크기로 서고, 마지막은 제 폭으로 선다', () => {
    const [first, second, last] = markWidths(['월요일 9시', '화요일 11시', '1시간 20분'])
    expect(first).toBe(second)
    expect(first).toBeGreaterThan(4)
    expect(last).not.toBe(first)
  })

  it('글자가 아닌 한마디는 셈에서 빠져 나머지의 크기를 바꾸지 않는다', () => {
    expect(markWidths([<b key="a">40</b>, '40그릇', '18명'])).toEqual(markWidths(['40그릇', '40그릇', '18명']))
  })
})

/* ---------------- 구역 ---------------- */

const view = <div>반죽 42인분</div>

describe('아래 구역 — 제목과 그림의 이름', () => {
  it('구역마다 h2 하나가 이름이고, 두 톤 문장은 한 제목으로 읽힌다', () => {
    render(<LandingPieces title="반죽은 한 표예요." rest="밀가루와 물이 한 줄에 있어요." items={[{ view, viewLabel: '반죽표의 윗부분', name: '배합.', text: '그릇 수만 바꿔요.' }]} />)
    expect(screen.getByRole('region', { name: '반죽은 한 표예요. 밀가루와 물이 한 줄에 있어요.' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1)
    expect(screen.getByRole('img', { name: '반죽표의 윗부분' })).toBeInTheDocument()
  })

  it('이름을 주지 않은 화면은 그림이 아니라 진짜로 눌리는 화면이다', () => {
    render(<LandingWide title="밤 9시" lead="내일 몫을 셈해요." view={<button type="button">42그릇</button>} />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByRole('button', { name: '42그릇' })).toBeInTheDocument()
  })
})

describe('두 톤 문장 — 구역의 첫 문장', () => {
  const say = (container: HTMLElement) => container.querySelector('.kit-land-say')

  it('loud는 어느 구역에서나 큰 문장이 된다 — 30 크기의 구역이 셋 이어지지 않게', () => {
    const loud = { title: '반죽은 한 표예요.', loud: true }
    for (const section of [
      <LandingPieces {...loud} items={[]} />,
      <LandingBefore {...loud} scenes={[]} />,
      <LandingLine {...loud} name="알림" legend="알림" options={[{ value: 'a', label: '밤', say: '밤에 알려요.' }]} />,
      <LandingWall {...loud} items={[]} />,
      <LandingRecords {...loud} items={[]} />,
      <LandingFeeTable {...loud} price="19,000" rows={[]} />,
      <LandingFeeFaces {...loud} faces={[{ price: '0', text: '하나' }, { price: '9,900', text: '둘' }]} />,
      <LandingFeeSeats {...loud} name="성수 국수집" each={4000} />,
      <LandingEssay {...loud} paragraphs={['첫 문단이에요.']} />,
    ]) {
      const { container, unmount } = render(section)
      expect(say(container)).toHaveAttribute('data-size', 'loud')
      unmount()
    }
  })

  it('회색 문장의 앞 낱말 셋은 줄이 갈리지 않고, 글은 그대로다 — 첫 낱말만 앞 문장 끝에 매달리지 않게', () => {
    const { container } = render(<LandingPieces title="면이 먼저 떨어졌어요." rest="줄은 그대로 서 있었는데 말이에요." items={[]} />)
    expect(container.querySelector('.kit-land-say > span')?.textContent).toBe('줄은 그대로 서 있었는데 말이에요.')
    expect(container.querySelector('.kit-land-say > span > span')).toHaveTextContent(/^줄은 그대로 서$/)
  })

  it('긴 낱말은 묶지 않는다 — 폰에서 한 줄을 넘는다', () => {
    const { container } = render(<LandingPieces title="요금" rest="밀가루거래처까지한꺼번에 봐요." items={[]} />)
    expect(container.querySelector('.kit-land-say > span')).toHaveTextContent('밀가루거래처까지한꺼번에 봐요.')
    expect(container.querySelector('.kit-land-say > span > span')).toBeNull()
  })
})

describe('LandingSteps — 붙어 있는 목차', () => {
  const items = [
    { id: 'count', name: '그릇 세기', title: '오늘 판 그릇을 세요.', view },
    { id: 'knead', name: '반죽하기', title: '내일 몫을 반죽해요.', view },
    { id: 'rest', name: '재우기', title: '열두 시간 재워요.', view },
  ]

  it('처음에는 첫 항목이 지금 항목이고, 하나만 그렇다', () => {
    render(<LandingSteps title="밤 9시부터 아침 9시까지" items={items} />)
    const links = within(screen.getByRole('navigation', { name: '밤 9시부터 아침 9시까지' })).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual(['step', null, null])
  })

  it('스크롤하면 기준선을 지난 항목으로 바뀐다', () => {
    const { container } = render(<LandingSteps title="밤 9시부터" items={items} />)
    const tops = [-800, -20, 900]
    container.querySelectorAll('.kit-land-step').forEach((step, index) => {
      step.getBoundingClientRect = () => ({ top: tops[index], height: 700, width: 800, bottom: 0, left: 0, right: 0, x: 0, y: 0, toJSON: () => ({}) })
    })
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => (run(0), 1))
    fireEvent.scroll(document)
    expect(screen.getByRole('link', { name: '반죽하기' })).toHaveAttribute('aria-current', 'step')
    expect(screen.getByRole('link', { name: '그릇 세기' })).not.toHaveAttribute('aria-current')
    vi.restoreAllMocks()
  })

  it('누르면 그 항목으로 가고 초점이 그 제목에 선다', () => {
    const go = vi.fn()
    Element.prototype.scrollIntoView = go
    render(<LandingSteps title="밤 9시부터" items={items} />)
    fireEvent.click(screen.getByRole('link', { name: '재우기' }))
    expect(go).toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 3, name: '열두 시간 재워요.' })).toHaveFocus()
  })

  it('누른 항목은 화면이 가는 동안 지금 항목으로 남고, 도착한 뒤 스크롤하면 다시 자리를 따른다', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const { container } = render(<LandingSteps title="밤 9시부터" items={items} />)
    container.querySelectorAll('.kit-land-step').forEach((step, index) => {
      step.getBoundingClientRect = () => ({ top: -900 + index * 700 + (index === 2 ? 5000 : 0), height: 700, width: 800, bottom: 0, left: 0, right: 0, x: 0, y: 0, toJSON: () => ({}) })
    })
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => (run(0), 0))
    const last = screen.getByRole('link', { name: '재우기' })
    fireEvent.click(last)
    fireEvent.scroll(document)
    expect(last).toHaveAttribute('aria-current', 'step')
    fireEvent(document, new Event('scrollend'))
    expect(last).toHaveAttribute('aria-current', 'step')
    fireEvent.scroll(document)
    expect(last).not.toHaveAttribute('aria-current')
    vi.restoreAllMocks()
  })
})

describe('LandingLine — 조작 한 줄', () => {
  it('고르면 답이 바뀌고 낭독 영역이 그 답을 말한다', () => {
    render(
      <LandingLine
        title="반죽할 시간을 알려요."
        name="반죽 알림"
        legend="반죽 알림 시각"
        options={[
          { value: 'night', label: '전날 밤 9시', say: '오늘 밤 9시에 알려요.' },
          { value: 'dawn', label: '당일 새벽 5시', say: '내일 새벽 5시에 알려요.' },
        ]}
      />,
    )
    expect(screen.getByRole('radio', { name: '전날 밤 9시' })).toBeChecked()
    expect(screen.getByRole('status')).toHaveTextContent('오늘 밤 9시에 알려요.')
    fireEvent.click(screen.getByRole('radio', { name: '당일 새벽 5시' }))
    expect(screen.getByRole('status')).toHaveTextContent('내일 새벽 5시에 알려요.')
    expect(screen.getByRole('group', { name: '반죽 알림 시각' })).toBeInTheDocument()
  })
})

describe('LandingFeeSeats — 사람 수에 따라 셈하는 칸', () => {
  const seats = () => render(<LandingFeeSeats title="한 사람에 월 4,000원이에요." name="성수 국수집" each={4000} initial={3} max={30} aside={[{ name: '거래처', note: '표만 봐요', value: 0 }]} />)

  it('늘리고 줄이면 낼 돈이 바뀌고 한 문장으로 알린다', () => {
    const { container } = seats()
    expect(container.querySelector('.kit-land-seats-sum')).toHaveTextContent('12,000원')
    fireEvent.click(screen.getByRole('button', { name: '한 명 늘리기' }))
    expect(screen.getByRole('status')).toHaveTextContent('4명이면 한 달 16,000원')
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('직접 적을 수 있고, 적다 지운 빈 칸은 나갈 때 앞의 수로 돌아온다', () => {
    seats()
    const box = screen.getByRole('textbox', { name: '사람 수' })
    fireEvent.change(box, { target: { value: '' } })
    expect(box).toHaveValue('')
    fireEvent.blur(box)
    expect(box).toHaveValue('3')
    fireEvent.change(box, { target: { value: '99' } })
    fireEvent.blur(box)
    expect(box).toHaveValue('30')
  })

  it('끝에 닿은 단추는 초점을 잃지 않게 aria-disabled로 막는다', () => {
    render(<LandingFeeSeats title="요금" name="가게" each={4000} initial={1} />)
    const less = screen.getByRole('button', { name: '한 명 줄이기' })
    expect(less).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(less)
    expect(screen.getByRole('textbox', { name: '사람 수' })).toHaveValue('1')
  })

  it('위아래 화살표로도 바뀐다', () => {
    seats()
    const box = screen.getByRole('textbox', { name: '사람 수' })
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    expect(box).toHaveValue('4')
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    expect(box).toHaveValue('2')
  })
})

describe('LandingSignRow — 물건 안의 신청 칸', () => {
  const row = (onSubmit = vi.fn()) => {
    render(
      <LandingSignRow
        fields={[{ name: 'shop', label: '가게 이름', value: '성수 국수집', check: (text) => (text.trim() ? undefined : '가게 이름을 적어 주세요') }]}
        action="한 달 써 보기"
        done={(values) => `${values.shop} 반죽표를 만들었어요`}
        onSubmit={onSubmit}
      />,
    )
    return onSubmit
  }

  it('채운 값이 이미 있고, 누르면 그 칸이 바뀌어 됐다고 답한다', () => {
    const onSubmit = row()
    expect(screen.getByRole('textbox', { name: '가게 이름' })).toHaveValue('성수 국수집')
    fireEvent.click(screen.getByRole('button', { name: '한 달 써 보기' }))
    expect(onSubmit).toHaveBeenCalledWith({ shop: '성수 국수집' })
    expect(screen.getByRole('status')).toHaveTextContent('성수 국수집 반죽표를 만들었어요')
    expect(screen.queryByRole('textbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '고쳐 적기' }))
    expect(screen.getByRole('textbox', { name: '가게 이름' })).toHaveFocus()
  })

  it('빈 칸이면 보내지 않고 그 칸으로 초점을 옮겨 까닭을 말한다', () => {
    const onSubmit = row()
    const box = screen.getByRole('textbox', { name: '가게 이름' })
    fireEvent.change(box, { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: '한 달 써 보기' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(box).toHaveFocus()
    expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(box).toHaveAccessibleDescription('가게 이름을 적어 주세요')
  })

  it('보내는 동안 버튼이 그렇다고 말하고, 칸은 잠기고, 또 눌러도 한 번만 보낸다', async () => {
    let finish = () => {}
    const onSubmit = row(vi.fn(() => new Promise<void>((ok) => (finish = ok))))
    fireEvent.click(screen.getByRole('button', { name: '한 달 써 보기' }))
    const button = screen.getByRole('button', { name: '보내는 중' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button.closest('form')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('textbox', { name: '가게 이름' })).toHaveAttribute('readonly')
    fireEvent.click(button)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    await act(async () => finish())
    expect(screen.getByRole('status')).toHaveTextContent('성수 국수집 반죽표를 만들었어요')
    expect(screen.getByRole('button', { name: '고쳐 적기' })).toHaveAccessibleDescription('성수 국수집 반죽표를 만들었어요')
  })

  it('보내지 못하면 줄 전체의 일로 알린다 — 맞게 적은 칸을 틀렸다고 하지 않는다', async () => {
    row(vi.fn(() => Promise.reject(new Error('끊김'))))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '한 달 써 보기' }))
    })
    expect(screen.getByRole('alert')).toHaveTextContent('보내지 못했어요. 다시 눌러 주세요')
    const box = screen.getByRole('textbox', { name: '가게 이름' })
    expect(box).not.toHaveAttribute('aria-invalid')
    expect(box).toHaveValue('성수 국수집')
    expect(screen.getByRole('button', { name: '한 달 써 보기' })).toBeInTheDocument()
  })
})

describe('나머지 구역', () => {
  it('안 되던 날은 차례가 있는 목록이고, 전과 후는 이름을 단 두 묶음이다', () => {
    render(
      <LandingBefore
        title="지난 토요일은 1시에 면이 떨어졌어요."
        scenes={[{ when: '금요일 밤 9시', view, viewLabel: '냉장고에 붙인 쪽지', say: '40그릇쯤으로 반죽했어요.' }]}
        shift={{ before: { name: '쪽지로 정하던 날', view, viewLabel: '쪽지' }, after: { name: '반죽표로 정한 날', view, viewLabel: '반죽표' } }}
      />,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('group', { name: '쪽지로 정하던 날' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: '반죽표로 정한 날' })).toBeInTheDocument()
  })

  it('벽의 결과물은 하나도 빠지지 않고, 폰에 남길 셋이 표시된다', () => {
    const items = Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, view: <p>표 {index}</p> }))
    const { container } = render(<LandingWall title="가게마다 다른 표" items={items} columns={4} />)
    expect(container.querySelectorAll('.kit-land-wall-item')).toHaveLength(8)
    expect([...container.querySelectorAll('[data-phone]')].map((node) => node.textContent).sort()).toEqual(['표 0', '표 1', '표 2'])
  })

  it('벽은 옅은 회색 위에 서고, 열의 어긋남은 받은 값이 있을 때만 적는다', () => {
    const items = Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, view: <p>표 {index}</p> }))
    const { container, rerender } = render(<LandingWall title="가게마다 다른 표" items={items} />)
    const columns = () => [...container.querySelectorAll<HTMLElement>('.kit-land-wall-col')].map((node) => node.style.getPropertyValue('--kit-land-wall-shift'))
    expect(container.querySelector('section')).toHaveAttribute('data-face', 'canvas')
    expect(columns()).toEqual(['', '', '', '', ''])
    rerender(<LandingWall title="가게마다 다른 표" items={items} face="plain" shifts={[0, 60]} />)
    expect(container.querySelector('section')).not.toHaveAttribute('data-face')
    expect(columns()).toEqual(['0px', '60px', '0px', '60px', '0px'])
  })

  it('큰 한마디는 글자 폭을 CSS에 넘겨 좁은 칸에서도 넘치지 않는다', () => {
    const { container } = render(
      <LandingBefore
        title="세 번 물었어요."
        scenes={[
          { when: '금요일', mark: '월요일 9시', struck: true, say: '안 돼요.' },
          { when: '토요일', view, say: '줄이 길었어요.' },
          { when: '일요일', mark: '1시간 20분', say: '한 벌을 찾은 시간이에요.' },
        ]}
      />,
    )
    const widths = screen.getAllByRole('listitem').map((node) => node.style.getPropertyValue('--kit-land-mark-em'))
    expect(widths.map((width) => Number(width) > 4)).toEqual([true, false, true])
    expect(container.querySelector('.kit-land-scene-mark > s')).toHaveTextContent('월요일 9시')
  })

  it('닫는 장면의 둘째 행동은 윤곽선이다 — 채운 버튼은 하나', () => {
    render(<LandingClosing title="내일 반죽부터" actions={[{ label: '반죽표 만들기', href: '#a' }, { label: '예시 보기', href: '#b' }]} />)
    expect(screen.getByRole('link', { name: '반죽표 만들기' })).not.toHaveClass('kit-button-outline')
    expect(screen.getByRole('link', { name: '예시 보기' })).toHaveClass('kit-button', 'kit-button-outline')
  })

  it('기록과 요금은 이름과 값이 짝지어진 목록이다', () => {
    const { container } = render(
      <>
        <LandingRecords title="12월의 성수 국수집" items={[{ value: '1,284', unit: '그릇', text: '12월에 삶은 그릇' }]} />
        <LandingFeeTable title="요금" price="19,000" unit="원" rows={[{ label: '직원', value: '몇 명이든 같아요' }]} />
        <LandingFeeFaces title="요금" faces={[{ price: '0', unit: '원', text: '가게 하나' }, { price: '9,900', unit: '원', text: '두 번째 가게부터' }]} />
        <LandingEssay title="왜 만들었나요" paragraphs={['첫 문단이에요.']} sign="성수 국수집 주방에서" />
      </>,
    )
    expect(container.querySelectorAll('dl')).toHaveLength(2)
    expect(screen.getByRole('region', { name: '왜 만들었나요' })).toBeInTheDocument()
  })

  it('닫는 장면의 빈칸은 이름이 있는 입력칸이고, 답은 낭독된다', () => {
    const onChange = vi.fn()
    render(
      <>
        <LandingClosing title={<>내일 <LandingBlank label="내일 팔 그릇 수" value="42" onChange={onChange} /> 그릇</>} answer={{ value: '5,460g', note: '오늘 밤 9시까지 반죽해요' }} />
        <LandingLowClosing title="오늘 밤부터 써 보세요" action={{ label: '반죽표 만들기', href: '#start' }} />
        <LandingEndFooter brand="반죽표" links={[{ label: '요금', href: '#fee' }]} help={['고객센터 평일 10시부터 6시']} policies={[{ label: '개인정보처리방침', href: '#privacy', strong: true }]} legal="소개용으로 지은 가상의 서비스예요." />
      </>,
    )
    fireEvent.change(screen.getByRole('textbox', { name: '내일 팔 그릇 수' }), { target: { value: '50' } })
    expect(onChange).toHaveBeenCalledWith('50')
    expect(screen.getByRole('status')).toHaveTextContent('5,460g')
    expect(screen.getByRole('link', { name: '반죽표 만들기' })).toBeInTheDocument()
    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: '개인정보처리방침' })).toBeInTheDocument()
  })
})

/* ---------------- CSS의 바닥 ---------------- */

describe('screen-kit-landing-sections.css', () => {
  it('45KB를 넘지 않고, 화면 폭 대신 화면 틀의 폭을 본다', () => {
    expect(Buffer.byteLength(css)).toBeLessThan(45 * 1024)
    expect(bare).toContain('@container kit (min-width: 901px)')
    expect(bare).not.toMatch(/\d(vw|vh)\b/)
  })

  it('색 면 위의 초점 링은 정한 색이다 — currentcolor면 뒤집힌 버튼에서 바탕색이 된다', () => {
    expect(bare).not.toMatch(/--focus-ring-color:\s*currentcolor/i)
    expect(bare.match(/--focus-ring-color:\s*var\(--_text\)/g)).toHaveLength(2)
  })

  it('강제 색에서 지금 항목의 선을 넓은 화면 규칙이 다시 덮지 않는다', () => {
    const forced = bare.slice(bare.indexOf('@media (forced-colors: active)'), bare.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(forced).toContain('.kit-land-toc .kit-land-toc-link::after')
  })

  it('동작 줄이기·강제 색 블록이 있고 덮개·흐림·그라데이션이 없다', () => {
    expect(bare).toContain('@media (prefers-reduced-motion: reduce)')
    expect(bare).toContain('@media (forced-colors: active)')
    expect(bare).not.toMatch(/gradient\(|backdrop-filter|blur\(/)
  })

  it('suta 검사에서 error와 warn이 없다', () => {
    const tsx = readFileSync(resolve(assetsDir, 'ScreenKitLandingSections.tsx'), 'utf8')
    const found = auditAll([
      { file: 'screen-kit-landing-sections.css', text: css },
      { file: 'ScreenKitLandingSections.tsx', text: tsx },
    ])
    expect(found).toEqual([])
  })
})
