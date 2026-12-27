import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { SiteHeroHeader, SiteHeroObject } from '@skills/screen-kit/assets/ScreenKitSiteHeroes'
import { SiteBoard, SiteClosing, boardHeadBeside, type SiteBoardColumn } from '@skills/screen-kit/assets/ScreenKitSiteSections'

/* 사진의 높이가 값인 메뉴판(SiteBoard), 물건이 글자 사이를 지나는 첫 화면(copy="reach"), 통째로 따라오는 머리(stick) */

const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets/screen-kit-site-sections.css'), 'utf8')
const photo = { src: 'bibim.webp', alt: '' }
const COLUMNS: SiteBoardColumn[] = [
  {
    amount: 3,
    unit: '분',
    label: '3분 삶는 국수',
    items: [
      { id: 'bibim', name: '비빔국수', price: '7,200원', originalPrice: '9,000원', discount: '20%', note: '열무김치를 올려요', href: '/menu/bibim', photo },
      { id: 'janchi', name: '잔치국수', price: '7,000원', href: '/menu/janchi', photo },
    ],
  },
  {
    amount: 8,
    unit: '분',
    label: '8분 삶는 만두',
    items: [
      { id: 'mandu', name: '손만두', price: '7,500원', note: '아침마다 빚어요', photo },
      { id: 'haemul', name: '해물만두', price: '9,500원', photo, soldOut: '오늘은 다 팔렸어요' },
    ],
    more: { title: '부쳐서 내는 전', items: [{ id: 'gamja', name: '감자전', price: '9,000원', photo }] },
  },
]

describe('높이가 값인 메뉴판', () => {
  it('첫 묶음이 가장 높은 묶음의 절반보다 낮으면 제목이 그 위의 빈 곳에 선다', () => {
    expect(boardHeadBeside([3, 6, 8])).toBe(true)
    expect(boardHeadBeside([5, 6, 8])).toBe(false)
    expect(boardHeadBeside([8, 6, 3])).toBe(false)
    expect(boardHeadBeside([])).toBe(false)
  })

  it('사진의 높이는 묶음의 수와 가장 큰 수의 비로 정해진다', () => {
    const { container } = render(<SiteBoard title="면마다 삶는 시간이 달라요" columns={COLUMNS} />)
    const columns = [...container.querySelectorAll<HTMLElement>('.kit-site-board-col')]
    expect(columns.map((column) => column.style.getPropertyValue('--kit-site-board-at'))).toEqual(['3', '8'])
    expect(container.querySelector<HTMLElement>('.kit-site-board')?.style.getPropertyValue('--kit-site-board-max')).toBe('8')
    expect(css).toMatch(/--kit-site-board-at\) \* var\(--_per\)/)
  })

  it('묶음의 이름을 낭독하고, 값은 정가와 할인을 읽은 뒤 실제 값으로 끝난다', () => {
    render(<SiteBoard title="메뉴" columns={COLUMNS} />)
    expect(screen.getByRole('heading', { level: 3, name: '3분 삶는 국수' })).toBeInTheDocument()
    const row = screen.getByRole('link', { name: '비빔국수' }).closest('li')
    expect(row).toHaveTextContent(/정가 9,000원 20% 할인 7,200원/)
    expect(row).toHaveTextContent('열무김치를 올려요')
  })

  it('담기는 고른 메뉴를 넘기고, 다 팔린 메뉴에는 담기 대신 까닭이 선다', () => {
    const onAdd = vi.fn()
    render(<SiteBoard title="메뉴" columns={COLUMNS} onAdd={onAdd} />)
    fireEvent.click(screen.getByRole('button', { name: '감자전 담기' }))
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'gamja' }))
    expect(screen.queryByRole('button', { name: '해물만두 담기' })).toBeNull()
    expect(screen.getByRole('heading', { level: 4, name: '해물만두' }).closest('li')).toHaveTextContent('오늘은 다 팔렸어요')
  })
})

describe('물건이 글자 사이를 지나는 첫 화면', () => {
  it('제목은 한 번만 읽히고, 글자 앞에 겹치는 사진은 낭독하지 않는다', () => {
    const { container } = render(<SiteHeroObject copy="reach" title={'3\n분'} object={{ src: 'lift.webp', alt: '젓가락으로 들어 올린 잔치국수' }} front="inset(0 0 0 30%)" />)
    expect(screen.getByRole('heading', { level: 1, name: '3 분' })).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(container.querySelectorAll('.kit-site-photo img[src="lift.webp"]')).toHaveLength(2)
    expect(container.querySelector<HTMLElement>('.kit-site-hero')?.style.getPropertyValue('--kit-site-front')).toBe('inset(0 0 0 30%)')
  })
})

describe('통째로 따라오는 머리', () => {
  it('픽업 칩과 장바구니를 하나만 두고, 지나면 붙는 머리는 두지 않는다', () => {
    const { container } = render(
      <div className="kit-screen">
        <SiteHeroHeader stick brand="성수 국수집" pickup={{ place: '성수점', time: '오늘 12:40 픽업' }} cart={{ href: '/cart', count: 2 }} />
        <section className="kit-site-hero" />
      </div>,
    )
    expect(container.querySelector('.kit-site-pass')).toBeNull()
    expect(container.querySelectorAll('.kit-site-pick')).toHaveLength(1)
    expect(container.querySelector('.kit-site-head')).toHaveClass('kit-site-head-over', 'kit-site-head-stick')
  })
})

describe('닫는 장면의 글 자리', () => {
  it('사진의 위쪽이 비었으면 글을 위로 올린다', () => {
    const { container } = render(<SiteClosing title="3분이면 나가요" photo={photo} at="start" action={{ label: '담기' }} />)
    expect(container.querySelector('.kit-site-closing')).toHaveAttribute('data-at', 'start')
    expect(within(container).getByRole('button', { name: '담기' })).toBeInTheDocument()
  })
})
