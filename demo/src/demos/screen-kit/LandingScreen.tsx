import { useRef, useState } from 'react'
import {
  LandingCtaBand,
  LandingFaq,
  LandingFeature,
  LandingFooter,
  LandingHero,
  LandingNav,
  LandingPricing,
  type LandingFooterColumn,
  type LandingPlan,
} from '@skills/screen-kit/assets/ScreenKitLanding'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'

/* 랜딩(서비스 소개) — 가게가 쓰는 주문·배송 관리 프로그램 "소반장부"(지어낸 이름). 화면 속 가게는 성수 국수집이다.
 * 물건을 파는 가게의 소개 화면은 사진이 주인공인 SubscribeScreen이고, 이 화면은 제품 화면을 보여 줘야 하는 소프트웨어의 소개다.
 * screen-kit-landing의 7개 부품(내비 · 히어로 · 기능 교차 2개 · 요금제 · 자주 묻는 질문 · 마지막 행동 띠 · 푸터)으로만 그린다.
 * 히어로와 기능 구역의 제품 화면 시각물은 role="img" 그림으로 두고, 안쪽은 버튼·링크 없이 div/span만으로 그려
 * 스크린 리더·Tab 탐색이 그림 안으로 들어가지 않게 한다. */

/** 진행 중(강조 글자)·정상(보조 글자)·손볼 것(회색 칩) */
type Tone = 'active' | 'normal' | 'exception'

type ScheduleRow = {
  id: string
  who: [string, string]
  menu: [string, string]
  slot: string
  status: [string, string]
  tone: Tone
  selected?: boolean
}

/** 히어로 제품 화면 프리뷰의 하루 배송 10건 — 손볼 것, 배송 중, 출발 전, 도착 순이다. 데스크톱 10줄 + 모바일 요약 4줄이 같은 데이터를 쓴다 */
const SCHEDULE_ROWS: ScheduleRow[] = [
  {
    id: 'r1',
    who: ['오세진 · 서울숲2길', 'Sejin Oh · Seoulsup 2-gil'],
    menu: ['잔치국수 2인 세트', 'Feast, set for two'],
    slot: '06:50',
    status: ['주소 확인', 'To check'],
    tone: 'exception',
    selected: true,
  },
  {
    id: 'r2',
    who: ['김서연 · 연무장길', 'Seoyeon Kim · Yeonmujang-gil'],
    menu: ['비빔국수 2인 세트', 'Spicy mixed, set for two'],
    slot: '06:10',
    status: ['배송 중', 'On the way'],
    tone: 'active',
  },
  {
    id: 'r3',
    who: ['박지아 · 서울숲길', 'Jia Park · Seoulsup-gil'],
    menu: ['칼국수 4인 세트', 'Knife-cut, set for four'],
    slot: '06:20',
    status: ['배송 중', 'On the way'],
    tone: 'active',
  },
  {
    id: 'r4',
    who: ['정하은 · 왕십리로', 'Haeun Jung · Wangsimni-ro'],
    menu: ['칼국수 2인 세트', 'Knife-cut, set for two'],
    slot: '06:35',
    status: ['출발 전', 'Waiting'],
    tone: 'normal',
  },
  {
    id: 'r5',
    who: ['윤채원 · 아차산로', 'Chaewon Yoon · Achasan-ro'],
    menu: ['잔치국수 4인 세트', 'Feast, set for four'],
    slot: '06:45',
    status: ['출발 전', 'Waiting'],
    tone: 'normal',
  },
  {
    id: 'r6',
    who: ['한도윤 · 광나루로', 'Doyun Han · Gwangnaru-ro'],
    menu: ['비빔국수 2인 세트', 'Spicy mixed, set for two'],
    slot: '06:55',
    status: ['출발 전', 'Waiting'],
    tone: 'normal',
  },
  {
    id: 'r7',
    who: ['이수아 · 뚝섬로', 'Sua Lee · Ttukseom-ro'],
    menu: ['잔치국수 2인 세트', 'Feast, set for two'],
    slot: '05:20',
    status: ['도착', 'Delivered'],
    tone: 'normal',
  },
  {
    id: 'r8',
    who: ['최민재 · 성수이로', 'Minjae Choi · Seongsui-ro'],
    menu: ['칼국수 2인 세트', 'Knife-cut, set for two'],
    slot: '05:35',
    status: ['도착', 'Delivered'],
    tone: 'normal',
  },
  {
    id: 'r9',
    who: ['강유진 · 상원길', 'Yujin Kang · Sangwon-gil'],
    menu: ['비빔국수 4인 세트', 'Spicy mixed, set for four'],
    slot: '05:50',
    status: ['도착', 'Delivered'],
    tone: 'normal',
  },
  {
    id: 'r10',
    who: ['서지호 · 광나루로', 'Jiho Seo · Gwangnaru-ro'],
    menu: ['잔치국수 2인 세트', 'Feast, set for two'],
    slot: '06:00',
    status: ['도착', 'Delivered'],
    tone: 'normal',
  },
]

const COPY = defineCopy({
  ko: {
    brand: '소반장부',
    navLabel: '주요 메뉴',
    nav: {
      features: '기능',
      pricing: '요금제',
      faq: '자주 묻는 질문',
      cta: '무료로 시작하기',
    },
    hero: {
      title: '전화로 받은 주문도 새벽\u00a0배송도 한\u00a0장부에',
      lead: '홈페이지, 전화, 매장에서 받은 주문을 날짜별로 모으고 배송할 순서대로 보여 드려요.',
      primaryCta: '무료로 시작하기',
      secondaryCta: '자주 묻는 질문 보기',
      note: '한 달 주문 50건까지 무료예요.',
      visualLabel: '소반장부의 하루 배송 화면 예시. 왼쪽에 메뉴 다섯 개, 위에 오늘 배송 10건과 도착 4건, 아래에 받는 분, 주문, 도착 시각, 상태를 적은 배송 목록',
      winTitle: '성수 국수집 · 1월 5일 화요일',
      winBadge: '아침 7시 전 도착',
      sideNav: ['오늘 배송', '주문', '정기배송', '메뉴와 재고', '정산'],
      stats: [
        { label: '오늘 배송', value: '10건' },
        { label: '도착', value: '4건' },
        { label: '확인할 주문', value: '1건' },
      ],
      tableHead: ['받는 분 · 배송지', '주문', '도착 시각', '상태'],
      mobileTitle: '1월 5일 화요일 배송',
      mobileBadge: '아침 7시 전 도착',
    },
    feature1: {
      eyebrow: '정기배송',
      title: '손님이 바꾼 메뉴와 쉬는\u00a0주가 배송 목록에 바로 반영돼요',
      description: '한 주를 건너뛰거나 국수를 바꾸면 그날 배송 목록과 만들 수량이 함께 바뀌어요. 마감 시간은 가게가 정해요.',
      points: ['요일마다 주문 마감 시간 정하기', '건너뛴 주는 결제도 함께 쉬기', '바뀐 주문만 따로 모아 보기'],
      visualLabel: '다음 배송의 바뀐 주문 화면 예시. 메뉴를 바꾼 손님 한 명, 세트를 바꾼 손님 한 명, 건너뛴 손님 한 명, 새로 신청한 손님 한 명',
      panelTitle: '바뀐 주문 4건',
      panelSub: '월요일 저녁 8시 마감',
      days: [
        { day: '김서연', dish: '잔치국수에서 비빔국수로', state: '메뉴 바꿈', tone: 'active' as Tone },
        { day: '박지아', dish: '2인 세트에서 4인 세트로', state: '세트 바꿈', tone: 'active' as Tone },
        { day: '정하은', dish: '칼국수 2인 세트', state: '새로 신청', tone: 'normal' as Tone },
        { day: '문경태', dish: '1월 5일 배송', state: '건너뜀', tone: 'exception' as Tone },
      ],
    },
    feature2: {
      eyebrow: '단체 주문',
      title: '여러 곳으로 나눠 보내도 주문은 한\u00a0건이에요',
      description: '층마다 받는 사람과 시간이 달라도 주문서 하나에 적어요. 보낼 곳마다 라벨이 따로 나오고 계산서는 한 장으로 모여요.',
      points: ['받는 곳마다 수량과 시간 따로 적기', '포장 상자에 붙일 라벨 인쇄하기', '한 달 치를 모아 계산서 한 장으로 보내기'],
      visualLabel: '단체 주문 한 건을 세 곳으로 나눈 화면 예시. 3층 회의실 칼국수 24인분, 1층 작업실 비빔국수 12인분, 옥상 라운지 잔치국수 18인분',
      panelTitle: '단체 포장 54인분',
      panelSub: '1월 7일 목요일',
      batches: [
        { office: '3층 회의실', count: '칼국수 24인분', eta: '11:30 도착', tone: 'normal' as Tone },
        { office: '1층 작업실', count: '비빔국수 12인분', eta: '11:45 도착', tone: 'normal' as Tone },
        { office: '옥상 라운지', count: '잔치국수 18인분', eta: '11:50 도착', tone: 'normal' as Tone },
      ],
      invoiceLabel: '받는 곳 3곳',
      invoiceValue: '계산서 1장',
    },
    pricing: {
      title: '주문 수에 맞춰 고르세요',
      description: '연간 결제를 고르면 매달 내는 값이 20% 줄어요.',
      billingGroup: '결제 주기',
      monthlyLabel: '월간 결제',
      annualLabel: '연간 결제',
      customPrice: '별도 문의',
      savings: (percent: number) => `${percent}% 절약`,
      featuredBadge: '추천',
      selectedLabel: '선택됨',
      plans: [
        {
          id: 'solo',
          name: '혼자 하는 가게',
          description: '주문장과 배송 목록만 있으면 되는 가게에 맞아요.',
          monthly: 0,
          annual: 0,
          unit: '/ 월',
          features: ['한 달 주문 50건까지', '날짜별 주문장과 배송 목록', '사용자 1명'],
          cta: '무료로 시작하기',
        },
        {
          id: 'regular',
          name: '정기배송 가게',
          description: '정기배송과 단체 주문을 함께 받는 가게에 맞아요.',
          monthly: 24000,
          annual: 19200,
          unit: '/ 월',
          featured: true,
          features: ['주문 건수 제한 없음', '정기배송 건너뛰기와 메뉴 바꾸기', '받는 곳을 나누는 단체 주문', '사용자 5명'],
          cta: '이 요금제 고르기',
        },
        {
          id: 'branches',
          name: '지점이 여럿인 가게',
          description: '지점마다 배송을 따로 보고 정산은 한 번에 해요.',
          monthly: null,
          features: ['지점마다 따로 보는 배송 목록', '지점을 합친 정산', '사용자 수 제한 없음'],
          cta: '도입 문의하기',
        },
      ],
    },
    faq: {
      title: '자주 묻는 질문',
      description: '쓰던 주문장 옮기기, 마감 시간, 배송 기사 화면을 모았어요.',
      items: [
        {
          id: 'import',
          question: '지금 쓰는 엑셀 주문장을 옮길 수 있나요?',
          answer: '네. 받는 분, 주소, 주문이 적힌 엑셀 파일을 올리면 칸을 맞춰 옮겨요. 비어 있는 칸은 따로 모아 보여 드려요.',
          defaultOpen: true,
        },
        {
          id: 'cutoff',
          question: '마감이 지난 뒤에 바꾼 주문은 어떻게 되나요?',
          answer: '다음 배송부터 적용돼요. 이번 배송에서 꼭 바꿔야 하면 가게가 직접 고칠 수 있고, 바뀐 내용은 손님에게 문자로 가요.',
        },
        {
          id: 'driver',
          question: '배송 기사님도 화면을 볼 수 있나요?',
          answer: '네. 그날 배송 목록만 보이는 링크를 보내면 돼요. 기사님이 도착을 누르면 가게 화면에도 바로 표시돼요.',
        },
      ],
    },
    cta: {
      title: '다음 배송부터 장부를 옮겨 보세요',
      description: '한 달 주문 50건까지는 무료예요. 쓰던 엑셀 파일을 그대로 올리면 돼요.',
      primary: '무료로 시작하기',
      secondary: '자주 묻는 질문 보기',
    },
    footer: {
      description: '가게가 받은 주문과 배송을 날짜별로 모아 보는 프로그램이에요.',
      navLabel: '하단 안내 링크',
      columns: [
        {
          title: '기능',
          links: [
            { label: '배송 목록', href: '#/screen-kit' },
            { label: '정기배송', href: '#/screen-kit' },
            { label: '단체 주문', href: '#/screen-kit' },
          ],
        },
        {
          title: '지원',
          links: [
            { label: '자주 묻는 질문', href: '#/screen-kit' },
            { label: '엑셀 옮기기', href: '#/screen-kit' },
            { label: '도입 문의', href: '#/screen-kit' },
          ],
        },
        {
          title: '약관',
          links: [
            { label: '이용약관', href: '#/screen-kit' },
            { label: '개인정보처리방침', href: '#/screen-kit' },
            { label: '환불 안내', href: '#/screen-kit' },
          ],
        },
      ],
      /* layout-audit-ignore: meta-copy — 가상 예시 화면임을 푸터에 명시(conventions-work.md 사실 정보 규칙) */
      footnote: '예시 화면 · 실제로 있는 프로그램이 아니며, 가게와 주문, 요금은 모두 견본이에요.',
    },
    price: (n: number) => `${n.toLocaleString('ko-KR')}원`,
  },
  en: {
    brand: 'Soban Orders',
    navLabel: 'Main menu',
    nav: {
      features: 'Features',
      pricing: 'Pricing',
      faq: 'FAQ',
      cta: 'Start free',
    },
    hero: {
      title: 'Phone orders and dawn deliveries in one book',
      lead: 'Orders from your site, the phone and the counter, sorted by day and lined up in delivery order.',
      primaryCta: 'Start free',
      secondaryCta: 'Read the FAQ',
      note: 'Free for up to 50 orders a month.',
      visualLabel: 'Sample day in Soban Orders: five menu items on the left, 10 deliveries and 4 delivered at the top, and a list of recipients, orders, arrival times and status',
      winTitle: 'Seongsu Noodle House · Tue, Jan 5',
      winBadge: 'By 7 am',
      sideNav: ['Today', 'Orders', 'Subscriptions', 'Menu & stock', 'Payouts'],
      stats: [
        { label: 'Deliveries', value: '10' },
        { label: 'Delivered', value: '4' },
        { label: 'To check', value: '1' },
      ],
      tableHead: ['Recipient · Street', 'Order', 'Arrives', 'Status'],
      mobileTitle: 'Deliveries, Tue, Jan 5',
      mobileBadge: 'By 7 am',
    },
    feature1: {
      eyebrow: 'Subscriptions',
      title: 'Skipped weeks and swapped dishes go straight to the delivery list',
      description: 'When a customer skips a week or changes noodles, that day’s list and prep count change with it. You set the cutoff.',
      points: ['Set an order cutoff for each delivery day', 'Skipped weeks are not charged', 'See only the orders that changed'],
      visualLabel: 'Sample list of changed orders: one swapped dish, one bigger set, one skipped week and one new subscriber',
      panelTitle: '4 changed orders',
      panelSub: 'Closes Mon 8 pm',
      days: [
        { day: 'Seoyeon Kim', dish: 'From feast to spicy mixed', state: 'New dish', tone: 'active' as Tone },
        { day: 'Jia Park', dish: 'From set for two to set for four', state: 'New size', tone: 'active' as Tone },
        { day: 'Haeun Jung', dish: 'Knife-cut, set for two', state: 'New', tone: 'normal' as Tone },
        { day: 'Kyungtae Moon', dish: 'Delivery on Jan 5', state: 'Skipped', tone: 'exception' as Tone },
      ],
    },
    feature2: {
      eyebrow: 'Group orders',
      title: 'Several drop-offs, still one order',
      description: 'Each floor can have its own contact and time on a single order. Every drop-off gets its own label, and the invoice stays in one piece.',
      points: ['Quantity and time for each drop-off', 'Printed labels for every box', 'One invoice for the whole month'],
      visualLabel: 'Sample group order split three ways: 24 knife-cut bowls to a meeting room, 12 spicy mixed to a studio, 18 feast to a rooftop lounge',
      panelTitle: 'Group order, 54 bowls',
      panelSub: 'Thu, Jan 7',
      batches: [
        { office: 'Meeting room, 3F', count: '24 knife-cut', eta: 'Arrives 11:30', tone: 'normal' as Tone },
        { office: 'Studio, 1F', count: '12 spicy mixed', eta: 'Arrives 11:45', tone: 'normal' as Tone },
        { office: 'Rooftop lounge', count: '18 feast', eta: 'Arrives 11:50', tone: 'normal' as Tone },
      ],
      invoiceLabel: '3 drop-offs',
      invoiceValue: '1 invoice',
    },
    pricing: {
      title: 'Pick a plan by how many orders you take',
      description: 'Pay yearly and each month costs 20% less.',
      billingGroup: 'Billing cycle',
      monthlyLabel: 'Monthly',
      annualLabel: 'Annual',
      customPrice: 'Custom quote',
      savings: (percent: number) => `Save ${percent}%`,
      featuredBadge: 'Recommended',
      selectedLabel: 'Selected',
      plans: [
        {
          id: 'solo',
          name: 'One-person shop',
          description: 'For shops that just need an order book and a delivery list.',
          monthly: 0,
          annual: 0,
          unit: '/ mo',
          features: ['Up to 50 orders a month', 'Orders and deliveries by day', '1 user'],
          cta: 'Start free',
        },
        {
          id: 'regular',
          name: 'Subscription shop',
          description: 'For shops taking weekly subscriptions and group orders.',
          monthly: 24000,
          annual: 19200,
          unit: '/ mo',
          featured: true,
          features: ['Unlimited orders', 'Skips and swaps for subscribers', 'Group orders with several drop-offs', '5 users'],
          cta: 'Choose this plan',
        },
        {
          id: 'branches',
          name: 'Several branches',
          description: 'Deliveries by branch, one combined payout.',
          monthly: null,
          features: ['A delivery list for each branch', 'Combined payouts', 'Unlimited users'],
          cta: 'Contact us',
        },
      ],
    },
    faq: {
      title: 'Frequently asked questions',
      description: 'Moving your order sheet, cutoff times and the driver view.',
      items: [
        {
          id: 'import',
          question: 'Can I bring over the spreadsheet I use now?',
          answer: 'Yes. Upload a sheet with recipients, addresses and orders and we match the columns. Anything left blank is listed so you can fill it in.',
          defaultOpen: true,
        },
        {
          id: 'cutoff',
          question: 'What happens to changes made after the cutoff?',
          answer: 'They apply from the next delivery. If something has to change this time, you can edit the order yourself and the customer gets a text.',
        },
        {
          id: 'driver',
          question: 'Can my driver see the list?',
          answer: 'Yes. Send a link that shows only that day’s deliveries. When the driver marks one as delivered, your screen updates too.',
        },
      ],
    },
    cta: {
      title: 'Move your order book before the next delivery',
      description: 'Free for up to 50 orders a month. Upload the spreadsheet you already use.',
      primary: 'Start free',
      secondary: 'Read the FAQ',
    },
    footer: {
      description: 'Orders and deliveries for small shops, sorted by day.',
      navLabel: 'Footer links',
      columns: [
        {
          title: 'Features',
          links: [
            { label: 'Delivery list', href: '#/screen-kit' },
            { label: 'Subscriptions', href: '#/screen-kit' },
            { label: 'Group orders', href: '#/screen-kit' },
          ],
        },
        {
          title: 'Support',
          links: [
            { label: 'FAQ', href: '#/screen-kit' },
            { label: 'Import a spreadsheet', href: '#/screen-kit' },
            { label: 'Contact us', href: '#/screen-kit' },
          ],
        },
        {
          title: 'Legal',
          links: [
            { label: 'Terms of service', href: '#/screen-kit' },
            { label: 'Privacy policy', href: '#/screen-kit' },
            { label: 'Refunds', href: '#/screen-kit' },
          ],
        },
      ],
      footnote: 'Sample screen · Not a real product; the shop, orders and prices shown are sample data for this demo.',
    },
    price: (n: number) => `₩${n.toLocaleString('en-US')}`,
  },
})

export const LandingScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const at = lang === 'en' ? 1 : 0
  const [selectedPlan, setSelectedPlan] = useState<string>('regular')
  const pricingRef = useRef<HTMLDivElement>(null)
  const faqRef = useRef<HTMLDivElement>(null)

  const scrollToSection = (element: HTMLDivElement | null) => {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' })
  }

  const plans: LandingPlan[] = t.pricing.plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    monthly: plan.monthly,
    annual: plan.annual,
    unit: plan.unit,
    featured: plan.featured,
    badge: plan.featured ? t.pricing.featuredBadge : undefined,
    savingsLabel: t.pricing.savings,
    formatPrice: (amount) => (amount === null ? t.pricing.customPrice : t.price(amount)),
    features: plan.features,
    action: (
      <button
        type="button"
        className={plan.featured ? 'kit-button' : 'kit-button kit-button-outline'}
        aria-pressed={selectedPlan === plan.id}
        onClick={() => setSelectedPlan(plan.id)}
      >
        {selectedPlan === plan.id ? `${plan.cta} · ${t.pricing.selectedLabel}` : plan.cta}
      </button>
    ),
  }))

  const footerColumns: LandingFooterColumn[] = t.footer.columns

  // 히어로 제품 화면 프리뷰 — 안쪽은 버튼·링크 없이 div/span만으로 그려 그림 역할(role="img")을 지킨다
  const heroDesktopVisual = (
    <div className="skd-land-win">
      <div className="skd-land-win-bar">
        <div className="skd-land-win-dots" aria-hidden="true">
          <span className="skd-land-win-dot" />
          <span className="skd-land-win-dot" />
          <span className="skd-land-win-dot" />
        </div>
        <span className="skd-land-win-title">{t.hero.winTitle}</span>
        <span className="skd-land-badge" data-tone="active">
          {t.hero.winBadge}
        </span>
      </div>
      <div className="skd-land-win-body">
        <div className="skd-land-win-side">
          {t.hero.sideNav.map((item, index) => (
            <div key={item} className="skd-land-win-nav" data-active={index === 0 ? 'true' : undefined}>
              {item}
            </div>
          ))}
        </div>
        <div className="skd-land-win-main">
          <div className="skd-land-win-stats">
            {t.hero.stats.map((stat) => (
              <div key={stat.label} className="skd-land-win-stat">
                <span className="skd-land-win-stat-label">{stat.label}</span>
                <span className="skd-land-win-stat-value">{stat.value}</span>
              </div>
            ))}
          </div>
          <div className="skd-land-win-table">
            <div className="skd-land-win-thead">
              {t.hero.tableHead.map((col) => (
                <span key={col}>{col}</span>
              ))}
            </div>
            {SCHEDULE_ROWS.map((row) => (
              <div key={row.id} className="skd-land-win-row" data-selected={row.selected ? 'true' : undefined}>
                <span className="skd-land-win-who">{row.who[at]}</span>
                <span className="skd-land-win-menu">{row.menu[at]}</span>
                <span className="skd-land-win-slot">{row.slot}</span>
                <span className="skd-land-badge" data-tone={row.tone}>
                  {row.status[at]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  // 720px 미만 모바일 전용 한 열 요약 그림 — 10열 표를 축소하지 않고 첫 4건을 한 열로 보여 글자 잘림을 막는다
  const heroMobileVisual = (
    <div className="skd-land-mobile">
      <div className="skd-land-mobile-head">
        <span className="skd-land-win-title">{t.hero.mobileTitle}</span>
        <span className="skd-land-badge" data-tone="active">
          {t.hero.mobileBadge}
        </span>
      </div>
      <div className="skd-land-mobile-list">
        {SCHEDULE_ROWS.slice(0, 4).map((row) => (
          <div key={row.id} className="skd-land-mobile-row" data-selected={row.selected ? 'true' : undefined}>
            <div className="skd-land-mobile-top">
              <span className="skd-land-win-who">{row.who[at]}</span>
              <span className="skd-land-badge" data-tone={row.tone}>
                {row.status[at]}
              </span>
            </div>
            <div className="skd-land-mobile-sub">
              <span>{row.menu[at]}</span>
              <span className="skd-land-win-slot">{row.slot}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  const feature1Visual = (
    <div className="skd-land-mini">
      <div className="skd-land-mini-head">
        <span className="skd-land-mini-title">{t.feature1.panelTitle}</span>
        <span className="skd-land-mini-sub">{t.feature1.panelSub}</span>
      </div>
      <div className="skd-land-mini-rows">
        {t.feature1.days.map((item) => (
          <div key={item.day} className="skd-land-mini-row">
            <div className="skd-land-mini-copy">
              <span className="skd-land-mini-day">{item.day}</span>
              <span className="skd-land-mini-dish">{item.dish}</span>
            </div>
            <span className="skd-land-badge" data-tone={item.tone}>
              {item.state}
            </span>
          </div>
        ))}
      </div>
    </div>
  )

  const feature2Visual = (
    <div className="skd-land-mini">
      <div className="skd-land-mini-head">
        <span className="skd-land-mini-title">{t.feature2.panelTitle}</span>
        <span className="skd-land-badge" data-tone="active">
          {t.feature2.panelSub}
        </span>
      </div>
      <div className="skd-land-mini-rows">
        {t.feature2.batches.map((batch) => (
          <div key={batch.office} className="skd-land-mini-row">
            <div className="skd-land-mini-copy">
              <span className="skd-land-mini-day">{batch.office}</span>
              <span className="skd-land-mini-dish">{batch.count}</span>
            </div>
            <span className="skd-land-badge" data-tone={batch.tone}>
              {batch.eta}
            </span>
          </div>
        ))}
      </div>
      <div className="skd-land-mini-foot">
        <span className="skd-land-mini-sub">{t.feature2.invoiceLabel}</span>
        <span className="skd-land-mini-day">{t.feature2.invoiceValue}</span>
      </div>
    </div>
  )

  return (
    <div className="kit-screen">
      <LandingNav
        brand={
          <>
            <Icon name="truck" size={18} />
            <span>{t.brand}</span>
          </>
        }
        brandHref="#/screen-kit"
        navLabel={t.navLabel}
        links={[
          { label: t.nav.features, href: '#/screen-kit', current: true },
          { label: t.nav.pricing, href: '#/screen-kit' },
          { label: t.nav.faq, href: '#/screen-kit' },
        ]}
        action={
          <button type="button" className="kit-button kit-button-small" onClick={() => scrollToSection(pricingRef.current)}>
            {t.nav.cta}
          </button>
        }
      />

      <LandingHero
        layout="center"
        level={2}
        title={t.hero.title}
        lead={t.hero.lead}
        actions={
          <>
            <button type="button" className="kit-button" onClick={() => scrollToSection(pricingRef.current)}>
              {t.hero.primaryCta}
            </button>
            <button type="button" className="kit-button kit-button-outline" onClick={() => scrollToSection(faqRef.current)}>
              {t.hero.secondaryCta}
            </button>
          </>
        }
        note={t.hero.note}
        visual={heroDesktopVisual}
        mobileVisual={heroMobileVisual}
        visualLabel={t.hero.visualLabel}
      />

      <LandingFeature
        eyebrow={t.feature1.eyebrow}
        title={t.feature1.title}
        description={t.feature1.description}
        points={t.feature1.points}
        visual={feature1Visual}
        visualLabel={t.feature1.visualLabel}
      />

      <LandingFeature
        flip
        eyebrow={t.feature2.eyebrow}
        title={t.feature2.title}
        description={t.feature2.description}
        points={t.feature2.points}
        visual={feature2Visual}
        visualLabel={t.feature2.visualLabel}
      />

      <div ref={pricingRef}>
        <LandingPricing
          title={t.pricing.title}
          description={t.pricing.description}
          billingLabels={{
            group: t.pricing.billingGroup,
            monthly: t.pricing.monthlyLabel,
            annual: t.pricing.annualLabel,
          }}
          plans={plans}
        />
      </div>

      <div ref={faqRef}>
        <LandingFaq title={t.faq.title} description={t.faq.description} items={t.faq.items} />
      </div>

      <LandingCtaBand
        surface="soft"
        title={t.cta.title}
        description={t.cta.description}
        actions={
          <>
            <button type="button" className="kit-button" onClick={() => scrollToSection(pricingRef.current)}>
              {t.cta.primary}
            </button>
            <button type="button" className="kit-button kit-button-outline" onClick={() => scrollToSection(faqRef.current)}>
              {t.cta.secondary}
            </button>
          </>
        }
      />

      <LandingFooter brand={t.brand} description={t.footer.description} navLabel={t.footer.navLabel} columns={footerColumns} footnote={t.footer.footnote} />
    </div>
  )
}
