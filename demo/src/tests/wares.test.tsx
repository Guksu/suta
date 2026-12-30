import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { DemoLangContext } from '../demoLang'
import { WareScreen } from '../demos/screen-kit/WareScreen'
import { WaresScreen } from '../demos/screen-kit/WaresScreen'
import { WARES } from '../demos/screen-kit/wareData'
import { SHAPES, WALL_PHONE, WALL_WIDE } from '../demos/screen-kit/wareScenes'
import { WareShopProvider } from '../demos/screen-kit/wareShell'

const Frame = ({ id, children }: { id: string; children: ReactNode }) => (
  <figure>
    <div className="skd-frame" data-screen={id}>
      {children}
    </div>
  </figure>
)
const open = (lang: 'ko' | 'en' = 'ko') => {
  render(
    <DemoLangContext value={lang}>
      <WareShopProvider>
        <Frame id="wares">
          <WaresScreen frame="wide" />
        </Frame>
        <Frame id="ware">
          <WareScreen frame="wide" />
        </Frame>
      </WareShopProvider>
    </DemoLangContext>,
  )
  const list = document.querySelector<HTMLElement>('[data-screen="wares"]')!
  const one = document.querySelector<HTMLElement>('[data-screen="ware"]')!
  return { list, one, wide: list.querySelector<HTMLElement>('[data-for="wide"]')! }
}

beforeEach(() => {
  Element.prototype.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
})

describe('국수대접 — 다 꺼내 놓은 첫 장면', () => {
  it('마흔네 점마다 이름과 값이 있는 링크가 선다', () => {
    const { wide } = open()
    const links = within(wide).getAllByRole('link')
    expect(links).toHaveLength(44)
    expect(new Set(links.map((link) => link.textContent)).size).toBe(44) // 같은 이름은 몇 번째 점인지로 갈린다
    expect(links[0]).toHaveTextContent('흰대접 1번, 58,000원')
  })

  it('담을 음식을 고르면 맞는 것만 남고, 물러난 것은 누를 수 없다', () => {
    const { list, wide } = open()
    const pick = within(list).getByRole('button', { name: '칼국수' })
    fireEvent.click(pick)
    expect(pick).toHaveAttribute('aria-pressed', 'true')
    expect(list.querySelector('.kit-spread-ask [role="status"]')).toHaveTextContent('6점이 맞아요')
    expect(wide.querySelectorAll('li:not([inert])')).toHaveLength(6)
    expect([...wide.querySelectorAll('.kit-spread-tags b')].map((name) => name.textContent)).toEqual(['먹대접', '재대접'])
    fireEvent.click(pick)
    expect(wide.querySelectorAll('li[inert]')).toHaveLength(0)
  })

  it('가리킨 한 점의 이름표만 선다', () => {
    const { wide } = open()
    const link = within(wide).getByRole('link', { name: '재대접 3번, 56,000원' })
    fireEvent.focus(link)
    expect([...wide.querySelectorAll('.kit-spread-tags b')].map((name) => name.textContent)).toEqual(['재대접 3번'])
    fireEvent.blur(link)
    expect(wide.querySelectorAll('.kit-spread-tags > span').length).toBeGreaterThan(1)
  })

  it('장면의 자리와 표의 옆모습이 모두 파는 그릇의 것이다', () => {
    const sold = new Map(WARES.map((ware) => [ware.id, ware.left]))
    for (const { spots } of [WALL_WIDE, WALL_PHONE]) {
      for (const [id, left] of sold) expect(spots.filter((spot) => spot.item === id).length, id).toBe(left)
      expect(spots).toHaveLength(44)
    }
    expect(Object.keys(SHAPES).sort()).toEqual([...sold.keys()].sort())
  })
})

describe('국수대접 — 치수로 고르는 표', () => {
  const names = (list: HTMLElement) => [...list.querySelectorAll('.kit-size tbody th > a')].map((link) => link.textContent)

  it('열 머리를 누르면 큰 것부터, 다시 누르면 작은 것부터 선다', () => {
    const { list } = open()
    expect(names(list)[0]).toBe('전접시')
    const head = within(list.querySelector('table')!).getByRole('button', { name: '높이' })
    fireEvent.click(head)
    expect(head.closest('th')).toHaveAttribute('aria-sort', 'descending')
    expect(names(list)[0]).toBe('재대접')
    fireEvent.click(head)
    expect(head.closest('th')).toHaveAttribute('aria-sort', 'ascending')
    expect(names(list)[0]).toBe('먹받침')
  })

  it('담을 수 없는 물건은 용량으로 줄 세워도 끝에 남는다', () => {
    const { list } = open()
    fireEvent.change(within(list).getByRole('combobox', { name: '차례' }), { target: { value: 'holds' } })
    expect(names(list).slice(0, 2)).toEqual(['재대접', '먹대접'])
    fireEvent.click(within(list).getByRole('button', { name: '큰 것부터' }))
    expect(names(list)[0]).toBe('양념종지')
    expect(names(list).at(-1)).toBe('반달받침')
  })

  it('행에서 담으면 장바구니가 늘고, 다시 누르면 뺀다', () => {
    const { list } = open()
    const table = within(list.querySelector('table')!)
    fireEvent.click(table.getByRole('button', { name: '흰대접 담기' }))
    expect(within(list).getByRole('link', { name: /장바구니 1/ })).toBeInTheDocument()
    fireEvent.click(table.getByRole('button', { name: /흰대접 담음/ }))
    expect(within(list).getByRole('link', { name: /장바구니 0/ })).toBeInTheDocument()
  })
})

describe('국수대접 — 상세', () => {
  it('목록에서 누른 그릇이 열리고 초점이 상세로 간다', () => {
    const { list, one } = open()
    expect(within(one).getByRole('heading', { level: 1 })).toHaveTextContent('귀얄대접')
    fireEvent.click(within(list.querySelector('table')!).getByRole('link', { name: '전접시' }))
    expect(within(one).getByRole('heading', { level: 1 })).toHaveTextContent('전접시')
    expect(one.contains(document.activeElement)).toBe(true)
  })

  it('짚을 자리가 없는 그릇은 선 없이 치수만 선다', () => {
    const { list, one } = open()
    expect(one.querySelectorAll('.kit-point-note')).toHaveLength(4)
    for (const { id, name } of WARES.filter((ware) => ware.id !== 'gwiyal')) {
      fireEvent.click(within(list.querySelector('table')!).getByRole('link', { name: name.ko }))
      expect(within(one).getByRole('heading', { level: 1 })).toHaveTextContent(name.ko)
      expect(one.querySelector('.kit-point-photo'), id).toHaveAttribute('src', expect.stringContaining(`one-${id}`))
      expect(one.querySelectorAll('.kit-point-size > span'), id).toHaveLength(2)
      expect(one.querySelectorAll('.kit-point-note, .kit-point-picks'), id).toHaveLength(0)
    }
  })

  it('다른 점을 고르면 그림·짚은 값·버튼이 함께 바뀐다', () => {
    const { one } = open()
    const values = () => [...one.querySelectorAll('.kit-point-value')].map((value) => value.textContent)
    expect(values()).toEqual(['4.0mm', '7.4cm', '1번은 앞쪽'])
    fireEvent.click(within(one).getByRole('radio', { name: /3번/ }))
    expect(values()).toEqual(['3.8mm', '7.4cm', '3번은 맞은편'])
    expect(one.querySelector('.kit-point-photo[data-on]')).toHaveAttribute('src', expect.stringContaining('hero3'))
    expect(within(one).getByRole('button', { name: '3번 담기' })).toBeInTheDocument()
  })

  it('아래에서 견주다 누른 점이 첫 장면에 선다', () => {
    const { one } = open()
    fireEvent.click(within(one).getByRole('button', { name: /2번/, pressed: false }))
    expect(within(one).getByRole('radio', { name: /2번/ })).toBeChecked()
  })

  it('담으면 버튼이 바뀌고, 다른 점은 아직 담을 수 있다', () => {
    const { one } = open()
    fireEvent.click(within(one).getByRole('button', { name: '1번 담기' }))
    expect(within(one).getByRole('button', { name: '1번 담음' })).toBeInTheDocument()
    fireEvent.click(within(one).getByRole('radio', { name: /2번/ }))
    expect(within(one).getByRole('button', { name: '2번 담기' })).toBeInTheDocument()
  })

  it('음식 이름으로 찾은 그릇으로 간다', () => {
    const { one } = open()
    fireEvent.click(within(one).getByRole('button', { name: '찾기' }))
    fireEvent.change(within(one).getByRole('searchbox'), { target: { value: '김치' } })
    fireEvent.click(within(one.querySelector<HTMLElement>('.kit-shop-hits')!).getByRole('link', { name: /김치접시/ }))
    expect(within(one).getByRole('heading', { level: 1 })).toHaveTextContent('김치접시')
  })

  it('영어 화면은 영어 이름으로 찾는다', () => {
    const { one } = open('en')
    fireEvent.click(within(one).getByRole('button', { name: 'Search' }))
    fireEvent.change(within(one).getByRole('searchbox'), { target: { value: 'kimchi' } })
    expect(within(one.querySelector<HTMLElement>('.kit-shop-hits')!).getByRole('link', { name: /Kimchi dish/ })).toBeInTheDocument()
  })
})

describe('두 부품 파일의 클래스 이름', () => {
  // 데모와 설치한 앱은 부품 CSS를 여럿 함께 부른다. 다른 파일과 이름이 겹치면 그 화면의 줄 간격이 함께 바뀐다
  it('다른 screen-kit 파일이 쓰는 이름과 겹치지 않는다(공용 버튼은 뺀다)', () => {
    const folder = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
    const own = ['screen-kit-catalog-table.css', 'screen-kit-catalog-point.css']
    const namesOf = (file: string) => new Set(readFileSync(resolve(folder, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/\.kit-[a-z0-9-]+/g) ?? [])
    const shared = new Set(['.kit-button', '.kit-button-outline'])
    const others = readdirSync(folder).filter((file) => file.endsWith('.css') && !own.includes(file))
    const clashes = own.flatMap((file) => others.flatMap((other) => [...namesOf(file)].filter((name) => !shared.has(name) && namesOf(other).has(name)).map((name) => `${name} (${other})`)))
    expect(others.length).toBeGreaterThan(5)
    expect(clashes).toEqual([])
  })
})
