import { useId, useState, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-landing.css'

import { resolvePlanPrice, type BillingCycle } from './landingPricing'

export { resolvePlanPrice } from './landingPricing'
export type { BillingCycle, PlanPriceInput, PlanPriceResult } from './landingPricing'

/* screen-kit 랜딩·서비스 소개 페이지 부품의 얇은 React 래퍼 — 마크업과 접근성 연결만 맡는다.
 * 모양은 screen-kit-landing.css, 요금제 금액·절약률 판정은 landingPricing.ts가 맡는다.
 * 아이콘은 넘겨받되(optional ReactNode), 생략해도 바로 쓸 수 있도록 작은 기본 선 아이콘을 둔다. */

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m5 12 4.5 4.5L19 7" />
  </svg>
)

const ChevronIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m6 9 6 6 6-6" />
  </svg>
)

/* ---------------- 1. 상단 내비 ---------------- */

export type LandingNavLink = {
  label: ReactNode
  href: string
  current?: boolean
}

type LandingNavProps = {
  brand: ReactNode
  brandHref?: string
  links: LandingNavLink[]
  /** 오른쪽 주 CTA 버튼 또는 링크 */
  action?: ReactNode
  /** 내비게이션 랜드마크 이름(기본 '주요 메뉴') */
  navLabel?: string
  className?: string
}

/** 상단 내비 — 로고 · 메뉴 링크 · 주 CTA 하나 */
export const LandingNav = ({ brand, brandHref = '#', links, action, navLabel = '주요 메뉴', className }: LandingNavProps) => (
  <header className={className ? `kit-land-nav ${className}` : 'kit-land-nav'}>
    <div className="kit-land-nav-inner">
      <a className="kit-land-brand" href={brandHref}>
        {brand}
      </a>
      <nav className="kit-land-nav-menu" aria-label={navLabel}>
        <ul className="kit-land-nav-links">
          {links.map((link, index) => (
            <li key={index}>
              <a className="kit-land-nav-link" href={link.href} aria-current={link.current ? 'page' : undefined}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {action && <div className="kit-land-nav-cta">{action}</div>}
    </div>
  </header>
)

/* ---------------- 2. 히어로 ---------------- */

type LandingHeroProps = {
  title: ReactNode
  lead?: ReactNode
  actions?: ReactNode
  note?: ReactNode
  /** 데스크톱·기본 시각물 조각 — 안쪽 요소는 비상호작용 그림이어야 한다 */
  visual?: ReactNode
  /** 720px 미만 모바일 전용 시각물 조각 */
  mobileVisual?: ReactNode
  /** 시각물 슬롯의 aria-label(role="img"와 함께 연결된다) */
  visualLabel?: string
  layout?: 'center' | 'split'
  level?: 1 | 2
  className?: string
}

/** 랜딩 히어로 — center 기본 배치와 split 좌우 배치를 지원한다 */
export const LandingHero = ({ title, lead, actions, note, visual, mobileVisual, visualLabel, layout = 'center', level = 1, className }: LandingHeroProps) => {
  const titleId = useId()
  const Heading = level === 1 ? 'h1' : 'h2'
  return (
    <section className={className ? `kit-land-hero ${className}` : 'kit-land-hero'} data-layout={layout} aria-labelledby={titleId}>
      <div className="kit-land-hero-inner">
        <div className="kit-land-hero-copy">
          <Heading id={titleId} className="kit-land-hero-title">
            {title}
          </Heading>
          {lead && <p className="kit-land-hero-lead">{lead}</p>}
          {actions && <div className="kit-land-hero-actions">{actions}</div>}
          {note && <p className="kit-land-hero-note">{note}</p>}
        </div>
        {visual && (
          <div className="kit-land-hero-visual" role="img" aria-label={visualLabel}>
            {mobileVisual ? (
              <>
                <div className="kit-land-visual-desktop">{visual}</div>
                <div className="kit-land-visual-mobile">{mobileVisual}</div>
              </>
            ) : (
              visual
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/* ---------------- 3. 기능 교차 구역 ---------------- */

type LandingFeatureProps = {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  points?: ReactNode[]
  /** 체크포인트 아이콘(생략하면 기본 체크 선 아이콘) */
  pointIcon?: ReactNode
  visual?: ReactNode
  visualLabel?: string
  /** true면 넓은 화면에서 시각물을 왼쪽으로 교차 배치한다 */
  flip?: boolean
  level?: 2 | 3
  className?: string
}

/** 기능 설명 구역 — 글·체크포인트와 시각물을 좌우로 교차 배치한다 */
export const LandingFeature = ({ eyebrow, title, description, points, pointIcon, visual, visualLabel, flip = false, level = 2, className }: LandingFeatureProps) => {
  const titleId = useId()
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className={className ? `kit-land-feature ${className}` : 'kit-land-feature'} data-flip={flip ? 'true' : undefined} aria-labelledby={titleId}>
      <div className="kit-land-feature-inner">
        <div className="kit-land-feature-copy">
          {eyebrow && <p className="kit-land-eyebrow">{eyebrow}</p>}
          <Heading id={titleId} className="kit-land-section-title">
            {title}
          </Heading>
          {description && <p className="kit-land-section-desc">{description}</p>}
          {points && points.length > 0 && (
            <ul className="kit-land-points">
              {points.map((point, index) => (
                <li key={index} className="kit-land-point">
                  <span className="kit-land-point-icon" aria-hidden="true">
                    {pointIcon ?? <CheckIcon />}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {visual && (
          <div className="kit-land-feature-visual" role="img" aria-label={visualLabel}>
            {visual}
          </div>
        )}
      </div>
    </section>
  )
}

/* ---------------- 4. 요금제 ---------------- */

export type LandingPlan = {
  id: string
  name: ReactNode
  description?: ReactNode
  /** 월간 결제 금액. null이면 별도 문의 플랜 */
  monthly: number | null
  /** 연간 결제 시 월 환산 금액 */
  annual?: number | null
  formatPrice: (amount: number | null) => ReactNode
  unit?: ReactNode
  savingsLabel?: (percent: number) => ReactNode
  featured?: boolean
  badge?: ReactNode
  features: ReactNode[]
  action: ReactNode
}

type LandingPricingProps = {
  title: ReactNode
  description?: ReactNode
  plans: LandingPlan[]
  /** 제어 모드 결제 주기 */
  billing?: BillingCycle
  /** 비제어 모드 초기 결제 주기(기본 'monthly') */
  defaultBilling?: BillingCycle
  onBillingChange?: (billing: BillingCycle) => void
  /** 제공하면 월간/연간 결제 전환 버튼을 표시한다 */
  billingLabels?: {
    group: string
    monthly: ReactNode
    annual: ReactNode
  }
  /** 포함 항목 아이콘(생략하면 기본 체크 선 아이콘) */
  checkIcon?: ReactNode
  level?: 2 | 3
  className?: string
}

/** 요금제 구역 — 같은 규격 열에 추천 1개만 강조하고 resolvePlanPrice로 금액·절약률을 맞춘다 */
export const LandingPricing = ({
  title,
  description,
  plans,
  billing,
  defaultBilling = 'monthly',
  onBillingChange,
  billingLabels,
  checkIcon,
  level = 2,
  className,
}: LandingPricingProps) => {
  const titleId = useId()
  const [innerBilling, setInnerBilling] = useState<BillingCycle>(defaultBilling)
  const currentBilling = billing ?? innerBilling
  const Heading = level === 2 ? 'h2' : 'h3'
  const PlanHeading = level === 2 ? 'h3' : 'h4'

  const handleSelectBilling = (next: BillingCycle) => {
    if (billing === undefined) setInnerBilling(next)
    onBillingChange?.(next)
  }

  return (
    <section className={className ? `kit-land-pricing ${className}` : 'kit-land-pricing'} aria-labelledby={titleId}>
      <div className="kit-land-pricing-inner">
        <div className="kit-land-pricing-top">
          <div className="kit-land-section-head">
            <Heading id={titleId} className="kit-land-section-title">
              {title}
            </Heading>
            {description && <p className="kit-land-section-desc">{description}</p>}
          </div>
          {billingLabels && (
            <div className="kit-land-billing" role="group" aria-label={billingLabels.group}>
              <button type="button" className="kit-land-billing-btn" aria-pressed={currentBilling === 'monthly'} onClick={() => handleSelectBilling('monthly')}>
                {billingLabels.monthly}
              </button>
              <button type="button" className="kit-land-billing-btn" aria-pressed={currentBilling === 'annual'} onClick={() => handleSelectBilling('annual')}>
                {billingLabels.annual}
              </button>
            </div>
          )}
        </div>
        <div className="kit-land-plans">
          {plans.map((plan) => {
            const { amount, savingsPercent, billedAnnually } = resolvePlanPrice({
              monthly: plan.monthly,
              annual: plan.annual,
              billing: currentBilling,
            })
            return (
              <article key={plan.id} className="kit-land-plan" data-featured={plan.featured ? 'true' : undefined}>
                <div className="kit-land-plan-head">
                  <div className="kit-land-plan-title-row">
                    <PlanHeading className="kit-land-plan-name">{plan.name}</PlanHeading>
                    {plan.badge && <span className="kit-land-plan-badge">{plan.badge}</span>}
                  </div>
                  {plan.description && <p className="kit-land-plan-desc">{plan.description}</p>}
                </div>
                <div className="kit-land-plan-price-row">
                  <p className="kit-land-plan-price">{plan.formatPrice(amount)}</p>
                  {plan.unit && amount !== null && <span className="kit-land-plan-unit">{plan.unit}</span>}
                  {billedAnnually && savingsPercent > 0 && plan.savingsLabel && <span className="kit-land-plan-saving">{plan.savingsLabel(savingsPercent)}</span>}
                </div>
                <ul className="kit-land-plan-features">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="kit-land-plan-feature">
                      <span className="kit-land-point-icon" aria-hidden="true">
                        {checkIcon ?? <CheckIcon />}
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="kit-land-plan-action">{plan.action}</div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ---------------- 5. 자주 묻는 질문 ---------------- */

export type LandingFaqItem = {
  id?: string
  question: ReactNode
  answer: ReactNode
  defaultOpen?: boolean
}

type LandingFaqProps = {
  title: ReactNode
  description?: ReactNode
  items: LandingFaqItem[]
  /** 펼침 화살표 아이콘(생략하면 기본 꺾쇠 선 아이콘) */
  chevronIcon?: ReactNode
  level?: 2 | 3
  className?: string
}

/** 자주 묻는 질문 — 네이티브 details/summary로 키보드·스크린 리더 동작을 그대로 쓴다 */
export const LandingFaq = ({ title, description, items, chevronIcon, level = 2, className }: LandingFaqProps) => {
  const titleId = useId()
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className={className ? `kit-land-faq ${className}` : 'kit-land-faq'} aria-labelledby={titleId}>
      <div className="kit-land-faq-inner">
        <div className="kit-land-section-head">
          <Heading id={titleId} className="kit-land-section-title">
            {title}
          </Heading>
          {description && <p className="kit-land-section-desc">{description}</p>}
        </div>
        <div className="kit-land-faq-list">
          {items.map((item, index) => (
            <details key={item.id ?? index} className="kit-land-faq-item" open={item.defaultOpen ? true : undefined}>
              <summary className="kit-land-faq-q">
                <span>{item.question}</span>
                <span className="kit-land-faq-chevron" aria-hidden="true">
                  {chevronIcon ?? <ChevronIcon />}
                </span>
              </summary>
              <div className="kit-land-faq-a">{item.answer}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------- 6. 마지막 행동 띠 ---------------- */

type LandingCtaBandProps = {
  title: ReactNode
  description?: ReactNode
  actions: ReactNode
  /** soft(연한 강조 바탕 + 주 글자색, 기본) 또는 solid(강조색 채움 + --color-on-accent) */
  surface?: 'soft' | 'solid'
  level?: 2 | 3
  className?: string
}

/** 마지막 행동 띠 — 히어로의 주 행동을 페이지 끝에서 한 번 더 안내한다 */
export const LandingCtaBand = ({ title, description, actions, surface = 'soft', level = 2, className }: LandingCtaBandProps) => {
  const titleId = useId()
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className={className ? `kit-land-cta-band ${className}` : 'kit-land-cta-band'} data-surface={surface} aria-labelledby={titleId}>
      <div className="kit-land-cta-inner">
        <div className="kit-land-cta-copy">
          <Heading id={titleId} className="kit-land-cta-title">
            {title}
          </Heading>
          {description && <p className="kit-land-cta-desc">{description}</p>}
        </div>
        <div className="kit-land-cta-actions">{actions}</div>
      </div>
    </section>
  )
}

/* ---------------- 7. 푸터 ---------------- */

export type LandingFooterColumn = {
  title: ReactNode
  links: { label: ReactNode; href: string }[]
}

type LandingFooterProps = {
  brand: ReactNode
  description?: ReactNode
  columns: LandingFooterColumn[]
  footnote?: ReactNode
  navLabel?: string
  className?: string
}

/** 랜딩 푸터 — 브랜드 · 링크 열 · 하단 안내 문구 */
export const LandingFooter = ({ brand, description, columns, footnote, navLabel = '하단 안내 링크', className }: LandingFooterProps) => (
  <footer className={className ? `kit-land-footer ${className}` : 'kit-land-footer'}>
    <div className="kit-land-footer-inner">
      <div className="kit-land-footer-top">
        <div className="kit-land-footer-brand">
          <div className="kit-land-footer-logo">{brand}</div>
          {description && <p className="kit-land-footer-desc">{description}</p>}
        </div>
        <nav className="kit-land-footer-cols" aria-label={navLabel}>
          {columns.map((column, columnIndex) => (
            <div key={columnIndex}>
              <h2 className="kit-land-footer-heading">{column.title}</h2>
              <ul className="kit-land-footer-list">
                {column.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    <a className="kit-land-footer-link" href={link.href}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      {footnote && <p className="kit-land-footer-footnote">{footnote}</p>}
    </div>
  </footer>
)
