import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { AppBar, CategoryRow, ChipRow, ItemRow, SearchField, StateChip, Steps, stepStates } from '@skills/screen-kit/assets/ScreenKitApp'
import { BarChart, Goal, Metrics, Periods, chartValueMarks } from '@skills/screen-kit/assets/ScreenKitDashboard'
import { ProfileRow } from '@skills/screen-kit/assets/ScreenKitSettings'
import { PhotoFrame, ProductCell } from '@skills/screen-kit/assets/ScreenKit'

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

describe('CategoryRow — 그림 분류 줄', () => {
  it('이름 있는 묶음 안의 버튼이고, 이름은 보이는 글자다. 그림은 장식이다', () => {
    const onChange = vi.fn()
    const { container } = render(
      <CategoryRow
        label="메뉴 분류"
        value="all"
        onChange={onChange}
        options={[
          { value: 'all', label: '전체', art: <svg data-testid="art" /> },
          { value: 'noodle', label: '국수', art: <svg /> },
        ]}
      />,
    )
    expect(screen.getByRole('group', { name: '메뉴 분류' })).toHaveClass('kit-categories')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('.kit-category-art')).toHaveAttribute('aria-hidden', 'true')
    fireEvent.click(screen.getByRole('button', { name: '국수' }))
    expect(onChange).toHaveBeenCalledWith('noodle')
  })
})

/* ---------------- 앱 머리·상태 칩·사진 줄 ---------------- */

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

/* ---------------- 상품 칸 — 순위·꼬리표·급한 사실 ---------------- */

describe('ProductCell — 순위 칩·꼬리표', () => {
  it('순위는 사진 위 숫자 칩이고 "인기 1위"로 읽힌다. 꼬리표는 목록이다', () => {
    const { container } = render(
      <ul>
        <ProductCell name="잔치국수" price="7,000원" rank={1} tags={['멸치 육수', '곱빼기 가능']} media={<PhotoFrame src="/a.webp" alt="" />} />
      </ul>,
    )
    const rank = container.querySelector('.kit-cell-rank')
    expect(rank).toHaveTextContent('인기 1위')
    expect(rank?.querySelector('[aria-hidden="true"]')).toHaveTextContent('1')
    expect([...container.querySelectorAll('.kit-tags .kit-tag')].map((tag) => tag.textContent)).toEqual(['멸치 육수', '곱빼기 가능'])
  })

  it('서둘러야 할 사실(남은 수량)은 noteTone="danger"로 빨강 굵게', () => {
    const { container } = render(
      <ul>
        <ProductCell name="들깨 칼국수" price="9,500원" note="오늘 3그릇 남았어요" noteTone="danger" media={<PhotoFrame src="/a.webp" alt="" />} />
      </ul>,
    )
    expect(container.querySelector('.kit-cell-note')).toHaveAttribute('data-tone', 'danger')
  })
})

describe('ProductCell — 담은 수 배지와 버튼 이름', () => {
  const media = <PhotoFrame src="/a.webp" alt="" />

  it('담은 수가 있으면 담기 원 위에 개수 배지를 두고, 보이는 숫자가 버튼 이름 안에 낱말로 들어간다', () => {
    const { container } = render(
      <ul>
        <ProductCell name="잔치국수" price="7,000원" media={media} onAdd={() => {}} count={1} />
      </ul>,
    )
    const button = screen.getByRole('button', { name: /^잔치국수 담기, 담은 수 1 ?개$/ })
    expect(button).not.toHaveAttribute('aria-label')
    const badge = button.querySelector('.kit-count')
    expect(badge).toHaveTextContent('1')
    expect(badge).not.toHaveAttribute('aria-hidden')
    expect(container.querySelectorAll('.kit-count')).toHaveLength(1)
  })

  it('담은 것이 없으면 배지가 없고 이름은 "담기"뿐이다', () => {
    const { container } = render(
      <ul>
        <ProductCell name="비빔국수" price="7,200원" media={media} onAdd={() => {}} />
      </ul>,
    )
    expect(screen.getByRole('button', { name: '비빔국수 담기' })).toBeInTheDocument()
    expect(container.querySelector('.kit-count')).toBeNull()
  })

  it('다른 언어의 낭독 글자로 바꿀 수 있다 — 숫자는 그대로 이름 안에 있다', () => {
    render(
      <ul>
        <ProductCell name="Feast noodles" price="₩7,000" media={media} onAdd={() => {}} count={2} labels={{ add: (name) => `Add ${name}`, inCart: { before: ', ', after: ' in cart' } }} />
      </ul>,
    )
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

  it('사진 틀의 기본 모서리는 12(--radius-card), 상세의 사진 머리는 0이다', () => {
    expect(read('screen-kit.css')).toMatch(/--_radius:\s*var\(--kit-frame-radius,\s*var\(--radius-card,\s*12px\)\)/)
    expect(read('screen-kit-detail.css')).toMatch(/\.kit-hero\s*\{[^}]*--kit-frame-radius:\s*0px/)
  })

  it('홈·상세가 함께 쓰는 하단 주문 바·꼬리표·개수 배지는 바탕(screen-kit.css) 한 곳에만 있다', () => {
    const files = ['screen-kit.css', 'screen-kit-app.css', 'screen-kit-list.css', 'screen-kit-form.css', 'screen-kit-detail.css', 'screen-kit-settings.css', 'screen-kit-dashboard.css']
    for (const part of ['kit-actionbar', 'kit-tags', 'kit-tag', 'kit-count']) {
      const defining = files.filter((file) => new RegExp(`(^|,\\s*)\\.${part}\\s*\\{`, 'm').test(read(file)))
      expect(defining, part).toEqual(['screen-kit.css'])
    }
  })

  it('목록 파일의 상품 칸 예시가 꼬리표·담은 수 배지·하단 주문 바를 가리킨다 — 홈을 만들 때 여는 파일이다', () => {
    const raw = readFileSync(resolve(assetsDir, 'screen-kit-list.css'), 'utf8')
    for (const part of ['kit-tags', 'kit-tag', 'kit-count', 'kit-actionbar', 'kit-cell-note']) expect(raw, part).toContain(part)
  })

  it('쪽 제목·구역 제목·가격은 800이다', () => {
    expect(read('screen-kit.css')).toMatch(/\.kit-head-title\s*\{[^}]*font-weight:\s*var\(--weight-extrabold,\s*800\)/)
    expect(read('screen-kit-app.css')).toMatch(/\.kit-block-title\s*\{[^}]*font-weight:\s*var\(--weight-extrabold,\s*800\)/)
    expect(read('screen-kit-list.css')).toMatch(/\.kit-cell-price\s*\{[^}]*font-weight:\s*var\(--weight-extrabold,\s*800\)/)
  })
})

describe('AppBar·ActionBar·SettingsRow — 하위 화면 머리·가운데 주문 바·읽기만 하는 행', () => {
  it('앱 머리 앞에 뒤로 버튼을 두고, 하위 화면이면 data-size="sub"(20/800)다', async () => {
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
