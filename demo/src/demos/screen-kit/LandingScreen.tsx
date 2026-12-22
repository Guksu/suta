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

/* 랜딩(서비스 소개) — 성수면옥 정기배송·단체 주문.
 * screen-kit-landing의 7개 부품(내비 · 히어로 · 기능 교차 2개 · 요금제 · 자주 묻는 질문 · 마지막 행동 띠 · 푸터)으로만 그린다.
 * 히어로와 기능 구역의 제품 화면 시각물은 role="img" 그림으로 두고, 안쪽은 버튼·링크 없이 div/span만으로 그려
 * 스크린 리더·Tab 탐색이 그림 안으로 들어가지 않게 한다. */

type Tone = 'accent' | 'success' | 'muted'

type ScheduleRow = {
  id: string
  who: [string, string]
  menu: [string, string]
  slot: [string, string]
  status: [string, string]
  tone: Tone
  selected?: boolean
}

/** 히어로 제품 화면 프리뷰의 배송·단체 일정 10줄 — 데스크톱 10줄 + 모바일 요약 4줄이 같은 데이터를 쓴다 */
const SCHEDULE_ROWS: ScheduleRow[] = [
  {
    id: 'r1',
    who: ['김서연 · 성수 2가', 'Kim Seo-yeon · Seongsu'],
    menu: ['잔치국수 2인분 · 멸치 육수', 'Banquet ×2 · Anchovy'],
    slot: ['화 06:30', 'Tue 06:30'],
    status: ['선택됨', 'Selected'],
    tone: 'accent',
    selected: true,
  },
  {
    id: 'r2',
    who: ['성수 디자인랩', 'Seongsu Design Lab'],
    menu: ['바지락칼국수 24인분', 'Clam knife-cut ×24'],
    slot: ['수 11:30', 'Wed 11:30'],
    status: ['출고 확정', 'Confirmed'],
    tone: 'success',
  },
  {
    id: 'r3',
    who: ['박지아 · 서울숲길', 'Park Ji-a · Seoul Forest'],
    menu: ['들깨칼국수 2인분 · 들깨 육수', 'Perilla ×2 · Perilla'],
    slot: ['금 06:30', 'Fri 06:30'],
    status: ['출고 준비', 'Preparing'],
    tone: 'accent',
  },
  {
    id: 'r4',
    who: ['연무장 공방', 'Yeonmujang Workshop'],
    menu: ['비빔국수 12인분 · 채식 옵션', 'Spicy mixed ×12'],
    slot: ['목 11:45', 'Thu 11:45'],
    status: ['출고 확정', 'Confirmed'],
    tone: 'success',
  },
  {
    id: 'r5',
    who: ['이준호 · 뚝섬로', 'Lee Jun-ho · Ttukseom'],
    menu: ['메밀국수 2인분 · 가쓰오 육수', 'Buckwheat ×2 · Clear'],
    slot: ['화 06:30', 'Tue 06:30'],
    status: ['건너뛰기', 'Skipped'],
    tone: 'muted',
  },
  {
    id: 'r6',
    who: ['뚝섬 브루어리', 'Ttukseom Brewery'],
    menu: ['잔치국수 18인분 · 손만두 추가', 'Banquet ×18 + Dumplings'],
    slot: ['금 11:30', 'Fri 11:30'],
    status: ['출고 확정', 'Confirmed'],
    tone: 'success',
  },
  {
    id: 'r7',
    who: ['정하은 · 왕십리로', 'Jung Ha-eun · Wangsimni'],
    menu: ['잔치국수 1인 + 비빔 1인', 'Banquet ×1 + Spicy ×1'],
    slot: ['금 06:30', 'Fri 06:30'],
    status: ['출고 준비', 'Preparing'],
    tone: 'accent',
  },
  {
    id: 'r8',
    who: ['한강 사진관', 'Hangang Photo'],
    menu: ['들깨칼국수 16인분', 'Perilla knife-cut ×16'],
    slot: ['월 11:30', 'Mon 11:30'],
    status: ['배송 완료', 'Delivered'],
    tone: 'muted',
  },
  {
    id: 'r9',
    who: ['윤채원 · 아차산로', 'Yoon Chae-won · Achasan'],
    menu: ['손칼국수 2인분 · 바지락 육수', 'Knife-cut ×2 · Clam'],
    slot: ['화 06:30', 'Tue 06:30'],
    status: ['출고 확정', 'Confirmed'],
    tone: 'success',
  },
  {
    id: 'r10',
    who: ['무드 스튜디오', 'Mood Studio'],
    menu: ['잔치국수 30인분 · 보온 캐리어', 'Banquet ×30 · Insulated'],
    slot: ['금 11:50', 'Fri 11:50'],
    status: ['출고 준비', 'Preparing'],
    tone: 'accent',
  },
]

const COPY = defineCopy({
  ko: {
    brand: '성수면옥',
    navLabel: '주요 메뉴',
    nav: {
      subscriptions: '구독 안내',
      pricing: '요금제',
      faq: '자주 묻는 질문',
      cta: '무료 시식 신청',
    },
    hero: {
      title: '매주 문 앞까지, 갓 뽑은 성수면옥 국수',
      lead: '당일 새벽 반죽한 생면과 진공 육수를 화·금요일 새벽에 보내드려요. 1인 정기 식단부터 성수동 오피스 점심 단체 주문까지 한 일정표에서 조정해 보세요.',
      primaryCta: '정기배송 시작하기',
      secondaryCta: '단체 주문 보기',
      note: '출고 전날 18시까지 무료 변경 · 해지 위약금 없음',
      visualLabel: '성수면옥 정기배송 및 단체 주문 관리 화면 예시 — 주간 일정표, 사이드 메뉴, 출고 요약과 10건의 배송 목록',
      winTitle: '성수면옥 배송 플래너 · 12월 1주',
      winBadge: '화·금 새벽 출고',
      sideNav: ['이번 주 배송', '정기 식단표', '단체 주문 일정', '육수 배합', '배송지 관리'],
      stats: [
        { label: '이번 주 출고', value: '10건' },
        { label: '주력 식단', value: '잔치 · 들깨' },
        { label: '변경 마감', value: '월 18:00' },
      ],
      tableHead: ['수령인 · 배송지', '식단 구성', '희망 시각', '상태'],
      mobileTitle: '이번 주 배송 요약 · 12월 1주',
      mobileBadge: '화·금 새벽',
    },
    feature1: {
      eyebrow: '생면 · 육수 맞춤',
      title: '매주 식단을 골라 담고, 바쁜 주는 한 번에 건너뛰세요',
      description: '멸치·바지락·들깨 세 가지 육수와 소면·칼국수·메밀 생면을 요일별로 조합해요. 출고 전날 오후 6시까지 횟수 제한 없이 바꿀 수 있어요.',
      points: [
        '당일 새벽 반죽한 생면과 진공 포장 육수 분리 배송',
        '1인분 소포장이라 남는 재료 없이 4분 만에 완성',
        '여행·회식 주는 달력에서 한 번에 건너뛰기',
      ],
      visualLabel: '요일별 생면과 육수 조합 화면 예시 — 화요일 잔치국수, 금요일 들깨칼국수, 다음 주 건너뛰기 상태',
      panelTitle: '12월 식단 일정표',
      panelSub: '출고 전날 18시 마감',
      days: [
        { day: '12.01 (화)', dish: '잔치국수 2인분 · 멸치 육수', state: '확정', tone: 'success' as Tone },
        { day: '12.04 (금)', dish: '들깨칼국수 2인분 · 들깨 육수', state: '변경 가능', tone: 'accent' as Tone },
        { day: '12.08 (화)', dish: '비빔국수 2인분 · 매콤 비빔장', state: '확정', tone: 'success' as Tone },
        { day: '12.11 (금)', dish: '출장 주간 · 이번 회차 쉼', state: '건너뜀', tone: 'muted' as Tone },
      ],
    },
    feature2: {
      eyebrow: '성수동 단체 · 오피스',
      title: '팀 점심부터 행사 120인분까지 정시에 보온 배송해요',
      description: '회의실 점심과 워크숍 식사 인원을 입력하면 면과 육수·고명·용기를 정량으로 나눠 보내요. 부서별 수령지 분할과 월말 세금계산서 일괄 정산까지 지원해요.',
      points: [
        '전용 보온 캐리어로 수령 시점까지 70°C 이상 온도 유지',
        '채식 육수·메밀 생면 식단 별도 라벨링',
        '층별 수령지 분할 및 월말 세금계산서 일괄 발행',
      ],
      visualLabel: '단체 주문 보온 배송 현황 예시 — 성수 디자인랩 24인분, 뚝섬 브루어리 18인분, 캐리어 온도 74도',
      panelTitle: '금주 오피스 정시 출고',
      panelSub: '보온 캐리어 74°C',
      batches: [
        { office: '성수 디자인랩 3층', count: '24인분 · 바지락칼국수', eta: '11:30 도착', tone: 'success' as Tone },
        { office: '연무장 공방 1층', count: '12인분 · 비빔 + 채식 2', eta: '11:45 도착', tone: 'accent' as Tone },
        { office: '뚝섬 브루어리 라운지', count: '18인분 · 잔치 + 손만두', eta: '11:50 도착', tone: 'success' as Tone },
      ],
      invoiceLabel: '월말 정산 예정',
      invoiceValue: '세금계산서 자동 합산',
    },
    pricing: {
      title: '필요한 만큼만 고르는 세 가지 요금제',
      description: '월간 결제로 부담 없이 시작하거나, 연간 약정으로 매달 배송 혜택을 받아 보세요.',
      billingGroup: '결제 주기',
      monthlyLabel: '월간 결제',
      annualLabel: '연간 결제',
      unitMonth: '/ 월',
      unitTrial: '/ 첫 1팩',
      customPrice: '별도 문의',
      savings: (percent: number) => `${percent}% 절약`,
      featuredBadge: '추천',
      selectedLabel: '선택된 요금제',
      plans: [
        {
          id: 'trial',
          name: '첫 만남 체험',
          description: '정기배송 전 성수면옥 생면과 육수를 먼저 맛보는 1인 단품 체험팩이에요.',
          monthly: 0,
          annual: 0,
          unit: '/ 첫 1팩 (배송비 별도)',
          features: ['잔치·비빔 1인분 각 1팩', '멸치 육수·비빔장 소포장 포함', '자동 정기 결제 전환 없음'],
          cta: '0원 체험 신청',
        },
        {
          id: 'regular',
          name: '주 1회 정기배송',
          description: '매주 고른 요일에 2인분(생면 · 육수 · 고명)을 새벽 배송으로 보내드려요.',
          monthly: 24000,
          annual: 19200,
          unit: '/ 월',
          featured: true,
          features: ['매주 2인분 생면·육수 맞춤 선택', '화·금 새벽 배송비 무료', '횟수 제한 없이 건너뛰기', '계절 한정 들깨·메밀 우선 배정'],
          cta: '정기배송 선택',
        },
        {
          id: 'catering',
          name: '단체 · 오피스',
          description: '20인분 이상 팀 점심, 사내 복지 정기 식단, 주말 행사 케이터링에 맞췄어요.',
          monthly: null,
          features: ['20~120인분 정시 보온 배송', '부서·층별 다중 수령지 분할', '채식·메밀 식단 별도 포장', '월말 세금계산서 일괄 정산'],
          cta: '단체 견적 문의',
        },
      ],
    },
    faq: {
      title: '자주 묻는 질문',
      description: '보관 기한, 일정 변경 마감, 단체 주문 기준을 모았어요.',
      items: [
        {
          id: 'storage',
          question: '생면과 육수는 며칠까지 보관할 수 있나요?',
          answer: '냉장(0~4°C) 보관 기준으로 생면은 수령일로부터 4일, 진공 육수는 7일까지 탄력과 풍미가 유지돼요. 더 오래 두시려면 생면만 냉동 보관한 뒤 해동 없이 끓는 물에 1분 더 삶아 주세요.',
          defaultOpen: true,
        },
        {
          id: 'schedule',
          question: '배송 요일이나 메뉴를 중간에 바꿀 수 있나요?',
          answer: '출고 전날 오후 6시 전까지는 성수면옥 일정표에서 메뉴 교체, 화·금 요일 이동, 이번 주 건너뛰기를 위약금 없이 바로 처리할 수 있어요.',
        },
        {
          id: 'catering',
          question: '단체 주문은 최소 며칠 전에 신청해야 하나요?',
          answer: '20~50인분은 희망일 2영업일 전까지, 50인분 이상이나 주말 행사는 5영업일 전까지 접수해 주시면 전용 보온 캐리어를 배정해 드려요.',
        },
      ],
    },
    cta: {
      title: '이번 주 금요일, 첫 성수면옥 식탁을 열어 보세요',
      description: '0원 체험팩으로 먼저 맛보거나 주 1회 정기배송 일정을 바로 고를 수 있어요.',
      primary: '정기배송 시작하기',
      secondary: '단체 주문 문의',
    },
    footer: {
      description: '성동구 연무장길 42 · 매일 반죽한 생면과 육수를 집과 일터로 보내요.',
      navLabel: '하단 안내 링크',
      columns: [
        {
          title: '서비스',
          links: [
            { label: '주간 정기배송', href: '#/screen-kit' },
            { label: '오피스 단체 주문', href: '#/screen-kit' },
            { label: '생면 · 육수 보관법', href: '#/screen-kit' },
          ],
        },
        {
          title: '지원',
          links: [
            { label: '자주 묻는 질문', href: '#/screen-kit' },
            { label: '새벽 배송 지역', href: '#/screen-kit' },
            { label: '세금계산서 안내', href: '#/screen-kit' },
          ],
        },
        {
          title: '매장',
          links: [
            { label: '성수 본점 오시는 길', href: '#/screen-kit' },
            { label: '영업 11:00–21:00', href: '#/screen-kit' },
            { label: '이용 약관', href: '#/screen-kit' },
          ],
        },
      ],
      /* layout-audit-ignore: meta-copy — 가상 예시 화면임을 푸터에 명시(conventions-work.md 사실 정보 규칙) */
      footnote: '예시 화면 · 실제 정기배송 상품이나 결제 서비스가 아니며, 표시된 요금과 일정은 데모용 견본이에요.',
    },
    price: (n: number) => `${n.toLocaleString('ko-KR')}원`,
  },
  en: {
    brand: 'Seongsu Noodle House',
    navLabel: 'Main menu',
    nav: {
      subscriptions: 'Subscriptions',
      pricing: 'Pricing',
      faq: 'FAQ',
      cta: 'Try free pack',
    },
    hero: {
      title: 'Fresh Seongsu noodles, delivered every week',
      lead: 'Same-morning hand-cut noodles and sealed broth arrive every Tuesday and Friday morning. Manage solo weekly boxes or Seongsu office catering from one schedule.',
      primaryCta: 'Start subscription',
      secondaryCta: 'View catering',
      note: 'Free changes until 6 PM the day before · No cancellation fee',
      visualLabel: 'Sample Seongsu Noodle House delivery planner screen with sidebar navigation, weekly summary tiles, and ten delivery schedule rows',
      winTitle: 'Seongsu Delivery Planner · Dec W1',
      winBadge: 'Tue & Fri Dawn',
      sideNav: ['This week', 'Meal rotation', 'Catering runs', 'Broth pairings', 'Addresses'],
      stats: [
        { label: 'Active drops', value: '10 orders' },
        { label: 'Top pair', value: 'Anchovy · Perilla' },
        { label: 'Cutoff', value: 'Mon 18:00' },
      ],
      tableHead: ['Recipient · Area', 'Meal pack', 'Window', 'Status'],
      mobileTitle: 'This week · Dec W1',
      mobileBadge: 'Tue & Fri Dawn',
    },
    feature1: {
      eyebrow: 'Noodles & broth',
      title: 'Pick your weekly bowls and skip busy weeks in one tap',
      description: 'Pair anchovy, clam, or perilla broth with thin wheat, knife-cut, or buckwheat noodles for each delivery day. Edit anytime until 6 PM the day before dispatch.',
      points: [
        'Fresh morning-pulled noodles packed separately from vacuum-sealed broth',
        'Single-serving portions cook in 4 minutes with zero leftover waste',
        'Pause or skip travel weeks directly on the weekly calendar',
      ],
      visualLabel: 'Sample weekly meal rotation card showing Tuesday banquet noodles, Friday perilla noodles, and a skipped travel week',
      panelTitle: 'December rotation',
      panelSub: 'Lock 18:00 day prior',
      days: [
        { day: 'Dec 01 (Tue)', dish: 'Banquet noodles ×2 · Anchovy broth', state: 'Confirmed', tone: 'success' as Tone },
        { day: 'Dec 04 (Fri)', dish: 'Perilla knife-cut ×2 · Perilla broth', state: 'Editable', tone: 'accent' as Tone },
        { day: 'Dec 08 (Tue)', dish: 'Spicy mixed ×2 · House chili paste', state: 'Confirmed', tone: 'success' as Tone },
        { day: 'Dec 11 (Fri)', dish: 'Out of town · Week paused', state: 'Skipped', tone: 'muted' as Tone },
      ],
    },
    feature2: {
      eyebrow: 'Office & catering',
      title: 'Hot-packed team lunches up to 120 bowls, right on schedule',
      description: 'Enter headcount for team lunches or workshops and we portion noodles, broth, toppings, and bowls cleanly. Supports multi-floor drop-offs and one monthly invoice.',
      points: [
        'Insulated carriers keep broth above 70°C until serving time',
        'Separate labels for plant-based broth and buckwheat options',
        'Split drop-offs by floor with consolidated monthly tax invoices',
      ],
      visualLabel: 'Sample catering dispatch card showing 24-bowl and 18-bowl office deliveries, 74°C carrier temperature, and monthly invoice summary',
      panelTitle: 'Office dispatch queue',
      panelSub: 'Insulated at 74°C',
      batches: [
        { office: 'Seongsu Design Lab · 3F', count: '24 bowls · Clam knife-cut', eta: '11:30 ETA', tone: 'success' as Tone },
        { office: 'Yeonmujang Workshop · 1F', count: '12 bowls · Spicy + 2 vegan', eta: '11:45 ETA', tone: 'accent' as Tone },
        { office: 'Ttukseom Brewery · Lounge', count: '18 bowls · Banquet + Dumplings', eta: '11:50 ETA', tone: 'success' as Tone },
      ],
      invoiceLabel: 'Monthly billing',
      invoiceValue: 'Auto-grouped tax invoice',
    },
    pricing: {
      title: 'Three plans sized for every table',
      description: 'Start flexibly month-to-month or switch to annual billing to save on every weekly box.',
      billingGroup: 'Billing cycle',
      monthlyLabel: 'Monthly',
      annualLabel: 'Annual',
      unitMonth: '/ mo',
      unitTrial: '/ first pack',
      customPrice: 'Custom quote',
      savings: (percent: number) => `Save ${percent}%`,
      featuredBadge: 'Popular',
      selectedLabel: 'Selected plan',
      plans: [
        {
          id: 'trial',
          name: 'First Taste Trial',
          description: 'A one-time solo sampler of fresh Seongsu noodles and broth before you subscribe.',
          monthly: 0,
          annual: 0,
          unit: '/ first pack (shipping extra)',
          features: ['1 banquet + 1 spicy mixed serving', 'Sealed anchovy broth & chili sauce', 'No automatic paid renewal'],
          cta: 'Try for ₩0',
        },
        {
          id: 'regular',
          name: 'Weekly Home Box',
          description: 'Two servings of fresh noodles, broth, and toppings delivered every week at dawn.',
          monthly: 24000,
          annual: 19200,
          unit: '/ mo',
          featured: true,
          features: ['Custom 2-serving noodles & broth weekly', 'Free Tue & Fri dawn delivery', 'Unlimited skips with one tap', 'Early access to seasonal perilla & buckwheat'],
          cta: 'Choose weekly box',
        },
        {
          id: 'catering',
          name: 'Office & Catering',
          description: 'Built for 20+ bowl team lunches, recurring office meals, and weekend events.',
          monthly: null,
          features: ['20–120 bowls hot-packed on schedule', 'Multi-floor delivery splitting', 'Separate vegan & buckwheat packs', 'Consolidated monthly tax invoice'],
          cta: 'Request quote',
        },
      ],
    },
    faq: {
      title: 'Frequently asked questions',
      description: 'Details on shelf life, schedule cutoff times, and catering lead times.',
      items: [
        {
          id: 'storage',
          question: 'How long do the fresh noodles and broth keep?',
          answer: 'Refrigerated at 0–4°C, fresh noodles stay springy for 4 days and vacuum-sealed broth lasts 7 days. For longer storage, freeze only the noodles and boil 1 minute longer straight from frozen.',
          defaultOpen: true,
        },
        {
          id: 'schedule',
          question: 'Can I change my delivery day or dishes mid-week?',
          answer: 'Yes. Swap dishes, switch between Tuesday and Friday drops, or skip any week without fees before 6 PM the day before dispatch.',
        },
        {
          id: 'catering',
          question: 'How far ahead should we book catering orders?',
          answer: 'Please submit 20–50 bowl orders at least 2 business days ahead, and 50+ bowls or weekend events 5 business days ahead so we can reserve insulated carriers.',
        },
      ],
    },
    cta: {
      title: 'Bring Seongsu Noodle House to your table this Friday',
      description: 'Start with a zero-commitment tasting pack or pick your weekly delivery schedule right away.',
      primary: 'Start subscription',
      secondary: 'Inquire catering',
    },
    footer: {
      description: '42 Yeonmujang-gil, Seongdong-gu · Daily hand-cut noodles and broth for homes and teams.',
      navLabel: 'Footer links',
      columns: [
        {
          title: 'Service',
          links: [
            { label: 'Weekly boxes', href: '#/screen-kit' },
            { label: 'Office catering', href: '#/screen-kit' },
            { label: 'Storage guide', href: '#/screen-kit' },
          ],
        },
        {
          title: 'Support',
          links: [
            { label: 'FAQ', href: '#/screen-kit' },
            { label: 'Delivery zones', href: '#/screen-kit' },
            { label: 'Tax invoices', href: '#/screen-kit' },
          ],
        },
        {
          title: 'Shop',
          links: [
            { label: 'Seongsu flagship', href: '#/screen-kit' },
            { label: 'Open 11:00–21:00', href: '#/screen-kit' },
            { label: 'Terms of service', href: '#/screen-kit' },
          ],
        },
      ],
      footnote: 'Sample screen · Not a live subscription or payment service; shown prices and schedules are sample data for this demo.',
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
        <span className="skd-land-badge" data-tone="accent">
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
                <span className="skd-land-win-slot">{row.slot[at]}</span>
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
        <span className="skd-land-badge" data-tone="accent">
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
              <span className="skd-land-win-slot">{row.slot[at]}</span>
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
        <span className="skd-land-badge" data-tone="accent">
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
            <Icon name="utensils" size={18} />
            <span>{t.brand}</span>
          </>
        }
        brandHref="#/screen-kit"
        navLabel={t.navLabel}
        links={[
          { label: t.nav.subscriptions, href: '#/screen-kit', current: true },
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
