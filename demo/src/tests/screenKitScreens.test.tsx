import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { ActionBar } from '@skills/screen-kit/assets/ScreenKit'
import { CheckList, OptionSection, PickGroup } from '@skills/screen-kit/assets/ScreenKitDetail'
import { ProfileRow, SettingsGroup, SettingsRow } from '@skills/screen-kit/assets/ScreenKitSettings'
import { AnswerHead, BarChart, Metrics, Periods, TodoRows, barShare } from '@skills/screen-kit/assets/ScreenKitDashboard'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')

/* ---------------- 상세 ---------------- */

describe('OptionSection — 옵션 구역 머리', () => {
  it('제목과 고르는 법 한 줄이 있고, 구역의 이름은 제목이다', () => {
    render(
      <OptionSection title="면 양" hint="하나 선택">
        <p>내용</p>
      </OptionSection>,
    )
    const section = screen.getByRole('region', { name: '면 양' })
    expect(section).toHaveClass('kit-option')
    expect(screen.getByRole('heading', { level: 2, name: '면 양' })).toHaveClass('kit-option-title')
    expect(screen.getByText('하나 선택')).toHaveClass('kit-option-hint')
  })
})

describe('PickGroup — 하나 고르는 칸', () => {
  it('고르지 않고 내면 묶음에 오류를 잇고, 고르면 사라진다', () => {
    const { rerender } = render(<PickGroup name="size" label="면 양" options={OPTIONS} value="" onChange={() => {}} error="하나를 골라 주세요." />)
    const group = screen.getByRole('radiogroup', { name: '면 양' })
    expect(group).toHaveAttribute('aria-invalid', 'true')
    expect(group).toHaveAccessibleDescription('하나를 골라 주세요.')
    rerender(<PickGroup name="size" label="면 양" options={OPTIONS} value="regular" onChange={() => {}} />)
    expect(group).not.toHaveAttribute('aria-invalid')
    expect(screen.queryByText('하나를 골라 주세요.')).toBeNull()
  })

  const OPTIONS = [
    { value: 'regular', label: '보통' },
    { value: 'large', label: '곱빼기', extra: '+1,500원' },
  ]

  it('네이티브 라디오 묶음이다 — 고른 것은 checked, 이름은 보이는 글자', () => {
    render(<PickGroup name="size" label="면 양" options={OPTIONS} value="regular" onChange={() => {}} />)
    expect(screen.getByRole('radiogroup', { name: '면 양' })).toHaveClass('kit-picks')
    expect(screen.getByRole('radio', { name: '보통' })).toBeChecked()
    expect(screen.getByRole('radio', { name: '곱빼기 +1,500원' })).not.toBeChecked()
  })

  it('누르면 그 값으로 onChange를 부른다', () => {
    const onChange = vi.fn()
    render(<PickGroup name="size" label="면 양" options={OPTIONS} value="regular" onChange={onChange} />)
    fireEvent.click(screen.getByRole('radio', { name: '곱빼기 +1,500원' }))
    expect(onChange).toHaveBeenCalledWith('large')
  })

  it('보이는 구역 제목이 있으면 그 id로 이름을 잇는다', () => {
    render(
      <>
        <h2 id="size-title">면 양</h2>
        <PickGroup name="size" labelledBy="size-title" options={OPTIONS} value="large" onChange={() => {}} />
      </>,
    )
    expect(screen.getByRole('radiogroup', { name: '면 양' })).toBeInTheDocument()
  })
})

describe('CheckList — 여러 개 고르는 체크 행', () => {
  const OPTIONS = [
    { value: 'egg', label: '달걀지단 더', price: '+1,000원' },
    { value: 'laver', label: '김가루 더', price: '+500원' },
    { value: 'mandu', label: '손만두 2개', price: '+3,000원', disabled: true },
  ]

  it('행마다 실제 체크 상자이고, 이름은 행의 보이는 글자(이름 + 추가 금액)다', () => {
    render(<CheckList label="추가" options={OPTIONS} values={['egg']} onChange={() => {}} />)
    expect(screen.getByRole('group', { name: '추가' })).toHaveClass('kit-checks')
    const egg = screen.getByRole('checkbox', { name: '달걀지단 더 +1,000원' })
    expect(egg).toBeChecked()
    expect(egg).toHaveAttribute('type', 'checkbox')
    expect(screen.getByRole('checkbox', { name: '김가루 더 +500원' })).not.toBeChecked()
  })

  it('누르면 켜고 끈 뒤의 값 목록으로 onChange를 부른다(옵션 순서 유지)', () => {
    const onChange = vi.fn()
    const { rerender } = render(<CheckList label="추가" options={OPTIONS} values={['egg']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('checkbox', { name: '김가루 더 +500원' }))
    expect(onChange).toHaveBeenLastCalledWith(['egg', 'laver'])
    rerender(<CheckList label="추가" options={OPTIONS} values={['laver', 'egg']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('checkbox', { name: '달걀지단 더 +1,000원' }))
    expect(onChange).toHaveBeenLastCalledWith(['laver'])
  })

  it('고를 수 없는 행은 disabled다', () => {
    render(<CheckList label="추가" options={OPTIONS} values={[]} onChange={() => {}} />)
    expect(screen.getByRole('checkbox', { name: '손만두 2개 +3,000원' })).toBeDisabled()
  })
})

describe('ActionBar — 하단 고정 바', () => {
  it('버튼 하나에 행동 이름과 합계가 보이는 글자로 든다', () => {
    const onClick = vi.fn()
    const { container } = render(<ActionBar label="담기" total="16,000원" onClick={onClick} />)
    const button = screen.getByRole('button', { name: '담기 16,000원' })
    expect(button).toHaveClass('kit-button')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.kit-actionbar')).not.toHaveAttribute('data-fixed')
  })

  it('fixed면 화면에 고정하는 표시를 단다(본문 아래 자리는 .kit-actionbar-space)', () => {
    const { container } = render(<ActionBar label="담기" total="7,000원" fixed />)
    expect(container.querySelector('.kit-actionbar')).toHaveAttribute('data-fixed')
  })
})

/* ---------------- 설정 ---------------- */

describe('ProfileRow — 프로필 줄', () => {
  it('행 전체가 링크이고, 이름은 보이는 글자(이름 + 보조)다', () => {
    render(<ProfileRow name="김국수" sub="noodle@example.com" href="#/me" />)
    expect(screen.getByRole('link', { name: '김국수 noodle@example.com' })).toHaveClass('kit-profile')
  })

  it('사진이 없으면 회색 원 + 사람 선 아이콘이다 — 이름 첫 글자를 넣지 않는다(사용자 결정 2026-12-02)', () => {
    const { container } = render(<ProfileRow name="Alex Kim" href="#/me" />)
    const avatar = container.querySelector('.kit-profile-avatar')
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
    expect(avatar).toHaveTextContent('')
    expect(avatar?.querySelector('svg')).not.toBeNull()
  })

  it('사진이 있으면 원 안에 사진을 넣는다(이름이 옆 글자로 있어 alt는 비운다)', () => {
    const { container } = render(<ProfileRow name="김국수" photo="/me.webp" href="#/me" />)
    expect(container.querySelector('.kit-profile-avatar img')).toHaveAttribute('alt', '')
  })
})

describe('ProfileRow shape="square" · .kit-switch-lead — 가게 앱의 설정', () => {
  const settingsCss = readFileSync(resolve(assetsDir, 'screen-kit-settings.css'), 'utf8')

  it('가게 사진은 원이 아니라 네모 48이다 — 이름을 말하는 줄이지 화면의 주인공이 아니다', () => {
    const { container } = render(<ProfileRow name="성수 국수집" photo="/shop.webp" shape="square" href="#/shop" />)
    expect(container.querySelector('.kit-profile-avatar')).toHaveAttribute('data-shape', 'square')
    expect(settingsCss).toMatch(/\.kit-profile-avatar\[data-shape='square'\] \{\s*inline-size: 48px;/)
  })

  it('가장 큰 스위치는 24/600이고 프로필 줄과는 띠가 아니라 선 하나로 갈린다', () => {
    expect(settingsCss).toMatch(/\.kit-switch-lead \.switch-label \{\s*font-size: var\(--text-title, 24px\);\s*font-weight: var\(--weight-semibold, 600\);/)
    expect(settingsCss).toMatch(/\.kit-profile:has\(\+ \.kit-switch-lead\) \{\s*margin-block-end: 0;/)
    expect(settingsCss).toMatch(/\.kit-profile:has\(\+ \.kit-switch-lead\)::after \{[^}]*block-size: 1px;\s*background: var\(--color-line, #ededed\);/)
  })
})

describe('SettingsGroup·SettingsRow — 폭 가득 행', () => {
  it('묶음 이름이 구역의 이름이고, 아래 안내 한 줄이 있다', () => {
    render(
      <SettingsGroup label="화면" note="테마는 기기 설정을 따라요">
        <SettingsRow label="언어" value="한국어" href="#/lang" />
      </SettingsGroup>,
    )
    const group = screen.getByRole('region', { name: '화면' })
    expect(group.querySelector('ul.kit-rows')).not.toBeNull()
    expect(screen.getByText('테마는 기기 설정을 따라요')).toHaveClass('kit-group-note')
  })

  it('aside — 묶음이 멈춘 까닭은 이름 옆에 서고, 구역의 이름이 아니라 설명으로 읽힌다', () => {
    render(
      <SettingsGroup label="주문 방식" aside="주문을 받지 않는 동안 멈춤">
        <SettingsRow label="배달" />
      </SettingsGroup>,
    )
    expect(screen.getByRole('region', { name: '주문 방식' })).toHaveAccessibleDescription('주문을 받지 않는 동안 멈춤')
  })

  it('링크 행은 행 전체가 누르는 영역이고, 이름은 라벨 + 현재 값(보이는 글자)이다', () => {
    render(
      <ul>
        <SettingsRow label="언어" value="한국어" href="#/lang" />
      </ul>,
    )
    const link = screen.getByRole('link', { name: '언어 한국어' })
    expect(link).toHaveClass('kit-row-link')
    expect(link.closest('li')).toHaveClass('kit-row')
  })

  it('href 대신 onClick이면 버튼 행이다(바텀시트로 고를 때)', () => {
    const onClick = vi.fn()
    render(
      <ul>
        <SettingsRow label="테마" value="기기 설정 따름" onClick={onClick} />
      </ul>,
    )
    fireEvent.click(screen.getByRole('button', { name: '테마 기기 설정 따름' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('screen-kit-settings.css — 새 값(2026-12-24)', () => {
  const raw = readFileSync(resolve(assetsDir, 'screen-kit-settings.css'), 'utf8')
  const css = raw.replace(/\/\*[\s\S]*?\*\//g, '')
  const rule = (selector: string) => css.match(new RegExp(`(?:^|\\})\\s*${selector.replace(/\./g, '\\.')}\\s*\\{([^}]*)\\}`))?.[1] ?? ''

  it('행 이름은 16/400, 현재 값은 회색 400, 묶음 이름은 14/500 회색이다', () => {
    for (const selector of ['.kit-row-label', '.kit-row-switch .switch-label']) {
      expect(rule(selector), selector).toMatch(/font-size:\s*var\(--text-body, 16px\);\s*font-weight:\s*var\(--weight-regular, 400\)/)
    }
    expect(rule('.kit-row-value')).toMatch(/--color-text-secondary/)
    expect(rule('.kit-row-value')).not.toMatch(/--weight-(?:medium|semibold|bold)/)
    expect(rule('.kit-group-label')).toMatch(/font-size:\s*var\(--text-small, 14px\);\s*font-weight:\s*var\(--weight-medium, 500\)/)
  })

  it('700·800을 쓰지 않는다', () => {
    expect(css).not.toMatch(/--weight-(?:bold|extrabold)/)
  })

  it('묶음과 프로필은 폭 가득한 흰 구역이고 사이는 8 띠다 — 넓은 화면의 열 안에서만 둥글다', () => {
    for (const selector of ['.kit-group', '.kit-profile']) {
      expect(rule(selector), selector).toMatch(/margin:\s*0 var\(--kit-card-inline, 0px\) var\(--kit-card-gap, var\(--band, 8px\)\)/)
      expect(rule(selector), selector).toMatch(/border-radius:\s*var\(--kit-rows-radius, var\(--kit-card-radius, var\(--_card-wide, 0px\)\)\)/)
      expect(rule(selector), selector).toMatch(/background:\s*var\(--color-surface, #fff\)/)
    }
  })

  it('파일 머리 주석에 화면 하나를 통째로 조립하는 마크업이 있다', () => {
    const head = raw.slice(0, raw.indexOf('*/'))
    for (const part of ['kit-canvas', 'kit-topbar', 'kit-topbar-title', 'kit-profile', 'kit-group', 'kit-rows', 'switch kit-row-switch', 'kit-row-value', 'kit-text-links']) {
      expect(head, part).toContain(part)
    }
  })
})

/* ---------------- 대시보드 ---------------- */

describe('barShare — 막대 높이(가장 큰 값에 대한 비율)', () => {
  it('가장 큰 값이 1이고 나머지는 그 비율이다', () => {
    expect(barShare({ values: [50, 100, 25] })).toEqual([0.5, 1, 0.25])
  })

  it('값이 없는 칸(null)은 null로 두고 최댓값 계산에서 뺀다', () => {
    expect(barShare({ values: [10, null, 40] })).toEqual([0.25, null, 1])
  })

  it('모두 0이면 0이다(0으로 나누지 않는다)', () => {
    expect(barShare({ values: [0, 0] })).toEqual([0, 0])
    expect(barShare({ values: [] })).toEqual([])
  })

  it('음수는 0으로 그린다(막대가 아래로 뚫고 나가지 않게)', () => {
    expect(barShare({ values: [-5, 10] })).toEqual([0, 1])
  })

  it('max를 주면 축의 위 끝을 그 값까지 늘린다(목표선이 가장 큰 막대보다 높을 때) — 값보다 작은 max는 무시한다', () => {
    expect(barShare({ values: [5, 10], max: 20 })).toEqual([0.25, 0.5])
    expect(barShare({ values: [5, 10], max: 4 })).toEqual([0.5, 1])
  })
})

describe('BarChart — CSS 막대 줄', () => {
  const DATA = [
    { label: '11', value: 98 },
    { label: '12', value: 236 },
    { label: '19', value: null },
  ]

  it('그림 하나(role="img")이고, 이름은 값을 말하는 문장이다', () => {
    render(<BarChart label="시간대별 매출, 단위 천 원. 11시 98, 12시 236" data={DATA} />)
    expect(screen.getByRole('img', { name: '시간대별 매출, 단위 천 원. 11시 98, 12시 236' })).toHaveClass('kit-chart')
  })

  it('막대 높이는 --kit-chart-value(가장 큰 값에 대한 비율)로 넘기고, 값 글자를 막대 위에 둔다', () => {
    const { container } = render(<BarChart label="매출" data={DATA} format={(value) => value.toLocaleString('ko-KR')} />)
    const columns = container.querySelectorAll<HTMLElement>('.kit-chart-col')
    expect(columns).toHaveLength(3)
    expect(columns[1].style.getPropertyValue('--kit-chart-value')).toBe('1')
    expect(columns[0].style.getPropertyValue('--kit-chart-value')).toBe(String(98 / 236))
    expect(columns[1].querySelector('.kit-chart-value')).toHaveTextContent('236')
    expect(columns[0].querySelector('.kit-chart-label')).toHaveTextContent('11')
  })

  it('값이 없는 칸은 비워 두고(data-empty) 값 글자가 없다', () => {
    const { container } = render(<BarChart label="매출" data={DATA} />)
    const empty = container.querySelectorAll('.kit-chart-col')[2]
    expect(empty).toHaveAttribute('data-empty')
    expect(empty.querySelector('.kit-chart-value')).toBeNull()
  })

  it('max를 넘기면 막대 높이가 그 축을 따른다(학습 홈의 목표선과 같은 축)', () => {
    const { container } = render(<BarChart label="학습 시간" data={[{ label: '월', value: 10 }]} max={20} />)
    expect(container.querySelector<HTMLElement>('.kit-chart-col')?.style.getPropertyValue('--kit-chart-value')).toBe('0.5')
  })

  it('강조할 칸 하나만 data-emphasis다', () => {
    const { container } = render(<BarChart label="매출" data={DATA} emphasis={1} />)
    const marked = container.querySelectorAll('[data-emphasis]')
    expect(marked).toHaveLength(1)
    expect(marked[0]).toBe(container.querySelectorAll('.kit-chart-col')[1])
  })
})

describe('TodoRows — 지금 할 일', () => {
  it('여기서 끝나는 일은 버튼, 다른 화면의 일은 행 전체가 링크다. 넘긴 값도 이름에 든다', () => {
    const onAccept = vi.fn()
    render(
      <TodoRows
        label="지금 할 일"
        items={[
          { name: '잔치국수 2', sub: '18:42 새 주문', action: <button onClick={onAccept}>받기</button> },
          { name: '손만두 1', sub: '픽업 대기', late: '6분째 기다림', href: '#/orders' },
        ]}
      />,
    )
    expect(screen.getByRole('list', { name: '지금 할 일' }).children).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: '받기' }))
    expect(onAccept).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('link', { name: '손만두 1 픽업 대기 6분째 기다림' })).toHaveAttribute('href', '#/orders')
  })
})

describe('AnswerHead·Periods·Metrics', () => {
  it('답 머리 — 라벨이 제목이고 큰 수치·비교 한 줄이 이어진다', () => {
    const { container } = render(<AnswerHead label="오늘 매출" value="1,284,000원" compare="지난주보다 ▲ 96,000원" />)
    expect(screen.getByRole('heading', { level: 1, name: '오늘 매출' })).toHaveClass('kit-answer-label')
    expect(container.querySelector('.kit-answer-value')).toHaveTextContent('1,284,000원')
    expect(container.querySelector('.kit-answer-compare')).toHaveTextContent('지난주보다 ▲ 96,000원')
  })

  it('기간 고르기 look="line" — 상자 없는 글자 탭도 같은 묶음·같은 aria-pressed다', () => {
    render(<Periods look="line" label="기간" options={[{ value: 'today', label: '오늘' }, { value: 'week', label: '이번 주' }]} value="week" onChange={() => {}} />)
    expect(screen.getByRole('group', { name: '기간' })).toHaveClass('kit-period-line')
    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('이번 주')
  })

  it('기간 고르기 — 이름 있는 묶음 안의 글자 버튼, 고른 것은 aria-pressed', () => {
    const onChange = vi.fn()
    render(
      <Periods
        label="기간"
        options={[
          { value: 'today', label: '오늘' },
          { value: 'week', label: '이번 주' },
        ]}
        value="today"
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('group', { name: '기간' })).toHaveClass('kit-periods')
    expect(screen.getByRole('button', { name: '오늘' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: '이번 주' }))
    expect(onChange).toHaveBeenCalledWith('week')
  })

  it('지표 — 정의 목록(라벨 → 값 → 보조)이다', () => {
    const { container } = render(
      <Metrics
        items={[
          { label: '주문', value: '148건', sub: '지난주 139건' },
          { label: '품절', value: '1개' },
        ]}
      />,
    )
    const list = container.querySelector('dl.kit-metrics')
    expect(list?.querySelectorAll('.kit-metric')).toHaveLength(2)
    expect(list?.querySelector('dt')).toHaveTextContent('주문')
    expect(list?.querySelector('.kit-metric-value')).toHaveTextContent('148건')
    expect(list?.querySelector('.kit-metric-sub')).toHaveTextContent('지난주 139건')
    expect(list).not.toHaveAttribute('data-layout')
  })

  it('rows — 같은 정의 목록이 상자 없는 행이 된다', () => {
    const { container } = render(<Metrics layout="rows" items={[{ label: '오늘 목표', value: '1,500,000원', sub: '216,000원 남음' }]} />)
    expect(container.querySelector('dl.kit-metrics')).toHaveAttribute('data-layout', 'rows')
  })
})

/* ---------------- CSS 규약 ---------------- */

describe('screen-kit-dashboard.css — 승인된 꼴의 값(2026-12-24)', () => {
  const css = readFileSync(resolve(assetsDir, 'screen-kit-dashboard.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  /** 쿼리 밖(좁은 화면이 기본)의 규칙 한 덩어리 — 같은 선택자가 쿼리 안에 또 있어도 첫 번째가 기본값이다 */
  const rule = (selector: string) => css.match(new RegExp(`^${selector.replace(/[.[\]()*+?^$|]/g, '\\$&')} \\{[^}]*\\}`, 'm'))?.[0] ?? ''

  it('굵기는 400·500·600만 — 700·800이 없다', () => {
    expect(css).not.toMatch(/--weight-(?:bold|extrabold)|font-weight:\s*[789]00/)
  })

  it('답 숫자는 30/600(넓으면 40), 라벨은 14/400이다', () => {
    expect(rule('.kit-answer-value')).toMatch(/--kit-answer-size, var\(--text-display, 30px\)/)
    expect(rule('.kit-answer-value')).toMatch(/font-weight: var\(--weight-semibold, 600\)/)
    expect(css).toMatch(/--kit-answer-size-wide, var\(--text-hero, 40px\)/)
    expect(rule('.kit-answer-label')).toMatch(/font-size: var\(--text-small, 14px\);[^}]*font-weight: var\(--weight-regular, 400\)/)
  })

  it('지표 값은 22/600, 라벨은 13/400 — 띄운 상자 넷이 아니라 회색 상자 하나 안에서 나눈다', () => {
    expect(rule('.kit-metric-value')).toMatch(/--kit-metric-value-size, clamp\([^)]*22px\)/)
    expect(rule('.kit-metric-value')).toMatch(/font-weight: var\(--weight-semibold, 600\)/)
    expect(css).toMatch(/\.kit-metric dt,\s*\.kit-metric-label \{[^}]*var\(--text-meta, 13px\)[^}]*var\(--weight-regular, 400\)/)
    // dd 초기화가 값·보조 줄의 위 간격(4·2)을 이기면 세 줄이 붙는다 — 초기화는 명시도를 더하지 않는다
    expect(css).not.toMatch(/^\.kit-metric dd \{/m)
    expect(css).toMatch(/^:where\(\.kit-metric\) dd \{\s*margin: 0/m)
    expect(rule('.kit-metric-value')).toMatch(/margin-block-start: var\(--space-1, 4px\)/)
    expect(rule('.kit-metrics')).toMatch(/background:/)
    expect(rule('.kit-metric')).not.toMatch(/background|border-radius/)
  })

  it('왼쪽에 놓인 큰 금액·지표에는 자릿수 맞춤(tabular-nums)을 쓰지 않는다 — 자간이 벌어져 보인다. 오른쪽 정렬 금액 열에만 쓴다', () => {
    for (const selector of ['.kit-answer-value', '.kit-metric-value', '.kit-goal-line', '.kit-rank-sub']) expect(rule(selector), selector).not.toMatch(/tabular-nums/)
    for (const selector of ['.kit-table .kit-table-num', '.kit-rank-value']) expect(rule(selector), selector).toMatch(/tabular-nums/)
  })

  it('폰에서는 8px 회색 띠를 첫 구역에 한 번만 긋고 나머지는 간격으로 가른다. 넓으면 띠가 없다', () => {
    expect(rule('.kit-board > *')).not.toMatch(/border/)
    expect(rule('.kit-board > :first-child')).toMatch(/border-block-start: var\(--kit-band, var\(--band, 8px\)\) solid var\(--color-canvas/)
    const wide = css.slice(css.indexOf('@container kit (min-width: 768px)'))
    expect(wide).toMatch(/\.kit-board > :is\(\*, :first-child\) \{[^}]*border: 0/)
  })

  it('행 꼴의 지표는 회색 상자가 없다 — 큰 답 숫자 아래에 온다', () => {
    expect(rule(".kit-metrics[data-layout='rows']")).toMatch(/background: none/)
    expect(rule(".kit-metrics[data-layout='rows'] > .kit-metric")).toMatch(/min-block-size: 48px/)
  })
})

describe('표 — 좁은 화면에서 목록으로 바뀐다', () => {
  const css = readFileSync(resolve(assetsDir, 'screen-kit-dashboard.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

  it('screen-kit-dashboard.css가 화면 틀(컨테이너) 쿼리 안에서 표의 display를 바꾼다(검사 규칙 table-squeeze)', () => {
    const query = css.slice(css.indexOf('@container kit'))
    expect(query).toMatch(/\.kit-table[^{]*\{[^}]*display\s*:/)
  })

  it('둘째 줄의 상태는 금액 아래 오른쪽 끝에 서고, 앞에 가운뎃점을 두지 않는다', () => {
    const narrow = css.slice(css.indexOf('@container kit (width < 600px)'))
    expect(narrow).toMatch(/td:has\(> \.kit-status\) \{[^}]*--_dot: none;[^}]*margin-inline-start: auto/)
    expect(narrow).toMatch(/content: var\(--_dot, '·'\)/)
  })
})
