import { defineCopy } from '../demoLang'
import type { CaseId, Condition } from './cases'
import type { CaseFacts } from './facts'

/* 비교 섹션 문구 두 벌. 요청문은 한국어 원문이 정본이고 영어는 옮긴 것이다 — 화면은 한국어로 만들어졌으므로 영어판에 그 사실을 적는다.
 * 어느 쪽이 낫다고 쓰지 않는다. 재서 나온 값과 직접 해 볼 것만 적고 판단은 방문자에게 둔다 */

type CaseText = {
  name: string
  /** 요청문의 첫머리 — 늘 보인다 */
  request: string
  /** 나머지 요청 내용 — 접어 둔다 */
  rest?: string
  /** 요청문 끝에 붙인 조건이 공통(t.common)과 다를 때 */
  common?: string
  /** 조작 점검에서 놓친 것 — 어느 쪽이 놓쳤든 똑같이 적는다. 수가 집계와 같은지 compareRuns.test.tsx가 견준다 */
  missed?: Partial<Record<Condition, string[]>>
  /** 두 화면에서 똑같이 해 볼 것. ko는 영어판에서만 — 한국어 화면의 단추에 적힌 글자다(lang="ko"로 읽힌다) */
  tryIt: { text: string; ko?: string }
}

type Row = { label: string } & Record<Condition, string>

const pair = ({ facts, read }: { facts: CaseFacts; read: (run: CaseFacts[Condition]) => string }): Record<Condition, string> => ({
  baseline: read(facts.baseline),
  suta: read(facts.suta),
})

/** 두 쪽 가운데 하나라도 0이 아닌지 */
const hasAny = ({ facts, key }: { facts: CaseFacts; key: 'axe' | 'tinyText' }) => facts.baseline[key] > 0 || facts.suta[key] > 0

const REPO_BLOB = 'https://github.com/Guksu/suta/blob/main'

export const COMPARE_COPY = defineCopy({
  ko: {
    title: '같은 요청, 두 결과',
    lead: '같은 요청을 suta 없이, 그리고 suta로 만들었습니다. 미리 만들어 둔 결과이고, 이 사이트가 새로 만들지는 않습니다.',
    casesLabel: '비교할 요청 고르기',
    more: '요청 더 보기',
    less: '요청 접기',
    common: '끝에 붙인 조건: index.html 한 파일로 만들고, 외부 라이브러리·CDN·이미지 파일은 쓰지 않는다.',
    baseline: 'suta 없이',
    suta: 'suta',
    sideLabel: '볼 화면',
    live: '두 화면 직접 눌러 보기',
    liveNow: '이제 두 화면을 눌러 볼 수 있습니다.',
    tryHere: '눌러 보기',
    reset: '처음 상태로 되돌리기',
    skip: '화면 건너뛰기',
    scaled: (percent: number) => `1280px 화면을 ${percent}%로 줄여 보여 줍니다. 브라우저 폭이 1280px 이상이면 새 탭에서 원래 크기로 볼 수 있습니다.`,
    open: '새 탭에서 열기',
    openLabel: (side: string) => `${side} 화면을 새 탭에서 열기`,
    frameTitle: ({ name, side }: { name: string; side: string }) => `${name}, ${side}`,
    shotAlt: ({ name, side }: { name: string; side: string }) => `${name} 화면, ${side}. 누르면 직접 써 볼 수 있다`,
    factsTitle: '잰 값',
    rows: (facts: CaseFacts): Row[] => [
      ...(facts.baseline.checks ? [{ label: '조작 점검 통과', ...pair({ facts, read: (run) => (run.checks ? `${run.checks[0]}/${run.checks[1]}` : '') }) }] : []),
      ...(hasAny({ facts, key: 'axe' }) ? [{ label: '접근성 위반(axe)', ...pair({ facts, read: (run) => `${run.axe}` }) }] : []),
      ...(hasAny({ facts, key: 'tinyText' }) ? [{ label: '12px 미만 글자', ...pair({ facts, read: (run) => `${run.tinyText}` }) }] : []),
      { label: '만든 시간', ...pair({ facts, read: (run) => `${run.seconds}초` }) },
      { label: '비용', ...pair({ facts, read: (run) => `${run.costUsd.toFixed(2)}달러` }) },
    ],
    // 두 쪽 모두 0인 줄은 표에서 빼고 한 문장으로 적는다
    zeros: (facts: CaseFacts): string =>
      hasAny({ facts, key: 'axe' }) ? '' : hasAny({ facts, key: 'tinyText' }) ? '접근성 위반(axe)은 두 쪽 모두 0입니다.' : '접근성 위반(axe)과 12px 미만 글자는 두 쪽 모두 0입니다.',
    checksNote: '조작 점검은 포커스, Esc, 연타, 끌기, 긴 이름 같은 조작을 실제 브라우저에서 해 본 것입니다. 이 점검을 한 세 요청(장바구니·내 예약·팀원 관리)을 합치면 suta 없이 63/67, suta 64/67입니다. 한 번씩 만든 결과라 이만한 차이로는 어느 쪽이 낫다고 말할 수 없습니다.',
    missedTitle: '놓친 것 보기',
    checkedTitle: '조작 점검에서 해 본 것 보기',
    missedLabel: { baseline: 'suta 없는 화면이 놓친 것', suta: 'suta 화면이 놓친 것' } as Record<Condition, string>,
    limits: (version: string) => `Claude Opus 5.6으로 2026년 12월에 만들었습니다. suta 쪽이 쓴 판은 ${version}입니다. suta 없는 화면은 앞서 만들어 둔 것이고, suta 화면만 새 판으로 다시 만들었습니다. 모델과 설정은 같고, 조건마다 한 번씩, 그 판으로 끝까지 만든 첫 결과입니다. 한 번으로는 일반화할 수 없습니다.`,
    versions: { 'interaction-v0360': 'suta 0.36.0', 'real-app-v0360': 'suta 0.36.0 개발판' } as Record<string, string>,
    // 화면 위 이름표 — 위의 만든 화면(새 개발판)과 같은 판으로 읽히지 않게 판을 붙인다
    names: { 'interaction-v0360': 'suta 0.36.0', 'real-app-v0360': 'suta 0.36.0 개발판' } as Record<string, string>,
    remade: { 'interaction-v0360': '앞선 0.36.0 개발판으로 만든 같은 세 화면은 조작 점검이 61/67이었습니다. 창을 닫는 방식을 고친 뒤 다시 만든 결과를 싣습니다.' } as Record<string, string>,
    sourceLink: '측정 방법과 전체 결과',
    sourceHref: `${REPO_BLOB}/docs/comparisons.md`,
    // 요청마다 두 번씩 만들어 가린 판정까지 한 사례. 첫 화면에 실었다가 비교 문서로 옮겼다
    walkingLink: '걷기 리워드 앱을 두 번씩 만든 비교(suta 0.11.0)',
    walkingHref: `${REPO_BLOB}/docs/comparisons.md#모바일-웹앱-걷기-리워드게이미피케이션`,
    cases: {
      'cart-edit': {
        name: '장바구니',
        request: '반찬 가게 ‘연남 찬방’의 픽업 앱에서 장바구니 화면을 모바일 기준으로 만들어 줘.',
        rest: '담은 반찬 목록에 이름, 옵션, 수량, 가격이 있고 수량은 바로 바꿀 수 있어. 행을 왼쪽으로 밀면 삭제할 수 있고, 삭제하면 되돌리기가 있는 알림이 잠깐 떠. 옵션 변경을 누르면 아래에서 시트가 올라와서 용량(300g·500g)과 맵기(순한맛·보통·매운맛)를 고를 수 있고, 시트는 끌어내려서 닫을 수도 있어. 아래에는 합계와 주문하기 버튼이 있고, 주문하기를 누르면 서버 응답을 1.5초쯤 기다렸다가 주문 완료가 보여야 해(서버는 흉내만 내 줘).\n\n담은 반찬: 배추겉절이 300g 보통 8,000원 1개, 멸치볶음 300g 순한맛 6,500원 2개, 제육볶음 500g 매운맛 13,000원 1개, 시금치나물 300g 순한맛 5,000원 1개, 오징어채볶음 300g 보통 7,500원 1개.',
        missed: {
          baseline: ['띄어쓰기 없는 60자 이름을 넣으면 옵션 시트의 닫기 버튼이 화면 밖으로 밀립니다.', '옵션 시트를 닫고 0.2초 안에 다시 누르면 열리지 않습니다.'],
          suta: ['띄어쓰기 없는 60자 이름을 넣으면 옵션 시트의 닫기 버튼이 화면 밖으로 밀립니다.'],
        },
        tryIt: { text: '행을 왼쪽으로 끝까지 밀어 지우고 되돌려 보세요.' },
      },
      'my-bookings': {
        name: '내 예약',
        request: '미용실 예약 앱의 내 예약 화면을 모바일 기준으로 만들어 줘.',
        rest: '다가오는 예약과 지난 예약을 탭으로 나눠 보여 주고, 예약마다 매장 이름, 시술, 디자이너, 날짜와 시간, 가격이 있어. 다가오는 예약은 시간 변경과 예약 취소를 할 수 있어. 시간 변경을 누르면 아래에서 시트가 올라와서 날짜와 시간을 고르고 저장할 수 있고, 시트는 끌어내려서 닫을 수도 있어. 예약 취소를 누르면 확인 창이 떠. 변경과 취소는 서버 응답을 1.5초쯤 기다렸다가 화면에 반영되고 알림이 떠야 해(서버는 흉내만 내 줘).\n\n다가오는 예약은 2건, 지난 예약은 4건쯤 채워 줘.',
        missed: {
          baseline: ['시간 변경 시트를 닫고 0.2초 안에 다시 누르면 열리지 않습니다.', '예약 취소 확인 창도 닫고 0.2초 안에 다시 누르면 열리지 않습니다.'],
          suta: ['시간 변경 시트를 닫고 0.2초 안에 다시 누르면 열리지 않습니다.', '예약 취소 확인 창도 닫고 0.2초 안에 다시 누르면 열리지 않습니다.'],
        },
        tryIt: { text: '시간 변경에서 다른 시간을 골라 저장해 보세요.' },
      },
      'team-members': {
        name: '팀원 관리',
        request: '사내 업무 도구의 팀원 관리 페이지를 데스크톱 기준으로 만들어 줘. 모바일에서도 쓸 수 있어야 해.',
        rest: '팀원 표에 이름, 이메일, 역할(관리자·편집자·보기 전용), 상태(활동 중·초대됨), 마지막 접속이 있고 12명쯤 채워 줘. 행마다 더보기 메뉴가 있어서 역할 변경과 내보내기를 할 수 있어. 내보내기를 누르면 확인 창이 떠. 팀원 초대 버튼을 누르면 이메일과 역할을 적는 창이 뜨고, 초대 보내기를 누르면 서버 응답을 1.5초쯤 기다렸다가 표에 추가되고 알림이 떠야 해(서버는 흉내만 내 줘).',
        tryIt: { text: '이메일을 적어 팀원을 초대해 보세요.' },
      },
      'noodle-home-full': {
        name: '주문 앱 홈',
        request: '국수집 ‘성수 국수집’의 픽업 주문 앱에서 홈 화면을 모바일 기준으로 만들어 줘.',
        rest: '위에는 가게 이름과 평점 4.8, 후기 1,284개, 픽업까지 약 15분이 보여야 해. 메뉴를 검색할 수 있고, 분류(전체·국수·칼국수·만두·곁들임)로 걸러 볼 수 있어. 메뉴 목록은 기본이 주문 많은 순이고, 주문 많은 순·후기 많은 순·가격 낮은 순으로 바꿀 수 있어. 주문 많은 1~3위는 몇 위인지 보여 줘. 메뉴마다 사진, 이름, 가격이 있고 담을 수 있어. 할인 메뉴는 할인율과 원래 가격도 보여 줘.\n\n(메뉴 9개의 가격·주문 수·후기 수·특징과 사진 파일 이름은 줄였습니다)\n\n지금 장바구니에는 잔치국수 1개, 손만두 1개가 담겨 있어. 담은 메뉴 수와 합계 금액을 보고 바로 주문하러 갈 수 있어야 해. 앱 하단 메뉴는 홈·검색·주문 내역·찜·내 정보이고 지금은 홈이야.',
        common: '끝에 붙인 조건: index.html 한 파일로 만들고, 외부 라이브러리·CDN은 쓰지 않는다. 사진은 작업 폴더에 미리 넣어 준 것만 쓴다.',
        tryIt: { text: '분류에서 “만두”를 고르고 손만두를 하나 더 담아 보세요.' },
      },
      'budget-month': {
        name: '가계부 요약',
        request: '가계부 앱의 ‘이번 달 요약’ 화면을 모바일 기준으로 만들어 줘.',
        rest: '오늘은 11월 24일이고, 이번 달에 얼마 벌고 얼마 썼는지, 예산이 얼마 남았는지, 어느 분류에서 많이 썼는지, 예산을 넘긴 분류가 무엇인지 한 화면에서 알 수 있어야 해. 앞 달로 넘겨 볼 수도 있어.\n\n최근 내역에서 더 보기로 전체 내역에 갈 수 있어. 앱 하단 메뉴는 홈·내역·통계·자산·설정이고 지금은 홈이야.\n\n(수입·지출·분류별 예산과 최근 내역 숫자는 줄였습니다)',
        tryIt: { text: '이전 달로 넘겨 보세요.' },
      },
      dashboard: {
        name: '판매자 대시보드',
        request: '온라인 쇼핑몰 판매자용 대시보드 첫 화면을 퍼블리싱해 줘.',
        rest: '오늘 매출·주문 수·방문자 같은 핵심 지표, 최근 주문 목록, 이번 주 매출 막대그래프(CSS로)가 들어가. 데스크톱과 모바일 모두 대응해 줘.',
        tryIt: { text: '오늘 매출과 이번 주 흐름이 바로 읽히는지 보세요.' },
      },
    } as Record<CaseId, CaseText>,
  },
  en: {
    title: 'One request, two results',
    lead: 'The same request, built without suta and with suta. The screens were built ahead of time, and this site does not generate new ones. The requests were written in Korean and are translated here. The screens are in Korean.',
    casesLabel: 'Pick a request to compare',
    more: 'Show the rest of the request',
    less: 'Hide the rest',
    common: 'The request ended with these conditions: a single index.html file, with no external libraries, CDNs or image files.',
    baseline: 'Without suta',
    suta: 'With suta',
    sideLabel: 'Screen to view',
    live: 'Try both screens',
    liveNow: 'Both screens are live now.',
    tryHere: 'Try it',
    reset: 'Start over',
    skip: 'Skip the screens',
    scaled: (percent: number) => `The 1280px screen is shown at ${percent}%. If your browser is at least 1280px wide, open it in a new tab for the original size.`,
    open: 'Open in a new tab',
    openLabel: (side: string) => `Open in a new tab: ${side}`,
    frameTitle: ({ name, side }: { name: string; side: string }) => `${name}, ${side}`,
    shotAlt: ({ name, side }: { name: string; side: string }) => `${name}, ${side}. Press to use it`,
    factsTitle: 'Measured',
    rows: (facts: CaseFacts): Row[] => [
      ...(facts.baseline.checks ? [{ label: 'Interaction checks passed', ...pair({ facts, read: (run) => (run.checks ? `${run.checks[0]}/${run.checks[1]}` : '') }) }] : []),
      ...(hasAny({ facts, key: 'axe' }) ? [{ label: 'Accessibility violations (axe)', ...pair({ facts, read: (run) => `${run.axe}` }) }] : []),
      ...(hasAny({ facts, key: 'tinyText' }) ? [{ label: 'Text under 12px', ...pair({ facts, read: (run) => `${run.tinyText}` }) }] : []),
      { label: 'Generation time', ...pair({ facts, read: (run) => `${run.seconds} s` }) },
      { label: 'Cost', ...pair({ facts, read: (run) => `$${run.costUsd.toFixed(2)}` }) },
    ],
    zeros: (facts: CaseFacts): string =>
      hasAny({ facts, key: 'axe' })
        ? ''
        : hasAny({ facts, key: 'tinyText' })
          ? 'Accessibility violations (axe) are 0 on both sides.'
          : 'Accessibility violations (axe) and text under 12px are 0 on both sides.',
    checksNote: 'Interaction checks try things like focus, Esc, repeated taps, drags and long names in a real browser. Across the three requests we checked this way (cart, my bookings, team members), 63/67 passed without suta and 64/67 with suta. With one run per screen, a gap this small does not show that either side is better.',
    missedTitle: 'See what they missed',
    checkedTitle: 'See what was checked',
    missedLabel: { baseline: 'What the screen without suta missed', suta: 'What the suta screen missed' } as Record<Condition, string>,
    limits: (version: string) => `Built with Claude Opus 5.6 in December 2026. The suta side used ${version}. The screens without suta were built earlier and kept as they are. Only the suta screens were rebuilt with the new version. Same model and settings, one run per condition, and each screen is the first run that finished on that version. One run is not enough to generalize.`,
    versions: { 'interaction-v0360': 'suta 0.36.0', 'real-app-v0360': 'a development build of suta 0.36.0' } as Record<string, string>,
    names: { 'interaction-v0360': 'suta 0.36.0', 'real-app-v0360': 'suta 0.36.0 dev build' } as Record<string, string>,
    remade: { 'interaction-v0360': 'The same three screens from an earlier 0.36.0 development build passed 61/67 interaction checks. We fixed how dialogs close and rebuilt them. The rebuilt screens are shown here.' } as Record<string, string>,
    sourceLink: 'Method and full results',
    sourceHref: `${REPO_BLOB}/docs/comparisons.en.md`,
    walkingLink: 'A walking rewards app, built twice per side (suta 0.11.0)',
    walkingHref: `${REPO_BLOB}/docs/comparisons.en.md#mobile-web-app-walking-rewards-gamification`,
    cases: {
      'cart-edit': {
        name: 'Cart',
        request: 'Build the cart screen of a pickup app for a side-dish shop, mobile first.',
        rest: 'Each item in the cart shows its name, options, quantity and price, and the quantity can be changed in place. Swiping a row to the left deletes it, and a notice with an undo button shows for a moment. “Change options” opens a bottom sheet to pick the size (300g or 500g) and the spice level (mild, medium or hot), and the sheet can also be dragged down to close. The total and an order button sit at the bottom. Pressing the order button waits about 1.5 seconds for the server and then shows that the order is complete (the server is simulated).\n\n(The names and prices of the 5 items are left out here)',
        missed: {
          baseline: ['With a 60-character name that has no spaces, the close button of the options sheet is pushed off screen.', 'Pressing the options button within 0.2 seconds of closing the sheet does nothing.'],
          suta: ['With a 60-character name that has no spaces, the close button of the options sheet is pushed off screen.'],
        },
        tryIt: { text: 'Swipe a row all the way left to delete it, then undo.', ko: '되돌리기' },
      },
      'my-bookings': {
        name: 'My bookings',
        request: 'Build the “My bookings” screen of a hair salon booking app, mobile first.',
        rest: 'Upcoming and past bookings are split into tabs. Each booking shows the salon, the service, the designer, the date and time, and the price. Upcoming bookings can be rescheduled or canceled. Rescheduling opens a bottom sheet to pick and save a date and time, and the sheet can also be dragged down to close. Canceling asks for confirmation. Both wait about 1.5 seconds for the server, then update the screen and show a notice (the server is simulated).\n\nFill in 2 upcoming and about 4 past bookings.',
        missed: {
          baseline: ['Pressing reschedule within 0.2 seconds of closing the sheet does nothing.', 'Pressing cancel within 0.2 seconds of closing the confirmation does nothing either.'],
          suta: ['Pressing reschedule within 0.2 seconds of closing the sheet does nothing.', 'Pressing cancel within 0.2 seconds of closing the confirmation does nothing either.'],
        },
        tryIt: { text: 'Reschedule a booking to another time and save it.', ko: '시간 변경' },
      },
      'team-members': {
        name: 'Team members',
        request: 'Build a team management page for an internal work tool, desktop first. It must also work on mobile.',
        rest: 'The table shows each member’s name, email, role (admin, editor or view only), status (active or invited) and last visit, with about 12 people. Each row has a “more” menu to change the role or remove the member, and removing asks for confirmation. The invite button opens a dialog for an email and a role. Sending waits about 1.5 seconds for the server, then adds the row and shows a notice (the server is simulated).',
        tryIt: { text: 'Invite someone by email.', ko: '팀원 초대' },
      },
      'noodle-home-full': {
        name: 'Order app home',
        request: 'Build the home screen of a pickup order app for a noodle shop, mobile first.',
        rest: 'Show the shop name, a 4.8 rating, 1,284 reviews and a pickup time of about 15 minutes at the top. The menu can be searched and filtered by category (all, noodles, knife-cut noodles, dumplings, sides). It is sorted by most ordered by default and can switch to most reviewed or lowest price. Show the rank of the top three. Each item has a photo, a name and a price and can be added to the cart. Discounted items also show the rate and the original price.\n\n(Prices, order counts, review counts, notes and photo file names for the 9 items are left out here)\n\nThe cart already holds one order each of anchovy-broth noodles and dumplings. The number of items and the total must be visible, with a way to go straight to ordering. The bottom menu is Home, Search, Orders, Saved and My page, and the current tab is Home.',
        common: 'The request ended with these conditions: a single index.html file, with no external libraries or CDNs, using only the photos supplied in the work folder.',
        tryIt: { text: 'Pick the dumplings category and add one more to the cart.', ko: '만두' },
      },
      'budget-month': {
        name: 'Budget summary',
        request: 'Build the “This month” summary screen of a budgeting app, mobile first.',
        rest: 'Today is November 24. One screen must show how much came in and went out this month, how much budget is left, which categories took the most, and which ones went over budget. It should be possible to go back to earlier months. Recent entries link to the full list, and the bottom menu is Home, Entries, Stats, Assets and Settings.\n\n(Income, spending, category budgets and recent entries are left out here)',
        tryIt: { text: 'Go back to the previous month.' },
      },
      dashboard: {
        name: 'Seller dashboard',
        request: 'Build the first screen of a seller dashboard for an online shop.',
        rest: 'Include key figures such as today’s sales, orders and visitors, a list of recent orders, and a bar chart of this week’s sales (in CSS). Support both desktop and mobile.',
        tryIt: { text: 'See whether today’s sales and the trend of the week read at a glance.' },
      },
    } as Record<CaseId, CaseText>,
  },
})
