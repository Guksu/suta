# 학습 홈·커뮤니티 부품 (0.29.0)

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-02 |
| 작성 | Claude Code |
| 관련 경로 | `skills/suta/patterns/screen-kit/assets/screen-kit-learn.css`·`screen-kit-community.css`·`ScreenKitLearn.tsx`·`ScreenKitCommunity.tsx`·`learnProgress.ts`·`communityFeed.ts`(새 파일), `ringGeometry.ts`·`carouselCore.ts`(공유 코어 사본, 새 파일), `ScreenKitDashboard.tsx`·`screen-kit-app.css`, `skills/suta/patterns/screen-kit/PATTERN.md`·`references/markup.md`, `skills/suta/patterns/progress-ring/assets/ringGeometry.ts`·`carousel/assets/carouselCore.ts`(공유 코어 머리줄), `skills/suta/patterns/layout-principles/assets/icons.ts`·`PATTERN.md`·`references/screen-conventions.md`·`tone.md`, `skills/suta/patterns/layout-audit/assets/auditLayout.ts`·`PATTERN.md`, `skills/suta/SKILL.md`, `skills/suta/references/defaults.md`·`checklist.md`·`design.md`·`catalog.md`, `demo/src/demos/screen-kit/LearnScreen.tsx`·`CourseScreen.tsx`·`CommunityScreen.tsx`·`PostScreen.tsx`·`courseData.ts`·`communityData.ts`(새 파일)·`ScreenKitDemo.tsx`·`screen-kit-demo.css`, `demo/src/demos/index.ts`, `demo/src/tests/learnProgress.test.ts`·`communityFeed.test.ts`·`screenKitLearnCommunity.test.tsx`(새 파일)·`screenKitScreens.test.tsx`·`screenKitDesk.test.tsx`·`icons.test.tsx`·`auditLayout.test.ts`, `evals/selection/screen-kit.json`, 매니페스트 3개, README 2벌, `docs/guide.md`·`guide.en.md`, `docs/worklog/assets/2026-12-02-learning-community.jpg` |

## 1. 개요

커머스 밖 진단(`2026-12-01-breadth-diagnosis.md`)에서 학습 홈과 커뮤니티는 suta 판이 깔끔했지만 기준 판보다 평평했다. `screen-kit`이 커머스 화면과 데스크톱 업무 도구만 덮어서다. 조사(`docs/research/2026-12-02-learning-community.md`) 7절의 부품 후보 L1~L7·C1~C9로 그린 초안을 사용자가 승인했다. 그 초안을 사용자 결정 네 가지대로 복사해 쓰는 `screen-kit` 부품으로 옮겼다.

사용자 결정(초안에서 고른 것):

1. 이어서 하기 카드는 A — 강조색(받은 브랜드색, 없으면 거의 검정)으로 채우고 흰 글자·흰 버튼. "강조색 채움은 주 행동·고른 것·작은 표식에만"의 확장으로 적는다(카드 전체가 주 행동). 화면에 하나.
2. 연속 학습 불꽃은 보상 색 동 — `--color-reward-bronze` 채움 + `--color-reward-bronze-ink` 윤곽. 보상 색 예외 목록에 "연속 학습 불꽃"을 더한다.
3. 아바타가 없으면 X — 회색 원 + 사람 선 아이콘(글쓴이 40·댓글 32·답글 24). "이름 첫 글자 원 같은 정보 없는 꾸밈 칸을 두지 않는다"와 같은 문장으로 예외를 적는다.
4. 오늘 목표 링과 레슨 칸 막대를 둘 다 둔다.

초안에서 함께 정한 것: 사진이 없는 글은 썸네일 자리가 없다. 강의 표지는 받은 것만 둔다. 분류마다 색 꼬리표를 달지 않는다. 반응 수는 회색 윤곽선 아이콘 + 숫자이고, 빨강은 내가 누른 공감에만 쓴다.

## 2. 작업내용

### 부품

**학습 홈·코스 상세** — `screen-kit-learn.css`(클래스 `kit-learn-*`)

- L1 연속 기록 표식: 채운 `flame` 20 + 숫자 17/800 + "일" 14/600, 누르는 영역 44.
  - 불꽃 색은 내부 변수 `--_kit-flame`·`--_kit-flame-ink`(동 채움·잉크)다.
  - 보이는 숫자가 버튼 이름 안에 낱말로 들게 낭독 이름을 쓴다.
- L2 오늘 목표: 진행 링 96(선 10, 채움은 주 글자색, `role="progressbar"`) + 남은 것 20/800 + 마감 한 줄.
- L3 이어서 하기 카드: 강조색 채움, 모서리 16, 안쪽 20.
  - 순서: 윗줄 13/600 흰 70% → 레슨 이름 24/800 → 칸 막대 6 → 메타 14 → 흰 버튼 52.
  - 버튼은 바탕 파일의 `.kit-button`을 쓰고 색만 뒤집는다. 포커스 링도 뒤집는다(`--focus-ring-color-inverse`).
  - 지금 칸의 절반은 그라데이션이 아니라 반쪽 면(`::before`)이다.
  - 받은 표지만 왼쪽 위 64.
- L4 요일 줄: 원 32. 한 날 채움 + 체크, 오늘 2px 고리, 놓친 날 회색, 앞으로 옅은 선.
- L5 강의 진도 행: 받은 표지만 96×54, 이름 16/700, "46%" + 막대 4, 다 들었으면 "수강 완료".
- L6 단원 묶음·레슨 행: 단원 머리는 제목 안의 버튼(`aria-expanded`)이다.
  - 레슨 행 48의 상태는 완료·지금(`aria-current="step"`)·남음·잠김(링크 아님) 넷이다.
  - 상태 원을 24 칸 가운데에 두어 단원 번호 칸과 같은 세로선에, 레슨 이름은 단원 이름과 같은 선(56)에 선다.
- L7 복습 칩 32.
- 주간 막대 + 목표선: 대시보드 파일의 `.kit-chart`를 그대로 쓴다. `BarChart`에 `max`(축의 위 끝)를 더했다.
- 학습 홈 판: DOM은 넓은 화면 순서(본문 열 → 옆 열)다.
  - 좁으면 `display: contents` + `data-order`로 초안 순서(목표 → 이어서 하기 → 요일 → 코스 → 복습 → 주간)에 놓는다.
  - 옆 열에는 누르는 것이 없어 Tab 순서가 두 폭에서 보이는 순서와 같다.
  - 화면 틀 960 이상이면 1120 가운데, 본문 | 360이다.

**커뮤니티 목록·글 상세** — `screen-kit-community.css`(클래스 `kit-comm-*`)

- C1 글 행: 분류 13 → 제목 16/700 → 첫 줄 14 → 메타 13 ↔ 회색 반응 수.
- C2: 받은 사진이 있는 글만 72 + "+N".
- C3 작성자 줄과 아바타 40/32/24: 받은 사진, 없으면 회색 원 + `user`.
- C4 반응 막대: 공감 토글 윤곽선 36.
  - 누르면 하트만 `--color-danger` 채움이다.
  - 방금 누른 때만 한 번 튄다(`transform`, 350ms, 동작 줄이기에서 끈다).
- C5 댓글과 답글(44 들여쓰기, "글쓴이" 칩).
- C6 인기 글: 상자 없이 순위 숫자 20/800.
- C7 글쓰기 알약 52: 목록 끝의 sticky라 끝에서 글을 가리지 않는다.
- C8 글 사진 묶음: 1장 4:3, 2장 1:1, 3장부터 넘기는 줄 240 + "1/3".
  - 키보드 화살표·Home·End로 넘긴다.
  - 손으로 넘긴 자리에서 이어 넘긴다(`carouselCore.ts`의 `observeActiveSlide`).
- C9 댓글 입력 바 64:
  - 초안은 고정 바 + 아래 여백이었다. 데모의 390×760 틀에서 공감 버튼이 바 밑에 들어갔다(반응 막대 680~764, 바 696~760).
  - 그래서 바를 기본으로 본문 끝 제자리에 둔다. React의 `Composer`는 반응 막대(`anchor`)가 바 높이만큼 올라간 뒤에만 `data-docked`(sticky)를 단다(`composerDock`).
  - 스크롤은 문서에서 capture로 듣는다. 틀 폭을 휴대폰 ↔ 넓게로 바꿔 스크롤 칸이 바뀌어도 맞게 잰다.

### 코어 — 테스트를 먼저 쓰고 실패를 확인했다

- `learnProgress.ts`(26개, `learnProgress.test.ts`)
  - `goalProgress`: 진행률·남은 양. 올려 센다 — 7.5분이면 13분 더. NaN·음수·목표 0을 막는다.
  - `ringStroke`, `lessonSegments`, `percentOf`(내림 — 199/200은 99%).
  - `streakOf`: 오늘 아직이면 어제까지, 오늘 하면 며칠, 최장. 중복·순서를 무시한다.
  - `weekRow`: 월요일 시작.
  - `curriculum`: 지금 단원 뒤는 잠김, `lockUnits: false`, 다 끝내면 `current: null`.
  - `goalLineShare`: 목표가 가장 큰 값보다 크면 축을 목표까지 늘린다.
- `communityFeed.ts`(18개, `communityFeed.test.ts`)
  - `thumbCount`, `photoLayout`, `photoPill`
  - `photoKey`: 끝에서 멈춘다, rtl, 다른 키 무시.
  - `toggleLike`(0 아래로 내려가지 않는다), `composerDock`, `canSend`, `hiddenComments`, `rankBy`(안정 정렬, 원본 불변).
- `barShare`·`BarChart`의 `max`: `screenKitScreens.test.tsx`에 2개.
- 공유 코어
  - `progress-ring/assets/ringGeometry.ts`·`carousel/assets/carouselCore.ts`의 첫 줄에 `@shared-core` 머리줄을 달았다.
  - `screen-kit/assets/`에 같은 파일을 복사했다. `validateSkills`가 바이트로 비교한다.
  - `like-pop`의 하트 팝은 가져오지 않고 같은 꼴을 CSS 키프레임으로 그렸다. 하트 그림과 문구가 달라서다.
- 컴포넌트·CSS 테스트 28개(`screenKitLearnCommunity.test.tsx`)
  - 이름·역할: 연속 기록 이름, 링 `progressbar`, 칸 막대 `img`, 요일 `aria-current="date"`, 단원 `aria-expanded`·`aria-controls`, 잠긴 레슨 링크 아님.
  - 받은 것만: 표지·썸네일은 받은 것만, 아바타에 글자 없음.
  - 사진 줄: 1·2장은 포커스 없음, 3장부터 `tabindex` + "n/3".
  - 공감 토글: 이름 "공감 31", `data-pop`.
  - 입력 바: 등록 잠금·다듬기·비우기, `anchor`가 있으면 재기 전에 붙지 않는다.
  - CSS
    - 기존 부품을 다시 정의하지 않는다.
    - 새 `--color-*` 토큰이 없다.
    - 카드는 강조색 채움, 포커스 링은 뒤집는다.
    - 불꽃은 동 두 톤이다.
    - 빨강은 누른 공감 하나뿐이다.
    - 동작 줄이기 블록이 있다.
    - 입력 바는 붙었을 때만 sticky다.
- `screenKitDesk.test.tsx`의 "한 파일로 합쳐 옮겨도 검사 경고 0"에 새 CSS 두 파일을 더했다(10개 파일).

### 아이콘·검사 규칙

- `icons.ts`에 Lucide v0.469.0 `pencil`을 더했다(78 → 79). 나머지(`flame`·`play`·`check`·`lock`·`user`·`bookmark`·`share`·`message`·`heart`·`more`)는 이미 있었다. 테스트 1개.
- `hue-count`의 보상 색 변수 이름에 `flame`·`streak`을 더했다.
  - `auditLayout.ts`의 `REWARD_VAR`를 바꿨다. 먼저 테스트 1개를 쓰고 실패를 확인했다.
  - 합친 CSS에서 불꽃의 대체값 `#e07f42`가 주황 계열로 세어져 warn이 났던 것이 계기다.

### 같은 문장으로 넣은 규칙

- **불꽃**: "연속 학습 불꽃(`flame`)도 보상 그림이다 — 동 채움(`--color-reward-bronze`) + 같은 계열 잉크 윤곽(`--color-reward-bronze-ink`)으로 그리고, 이모지 불꽃은 쓰지 않는다."
  - 넣은 곳: `tone.md` 2절, `screen-conventions.md` 게이미피케이션 색·학습 홈 색, `defaults.md` 4절 보상 행·5절 학습 홈 행, `checklist.md` 학습 홈, `screen-kit/PATTERN.md` 꼴 문단.
  - 보상 그림 목록은 한 문구로 맞췄다: "메달·트로피·코인·순위 1~3위 표시·축하의 보상 그림·연속 학습 불꽃". 넣은 곳은 `tone.md` 2절 머리·"그림에만 쓴다", `screen-conventions.md` 게이미피케이션, `defaults.md` 덜어내기·보상 색 값, `layout-audit/PATTERN.md` hue-count, `auditLayout.ts` 주석.
- **아바타**: "단, 커뮤니티 글쓴이 줄·댓글의 아바타 자리는 실제 제품이 지키는 구조 자리라 둔다 — 받은 사진, 없으면 옅은 회색 원 + 사람 선 아이콘(`user`)이고, 이름 첫 글자·색은 넣지 않는다."
  - 넣은 곳은 이름 첫 글자 원 규칙이 있는 문서 모두다: `SKILL.md` 절차 4, `screen-kit/PATTERN.md` 데스크 꼴·학습 커뮤니티 꼴·주의사항, `screen-conventions.md` 목록·피드·관리 표·커뮤니티 글 상세, `defaults.md` 관리 표의 표시·커뮤니티 행, `checklist.md` 관리 표·커뮤니티.
- **이어서 하기 카드**: "이어서 하기 카드(학습 홈)는 덩어리 전체가 주 행동이라 주 행동 버튼의 확장으로 강조색을 채운다 — 화면에 하나만."
  - 넣은 곳은 채움 규칙이 있는 문서 모두다: `SKILL.md` 절차 4, `tone.md` 채움 규칙, `screen-conventions.md` 모든 화면 공통·학습 홈, `defaults.md` 채움 규칙·학습 홈 행, `checklist.md` 기준 없을 때·학습 홈, `screen-kit/PATTERN.md` 앱 꼴·꼴 문단·주의사항.
  - `tone.md` 확인 목록에도 같은 문장을 붙였다.

### 문서

- `screen-kit/PATTERN.md`
  - description: 299자. 학습 홈·코스 상세·커뮤니티 글을 넣고 몇 항목을 줄였다.
  - 본문: 학습·커뮤니티 꼴 문단, 파일 표 7행, 화면별 파일 문단, 아이콘 목록.
  - 부품 표 두 개(학습 10행, 커뮤니티 12행), 사용 예시(React), 상태와 경계 9행, 커스터마이즈 2행, 함께 쓰는 패턴 4줄, 주의사항 3줄.
- `markup.md`: "학습 홈·코스 상세"·"커뮤니티 목록·글 상세" 절. 이 마크업을 합친 CSS 한 파일로 렌더해 크기를 쟀다(아래 확인).
- `screen-conventions.md`
  - 새 절 "학습 홈(이어서 하기·진도·연속 기록)" — 26종.
  - 목록·피드에 "커뮤니티 글 목록", 상세에 "커뮤니티 글 상세"를 더했다. 피드 절이 이미 있어 새 유형으로 나누지 않았다.
- 화면 유형 25 → 26종: `layout-principles/PATTERN.md`(description·파일 표·요약 표 2행), `design.md`, README 2벌, guide 2벌.
- `defaults.md` 5절에 "학습 홈"·"커뮤니티" 두 행, `checklist.md`에 두 절을 더했다.
- `SKILL.md`
  - 절차 4에 파일 이름 두 묶음, 이어서 하기·아바타 문장을 더했다. 읽을 문서 표의 유형 목록에 커뮤니티·학습 홈을 더했다.
  - 자리를 만들려고 덜어낸 것
    - 우선순위 2의 취향 나열 → 표를 가리키는 한 줄
    - 소개 괄호
    - 하단 탭 바 예시 문장
    - 제안 표 아래 "제안 목록의 앞에" 문장
    - 토스트 행의 장바구니 길
    - `aria-label` 행 괄호
    - 모션 "(빠지면 검사가 잡는다)"
    - 행 목록 썸네일 96
  - 본문 28,953 → **28,990바이트**(30,000 한도까지 1,010).
- `catalog.md`(`npm run catalog`), 데모 레지스트리 설명 두 벌, guide 2벌의 screen-kit 행, 매니페스트 3개 0.29.0, README 배지 tests 1,655 → 1,731(검사 스크립트 기준. `npm test`는 1,852 통과).
- `evals/selection/screen-kit.json`
  - should 4개(학습 앱 홈·강의 코스 상세·동네 커뮤니티 글 목록·community post detail), shouldNot 1개(하트 팝 하나).
  - 새 요청 2개가 실패하는 것을 먼저 확인했다. 그 뒤 description을 고쳐 30/30, 전체 506/506이다.

### 데모(`#/screen-kit` 마지막 네 그림, 한국어·영어 두 벌)

- 학습 홈(국수 요리 교실 — 오늘의 수업)
  - 오늘 12/20분, 12월 3일(목)을 기준으로 공부한 날 목록에서 연속 23일·최장 41일·"오늘 채우면 24일"을 센다.
  - "손칼국수 기초 코스"(단원 3·레슨 13·110분, 끝낸 레슨 6 → 46%, 2단원 레슨 3)는 `courseData.ts` 하나에서 학습 홈과 코스 상세가 함께 쓴다.
  - 받은 표지는 그 코스 하나다(`dough.webp`).
  - 넓은 틀은 1280까지 넓어진다.
- 코스 상세: 1단원 접힘·2단원 지금·3단원 잠김. 하단 "레슨 3 이어서 하기"는 `curriculum`의 `current`에서 낸다.
- 커뮤니티 목록(망원동 이웃)
  - 글 7개 중 3개에 사진이 있다(칼국수 3장·손만두 2장·잔치국수 4장).
  - 분류 칩으로 거른다.
  - 인기 글은 같은 데이터에서 `rankBy`로 고른다.
- 글 상세(칼국수집 후기)
  - 공감 32(누름), 사진 3장 줄, 댓글 3 + 답글 1.
  - "댓글 10개 더 보기"는 14 − 보인 4에서 센다.
  - 댓글 공감 글자 버튼이 켜지고 꺼진다. 입력 바로 댓글을 더하면 수가 오른다.
  - 닉네임은 지어낸 것이다(성산동산책·국수좋아·면순이·망원토박이, 영어는 뜻을 옮겼다).

### 확인

![AS-IS · TO-BE](assets/2026-12-02-learning-community.jpg)

- 윗줄 AS-IS는 커머스 밖 진단의 suta 0.26.0 첫 실행(유일한 실행)이다 — 학습 홈·커뮤니티 목록·글 상세. 조사 때 렌더한 `diag.jpg`의 아랫줄을 잘라 썼다.
- 아랫줄 TO-BE는 같은 세 화면의 데모 390 캡처(한국어)다.
- 두 줄 모두 Pretendard로 그렸다. 데모 셸은 글꼴 파일을 불러오지 않아서, 캡처할 때만 초안과 같은 글꼴 CSS를 넣었다.
- 게이트 3: Playwright Chromium. 네 화면 × 틀 폭 360·390·768·1280 × 한국어·영어(32가지)를 글꼴 없이(기기 글꼴)와 Pretendard로 두 번 쟀다.
  - 가로 넘침·틀 밖 요소 0, 잘린 글자 0(말줄임은 의도한 곳뿐 — 인기 글 제목·본문 첫 줄·메타), 12px 미만 글자 0.
  - 44 미만 누르는 칸 0(`::after` 넓힘 포함).
  - 머리 줄·작성자 줄·반응 막대의 아이콘 잉크와 글자의 세로 가운데 차이는 최대 0.9px.
  - axe(wcag2a·2aa·21a·21aa·22aa·best-practice) 0. 각 화면 틀의 끝까지 내린 자리에서 쟀다.
- 입력 바와 반응 막대
  - 글 상세 틀(휴대폰 360×740·390×844는 760 스크롤 칸, 768·1280은 창)을 위에서 아래로 24px씩 넘기며 쟀다. 한국어·영어, 동작 줄이기 켜고 끄고, 16가지다.
  - 두 막대가 함께 보이면서 겹친 순간 0이다. 바는 막대가 바 높이만큼 올라간 뒤에만 붙었다.
- 동작 줄이기(`reducedMotion: reduce`)의 계산된 스타일
  - 하트 `animation-name: none`
  - 단원 꺾쇠 `transition-duration: 0s`
  - 글쓰기·이어서 하기 버튼 `0s`
  - 켜면 각각 `kit-comm-like-pop`·0.2s·0.22s다.
- 한 파일로 옮긴 경우: 토큰 2 + `screen-kit` CSS 10개를 이은 `merged.css`(246KB)
  - `audit.mjs` error 0·warn 0이다.
  - `markup.md`의 네 마크업을 이 파일 하나로 렌더해 쟀다. 전역 리셋이 있을 때와 없을 때 높이가 모두 같았다. 폭은 `body` 기본 여백 16만큼만 다르다.
  - 데모와 높이가 같았다: 링 96, 요일 원 32, 칩 32, 칸 막대 6, 버튼 52, 단원 머리 68, 레슨 행 48, 아바타 40·32·24, 공감 알약 36, 입력 바 64·입력 44, 사진 240.
- 초안 캡처(`draft-lc/shots`)와 데모 캡처를 나란히 견줬다. 다른 곳은 아래 3절에 있다.
- 처음 돌렸을 때 찾아 고친 것
  - 반응 막대의 공감 알약이 4px 위로 섰다. 데모 셸의 `button { align-self: flex-start }`가 새어 들어와서다. 공감·등록 버튼을 `align-self: center`로 못박았다.
  - 1280 영어 화면의 "See all" 링크가 폭 42였다. 바탕 앱 파일의 `a.kit-block-aside`에 `min-inline-size: 44px` + 오른쪽 맞춤을 더했다(다른 화면은 글자가 길어 그대로다).
  - 합친 CSS에서 `hue-count`(불꽃 대체값)와 `centered-text-block`(`-ring-text`라는 이름이 문단으로 읽힘)이 났다. 앞의 것은 규칙의 보상 변수 이름, 뒤의 것은 클래스 이름 `-ring-label`로 풀었다.
- 게이트 1·2
  - `npm run build`·`lint`·`test`(1,852 통과)·`validate` 통과(구조, 선택 평가 506/506).
  - `audit.mjs` `skills/suta`(229개 파일)·`demo/src`(142개) error 0·warn 0.
- 게이트 4(모션): 움직이는 것은 셋이고 모두 `transform`이다. 동작 줄이기에서 끈다.
  - 단원 꺾쇠 회전 200ms `--motion-ease-out`
  - 하트 팝 350ms `--motion-ease-overshoot`, 방금 누른 때만
  - 글쓰기 알약 눌림 60/220ms
  - 사진 줄 넘김은 `carouselCore`의 기존 보간이다(동작 줄이기면 즉시).

**동작이 바뀌는 것**

- `BarChart`·`barShare`에 선택 인자 `max`가 생겼다. 주지 않으면 전과 같다.
- `a.kit-block-aside`(구역 머리의 "전체 보기" 링크)의 최소 폭이 44다. 짧은 글자일 때만 왼쪽으로 넓어진다.
- `hue-count`가 이름에 `flame`·`streak`이 든 변수의 색을 보상 색으로 따로 센다.
- `progress-ring`·`carousel`의 코어 파일 첫 줄에 공유 코어 머리줄이 생겼다(내용 그대로).
- 화면 유형이 26종이 됐다. `SKILL.md`에서 몇 문장이 짧아졌다(위 목록).

## 3. 주의사항

- **모델 실행으로 재지 않았다.** 학습·커뮤니티 요청에서 모델이 `-learn.css`·`-community.css`를 열어 옮기는지는 다음 시험에서 본다. 진입 문서 절차 4에 파일 이름을 적었다.
- **초안과 달라진 곳**(사용자 결정 말고)
  - 글자 크기: 레슨 이름 22 → 24, 넓은 화면 28 → 32. 합친 CSS에 토큰 밖 크기가 13 말고 하나 더 생기면 `font-size-variety`가 난다.
  - 간격: 4px 격자로 맞췄다(6·10·14 → 4·8·12·16, `spacing-off-scale`). 링 글과 마감 사이 6 → 4, 메타 위 10 → 12, 코스 행 표지와 글 14 → 16, 칩 안 6 → 8, 공감 알약 안 6 → 4. 레슨 행은 상태 칸을 24로 넓혀 같은 선(32·56)을 4px 격자로 맞췄다.
  - 넓은 화면 카드 안쪽 28 → 32. 버튼 좌우 28 → 32.
  - 링 트랙 `#ebebeb` → `--color-line`(#e6e6e6).
  - 댓글 입력 바: 초안은 창에 고정 + 아래 여백이었다. 지금은 반응 막대를 지난 뒤에만 붙는다(1절 C9). 초안 캡처처럼 전체 페이지에서는 같은 자리(끝)다.
  - 글쓰기 알약: 초안은 `fixed`였다. 지금은 목록 끝의 sticky(`data-fixed`로 고정)다. 데모 틀은 스크롤 칸이라 fixed면 창 기준으로 뜬다.
  - 데모 데이터
    - 인기 글 셋을 목록 글에서 공감 순으로 골랐다(초안은 목록에 없는 글 셋).
    - "댓글 9개 더 보기" → 10개(14 − 보인 4).
    - 최근 7일의 금요일 18 → 22분(연속 기록이 목표를 채운 날로 세므로 지난 날은 20분 이상). 합계 149 → 153, 평균 21 → 22.
  - 학습 홈 데모의 이어서 하기 카드에 받은 표지(`dough.webp`)가 있다. 사용자 지시대로 코스 하나에만 표지를 주어, 표지 있는 행과 없는 행이 섞인 꼴을 보인다. 승인된 A 판(표지 없음)과 카드 모양이 다르다(초안의 "표지 있음" 판과 같다).
  - 남은 레슨의 상태 원 테는 초안대로 옅은 `#c4c4c4`다(흰 면 1.8:1). 상태는 낭독 글자와 지금·완료 표시로도 전한다. 데스크 완료 원(조작이라 3.45:1)과 다르다 — 이 원은 누르는 조작이 아니다. → 2026-12-10에 `#949494`(흰 면 3.03:1)로 고쳤다(`2026-12-10-lesson-circle.md`).
- 좁은 학습 홈은 `display: contents` + `order`로 순서를 바꾼다. Tab 순서는 보이는 순서와 같다. 다만 화면 낭독기의 읽는 순서는 DOM(이어서 하기·코스·복습 → 목표·요일·주간)이다. 옆 열에 누르는 것을 넣으면 Tab 순서도 어긋난다(`PATTERN.md`에 적었다).
- 입력 바 붙이기는 스크롤마다 한 프레임에 한 번 반응 막대의 위치를 읽는다. 스크롤 칸이 여럿인 앱 셸에서는 가장 가까운 세로 스크롤 칸을 기준으로 잰다. 데모 틀(휴대폰 스크롤 칸·창)에서만 확인했다.
- 연속 기록 표식은 데모에서 "이번 주 기록" 카드로 화면을 옮긴다. 실제 앱의 달력 시트는 `bottom-sheet`로 프로젝트가 만든다.
- 데모 셸은 글꼴 파일을 불러오지 않는다. 기기 글꼴(리눅스는 Noto Sans KR)에서는 "8분 더 하면 오늘 목표 달성"이 두 줄로 접힌다. 넘침·잘림은 없다.
- 확인하지 못한 것: 사파리·파이어폭스, 실제 휴대폰, 화면 낭독기의 실제 낭독, `forced-colors` 화면, `dir="rtl"`의 사진 줄 화살표(코어 테스트만).
- 조사 문서 `docs/research/2026-12-02-learning-community.md`는 이번 작업 전부터 추적되지 않은 채로 있었고 손대지 않았다.
