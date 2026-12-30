import { useState } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ShopFinder, ShopFindWords, ShopFoot, ShopHead } from '@skills/screen-kit/assets/ScreenKitShopHead'

const links = [
  { label: '펜던트', href: '#pendant', current: true },
  { label: '스탠드', href: '#stand' },
]
const lamps = [
  { name: '낮은 갓', note: '지름 32cm', href: '#low' },
  { name: '높은 갓', note: '지름 18cm', href: '#tall' },
]
const art = (
  <svg viewBox="0 0 40 10">
    <path d="M0 0h40v10H0Z" />
  </svg>
)

const CentreShop = ({ added = null, onClose }: { added?: { key: number; name: string; detail: string } | null; onClose?: () => void }) => {
  const [words, setWords] = useState('')
  const hits = lamps.filter((lamp) => words && lamp.name.includes(words))
  return (
    <>
      <ShopHead
        look="centre"
        logo={{ name: '저녁 조명', art }}
        links={links}
        cart={{ href: '#bag', count: 2 }}
        added={added}
        onAddedClose={onClose}
        find={<ShopFindWords label="이름이나 지름" value={words} onChange={setWords} hits={hits} none="그런 조명은 없어요" />}
      />
      <main>본문</main>
    </>
  )
}

afterEach(cleanup)

describe('ShopHead — 이름이 가운데', () => {
  it('그린 이름은 그림으로 숨기고 이름은 글자로 읽힌다. 그림이 없으면 글자로 선다', () => {
    const { rerender } = render(<ShopHead look="centre" logo={{ name: '저녁 조명', art }} links={links} find={null} />)
    const logo = screen.getByRole('link', { name: '저녁 조명' })
    expect(logo.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull()
    rerender(<ShopHead look="centre" logo={{ name: '저녁 조명' }} links={links} find={null} />)
    expect(screen.getByRole('link', { name: '저녁 조명' }).querySelector('svg')).toBeNull()
  })

  it('찾기를 누르면 칸이 열려 초점이 들어가고, Esc면 닫히며 단추로 돌아온다', () => {
    render(<CentreShop />)
    const opener = screen.getByRole('button', { name: '찾기' })
    expect(opener.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('searchbox')).toBeNull()
    fireEvent.click(opener)
    expect(opener.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(screen.getByRole('searchbox', { name: '이름이나 지름' }))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('밖을 누르면 닫히고, 찾은 것을 누르면 가면서 닫힌다', () => {
    render(<CentreShop />)
    fireEvent.click(screen.getByRole('button', { name: '찾기' }))
    fireEvent.pointerDown(screen.getByText('본문'))
    expect(screen.queryByRole('searchbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '찾기' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '갓' } })
    fireEvent.click(screen.getByRole('link', { name: /높은 갓/ }))
    expect(screen.queryByRole('searchbox')).toBeNull()
  })

  it('Enter는 첫 결과로 간다. 찾은 것이 없으면 그렇다고 말한다', () => {
    render(<CentreShop />)
    fireEvent.click(screen.getByRole('button', { name: '찾기' }))
    const input = screen.getByRole('searchbox')
    fireEvent.change(input, { target: { value: '갓' } })
    const went = vi.fn((event: Event) => event.preventDefault())
    screen.getByRole('link', { name: /낮은 갓/ }).addEventListener('click', went)
    fireEvent.submit(input.closest('form')!)
    expect(went).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: '찾기' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '촛대' } })
    expect(within(screen.getByRole('search')).getByRole('status').textContent).toBe('그런 조명은 없어요')
  })

  it('폰에서도 갈래에 갈 수 있게 찾는 칸 안에 갈래가 함께 있다', () => {
    render(<CentreShop />)
    fireEvent.click(screen.getByRole('button', { name: '찾기' }))
    expect(screen.getAllByRole('link', { name: '스탠드' })).toHaveLength(2)
  })

  it('장바구니는 글자와 수로, 아이콘이면 낭독 글자로 읽힌다', () => {
    const { rerender } = render(<ShopHead look="centre" logo={{ name: '저녁 조명' }} links={links} cart={{ href: '#bag', count: 2 }} find={null} />)
    expect(screen.getByRole('link', { name: /^장바구니 2 ?개$/ }).querySelector('svg')).toBeNull()
    rerender(<ShopHead look="centre" tools="icon" logo={{ name: '저녁 조명' }} links={links} cart={{ href: '#bag', count: 2 }} find={null} />)
    expect(screen.getByRole('link', { name: /^장바구니 2 ?개$/ }).querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', { name: '찾기' }).querySelector('svg')).not.toBeNull()
  })

  it('담은 알림은 처음부터 있던 낭독 영역에 들어오고, 찾기를 열면 먼저 접힌다', () => {
    const onClose = vi.fn()
    const { rerender } = render(<CentreShop onClose={onClose} />)
    const live = screen.getAllByRole('status').at(-1)!
    expect(live.textContent).toBe('')
    rerender(<CentreShop added={{ key: 1, name: '낮은 갓', detail: '1개 담았어요' }} onClose={onClose} />)
    expect(live.textContent).toContain('낮은 갓')
    fireEvent.keyDown(within(live).getByRole('link'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(screen.getByRole('link', { name: /^장바구니 2 ?개$/ }))
    fireEvent.click(screen.getByRole('button', { name: '찾기' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('ShopHead — 두 층', () => {
  const Finder = ({ onSubmit }: { onSubmit?: () => void }) => {
    const [size, setSize] = useState('')
    const [words, setWords] = useState('')
    return (
      <ShopHead
        look="finder"
        logo={{ name: '저녁 조명', art }}
        links={links}
        cart={{ href: '#bag', count: 0 }}
        find={
          <ShopFinder
            fields={[{ name: 'size', label: '지름', value: size, onChange: setSize, options: [{ value: '', label: '전체' }, { value: '18', label: '18cm' }] }]}
            words={{ label: '이름', value: words, onChange: setWords }}
            onSubmit={onSubmit}
          />
        }
      />
    )
  }

  it('찾는 칸은 열지 않아도 늘 서 있고, 칸마다 이름이 있다', () => {
    const onSubmit = vi.fn()
    render(<Finder onSubmit={onSubmit} />)
    const form = screen.getByRole('search', { name: '상품 찾기' })
    fireEvent.change(within(form).getByRole('combobox', { name: '지름' }), { target: { value: '18' } })
    expect((within(form).getByRole('combobox', { name: '지름' }) as HTMLSelectElement).value).toBe('18')
    fireEvent.change(within(form).getByRole('searchbox', { name: '이름' }), { target: { value: '갓' } })
    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('폰 메뉴는 열고 닫히며, Esc면 단추로 돌아온다', () => {
    render(<Finder />)
    const menu = screen.getByRole('button', { name: '메뉴' })
    expect(screen.getAllByRole('link', { name: '스탠드' })).toHaveLength(1)
    fireEvent.click(menu)
    expect(menu.getAttribute('aria-expanded')).toBe('true')
    const opened = screen.getAllByRole('link', { name: '스탠드' })
    expect(opened).toHaveLength(2)
    fireEvent.keyDown(opened[1], { key: 'Escape' })
    expect(menu.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(menu)
  })
})

describe('ShopFoot', () => {
  const base = { say: '저녁마다 켜는 불', phone: '02-6010-4477', legal: '상호 저녁 조명', policies: [{ label: '이용약관', href: '#terms' }, { label: '개인정보처리방침', href: '#privacy', strong: true }] }

  it('어느 모습이든 전화·사업자 정보·약관 링크가 있다 — 그린 이름이 없어도', () => {
    const photo = { src: 'close.webp', alt: '' }
    for (const logo of [{ name: '저녁 조명', art }, { name: '저녁 조명' }]) {
      for (const look of ['name', 'cloth'] as const) {
        const { unmount } = render(look === 'cloth' ? <ShopFoot look="cloth" photo={photo} logo={logo} {...base} /> : <ShopFoot look="name" logo={logo} {...base} />)
        const foot = screen.getByRole('contentinfo')
        expect(within(foot).getByRole('link', { name: '02-6010-4477' }).getAttribute('href')).toBe('tel:0260104477')
        expect(foot.textContent).toContain('상호 저녁 조명')
        expect(within(foot).getByRole('link', { name: '개인정보처리방침' }).hasAttribute('data-strong')).toBe(true)
        expect(within(foot).getByRole('link', { name: '저녁 조명' })).toBeTruthy()
        unmount()
      }
    }
  })

  it('사진 위의 글자는 사진이 새하얘도 4.5:1을 넘는다', () => {
    const css = readFileSync(resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets/screen-kit-shop-head.css'), 'utf8')
    const shade = Number(css.match(/--kit-shop-shade, (\d+)%/)![1]) / 100
    const sub = Number(css.match(/--kit-shop-on-photo-sub, color-mix\(in srgb, var\(--kit-site-on-photo, #fff\) (\d+)%/)![1]) / 100
    const light = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    const contrast = (light(sub) + 0.05) / (light(1 - shade) + 0.05)
    expect(contrast).toBeGreaterThanOrEqual(4.5)
  })
})
