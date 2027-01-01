import { Fragment, useState, type ComponentType, type CSSProperties, type FormEvent, type ReactNode } from 'react'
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
import { KitchenScreen } from './KitchenScreen'
import { RoomsScreen } from './RoomsScreen'
import { MembersScreen } from './MembersScreen'
import { CustomersScreen } from './CustomersScreen'
import { TasksScreen } from './TasksScreen'
import { JobsScreen } from './JobsScreen'
import { LearnScreen } from './LearnScreen'
import { CourseScreen } from './CourseScreen'
import { ChatScreen } from './ChatScreen'
import { GateScreen } from './GateScreen'
import { PayScreen } from './PayScreen'
import { PlansScreen } from './PlansScreen'
import { BenchScreen } from './BenchScreen'
import { EventScreen } from './EventScreen'
import { StudioScreen } from './StudioScreen'
import { MOMENTS, type Moment } from './tableEvent'
import { MillProvider, type MillScreenId } from './millShop'
import { CommunityScreen } from './CommunityScreen'
import { PostScreen } from './PostScreen'
import { LandingScreen } from './LandingScreen'
import { StoreScreen } from './StoreScreen'
import { DishScreen } from './DishScreen'
import { RoomScreen } from './RoomScreen'
import { BookedScreen } from './BookedScreen'
import { SubscribeScreen } from './SubscribeScreen'
import { BowlScreen } from './BowlScreen'
import { JournalScreen } from './JournalScreen'
import { StoryScreen } from './StoryScreen'
import type { JournalScreenId } from './journalShell'
import { NoodleScreen } from './NoodleScreen'
import { NoodlesScreen } from './NoodlesScreen'
import { NoodleShopProvider, type NoodleScreenId } from './noodleShell'
import { WareShopProvider, type WareScreenId } from './wareShell'
import { WareScreen } from './WareScreen'
import { WaresScreen } from './WaresScreen'
import { SiteCartProvider, type SiteFrame } from './siteShell'
import type { SiteScreenId } from './siteData'
import { BENCH_SHAPE, EVENT_SHAPE, STUDIO_SHAPE, CHAT_APP_SHAPE, CLASS_APP_SHAPE, MILL_SHAPE, ServiceShapeControl, useServiceShape } from './ServiceShape'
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
    mediaTitle: '달마다 내는 읽을거리',
    mediaNote: '같은 국수집의 매체입니다. 홈의 첫 글을 누르면 기사가 열리고, 바닥글의 “별책, 한 그릇”을 누르면 별책의 표지로 갑니다.',
    mediaWidths: { journal: '매체 홈(웹) 틀', story: '기사(웹) 틀', bowl: '별책(웹) 틀' },
    mediaCaptions: {
      journal: '매체 홈(웹) — 면 삶는 시간이 8분·6분·3분이라서 차례의 단과 사진과 숫자가 8 : 6 : 3 · 지난 호는 사진 없는 날짜 행 · 다음 달의 사진 한 장으로 닫기',
      story: '기사(웹) — 손만두가 쪄지는 동안 읽는 8분짜리 글 · 제목 아래 달마다 잰 키가 그 높이의 사진 막대로 서고 6월 칸만 비어 있음 · 그 빈칸의 답이 화면을 채운 사진 위의 31cm와 바로 아래 91cm · 끝은 밭의 기록표',
      bowl: '별책(웹) — 매체 이름이 화면 폭을 채우고 냄비와 김이 글자 앞에 서는 표지 · 글 다섯 편이 저마다 다른 지면(끝까지 붙은 사진 · 같은 높이의 채소 셋 · 한 사람의 말 · 1 : 10 · 어두운 면의 목록)',
    },
    mallTitle: '상품이 많은 가게',
    mallNote: '같은 국수집이 하는 가게 둘입니다. 하나는 그릇을 모양과 치수로, 하나는 말린 면을 굵기로 고릅니다. 고르는 법이 달라서 머리부터 바닥글까지 다르게 생겼습니다. 목록에서 아무것이나 누르면 그 상품의 상세가 열립니다.',
    mallWidths: { noodles: '면 목록(웹) 틀', noodle: '면 상세(웹) 틀', wares: '그릇 목록(웹) 틀', ware: '그릇 상세(웹) 틀' },
    mallCaptions: {
      noodles: '면 목록(웹) — 면을 굵기로 고르는 가게라서 서른 가지를 실제 비율로 막대에 널었다. 화면 폭이 곧 눈금이고 숫자의 획도 함께 굵어진다 · 숫자를 누르면 그 굵기만 남고, 면을 고르면 그 자리에 이름과 값이 붙는다',
      wares: '그릇 목록(웹) — 가진 마흔네 점을 한 장면에 다 꺼내 놓았다. 담을 음식을 고르면 맞는 그릇만 남고 나머지는 물러난다 · 표에는 옆모습이 같은 축척으로 서고, 열 머리를 누르면 차례가 바뀐다',
      ware: '그릇 상세(웹) — 그릇에서 선을 뽑아 입술·유약·굽·붓을 뗀 자리마다 사실을 적었다 · 1·2·3번을 고르면 그림과 선, 값, 버튼이 함께 바뀐다 · 목록에서 누른 그릇이 여기에 열리고, 짚을 자리가 없는 그릇은 치수선만 선다',
      noodle: '면 상세(웹) — 고른 면이 화면을 채우고, 종이 띠 하나에 굵기·이름·봉지·값·담기가 다 적혀 있다 · 화살표나 서른 가지가 붙어 선 벽에서 굵기를 바꾼다 · 먹는 법에 맞춘 삶는 차례',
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
    salesWidth: '오늘 주문(업무) 틀',
    kitchenWidth: '주방 전표(업무) 틀',
    roomsWidth: '별실 예약판(업무) 틀',
    membersWidth: '직원 계정 틀',
    customersWidth: '고객 관리 틀',
    tasksWidth: '내 작업 틀',
    jobsWidth: '채용 공고 틀',
    learnWidth: '학습 홈 틀',
    courseWidth: '코스 상세 틀',
    chatWidth: 'AI 채팅 틀',
    studioWidth: '작업실(웹) 틀',
    studioCaption: '작업실 — 일한 결과를 보여 주는 웹입니다. 국숫집만 짓는 작업실이 일을 자리 수로 셉니다. 모형 일곱 채는 모두 같은 축척이라 마흔 자리는 크고 한 자리는 작습니다. 소개 구역이나 숫자 자랑은 없습니다. 모형을 누르면 그 집의 상세가 열립니다',
    eventWidth: '행사(웹) 틀',
    eventMoment: '행사의 때',
    moments: { selling: '자리 파는 중', running: '여는 날', over: '끝난 뒤' },
    eventCaption: '행사 — 날짜와 장소가 있는 웹입니다. 첫 화면에서 가장 큰 것은 이름이고, 날짜·곳·값·남은 자리가 그 아래 한 줄로 섭니다. 나온 국숫집 열두 곳은 카드 격자가 아니라 실제로 앉는 차례대로 상 하나에 늘어서 있습니다. 폰에서는 상이 세로로 섭니다. 행사의 때를 바꾸면 첫 화면의 사실과 버튼이 함께 바뀝니다',
    benchWidth: '요금제 세 열(웹) 틀',
    benchCaption: '요금제 세 열 — 이용권마다 받는 것이 다를 때입니다. 작업대 하나가 화면 끝까지 이어지고, 이용권마다 쓰게 되는 것이 그 열 바로 위에 놓여 있습니다. 권하는 열은 벽의 색을 이어받습니다. 폰에서는 이름을 누르면 작업대가 옆으로 미끄러집니다',
    millWidths: { login: '로그인(웹) 틀', join: '회원가입(웹) 틀', plans: '요금제(웹) 틀', pay: '결제(웹) 틀' },
    communityWidth: '커뮤니티 목록 틀',
    postWidth: '글 상세 틀',
    landingWidth: '랜딩(서비스 소개) 틀',
    widths: { phone: '휴대폰 390', wide: '넓게' },
    note: '서른다섯 화면 모두 이 패턴의 CSS만으로 그렸습니다(스위치는 switch, 수량은 quantity-stepper, 하단 탭 바는 bottom-nav 패턴). 같은 종류의 실제 앱 화면과 나란히 재서 고친 꼴입니다 — 글자는 400이 바탕이고 제목·금액·주 버튼·고른 것만 600입니다. 묶음은 띄운 카드가 아니라 폭 가득한 흰 구역을 8px 회색 띠로 가르고, 하위 화면은 뒤로 + 가운데 제목의 상단 바를 씁니다. 강조색은 맑은 파랑이고, 사진이 색을 채우는 소비자용 웹 다섯과 매체 셋, 상품이 많은 가게 네 화면, 손님 앱 다섯(홈·주문 내역·장바구니·내 예약·메뉴 상세)만 거의 검정입니다. 손님 앱은 화면마다 손님이 가장 자주 묻는 것 하나를 가장 크게 세웁니다 — 홈은 주문 전과 끓이는 중을 바꿔 볼 수 있습니다. 업무 도구 화면(오늘 주문·주방 전표·별실 예약판·직원 계정·고객 관리·내 작업·채용 공고)은 밀도·정렬·글자 위계로 가르고, 빨강은 손봐야 할 한 자리에만 씁니다. 틀 폭을 바꾸면 격자 열·입력칸·표가 창이 아니라 틀의 폭을 따라 바뀝니다(컨테이너 쿼리). 네 화면(학습 홈·코스 상세·커뮤니티 목록·글 상세)은 학습·커뮤니티 부품입니다 — 강조색으로 채우는 덩어리는 이어서 하기 카드 하나, 연속 기록 불꽃은 동 보상 색, 아바타는 받은 사진이 없어 회색 원 + 사람 선 아이콘, 빨강은 내가 누른 공감에만 씁니다. 마지막 화면(랜딩)은 서비스 소개 페이지 부품입니다.',
    homeState: '홈의 때',
    homeStates: { menu: '주문 전', cooking: '끓이는 중' },
    homeCaption: '홈 — 가게 이름 아래 "지금 주문하면 18:57", 칼국수 사진 한 장과 두 열 메뉴. 담기는 모두 같은 원이고 누른 칸 하나만 잠깐 펼쳐진다. 끓이는 중에는 그 한 줄이 "18:57에 가져가세요"로 바뀐다',
    ordersCaption: '주문 내역 — 가져갈 때(56) · 시킨 셋을 한 판에 모은 사진 · 길 안내와 전화 · 사진으로 알아보는 지난 주문(다시 담기). 내리면 18:57이 머리에 남는다',
    cartCaption: '장바구니 — 받는 때 · 사진이 앞선 행(옵션, 수량, 1개에서 −가 휴지통) · 다 팔린 메뉴 한 줄 · 내는 돈 · 결제 · 하단 주문 바',
    bookingsCaption: '내 예약 — 가장 가까운 예약의 날과 시각, 옆에 작은 사진 · 장소, 인원, 금액 · 길 안내와 시간 변경 · 그다음 예약 한 줄 · 지난 예약',
    ledgerCaption: '이번 달 장부 — 어디서 샜는지 문장 하나 · 쓴 돈 34 · 예산 막대 한 줄 · 넘은 분류가 앞이고 그 행에만 넘은 몫이 빨강인 가는 막대 · 번 돈 한 줄 · 날짜로 묶은 최근 내역',
    formCaption: '예약 폼 — 사진 카드 · 날짜 띠 · 시간 칸 · 입력칸 묶음 · 요약 패널',
    detailCaption: '메뉴 상세 — 화면 폭 사진 · 이름과 값 · 면 양(g) · 더 넣기 · 수량 · 하단 담기 바. 뒤로와 공유는 위에 붙어 있고, 내리면 머리에 메뉴 이름이 선다',
    settingsCaption: '사장님 앱 설정 — 가게 줄 · 가장 큰 스위치 "주문 받기"(끄면 배달·포장·예약 주문이 함께 잠기고, 다시 켜면 앞의 값이 살아난다) · 띠 한 번 · 주문 방식·알림·가게·앱 묶음',
    dashboardCaption: '오늘 매출 — 바로 받는 새 주문과 가장 오래 기다린 주문 두 줄 · 56px 금액과 시간대 막대, 기간은 라벨 줄 오른쪽의 글자 탭 · 상자 없는 지표 행 · 많이 팔린 메뉴 · 최근 주문. 넓게 두면 두 열 판',
    salesCaption: '오늘 주문(계산대) — 지금 손댈 것 셋을 그 줄에서 처리하고, 가장 큰 면은 주문마다 약속까지 남은 시간입니다. 매출은 한 줄, 그래프는 옆 칸. 승인·환불처럼 돈이 나가는 일은 두 번에 나눠 묻습니다',
    kitchenCaption: '주방 전표 — 위의 어두운 띠가 솥(3분·6분·8분·팬)마다 함께 넣을 그릇을 세고, 누르면 그 솥의 전표만 남습니다. 위의 주문 화면과 같은 번호입니다. Enter로 맨 앞 전표를 끝내고 Ctrl+Z로 되부릅니다',
    roomsCaption: '별실 예약판 — 신청을 고르면 판이 그 날로 가고 들어갈 자리가 점선으로 먼저 보입니다. 20분이 지나도 안 온 예약만 빨간 빗금입니다. 예약 막대는 끌거나 Shift+화살표로 옮깁니다',
    membersCaption: '직원 계정 — 옆 메뉴 · 제목 + 인원수 · 초대 버튼 하나 · 폭을 정한 표(이름만 500, 초대된 사람만 칩). 휴대폰 틀이면 두 줄 행',
    customersCaption: '고객 관리 — 옆 메뉴 · 상태 탭(개수) · 도구 줄 · 데이터 표(체크·두 줄 이름·정렬 머리·예외만 표시하는 상태·행 메뉴) · 일괄 처리 줄 · 옆 패널 · 쪽 넘김. 이름을 누르면 옆 패널, 체크하면 머리 줄이 일괄 처리 줄로',
    tasksCaption: '내 작업 — 프로젝트 탭 · 묶음 머리(접기·개수·더하기) · 작업 행(완료 원 · 이름 글자 · 우선순위 글자 · N일 지남 · 윤곽선 상태 선택, 숫자 키 1~4)',
    jobsCaption: '채용 공고 — 거르기 옆 칸(조건마다 개수·접기) · 고른 조건 칩 · 정렬 글자 · 마감 칸이 닻인 공고 행(D-3 이하 빨강) · 쪽 넘김',
    learnCaption: '학습 홈(국수 요리 교실) — 강조색 덩어리 하나에 이어서 할 레슨과 112px 사진 · 오늘 목표는 글자 한 줄 · 이 단원의 레슨 다섯 · 내 코스(진행 막대는 여기에만) · 복습 · 최근 7일 막대. 넓게 두면 본문 | 360 두 열',
    courseCaption: '코스 상세 — 차례 안에서 지금 레슨에만 이름 줄에 맞춘 사진과 재생 표시 · 끝낸 단원과 잠긴 단원은 접힌 머리 줄 · 하단 고정 "레슨 3 이어서 하기"',
    chatCaption: 'AI 채팅의 빈 화면(한 줌, 국수 삶는 양을 묻는 도우미) — 고를 것은 같은 축척으로 그린 면 묶음 셋입니다. 누르면 입력창에 말이 채워집니다. 답은 정해 둔 셈에서 나오고 API를 부르지 않습니다',
    chatTalkCaption: 'AI 채팅의 답 — 묶음의 밑동이 500원 동전 옆에 같은 축척으로 놓입니다. 한 명 몫을 바꾸면 그림과 시간이 함께 바뀝니다. 지난 대화에서 멈춘 답과 끊긴 답도 볼 수 있습니다',
    millCaptions: {
      login: '로그인(두밤 제면소, 식당이 건조대의 막대를 맡아 두고 소면을 받는 곳) — 얌전한 폼 옆에 말리는 소면이 창 끝까지 걸려 있습니다. 적은 내용은 어디에도 보내지 않습니다',
      join: '회원가입 — 로그인과 같은 틀입니다. 가게 이름을 적으면 맨 앞 막대의 이름표에 찍힙니다. 약관은 모두 동의와 항목이 서로 따라갑니다',
      plans: '요금제 — 다른 점이 막대 수 하나라서 요금제마다 한 줄입니다. 막대 4·12·40개를 같은 축척으로 그렸습니다. 고르면 아래 결제로 이어집니다',
      pay: '결제 — 요금제의 하늘색과 가입 때 적은 이름표가 이어집니다. 요약·내역·버튼의 금액은 한 셈에서 나옵니다. 데모라서 결제되지 않으니 실제 카드 번호는 적지 마세요',
    },
    communityCaption: '커뮤니티 목록(망원동 이웃) — 분류 글자 탭 · 공감이 가장 많은 글 하나를 350×168 사진과 함께 · 이번 주 인기 글 세 줄 · 글 행(사진이 있는 글만 72 썸네일) · 내리면 원으로 접히는 글쓰기',
    postCaption: '글 상세 — 제목 · 작성자 줄 · 본문보다 먼저 오는 큰 사진 줄("1/3", 화살표 키) · 본문 · 반응 막대(내가 누른 공감만 빨강) · 댓글과 답글(글쓴이 칩) · 댓글 입력 바',
    landingCaption: '랜딩(소프트웨어 소개 · 명세서를 찍으면 장부가 되는 프로그램) — 종이와 폰의 줄이 맞물리는 첫 화면 · 글씨 확인 · 영수증 찍기 · 눌러 보는 장부 · 오려 낸 줄로 보는 단가 · 명세서 한 줄로 된 신청서',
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
    mediaTitle: 'A monthly read',
    mediaNote: 'Published by the same noodle shop. Pick the first story on the home screen to open the article, or “Special: One Bowl” in the footer for the special issue.',
    mediaWidths: { journal: 'Magazine home (web) frame', story: 'Article (web) frame', bowl: 'Special issue (web) frame' },
    mediaCaptions: {
      journal: 'Magazine home (web): our noodles take 8, 6 or 3 minutes, so the columns, photos and numerals run 8 : 6 : 3. Past issues are dated rows without photos, and one photo of next month closes the page',
      story: 'Article (web): an eight-minute read while the dumplings steam. Under the title, each month’s height stands as a photo bar of that height, and June is left blank. The answer comes later as 31 cm over a full-screen photo, with 91 cm right below it, and the field record closes the piece',
      bowl: 'Special issue (web): the magazine name fills the width and the pot and its steam stand in front of the letters. Five stories follow, each on a page of its own shape: an edge-to-edge photo, three vegetables at one height, one person’s words, 1 : 10, and a list on a dark surface',
    },
    mallTitle: 'A shop with many products',
    mallNote: 'Two shops run by the same noodle house. People pick a bowl by its shape and size, and a dried noodle by its width. Because the way of choosing differs, the two shops look different from the header to the footer. Press anything in a list to open its page.',
    mallWidths: { noodles: 'Noodle list (web) frame', noodle: 'Noodle detail (web) frame', wares: 'Bowl list (web) frame', ware: 'Bowl detail (web) frame' },
    mallCaptions: {
      noodles: 'Noodle list (web): people choose these noodles by width, so all thirty hang on a rod at true proportion and the numerals thicken with them. Press a number to keep only that width; pick a strand and its name and price appear right below it',
      wares: 'Bowl list (web): all forty-four pieces sit in one scene. Pick what you will serve and only the bowls that suit it stay. The table draws every profile to one scale, and a column heading changes the order',
      ware: 'Bowl detail (web): lines run from the bowl to a fact about the rim, the glaze, the foot and the spot where the brush lifted. Choosing no. 1, 2 or 3 changes the picture, the lines, the values and the button together. Any bowl you press in the list opens here, and one with nothing to point at shows its dimensions instead',
      noodle: 'Noodle detail (web): the noodle you picked fills the screen, and one paper band carries its width, name, bag size, price and the add button. Change the width with the arrows or from the wall of all thirty; the cooking steps follow how it is eaten',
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
    salesWidth: 'Open orders (work tool) frame',
    kitchenWidth: 'Kitchen tickets (work tool) frame',
    roomsWidth: 'Room bookings (work tool) frame',
    membersWidth: 'Staff accounts frame',
    customersWidth: 'Customers frame',
    tasksWidth: 'My tasks frame',
    jobsWidth: 'Jobs frame',
    learnWidth: 'Learning home frame',
    courseWidth: 'Course detail frame',
    chatWidth: 'AI chat frame',
    studioWidth: 'Studio (web) frame',
    studioCaption: 'Studio: a site that shows finished work. This studio builds only noodle shops and counts them by seats. All seven models share one scale, so forty seats is large and one seat is small. There is no about section and no row of statistics. Select a model to open its page',
    eventWidth: 'Event (web) frame',
    eventMoment: 'Time of the event',
    moments: { selling: 'Seats on sale', running: 'On the day', over: 'After it ends' },
    eventCaption: 'Event: a site with a date and a place. The name is the largest thing on the first screen, and the dates, place, price and seats left stand in one row below it. The twelve kitchens are not a grid of cards; they line one table in the order they sit. On a phone the table stands upright. Change the time of the event and the facts and the button change with it',
    benchWidth: 'Plan columns (web) frame',
    benchCaption: 'Plan columns: for passes that include different things. One counter runs edge to edge, and what each pass gives you sits right above its column. The recommended column carries on the color of the wall. On a phone, picking a name slides the counter sideways',
    millWidths: { login: 'Login (web) frame', join: 'Sign-up (web) frame', plans: 'Plans (web) frame', pay: 'Payment (web) frame' },
    communityWidth: 'Community list frame',
    postWidth: 'Post detail frame',
    landingWidth: 'Landing page frame',
    widths: { phone: 'Phone 390', wide: 'Wide' },
    note: 'All thirty-five screens are drawn with this pattern’s CSS alone (the switch, the stepper and the tab bar come from the switch, quantity-stepper and bottom-nav patterns). The shape was corrected by measuring it side by side with real app screens of the same kind: text is 400 by default, and only titles, amounts, the main button and the selected item are 600. Groups are full-width white sections separated by 8px gray bands instead of floating cards, and sub-screens use a top bar with a back button and a centered title. The accent is a clear blue; only the screens where photos carry the color (the five website screens, the three magazine screens, the four shop screens for bowls and noodles and the five customer app screens: home, orders, cart, bookings and dish detail) stay near-black. Each customer app screen makes the one thing people ask there the largest; on the home screen you can switch between before ordering and while the food cooks. The work-tool screens (open orders, kitchen tickets, room bookings, staff accounts, customers, my tasks, jobs) separate things by density, alignment and type, and red appears only where something needs attention. Change the frame width and the grid columns, fields and table follow the frame, not the window (container queries). Four screens (learning home, course detail, community list, post detail) use the learning and community parts: the continue card is the only block filled with the accent, the streak flame uses the bronze reward color, avatars without a photo are a gray circle with a person icon, and red is only for your own like. The final screen is a landing page.',
    homeState: 'Moment on the home screen',
    homeStates: { menu: 'Before ordering', cooking: 'While it cooks' },
    homeCaption: 'Home: “Order now for 18:57” under the shop name, one photo of knife-cut noodles, a two-column menu. Every add button is the same circle, and only the one you press opens for a moment. While the food cooks, that line becomes “Pick up at 18:57”',
    ordersCaption: 'Orders: pickup time at 56px, one mosaic of the three dishes you ordered, directions and call, past orders by photo (add again). Scroll down and the pickup time stays in the header',
    cartCaption: 'Cart: pickup time, photo-led rows (options, quantity, the minus turns into a bin at 1), one line for the sold-out dish, total, payment, sticky order bar',
    bookingsCaption: 'My bookings: day and time of the nearest booking with a small photo beside it, place, guests and amount, directions and change time, one row for the next one, past bookings',
    ledgerCaption: 'Monthly books: one sentence says where the money leaked, the amount spent at 34px, one budget bar, overspent categories first with a thin bar whose extra part is red, income in one line, recent entries by day',
    formCaption: 'Booking form: photo cards, date strip, time slots, field group, summary panel',
    detailCaption: 'Dish detail: full-width photo, name and price, noodle size in grams, extras, quantity, bottom add bar. Back and share stay at the top, and the dish name moves into the header as you scroll',
    settingsCaption: 'Shop owner settings: shop row, the largest switch is “Taking orders” (turning it off locks delivery, pickup and pre-orders, turning it on brings their values back), one gray band, then order types, notifications, shop and app groups',
    dashboardCaption: 'Today’s sales: a new order you can accept on the spot and the order that has waited longest, a 56px amount with hourly bars and the period as text tabs beside its label, boxless metric rows, best sellers, recent orders. Wide frame: two-column board',
    salesCaption: 'Open orders at the register: three things to handle are settled right in their rows, and the largest area shows the time each order has left. Sales take one line and the chart sits in the side column. Anything that pays money out asks twice',
    kitchenCaption: 'Kitchen tickets: the dark band counts how many bowls go into each pot together (3, 6 and 8 minutes, and the pan), and picking one leaves only its tickets. The numbers match the orders screen above. Enter finishes the first ticket and Ctrl+Z brings it back',
    roomsCaption: 'Room bookings: pick a request and the board goes to that day with a dashed bar where it fits. Only a party more than 20 minutes late gets red hatching. Drag a booking, or press Shift and an arrow key, to move it',
    membersCaption: 'Staff accounts: side nav, title with head count, one invite button, a table with a set width (only names at 500, only invited people get a chip). Two-line rows in the phone frame',
    customersCaption: 'Customers: side nav, status tabs with counts, toolbar, data table (checkboxes, two-line names, sortable headers, status shown only for exceptions, row menu), bulk bar, side panel, pagination. Click a name for the side panel; tick rows and the header turns into the bulk bar',
    tasksCaption: 'My tasks: project tabs, group heads (collapse, count, add), task rows (done circle, names as text, priority as text, days overdue, outlined status select with number keys 1–4)',
    jobsCaption: 'Jobs: filter rail (counts per option, collapsible), chosen filter chips, text sort, rows anchored by the deadline tile (red at three days or less), pagination',
    learnCaption: 'Learning home (noodle cooking class): one accent block with the lesson to continue and a 112px photo, today’s goal as one line of text, the five lessons of this unit, my courses (the only progress bars), review, last 7 days. Wide frame: main | 360 columns',
    courseCaption: 'Course detail: only the current lesson carries a photo, aligned with the lesson names and marked with a play sign, finished and locked units stay as folded heads, sticky “Continue lesson 3” bar',
    chatCaption: 'AI chat, empty (Handful, a helper for how much to boil): the choices are three noodle bundles drawn to one scale. Pressing one fills the input. Answers come from fixed rules, with no API calls',
    chatTalkCaption: 'AI chat, answer: the cut end of the bundle sits next to a ₩500 coin at the same scale. Changing the portion changes the picture and the times together. Past chats include a stopped answer and a failed one',
    millCaptions: {
      login: 'Login (Two Nights, where restaurants keep rods in a noodle drying loft): a quiet form next to noodles that hang to the edge of the window. Nothing you type is sent anywhere',
      join: 'Sign-up: the same frame as login. The shop name you type appears on the tag of the front rod. “Agree to all” and the single terms follow each other',
      plans: 'Plans: the number of rods is the only difference, so each plan is one row. 4, 12 and 40 rods are drawn to one scale. Picking one leads to the payment below',
      pay: 'Payment: the sky color from the plans and the name tag from sign-up carry over. Summary, lines and button share one calculation. This is a demo and takes no payment, so don’t enter a real card number',
    },
    communityCaption: 'Community list (Mangwon Neighbors): category text tabs, the most liked post with a 350×168 photo, three popular posts this week, post rows (72 thumbnail only on posts with photos), a write button that folds into a circle as you scroll down',
    postCaption: 'Post detail: title, author line, a large photo strip before the text (“1/3”, arrow keys), body, reaction bar (only your own like is red), comments and replies (author chip), comment bar',
    landingCaption: 'Landing page (software that turns paper delivery notes into books): paper and phone share the same rows, a handwriting check, snapping a receipt, books you can press, prices as cut-out strips, sign-up as one line on a bill',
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

/** 화면 성격과 사진 유무에 맞춘 추천 톤 — 음식 사진이 색을 채우는 소비자용 웹과 손님 앱(다섯 화면이 한 앱이라 색도 하나)은 거의 검정, 나머지는 맑은 파랑 */
const RECOMMENDED_TONE = {
  store: 'crisp-commerce',
  dish: 'crisp-commerce',
  room: 'crisp-commerce',
  booked: 'crisp-commerce',
  subscribe: 'crisp-commerce',
  journal: 'crisp-commerce',
  story: 'crisp-commerce',
  bowl: 'crisp-commerce',
  noodles: 'crisp-commerce',
  noodle: 'crisp-commerce',
  wares: 'crisp-commerce',
  ware: 'crisp-commerce',
  home: 'crisp-commerce',
  orders: 'crisp-commerce',
  cart: 'crisp-commerce',
  bookings: 'crisp-commerce',
  ledger: 'clean-product',
  form: 'clean-product',
  detail: 'crisp-commerce',
  settings: 'clean-product',
  dashboard: 'clean-product',
  sales: 'clean-product',
  kitchen: 'clean-product',
  rooms: 'clean-product',
  members: 'clean-product',
  customers: 'clean-product',
  tasks: 'clean-product',
  jobs: 'clean-product',
  learn: 'clean-product',
  course: 'clean-product',
  chat: 'clean-product',
  mill: 'clean-product',
  bench: 'crisp-commerce',
  event: 'crisp-commerce',
  studio: 'crisp-commerce',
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

/** 국수집이 달마다 내는 읽을거리 — 홈에서 첫 글을 누르면 기사로 간다 */
const MEDIA_SCREENS: { id: JournalScreenId; Screen: ComponentType<{ frame: SiteFrame }> }[] = [
  { id: 'journal', Screen: JournalScreen },
  { id: 'story', Screen: StoryScreen },
  { id: 'bowl', Screen: BowlScreen },
]

/** 국수집이 말린 면을 파는 가게 — 목록에서 누른 면이 상세에 열린다 */
type MallScreenId = NoodleScreenId | WareScreenId
const MALL_SCREENS: { id: MallScreenId; Screen: ComponentType<{ frame: SiteFrame }> }[] = [
  { id: 'noodles', Screen: NoodlesScreen },
  { id: 'noodle', Screen: NoodleScreen },
  { id: 'wares', Screen: WaresScreen },
  { id: 'ware', Screen: WareScreen },
]

/** 로그인 → 가입 → 요금제 → 결제 — 적은 가게 이름과 고른 막대 수가 다음 화면으로 이어진다 */
const MILL_SCREENS: { id: MillScreenId; screen: ReactNode }[] = [
  { id: 'login', screen: <GateScreen first="login" /> },
  { id: 'join', screen: <GateScreen first="join" /> },
  { id: 'plans', screen: <PlansScreen /> },
  { id: 'pay', screen: <PayScreen /> },
]

export const ScreenKitDemo = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [toneMode, setToneMode] = useState<ToneMode>('recommended')
  const [surfaceTheme, setSurfaceTheme] = useState<'light' | 'dark'>('light')
  const shape = useServiceShape()
  const classShape = shape.service ? {} : CLASS_APP_SHAPE
  const millShape = shape.service ? {} : MILL_SHAPE
  const benchShape = shape.service ? {} : BENCH_SHAPE
  const eventShape = shape.service ? {} : EVENT_SHAPE
  const studioShape = shape.service ? {} : STUDIO_SHAPE
  const [studioWidth, setStudioWidth] = useState<FrameWidth>('wide')
  const [eventWidth, setEventWidth] = useState<FrameWidth>('wide')
  const [moment, setMoment] = useState<Moment>('selling')
  const [benchWidth, setBenchWidth] = useState<FrameWidth>('wide')
  const chatShape = shape.service ? {} : CHAT_APP_SHAPE
  const [webWidths, setWebWidths] = useState<Record<SiteScreenId, FrameWidth>>({ store: 'wide', dish: 'wide', room: 'wide', booked: 'wide', subscribe: 'wide' })
  const [mediaWidths, setMediaWidths] = useState<Record<JournalScreenId, FrameWidth>>({ journal: 'wide', story: 'wide', bowl: 'wide' })
  const [mallWidths, setMallWidths] = useState<Record<MallScreenId, FrameWidth>>({ noodles: 'wide', noodle: 'wide', wares: 'wide', ware: 'wide' })
  const [cooking, setCooking] = useState(false)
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
  const [kitchenWidth, setKitchenWidth] = useState<FrameWidth>('wide')
  const [roomsWidth, setRoomsWidth] = useState<FrameWidth>('wide')
  const [membersWidth, setMembersWidth] = useState<FrameWidth>('wide')
  const [customersWidth, setCustomersWidth] = useState<FrameWidth>('wide')
  const [tasksWidth, setTasksWidth] = useState<FrameWidth>('wide')
  const [jobsWidth, setJobsWidth] = useState<FrameWidth>('wide')
  const [learnWidth, setLearnWidth] = useState<FrameWidth>('phone')
  const [courseWidth, setCourseWidth] = useState<FrameWidth>('phone')
  const [millWidths, setMillWidths] = useState<Record<MillScreenId, FrameWidth>>({ login: 'wide', join: 'wide', plans: 'wide', pay: 'wide' })
  const [chatWidth, setChatWidth] = useState<FrameWidth>('wide')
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
        {MEDIA_SCREENS.map(({ id }) => (
          <Fragment key={id}>
            {widthControl({ legend: t.mediaWidths[id], name: `skd-${id}-width`, value: mediaWidths[id], onChange: (next) => setMediaWidths((now) => ({ ...now, [id]: next })) })}
          </Fragment>
        ))}
        {MALL_SCREENS.map(({ id }) => (
          <Fragment key={id}>
            {widthControl({ legend: t.mallWidths[id], name: `skd-${id}-width`, value: mallWidths[id], onChange: (next) => setMallWidths((now) => ({ ...now, [id]: next })) })}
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
        {widthControl({ legend: t.kitchenWidth, name: 'skd-kitchen-width', value: kitchenWidth, onChange: setKitchenWidth })}
        {widthControl({ legend: t.roomsWidth, name: 'skd-rooms-width', value: roomsWidth, onChange: setRoomsWidth })}
        {widthControl({ legend: t.membersWidth, name: 'skd-members-width', value: membersWidth, onChange: setMembersWidth })}
        {widthControl({ legend: t.customersWidth, name: 'skd-customers-width', value: customersWidth, onChange: setCustomersWidth })}
        {widthControl({ legend: t.tasksWidth, name: 'skd-tasks-width', value: tasksWidth, onChange: setTasksWidth })}
        {widthControl({ legend: t.jobsWidth, name: 'skd-jobs-width', value: jobsWidth, onChange: setJobsWidth })}
        {widthControl({ legend: t.learnWidth, name: 'skd-learn-width', value: learnWidth, onChange: setLearnWidth })}
        {widthControl({ legend: t.courseWidth, name: 'skd-course-width', value: courseWidth, onChange: setCourseWidth })}
        {widthControl({ legend: t.chatWidth, name: 'skd-chat-width', value: chatWidth, onChange: setChatWidth })}
        {MILL_SCREENS.map(({ id }) => (
          <Fragment key={id}>{widthControl({ legend: t.millWidths[id], name: `skd-${id}-width`, value: millWidths[id], onChange: (next) => setMillWidths((now) => ({ ...now, [id]: next })) })}</Fragment>
        ))}
        {widthControl({ legend: t.studioWidth, name: 'skd-studio-width', value: studioWidth, onChange: setStudioWidth })}
        {widthControl({ legend: t.eventWidth, name: 'skd-event-width', value: eventWidth, onChange: setEventWidth })}
        <fieldset>
          <legend>{t.eventMoment}</legend>
          {(Object.keys(MOMENTS) as Moment[]).map((id) => (
            <label key={id}>
              <input type="radio" name="skd-event-moment" checked={moment === id} onChange={() => setMoment(id)} />
              {t.moments[id]}
            </label>
          ))}
        </fieldset>
        {widthControl({ legend: t.benchWidth, name: 'skd-bench-width', value: benchWidth, onChange: setBenchWidth })}
        {widthControl({ legend: t.communityWidth, name: 'skd-community-width', value: communityWidth, onChange: setCommunityWidth })}
        {widthControl({ legend: t.postWidth, name: 'skd-post-width', value: postWidth, onChange: setPostWidth })}
        {widthControl({ legend: t.landingWidth, name: 'skd-landing-width', value: landingWidth, onChange: setLandingWidth })}
        <p className="controls-note">{t.note}</p>
      </section>

      {/* 고른 탭만 채운 아이콘 — 서비스 이름을 고르면 그 이름이 정한 탭 바의 꼴이 이 값을 덮는다 */}
      <div className="skd-frames" data-suta-nav="fill" data-theme={surfaceTheme === 'dark' ? 'dark' : undefined} {...shape.frameProps}>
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

      <section className="skd-group" aria-labelledby="skd-media-title">
        <div className="skd-group-head">
          <h2 id="skd-media-title">{t.mediaTitle}</h2>
          <p>{t.mediaNote}</p>
        </div>
        {MEDIA_SCREENS.map(({ id, Screen }) => (
          <figure key={id} className="skd-figure">
            <figcaption>
              {t.mediaCaptions[id]}
              {toneTag(id)}
            </figcaption>
            <div className="skd-frame" data-width={mediaWidths[id]} data-site="" data-screen={id} data-suta-tone={toneFor(id)}>
              <Screen frame={mediaWidths[id]} />
            </div>
          </figure>
        ))}
      </section>

      <NoodleShopProvider>
        <WareShopProvider>
        <section className="skd-group" aria-labelledby="skd-mall-title">
          <div className="skd-group-head">
            <h2 id="skd-mall-title">{t.mallTitle}</h2>
            <p>{t.mallNote}</p>
          </div>
          {MALL_SCREENS.map(({ id, Screen }) => (
            <figure key={id} className="skd-figure">
              <figcaption>
                {t.mallCaptions[id]}
                {toneTag(id)}
              </figcaption>
              <div className="skd-frame" data-width={mallWidths[id]} data-site="" data-screen={id} data-suta-tone={toneFor(id)}>
                <Screen frame={mallWidths[id]} />
              </div>
            </figure>
          ))}
        </section>
        </WareShopProvider>
      </NoodleShopProvider>

      <div className="skd-group-head">
        <h2>{t.appTitle}</h2>
      </div>
      <figure className="skd-figure">
        <figcaption>
          {t.homeCaption}
          {toneTag('home')}
        </figcaption>
        {/* 같은 앱의 두 때 — 앱 안의 조작이 아니라 데모의 장치라 화면 틀 밖에 둔다 */}
        <div className="skd-tone-bar skd-home-state" role="group" aria-label={t.homeState}>
          {([false, true] as const).map((on) => (
            <button key={String(on)} type="button" className="skd-tone-btn" aria-pressed={cooking === on} onClick={() => setCooking(on)}>
              {on ? t.homeStates.cooking : t.homeStates.menu}
            </button>
          ))}
        </div>
        <div className="skd-frame" data-width={homeWidth} data-screen="home" data-suta-tone={toneFor('home')}>
          <HomeScreen key={String(cooking)} cooking={cooking} />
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
          {t.kitchenCaption}
          {toneTag('kitchen')}
        </figcaption>
        <div className="skd-frame" data-width={kitchenWidth} data-desk="" data-screen="kitchen" data-suta-tone={toneFor('kitchen')}>
          <KitchenScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.roomsCaption}
          {toneTag('rooms')}
        </figcaption>
        <div className="skd-frame" data-width={roomsWidth} data-desk="" data-screen="rooms" data-suta-tone={toneFor('rooms')}>
          <RoomsScreen />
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
        <div className="skd-frame" data-width={learnWidth} data-learn="" data-screen="learn" data-suta-tone={toneFor('learn')} {...classShape}>
          <LearnScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.courseCaption}
          {toneTag('course')}
        </figcaption>
        <div className="skd-frame" data-width={courseWidth} data-screen="course" data-suta-tone={toneFor('course')} {...classShape}>
          <CourseScreen />
        </div>
      </figure>

      <figure className="skd-figure">
        <figcaption>
          {t.chatCaption}
          {toneTag('chat')}
        </figcaption>
        <div className="skd-frame" data-width={chatWidth} data-desk="" data-screen="chat" data-suta-tone={toneFor('chat')} {...chatShape}>
          <ChatScreen key={lang} />
        </div>
      </figure>
      <figure className="skd-figure">
        <figcaption>
          {t.chatTalkCaption}
          {toneTag('chat')}
        </figcaption>
        <div className="skd-frame" data-width={chatWidth} data-desk="" data-screen="chat-talk" data-suta-tone={toneFor('chat')} {...chatShape}>
          <ChatScreen key={lang} first="talk" />
        </div>
      </figure>
      <MillProvider key={lang}>
        {MILL_SCREENS.map(({ id, screen }) => (
          <figure key={id} className="skd-figure">
            <figcaption>
              {t.millCaptions[id]}
              {toneTag('mill')}
            </figcaption>
            <div className="skd-frame" data-width={millWidths[id]} data-landing="" data-mill="" data-screen={id} data-suta-tone={toneFor('mill')} {...millShape}>
              {screen}
            </div>
          </figure>
        ))}
      </MillProvider>
      <figure className="skd-figure">
        <figcaption>
          {t.studioCaption}
          {toneTag('studio')}
        </figcaption>
        <div className="skd-frame" data-width={studioWidth} data-landing="" data-screen="studio" data-suta-tone={toneFor('studio')} {...studioShape}>
          <StudioScreen />
        </div>
      </figure>
      <figure className="skd-figure">
        <figcaption>
          {t.eventCaption}
          {toneTag('event')}
        </figcaption>
        <div className="skd-frame" data-width={eventWidth} data-landing="" data-event="" data-screen="event" data-suta-tone={toneFor('event')} {...eventShape}>
          <EventScreen key={moment} moment={moment} />
        </div>
      </figure>
      <figure className="skd-figure">
        <figcaption>
          {t.benchCaption}
          {toneTag('bench')}
        </figcaption>
        <div className="skd-frame" data-width={benchWidth} data-landing="" data-bench="" data-screen="bench" data-suta-tone={toneFor('bench')} {...benchShape}>
          <BenchScreen />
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
