import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { SiteApplyBar, SiteChoices } from '@skills/screen-kit/assets/ScreenKitSite'
import { pickupFolds, SiteHeroScene } from '@skills/screen-kit/assets/ScreenKitSiteHeroes'
import { SiteAnswer, SiteBoard, SiteClosing, SiteDates, type SiteBoardColumn } from '@skills/screen-kit/assets/ScreenKitSiteSections'
import { deliveryAfter, withObject } from '../demos/screen-kit/siteData'

/* 폭 전체 사진에 선 단계(SiteDates photo), 버튼이 있는 장면(SiteHeroScene action), 오른쪽에 제목이 서는 닫는 장면(SiteClosing at="side"),
 * 폰에서 담은 뒤의 아래 바(SiteApplyBar added), 접히는 픽업 줄 */

const photo = { src: 'pot.webp', alt: '김이 오르는 냄비' }

describe('폭 전체 사진에 선 단계', () => {
  const days = [
    { date: 'PT0M', mark: '0:00', note: '면을 넣어요' },
    { date: 'PT3M', mark: '3:00', note: '면을 건져요' },
  ]

  it('사진이 있으면 장면이 되고, 단계의 순서와 덧붙인 사실은 그대로다', () => {
    render(<SiteDates title="면을 넣고 3분" photo={photo} days={days} notes={[{ label: '칼국수', value: '6:00에 건져요' }]} />)
    const section = screen.getByRole('region', { name: '면을 넣고 3분' })
    expect(section).toHaveAttribute('data-photo', 'scene')
    expect(section).toHaveAttribute('data-ink', 'light')
    expect(within(section).getByRole('img', { name: '김이 오르는 냄비' })).toBeInTheDocument()
    expect(within(section).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['0:00 면을 넣어요', '3:00 면을 건져요'])
    expect(section).toHaveTextContent('6:00에 건져요')
  })

  it('사진이 없으면 흰 바탕의 날짜 줄 그대로다', () => {
    render(<SiteDates title="이번 주" days={days} />)
    const section = screen.getByRole('region', { name: '이번 주' })
    expect(section).not.toHaveAttribute('data-photo')
    expect(section).not.toHaveAttribute('data-ink')
  })
})

describe('장면과 이름의 버튼', () => {
  it('고르는 줄이 누르는 것임을 화살표로 보이고, 폰에는 줄 아래에 버튼 하나가 선다', () => {
    const { container } = render(
      <SiteHeroScene title="집에서도 3분" photo={photo} lanes={[{ name: '2인 세트', value: '14,900원', href: '#start' }, { name: '4인 세트', value: '26,900원' }]} action={{ label: '14,900원으로 시작하기', href: '#start' }} />,
    )
    const lanes = [...container.querySelectorAll('.kit-site-lane')]
    expect(lanes[0]!.querySelector('.kit-site-lane-go')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('link', { name: '14,900원으로 시작하기' })).toHaveClass('kit-site-scene-act')
  })
})

describe('고르면 바뀌는 답', () => {
  const options = [
    { value: 'wed', label: '수', labelRest: '요일', when: '수요일에 신청하면', answer: ['금요일 새벽'], extra: '이번 금요일은 쉬어요' },
    { value: 'sat', label: '토', labelRest: '요일', when: '토요일에 신청하면', answer: ['화요일 새벽'] },
  ]

  it('여는 말이 없으면 칸 묶음의 이름이 구역의 이름이 된다', () => {
    render(<SiteAnswer legend="신청하는 요일" options={options} />)
    const section = screen.getByRole('region', { name: '신청하는 요일' })
    expect(within(section).getByRole('heading', { level: 2, name: '신청하는 요일' })).toBeInTheDocument()
    expect(within(section).getByRole('group', { name: '신청하는 요일' })).toBeInTheDocument()
  })

  it('그 답에만 딸린 말은 답과 함께 읽히고, 다른 칸을 고르면 사라진다', () => {
    render(<SiteAnswer title="언제 와요?" legend="요일" options={options} />)
    expect(screen.getByRole('status')).toHaveTextContent('이번 금요일은 쉬어요')
    fireEvent.click(screen.getByRole('radio', { name: /토/ }))
    expect(screen.getByRole('status')).not.toHaveTextContent('이번 금요일은 쉬어요')
  })
})

describe('높이가 값인 메뉴판의 줄', () => {
  const columns = (note?: string): SiteBoardColumn[] => [
    { amount: 3, unit: '분', label: '3분', items: [{ id: 'a', name: '잔치국수', price: '7,000원', note: '멸치 육수예요', photo }] },
    { amount: 8, unit: '분', label: '8분', items: [{ id: 'b', name: '손만두', price: '7,500원', note, photo }, { id: 'c', name: '해물만두', price: '9,500원', photo, soldOut: '오늘은 다 팔렸어요' }] },
  ]

  it('큰 메뉴의 설명은 모든 묶음에 있을 때만 보인다 — 하나만 세 줄이면 첫 구분선이 어긋난다', () => {
    const { rerender, container } = render(<SiteBoard title="메뉴" columns={columns()} />)
    expect(container).not.toHaveTextContent('멸치 육수예요')
    rerender(<SiteBoard title="메뉴" columns={columns('여덟 분 쪄요')} />)
    expect(container).toHaveTextContent('멸치 육수예요')
    expect(container).toHaveTextContent('여덟 분 쪄요')
  })

  it('다 팔린 줄은 값 자리에 까닭을 적어 다른 줄과 높이가 같다', () => {
    render(<SiteBoard title="메뉴" columns={columns()} />)
    const row = screen.getByRole('heading', { level: 4, name: '해물만두' }).closest('li')!
    expect(row).toHaveTextContent('오늘은 다 팔렸어요')
    expect(row).not.toHaveTextContent('9,500원')
  })
})

describe('닫는 장면의 오른쪽 제목', () => {
  it('물건이 왼쪽 절반에 있는 사진은 글이 오른쪽에 선다', () => {
    const { container } = render(<SiteClosing title="3분 뒤에 건져요" photo={photo} at="side" action={{ label: '담기' }} />)
    expect(container.querySelector('.kit-site-closing')).toHaveAttribute('data-at', 'side')
  })
})

describe('사진 칸의 보조 글', () => {
  it('사진 칸은 이름 아래에 한 마디를 더 적는다', () => {
    render(<SiteChoices legend="첫 국수" name="noodle" kind="photo" value="kal" onChange={() => {}} options={[{ value: 'kal', label: '칼국수', detail: '6분', photo }]} />)
    expect(screen.getByRole('radio', { name: /칼국수 6분/ })).toBeInTheDocument()
  })
})

describe('접히는 픽업 줄', () => {
  it('첫 화면을 지나 내려가면 접고, 위로 올리면 다시 편다', () => {
    expect(pickupFolds({ passed: true, moved: 40, folded: false })).toBe(true)
    expect(pickupFolds({ passed: true, moved: -40, folded: true })).toBe(false)
  })

  it('첫 화면 안에서는 늘 펴 두고, 손끝의 작은 떨림에는 그대로다', () => {
    expect(pickupFolds({ passed: false, moved: 40, folded: true })).toBe(false)
    expect(pickupFolds({ passed: true, moved: 3, folded: false })).toBe(false)
    expect(pickupFolds({ passed: true, moved: -3, folded: true })).toBe(true)
  })
})

describe('담은 뒤의 아래 바', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const bar = (added: { key: number; message: string } | null) => <SiteApplyBar afterId="top" untilId="end" strong="16,000원" sub="담은 메뉴 2개" action={{ label: '장바구니 보기', href: '/cart' }} added={added} />

  it('담은 이름을 잠깐 보인 뒤 개수로 돌아오고, 그동안에는 어디에서든 바가 선다', () => {
    const { container, rerender } = render(bar(null))
    const root = container.querySelector('.kit-site-bar')!
    expect(root).not.toHaveAttribute('data-on')
    rerender(bar({ key: 1, message: '닭칼국수를 담았어요' }))
    expect(root).toHaveAttribute('data-on')
    expect(root).toHaveTextContent('닭칼국수를 담았어요')
    expect(root).not.toHaveTextContent('담은 메뉴 2개')
    act(() => vi.advanceTimersByTime(1500))
    expect(root).toHaveTextContent('담은 메뉴 2개')
    expect(root).not.toHaveTextContent('닭칼국수를 담았어요')
    expect(root).toHaveAttribute('data-on')
    rerender(bar(null))
    expect(root).not.toHaveAttribute('data-on')
  })

  it('같은 메뉴를 또 담으면 처음부터 다시 보인다', () => {
    const { container, rerender } = render(bar({ key: 1, message: '잔치국수를 담았어요' }))
    act(() => vi.advanceTimersByTime(1500))
    expect(container).toHaveTextContent('담은 메뉴 2개')
    rerender(bar({ key: 2, message: '잔치국수를 담았어요' }))
    expect(container).toHaveTextContent('잔치국수를 담았어요')
  })
})

describe('가게의 사실', () => {
  it('신청한 요일 다음의 배송일이 쉬는 날이면 그다음 배송일로 넘긴다', () => {
    // 오늘은 2026-12-26 토요일이고, 1월 1일 금요일은 쉰다
    expect(['tue', 'wed', 'thu'].map((id) => deliveryAfter(id))).toEqual(Array(3).fill({ day: 'fri', off: '2027-01-01', date: '2027-01-05' }))
    expect(deliveryAfter('sat')).toEqual({ day: 'tue', date: '2026-12-29' })
    expect(deliveryAfter('mon')).toEqual({ day: 'tue', date: '2026-12-29' })
    expect(deliveryAfter('fri')).toEqual({ day: 'tue', date: '2027-01-05' })
  })

  it('이름 뒤의 을·를은 끝 글자의 받침을 따른다', () => {
    expect(withObject('닭칼국수')).toBe('닭칼국수를')
    expect(withObject('감자전 3장')).toBe('감자전 3장을')
  })
})
