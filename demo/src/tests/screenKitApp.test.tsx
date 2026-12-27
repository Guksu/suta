import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { AppBar, CategoryRow, ChipRow, ItemRow, SearchField, StateChip, Steps, stepStates } from '@skills/screen-kit/assets/ScreenKitApp'
import { BarChart, Goal, Metrics, Periods, chartValueMarks } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { ProfileRow } from '@skills/screen-kit/assets/ScreenKitSettings'
import { ListHead, PhotoFrame, ProductCell } from '@skills/screen-kit/assets/ScreenKit'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')

/* ---------------- 진행 단계 — 상태 계산 ---------------- */

describe('stepStates — 단계마다 지남·지금·남음', () => {
  it('지금 단계 앞은 done, 지금은 current, 뒤는 todo다', () => {
    expect(stepStates({ count: 3, current: 1 })).toEqual(['done', 'current', 'todo'])
    expect(stepStates({ count: 4, current: 0 })).toEqual(['current', 'todo', 'todo', 'todo'])
  })

  it('시작 전(-1)이면 모두 todo, 끝난 뒤(count 이상)면 모두 done이다', () => {
    expect(stepStates({ count: 3, current: -1 })).toEqual(['todo', 'todo', 'todo'])
    expect(stepStates({ count: 3, current: 3 })).toEqual(['done', 'done', 'done'])
    expect(stepStates({ count: 0, current: 0 })).toEqual([])
  })
})

describe('Steps — 진행 단계 막대', () => {
  it('이름 있는 목록이고, 지금 단계만 aria-current="step", 지난 단계에는 낭독 글자 "완료"가 붙는다', () => {
    const { container } = render(<Steps label="주문 진행" steps={['주문 접수', '조리 중', '픽업 준비 완료']} current={1} />)
    const list = screen.getByRole('list', { name: '주문 진행' })
    expect(list).toHaveClass('kit-steps')
    const items = container.querySelectorAll('.kit-step')
    expect([...items].map((item) => item.getAttribute('data-state'))).toEqual(['done', 'current', 'todo'])
    expect(items[1]).toHaveAttribute('aria-current', 'step')
    expect(items[0]).not.toHaveAttribute('aria-current')
    expect(items[0]).toHaveTextContent('주문 접수 완료')
    expect(items[2]).toHaveTextContent('픽업 준비 완료')
  })

  it('낭독 글자는 바꿀 수 있다(다른 언어)', () => {
    const { container } = render(<Steps label="Order progress" steps={['Received', 'Cooking']} current={1} doneLabel="done" />)
    expect(container.querySelector('.kit-step')).toHaveTextContent('Received done')
  })
})

/* ---------------- 칩 줄·검색칸·분류 줄 ---------------- */

describe('ChipRow — 채운 칩 줄', () => {
  const OPTIONS = [
    { value: 'all', label: '전체' },
    { value: 'doing', label: '진행 중 1' },
  ]

  it('이름 있는 묶음 안의 칩 버튼이고, 고른 칩은 aria-pressed다', () => {
    render(<ChipRow label="주문 거르기" options={OPTIONS} value="all" onChange={() => {}} />)
    expect(screen.getByRole('group', { name: '주문 거르기' })).toHaveClass('kit-chips')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '진행 중 1' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: '전체' })).toHaveClass('kit-chip')
  })

  it('누르면 그 값으로 onChange를 부른다', () => {
    const onChange = vi.fn()
    render(<ChipRow label="주문 거르기" options={OPTIONS} value="all" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: '진행 중 1' }))
    expect(onChange).toHaveBeenCalledWith('doing')
  })
})

describe('SearchField — 회색 채움 검색칸', () => {
  it('이름 있는 검색 입력칸이고, 글자 16 입력칸 클래스를 단다', () => {
    const onChange = vi.fn()
    render(<SearchField label="메뉴 검색" placeholder="메뉴를 찾아보세요" value="" onChange={onChange} />)
    const box = screen.getByRole('searchbox', { name: '메뉴 검색' })
    expect(box).toHaveClass('kit-search-input')
    expect(box).toHaveAttribute('placeholder', '메뉴를 찾아보세요')
    expect(box.closest('label')).toHaveClass('kit-search')
    fireEvent.change(box, { target: { value: '국수' } })
    expect(onChange).toHaveBeenCalledWith('국수')
  })
})

describe('검색칸 CSS — 입력칸이 칸 높이 전체를 채운다', () => {
  const rule = (selector: string) => {
    const css = readFileSync(resolve(assetsDir, 'screen-kit-app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    return css.match(new RegExp(`^${selector.replace(/[.]/g, '\\.')} \\{[^}]*\\}`, 'm'))?.[0] ?? ''
  }

  it('입력칸은 퍼센트 높이가 아니라 늘이기(align-self: stretch)로 칸(44)을 채운다 — 부모에 min-block-size만 있으면 100%가 풀리지 않아 높이 20이 된다', () => {
    const input = rule('.kit-search-input')
    expect(input).toMatch(/align-self: stretch;/)
    expect(input).not.toMatch(/(block-size|height): 100%/)
    // 칸 높이는 바깥(label·form·div 어느 것이든)의 min-block-size 44이고, 돋보기는 가운데에 선다
    const box = rule('.kit-search')
    expect(box).toMatch(/min-block-size: var\(--kit-search-height, var\(--tap-min, 44px\)\);/)
    expect(box).toMatch(/align-items: center;/)
  })
})

describe('CategoryRow — 사진 분류 줄', () => {
  const options = [
    { value: 'all', label: '전체', icon: <svg data-testid="all-icon" /> },
    { value: 'noodle', label: '국수', photo: 'janchi.webp' },
    { value: 'drink', label: '음료', icon: <svg data-testid="drink-icon" /> },
  ]

  it('이름 있는 묶음 안의 버튼이고, 이름은 보이는 글자다', () => {
    const onChange = vi.fn()
    render(<CategoryRow label="메뉴 분류" value="all" onChange={onChange} options={options} />)
    expect(screen.getByRole('group', { name: '메뉴 분류' })).toHaveClass('kit-categories')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '국수' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: '국수' }))
    expect(onChange).toHaveBeenCalledWith('noodle')
  })

  it('사진이 있는 칸은 둥근 사진(alt="")이다 — 이름 글자가 뜻을 전한다', () => {
    const { container } = render(<CategoryRow label="메뉴 분류" value="all" onChange={() => {}} options={options} />)
    const noodle = screen.getByRole('button', { name: '국수' })
    const img = noodle.querySelector('.kit-category-media img')
    expect(img).toHaveAttribute('src', 'janchi.webp')
    expect(img).toHaveAttribute('alt', '')
    // 사진·아이콘 자리는 장식이다 — 낭독 이름에 들지 않는다
    for (const media of container.querySelectorAll('.kit-category-media')) expect(media).toHaveAttribute('aria-hidden', 'true')
  })

  it('사진이 없는 칸은 같은 원에 선 아이콘이다(사진 자리 표시 없이)', () => {
    render(<CategoryRow label="메뉴 분류" value="all" onChange={() => {}} options={options} />)
    const drink = screen.getByRole('button', { name: '음료' })
    expect(drink.querySelector('img')).toBeNull()
    expect(screen.getByTestId('drink-icon').closest('.kit-category-media')).not.toBeNull()
  })

  it('이름은 한 줄 칸(.kit-category-label)에 든다', () => {
    render(<CategoryRow label="메뉴 분류" value="noodle" onChange={() => {}} options={options} />)
    expect(screen.getByText('국수')).toHaveClass('kit-category-label')
    expect(screen.getByRole('button', { name: '국수' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('CategoryRow — 넘기는 줄의 끝 칸과 키보드', () => {
  const many = ['전체', '국수', '칼국수', '만두', '곁들임', '음료'].map((name, index) => ({ value: String(index), label: name, photo: `${index}.webp` }))

  it('붙으면 끝 칸 간격 변수를 단다(jsdom은 폭이 0이라 기본 2)', () => {
    render(<CategoryRow label="메뉴 분류" value="0" onChange={() => {}} options={many} />)
    expect(screen.getByRole('group', { name: '메뉴 분류' }).style.getPropertyValue('--_kit-category-fit-gap')).toBe('2px')
  })

  it('줄 끝에 걸친 칸에 포커스가 가면 칸 전체가 보이게 넘긴다 — 다 보이는 칸은 넘기지 않는다', () => {
    render(<CategoryRow label="메뉴 분류" value="0" onChange={() => {}} options={many} />)
    const row = screen.getByRole('group', { name: '메뉴 분류' })
    const box = (left: number, right: number) => ({ left, right, top: 0, bottom: 95, width: right - left, height: 95, x: left, y: 0, toJSON: () => ({}) })
    row.getBoundingClientRect = () => box(0, 390)
    const inside = screen.getByRole('button', { name: '국수' })
    const edge = screen.getByRole('button', { name: '음료' })
    inside.getBoundingClientRect = () => box(84, 150)
    edge.getBoundingClientRect = () => box(356, 422)
    inside.scrollIntoView = vi.fn()
    edge.scrollIntoView = vi.fn()
    inside.focus()
    edge.focus()
    expect(inside.scrollIntoView).not.toHaveBeenCalled()
    expect(edge.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })
  })
})

describe('사진 분류 줄 CSS — 한 곳에만 있다', () => {
  it('.kit-categories·.kit-category-media를 정의하는 파일은 screen-kit-list.css 하나다', () => {
    const files = ['screen-kit.css', 'screen-kit-app.css', 'screen-kit-list.css', 'screen-kit-detail.css', 'screen-kit-settings.css', 'screen-kit-dashboard.css', 'screen-kit-form.css', 'screen-kit-cart.css']
    const defining = files.filter((file) => /^\.kit-categor(ies|y-media) \{/m.test(readFileSync(resolve(assetsDir, file), 'utf8')))
    expect(defining).toEqual(['screen-kit-list.css'])
  })

  it('원 56, 고른 이름 600 — 고리는 채움 없이 2px, 줄 아래 1px 선으로 목록과 나뉜다', () => {
    const css = readFileSync(resolve(assetsDir, 'screen-kit-list.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).toMatch(/\.kit-category-media \{[^}]*inline-size: var\(--kit-category-size, 56px\)/)
    expect(css).toMatch(/\.kit-category\[aria-current='true'\] \{[^}]*font-weight: var\(--weight-semibold, 600\)/)
    expect(css).toMatch(/\.kit-categories \{[^}]*border-block-end: 1px solid/)
  })

  it('그림 칸(.kit-category-art)은 없다 — 같은 자리의 꼴이 둘이면 고르는 쪽이 흔들린다', () => {
    const files = ['screen-kit.css', 'screen-kit-app.css', 'screen-kit-list.css', 'ScreenKitApp.tsx']
    for (const file of files) expect(readFileSync(resolve(assetsDir, file), 'utf8')).not.toMatch(/kit-category-art/)
  })
})

/* ---------------- 앱 머리·상태 칩·사진 줄 ---------------- */

describe('아이콘 버튼 CSS — 버튼과 링크가 같은 줄에 선다', () => {
  it('프로젝트의 button 규칙(align-self)이 새어 들어와도 머리 줄에서 어긋나지 않게 가운데로 못박는다', () => {
    const css = readFileSync(resolve(assetsDir, 'screen-kit.css'), 'utf8')
    const rule = css.match(/^\.kit-icon-button \{[^}]*\}/m)?.[0] ?? ''
    expect(rule).toMatch(/align-self: center;/)
  })
})

describe('AppBar·StateChip·ItemRow', () => {
  it('앱 머리는 쪽 제목(h1)과 오른쪽 행동이다', () => {
    render(<AppBar title="주문 내역" actions={<button type="button">알림</button>} />)
    expect(screen.getByRole('heading', { level: 1, name: '주문 내역' })).toHaveClass('kit-appbar-title')
    expect(screen.getByRole('button', { name: '알림' }).closest('.kit-appbar')).not.toBeNull()
  })

  it('상태 칩은 글자가 뜻이고, 손봐야 할 것만 data-tone="danger"다 — 점을 그리지 않는다', () => {
    const { container } = render(
      <>
        <StateChip>배달 완료</StateChip>
        <StateChip tone="danger">취소됨</StateChip>
      </>,
    )
    const chips = container.querySelectorAll('.kit-state')
    expect(chips[0]).toHaveTextContent('배달 완료')
    expect(chips[0]).not.toHaveAttribute('data-tone')
    expect(chips[1]).toHaveAttribute('data-tone', 'danger')
    expect(container.querySelector('.kit-state *')).toBeNull()
  })

  it('사진 줄 — 썸네일 + 이름 · 보조 + 오른쪽 값', () => {
    const { container } = render(<ItemRow media={<PhotoFrame src="/a.webp" alt="" />} name="잔치국수 2, 손만두 1" sub="메뉴 3개 · 카드 결제" value="21,500원" />)
    expect(container.querySelector('.kit-item > img.kit-frame')).not.toBeNull()
    expect(container.querySelector('.kit-item-name')).toHaveTextContent('잔치국수 2, 손만두 1')
    expect(container.querySelector('.kit-item-sub')).toHaveTextContent('메뉴 3개 · 카드 결제')
    expect(container.querySelector('.kit-item-value')).toHaveTextContent('21,500원')
  })
})

/* ---------------- 목록 머리 — 개수 + 정렬 ---------------- */

describe('ListHead — "메뉴 9개" 옆 글자 정렬', () => {
  const sort = { label: '정렬', value: 'popular', options: [{ value: 'popular', label: '주문 많은 순' }, { value: 'price', label: '낮은 가격순' }] }

  it('개수와 이름 있는 고르기(select)다 — 보이는 글자는 지금 고른 정렬이다', () => {
    const onChange = vi.fn()
    const { container } = render(<ListHead count="메뉴 9개" sort={{ ...sort, onChange }} />)
    expect(container.querySelector('.kit-list-count')).toHaveTextContent('메뉴 9개')
    const box = screen.getByRole('combobox', { name: '정렬' })
    expect(box).toHaveValue('popular')
    expect(box.closest('.kit-list-sort')).toHaveTextContent('주문 많은 순')
    fireEvent.change(box, { target: { value: 'price' } })
    expect(onChange).toHaveBeenCalledWith('price')
  })

  it('보이는 글자는 장식이다 — 낭독은 select의 값이 맡아 같은 말을 두 번 읽지 않는다', () => {
    const { container } = render(<ListHead count="메뉴 9개" sort={{ ...sort, onChange: () => {} }} />)
    expect(container.querySelector('.kit-list-sort-label')).toHaveAttribute('aria-hidden', 'true')
  })

  it('정렬이 없으면 개수만 있다', () => {
    const { container } = render(<ListHead count="메뉴 2개" />)
    expect(container.querySelector('.kit-list-sort')).toBeNull()
  })

  it('덮은 select의 글자는 16이다 — 더 작으면 iOS가 초점에서 화면을 확대한다', () => {
    const css = readFileSync(resolve(assetsDir, 'screen-kit-list.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).toMatch(/\.kit-list-sort > select \{[^}]*font-size: var\(--text-body, 16px\)/)
  })
})

/* ---------------- 상품 칸 — 순위·숫자 줄·특징 줄 ---------------- */

describe('ProductCell — 순위 표·숫자 줄·특징 줄', () => {
  const photo = <PhotoFrame src="/a.webp" alt="" />

  it('순위 표는 보이는 글자가 "1위"이고 "인기 1위"로 읽힌다', () => {
    const { container } = render(
      <ul>
        <ProductCell name="잔치국수" price="7,000원" rank={1} media={photo} />
      </ul>,
    )
    const rank = container.querySelector('.kit-cell-media > .kit-cell-rank')
    expect(rank).toHaveTextContent(/^인기 1위$/)
    expect(rank?.querySelector('.kit-sr')).toHaveTextContent('인기')
  })

  it('이름 → 가격 → 숫자 줄(meta) → 특징 줄(note) 순서이고, 둘 다 회색 한 줄이다(꼬리표 칩·빨강이 아니다)', () => {
    const { container } = render(
      <ul>
        <ProductCell name="잔치국수" price="7,000원" meta="주문 412 · 후기 186" note="멸치 육수 · 곱빼기 가능" media={photo} />
      </ul>,
    )
    const lines = [...container.querySelectorAll('.kit-cell > p')].map((line) => [line.className, line.textContent])
    expect(lines).toEqual([
      ['kit-cell-name', '잔치국수'],
      ['kit-cell-price', '7,000원'],
      ['kit-cell-note', '주문 412 · 후기 186'],
      ['kit-cell-note', '멸치 육수 · 곱빼기 가능'],
    ])
    expect(container.querySelector('.kit-tags')).toBeNull()
    expect(container.querySelector('[data-tone]')).toBeNull()
  })

  it('받지 않은 줄은 그리지 않는다', () => {
    const { container } = render(
      <ul>
        <ProductCell name="유자차" price="4,000원" media={photo} />
      </ul>,
    )
    expect(container.querySelector('.kit-cell-note')).toBeNull()
  })
})

describe('ProductCell — 담기는 접힌 원 둘과 누른 칸 하나의 수량 조절', () => {
  const media = <PhotoFrame src="/a.webp" alt="" />
  const cell = (props: Partial<Parameters<typeof ProductCell>[0]> = {}) => (
    <ul>
      <ProductCell name="잔치국수" price="7,000원" media={media} onAdd={() => {}} onRemove={() => {}} {...props} />
    </ul>
  )
  const PICKED = /^잔치국수 담기, 담은 수 2 ?개$/

  it('담은 칸은 숫자가 든 원으로 접혀 있다. 누르면 담지 않고 펼치기만 한다', () => {
    const onAdd = vi.fn()
    const onRemove = vi.fn()
    const { container } = render(cell({ count: 2, onAdd, onRemove }))
    expect(screen.queryByRole('group')).toBeNull()
    const circle = screen.getByRole('button', { name: PICKED })
    expect(circle).toHaveAttribute('data-count')
    expect(circle).not.toHaveAttribute('aria-label')
    fireEvent.click(circle)
    expect(onAdd).not.toHaveBeenCalled()
    expect(screen.getByRole('group', { name: '잔치국수 담은 수' })).toHaveClass('kit-cell-qty')
    expect(container.querySelector('.kit-cell-add')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('2')
    fireEvent.click(screen.getByRole('button', { name: '잔치국수 하나 빼기' }))
    fireEvent.click(screen.getByRole('button', { name: '잔치국수 하나 더 담기' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('담은 수가 0이면 +가 든 원이고 이름은 "담기"뿐이다', () => {
    const { container } = render(cell({ count: 0 }))
    expect(container.querySelector('.kit-cell-qty')).toBeNull()
    expect(screen.getByRole('button', { name: '잔치국수 담기' })).not.toHaveAttribute('data-count')
  })

  const Live = () => {
    const [count, setCount] = useState(0)
    return cell({ count, onAdd: () => setCount((n) => n + 1), onRemove: () => setCount((n) => n - 1) })
  }

  it('누른 버튼이 사라져도 초점을 잃지 않는다 — 원 → 수량 조절의 +, 마지막 하나 빼기 → 원', () => {
    render(<Live />)
    fireEvent.click(screen.getByRole('button', { name: '잔치국수 담기' }))
    expect(screen.getByRole('button', { name: '잔치국수 하나 더 담기' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: '잔치국수 하나 빼기' }))
    expect(screen.getByRole('button', { name: '잔치국수 담기' })).toHaveFocus()
  })

  it('다른 칸을 누르면 앞의 칸은 접힌다 — 펼친 칸은 하나다', () => {
    render(
      <ul>
        <ProductCell name="손만두" price="7,500원" media={media} count={1} onAdd={() => {}} onRemove={() => {}} />
        <ProductCell name="감자전" price="8,000원" media={media} count={1} onAdd={() => {}} onRemove={() => {}} />
      </ul>,
    )
    fireEvent.click(screen.getByRole('button', { name: /^손만두 담기/ }))
    const next = screen.getByRole('button', { name: /^감자전 담기/ })
    fireEvent.pointerDown(next)
    fireEvent.click(next)
    expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual(['감자전 담은 수'])
  })

  it('다른 곳에서 담은 수가 바뀌면 펼치지도 초점을 옮기지도 않는다', () => {
    const { rerender } = render(cell({ count: 0 }))
    rerender(cell({ count: 1 }))
    expect(screen.queryByRole('group')).toBeNull()
    expect(document.body).toHaveFocus()
  })

  it('옵션을 고르는 메뉴의 원은 상세로 가는 링크다 — 담은 수가 이름 안에 낱말로 들어간다', () => {
    render(cell({ count: 2, onAdd: undefined, onRemove: undefined, pickHref: '#/menu/janchi' }))
    const link = screen.getByRole('link', { name: /^잔치국수 옵션 고르기, 담은 수 2 ?개$/ })
    expect(link).toHaveAttribute('href', '#/menu/janchi')
    expect(link).toHaveClass('kit-cell-add')
  })

  it('다른 언어의 낭독 글자로 바꿀 수 있다 — 숫자는 그대로 이름 안에 있다', () => {
    render(cell({ name: 'Feast noodles', count: 2, onRemove: undefined, labels: { add: (name) => `Add ${name}`, inCart: { before: ', ', after: ' in cart' } } }))
    expect(screen.getByRole('button', { name: /^Add Feast noodles, 2 +in cart$/ })).toBeInTheDocument()
  })
})

/* ---------------- 대시보드 — 막대 값 글자·목표 막대·지표 칸·기간 칩 ---------------- */

describe('chartValueMarks — 값 글자를 둘 칸', () => {
  it('가장 높은 칸과 강조한 칸만 true다', () => {
    expect(chartValueMarks({ values: [96, 268, 231, 104, 292], emphasis: 4 })).toEqual([false, false, false, false, true])
    expect(chartValueMarks({ values: [96, 268, 231, 104, 173], emphasis: 4 })).toEqual([false, true, false, false, true])
  })

  it('가장 높은 값이 여럿이면 첫 칸만, 값이 없는 칸(null)은 늘 false다', () => {
    expect(chartValueMarks({ values: [5, 9, 9, null], emphasis: 3 })).toEqual([false, true, false, false])
    expect(chartValueMarks({ values: [null, null] })).toEqual([false, false])
  })

  it('모두 0이면 가장 높은 칸이 없다(강조한 칸만)', () => {
    expect(chartValueMarks({ values: [0, 0, 0], emphasis: 2 })).toEqual([false, false, true])
  })
})

describe('BarChart — 값 글자는 가장 높은 막대와 지금 막대에만', () => {
  it('나머지 칸은 값 글자가 비고, 그림 이름은 그대로 값을 말한다', () => {
    const data = [
      { label: '11시', value: 96 },
      { label: '12시', value: 268 },
      { label: '13시', value: 231 },
      { label: '지금', value: 173 },
    ]
    const { container } = render(<BarChart label="시간대별 매출, 12시 268이 가장 많다" data={data} emphasis={3} />)
    const values = [...container.querySelectorAll('.kit-chart-col')].map((col) => col.querySelector('.kit-chart-value')?.textContent ?? null)
    expect(values).toEqual(['', '268', '', '173'])
    expect(screen.getByRole('img', { name: '시간대별 매출, 12시 268이 가장 많다' })).toBeInTheDocument()
  })

  it('values="all"이면 모든 칸에 값 글자를 둔다', () => {
    const { container } = render(<BarChart label="매출" data={[{ label: 'a', value: 1 }, { label: 'b', value: 2 }]} values="all" />)
    expect([...container.querySelectorAll('.kit-chart-value')].map((v) => v.textContent)).toEqual(['1', '2'])
  })
})

describe('Goal·Metrics·Periods', () => {
  it('목표 막대는 값을 말하는 그림이고, 채움 비율을 --kit-goal-value로 넘긴다(0~1로 자른다)', () => {
    const { container } = render(<Goal label="목표까지 216,000원 남았어요" value="86%" ratio={0.856} name="목표 1,500,000원의 86%" />)
    const bar = screen.getByRole('img', { name: '목표 1,500,000원의 86%' })
    expect(bar).toHaveClass('kit-goal-bar')
    expect(bar.style.getPropertyValue('--kit-goal-value')).toBe('0.856')
    expect(container.querySelector('.kit-goal-line')).toHaveTextContent('목표까지 216,000원 남았어요86%')
    const { container: over } = render(<Goal label="달성" value="120%" ratio={1.2} name="목표 달성" />)
    expect(over.querySelector<HTMLElement>('.kit-goal-bar')?.style.getPropertyValue('--kit-goal-value')).toBe('1')
  })

  it('지표 칸의 손봐야 할 보조 줄은 data-tone="danger"다', () => {
    const { container } = render(<Metrics items={[{ label: '픽업 대기', value: '3건', sub: '6분째 기다리는 주문', tone: 'danger' }]} />)
    expect(container.querySelector('.kit-metric-sub')).toHaveAttribute('data-tone', 'danger')
  })

  it('기간 고르기는 채운 칩(.kit-chip)이다', () => {
    render(<Periods label="기간" options={[{ value: 'today', label: '오늘' }]} value="today" onChange={() => {}} />)
    expect(screen.getByRole('button', { name: '오늘' })).toHaveClass('kit-chip')
  })
})

/* ---------------- 설정 — 프로필 카드 ---------------- */

describe('ProfileRow — 버튼이 따로 있는 프로필 카드', () => {
  it('action이 있으면 카드 전체가 링크가 아니고, 오른쪽에 그 버튼이 있다', () => {
    const { container } = render(<ProfileRow name="김국수" sub="010-****-2817" avatar={<svg data-testid="me" />} action={<button type="button" className="kit-profile-action">내 정보 수정</button>} />)
    expect(container.querySelector('a.kit-profile, button.kit-profile')).toBeNull()
    expect(container.querySelector('div.kit-profile')).not.toBeNull()
    expect(screen.getByRole('button', { name: '내 정보 수정' })).toHaveClass('kit-profile-action')
    expect(screen.getByTestId('me').closest('.kit-profile-avatar')).toHaveAttribute('aria-hidden', 'true')
  })
})

/* ---------------- CSS 규약 ---------------- */

describe('앱 화면 CSS — 승인된 꼴의 값', () => {
  const read = (file: string) => readFileSync(resolve(assetsDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

  it('상태 표시에 색 점(::before 원)을 그리지 않는다 — 상태 칩은 채운 면 + 글자다', () => {
    for (const file of ['screen-kit-app.css', 'screen-kit-dashboard.css', 'screen-kit-list.css', 'screen-kit-settings.css']) {
      expect(read(file), file).not.toMatch(/\.kit-(?:state|status)[^{]*::before/)
    }
  })

  it('사진 틀의 기본 모서리는 6(--radius-media), 상세의 사진 머리는 0이다', () => {
    expect(read('screen-kit.css')).toMatch(/--_radius:\s*var\(--kit-frame-radius,\s*var\(--radius-media,\s*var\(--radius-tag,\s*6px\)\)\)/)
    expect(read('screen-kit-detail.css')).toMatch(/\.kit-hero\s*\{[^}]*--kit-frame-radius:\s*0px/)
  })

  it('홈·상세가 함께 쓰는 하단 주문 바·꼬리표·개수 배지는 바탕(screen-kit.css) 한 곳에만 있다', () => {
    const files = ['screen-kit.css', 'screen-kit-app.css', 'screen-kit-list.css', 'screen-kit-form.css', 'screen-kit-detail.css', 'screen-kit-settings.css', 'screen-kit-dashboard.css', 'screen-kit-cart.css']
    for (const part of ['kit-actionbar', 'kit-tags', 'kit-tag', 'kit-count']) {
      const defining = files.filter((file) => new RegExp(`(^|,\\s*)\\.${part}\\s*\\{`, 'm').test(read(file)))
      expect(defining, part).toEqual(['screen-kit.css'])
    }
  })

  it('목록 파일의 상품 칸 예시가 꼬리표·개수 배지·하단 주문 바를 가리킨다 — 홈을 만들 때 여는 파일이다', () => {
    const raw = readFileSync(resolve(assetsDir, 'screen-kit-list.css'), 'utf8')
    for (const part of ['kit-tags', 'kit-tag', 'kit-count', 'kit-actionbar', 'kit-cell-note']) expect(raw, part).toContain(part)
  })

  it('굵기는 역할로 — 제목·가격·상태는 600, 상품 이름은 400이고 맡은 목록·상세 부품에 700·800이 없다', () => {
    expect(read('screen-kit.css')).toMatch(/\.kit-head-title\s*\{[^}]*font-weight:\s*var\(--weight-semibold,\s*600\)/)
    expect(read('screen-kit-app.css')).toMatch(/\.kit-block-title\s*\{[^}]*font-weight:\s*var\(--weight-semibold,\s*600\)/)
    const list = read('screen-kit-list.css')
    expect(list).toMatch(/\.kit-cell-price\s*\{[^}]*font-weight:\s*var\(--weight-semibold,\s*600\)/)
    expect(list).toMatch(/\.kit-cell-name\s*\{[^}]*font-weight:\s*var\(--weight-regular,\s*400\)/)
    for (const file of ['screen-kit-list.css', 'screen-kit-detail.css', 'screen-kit-cart.css']) expect(read(file), file).not.toMatch(/--weight-(?:bold|extrabold)/)
  })

  it('상품 칸 — 이름 15, 가격 15, 정가 13, 보조 줄 13, 순위 표는 사진 왼쪽 위 모서리에 붙는다', () => {
    const list = read('screen-kit-list.css')
    expect(list).toMatch(/\.kit-cell-name\s*\{[^}]*font-size:\s*var\(--text-name,\s*15px\)/)
    expect(list).toMatch(/\.kit-cell-price\s*\{[^}]*font-size:\s*var\(--text-name,\s*15px\)/)
    expect(list).toMatch(/\.kit-cell-original\s*\{[^}]*font-size:\s*var\(--text-meta,\s*13px\)/)
    expect(list).toMatch(/\.kit-cell-note\s*\{[^}]*font-size:\s*var\(--text-meta,\s*13px\)/)
    expect(list).toMatch(/\.kit-cell-rank\s*\{[^}]*inset-inline-start:\s*0;[^}]*inset-block-start:\s*0/)
  })
})

describe('부품 문서 — 0.26.0 시험 실행에서 빠진 것', () => {
  const skill = resolve(process.cwd(), '../skills/suta')
  const readSkill = (path: string) => readFileSync(resolve(skill, path), 'utf8')

  it('분류 줄 코어(categoryRow.ts)를 screen-kit 문서와 목록 CSS 주석이 이름으로 가리키고, 목록 CSS 주석에 순수 JS로 붙이는 법이 있다', () => {
    const patternDoc = readSkill('patterns/screen-kit/PATTERN.md')
    expect(patternDoc).toContain('categoryRow.ts')
    expect(patternDoc).toContain('screen-kit-list.css')
    const list = readSkill('patterns/screen-kit/assets/screen-kit-list.css')
    expect(list).toMatch(/import \{ fitCategoryRow \} from '\.\/categoryRow\.js'/)
    expect(list).toMatch(/fitCategoryRow\(row\)/)
  })

  it('품절은 사진 위 알약 하나 — 같은 문장이 목록 CSS·PATTERN.md·markup.md·화면 관례(홈·목록)에 있다', () => {
    const sentence = '품절은 사진 위 알약 하나로 적는다 — 보조 줄·꼬리표에 "품절"·"오늘 품절"을 다시 쓰지 않고, 알약에 없는 정보(다시 파는 때·품절 사유)만 둔다.'
    for (const path of ['patterns/screen-kit/assets/screen-kit-list.css', 'patterns/screen-kit/PATTERN.md', 'patterns/screen-kit/references/markup.md', 'patterns/layout-principles/references/screen-conventions.md']) {
      expect(readSkill(path), path).toContain(sentence)
    }
  })
})

describe('AppBar·ActionBar·SettingsRow — 하위 화면 머리·가운데 주문 바·읽기만 하는 행', () => {
  it('앱 머리 앞에 뒤로 버튼을 두고, 하위 화면이면 data-size="sub"(20/600)다', async () => {
    render(<AppBar title="설정" size="sub" leading={<a className="kit-icon-button" href="#/" aria-label="뒤로" />} />)
    const heading = screen.getByRole('heading', { level: 1, name: '설정' })
    expect(heading).toHaveAttribute('data-size', 'sub')
    expect(screen.getByRole('link', { name: '뒤로' }).nextElementSibling).toBe(heading)
  })

  it('하단 고정 바를 가운데 한 줄("2개 · 14,500원 주문하기")로 둔다', async () => {
    const { ActionBar } = await import('@skills/screen-kit/assets/ScreenKit')
    const { container } = render(<ActionBar label="2개 · 14,500원 주문하기" align="center" />)
    expect(container.querySelector('.kit-actionbar')).toHaveAttribute('data-align', 'center')
    expect(screen.getByRole('button', { name: '2개 · 14,500원 주문하기' })).toBeInTheDocument()
  })

  it('href·onClick이 없는 행은 누를 수 없는 줄이고 꺾쇠가 없다(앱 버전)', async () => {
    const { SettingsRow } = await import('@skills/screen-kit/assets/ScreenKitSettings')
    const { container } = render(
      <ul>
        <SettingsRow label="앱 버전" value="3.2.0 최신" />
      </ul>,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.querySelector('.kit-row-link')).toHaveAttribute('data-static')
    expect(container.querySelector('.kit-chevron')).toBeNull()
    expect(container.querySelector('.kit-row')).toHaveTextContent('앱 버전 3.2.0 최신')
  })
})
