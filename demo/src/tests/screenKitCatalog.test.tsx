import { useState } from 'react'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import {
  Catalog,
  CatalogApplied,
  CatalogBar,
  CatalogHead,
  CatalogKinds,
  CatalogPick,
  CatalogSearch,
  CatalogSort,
  FacetPanel,
  FacetTabs,
  Lineup,
  ScaleWall,
  ScaleZoom,
  Shelf,
  SpecFamily,
  Swatchboard,
  Ware,
  WareChips,
  WareGrid,
  type ScaleItem,
  type WareItem,
} from '@skills/screen-kit/assets/ScreenKitCatalog'
import { Buy, BuyBar, BuyFacts, BuyNear, BuyPanel, BuyPart, BuyPhotos, BuyPick, BuySteps, BuyWall, Measure, YearBand } from '@skills/screen-kit/assets/ScreenKitCatalogBuy'
import { cartWords, filterByFacets, toggleFacet, type Chosen } from '@skills/screen-kit/assets/catalogBuy'
import { auditAll } from '../../../skills/suta/scripts/auditAll'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const FILES = ['screen-kit-catalog.css', 'screen-kit-catalog-scale.css', 'screen-kit-catalog-buy.css']
const read = (file: string) => readFileSync(resolve(assetsDir, file), 'utf8')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const photo = { src: 'pot.webp', alt: '양은 냄비' }
const ware = (id: string, more: Partial<WareItem> = {}): WareItem => ({ id, name: `냄비 ${id}`, href: `#${id}`, fact: '1.8L', price: '19,000원', photo, ...more })
const scale = (id: string, width: number, height: number, more: Partial<ScaleItem> = {}): ScaleItem => ({ ...ware(id), width, height, ...more })

/* ---------------- 쪽 위 ---------------- */

describe('쪽 위 — 제목 하나, 지금 갈래, 바뀌면 읽히는 개수', () => {
  it('titles 갈래는 지금 갈래의 이름이 쪽 제목(h1)을 겸한다', () => {
    render(
      <Catalog layout="scale">
        <CatalogKinds look="titles" kinds={[{ label: '냄비', href: '#a', current: true, count: 15 }, { label: '도마', href: '#b', count: 7 }]} />
      </Catalog>,
    )
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('냄비 15')
    expect(screen.getByRole('link', { name: '냄비 15' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: '도마 7' })).not.toHaveAttribute('aria-current')
  })

  it('갈래의 이름과 개수는 띄어 읽힌다("모두15"가 아니다)', () => {
    render(<CatalogKinds kinds={[{ label: '모두', href: '#', current: true, count: 15 }]} />)
    expect(screen.getByRole('link').textContent).toBe('모두 15')
  })

  it('개수는 낭독 영역이고, 정렬과 글자 거르개는 이름이 있다', () => {
    const onSort = vi.fn()
    const onPick = vi.fn()
    render(
      <CatalogBar count="냄비 15가지" legend="숫자는 지름이에요">
        <CatalogPick label="화구" value="all" onChange={onPick} options={[{ value: 'all', label: '모두' }, { value: 'ih', label: '인덕션', count: '4가지' }]} />
        <CatalogSort value="small" onChange={onSort} options={[{ value: 'small', label: '작은 것부터' }, { value: 'big', label: '큰 것부터' }]} />
      </CatalogBar>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('냄비 15가지')
    fireEvent.change(screen.getByRole('combobox', { name: '정렬' }), { target: { value: 'big' } })
    expect(onSort).toHaveBeenCalledWith('big')
    const group = screen.getByRole('group', { name: '화구' })
    expect(within(group).getByRole('button', { name: '모두' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(within(group).getByRole('button', { name: '인덕션 4가지' }))
    expect(onPick).toHaveBeenCalledWith('ih')
  })

  it('찾기 — onSearch가 있으면 쪽을 옮기지 않고 넘기고, 없으면 폼이 그대로 간다', () => {
    const onSearch = vi.fn()
    render(<CatalogSearch placeholder="이름이나 지름" onSearch={onSearch} />)
    fireEvent.change(screen.getByRole('searchbox', { name: '상품 찾기' }), { target: { value: '전골' } })
    fireEvent.submit(screen.getByRole('search'))
    expect(onSearch).toHaveBeenCalledWith('전골')
  })
})

/* ---------------- 상품 칸 ---------------- */

describe('상품 칸 — 사진·품절·견본', () => {
  it('이름 링크가 제목이고, 할인은 할인율·지금 값·정가의 차례로 읽힌다', () => {
    render(<Ware item={ware('a', { price: '15,000원', originalPrice: '20,000원', discount: '25%' })} />)
    expect(within(screen.getByRole('heading', { level: 2 })).getByRole('link', { name: '냄비 a' })).toHaveAttribute('href', '#a')
    expect(screen.getByRole('listitem')).toHaveTextContent('25% 15,000원 20,000원')
  })

  it('사진이 없으면 빈 칸 표시와 선 아이콘이 서고, 깨진 img를 그리지 않는다', () => {
    const { container } = render(<Ware item={ware('a', { photo: undefined })} blankIcon={<svg data-testid="icon" />} />)
    expect(container.querySelector('.kit-ware-photo')).toHaveAttribute('data-blank')
    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('위에 제목이 있는 구역 안에서는 이름의 단계를 h3로 내린다 — 크기 꼴도 같다', () => {
    const item = { ...ware('갓'), width: 30, height: 20 }
    render(
      <>
        <ScaleWall items={[item]} heading="h3" />
        <Lineup items={[item]} heading="h3" />
      </>,
    )
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2)
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0)
  })

  it('서른 개를 한 목록으로 낸다 — 이름이 있는 목록이고 첫 줄만 바로 부른다', () => {
    render(<WareGrid label="냄비">{Array.from({ length: 30 }, (_, index) => <Ware key={index} item={ware(String(index))} eager={index < 4} />)}</WareGrid>)
    const cells = within(screen.getByRole('list', { name: '냄비' })).getAllByRole('listitem')
    expect(cells).toHaveLength(30)
    expect(cells.filter((cell) => cell.querySelector('img')?.getAttribute('loading') === 'eager')).toHaveLength(4)
  })

  it('품절은 색이 아니라 언제 들어오는지로 알리고, 값과 링크는 남는다', () => {
    render(<Ware item={ware('a', { soldOut: '품절, 3월 17일에 들어와요' })} />)
    const cell = screen.getByRole('listitem')
    expect(cell).toHaveAttribute('data-soldout')
    expect(cell).toHaveTextContent('품절, 3월 17일에 들어와요')
    expect(within(cell).getByRole('link')).toBeInTheDocument()
  })

  it('견본 줄 — 색마다 이름이 있고, 넘친 수는 글로 적는다', () => {
    const onChange = vi.fn()
    const colors = ['흰색', '남색', '초록', '노랑'].map((label) => ({ id: label, label, fill: '#335' }))
    render(<WareChips label="법랑 컵 색" colors={colors} value="흰색" onChange={onChange} most={3} />)
    const group = screen.getByRole('group', { name: '법랑 컵 색' })
    expect(within(group).getAllByRole('radio')).toHaveLength(3)
    expect(within(group).getByRole('radio', { name: '흰색' })).toBeChecked()
    expect(group).toHaveTextContent('+1')
    fireEvent.click(within(group).getByRole('radio', { name: '남색' }))
    expect(onChange).toHaveBeenCalledWith('남색')
  })

  it('견본 사진은 변수가 아니라 background로 준다 — 변수 속 url은 CSS 파일의 자리에서 풀린다', () => {
    // jsdom은 url이 든 background 단축 속성을 버린다 — 서버가 내는 글로 본다
    const html = renderToStaticMarkup(<WareChips label="천" colors={[{ id: 'a', label: '들꽃', fill: 'url(./fab.webp)' }]} value="a" onChange={() => {}} />)
    expect(html).toContain('style="background:url(./fab.webp) center / cover"')
  })
})

/* ---------------- 꼴마다 ---------------- */

describe('한 눈금의 벽', () => {
  it('배율은 자료에서 나오고 모든 칸이 같은 배율을 쓴다', () => {
    render(<ScaleWall label="냄비" items={[scale('big', 32, 20), scale('small', 16, 9)]} />)
    const list = screen.getByRole('list', { name: '냄비' })
    expect(Number(list.style.getPropertyValue('--kit-scale-unit'))).toBeGreaterThan(0)
    const [big, small] = within(list).getAllByRole('listitem')
    expect([big.style.getPropertyValue('--w'), small.style.getPropertyValue('--w')]).toEqual(['32', '16'])
    expect(small.style.getPropertyValue('--kit-scale-unit')).toBe('')
  })

  it('매단 것의 숫자는 폭, 바닥에 선 것의 숫자는 높이다', () => {
    const { rerender } = render(<ScaleWall align="top" items={[scale('a', 42, 31)]} />)
    expect(screen.getByRole('listitem')).toHaveTextContent('42cm')
    rerender(<ScaleWall items={[scale('a', 42, 31)]} unitLabel="mm" />)
    expect(screen.getByRole('listitem')).toHaveTextContent('31mm')
  })

  it('눈금 숫자는 낭독에서 빠지고 줄의 첫 칸에만 선다', () => {
    const { container } = render(<ScaleWall items={[scale('a', 40, 90), scale('b', 40, 60)]} />)
    const rulers = container.querySelectorAll('.kit-scale-ruler')
    expect(rulers).toHaveLength(1)
    expect(rulers[0]).toHaveAttribute('aria-hidden', 'true')
  })

  it('빌려 온 물건(ghost)은 읽히지 않고 링크도 없다', () => {
    const { container } = render(<ScaleWall items={[scale('a', 10, 12), scale('g', 30, 40, { ghost: true })]} />)
    const ghost = container.querySelector('[data-ghost]') as HTMLElement
    expect(ghost).toHaveAttribute('aria-hidden', 'true')
    expect(ghost.querySelector('a')).toBeNull()
  })

  it('하나뿐이거나 비어도 선다', () => {
    const { container, rerender } = render(<ScaleWall items={[scale('a', 42, 31, { photo: undefined })]} />)
    expect(container.querySelector('.kit-scale-thing')).toHaveAttribute('data-blank')
    expect(() => rerender(<ScaleWall items={[]} />)).not.toThrow()
  })

  it('구역 제목은 note 없이도 쓴다', () => {
    render(<ScaleZoom title="같은 뚜껑이 맞는 냄비" />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('같은 뚜껑이 맞는 냄비')
  })
})

describe('진열·표본판·규격·선반', () => {
  it('진열 — 폰에서 한 칸을 넘는 넓은 것만 두 칸을 쓴다', () => {
    const books = [105, 113, 128, 140, 152, 170].map((width, index) => scale(String(index), width, 210))
    const { container } = render(<Lineup items={[...books, scale('wide', 250, 210)]} />)
    expect(container.querySelectorAll('[data-broad]')).toHaveLength(1)
    expect(container.querySelector('[data-broad]')).toHaveTextContent('냄비 wide')
  })

  it('표본판 — 제목 칸이 목록의 첫 칸이고 상품은 그 뒤에 이어진다', () => {
    render(<Swatchboard title={<CatalogHead title="무늬 천" lead="값은 한 마예요" />}>{Array.from({ length: 30 }, (_, index) => <Ware key={index} item={ware(String(index))} />)}</Swatchboard>)
    const cells = screen.getAllByRole('listitem')
    expect(cells).toHaveLength(31)
    expect(cells[0]).toHaveTextContent('무늬 천')
  })

  it('규격 표 — 규격이 행의 이름이고, 담기 버튼은 무엇을 담는지까지 읽힌다', () => {
    const onAdd = vi.fn()
    render(
      <SpecFamily
        name="나무 나사"
        columns={{ spec: '규격', facts: ['쓰는 곳', '한 봉'], price: '값' }}
        onAdd={onAdd}
        rows={[
          { id: 'a', spec: '4 × 30', facts: ['각재', '100개'], price: '3,600원', added: 2 },
          { id: 'b', spec: '4 × 45', facts: ['마루', '100개'], line: '마루, 100개, 한 개 48원', price: '4,800원' },
          { id: 'c', spec: '5 × 60', facts: ['기둥', '50개'], price: '4,300원', soldOut: '3월 11일 입고' },
        ]}
      />,
    )
    const table = screen.getByRole('table', { name: '나무 나사' })
    expect(within(table).getByRole('rowheader', { name: /4 × 45/ })).toHaveTextContent('마루, 100개, 한 개 48원')
    expect(within(table).getByRole('rowheader', { name: /4 × 30/ })).toHaveTextContent('각재, 100개')
    fireEvent.click(within(table).getByRole('button', { name: '나무 나사 4 × 45 담기' }))
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }))
    // 담은 줄은 색과 함께 글자가 바뀌고, 품절은 버튼 대신 날짜다
    expect(within(table).getByRole('button', { name: '나무 나사 4 × 30 2 담음' })).toBeInTheDocument()
    expect(within(table).getAllByRole('button')).toHaveLength(2)
    expect(table).toHaveTextContent('3월 11일 입고')
  })

  it('선반 — 구역 이름이 제목이고 큰 사진은 lead 꼴에서만 선다', () => {
    const { rerender } = render(<Shelf title="냄비" columns="lead" lead={ware('lead')}><Ware item={ware('a')} heading="h3" /></Shelf>)
    expect(screen.getByRole('region', { name: '냄비' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2)
    rerender(<Shelf title="냄비" lead={ware('lead')}><Ware item={ware('a')} heading="h3" /></Shelf>)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1)
  })
})

describe('조건 기둥 — 개수·고른 조건·폰의 두 칸이 한 상태를 쓴다', () => {
  const groups = [{ id: 'fire', label: '화구', options: [{ value: 'gas', label: '가스' }, { value: 'ih', label: '인덕션' }, { value: 'oven', label: '오븐' }] }]
  const items = [{ id: 1, facets: { fire: ['gas'] } }, { id: 2, facets: { fire: ['gas', 'ih'] } }]
  const Page = () => {
    const [chosen, setChosen] = useState<Chosen>({})
    const [open, setOpen] = useState(false)
    const toggle = ({ group, value }: { group: string; value: string }) => setChosen((now) => toggleFacet({ chosen: now, group, value }))
    const left = filterByFacets({ items, chosen }).length
    return (
      <>
        <FacetTabs open={open} onToggle={() => setOpen(!open)} controls="facets" count={Object.values(chosen).flat().length} sort={null} />
        <FacetPanel id="facets" groups={groups} items={items} chosen={chosen} onToggle={toggle} open={open} onDone={() => setOpen(false)} left={left} />
        <CatalogBar count={`${left}개`}><CatalogApplied groups={groups} chosen={chosen} onToggle={toggle} onClear={() => setChosen({})} /></CatalogBar>
      </>
    )
  }

  it('고르면 남은 수가 바뀌고, 0개가 되는 값은 고를 수 없다', () => {
    render(<Page />)
    expect(screen.getByRole('checkbox', { name: /오븐/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox', { name: /인덕션/ }))
    expect(screen.getByRole('status')).toHaveTextContent('1개')
    expect(screen.getByRole('button', { name: '거르기 1' })).toHaveAttribute('aria-controls', 'facets')
    fireEvent.click(screen.getByRole('button', { name: '인덕션 조건 지우기' }))
    expect(screen.getByRole('status')).toHaveTextContent('2개')
    expect(screen.queryByRole('button', { name: /조건 지우기/ })).toBeNull()
  })

  it('폰의 거르기 칸은 펼침 상태를 알리고, 닫는 버튼에 남은 수를 적는다', () => {
    render(<Page />)
    const tab = screen.getByRole('button', { name: '거르기' })
    expect(tab).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(tab)
    expect(tab).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('button', { name: '2개 보기' }))
    expect(tab).toHaveAttribute('aria-expanded', 'false')
  })
})

/* ---------------- 상세 ---------------- */

describe('상세 — 고르는 칸이 벽·버튼·막대와 한 상태를 쓴다', () => {
  const SIZES = [{ value: '18', label: '18cm', price: 19000, h: 9 }, { value: '24', label: '24cm', price: 29000, h: 12 }, { value: '32', label: '32cm', price: 48000, h: 16 }]
  const Page = ({ onSubmit = () => {} }: { onSubmit?: () => void }) => {
    const [size, setSize] = useState('24')
    const now = SIZES.find((each) => each.value === size)!
    const label = cartWords({ picked: now.label, price: now.price })
    return (
      <div className="kit-screen">
        <Buy layout="wall" path={[{ label: '냄비', href: '#' }]}>
          <BuyWall idBase="size" picked={size} level={{ at: 10, label: '국자 높이 10cm' }} sizes={SIZES.map((each) => ({ value: each.value, width: Number(each.value), height: each.h, photo }))} />
          <BuyPanel id="buy" name="양은 냄비" price="29,000원" submitLabel={label} when={<><b>3월 9일 화요일</b>에 받아요</>} onSubmit={onSubmit}>
            <BuyPick label="지름" idBase="size" value={size} onChange={setSize} options={SIZES.map(({ value, label: words }) => ({ value, label: words }))} />
          </BuyPanel>
        </Buy>
        <footer className="kit-site-foot" />
        <BuyBar panelId="buy" name="양은 냄비" sub={now.label} submitLabel={label} />
      </div>
    )
  }

  it('벽의 물건을 눌러도 칸이 골라지고, 버튼이 고른 것과 값을 말한다', () => {
    const { container } = render(<Page />)
    expect(screen.getAllByRole('button', { name: '24cm 29,000원 장바구니에 담기' })).toHaveLength(2)
    fireEvent.click(container.querySelectorAll('.kit-buy-thing')[2])
    expect(screen.getByRole('radio', { name: '32cm' })).toBeChecked()
    expect(container.querySelectorAll('.kit-buy-thing[data-picked]')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: '32cm 48,000원 장바구니에 담기' })).toHaveLength(2)
  })

  it('받는 날은 낭독 영역이고, 막대의 버튼은 사는 칸의 폼을 보낸다', () => {
    const onSubmit = vi.fn()
    const { container } = render(<Page onSubmit={onSubmit} />)
    expect(screen.getByRole('status')).toHaveTextContent('3월 9일 화요일에 받아요')
    const bar = container.querySelector('.kit-buy-bar') as HTMLElement
    expect(bar).not.toHaveAttribute('data-on')
    expect(bar.querySelector('button')).toHaveAttribute('form', 'buy')
    fireEvent.submit(container.querySelector('form') as HTMLFormElement)
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('담는 버튼을 지나치면 막대가 서고, 바닥글이 보이면 물러난다', () => {
    const { container } = render(<Page />)
    const button = container.querySelector('.kit-buy-act > .kit-button') as HTMLElement
    const foot = container.querySelector('.kit-site-foot') as HTMLElement
    const bar = container.querySelector('.kit-buy-bar') as HTMLElement
    const place = ({ bottom, end }: { bottom: number; end: number }) => {
      button.getBoundingClientRect = () => ({ top: bottom - 54, bottom }) as DOMRect
      foot.getBoundingClientRect = () => ({ top: end, bottom: end + 300 }) as DOMRect
      act(() => { document.dispatchEvent(new Event('scroll')) })
    }
    place({ bottom: -20, end: 4000 })
    expect(bar).toHaveAttribute('data-on')
    place({ bottom: -900, end: window.innerHeight - 40 })
    expect(bar).not.toHaveAttribute('data-on')
  })

  it('견본으로 고르는 칸은 고른 색의 이름을 글로 적고, 품절은 고를 수 없다', () => {
    render(<BuyPick label="마감" look="chips" value="b" onChange={() => {}} options={[{ value: 'b', label: '놋쇠', fill: '#d9ad55' }, { value: 'k', label: '검정', fill: '#222', soldOut: true, disabled: true, fact: '3월 15일' }]} />)
    expect(screen.getByRole('group', { name: '마감 놋쇠' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '검정 3월 15일' })).toBeDisabled()
  })

  it('사진이 여럿이면 줄이 초점을 받고(화살표 키로 넘긴다), 하나면 받지 않는다', () => {
    const { rerender } = render(<BuyPhotos photos={[photo, photo]} />)
    expect(screen.getByRole('group', { name: '상품 사진' })).toHaveAttribute('tabindex', '0')
    rerender(<BuyPhotos photos={[photo]} />)
    expect(screen.getByRole('group', { name: '상품 사진' })).not.toHaveAttribute('tabindex')
  })

  it('판단 도구 — 치수 표는 제목이 있고, 한 해 띠는 달을 글로도 적는다', () => {
    const { container } = render(
      <BuyPart title="언제 먹나요">
        <Measure photo={photo} width={24} height={12} title="나머지 치수" rows={[{ label: '무게', value: '620g' }]} box={{ left: 0.1, top: 0, right: 0.9, bottom: 1 }} />
        <YearBand now={3} rows={[{ label: '전골', words: '11월에서 2월', months: { from: 11, to: 2 } }]} />
        <BuyFacts facts={[{ label: '재질', value: '알루미늄' }]} />
      </BuyPart>,
    )
    expect(screen.getByRole('region', { name: '언제 먹나요' })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: '나머지 치수' })).toHaveTextContent('무게620g')
    expect(screen.getByText('11월에서 2월')).toBeInTheDocument()
    // 해를 넘기는 달은 두 토막이다
    expect(container.querySelectorAll('.kit-year-track > i')).toHaveLength(2)
    expect((container.querySelector('.kit-measure-box') as HTMLElement).style.getPropertyValue('--box-left')).toBe('10%')
  })
})

describe('이웃한 단계를 붙여 견주기', () => {
  const near = ['가는', '보통', '굵은'].map((name, index) => ({ id: String(index), name, href: `#${index}`, photo: { src: `${index}.webp`, alt: name }, fact: `${index + 1}mm`, say: '1mm 굵어요', current: index === 1 }))

  it('차례가 있는 목록이고, 지금 보는 것은 색이 아니라 글과 aria-current로 알린다', () => {
    render(<BuyNear label="굵기가 이웃한 면" items={near} currentLabel="지금 보는 면" />)
    const list = screen.getByRole('list', { name: '굵기가 이웃한 면' })
    expect(list.tagName).toBe('OL')
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(within(list).getByRole('link', { name: '보통' })).toHaveAttribute('aria-current', 'page')
    expect(within(list).getAllByText('지금 보는 면')).toHaveLength(1)
    // 지금 보는 것에는 "달라지는 것"이 없다
    expect(within(list).getAllByText('1mm 굵어요')).toHaveLength(2)
  })

  it('사진은 이름이 옆에 있으므로 읽히지 않고, 누르면 그것으로 옮긴다', () => {
    const move = vi.fn()
    const { container } = render(<BuyNear items={near.map((item) => ({ ...item, onClick: () => move(item.id) }))} />)
    expect([...container.querySelectorAll('img')].every((img) => img.alt === '')).toBe(true)
    fireEvent.click(screen.getByRole('link', { name: '굵은' }))
    expect(move).toHaveBeenCalledWith('2')
  })
})

describe('쓰는 차례', () => {
  it('차례가 있는 목록이고, 한 줄은 하는 일과 양으로 읽힌다', () => {
    render(<BuySteps steps={[{ much: '1L', say: '물을 끓여요' }, { much: '4분', say: '면을 넣고 저어요' }]} />)
    const list = screen.getByRole('list')
    expect(list.tagName).toBe('OL')
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['1L 물을 끓여요', '4분 면을 넣고 저어요'])
  })
})

/* ---------------- CSS ---------------- */

describe('상품 많은 가게의 CSS', () => {
  it.each(FILES)('%s — 화면 폭 @media를 쓰지 않고, 한 번에 읽히는 크기다', (file) => {
    const css = stripComments(read(file))
    expect(css).not.toMatch(/@media[^{]*(?:min|max)-width/)
    expect(css).toMatch(/@container kit \(min-width: 901px\)/)
    // 움직이는 것이 있으면 동작 줄이기를 따른다(벽과 진열은 움직이는 것이 없다)
    if (/transition:|animation:/.test(css)) expect(css).toMatch(/prefers-reduced-motion: reduce/)
    expect(statSync(resolve(assetsDir, file)).size).toBeLessThanOrEqual(46_080)
  })

  it('사진에 준 height 속성이 비율을 이기지 않는다 — 크기가 다른 사진을 넘겨도 줄의 높이가 같다', () => {
    const rule = stripComments(read('screen-kit-catalog-buy.css')).match(/\.kit-buy-photos img \{[^}]*\}/)?.[0] ?? ''
    expect(rule).toMatch(/aspect-ratio:/)
    expect(rule).toMatch(/block-size: auto/)
  })

  it('품절이어도 둘째 사진은 숨어 있다 — 옅어지는 것은 첫 사진뿐이다', () => {
    const style = document.createElement('style')
    style.textContent = stripComments(read('screen-kit-catalog.css')).replace(/@[a-z-]+[^{;]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '') // 쿼리 밖의 규칙만 — 마우스를 올리지 않은 상태
    document.head.append(style)
    const photo = (src: string) => ({ src, width: 560, height: 560, alt: '' })
    const { container } = render(<ul><Ware item={{ id: 'tot', name: '톳면', href: '/noodles/tot', price: '7,200원', soldOut: '품절', photo: photo('a.webp'), hover: photo('b.webp') }} /></ul>)
    const [first, second] = [...container.querySelectorAll('.kit-ware-photo img')].map((image) => getComputedStyle(image).opacity)
    style.remove()
    expect({ first, second }).toEqual({ first: '0.45', second: '0' })
  })

  it('바탕·사이트 부품과 이어 붙여도 검사가 조용하다', () => {
    const tokens = ['layout-principles/assets/layout-tokens.css', 'motion-principles/assets/motion-tokens.css'].map((file) => readFileSync(resolve(assetsDir, '../..', file), 'utf8'))
    const merged = [...tokens, ...['screen-kit.css', 'screen-kit-site.css', ...FILES].map(read)].join('\n')
    expect(auditAll([{ file: 'merged.css', text: merged }]).map((finding) => `${finding.severity} ${finding.rule} ${finding.line}`)).toEqual([])
  }, 60_000)

  it('눈금이 서는 화면은 한 눈금의 벽 하나다 — 진열과 상세에는 눈금 숫자가 없다', () => {
    expect(stripComments(read('screen-kit-catalog-buy.css'))).not.toMatch(/kit-scale|-ruler/)
  })

  it('물건의 그림자는 바닥에 닿는 것 하나다 — 옆으로 눕는 그림자를 두지 않는다', () => {
    for (const file of FILES) expect(stripComments(read(file))).not.toMatch(/drop-shadow|skew/)
  })
})
