import { Fragment, useState, type ComponentType, type CSSProperties, type FormEvent } from 'react'
import { Field, FieldGroup, PageHead, SummaryPanel } from '@skills/screen-kit/assets/ScreenKit'
import { inSlotRange, pickSlotRange, slotRangeTime, timeSlots, type SlotRange } from '@skills/screen-kit/assets/slotRange'
import '@skills/layout-principles/assets/content-art.css'
import '@skills/layout-principles/assets/tone-presets.css'
import { TONE_PRESETS, type TonePresetId } from '@skills/layout-principles/assets/tonePresets'
import { defineCopy, useDemoLang } from '../../demoLang'
import { HomeScreen } from './HomeScreen'
import { OrdersScreen } from './OrdersScreen'
import { CartScreen } from './CartScreen'
import { BookingsScreen } from './BookingsScreen'
import { LedgerScreen } from './LedgerScreen'
import { DetailScreen } from './DetailScreen'
import { SettingsScreen } from './SettingsScreen'
import { DashboardScreen } from './DashboardScreen'
import { SalesScreen } from './SalesScreen'
import { MembersScreen } from './MembersScreen'
import { CustomersScreen } from './CustomersScreen'
import { TasksScreen } from './TasksScreen'
import { JobsScreen } from './JobsScreen'
import { LearnScreen } from './LearnScreen'
import { CourseScreen } from './CourseScreen'
import { CommunityScreen } from './CommunityScreen'
import { PostScreen } from './PostScreen'
import { LandingScreen } from './LandingScreen'
import { StoreScreen } from './StoreScreen'
import { DishScreen } from './DishScreen'
import { RoomScreen } from './RoomScreen'
import { BookedScreen } from './BookedScreen'
import { SubscribeScreen } from './SubscribeScreen'
import { SiteCartProvider, type SiteFrame } from './siteShell'
import type { SiteScreenId } from './siteData'
import { ServiceShapeControl, useServiceShape } from './ServiceShape'
import './screen-kit-demo.css'

/* ---------------- 데이터 — 언어와 무관한 값(사진·가격·분류·칸 번호)은 밖에, 보이는 문구는 COPY 두 벌에 ---------------- */

type RoomId = 'window' | 'inner' | 'attic'
const ROOMS: { id: RoomId; seats: number; hourly: number; tone: 'sand' | 'sage' | 'sky' }[] = [
  { id: 'window', seats: 4, hourly: 10000, tone: 'sand' },
  { id: 'inner', seats: 8, hourly: 20000, tone: 'sage' },
  { id: 'attic', seats: 12, hourly: 30000, tone: 'sky' },
]

/** 고를 수 있는 7일 — 견본 날짜를 한곳에 둔다(화요일은 쉬는 날) */
const DAYS = [
  { month: 11, date: 27, week: 5 },
  { month: 11, date: 28, week: 6 },
  { month: 11, date: 29, week: 0 },
  { month: 11, date: 30, week: 1 },
  { month: 12, date: 1, week: 2, closed: true },
  { month: 12, date: 2, week: 3 },
  { month: 12, date: 3, week: 4 },
]

/** 시간 칸은 11:00~21:00 한 줄이고, 점심·저녁은 보이는 묶음일 뿐이라 구간이 두 묶음에 걸칠 수 있다 */
const SLOTS = timeSlots({ from: '11:00', to: '21:00' })
const BANDS = [
  { id: 'lunch', from: 0, to: 8 },
  { id: 'dinner', from: 8, to: SLOTS.length },
] as const
const BOOKED = new Set([2, 3, 14, 15]) // 12:00·12:30·18:00·18:30
const MAX_SLOTS = 6 // 3시간까지

const COPY = defineCopy({
  ko: {
    controlsLabel: '보기 옵션',
    toneLabel: '비주얼 톤',
    toneRecommended: '화면별 추천 톤',
    themeLabel: '화면 밝기',
    themeLight: '라이트',
    themeDark: '다크',
    webTitle: '소비자용 웹',
    webNote: '한 가게의 다섯 화면이 이어집니다. 메뉴 줄과 버튼으로 화면을 오가고, 담은 것은 모든 화면의 장바구니에 함께 쌓입니다. 넓은 틀은 1440까지 넓어집니다.',
    webWidths: { store: '가게 홈(웹) 틀', dish: '메뉴 상세(웹) 틀', room: '별실 예약(웹) 틀', booked: '예약 완료(웹) 틀', subscribe: '생면 정기배송(웹) 틀' },
    webCaptions: {
      store: '가게 홈(웹) — "삶는 시간" 하나로 이은 쪽. 그릇이 큰 "3분"을 걸치는 첫 화면 · 사진의 높이가 삶는 시간인 메뉴판 · 받는 시각에서 거꾸로 센 시간표 · 세트 이름 두 줄 · 지도 위의 큰 주소 · 면을 건지는 장면 · 가게 이름이 폭을 채우는 바닥글',
      dish: '메뉴 상세(웹) — 사진 묶음(휴대폰은 옆으로 넘기기) · 따라오는 구매 열(고른 칸은 진한 테두리, 합계는 버튼 안) · 재료와 보관 두 열 · 왼쪽 끝까지 붙은 사진',
      room: '별실 예약(웹) — 사진 묶음 · 방 고르기 · 달력과 시간 칸 · 따라오는 예약 내용. 휴대폰은 날짜 띠와 아래 고정 바',
      booked: '예약 완료(웹) — 언제 만나는지가 제목 · 예약 내용 · 차린 식탁 사진 · 오시는 길 지도',
      subscribe: '생면 정기배송(웹) — 면을 뽑는 손 위의 "집에서도 3분" · 고르면 사진이 바뀌는 상자 구성 · 0:00에서 3:00까지 삶는 법 · 신청하는 요일을 고르면 도착하는 새벽 · 신청 칸 · 접는 질문 · 집 식탁에서 닫는 장면',
    },
    appTitle: '앱과 업무 도구',
    homeWidth: '홈·메뉴 목록 틀',
    ordersWidth: '주문 내역 틀',
    cartWidth: '장바구니 틀',
    bookingsWidth: '내 예약 틀',
    ledgerWidth: '이번 달 장부 틀',
    formWidth: '예약 폼 틀',
    detailWidth: '메뉴 상세 틀',
    settingsWidth: '설정 틀',
    dashboardWidth: '매출 대시보드 틀',
    salesWidth: '판매 현황(웹) 틀',
    membersWidth: '직원 계정 틀',
    customersWidth: '고객 관리 틀',
    tasksWidth: '내 작업 틀',
    jobsWidth: '채용 공고 틀',
    learnWidth: '학습 홈 틀',
    courseWidth: '코스 상세 틀',
    communityWidth: '커뮤니티 목록 틀',
    postWidth: '글 상세 틀',
    landingWidth: '랜딩(서비스 소개) 틀',
    widths: { phone: '휴대폰 390', wide: '넓게' },
    note: '스물네 화면 모두 이 패턴의 CSS만으로 그렸습니다(스위치는 switch, 수량은 quantity-stepper, 하단 탭 바는 bottom-nav 패턴). 같은 종류의 실제 앱 화면과 나란히 재서 고친 꼴입니다 — 글자는 400이 바탕이고 제목·금액·주 버튼·고른 것만 600입니다. 묶음은 띄운 카드가 아니라 폭 가득한 흰 구역을 8px 회색 띠로 가르고, 하위 화면은 뒤로 + 가운데 제목의 상단 바를 씁니다. 강조색은 맑은 파랑이고, 음식 사진이 색을 채우는 화면(소비자용 웹 다섯, 앱의 홈·메뉴 상세)만 거의 검정입니다. 분류 줄의 칸은 그 분류에서 가장 많이 팔린 메뉴의 사진이고, 사진이 없는 음료 칸만 회색 원 + 선 아이콘입니다. 목록에서 사진이 없는 메뉴(김치만두·유자차)는 회색 칸 + 선 아이콘입니다 — 격자인지 행 목록인지는 가게 전체 메뉴로 한 번 정해, 만두·음료를 골라도 격자 그대로입니다. 업무 도구 화면(판매 현황·직원 계정·고객 관리·내 작업·채용 공고)은 밀도·정렬·글자 위계로 가르고, 빨강은 손봐야 할 한 자리에만 씁니다. 틀 폭을 바꾸면 격자 열·입력칸·표가 창이 아니라 틀의 폭을 따라 바뀝니다(컨테이너 쿼리). 네 화면(학습 홈·코스 상세·커뮤니티 목록·글 상세)은 학습·커뮤니티 부품입니다 — 강조색으로 채우는 덩어리는 이어서 하기 카드 하나, 연속 기록 불꽃은 동 보상 색, 아바타는 받은 사진이 없어 회색 원 + 사람 선 아이콘, 빨강은 내가 누른 공감에만 씁니다. 마지막 화면(랜딩)은 서비스 소개 페이지 부품입니다.',
    homeCaption: '홈·메뉴 목록 — 앱 머리 · 검색칸 · 사진 분류 줄 · 목록 머리(개수와 글자 정렬) · 모서리 6 사진 상품 칸(순위 표, 담은 메뉴는 수량 알약, 특징은 회색 한 줄) · 주문 바 · 하단 탭 바',
    ordersCaption: '주문 내역 — 칩 줄 · 폭 가득한 흰 구역 + 8px 회색 띠 · 상태 글자 · 진행 단계 막대 · 사진 줄 · 상태 칩 · 작은 윤곽선 버튼',
    cartCaption: '장바구니 — 상단 바(뒤로 + 가운데 제목) · 가게 줄 · 구역 띠 · 담은 메뉴 행(옵션 변경, 수량, 빼기) · 합계 · 하단 주문 바(담은 수 + 결제할 금액)',
    bookingsCaption: '내 예약 — 상단 바 · 두 칸 탭 · 폭 가득한 흰 구역 · 날짜 칸(월·일) · 날짜와 시간이 앞줄 · 윤곽선 버튼 두 개(시간 변경만 강조색)',
    ledgerCaption: '이번 달 장부 — 월 이동 · 쓴 돈 큰 숫자 · 예산 막대 · 번 돈 회색 상자 · 답이 되는 제목 · 분류별 한 줄 막대 · 분류 행(넘은 것만 빨강) · 날짜로 묶은 최근 내역',
    formCaption: '예약 폼 — 사진 카드 · 날짜 띠 · 시간 칸 · 입력칸 묶음 · 요약 패널',
    detailCaption: '메뉴 상세 — 사진 머리 · 이름 묶음 · 옵션 구역 · 하나 고르는 칸 · 체크 행 · 수량 줄 · 하단 고정 바',
    settingsCaption: '설정 — 상단 바(뒤로 + 가운데 제목) · 프로필 줄 · 묶음마다 폭 가득한 흰 구역 + 8px 회색 띠(스위치·현재 값, 행 사이 선 없음) · 글자 링크',
    dashboardCaption: '매출 대시보드 — 앱 머리 · 기간 칩 · 답 머리 · 목표 막대 · 회색 상자 하나를 나눈 지표 넷 · 막대 줄(값은 가장 높은 막대와 지금만) · 순위 목록 · 상자 없는 표',
    salesCaption: '판매 현황(웹) — 옆 메뉴 · 비교 기준은 제목 줄에 한 번 · 지표 네 칸 한 줄 · 지난주와 견주는 막대 그래프(끝나지 않은 오늘은 옅게) · 최근 주문 표',
    membersCaption: '직원 계정 — 옆 메뉴 · 제목 + 인원수 · 초대 버튼 하나 · 폭을 정한 표(이름만 500, 초대된 사람만 칩). 휴대폰 틀이면 두 줄 행',
    customersCaption: '고객 관리 — 옆 메뉴 · 상태 탭(개수) · 도구 줄 · 데이터 표(체크·두 줄 이름·정렬 머리·예외만 표시하는 상태·행 메뉴) · 일괄 처리 줄 · 옆 패널 · 쪽 넘김. 이름을 누르면 옆 패널, 체크하면 머리 줄이 일괄 처리 줄로',
    tasksCaption: '내 작업 — 프로젝트 탭 · 묶음 머리(접기·개수·더하기) · 작업 행(완료 원 · 이름 글자 · 우선순위 글자 · N일 지남 · 윤곽선 상태 선택, 숫자 키 1~4)',
    jobsCaption: '채용 공고 — 거르기 옆 칸(조건마다 개수·접기) · 고른 조건 칩 · 정렬 글자 · 마감 칸이 닻인 공고 행(D-3 이하 빨강) · 쪽 넘김',
    learnCaption: '학습 홈(국수 요리 교실) — 머리의 연속 기록 불꽃(동 채움) · 오늘 목표 링 · 강조색으로 채운 이어서 하기(칸 막대, 받은 표지) · 요일 줄 · 강의 진도 행(표지는 받은 코스만) · 복습 칩 · 최근 7일 막대 + 목표선. 넓게 두면 본문 | 360 두 열',
    courseCaption: '코스 상세 — 진도 줄 · 단원 묶음(번호 칸, 접고 펴기) · 레슨 행(완료·지금·남음·잠김) · 하단 고정 "레슨 3 이어서 하기"',
    communityCaption: '커뮤니티 목록(망원동 이웃) — 분류 칩 · 상자 없는 인기 글 순위 · 글 행(분류 글자, 사진이 있는 글만 72 썸네일 + "+2", 회색 반응 수) · 떠 있는 글쓰기',
    postCaption: '글 상세 — 작성자 줄(사진이 없어 회색 원 + 사람 선 아이콘) · 사진 줄("1/3", 화살표 키) · 반응 막대(내가 누른 공감만 빨강) · 댓글과 답글(글쓴이 칩) · 댓글 입력 바(끝에서 제자리 — 반응 막대를 가리지 않는다)',
    landingCaption: '랜딩(소프트웨어 소개 · 가게가 쓰는 주문·배송 관리 프로그램) — 상단 내비 · 히어로(제품 화면 프리뷰 + 모바일 한 열 요약) · 기능 교차 구역 · 요금제(월간/연간 토글 · 절약률 · 추천 1개 테두리) · 자주 묻는 질문 · 마지막 행동 띠 · 푸터(예시 안내)',
    shop: '성수 국수집',
    price: (n: number) => `${n.toLocaleString('ko-KR')}원`,
    site: { home: '메뉴', booking: '단체 예약', map: '오시는 길' },
    siteLabel: '예약 사이트 주 메뉴',
    formTitle: '별실 예약',
    formSub: '오늘부터 7일 안에서 30분 단위로, 3시간까지 예약할 수 있어요.',
    roomTitle: '별실',
    rooms: { window: '창가방', inner: '안쪽방', attic: '다락방' },
    roomMeta: (seats: number, hourly: string) => `${seats}인 · 시간당 ${hourly}`,
    picked: '선택됨',
    dayTitle: '날짜',
    dayHint: '11월 27일 ~ 12월 3일 · 화요일은 쉬어요',
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    today: '오늘',
    daySr: (closed: boolean) => `일${closed ? ', 쉬는 날' : ''}`,
    timeTitle: '시간',
    timeHint: '시작 칸과 끝 칸을 차례로 눌러 주세요 · 줄 그은 시간은 예약됐어요',
    bands: { lunch: '점심', dinner: '저녁' },
    booked: (slot: string) => `${slot} 예약됨`,
    whoTitle: '예약자',
    name: '이름',
    namePlaceholder: '김국수',
    phone: '연락처',
    phonePlaceholder: '010-0000-0000',
    phoneError: '010으로 시작하는 연락처를 적어 주세요',
    request: '요청 사항',
    requestHint: '아기 의자·생일 초처럼 준비할 것 (선택)',
    summaryTitle: '예약 요약',
    dayShort: (month: number, date: number, week: string) => `${month}월 ${date}일 (${week})`,
    emptyAnswer: '시간을 골라 주세요',
    roomSub: (room: string, seats: number) => `${room} · ${seats}인`,
    rows: { duration: '이용 시간', hourly: '시간당' },
    hours: (minutes: number) => (minutes % 60 === 0 ? `${minutes / 60}시간` : `${Math.floor(minutes / 60)}시간 30분`),
    totalLabel: '합계',
    submit: '예약하기',
    fine: '이용 1시간 전까지 무료로 취소할 수 있어요',
    done: (day: string, from: string) => `${day} ${from}로 예약을 보냈어요. 문자로 확정을 알려 드려요.`,
  },
  en: {
    controlsLabel: 'View options',
    toneLabel: 'Visual tone',
    toneRecommended: 'Recommended per screen',
    themeLabel: 'Appearance',
    themeLight: 'Light',
    themeDark: 'Dark',
    webTitle: 'Consumer website',
    webNote: 'Five connected screens of one shop. Move between them with the menu and the buttons; whatever you add shows up in the cart on every screen. The wide frame grows up to 1440.',
    webWidths: { store: 'Shop home (web) frame', dish: 'Dish detail (web) frame', room: 'Room booking (web) frame', booked: 'Booking confirmed (web) frame', subscribe: 'Noodle delivery (web) frame' },
    webCaptions: {
      store: 'Shop home (web): one idea, cooking time. A bowl reaching across a huge "3 min", a menu board where each photo is as tall as its cooking time, a timetable counted back from pickup, two sets by name, a large address on the map, noodles being lifted out, a footer filled by the shop name',
      dish: 'Dish detail (web): photo group (swipe on a phone), a buy column that follows along (a dark outline marks the choice, the total sits inside the button), ingredients and storage in two columns, a photo that runs to the left edge',
      room: 'Room booking (web): photo group, room picker, calendar and time slots, a booking summary that follows along. On a phone, a date strip and a sticky bottom bar',
      booked: 'Booking confirmed (web): the title says when you meet, booking details, a photo of the set table, a map with directions',
      subscribe: 'Noodle delivery (web): "3 minutes, at home" over hands pulling noodles, what is in the box with a photo that follows your pick, cooking from 0:00 to 3:00, a weekday picker that answers when it arrives, the order form, common questions, a closing scene at the table at home',
    },
    appTitle: 'Apps and work tools',
    homeWidth: 'Home and menu frame',
    ordersWidth: 'Orders frame',
    cartWidth: 'Cart frame',
    bookingsWidth: 'My bookings frame',
    ledgerWidth: 'Monthly books frame',
    formWidth: 'Booking form frame',
    detailWidth: 'Dish detail frame',
    settingsWidth: 'Settings frame',
    dashboardWidth: 'Sales dashboard frame',
    salesWidth: 'Sales overview (web) frame',
    membersWidth: 'Staff accounts frame',
    customersWidth: 'Customers frame',
    tasksWidth: 'My tasks frame',
    jobsWidth: 'Jobs frame',
    learnWidth: 'Learning home frame',
    courseWidth: 'Course detail frame',
    communityWidth: 'Community list frame',
    postWidth: 'Post detail frame',
    landingWidth: 'Landing page frame',
    widths: { phone: 'Phone 390', wide: 'Wide' },
    note: 'All twenty-four screens are drawn with this pattern’s CSS alone (the switch, the stepper and the tab bar come from the switch, quantity-stepper and bottom-nav patterns). The shape was corrected by measuring it side by side with real app screens of the same kind: text is 400 by default, and only titles, amounts, the main button and the selected item are 600. Groups are full-width white sections separated by 8px gray bands instead of floating cards, and sub-screens use a top bar with a back button and a centered title. The accent is a clear blue; only the screens where food photos carry the color (the five website screens and the app’s home and dish detail) stay near-black. Each category cell shows the photo of that category’s best-selling dish; only the drinks cell, which has no photo, is a gray circle with a line icon. In the grid, dishes without a photo (kimchi dumplings, yuja tea) get a gray box with a line icon; grid or row list is decided once from the whole menu, so picking dumplings or drinks keeps the grid. The work-tool screens (sales overview, staff accounts, customers, my tasks, jobs) separate things by density, alignment and type, and red appears only where something needs attention. Change the frame width and the grid columns, fields and table follow the frame, not the window (container queries). Four screens (learning home, course detail, community list, post detail) use the learning and community parts: the continue card is the only block filled with the accent, the streak flame uses the bronze reward color, avatars without a photo are a gray circle with a person icon, and red is only for your own like. The final screen is a landing page.',
    homeCaption: 'Home and menu: app bar, search field, photo category row, list head (count and text sort), product cells with 6px photo corners (rank mark, a quantity pill once added, traits as one gray line), order bar, tab bar',
    ordersCaption: 'Orders: chip row, full-width white sections with 8px gray bands, status text, progress steps, photo row, status chips, small outline buttons',
    cartCaption: 'Cart: top bar (back and centered title), shop line, section bands, item rows (change options, quantity, remove), totals, sticky order bar (count and amount due)',
    bookingsCaption: 'My bookings: top bar, two equal tabs, full-width white sections, date tile, date and time as the lead line, two outline buttons (only “Change time” in the accent)',
    ledgerCaption: 'Monthly books: month switcher, big spent amount, budget bar, gray income box, a heading that states the answer, one stacked bar, category rows (red only when over), recent entries grouped by day',
    formCaption: 'Booking form: photo cards, date strip, time slots, field group, summary panel',
    detailCaption: 'Dish detail: photo header, name block, option sections, single-choice cells, check rows, quantity row, bottom action bar',
    settingsCaption: 'Settings: top bar (back and centered title), profile row, one full-width white section per group with 8px gray bands (switches, current values, no row lines), text links',
    dashboardCaption: 'Sales dashboard: app bar, period chips, answer head, goal bar, four metrics in one gray box, bar row (values only on the highest and current bars), ranked list, boxless table',
    salesCaption: 'Sales overview (web): side nav, comparison basis stated once by the title, four metrics in one row, bar chart against last week (today is lighter because it is not over), recent orders table',
    membersCaption: 'Staff accounts: side nav, title with head count, one invite button, a table with a set width (only names at 500, only invited people get a chip). Two-line rows in the phone frame',
    customersCaption: 'Customers: side nav, status tabs with counts, toolbar, data table (checkboxes, two-line names, sortable headers, status shown only for exceptions, row menu), bulk bar, side panel, pagination. Click a name for the side panel; tick rows and the header turns into the bulk bar',
    tasksCaption: 'My tasks: project tabs, group heads (collapse, count, add), task rows (done circle, names as text, priority as text, days overdue, outlined status select with number keys 1–4)',
    jobsCaption: 'Jobs: filter rail (counts per option, collapsible), chosen filter chips, text sort, rows anchored by the deadline tile (red at three days or less), pagination',
    learnCaption: 'Learning home (noodle cooking class): streak flame in the app bar (bronze), today’s goal ring, a continue card filled with the accent (segment bar, supplied cover), weekday row, course progress rows (covers only where supplied), review chips, last-7-days bars with a goal line. Wide frame: main | 360 columns',
    courseCaption: 'Course detail: progress line, unit groups (number tile, collapsible), lesson rows (done, current, not started, locked), sticky “Continue lesson 3” bar',
    communityCaption: 'Community list (Mangwon Neighbors): category chips, boxless popular ranking, post rows (category as text, 72 thumbnail with “+2” only on posts with photos, gray reaction counts), floating write button',
    postCaption: 'Post detail: author line (no photo, so a gray circle with a person icon), photo strip (“1/3”, arrow keys), reaction bar (only your own like is red), comments and replies (author chip), comment bar (settles at the end, never covers the reaction bar)',
    landingCaption: 'Landing page (order and delivery software for shops): top nav, hero (product preview with mobile summary), alternating features, pricing (monthly/annual toggle, savings badge, one featured border), FAQ, CTA band, footer (sample notice)',
    shop: 'Seongsu Noodle House',
    price: (n: number) => `₩${n.toLocaleString('en-US')}`,
    site: { home: 'Menu', booking: 'Group booking', map: 'Directions' },
    siteLabel: 'Booking site main menu',
    formTitle: 'Book a private room',
    formSub: 'Book in 30-minute steps, up to 3 hours, within the next 7 days.',
    roomTitle: 'Room',
    rooms: { window: 'Window room', inner: 'Inner room', attic: 'Attic' },
    roomMeta: (seats: number, hourly: string) => `${seats} seats · ${hourly} per hour`,
    picked: 'Selected',
    dayTitle: 'Date',
    dayHint: 'Nov 27 – Dec 3 · Closed on Tuesdays',
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    today: 'Today',
    daySr: (closed: boolean) => (closed ? ', closed' : ''),
    timeTitle: 'Time',
    timeHint: 'Tap a start slot, then an end slot · Struck-through times are taken',
    bands: { lunch: 'Lunch', dinner: 'Dinner' },
    booked: (slot: string) => `${slot} taken`,
    whoTitle: 'Your details',
    name: 'Name',
    namePlaceholder: 'Alex Kim',
    phone: 'Phone',
    phonePlaceholder: '010-0000-0000',
    phoneError: 'Enter a phone number that starts with 010',
    request: 'Requests',
    requestHint: 'A high chair, birthday candles (optional)',
    summaryTitle: 'Booking summary',
    dayShort: (month: number, date: number, week: string) => `${week}, ${month === 11 ? 'Nov' : 'Dec'} ${date}`,
    emptyAnswer: 'Pick a time',
    roomSub: (room: string, seats: number) => `${room} · ${seats} seats`,
    rows: { duration: 'Duration', hourly: 'Per hour' },
    hours: (minutes: number) => (minutes % 60 === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h 30 min`),
    totalLabel: 'Total',
    submit: 'Book',
    fine: 'Cancel free of charge up to 1 hour before',
    done: (day: string, from: string) => `Booking sent for ${day} at ${from}. We’ll confirm by text.`,
  },
})

type FrameWidth = 'phone' | 'wide'

/* ---------------- 예약 폼 ---------------- */

const won = ({ amount, lang }: { amount: number; lang: 'ko' | 'en' }) => COPY[lang].price(amount)

const BookingForm = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [room, setRoom] = useState<RoomId>('window')
  const [day, setDay] = useState(0)
  const [range, setRange] = useState<SlotRange>({ start: 4, end: 7 })
  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState(false)
  const [done, setDone] = useState('')

  const picked = ROOMS.find((item) => item.id === room) ?? ROOMS[0]
  const pickedDay = DAYS[day]
  const time = slotRangeTime({ slots: SLOTS, range })
  const dayText = t.dayShort(pickedDay.month, pickedDay.date, t.weekdays[pickedDay.week])
  const total = time ? (time.minutes / 60) * picked.hourly : 0

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const invalid = !/^010-?\d{4}-?\d{4}$/.test(phone.trim())
    setPhoneError(invalid)
    setDone(invalid || !time ? '' : t.done(dayText, time.from))
  }

  return (
    <div className="kit-screen skd-site">
      <header className="skd-site-head">
        <div className="skd-site-inner">
          <span className="skd-logo">{t.shop}</span>
          <nav className="skd-site-nav" aria-label={t.siteLabel}>
            <a href="#/screen-kit">{t.site.home}</a>
            <a href="#/screen-kit" aria-current="page">
              {t.site.booking}
            </a>
            <a href="#/screen-kit">{t.site.map}</a>
          </nav>
        </div>
      </header>
      <form className="skd-site-inner" onSubmit={submit} noValidate>
        <PageHead title={t.formTitle} sub={t.formSub} level={2} className="skd-flush" />
        <div className="kit-split">
          <div>
            <section className="kit-section" aria-labelledby="skd-room">
              <div className="kit-section-head">
                <h3 id="skd-room" className="kit-section-title">
                  {t.roomTitle}
                </h3>
              </div>
              <fieldset className="kit-choices" aria-labelledby="skd-room">
                {ROOMS.map((item) => (
                  <label key={item.id} className="kit-choice">
                    <input className="kit-choice-input" type="radio" name="room" value={item.id} checked={room === item.id} onChange={() => setRoom(item.id)} />
                    <span className={`kit-frame art art--room art--${item.tone}`} style={{ '--kit-frame-ratio': '4 / 3' } as CSSProperties} aria-hidden="true" />
                    <span className="kit-choice-name">
                      {t.rooms[item.id]}
                      <span className="kit-choice-mark" aria-hidden="true">
                        {t.picked}
                      </span>
                    </span>
                    <span className="kit-choice-meta">{t.roomMeta(item.seats, won({ amount: item.hourly, lang }))}</span>
                  </label>
                ))}
              </fieldset>
            </section>

            <section className="kit-section" aria-labelledby="skd-day">
              <div className="kit-section-head">
                <h3 id="skd-day" className="kit-section-title">
                  {t.dayTitle}
                </h3>
                <p className="kit-section-hint">{t.dayHint}</p>
              </div>
              <ul className="kit-days" aria-labelledby="skd-day">
                {DAYS.map((item, index) => (
                  <li key={item.date}>
                    <button
                      type="button"
                      className="kit-day"
                      disabled={item.closed}
                      aria-pressed={item.closed ? undefined : day === index}
                      onClick={() => setDay(index)}
                    >
                      <span className="kit-day-week">{index === 0 ? t.today : t.weekdays[item.week]}</span>
                      <span className="kit-day-date">{item.date}</span>
                      <span className="kit-sr">{t.daySr(Boolean(item.closed))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="kit-section" aria-labelledby="skd-time">
              <div className="kit-section-head">
                <h3 id="skd-time" className="kit-section-title">
                  {t.timeTitle}
                </h3>
                <p className="kit-section-hint">{t.timeHint}</p>
              </div>
              {BANDS.map((band) => (
                <div key={band.id} className="kit-slot-band">
                  <p className="kit-slot-label" id={`skd-band-${band.id}`}>
                    {t.bands[band.id]}
                  </p>
                  <ul className="kit-slots" aria-labelledby={`skd-band-${band.id}`}>
                    {SLOTS.slice(band.from, band.to).map((slot, offset) => {
                      const index = band.from + offset
                      const booked = BOOKED.has(index)
                      return (
                        <li key={slot}>
                          <button
                            type="button"
                            className="kit-slot"
                            disabled={booked}
                            aria-label={booked ? t.booked(slot) : undefined}
                            aria-pressed={booked ? undefined : inSlotRange({ range, index })}
                            onClick={() => setRange(pickSlotRange({ range, index, blocked: BOOKED, maxLength: MAX_SLOTS }))}
                          >
                            {slot}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </section>

            <section className="kit-section" aria-labelledby="skd-who">
              <div className="kit-section-head">
                <h3 id="skd-who" className="kit-section-title">
                  {t.whoTitle}
                </h3>
              </div>
              <FieldGroup labelledBy="skd-who">
                <Field label={t.name} name="name" autoComplete="name" placeholder={t.namePlaceholder} />
                <Field
                  label={t.phone}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={t.phonePlaceholder}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  error={phoneError ? t.phoneError : undefined}
                />
                <Field label={t.request} name="request" placeholder={t.requestHint} multiline rows={2} />
              </FieldGroup>
            </section>
          </div>

          <SummaryPanel
            title={t.summaryTitle}
            answer={
              time && (
                <>
                  {dayText}
                  <br />
                  {time.from} – {time.to}
                </>
              )
            }
            placeholder={t.emptyAnswer}
            sub={t.roomSub(t.rooms[picked.id], picked.seats)}
            rows={
              time
                ? [
                    { label: t.rows.duration, value: t.hours(time.minutes) },
                    { label: t.rows.hourly, value: won({ amount: picked.hourly, lang }) },
                  ]
                : []
            }
            totalLabel={t.totalLabel}
            total={won({ amount: total, lang })}
            action={
              <button type="submit" className="kit-button" disabled={!time}>
                {t.submit}
              </button>
            }
            note={
              <span role="status" className="skd-status">
                {done || t.fine}
              </span>
            }
          />
        </div>
      </form>
    </div>
  )
}

/* ---------------- 데모 ---------------- */

type ToneMode = 'recommended' | TonePresetId
const PRESET_IDS: TonePresetId[] = ['clean-product', 'editorial-calm', 'crisp-commerce']

/** 화면 성격과 사진 유무에 맞춘 추천 톤 — 사진이 주인공인 소비자용 웹과 앱의 홈·상세만 거의 검정, 학습은 차분한 파랑, 나머지는 맑은 파랑 */
const RECOMMENDED_TONE = {
  store: 'crisp-commerce',
  dish: 'crisp-commerce',
  room: 'crisp-commerce',
  booked: 'crisp-commerce',
  subscribe: 'crisp-commerce',
  home: 'crisp-commerce',
  orders: 'clean-product',
  cart: 'clean-product',
  bookings: 'clean-product',
  ledger: 'clean-product',
  form: 'clean-product',
  detail: 'crisp-commerce',
  settings: 'clean-product',
  dashboard: 'clean-product',
  sales: 'clean-product',
  members: 'clean-product',
  customers: 'clean-product',
  tasks: 'clean-product',
  jobs: 'clean-product',
  learn: 'editorial-calm',
  course: 'editorial-calm',
  community: 'clean-product',
  post: 'clean-product',
  landing: 'clean-product',
} as const satisfies Record<string, TonePresetId>

/** 소비자용 웹 다섯 화면 — 화면 이름(id)은 siteShell이 주소를 옮길 때 찾는 data-screen이다 */
const WEB_SCREENS: { id: SiteScreenId; Screen: ComponentType<{ frame: SiteFrame }> }[] = [
  { id: 'store', Screen: StoreScreen },
  { id: 'dish', Screen: DishScreen },
  { id: 'room', Screen: RoomScreen },
  { id: 'booked', Screen: BookedScreen },
  { id: 'subscribe', Screen: SubscribeScreen },
]

export const ScreenKitDemo = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [toneMode, setToneMode] = useState<ToneMode>('recommended')
  const [surfaceTheme, setSurfaceTheme] = useState<'light' | 'dark'>('light')
  const shape = useServiceShape()
  const [webWidths, setWebWidths] = useState<Record<SiteScreenId, FrameWidth>>({ store: 'wide', dish: 'wide', room: 'wide', booked: 'wide', subscribe: 'wide' })
  const [homeWidth, setHomeWidth] = useState<FrameWidth>('phone')
  const [ordersWidth, setOrdersWidth] = useState<FrameWidth>('phone')
  const [cartWidth, setCartWidth] = useState<FrameWidth>('phone')
  const [bookingsWidth, setBookingsWidth] = useState<FrameWidth>('phone')
  const [ledgerWidth, setLedgerWidth] = useState<FrameWidth>('phone')
  const [formWidth, setFormWidth] = useState<FrameWidth>('wide')
  const [detailWidth, setDetailWidth] = useState<FrameWidth>('phone')
  const [settingsWidth, setSettingsWidth] = useState<FrameWidth>('phone')
  const [dashboardWidth, setDashboardWidth] = useState<FrameWidth>('phone')
  const [salesWidth, setSalesWidth] = useState<FrameWidth>('wide')
  const [membersWidth, setMembersWidth] = useState<FrameWidth>('wide')
  const [customersWidth, setCustomersWidth] = useState<FrameWidth>('wide')
  const [tasksWidth, setTasksWidth] = useState<FrameWidth>('wide')
  const [jobsWidth, setJobsWidth] = useState<FrameWidth>('wide')
  const [learnWidth, setLearnWidth] = useState<FrameWidth>('phone')
  const [courseWidth, setCourseWidth] = useState<FrameWidth>('phone')
  const [communityWidth, setCommunityWidth] = useState<FrameWidth>('phone')
  const [postWidth, setPostWidth] = useState<FrameWidth>('phone')
  const [landingWidth, setLandingWidth] = useState<FrameWidth>('wide')

  const toneFor = (screen: keyof typeof RECOMMENDED_TONE): TonePresetId =>
    toneMode === 'recommended' ? RECOMMENDED_TONE[screen] : toneMode

  const toneTag = (screen: keyof typeof RECOMMENDED_TONE) => {
    const id = toneFor(screen)
    return <span className="skd-tone-tag">{TONE_PRESETS[id].label[lang]}</span>
  }

  const widthControl = ({ legend, name, value, onChange }: { legend: string; name: string; value: FrameWidth; onChange: (next: FrameWidth) => void }) => (
    <fieldset>
      <legend>{legend}</legend>
      {(['phone', 'wide'] as const).map((option) => (
        <label key={option}>
          <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
          {t.widths[option]}
        </label>
      ))}
    </fieldset>
  )

  return (
    <div className="playground">
      <section className="controls" aria-label={t.controlsLabel}>
        <div className="skd-tone-bar" role="group" aria-label={t.toneLabel}>
          <span className="skd-tone-label">{t.toneLabel}</span>
          <button
            type="button"
            className="skd-tone-btn"
            aria-pressed={toneMode === 'recommended'}
            onClick={() => setToneMode('recommended')}
          >
            {t.toneRecommended}
          </button>
          {PRESET_IDS.map((id) => {
            const swatch = surfaceTheme === 'dark' ? TONE_PRESETS[id].darkTokens['--color-accent'] : TONE_PRESETS[id].tokens['--color-accent']
            return (
              <button
                key={id}
                type="button"
                className="skd-tone-btn"
                aria-pressed={toneMode === id}
                onClick={() => setToneMode(id)}
              >
                <span className="skd-tone-dot" style={{ background: swatch }} aria-hidden="true" />
                {TONE_PRESETS[id].label[lang]}
              </button>
            )
          })}
          <span className="skd-tone-divider" aria-hidden="true" />
          <span className="skd-tone-label">{t.themeLabel}</span>
          <button type="button" className="skd-tone-btn" aria-pressed={surfaceTheme === 'light'} onClick={() => setSurfaceTheme('light')}>
            {t.themeLight}
          </button>
          <button type="button" className="skd-tone-btn" aria-pressed={surfaceTheme === 'dark'} onClick={() => setSurfaceTheme('dark')}>
            {t.themeDark}
          </button>
        </div>
        <ServiceShapeControl service={shape.service} setService={shape.setService} identity={shape.identity} />

        {WEB_SCREENS.map(({ id }) => (
          <Fragment key={id}>
            {widthControl({ legend: t.webWidths[id], name: `skd-${id}-width`, value: webWidths[id], onChange: (next) => setWebWidths((now) => ({ ...now, [id]: next })) })}
          </Fragment>
        ))}
        {widthControl({ legend: t.homeWidth, name: 'skd-home-width', value: homeWidth, onChange: setHomeWidth })}
        {widthControl({ legend: t.ordersWidth, name: 'skd-orders-width', value: ordersWidth, onChange: setOrdersWidth })}
        {widthControl({ legend: t.cartWidth, name: 'skd-cart-width', value: cartWidth, onChange: setCartWidth })}
        {widthControl({ legend: t.bookingsWidth, name: 'skd-bookings-width', value: bookingsWidth, onChange: setBookingsWidth })}
        {widthControl({ legend: t.ledgerWidth, name: 'skd-ledger-width', value: ledgerWidth, onChange: setLedgerWidth })}
        {widthControl({ legend: t.formWidth, name: 'skd-form-width', value: formWidth, onChange: setFormWidth })}
        {widthControl({ legend: t.detailWidth, name: 'skd-detail-width', value: detailWidth, onChange: setDetailWidth })}
        {widthControl({ legend: t.settingsWidth, name: 'skd-settings-width', value: settingsWidth, onChange: setSettingsWidth })}
        {widthControl({ legend: t.dashboardWidth, name: 'skd-dashboard-width', value: dashboardWidth, onChange: setDashboardWidth })}
        {widthControl({ legend: t.salesWidth, name: 'skd-sales-width', value: salesWidth, onChange: setSalesWidth })}
        {widthControl({ legend: t.membersWidth, name: 'skd-members-width', value: membersWidth, onChange: setMembersWidth })}
        {widthControl({ legend: t.customersWidth, name: 'skd-customers-width', value: customersWidth, onChange: setCustomersWidth })}
        {widthControl({ legend: t.tasksWidth, name: 'skd-tasks-width', value: tasksWidth, onChange: setTasksWidth })}
        {widthControl({ legend: t.jobsWidth, name: 'skd-jobs-width', value: jobsWidth, onChange: setJobsWidth })}
        {widthControl({ legend: t.learnWidth, name: 'skd-learn-width', value: learnWidth, onChange: setLearnWidth })}
        {widthControl({ legend: t.courseWidth, name: 'skd-course-width', value: courseWidth, onChange: setCourseWidth })}
        {widthControl({ legend: t.communityWidth, name: 'skd-community-width', value: communityWidth, onChange: setCommunityWidth })}
        {widthControl({ legend: t.postWidth, name: 'skd-post-width', value: postWidth, onChange: setPostWidth })}
        {widthControl({ legend: t.landingWidth, name: 'skd-landing-width', value: landingWidth, onChange: setLandingWidth })}
        <p className="controls-note">{t.note}</p>
      </section>

      <div className="skd-frames" data-theme={surfaceTheme === 'dark' ? 'dark' : undefined} {...shape.frameProps}>
      <SiteCartProvider>
        <section className="skd-group" aria-labelledby="skd-web-title">
          <div className="skd-group-head">
            <h2 id="skd-web-title">{t.webTitle}</h2>
            <p>{t.webNote}</p>
          </div>
          {WEB_SCREENS.map(({ id, Screen }) => (
            <figure key={id} className="skd-figure">
              <figcaption>
                {t.webCaptions[id]}
                {toneTag(id)}
              </figcaption>
              <div className="skd-frame" data-width={webWidths[id]} data-site="" data-screen={id} data-suta-tone={toneFor(id)}>
                <Screen frame={webWidths[id]} />
              </div>
            </figure>
          ))}
        </section>
      </SiteCartProvider>

      <div className="skd-group-head">
        <h2>{t.appTitle}</h2>
      </div>
      <figure className="skd-figure">
        <figcaption>
          {t.homeCaption}
          {toneTag('home')}
        </figcaption>
        <div className="skd-frame" data-width={homeWidth} data-screen="home" data-suta-tone={toneFor('home')}>
          <HomeScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.ordersCaption}
          {toneTag('orders')}
        </figcaption>
        <div className="skd-frame" data-width={ordersWidth} data-screen="orders" data-suta-tone={toneFor('orders')}>
          <OrdersScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.cartCaption}
          {toneTag('cart')}
        </figcaption>
        <div className="skd-frame" data-width={cartWidth} data-screen="cart" data-suta-tone={toneFor('cart')}>
          <CartScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.bookingsCaption}
          {toneTag('bookings')}
        </figcaption>
        <div className="skd-frame" data-width={bookingsWidth} data-screen="bookings" data-suta-tone={toneFor('bookings')}>
          <BookingsScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.ledgerCaption}
          {toneTag('ledger')}
        </figcaption>
        <div className="skd-frame" data-width={ledgerWidth} data-screen="ledger" data-suta-tone={toneFor('ledger')}>
          <LedgerScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.formCaption}
          {toneTag('form')}
        </figcaption>
        <div className="skd-frame" data-width={formWidth} data-screen="form" data-suta-tone={toneFor('form')}>
          <BookingForm />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.detailCaption}
          {toneTag('detail')}
        </figcaption>
        <div className="skd-frame" data-width={detailWidth} data-screen="detail" data-suta-tone={toneFor('detail')}>
          <DetailScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.settingsCaption}
          {toneTag('settings')}
        </figcaption>
        <div className="skd-frame" data-width={settingsWidth} data-screen="settings" data-suta-tone={toneFor('settings')}>
          <SettingsScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.dashboardCaption}
          {toneTag('dashboard')}
        </figcaption>
        <div className="skd-frame" data-width={dashboardWidth} data-screen="dashboard" data-suta-tone={toneFor('dashboard')}>
          <DashboardScreen frame={dashboardWidth} />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.salesCaption}
          {toneTag('sales')}
        </figcaption>
        <div className="skd-frame" data-width={salesWidth} data-desk="" data-screen="sales" data-suta-tone={toneFor('sales')}>
          <SalesScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.membersCaption}
          {toneTag('members')}
        </figcaption>
        <div className="skd-frame" data-width={membersWidth} data-desk="" data-screen="members" data-suta-tone={toneFor('members')}>
          <MembersScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.customersCaption}
          {toneTag('customers')}
        </figcaption>
        <div className="skd-frame" data-width={customersWidth} data-desk="" data-screen="customers" data-suta-tone={toneFor('customers')}>
          <CustomersScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.tasksCaption}
          {toneTag('tasks')}
        </figcaption>
        <div className="skd-frame" data-width={tasksWidth} data-desk="" data-screen="tasks" data-suta-tone={toneFor('tasks')}>
          <TasksScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.jobsCaption}
          {toneTag('jobs')}
        </figcaption>
        <div className="skd-frame" data-width={jobsWidth} data-desk="" data-screen="jobs" data-suta-tone={toneFor('jobs')}>
          <JobsScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.learnCaption}
          {toneTag('learn')}
        </figcaption>
        <div className="skd-frame" data-width={learnWidth} data-learn="" data-screen="learn" data-suta-tone={toneFor('learn')}>
          <LearnScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.courseCaption}
          {toneTag('course')}
        </figcaption>
        <div className="skd-frame" data-width={courseWidth} data-screen="course" data-suta-tone={toneFor('course')}>
          <CourseScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.communityCaption}
          {toneTag('community')}
        </figcaption>
        <div className="skd-frame" data-width={communityWidth} data-screen="community" data-suta-tone={toneFor('community')}>
          <CommunityScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.postCaption}
          {toneTag('post')}
        </figcaption>
        <div className="skd-frame" data-width={postWidth} data-screen="post" data-suta-tone={toneFor('post')}>
          <PostScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.landingCaption}
          {toneTag('landing')}
        </figcaption>
        <div className="skd-frame" data-width={landingWidth} data-landing="" data-screen="landing" data-suta-tone={toneFor('landing')}>
          <LandingScreen />
        </div>
      </figure>
      </div>
    </div>
  )
}
