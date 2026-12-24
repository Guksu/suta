import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { resolvePlanPrice } from '@skills/screen-kit/assets/landingPricing'
import {
  LandingCtaBand,
  LandingFaq,
  LandingFeature,
  LandingFooter,
  LandingHero,
  LandingNav,
  LandingPricing,
  type LandingPlan,
} from '@skills/screen-kit/assets/ScreenKitLanding'

const assetsDir = resolve(process.cwd(), '../skills/suta/patterns/screen-kit/assets')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/* ---------------- 순수 로직: 요금제 금액·절약률 ---------------- */

describe('resolvePlanPrice — 월간/연간 금액과 절약률 판정', () => {
  it('월간 결제면 monthly 금액을 돌려주고, 연간 금액이 더 낮으면 절약률을 반올림 정수로 계산한다', () => {
    expect(resolvePlanPrice({ monthly: 10000, annual: 8333, billing: 'monthly' })).toEqual({
      amount: 10000,
      savingsPercent: 17,
      billedAnnually: false,
    })
  })

  it('연간 결제면 annual 금액과 billedAnnually: true를 돌려준다', () => {
    expect(resolvePlanPrice({ monthly: 19000, annual: 15200, billing: 'annual' })).toEqual({
      amount: 15200,
      savingsPercent: 20,
      billedAnnually: true,
    })
  })

  it('연간 금액이 생략되거나 null이면 월간 금액을 유지한다', () => {
    expect(resolvePlanPrice({ monthly: 15000, billing: 'annual' })).toEqual({
      amount: 15000,
      savingsPercent: 0,
      billedAnnually: false,
    })
    expect(resolvePlanPrice({ monthly: 15000, annual: null, billing: 'annual' })).toEqual({
      amount: 15000,
      savingsPercent: 0,
      billedAnnually: false,
    })
  })

  it('무료(0)와 문의(null) 플랜을 안전하게 처리한다', () => {
    expect(resolvePlanPrice({ monthly: 0, annual: 0, billing: 'annual' })).toEqual({
      amount: 0,
      savingsPercent: 0,
      billedAnnually: false,
    })
    expect(resolvePlanPrice({ monthly: null, annual: null, billing: 'annual' })).toEqual({
      amount: null,
      savingsPercent: 0,
      billedAnnually: false,
    })
  })

  it('annual >= monthly이면 savingsPercent를 0으로 둔다', () => {
    expect(resolvePlanPrice({ monthly: 10000, annual: 10000, billing: 'annual' })).toEqual({
      amount: 10000,
      savingsPercent: 0,
      billedAnnually: true,
    })
    expect(resolvePlanPrice({ monthly: 10000, annual: 12000, billing: 'annual' })).toEqual({
      amount: 12000,
      savingsPercent: 0,
      billedAnnually: true,
    })
  })
})

/* ---------------- 컴포넌트 렌더·ARIA ---------------- */

describe('LandingNav — 로고·링크·주 CTA', () => {
  it('랜드마크 nav, 브랜드 링크, 메뉴 링크, 주 CTA를 그린다', () => {
    render(
      <LandingNav
        brand="성수 국수공방"
        brandHref="#top"
        links={[
          { label: '기능', href: '#features', current: true },
          { label: '요금', href: '#pricing' },
        ]}
        action={
          <a className="kit-button kit-button-small" href="#start">
            무료로 시작
          </a>
        }
      />,
    )
    expect(screen.getByRole('banner')).toHaveClass('kit-land-nav')
    expect(screen.getByRole('link', { name: '성수 국수공방' })).toHaveAttribute('href', '#top')
    const nav = screen.getByRole('navigation', { name: '주요 메뉴' })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '기능' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: '요금' })).toHaveAttribute('href', '#pricing')
    expect(screen.getByRole('link', { name: '무료로 시작' })).toHaveAttribute('href', '#start')
  })
})

describe('LandingHero — center/split 배치와 시각물 role="img"', () => {
  it('기본 center 배치와 시각물 role="img" + aria-label을 연결한다', () => {
    const { container } = render(
      <LandingHero
        title="주문부터 육수 재고까지 한 화면에서"
        lead="성수동 작은 국수집의 하루 운영을 가볍게 정리해요."
        actions={
          <a className="kit-button" href="#start">
            14일 무료 체험
          </a>
        }
        visual={<div>주문 현황 화면 조각</div>}
        visualLabel="성수점 오늘 주문과 육수 재고 현황 화면 예시"
      />,
    )
    const section = screen.getByRole('region', { name: '주문부터 육수 재고까지 한 화면에서' })
    expect(section).toHaveAttribute('data-layout', 'center')
    expect(screen.getByRole('heading', { level: 1, name: '주문부터 육수 재고까지 한 화면에서' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '성수점 오늘 주문과 육수 재고 현황 화면 예시' })).toBeInTheDocument()
    expect(container.querySelector('.kit-land-hero-visual')).not.toBeNull()
  })

  it('layout="split"이면 data-layout="split"을 적용하고 모바일 시각물 슬롯을 함께 렌더링한다', () => {
    const { container } = render(
      <LandingHero
        layout="split"
        title="점심 피크 대기를 줄여요"
        visual={<div>데스크톱 대기 보드</div>}
        mobileVisual={<div>모바일 대기 카드</div>}
        visualLabel="점심 대기 순서 화면 예시"
      />,
    )
    expect(screen.getByRole('region', { name: '점심 피크 대기를 줄여요' })).toHaveAttribute('data-layout', 'split')
    expect(container.querySelector('.kit-land-visual-desktop')).toHaveTextContent('데스크톱 대기 보드')
    expect(container.querySelector('.kit-land-visual-mobile')).toHaveTextContent('모바일 대기 카드')
  })
})

describe('LandingFeature — 좌우 교차(flip), 체크포인트, 시각물 role="img"', () => {
  it('flip이 true면 data-flip="true"이고 체크포인트 목록과 시각물을 연결한다', () => {
    render(
      <LandingFeature
        flip
        eyebrow="재고 관리"
        title="멸치 육수 소진 시각을 미리 알려줘요"
        description="전날 주문량과 날씨를 바탕으로 준비할 그릇 수를 제안해요."
        points={['아침 육수 끓이기 체크리스트', '재료 발주 마감 알림']}
        visual={<div>육수 재고 그래프</div>}
        visualLabel="멸치 육수 소진 예측 화면 예시"
      />,
    )
    const section = screen.getByRole('region', { name: '멸치 육수 소진 시각을 미리 알려줘요' })
    expect(section).toHaveAttribute('data-flip', 'true')
    expect(screen.getByRole('img', { name: '멸치 육수 소진 예측 화면 예시' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('아침 육수 끓이기 체크리스트')).toBeInTheDocument()
  })

  it('flip을 생략하면 data-flip 속성을 두지 않는다', () => {
    render(<LandingFeature title="단체 주문 예약" points={['시간대별 포장 수량 제한']} />)
    expect(screen.getByRole('region', { name: '단체 주문 예약' })).not.toHaveAttribute('data-flip')
  })
})

describe('LandingPricing — 플랜 카드, 추천 1개, 월간/연간 결제 토글', () => {
  const plans: LandingPlan[] = [
    {
      id: 'free',
      name: '동네 가게',
      monthly: 0,
      annual: 0,
      formatPrice: (amount) => (amount === 0 ? '무료' : `${amount}원`),
      features: ['메뉴판 1개', '기본 주문 기록'],
      action: <a className="kit-button kit-button-outline" href="#free">시작하기</a>,
    },
    {
      id: 'pro',
      name: '성수 단골',
      monthly: 30000,
      annual: 24000,
      featured: true,
      badge: '추천',
      unit: '/월',
      formatPrice: (amount) => `${(amount ?? 0).toLocaleString()}원`,
      savingsLabel: (percent) => `연 결제 ${percent}% 절약`,
      features: ['육수 재고 예측', '직원 교대 일정표'],
      action: <a className="kit-button" href="#pro">무료 체험 시작</a>,
    },
    {
      id: 'enterprise',
      name: '다점포',
      monthly: null,
      formatPrice: () => '별도 문의',
      features: ['지점 통합 매출', '전담 온보딩'],
      action: <a className="kit-button kit-button-outline" href="#contact">문의하기</a>,
    },
  ]

  it('추천 플랜에 data-featured="true"를 붙이고 월간/연간 전환 시 금액과 절약률, 콜백이 갱신된다', () => {
    const onBillingChange = vi.fn()
    const { container } = render(
      <LandingPricing
        title="가게 규모에 맞게 골라 보세요"
        plans={plans}
        billingLabels={{ group: '결제 주기', monthly: '월간 결제', annual: '연간 결제' }}
        onBillingChange={onBillingChange}
      />,
    )
    const featured = container.querySelectorAll('.kit-land-plan[data-featured="true"]')
    expect(featured).toHaveLength(1)
    expect(featured[0]).toHaveTextContent('성수 단골')
    expect(screen.getByText('30,000원')).toBeInTheDocument()
    expect(screen.queryByText('연 결제 20% 절약')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '연간 결제' }))
    expect(onBillingChange).toHaveBeenCalledWith('annual')
    expect(screen.getByRole('button', { name: '연간 결제' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('24,000원')).toBeInTheDocument()
    expect(screen.getByText('연 결제 20% 절약')).toBeInTheDocument()
    expect(screen.getByText('무료')).toBeInTheDocument()
    expect(screen.getByText('별도 문의')).toBeInTheDocument()
  })
})

describe('LandingFaq — 네이티브 details/summary와 열림 상태', () => {
  it('details/summary로 렌더링하고 defaultOpen 항목만 처음에 열린다', () => {
    const { container } = render(
      <LandingFaq
        title="자주 묻는 질문"
        items={[
          { question: '카드 없이 체험할 수 있나요?', answer: '네, 14일 동안 카드 등록 없이 써볼 수 있어요.', defaultOpen: true },
          { question: '기존 메뉴표를 옮길 수 있나요?', answer: '사진이나 엑셀로 올리면 바로 정리해 드려요.' },
        ]}
      />,
    )
    const items = container.querySelectorAll('details.kit-land-faq-item')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveAttribute('open')
    expect(items[1]).not.toHaveAttribute('open')
    expect(items[0].querySelector('summary')).toHaveTextContent('카드 없이 체험할 수 있나요?')
    expect(screen.getByText('네, 14일 동안 카드 등록 없이 써볼 수 있어요.')).toBeVisible()
  })
})

describe('LandingCtaBand — soft 기본과 solid 표면 전환', () => {
  it('surface 기본값은 soft이고 data-surface="soft"를 붙인다', () => {
    render(
      <LandingCtaBand
        title="오늘 점심 준비부터 가볍게 시작해요"
        actions={<a className="kit-button" href="#start">무료로 시작</a>}
      />,
    )
    expect(screen.getByRole('region', { name: '오늘 점심 준비부터 가볍게 시작해요' })).toHaveAttribute('data-surface', 'soft')
  })

  it('surface="solid"면 data-surface="solid"를 붙인다', () => {
    render(
      <LandingCtaBand
        surface="solid"
        title="우리 동네 국수집과 함께해요"
        actions={<a className="kit-button" href="#start">상담 신청</a>}
      />,
    )
    expect(screen.getByRole('region', { name: '우리 동네 국수집과 함께해요' })).toHaveAttribute('data-surface', 'solid')
  })
})

describe('LandingFooter — 브랜드·링크 열·하단 안내', () => {
  it('contentinfo 역할, 브랜드, 링크 열, footnote를 그린다', () => {
    render(
      <LandingFooter
        brand="성수 국수공방"
        description="동네 국수집 운영을 돕는 가벼운 도구"
        columns={[
          {
            title: '제품',
            links: [
              { label: '기능 소개', href: '#features' },
              { label: '요금 안내', href: '#pricing' },
            ],
          },
          {
            title: '지원',
            links: [{ label: '자주 묻는 질문', href: '#faq' }],
          },
        ]}
        footnote="성수동 본점 예시 화면이며 실제 고객 정보가 아닙니다."
      />,
    )
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveClass('kit-land-footer')
    expect(screen.getByRole('navigation', { name: '하단 안내 링크' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '기능 소개' })).toHaveAttribute('href', '#features')
    expect(screen.getByText('성수동 본점 예시 화면이며 실제 고객 정보가 아닙니다.')).toBeInTheDocument()
  })
})

/* ---------------- CSS 정적 규약 검사 ---------------- */

describe('screen-kit-landing.css — 토큰 사슬·격리·접근성 규약', () => {
  const css = stripComments(readFileSync(resolve(assetsDir, 'screen-kit-landing.css'), 'utf8'))

  it('기존 .kit-* 부품 선택자를 다시 정의하지 않는다(자체 클래스는 .kit-land-*만)', () => {
    const existing = [
      '.kit-screen',
      '.kit-card',
      '.kit-button',
      '.kit-chip',
      '.kit-chart',
      '.kit-appbar',
      '.kit-icon-button',
      '.kit-band',
      '.kit-actionbar',
      '.kit-head',
      '.kit-tabs',
      '.kit-tab',
      '.kit-frame',
    ]
    for (const part of existing) {
      const pattern = new RegExp(`(^|[},])\\s*\\${part}[\\s{.:\\[,-]`, 'm')
      expect({ part, found: pattern.test(css) }).toEqual({ part, found: false })
    }
  })

  it('새 --color-* 토큰과 [data-theme="dark"] 규칙을 직접 선언하지 않는다', () => {
    expect(css).not.toMatch(/--color-[\w-]+\s*:/)
    expect(css).not.toMatch(/\[data-theme\s*=\s*['"]?dark['"]?\]/)
  })

  it('강조색 토큰(--color-accent, --color-accent-soft, --color-on-accent)을 연결한다', () => {
    expect(css).toContain('var(--color-accent,')
    expect(css).toContain('var(--color-accent-soft,')
    expect(css).toContain('var(--color-on-accent,')
  })

  it('@media (prefers-reduced-motion: reduce) 블록을 포함하고 transition: all을 쓰지 않는다', () => {
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    expect(css).not.toMatch(/transition\s*:\s*all\b/)
  })

  it('700은 넓은 화면의 히어로 제목(40px 이상)에만 — 그 밖의 제목·값은 600, 질문·항목은 400~500(승인된 초안, 2026-12-24)', () => {
    const bold = [...css.matchAll(/([^{}]+)\{[^}]*--weight-(?:bold|extrabold)[^}]*\}/g)].map((match) => match[1].trim())
    expect(bold).toEqual(['.kit-land-hero-title'])
    const wide = css.slice(css.search(/@container\s+kit\s*\(min-width:\s*720px\)/))
    expect(wide).toMatch(/\.kit-land-hero-title \{[^}]*--text-hero, 40px[^}]*font-weight: var\(--weight-bold, 700\)/)
    expect(css).not.toMatch(/tabular-nums/)
  })

  it('상단 내비의 안쪽 폭은 본문 최대 폭 + 좌우 여백 — 로고가 본문과 같은 왼쪽 선에서 시작한다', () => {
    expect(css).toMatch(/\.kit-land-nav-inner \{[^}]*max-inline-size: calc\(var\(--_land-max\) \+ 2 \* var\(--_land-inline\)\)/)
  })

  it('좁은 폭 — 메뉴 글자가 로고와 같은 왼쪽 선에서 시작하고, 마지막 띠의 두 버튼은 줄이 나뉘어도 폭이 같다', () => {
    const wideAt = css.search(/@container\s+kit\s*\(min-width:\s*720px\)/)
    const narrow = css.slice(0, wideAt)
    const wide = css.slice(wideAt)
    // 링크 목록이 아니라 넘기는 상자를 밀어야 첫 링크의 누르는 칸과 포커스 링이 잘리지 않는다
    expect(narrow.match(/\.kit-land-nav-menu \{[^}]*\}/)?.[0]).toMatch(/margin-inline: calc\(var\(--space-3, 12px\) \* -1\)/)
    expect(wide.match(/\.kit-land-nav-menu \{[^}]*\}/)?.[0]).toMatch(/margin-inline: 0/)
    expect(narrow.match(/\.kit-land-cta-actions \.kit-button \{[^}]*\}/)?.[0]).toMatch(/flex: 1 1 auto/)
    expect(wide.match(/\.kit-land-cta-actions \.kit-button \{[^}]*\}/)?.[0]).toMatch(/flex: 0 1 auto/)
  })

  it('반응형은 @container kit (min-width: 720px) / (min-width: 960px)만 쓴다', () => {
    expect(css).toMatch(/@container\s+kit\s*\(min-width:\s*720px\)/)
    expect(css).toMatch(/@container\s+kit\s*\(min-width:\s*960px\)/)
  })
})
