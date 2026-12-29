import { defineCopy } from '../demoLang'

/* 첫 화면의 글 두 벌. 요청문은 한국어가 원문이고 영어는 옮긴 것이다 — 결과 화면이 한국어이므로 영어 화면에 그 사실을 적는다(translated).
 * **…**는 화면에서 가장 커진 문장(밝게), [[…]]는 줄을 바꾸지 않는 묶음이다. RichText.tsx가 읽는다.
 * 닫는 따옴표와 조사 사이의 \u2060(보이지 않는 이음)은 조사가 줄 머리로 넘어가지 않게 한다.
 * 사실만 적는다: 여섯 화면은 2026-12-27에 suta 개발판으로 요청마다 한 번씩 만든 첫 결과이고, suta 없이 만든 짝은 없다 */

export const REPO_URL = 'https://github.com/Guksu/suta'
export const REPO_BLOB = `${REPO_URL}/blob/main`
export const INSTALL_COMMANDS = '/plugin marketplace add Guksu/suta\n/plugin install suta@suta'

export type AskId = 'flower' | 'clay' | 'oil' | 'book' | 'swim' | 'dog'
/** 결과 화면을 여는 주소 — demo/public/runs에 처음 나온 파일 그대로 있다 */
export const runUrl = (id: AskId) => `${import.meta.env.BASE_URL}runs/${id}/${ASKS.find((ask) => ask.id === id)?.web ? 'index' : 'home'}.html`
/** web: 폭 전체 그림의 원본 크기. 없으면 앱이라 화면 세 장을 나란히 둔다 */
export const ASKS: { id: AskId; web?: { height: number; phone: number } }[] = [
  { id: 'flower', web: { height: 640, phone: 1488 } },
  { id: 'clay', web: { height: 720, phone: 1688 } },
  { id: 'oil', web: { height: 700, phone: 1688 } },
  { id: 'book' },
  { id: 'swim' },
  { id: 'dog' },
]
export const isAskId = (id: unknown): id is AskId => ASKS.some((ask) => ask.id === id)

type AskText = {
  name: string
  /** 요청문의 첫 문장 — 첫 화면의 제목이다 */
  ask: string
  rest: string
  /** 앱 화면 세 장이 무엇인지 */
  say?: string
  alts: string[]
}

export type DeskId = 'depot' | 'garage' | 'theater' | 'kitchen' | 'vet' | 'tools'
export const DESKS: DeskId[] = ['depot', 'garage', 'theater', 'kitchen', 'vet', 'tools']

type Count = { all: number; core: number; specialty: number }

export const HOME_COPY = defineCopy({
  ko: {
    title: 'suta, Claude Code와 Codex에 설치하는 UI 스킬',
    skip: '첫 화면 건너뛰기',
    sayJoin: '는',
    say: 'Claude Code가 만드는 화면에서 AI 티를 줄이는 [[스킬입니다.]] [[설치하고 이렇게 적었습니다.]]',
    navLabel: '이 쪽의 구역',
    barLabel: '위에 붙은 메뉴',
    navWorks: '만든 화면',
    navTwo: '두 결과',
    navInstall: '설치',
    navPatterns: '패턴',
    patternsTitle: (n: number) => `패턴 ${n}종`,
    copyInstall: '설치 명령 복사',
    phoneNote: '요청문의 첫 문장입니다. 사진도 함께 주었습니다.',
    seeAll: '전부 보기',
    picksLabel: '요청 고르기',
    asks: {
      flower: {
        name: '꽃집',
        ask: '부산 전포동의 꽃집 “아침꽃” 홈페이지를 만들어 주세요.',
        rest: '꽃다발 종류와 가격을 보고 전화나 온라인으로 픽업을 주문할 수 있으면 돼요. 새벽 3시에 꽃시장에 다녀와서 그날 들어온 꽃만 쓰고, 다 팔리면 문을 닫아요. 수요일부터 일요일까지 10시에 열어요. 꽃다발은 25,000원, 38,000원, 55,000원 세 가지 크기예요. **포장지는 신문지 한 가지만 써요.** 실제 가게가 아니라 견본이에요.',
        alts: ['꽃집 아침꽃 홈페이지. 신문지 위에 모란과 장미와 튤립이 놓여 있고 가게 이름이 화면 절반 크기로 적혀 있다.'],
      },
      clay: {
        name: '도자기 공방',
        ask: '이천의 도자기 공방 “흙손”\u2060의 하루 수업 예약 사이트를 만들어 주세요.',
        rest: '물레 수업과 접시 만들기 두 가지가 있고, **날짜와 시간, 인원을 골라 예약해요.** 실제 공방이 아니라 견본이에요.',
        alts: ['도자기 공방 흙손의 예약 사이트. 물레를 배우는 날 1월 2일과 그 사발이 가마에서 나오는 날 1월 23일이 크게 적혀 있고, 아래에 빚는 사발과 구운 사발 사진이 나란히 있다.'],
      },
      oil: {
        name: '참기름',
        ask: '“방앗간집” 참기름을 파는 소개 페이지를 만들어 주세요.',
        rest: '예천 참깨를 주문받은 날 볶아서 짜고, **병에 짠 날짜를 적어요.** 180ml 한 병에 24,000원, 두 병이면 45,000원이고 배송비는 무료예요. 한 병에 참깨 480g이 들어가요. 뚜껑을 열면 두 달 안에 먹어야 해요. 페이지에서 바로 수량을 고르고 주문할 수 있으면 좋겠어요. 실제 상품이 아니라 견본이에요.',
        alts: ['참기름 소개 페이지. 분홍 바탕에 오늘 날짜 12와 27이 화면 높이의 절반 크기로 서 있고 그 사이에 참기름 병이 놓여 있다.'],
      },
      book: {
        name: '도서관 앱',
        ask: '동네 도서관 앱 “가람도서관”\u2060을 만들어 주세요.',
        say: '홈, 다음 화면, 한 번 누른 뒤의 화면입니다.',
        rest: '화면은 홈과 책 한 권의 상세 두 장이면 돼요. 빌린 책이 언제까지인지 보고 한 번 연장할 수 있어야 해요. 한 번에 다섯 권까지 14일 동안 빌리고, 연장하면 7일이 늘어요. 예약한 책이 들어오면 사흘 동안 맡아 둬요. **지금은 네 권을 빌렸고 한 권이 내일까지예요.** 예약한 책 한 권이 오늘 들어왔어요. 책 찾기와 지난 기록으로 갈 수 있어야 해요. 실제 도서관이 아니라 견본이에요.',
        alts: ['도서관 앱 홈. 빌린 책 네 권이 책장에 꽂혀 있고 내일까지라고 크게 적혀 있다.', '책 상세. 반납표에 빌린 날 11.26과 돌려주는 날 12.10이 도장으로 찍혀 있다.', '연장한 뒤의 책 상세. 반납표에 새 날짜 12.17이 찍혀 있다.'],
      },
      swim: {
        name: '수영장 앱',
        ask: '구립 수영장의 자유수영 앱을 만들어 주세요.',
        say: '홈, 다음 화면, 한 번 누른 뒤의 화면입니다.',
        rest: '**오늘 언제 수영할 수 있는지** 보고 표를 사요. 화면은 홈과 표를 사는 화면 두 장이에요. 실제 수영장이 아니라 견본이에요.',
        alts: ['수영장 앱 홈. 레인마다 오늘 시각과 남은 자리나 매진이 적혀 있다.', '표 사기 화면. 14:00 표의 인원을 고른다.', '산 표. 바코드와 번호 0417이 있고 표 1장이라고 적혀 있다.'],
      },
      dog: {
        name: '유치원 앱',
        ask: '강아지를 낮 동안 맡기는 유치원 앱 “낮잠강아지”\u2060를 만들어 주세요.',
        say: '홈, 다음 화면, 그 화면을 더 내린 모습입니다.',
        rest: '화면은 홈과 오늘 하루를 자세히 보는 화면 두 장이에요. **우리 강아지 보리(다섯 살 믹스견, 8.2kg)가 지금 뭐 하는지,** 밥을 먹었는지, 잘 놀았는지 보고 싶어요. 아침 8시 30분에 데려다주고 저녁 7시까지 데리러 가요. 선생님이 사진을 하루 예닐곱 장 올려 주고 한마디씩 적어 줘요. 다음에 맡길 날도 예약해요. 실제 유치원이 아니라 견본이에요.',
        alts: ['강아지 유치원 앱 홈. 자는 강아지 사진 위에 40분째 낮잠이라고 적혀 있다.', '오늘 하루 화면. 35분 걷고 52분 뛰고 80g 다 먹고 40분째 자는 중이라고 적혀 있다.', '오늘 하루의 놀이 구역. 두 강아지 사진 위에 52분이 크게 적혀 있다.'],
      },
    } as Record<AskId, AskText>,
    screens: (name: string) => `${name} 화면 세 장`,
    openWeb: '이 홈페이지 직접 열어 보기',
    openApp: '이 앱 직접 열어 보기',
    made: '2026년 12월 27일에 suta 개발판으로 만들었습니다. 요청문과 사진, 공통 작업 조건(정적 HTML, 앱은 390×844)을 주고 처음 나온 결과입니다. Claude Code가 스스로 화면을 찍어 보며 고쳤고, 사람은 고르거나 손보지 않았습니다.',
    translated: '',
    openHere: '직접 열어 보기',
    commandsLabel: '설치 명령',

    worksTitle: '이 두 문장이 이 구역이 됐습니다',
    quoteSizes: '꽃다발은 25,000원, 38,000원, 55,000원 [[세 가지 크기예요.]] **포장지는 신문지 한 가지만 써요.**',
    altSizes: '꽃집 홈페이지의 가격 구역. 신문지 반 장, 한 장, 두 장으로 싼 꽃다발 셋이 크기순으로 서 있고 25,000원, 38,000원, 55,000원이 적혀 있다.',
    quotePlate: '물레 수업과 **접시 만들기** 두 가지가 있고, 날짜와 시간, 인원을 골라 예약해요.',
    altPlate: '도자기 공방 사이트의 접시 만들기 구역. 노란 접시 둘레에 점선이 있고 아래에 빚을 때 25cm, 구운 뒤 22cm라고 적혀 있다.',
    quoteGram: '**한 병에 참깨 480g이 들어가요.**',
    altGram: '참기름 소개 페이지의 가운데 구역. 볶은 참깨 한 더미 위에 짠 날짜를 적은 참기름 병 하나가 놓여 있다.',
    apps: '앱',
    appsLabel: '앱 세 개',
    appBefore: '이전 앱',
    appAfter: '다음 앱',
    quoteBook: '빌린 책이 언제까지인지 보고 **한 번 연장할 수 있어야 해요.**',
    altBook: ['도서관 앱 홈. 빌린 책 네 권이 책장에 꽂혀 있고 책마다 돌려줄 날이 붙어 있다. 아래에 내일까지라고 크게 적혀 있다.', '연장한 뒤의 책 상세. 반납표에 새 날짜 12.17이 도장으로 찍혀 있다.'],
    quoteSwim: '**오늘 언제 [[수영할 수 있는지]]** 보고 표를 사요.',
    altSwim: ['수영장 앱 홈. 수영장 레인마다 오늘 시각 14:00, 16:00, 19:00, 20:00과 남은 자리나 매진이 적혀 있다.', '산 표. 바코드와 번호 0417이 있고 표 1장이라고 적혀 있다.'],
    quoteDog: '…지금 뭐 하는지, **밥을 먹었는지, 잘 놀았는지** 보고 싶어요.',
    altDog: ['강아지 유치원 앱 홈. 자는 강아지 사진 위에 40분째 낮잠이라고 크게 적혀 있다.', '오늘 하루 화면. 35분 걷고 52분 뛰고 80g 다 먹고 40분째 자는 중이라고 적혀 있다.'],
    desk: '업무 도구',
    deskSay: '이 여섯 장은 요청 한 번의 결과가 아닙니다. suta 부품으로 손봐 가며 만든 견본입니다.',
    desksLabel: '업무 도구 고르기',
    deskView: '고른 업무 도구 화면',
    desks: {
      depot: ['택배 배차', '택배 배차 화면. 지도 위에 3호차의 배달 순서가 선으로 이어져 있고 아래에 차 네 대의 오후 시간표가 있다.'],
      garage: ['정비소 리프트', '정비소 리프트 화면. 리프트 여섯 대의 하루 일정이 시간표로 보이고 한 대가 14분 넘겼다고 적혀 있다.'],
      theater: ['소극장 매표소', '소극장 매표소의 좌석 화면. 빈자리와 팔린 자리가 좌석표에 있고 옮길 자리 네 칸이 파랗게 표시되어 있다.'],
      kitchen: ['분식집 주방', '분식집 주방 화면. 주문마다 기다린 시간과 만들 메뉴가 적혀 있고 17분 된 주문의 머리가 빨갛다.'],
      vet: ['동물병원 접수', '동물병원 접수 화면. 오늘 환자가 접수 대기부터 회복까지 다섯 칸에 나뉘어 있다.'],
      tools: ['공구 창고 재고', '공구 창고의 재고 화면. 물건마다 며칠 뒤에 떨어지는지 막대로 보인다.'],
    } as Record<DeskId, [name: string, alt: string]>,

    installLead: 'Claude Code에서 두 줄을 실행합니다.',
    copyCmd: '명령 복사',
    installNext: '그다음 만들고 싶은 화면을 적습니다.',
    mine: '동네 자전거 수리점 홈페이지를 만들어 주세요.',
    copyAsk: '요청 복사',
    installNote: '패턴 코드는 React와 순수 JS 두 벌이고, React 말고는 의존성이 없습니다. 플러그인으로 설치하면 에이전트가 파일을 고칠 때마다 화면 코드를 검사합니다. Codex 설치 방법은 {README}에 있습니다.',
    readmeFile: 'README.ko.md',
    copied: '복사됨',
    copyFail: '직접 골라 복사해 주세요',

    patSay: ({ core, specialty }: Count) => `밝은 이름은 자주 쓰는 핵심 ${core}종, 회색은 요청할 때만 쓰는 특수 ${specialty}종입니다.`,
    find: '이름이나 하려는 일',
    findLabel: '패턴 찾기',
    tiersLabel: '패턴 구분',
    tiers: ({ all, core, specialty }: Count) => ({ all: `전체 ${all}`, core: `핵심 ${core}`, specialty: `특수 ${specialty}` }),
    moreSpecialty: (n: number) => `특수 ${n}종 더 보기`,
    specialtyHead: (n: number) => `특수 ${n}종`,
    none: (query: string) => `“${query}”에 맞는 패턴이 없습니다.`,
    found: (n: number) => `${n}개`,
    preview: '고른 패턴 미리 보기',
    pause: '멈추기',
    play: '움직이기',
    credits: '사진·아이콘 출처',
  },
  en: {
    title: 'suta, a UI skill for Claude Code and Codex',
    skip: 'Skip the first screen',
    sayJoin: '',
    say: 'takes the AI look out of screens Claude Code builds. [[With it installed, I typed:]]',
    navLabel: 'Sections of this page',
    barLabel: 'Sticky menu',
    navWorks: 'Screens',
    navTwo: 'Two results',
    navInstall: 'Install',
    navPatterns: 'Patterns',
    patternsTitle: (n: number) => `${n} patterns`,
    copyInstall: 'Copy install command',
    phoneNote: 'First sentence, translated from Korean.',
    seeAll: 'Read it all',
    picksLabel: 'Pick a request',
    asks: {
      flower: {
        name: 'Florist',
        ask: 'Make a website for “Achimkkot” (아침꽃), a\u00a0flower shop in Jeonpo-dong, Busan.',
        rest: 'People should see the bouquets and prices and order a pickup by phone or online. We go to the flower market at 3 a.m., use only what came in that day, and close when it sells out. We open at 10, Wednesday to Sunday. Bouquets come in three sizes, 25,000, 38,000 and 55,000 won. **Newspaper is the only wrapping we use.** This is a sample, not a real shop.',
        alts: ['The Achimkkot website. Peonies, roses and tulips lie on newspaper and the shop name fills half the screen.'],
      },
      clay: {
        name: 'Pottery',
        ask: 'Make a one-day class booking site for “Heukson”, a\u00a0pottery studio in Icheon.',
        rest: 'There are two classes, wheel throwing and plate making, and **people pick a date, a time and the number of guests to book.** This is a sample, not a real studio.',
        alts: ['The Heukson booking site. The class day, January 2, and the day the bowl leaves the kiln, January 23, are set large above photos of the raw and the fired bowl.'],
      },
      oil: {
        name: 'Sesame oil',
        ask: 'Make a page that introduces and sells “Bangatganjip” sesame oil.',
        rest: 'We roast and press Yecheon sesame on the day of the order and **write the pressing date on the bottle.** One 180 ml bottle is 24,000 won, two are 45,000 won, and shipping is free. Each bottle takes 480 g of sesame. Once opened, it should be used within two months. People should pick a quantity and order right on the page. This is a sample, not a real product.',
        alts: ['The sesame oil page. Today’s date, 12 and 27, stands half a screen tall on pink with a bottle between the numbers.'],
      },
      book: {
        name: 'Library',
        ask: 'Make an app for “Garam Library”, a\u00a0neighborhood library in our town.',
        say: 'Home, the next screen, and the same screen after one tap.',
        rest: 'Two screens are enough, home and the detail of one book. I need to see when my books are due and extend each one once. I can borrow up to five books for 14 days, and extending adds 7. A reserved book is held for three days. **I have four books now and one is due tomorrow.** One reserved book came in today. I should be able to reach book search and past loans. This is a sample, not a real library.',
        alts: ['Library app home. Four borrowed books stand on a shelf with “due tomorrow” set large below.', 'Book detail. The date slip is stamped with the loan date 11.26 and the due date 12.10.', 'Book detail after extending. A new date, 12.17, is stamped on the slip.'],
      },
      swim: {
        name: 'Pool',
        ask: 'Make a free-swim app for the public swimming pool run by our district.',
        say: 'Home, the next screen, and the ticket after one tap.',
        rest: 'I check **when I can swim today** and buy a ticket. There are two screens, home and the one for buying a ticket. This is a sample, not a real pool.',
        alts: ['Pool app home. Each lane carries one of today’s times and the places left, or that it is sold out.', 'Buying a ticket. The number of people for 14:00 is being picked.', 'The ticket for one person, with a barcode and the number 0417.'],
      },
      dog: {
        name: 'Dog care',
        ask: 'Make an app for “Naptime Puppy”, a\u00a0daycare for\u00a0dogs.',
        say: 'Home, the next screen, and further down that screen.',
        rest: 'There are two screens, home and a closer look at today. I want to see **what our dog Bori (a five-year-old mix, 8.2 kg) is doing now,** whether she ate and whether she played well. We drop her off at 8:30 and pick her up by 7. The teacher posts six or seven photos a day with a short note on each. We also book her next day. This is a sample, not a real daycare.',
        alts: ['Dog daycare app home. “Napping for 40 minutes” is set over a photo of a sleeping dog.', 'Today. It says she walked 35 minutes, ran 52 minutes, ate all 80 g and has slept for 40 minutes.', 'The play part of today. “52 minutes” is set large over a photo of two dogs.'],
      },
    },
    screens: (name: string) => `Three screens of the ${name} app`,
    openWeb: 'Open this website',
    openApp: 'Open this app',
    made: 'Built on December 27, 2026 with a development build of suta. Each one is the first result from a request, a set of photos and shared working conditions (static HTML, and 390×844 for the apps). Claude Code took its own screenshots and fixed what it saw. Nobody picked or retouched the screens.',
    translated: '(Translated from Korean. The screens are in Korean.)',
    openHere: 'Open it',
    commandsLabel: 'Install commands',

    worksTitle: 'These two sentences became this section',
    quoteSizes: 'Bouquets come in three sizes, 25,000, 38,000 and 55,000 won. **Newspaper is the only wrapping we use.**',
    altSizes: 'The price section of the flower shop site. Three bouquets wrapped in half a sheet, one sheet and two sheets of newspaper stand in order of size with their prices.',
    quotePlate: 'There are two classes, wheel throwing and **plate making**, and people pick a date, a time and the number of guests to book.',
    altPlate: 'The plate-making section of the pottery studio site. A dotted line circles a yellow plate, marked 25 cm when shaped and 22 cm once fired.',
    quoteGram: '**Each bottle takes 480 g of sesame.**',
    altGram: 'The middle of the sesame oil page. One bottle with a handwritten pressing date lies on a heap of roasted sesame.',
    apps: 'Apps',
    appsLabel: 'Three apps',
    appBefore: 'Previous app',
    appAfter: 'Next app',
    quoteBook: 'I need to see when my books are due and **extend each one once.**',
    altBook: ['Library app home. Four borrowed books on a shelf with a return date under each, and “due tomorrow” set large.', 'Book detail after extending. The new date, 12.17, is stamped on the date slip.'],
    quoteSwim: 'I check **when I can swim today** and buy a ticket.',
    altSwim: ['Pool app home. Each lane carries one of today’s times, 14:00, 16:00, 19:00 and 20:00, and the places left, or that it is sold out.', 'The ticket for one person, with a barcode and the number 0417.'],
    quoteDog: '…is doing now, **whether she ate and whether she played well.**',
    altDog: ['Dog daycare app home. “Napping for 40 minutes” is set over a photo of a sleeping dog.', 'Today. It says she walked 35 minutes, ran 52 minutes, ate all 80 g and has slept for 40 minutes.'],
    desk: 'Work tools',
    deskSay: 'These six are not the result of a single request. They are samples built from suta parts over several rounds of fixes.',
    desksLabel: 'Pick a work tool',
    deskView: 'The work tool you picked',
    desks: {
      depot: ['Parcel dispatch', 'Parcel dispatch. Van 3’s delivery order is drawn as a line on a map, above an afternoon timetable for four vans.'],
      garage: ['Garage lifts', 'Garage lifts. Six lifts and their day are laid out as a timetable, and one is marked 14 minutes over.'],
      theater: ['Theater box office', 'Theater box office. Free and sold seats on a seat map, with four seats to move to marked in blue.'],
      kitchen: ['Snack bar kitchen', 'Snack bar kitchen. Each order shows how long it has waited and what to cook. The 17-minute order has a red header.'],
      vet: ['Vet reception', 'Vet reception. Today’s patients sit in five columns, from waiting to recovery.'],
      tools: ['Tool store stock', 'Tool store stock. A bar for each item shows how many days are left before it runs out.'],
    },

    installLead: 'Run these two lines in Claude Code.',
    copyCmd: 'Copy commands',
    installNext: 'Then type the screen you want.',
    mine: 'Make a website for a neighborhood bicycle repair shop.',
    copyAsk: 'Copy request',
    installNote: 'The pattern code comes in React and in plain JavaScript, with no dependencies other than React. Installed as a plugin, suta checks the screen code each time the agent edits a file. For Codex, see the {README}.',
    readmeFile: 'README.md',
    copied: 'Copied',
    copyFail: 'Select and copy it by hand',

    patSay: ({ core, specialty }: Count) => `The brighter names are the ${core} core patterns you will use often. The gray ones are the ${specialty} specialty patterns, used only when asked for.`,
    find: 'Name or what it does',
    findLabel: 'Find a pattern',
    tiersLabel: 'Pattern tier',
    tiers: ({ all, core, specialty }: Count) => ({ all: `All ${all}`, core: `Core ${core}`, specialty: `Specialty ${specialty}` }),
    moreSpecialty: (n: number) => `Show ${n} specialty patterns`,
    specialtyHead: (n: number) => `Specialty ${n}`,
    none: (query: string) => `No pattern matches “${query}”.`,
    found: (n: number) => `${n} found`,
    preview: 'Preview of the pattern',
    pause: 'Pause',
    play: 'Play',
    credits: 'Photo and icon credits',
  },
})

export type HomeText = (typeof HOME_COPY)['ko' | 'en']
