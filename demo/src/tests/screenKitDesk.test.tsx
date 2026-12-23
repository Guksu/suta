import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import {
  ChosenChips,
  DeadlineAnchor,
  DeskCheck,
  DeskPanel,
  DeskShell,
  DeskTableHead,
  DoneCheck,
  FilterRail,
  Pager,
  RowMenu,
  SortChoice,
  SortHeader,
  StatusSelect,
  TaskGroup,
} from '@skills/screen-kit/assets/ScreenKitDesk'
import type { SortState } from '@skills/screen-kit/assets/deskList'
import { auditAll } from '../../../skills/suta/scripts/auditAll'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/* ---------------- 체크·표 머리·일괄 처리 ---------------- */

describe('DeskCheck — 실제 체크 상자', () => {
  it('일부만 고르면 indeterminate(낭독은 mixed)', () => {
    render(<DeskCheck checked="mixed" onChange={() => {}} label="전체 선택" />)
    const box = screen.getByRole('checkbox', { name: '전체 선택' }) as HTMLInputElement
    expect(box.indeterminate).toBe(true)
    expect(box.checked).toBe(false)
  })

  it('label 요소 안에 두면 보이는 글자가 이름이다', () => {
    render(
      <label>
        <DeskCheck checked onChange={() => {}} />
        개발 64
      </label>,
    )
    expect(screen.getByRole('checkbox', { name: '개발 64' })).toBeChecked()
  })
})

const HeadHarness = () => {
  const [selected, setSelected] = useState<string[]>([])
  return (
    <table>
      <DeskTableHead
        checkState={selected.length === 0 ? 'none' : selected.length === 2 ? 'all' : 'some'}
        onToggleAll={() => setSelected(selected.length === 2 ? [] : ['a', 'b'])}
        allLabel="이 쪽 모두 선택"
        selectedCount={selected.length}
        selectedText={`${selected.length}명 선택`}
        actions={<button type="button">등급 바꾸기</button>}
        clearLabel="선택 해제"
        onClear={() => setSelected([])}
        span={2}
      >
        <th>이름</th>
        <th>금액</th>
      </DeskTableHead>
      <tbody>
        <tr>
          <td>
            <button type="button" onClick={() => setSelected(['a'])}>
              하나 고르기
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

describe('DeskTableHead — 열 머리 줄 ↔ 일괄 처리 줄', () => {
  it('고른 행이 없으면 열 머리, 생기면 같은 자리가 "N명 선택 · 행동 · 선택 해제"가 된다', () => {
    render(<HeadHarness />)
    expect(screen.getByRole('columnheader', { name: '이름' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '하나 고르기' }))
    expect(screen.queryByRole('columnheader', { name: '이름' })).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('1명 선택')
    expect(screen.getByRole('button', { name: '등급 바꾸기' })).toBeInTheDocument()
    expect((screen.getByRole('checkbox', { name: '이 쪽 모두 선택' }) as HTMLInputElement).indeterminate).toBe(true)
  })

  it('머리 체크는 두 줄에서 같은 요소다 — 모두 고르고 풀어도 포커스가 그대로', () => {
    render(<HeadHarness />)
    const box = screen.getByRole('checkbox', { name: '이 쪽 모두 선택' })
    box.focus()
    fireEvent.click(box)
    expect(screen.getByRole('checkbox', { name: '이 쪽 모두 선택' })).toBe(box)
    expect(document.activeElement).toBe(box)
  })

  it('"선택 해제"를 누르면 줄이 돌아오고 포커스는 머리 체크로 간다', () => {
    render(<HeadHarness />)
    fireEvent.click(screen.getByRole('button', { name: '하나 고르기' }))
    fireEvent.click(screen.getByRole('button', { name: '선택 해제' }))
    expect(screen.getByRole('columnheader', { name: '이름' })).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: '이 쪽 모두 선택' }))
  })
})

describe('SortHeader — 정렬 머리', () => {
  const Harness = () => {
    const [sort, setSort] = useState<SortState>({ key: 'date', direction: 'descending' })
    return (
      <table>
        <thead>
          <tr>
            <SortHeader label="최근 주문일" sortKey="date" sort={sort} onSort={setSort} />
            <SortHeader label="누적 금액" sortKey="amount" sort={sort} onSort={setSort} numeric />
          </tr>
        </thead>
      </table>
    )
  }

  it('정렬한 열에만 aria-sort 방향, 다시 누르면 뒤집고, 다른 열은 그 열의 첫 방향', () => {
    render(<Harness />)
    const date = screen.getByRole('columnheader', { name: '최근 주문일' })
    const amount = screen.getByRole('columnheader', { name: '누적 금액' })
    expect(date).toHaveAttribute('aria-sort', 'descending')
    expect(amount).toHaveAttribute('aria-sort', 'none')
    expect(amount).toHaveClass('kit-table-num')
    fireEvent.click(screen.getByRole('button', { name: '최근 주문일' }))
    expect(date).toHaveAttribute('aria-sort', 'ascending')
    fireEvent.click(screen.getByRole('button', { name: '누적 금액' }))
    expect(amount).toHaveAttribute('aria-sort', 'descending')
    expect(date).toHaveAttribute('aria-sort', 'none')
  })
})

/* ---------------- 상태 선택·행 메뉴 ---------------- */

describe('StatusSelect — 행 안 상태 선택(윤곽선, 숫자 키)', () => {
  const Harness = () => {
    const [value, setValue] = useState('할 일')
    return <StatusSelect label="결제 오류 로그 정리 상태" value={value} options={['할 일', '진행 중', '검토 중', '완료']} onChange={setValue} />
  }

  it('이름은 보이는 값을 담는다(낭독 글자로 무엇의 상태인지 앞에 붙인다)', () => {
    render(<Harness />)
    const button = screen.getByRole('button', { name: '결제 오류 로그 정리 상태 할 일' })
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveClass('kit-desk-select')
  })

  it('열면 지금 값에 포커스와 체크, 숫자 3이면 셋째 값으로 바꾸고 닫힌 뒤 버튼으로 포커스가 돌아온다', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /할 일/ }))
    const menu = screen.getByRole('menu')
    const items = screen.getAllByRole('menuitemradio')
    expect(items).toHaveLength(4)
    expect(items[0]).toHaveAttribute('aria-checked', 'true')
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(menu, { key: '3' })
    expect(screen.queryByRole('menu')).toBeNull()
    const button = screen.getByRole('button', { name: /검토 중/ })
    expect(document.activeElement).toBe(button)
  })

  it('화살표로 옮기고 Enter로 고른다, Esc는 바꾸지 않고 닫는다', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /할 일/ }))
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getAllByRole('menuitemradio')[1])
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /할 일/ }))
    fireEvent.click(screen.getByRole('button', { name: /할 일/ }))
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' })
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Enter' })
    expect(screen.getByRole('button', { name: /진행 중/ })).toBeInTheDocument()
  })

  it('바깥을 누르면 닫힌다', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /할 일/ }))
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })
})

describe('RowMenu — 행 메뉴', () => {
  it('더 보기 버튼(이름 있는 아이콘 버튼) → 메뉴 항목, 고르면 닫고 행동을 부른다', () => {
    const onMemo = vi.fn()
    render(<RowMenu label="김서연 더 보기" items={[{ label: '메모 남기기', onSelect: onMemo }, { label: '탈퇴 처리', onSelect: () => {}, tone: 'danger' }]} />)
    fireEvent.click(screen.getByRole('button', { name: '김서연 더 보기' }))
    const items = screen.getAllByRole('menuitem')
    expect(items[1]).toHaveAttribute('data-tone', 'danger')
    fireEvent.click(items[0])
    expect(onMemo).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()
  })
})

/* ---------------- 옆 패널 ---------------- */

describe('DeskPanel — 옆 패널(모달 아님)', () => {
  const Harness = ({ onClose }: { onClose?: () => void }) => {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          박지아
        </button>
        {open && (
          <DeskPanel
            title="고객 정보"
            closeLabel="닫기"
            onClose={() => {
              onClose?.()
              setOpen(false)
            }}
          >
            <p>한빛웨딩홀</p>
          </DeskPanel>
        )}
      </>
    )
  }

  it('이름은 머리 제목, 모달이 아니다. 열면 본문으로 포커스', () => {
    render(<Harness />)
    const opener = screen.getByRole('button', { name: '박지아' })
    opener.focus()
    fireEvent.click(opener)
    const panel = screen.getByRole('dialog', { name: '고객 정보' })
    expect(panel).toHaveAttribute('aria-modal', 'false')
    expect(document.activeElement).toHaveClass('kit-desk-panel-body')
  })

  it('Esc로 닫으면 연 요소로 포커스가 돌아온다', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    const opener = screen.getByRole('button', { name: '박지아' })
    opener.focus()
    fireEvent.click(opener)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('닫기 버튼도 같다', () => {
    render(<Harness />)
    const opener = screen.getByRole('button', { name: '박지아' })
    opener.focus()
    fireEvent.click(opener)
    fireEvent.click(screen.getByRole('button', { name: '닫기' }))
    expect(document.activeElement).toBe(opener)
  })
})

/* ---------------- 쪽 넘김·거르기·정렬 ---------------- */

describe('Pager — "30명 중 1–12" + 번호', () => {
  it('범위 글자, 지금 쪽 aria-current, 첫 쪽에서 이전은 잠김', () => {
    const onPage = vi.fn()
    render(<Pager total={30} page={1} perPage={12} onPage={onPage} rangeText={({ from, to, total }) => `${total}명 중 ${from}–${to}`} label="쪽" prevLabel="이전 쪽" nextLabel="다음 쪽" pageSuffix="쪽" />)
    expect(screen.getByText('30명 중 1–12')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^1\s?쪽$/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: '이전 쪽' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /^3\s?쪽$/ }))
    expect(onPage).toHaveBeenCalledWith(3)
  })

  it('한 쪽뿐이면 번호 줄이 없고, 더 볼 것이 없으면 "더 보기"도 없다', () => {
    render(<Pager total={8} page={1} perPage={12} onPage={() => {}} rangeText={() => '8개'} label="쪽" prevLabel="이전" nextLabel="다음" moreLabel="더 보기" onMore={() => {}} />)
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('button', { name: '더 보기' })).toBeNull()
  })
})

describe('FilterRail·ChosenChips — 거르기 옆 칸과 고른 조건', () => {
  const groups = [{ id: 'role', label: '직군', options: [{ value: 'kitchen', label: '주방', count: 6 }, { value: 'hall', label: '홀', count: 4 }] }]

  it('선택지는 줄 전체가 라벨(이름 + 개수), 누르면 묶음·값을 알린다. 묶음은 접힌다', () => {
    const onToggle = vi.fn()
    render(<FilterRail title="조건" resetLabel="초기화" onReset={() => {}} groups={groups} selected={{ role: ['kitchen'] }} onToggle={onToggle} groupSuffix="조건" countSuffix="개" />)
    expect(screen.getByRole('complementary', { name: '조건' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /^주방 6\s?개$/ })).toBeChecked()
    fireEvent.click(screen.getByRole('checkbox', { name: /^홀 4\s?개$/ }))
    expect(onToggle).toHaveBeenCalledWith({ group: 'role', value: 'hall' })
    const fold = screen.getByRole('button', { name: '직군 조건' })
    expect(fold).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(fold)
    expect(fold).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('checkbox', { name: /^홀 4\s?개$/ })).toBeNull()
  })

  it('고른 조건 칩 — 이름은 보이는 조건 + "조건 빼기", 끝에 모두 지우기', () => {
    const onRemove = vi.fn()
    const onClear = vi.fn()
    render(<ChosenChips label="고른 조건" chosen={[{ group: 'role', value: 'kitchen', label: '주방' }]} removeSuffix=" 조건 빼기" onRemove={onRemove} clearLabel="모두 지우기" onClear={onClear} />)
    fireEvent.click(screen.getByRole('button', { name: '주방 조건 빼기' }))
    expect(onRemove).toHaveBeenCalledWith({ group: 'role', value: 'kitchen' })
    fireEvent.click(screen.getByRole('button', { name: '모두 지우기' }))
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('고른 조건이 없고 앞 요소도 없으면 그리지 않는다', () => {
    const { container } = render(<ChosenChips label="고른 조건" chosen={[]} removeSuffix="" onRemove={() => {}} clearLabel="" onClear={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('SortChoice — 정렬 글자 라디오(넓은 폭) + 네이티브 선택(좁은 폭)', () => {
  it('라디오 묶음은 화살표로 옮기며 고른다', () => {
    const Harness = () => {
      const [value, setValue] = useState('pick')
      return (
        <SortChoice
          label="정렬"
          value={value}
          onChange={setValue}
          options={[
            { value: 'pick', label: '추천순' },
            { value: 'new', label: '최신순' },
          ]}
        />
      )
    }
    render(<Harness />)
    const group = screen.getByRole('radiogroup', { name: '정렬' })
    expect(screen.getByRole('radio', { name: '추천순' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    expect(screen.getByRole('radio', { name: '최신순' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('combobox', { name: '정렬' })).toHaveValue('new')
  })
})

/* ---------------- 마감 칸·작업 ---------------- */

describe('DeadlineAnchor — 목록 행의 닻(실제 값)', () => {
  it('3일 이하는 soon, 보이는 칸은 숨기고 낭독 문장 하나', () => {
    const { container } = render(<DeadlineAnchor due="2026-12-02" today="2026-11-30" dateText="12.2" alwaysText="상시" label="마감 2일 전, 12월 2일" />)
    const anchor = container.querySelector('.kit-desk-anchor')
    expect(anchor).toHaveAttribute('data-tone', 'soon')
    expect(anchor).toHaveTextContent('D-2')
    expect(container.querySelector('.kit-desk-anchor-value')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('마감 2일 전, 12월 2일')).toHaveClass('kit-sr')
  })

  it('마감이 없으면 상시', () => {
    const { container } = render(<DeadlineAnchor due={null} today="2026-11-30" alwaysText="상시" label="상시 채용" />)
    expect(container.querySelector('.kit-desk-anchor')).toHaveAttribute('data-tone', 'always')
    expect(container.querySelector('.kit-desk-anchor-value')).toHaveTextContent('상시')
  })
})

describe('TaskGroup·DoneCheck — 작업 묶음', () => {
  it('묶음은 제목으로 이름 붙은 구역, 접으면 목록이 숨는다', () => {
    render(
      <TaskGroup title="밀린 작업" count={3} foldLabel="밀린 작업 접기" addLabel="밀린 작업에 작업 추가" onAdd={() => {}}>
        <li>
          <DoneCheck checked={false} onChange={() => {}} label="메인 배너 시안 피드백 반영 완료" />
        </li>
      </TaskGroup>,
    )
    expect(screen.getByRole('region', { name: /^밀린 작업\s?3$/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '밀린 작업 접기' }))
    expect(screen.queryByRole('checkbox', { name: '메인 배너 시안 피드백 반영 완료' })).toBeNull()
  })
})

describe('DeskShell — 좁은 폭의 메뉴 버튼', () => {
  it('메뉴 버튼이 옆 메뉴를 열고 Esc로 닫으면 버튼으로 포커스가 돌아온다', () => {
    const { container } = render(
      <DeskShell brand="국수집 관리자" navLabel="관리 메뉴" menuLabel="메뉴" mainAs="div" nav={[{ items: [{ href: '#/a', label: '고객', current: true }] }]}>
        <p>본문</p>
      </DeskShell>,
    )
    const button = screen.getByRole('button', { name: '메뉴' })
    fireEvent.click(button)
    expect(container.querySelector('.kit-desk-shell')).toHaveAttribute('data-nav-open')
    expect(screen.getByRole('link', { name: '고객' })).toHaveAttribute('aria-current', 'page')
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(container.querySelector('.kit-desk-shell')).not.toHaveAttribute('data-nav-open')
    expect(document.activeElement).toBe(button)
  })
})

/* ---------------- CSS — 한 부품 한 곳, 데스크톱 값은 데스크톱 파일에만 ---------------- */

describe('screen-kit-desk.css — 기존 부품은 변수만 바꿔 쓴다', () => {
  const desk = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-desk.css'), 'utf8'))
  const base = stripComments(readFileSync(resolve(assetsDir, 'screen-kit.css'), 'utf8'))

  it('표·칩·탭·버튼·지표 칸·검색칸을 다시 정의하지 않는다(그 부품의 선택자로 시작하는 규칙이 없다)', () => {
    for (const part of ['.kit-table', '.kit-chip', '.kit-tab', '.kit-button', '.kit-metric', '.kit-search', '.kit-tag', '.kit-status']) {
      const pattern = new RegExp(`(^|[},])\\s*\\${part}[\\s{.:\\[,-]`, 'm')
      expect({ part, found: pattern.test(desk) }).toEqual({ part, found: false })
    }
  })

  it('데스크톱 밀도는 .kit-desk 안에서만 바뀐다 — 바탕 파일의 기본값(탭 44·버튼 48)은 그대로', () => {
    expect(base).toMatch(/min-block-size: var\(--kit-tab-height, var\(--tap-min, 44px\)\)/)
    expect(base).toMatch(/--_height: var\(--kit-button-height, var\(--control-height, 48px\)\)/)
    expect(desk).toMatch(/\.kit-desk \{[^}]*--kit-button-height: 36px[^}]*--kit-button-small-height: 28px/)
  })

  it('상태 선택은 윤곽선이다 — 채우지 않는다', () => {
    const select = desk.match(/\.kit-desk-select \{[^}]*\}/)?.[0] ?? ''
    expect(select).toMatch(/border: 1px solid/)
    expect(select).toMatch(/background: var\(--color-surface/)
  })

  it('좁은 폭(600 미만)에서 표의 정상 상태·행 메뉴를 숨기고, 동작 줄이기에서 꺾쇠 회전을 끈다', () => {
    const narrow = desk.slice(desk.indexOf('@container kit (width < 600px)'))
    expect(narrow).toMatch(/td:has\(> \.kit-status:not\(\[data-attention\]\)\)/)
    expect(desk).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?transition: none/)
  })

  it('표 이름 버튼(.kit-desk-open)은 말줄임과 행 전체 클릭(::after)을 유지하면서 WCAG 2.5.8 최소 높이 24px을 보장한다', () => {
    const open = desk.match(/\.kit-desk-open \{[^}]*\}/)?.[0] ?? ''
    const after = desk.match(/\.kit-desk-open::after \{[^}]*\}/)?.[0] ?? ''
    expect(open).toMatch(/min-block-size:\s*24px/)
    expect(open).toMatch(/display:\s*block/)
    expect(open).toMatch(/text-overflow:\s*ellipsis/)
    expect(after).toMatch(/position:\s*absolute/)
    expect(after).toMatch(/inset:\s*0/)
  })

  it('데스크톱 폭(1024px 이상)에서 비고정 옆 패널이 열리면 3열 분할과 static 배치로 표 열을 가리지 않는다', () => {
    const wideStart = desk.indexOf('@container kit (min-width: 1024px)')
    const wideEnd = desk.indexOf('@container kit (min-width: 1440px)', wideStart)
    const desktop = desk.slice(wideStart, wideEnd)
    expect(desktop).toMatch(
      /\.kit-desk-shell:has\(> \.kit-desk-panel:not\(\[data-fixed\]\)\)\s*\{[^}]*grid-template-columns:[^;]*minmax\(0,\s*1fr\)[^;]+;/,
    )
    expect(desktop).toMatch(
      /\.kit-desk-shell:has\(> \.kit-desk-panel:not\(\[data-fixed\]\)\)\s*>\s*\.kit-desk-panel:not\(\[data-fixed\]\)\s*\{[^}]*position:\s*static;[^}]*box-shadow:\s*none;/,
    )
    const ultraWide = desk.slice(wideEnd, desk.indexOf('@container kit (min-width: 600px) and (width < 1024px)', wideEnd))
    expect(ultraWide).toMatch(
      /\.kit-desk-shell:has\(> \.kit-desk-panel:not\(\[data-fixed\]\)\)\s*\{[^}]*grid-template-columns:\s*var\(--kit-desk-nav-width,\s*240px\)\s+minmax\(0,\s*1fr\)\s+var\(--kit-desk-panel,\s*400px\);/,
    )
  })
})

/* ---------------- 옮겨 쓴 대로 — 부품을 한 파일에 합친 페이지(시험 실행 2026-12-01의 모델이 한 그대로) ---------------- */

describe('screen-kit — 부품을 한 파일로 합쳐 옮겨도 같은 모양·조용한 검사', () => {
  const patternsDir = resolve(assetsDir, '../..')
  const kitFiles = ['screen-kit.css', 'screen-kit-app.css', 'screen-kit-list.css', 'screen-kit-form.css', 'screen-kit-detail.css', 'screen-kit-settings.css', 'screen-kit-dashboard.css', 'screen-kit-desk.css', 'screen-kit-learn.css', 'screen-kit-community.css', 'screen-kit-landing.css']
  const tokenFiles = ['layout-principles/assets/layout-tokens.css', 'motion-principles/assets/motion-tokens.css']
  const merged = [...tokenFiles.map((file) => resolve(patternsDir, file)), ...kitFiles.map((file) => resolve(assetsDir, file))]
    .map((path) => readFileSync(path, 'utf8'))
    .join('\n')

  it('토큰 두 파일과 screen-kit 파일 열한 개를 이어 붙인 한 파일에 검사 경고가 없다(반경·그림자가 토큰 사슬 위)', () => {
    const findings = auditAll([{ file: 'merged.css', text: merged }])
    expect(findings.map((finding) => `${finding.severity} ${finding.rule}`)).toEqual([])
  })

  it('전역 box-sizing 리셋이 없는 페이지에서도 같은 크기 — 화면 틀 안의 상자 크기를 명시도 0으로 스스로 정한다', () => {
    const base = stripComments(readFileSync(resolve(assetsDir, 'screen-kit.css'), 'utf8'))
    const rule = base.match(/([^{}]*)\{\s*box-sizing: border-box;?\s*\}/)
    const selectors = (rule?.[1] ?? '').split(',').map((part) => part.trim())
    expect(selectors).toEqual([':where(.kit-screen)', ':where(.kit-screen) *', ':where(.kit-screen) *::before', ':where(.kit-screen) *::after'])
  })

  it('바깥 틀은 부모 높이가 없는 한 파일 페이지에서도 화면 높이를 채운다(100vh 다음 줄에 100dvh)', () => {
    const desk = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-desk.css'), 'utf8'))
    const shell = desk.match(/\.kit-desk-shell \{[^}]*\}/)?.[0] ?? ''
    expect(shell).toMatch(/min-block-size: 100vh;\s*min-block-size: 100dvh;/)
    expect(shell).not.toMatch(/min-block-size: 100%/)
  })

  it('관리 표가 있는 본문은 표·머리·도구 줄을 한 최대 폭으로 묶는다(넓은 창에서 열이 벌어지지 않게)', () => {
    const desk = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-desk.css'), 'utf8'))
    expect(desk).toMatch(/\.kit-desk-main:has\(\.kit-desk-table\) > \* \{\s*max-inline-size: var\(--kit-desk-table-max, \d+px\);/)
  })

  it('11개 screen-kit CSS는 다크 백화·회색 하드코딩 없이 Layer 2 토큰을 참조하고 새 --color-*·다크 블록을 선언하지 않는다', () => {
    const legacyHex = /#(?:f8f8f8|e8e8e8|d4d4d4|8a8a8a|dcdcdc|7a7a7a|9e9e9e|9a9a9a|949494|ececec|f1f1f1)\b/i
    for (const file of kitFiles) {
      const css = stripComments(readFileSync(resolve(assetsDir, file), 'utf8'))
      expect(css, `${file} legacy hex`).not.toMatch(legacyHex)
      expect(css, `${file} --color-* definition`).not.toMatch(/--color-[\w-]+\s*:/)
      expect(css, `${file} dark theme override`).not.toMatch(/\[data-theme\s*=\s*['"]?dark['"]?\]/)
    }

    const base = stripComments(readFileSync(resolve(assetsDir, 'screen-kit.css'), 'utf8'))
    const app = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-app.css'), 'utf8'))
    const list = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-list.css'), 'utf8'))
    const settings = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-settings.css'), 'utf8'))
    const form = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-form.css'), 'utf8'))
    const detail = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-detail.css'), 'utf8'))

    expect(base).toMatch(/\.kit-count \{[^}]*color: var\(--kit-count-color, var\(--color-on-danger, #fff\)\);/)
    expect(list).toMatch(/\.kit-cell-add > \.kit-count \{[^}]*background: var\(--kit-cell-count-bg, var\(--color-text, #181818\)\);[^}]*color: var\(--kit-cell-count-color, var\(--color-surface, #fff\)\);/)
    expect(base).toMatch(/\.kit-button:hover:not\(:disabled\) \{[^}]*--color-accent-hover/)
    expect(base).toMatch(/\.kit-button:active:not\(:disabled\) \{[^}]*--color-accent-active/)
    expect(base).toMatch(/\.kit-button-outline:hover:not\(:disabled\) \{[^}]*--color-surface-hover/)
    expect(settings).toMatch(/\.kit-row-switch:hover \{[^}]*--color-surface-hover/)
    expect(form).toMatch(/\.kit-slot:hover \{[^}]*--color-surface-hover/)
    expect(detail).toMatch(/\.kit-pick-input:not\(:checked, :disabled\) \+ \.kit-pick-face:hover \{[^}]*--color-surface-hover/)
    expect(app).toMatch(/\.kit-canvas \.kit-chip:not\([^)]+\) \{\s*background: var\(--kit-chip-bg, var\(--color-surface, #fff\)\);/)
  })
})
