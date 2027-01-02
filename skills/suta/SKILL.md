---
name: suta
description: 웹·React Native 앱의 UI를 만들거나 고칠 때 AI 슬롭(AI slop) — 과한 카드·제각각 여백·탁한 색·아무 데나 붙인 transition·레이아웃 애니메이션·동작 줄이기 무시·키보드 미지원 — 을 없앤다. 비주얼 톤 프리셋 3종, 화면 유형별 바탕 부품(장바구니·예약·가계부·대시보드·표), 레이아웃·색·글꼴·문구·모션 기준, 검증된 UI 패턴 58종의 코드(모달·바텀시트·토스트·드롭다운·캐러셀·탭·폼·제스처)를 제공한다. "로그인·목록·상세·설정·채팅 화면 만들어줘, 페이지·사이트 구현, 컴포넌트 추가, 레이아웃·여백 다듬어줘, 버튼 애니메이션 넣어줘, 문구 다듬어줘, 모바일 제스처, AI 티 안 나게" 요청과 UI, landing page, screen, layout, spacing, component, modal, dropdown, toast, animation, keyboard accessibility 작업에 쓴다. 화면이 없는 백엔드·데이터·문서 작업에는 쓰지 않는다.
---

# suta — 편안하고 AI 슬롭 없는 UI

AI에게 UI를 맡기면 두 극단 중 하나가 나오기 쉽다. 과장된 그라데이션·카드 남발·형광 배지가 뒤섞인 **AI 슬롭**, 또는 어디를 눌러야 하는지 보이지 않는 **죽은 흑백 와이어프레임**이다. 이름·가격·버튼·값이 모두 굵어 어느 줄이 먼저인지 읽히지 않는 것도 흔하다.

suta의 목표는 **10년차 이상 디자이너가 실무에서 낸 시안처럼 보이는 화면**이다. 검사를 통과했다는 것은 바닥이지 목표가 아니다. 세 가지로 돕는다.

- **비주얼 톤 프리셋 3종 (`references/tones.md`)과 바탕 부품(`patterns/screen-kit`)** — 디자인 기준이 없는 새 화면을 대비가 검증된 색 한 벌과, 화면 유형마다 옮겨 쓰는 부품 코드로 시작한다.
- **사용 문제의 선 (이 문서) + 패턴 58종 (`references/catalog.md`)** — 키보드·포커스·대비·넘침·동작 줄이기를 보장하고, 모달·바텀시트·토스트·드롭다운·제스처를 의존성 0 코드로 옮겨 쓴다.
- **사용 문제 검사 (`scripts/audit.mjs`)** — 편집 후 훅은 읽기·조작·넘침·모션 오류처럼 진짜 망가지는 사용 문제만 잡아 디자인을 위축시키지 않는다.

## 우선순위

판단이 부딪히면 위에 있는 것을 따른다.

1. **사용자가 명시한 요구.** 요청한 화면·기능·상태(오류·빈 상태·로딩·비활성 등)를 빠짐없이 구현한다. 요청하지 않은 기능·구역은 임의로 늘리지 않고 보고에 제안한다.
2. **프로젝트의 기존 디자인 체계.** 이미 있는 `DESIGN.md`·토큰(색·간격·글자·반경)·컴포넌트·브랜드색·글꼴·화면 구조를 그대로 따른다. 기존 체계를 suta 기본값으로 덮어쓰지 않는다.
3. **실제 사용 문제.** 아래 "사용 문제" 표에 해당하면 기존 스타일이라도 그 값만 고치고, 고친 이유와 범위를 보고한다.
4. **suta 편안한 톤과 기본값.** 디자인 기준이 없는 새 화면에서만 `references/tones.md`의 톤 프리셋과 `references/defaults.md`의 기본값을 쓴다.

### 사용 문제와 취향

| 사용 문제 — 기존 디자인이어도 고친다 | 취향·관례 — 기준이 없을 때만 suta 기본값 |
|---|---|
| 키보드로 닿지 않는 컨트롤, 보이지 않는 포커스, 포커스 이동·복귀·Esc 없는 모달·시트·메뉴, 겹침 순서 오류 | 카드·상자 사용 여부, 모서리 반경 |
| 글자 대비 4.5:1 미만, 12px 미만 글자, 작은 터치 영역(권장 44px, 최소 24px) | 비주얼 톤 프리셋, 강조색, 무채색 온도 |
| 320·390px 가로 넘침, 칸 밖으로 잘리는 글자·숫자, 좁은 화면에서 사라지는 표 열, 내용을 가리는 하단 바 | 글꼴, 말투(해요체·합쇼체), 버튼 문구 길이 |
| 동작 줄이기(`prefers-reduced-motion`) 무시, 레이아웃 속성(`height`·`top`·`width`) 애니메이션, `transition: all`, 장식용 무한 반복 | 화면 구역 배치, 간격·글자 단계의 세목 |
| 스크린 리더에 전달되지 않는 상태 변화, 보이는 글자와 다른 접근 이름, 색만으로 전하는 정보, 연타 중복 제출 | 아이콘 스타일, 그림자 세부, 모션 시간·이징 |

편집 후 훅(`scripts/post-edit-hook.mjs`)은 **error(차단)**와 **사용 문제 warn**만 알린다. 스타일·취향 warn은 편집 중 디자인이 위축되지 않도록 훅에서 울리지 않으며, 필요할 때 `scripts/audit.mjs` CLI로 확인한다.

## 요청 범위와 사실 정보

- **요청한 상태는 실제로 동작해야 한다.** 오류·빈 상태·로딩은 조작이나 `?state=error`처럼 실제로 확인할 길이 있어야 한다. 제품 화면 안에 "상태 미리보기" 버튼이나 "(데모)·테스트 계정" 문구는 남기지 않는다.
- **화면의 틀과 표현 방식은 범위 안이다.** 하위 화면의 뒤로·닫기 버튼, 화면 제목, 웹 사이트의 머리(로고 + 메뉴 3~5개)와 바닥글, 요청한 평점·상태·필수의 시각 표현은 자연스럽게 갖춘다. 반면 찜·공유·추천 목록·후기·마케팅 배지(BEST·NEW)처럼 요청에 없는 기능·구역은 더하지 않고 보고에 제안한다.
- **언어는 요청과 프로젝트를 따른다.** 보고, 화면 문구, 접근 이름·낭독 문구는 사용자의 요청과 프로젝트 화면이 쓰는 언어로 쓴다. 이 스킬과 패턴 코드의 한국어 예시·기본 문구(`닫기`·`확인` 등)는 그 언어로 바꾸고, 해요체·`word-break: keep-all` 같은 한국어 기준은 한국어 화면에만 적용한다.
- **사실 정보는 지어내지 않는다.** 실제 서비스 화면에 확인되지 않은 고객사 로고·사용자 수·후기·성과 수치를 넣지 않는다. 요청이 가상 목업이나 견본이라고 밝혔으면 "가상의 가게예요" 같은 한 줄이면 된다(웹은 바닥글, 앱은 홈이 아니라 내 정보·안내 화면). "(데모)"라고 쓰지 않는다. 예시 콘텐츠(메뉴·일정·표 숫자)는 데이터 한 곳에 모아 합계·비율이 서로 맞게 계산한다. 실제 개인정보는 쓰지 않는다.

## 작업 절차

1. **프로젝트와 요청을 읽는다.** 프레임워크, 스타일 방식, 프로젝트 루트의 `DESIGN.md`와 기존 디자인 체계(토큰·컴포넌트) 유무를 확인하고 요청의 화면·기능·상태 목록을 적는다.
   - **기존 화면 리모델링일 때:** `references/brownfield.md` 절차를 따른다. 코드를 고치기 전에 `node <스킬 폴더>/scripts/preserve.mjs --snapshot <대상 경로> --out .suta-snapshot.json`으로 기존 링크·폼·핸들러·`id` 기준을 저장하고, 완료 후 `--verify`로 누락 0건을 확인한다.
2. **비주얼 톤을 고른다 (디자인 기준이 없을 때).**
   - 브랜드색을 받았으면 `node scripts/palette.mjs '<색>' --both`로 라이트·다크 대비 4.5:1 팔레트를 함께 뽑는다.
   - 브랜드색이 없으면 `references/tones.md`의 프리셋 3종에서 고른다. **근거가 없으면 `clean-product`다.**
     - `clean-product` (맑은 파랑) — 예약·생활·가계부·커뮤니티 앱, SaaS·대시보드·관리 표 등 대부분의 화면
     - `crisp-commerce` (거의 검정) — **사진이 첫 화면을 이끄는 화면.** 앱이든 가게·예약 웹사이트든 업종과 상관없다. 표지가 사진이나 재료인 매거진도 여기고, 기사까지 같은 톤이다
     - `editorial-calm` (차분한 파랑) — 기사·문서·학습처럼 글이 중심인 화면
   - 강조색을 업종에서 떠올리지 않는다(국수집이라 주황, 가계부라 초록). 짐작한 색은 칠하지 말고 보고에 제안한다. 목업에 쓰려고 스스로 고른 사진의 색도 강조색의 근거가 아니다.
   - **고른 프리셋은 `<html>`이나 화면 틀에 `data-suta-tone="clean-product"`처럼 붙인다.** 토큰 파일만 넣고 붙이지 않으면 강조색이 거의 검정으로 남는다. 다크 모드는 같은 요소에 `data-theme="dark"`를 더한다.
   - 강조색 채움은 주 버튼·고른 것·진행 막대(화면 3~8%)에만 쓴다. 예외는 정해진 자리뿐이다 — 웹사이트·소개 페이지의 첫 화면과 닫는 장면(두 곳까지), 앱 홈 `bands`의 맨 앞 띠, 학습 홈의 이어서 하기 카드, 은행 홈의 대표 계좌. 웹의 색 면은 강조색이거나 사진 속 색을 어둡게 누른 색이고(소프트웨어 소개는 강조색이나 그 일의 물건 색), 위 글자는 4.5:1이다.
   - **새 프로젝트면 서비스의 꼴도 정한다.** `node <스킬 폴더>/scripts/identity.mjs '<서비스 이름>'`이 모서리·글꼴·탭·하단 탭 바 한 벌을 CSS로 낸다. 토큰 파일 뒤에 붙이고, 주석에 적힌 글꼴 파일과 `data-suta-tabs`·`data-suta-nav`까지 넣는다. 기본값만 쓰면 서비스가 달라도 한 회사 화면처럼 보인다. 직접 고르지 말고 명령이 준 벌을 쓴다 — 기존 화면·`DESIGN.md`·받은 요구가 있으면 그것이 먼저다(`references/identity.md`).
3. **뼈대와 위계를 잡는다.** 화면의 목적을 한 문장("누가 무엇을 하러 와서 무엇을 하고 나가는가")으로 적고, **1순위 정보 하나 + 주 행동 버튼 하나**가 첫 화면 안에 들어오게 배치한다(지켜보는 것이 일인 화면은 버튼이 없어도 된다 — `references/design.md`). **가게·브랜드·예약·소비재 웹사이트와 소프트웨어 소개는 뼈대보다 먼저 "생각 하나"를 정한다** — 이 서비스에만 있는 사실 하나를 골라 화면에서 가장 큰 글자나 사진으로 만들고 닫는 장면까지 잇는다(`references/concept.md`). 첫 화면 꼴은 그 사실과 가진 사진으로 고르고, 늘 같은 틀로 열지 않는다. **앱의 홈은 가장 자주 묻는 것에 답하는 큰 덩어리 하나를 그 앱의 물건으로 세우고**, 탭 바·목록·지난 기록 같은 실제 앱의 뼈대는 그대로 둔다(`patterns/layout-principles/references/app-first-block.md`, 탭 바의 칸은 `screen-conventions.md`의 "하단 탭 바"). 디자인 기준이 없는 새 화면은 아래 "바탕 부품" 표에서 파일을 골라 **열어 옮긴 뒤** 내용을 채운다 — 값을 보고 손으로 다시 그리면 굵기·여백이 어긋난다.
4. **필요한 패턴을 고른다.** 아래 색인과 `references/catalog.md`에서 요청의 컴포넌트·제스처에 맞는 패턴만 골라 `PATTERN.md`의 주의사항까지 읽고 복사한다. 단 `screen-kit`은 `PATTERN.md` 전체가 아니라 만들 화면의 절과 CSS 머리 주석만 본다. React가 아니면 바닐라 코어(`.ts`, 의존성 0)와 CSS만 쓴다. `@shared-core` 헤더는 유지한다.
5. **끝까지 마감한다.** 실제 같은 견본 데이터, 값의 종류에 맞는 조작(스테퍼·칩·세그먼트·시트), 인터랙션 상태(호버·눌림·포커스·선택·잠김·오류), 숫자 단위, 한국어 `word-break: keep-all`을 갖춘다(`references/detail.md`).
6. **눈으로 고친다.** 폰 390과 웹 1280을 캡처해 **이미지로 직접 열어 보고**, 같은 유형의 실제 서비스 옆에 놓았을 때 들키는 곳을 적는다. 가장 크게 들키는 셋부터 고치고 다시 찍는다. **하위 에이전트를 쓸 수 있으면 의도를 말하지 않고 캡처만 주어 비평을 받는다** — 이 한 바퀴가 가장 크게 달라지게 한다. 사진이 이름과 맞는지, 이웃한 구역이 같은 꼴인지, 제목이 모두 같은 크기인지를 먼저 본다. 들키는 곳 목록, 사진을 구하고 고르는 법, 브라우저가 없을 때 할 일은 `references/eye-pass.md`에 있다.
7. **검사하고 확인한다.** `node <스킬 폴더>/scripts/audit.mjs <경로>`로 error 0을 확인한다. 기존 화면을 리모델링했다면 `node <스킬 폴더>/scripts/preserve.mjs --verify .suta-snapshot.json <대상 경로>`로 누락 error 0건도 확인한 뒤 임시 스냅샷을 지운다. 브라우저를 쓸 수 있으면 `node <스킬 폴더>/scripts/audit.mjs --url <URL|HTML파일>`(`scripts/audit-render.mjs`)로 렌더 대비·24px 이상 터치 영역·320/390/1280px 넘침·잘림·고정 바/패널 가림·값 없는 토큰(토큰 파일을 불러오지 않은 화면)을 검사하고, 키보드 탐색·포커스 복귀·동작 줄이기를 직접 본다. **창·시트·밀기·제출이 있는 화면은 `references/stress-check.md`를 읽고 그 표대로 눌러 본다**(닫자마자 다시 열기, 연타, 띄어쓰기 없는 60자 이름). 확인한 것과 확인하지 못한 것을 나눠 보고한다.

### 바탕 부품 — 화면 유형으로 파일을 찾는다

폴더는 `patterns/screen-kit/assets/`다. `screen-kit.css`(상단 바·탭·버튼·하단 바·구역 띠)는 늘 옮기고, 앱·업무 화면이면 `screen-kit-app.css`(앱 머리·칩·검색칸·흰 구역·상태)도 함께 옮긴다. **넓은 창에서 여는 가게·브랜드·예약 웹사이트는 앱 화면을 가운데 세우지 않고 사이트 부품으로 만든다.** 파일 머리 주석에 쓰는 법과 마크업 예가 있다. 토큰은 `patterns/layout-principles/assets/`의 `layout-tokens.css`·`tone-presets.css`, `patterns/motion-principles/assets/motion-tokens.css`다. React 래퍼는 같은 폴더의 `ScreenKit*.tsx`. **빌드 도구 없이 HTML로 만들면 파일을 통째로 옮기지 않는다.** 부품의 클래스로 마크업을 먼저 쓰고 `node <스킬 폴더>/scripts/kit-css.mjs index.html --tokens > kit.css`로 쓰는 규칙만 뽑는다. `--identity '<서비스 이름>'`을 더하면 서비스의 꼴도 함께 들어간다.

| 화면 | 파일 |
|---|---|
| 가게·브랜드 웹사이트의 홈·상세, 소비재(정기배송·식품·생활용품) 소개 | `screen-kit-site.css` + 첫 화면 `screen-kit-site-heroes.css` + 아래 구역과 닫는 장면 `screen-kit-site-sections.css` + 상세의 옵션은 `screen-kit-detail.css`·`quantity-stepper` 패턴 |
| 숙소·별실·자리 예약 웹, 예약 완료 | `screen-kit-room.css` + 홈이면 위 세 파일, 예약 쪽만이면 `screen-kit-site.css`(머리·바닥글) |
| 앱의 홈 | 가장 큰 덩어리 `screen-kit-app-first.css`(쓰는 법 `patterns/screen-kit/references/app-first.md`) + 그 아래 `screen-kit-app-next.css` |
| 앱 상품·메뉴 목록(고를 것이 일곱을 넘는 가게 홈 포함) | `screen-kit-list.css` |
| 장바구니·주문서 | `screen-kit-cart.css` + `quantity-stepper` 패턴(수량) |
| 내 예약·예약 목록 | `screen-kit-booking.css` |
| 가계부·지출·장부 | `screen-kit-ledger.css` |
| 앱 예약하기·입력 폼 | `screen-kit-form.css` |
| 앱 상품·메뉴·장소 상세 | `screen-kit-detail.css` + `quantity-stepper` 패턴(수량을 고를 때) |
| 설정·마이 | `screen-kit-settings.css` + `switch` 패턴(켜고 끄는 행) |
| 학습 홈·코스 | `screen-kit-learn.css` + `screen-kit-dashboard.css`(주간 막대) |
| 커뮤니티 목록·글·댓글 | `screen-kit-community.css` |
| AI 채팅(묻고 답하는 도우미) | `screen-kit-chat.css` |
| 웹 판매 현황·대시보드 | `screen-kit-dashboard.css` + `screen-kit-desk.css`(옆 메뉴 틀) |
| 웹 팀원·직원·고객 표, 작업 목록, 채용 목록 | `screen-kit-desk.css` + `screen-kit-dashboard.css`(표) |
| 업무 도구의 판(접수·예약·주방·재고·배차·상담) | `screen-kit-desk.css` → `screen-kit-desk-frame.css`·`-desk-work.css`·`-desk-work-look.css`·`-desk-board.css`(쓰는 법 `patterns/screen-kit/references/desk-board.md`) |
| 상품이 서른 개를 넘는 웹 가게의 목록·상세 | `screen-kit-site.css` + 고른 꼴의 `screen-kit-catalog*.css`와 `screen-kit-shop-head.css`(쓰는 법 `patterns/screen-kit/references/`의 `catalog.md`·`catalog-scene.md`·`catalog-axis.md`·`shop-head.md`) |
| 웹진·매거진의 홈·기사 | `screen-kit-site.css` + `screen-kit-media.css`·`-media-cover.css`·`-media-article.css`·`-media-peak.css`(쓰는 법 `patterns/screen-kit/references/media.md`·`media-peak.md`). 홈의 지면은 부품보다 이름과 재료가 먼저고, 제목 글꼴은 `identity.mjs`의 것과 따로 고른다 |
| 행사·전시·축제·공연 웹 | `screen-kit-event.css` + `-form.css`(쓰는 법 `patterns/screen-kit/references/event.md`) |
| 작업실·사무소·개인 포트폴리오 웹 | `screen-kit-folio.css`(쓰는 법 `patterns/screen-kit/references/folio.md`) |
| 소프트웨어·앱 소개 랜딩 | `screen-kit-landing.css` + 첫 화면 `screen-kit-landing-heroes.css`(눈금·시간표 꼴은 `screen-kit-landing-scale-board.css`) + 아래 구역과 닫는 장면 `screen-kit-landing-sections.css` |
| 웹의 로그인·가입, 요금제(받는 것이 다르면 `screen-kit-plans.css`), 카드 결제 | `screen-kit-gate.css` + `screen-kit-form.css`(칸 묶음)·`-detail.css`(`.kit-check`·`.kit-pick`), 월·연 전환은 `screen-kit-landing.css` |
| 주문 내역·알림처럼 위에 없는 앱 화면 | `screen-kit-app.css`만으로 |

디자인 기준이 없는 화면은 부품을 고치거나 새로 그릴 때도 이 다섯 줄을 지킨다.

- **굵기는 `--weight-regular`·`-medium`·`-semibold`(400·500·600) 세 단계만.** 숫자 대신 토큰으로 적는다 — 획이 가는 글꼴(SUIT)의 벌은 600·700으로 올라간다. 제목·금액·핵심 숫자·주 버튼·고른 것 600, 표·행의 이름과 보조 버튼 500, 나머지 400. 굵은 글자(600)는 화면 글자의 절반을 넘지 않는다(가게 웹 40%, 업무 판 20%). 700·800은 랜딩·매체·가게 웹의 40px 이상 제목에만.
- **앱 화면의 묶음은 폭 가득한 흰 구역 + 사이 8px 회색 띠다.** 같은 묶음이 되풀이되는 설정·주문 내역을 빼면 띠는 하는 일이 바뀌는 곳 한두 번이고 나머지는 간격 32다. 똑같은 높이로 서너 번 자르면 가장 큰 것이 사라진다. 가게 웹은 띠 없이 간격(붙임 4~16·묶음 20~40·구역 80~160)과 사진으로 가르고, 이웃한 두 구역은 배치·높이·바탕 가운데 하나가 다르다. 웹 업무 화면은 옅은 회색 바탕 위 흰 카드(1px 옅은 선, 모서리 `--radius-panel`). 하루 종일 켜 두는 판은 카드에 담지 않고 창 끝까지 닿으며, 행 높이도 `desk-boards.md`를 따른다. 카드 안에 카드를 두지 않는다.
- **앱의 하위 화면은 상단 바(뒤로 + 가운데 제목 17/600)로 시작한다.** 아래에 큰 제목을 다시 두지 않는다. 24/600 제목은 탭의 첫 화면에만. 웹사이트는 어느 쪽이든 사이트 머리(로고 + 메뉴)와 바닥글이 폭 전체다.
- **`tabular-nums`는 오른쪽 정렬 금액 열·표·바뀌는 합계에만.** 제목·날짜·문장 속 숫자에 쓰면 자간이 벌어져 보인다.
- **상태를 글자 앞 색 점이나 모든 행의 칩으로 표시하지 않는다.** 정상은 글자, 예외만 작은 칩이나 빨강 글자. 주문 내역처럼 상태가 행의 일이면 옅은 회색 칩이다.

## 읽을 문서

경로는 이 스킬 폴더 기준이다. 지금 작업에 해당하는 줄만 읽는다.

| 이럴 때 | 읽는다 |
|---|---|
| 디자인 기준 없는 새 화면의 색 정하기 | `references/tones.md` — 톤 프리셋 3종과 적용법, 상태색·분류 색 |
| 새 프로젝트의 모서리·글꼴·탭·하단 탭 바 정하기 | `references/identity.md` — 서비스마다 다른 꼴 한 벌, 역할 토큰 표, 받은 근거를 고정하는 법 |
| 기존 화면 리모델링 · 기능 보존 검증 · 프로젝트 DESIGN.md 고정 | `references/brownfield.md` — 진단·3단계 정리·보존 확인 |
| 여백·글자 크기·문구·모션의 기본값 | `references/defaults.md` |
| 화면 뼈대 잡기 · 요청한 요소 끝까지 마감하기 | `references/design.md` (구조) · `references/detail.md` (조작·상태·마감) |
| 가게·브랜드·예약 웹사이트, 소비재 소개 페이지 | `references/concept.md`(생각 하나) → `patterns/layout-principles/references/` 아래 `site-first-screens.md`(첫 화면 꼴 열한 가지) · `site-sections.md`(아래 구역과 닫는 장면) · `conventions-site.md`(틀·간격·메뉴·상세·예약·폰). 상품이 서른 개를 넘으면 `catalog-shapes.md`(머리·목록·상세·바닥글의 꼴 — 네 자리를 그 가게의 사실로 고른다) |
| 웹진·매거진의 홈과 기사·리뷰 | `references/concept.md` → `patterns/layout-principles/references/media-shapes.md` — 꼴보다 먼저 정하는 넷, 홈·기사의 꼴과 절정 |
| 행사·전시·축제·공연 웹, 작업실·포트폴리오 웹 | `references/concept.md` → `patterns/layout-principles/references/` 아래 `event-shapes.md` · `work-shapes.md` |
| 소프트웨어·앱 소개 페이지 | `references/concept.md` → `patterns/layout-principles/references/` 아래 `landing-shapes.md`(첫 화면 꼴 열두 가지·제품 화면 그리는 법·아래 구역) · `conventions-work.md`의 "랜딩"(사실 정보·요금·글자) |
| 앱의 홈, 주문·예약·배송처럼 진행 중인 일의 화면 | `patterns/layout-principles/references/app-first-block.md` — 가장 큰 덩어리 하나를 고르는 순서와 아홉 꼴, 빈 날과 끝난 뒤 → 가게·쇼핑이면 `conventions-commerce.md`, 학습이면 `conventions-learn.md`, 은행이면 `conventions-work.md`. 나머지 앱은 여기까지만 읽는다 |
| 하루 종일 켜 두는 업무 도구(접수·예약판·주방·재고·배차·상담) | `patterns/layout-principles/references/desk-boards.md` — 가장 큰 면을 그 일의 축으로 세우는 여덟 꼴, 서비스마다 갈리는 바깥 틀(`identity.mjs '이름' --menus <수> --side`), 처리하는 조작 → `conventions-work.md`의 "관리 표" |
| 웹의 로그인·가입, 요금제 쪽, 구독 결제, AI 채팅 | `patterns/layout-principles/references/web-flows.md` — 꼴 고르는 순서와 값 |
| 그 밖의 화면 유형의 세부 관례가 필요할 때 | `patterns/layout-principles/references/screen-conventions.md`(공통·안내) → 화면군 파일 1개(`conventions-commerce.md` · `conventions-app.md` · `conventions-work.md` · `conventions-learn.md`) |
| 색 과학 · 그림자/층 · 문구 상세 · React Native | `patterns/layout-principles/references/tone.md` · `elevation.md` · `copy.md` · `react-native.md` |
| 만든 화면을 캡처로 열어 볼 때, 사진을 구하거나 고를 때 | `references/eye-pass.md` — 순서·들키는 곳·사진 고르는 법 |
| 컴포넌트·제스처 패턴 고르기 | `references/catalog.md` → 고른 패턴의 `PATTERN.md` |
| 실제 데이터·거친 조작에서 깨지는지 확인 (긴 글자·빈 목록·제출 연타·닫히는 중 다시 열기·늦게 온 내용) | `references/stress-check.md` — 최악 데이터·인터럽트·레이아웃 이동 점검표 |
| 마무리 점검 | 이 문서의 "끝내기 전에" + `references/checklist.md` |

## 늘 지키는 선 — 사용 문제

기존 디자인 체계와 상관없이 모든 화면에서 지킨다.

- **접근성:** 클릭 요소는 `button`·`a`·`input`·`dialog` 기본 태그, 키보드 `:focus-visible` 유지, 모달·시트는 열면 포커스 이동 + Esc 닫기 + 배경 `inert`와 스크롤 잠금(`showModal()`은 휠을 막지 않는다) + 닫으면 포커스 복귀, `<dialog>`는 `close()`를 먼저 부르고 나가는 움직임은 CSS로(움직임 뒤에 닫으면 그동안의 누름이 사라진다), 직접 만든 창·시트는 닫히는 순간 배경막과 창을 `pointer-events: none`으로 바꾸고 뒤 화면의 `inert`를 푼다(`visibility`만 늦춰 숨기면 옅어지는 동안의 누름이 사라진다), 상태 변화는 `role="status"`·`aria-live`(매초 바뀌는 타이머·카운트업은 제외), 라벨은 placeholder 안에만 두지 않음, 호버 전용 기능 금지.
- **조작·피드백:** 누르면 즉각 반응(`press-feedback`), 진행 중 버튼 잠금(`loading-button`), 드래그 제스처에 `touch-action` 지정, 화면 이동 시 이전 토스트 비움, 키보드가 올라오면 하단 탭 바 숨김.
- **넘침·크기:** 글자 12px 이상·대비 4.5:1 이상, 터치 영역 44px(최소 24px), 입력칸 16px 이상(iOS 확대 방지), `100dvh` 사용, 하단 고정 바 높이만큼 본문 하단 여백(`safe-area-inset-bottom`), 좁은 화면에서 표 핵심 열이 사라지지 않게 전환, 한국어 `word-break: keep-all`, 길어질 수 있는 글자 칸(이름·제목·주소)은 `min-width: 0` + `overflow-wrap: anywhere`, 그 옆의 버튼·가격은 `flex: none`(없으면 띄어쓰기 없는 긴 이름이 닫기 버튼을 화면 밖으로 밀거나 가격이 꺾인다).
- **모션:** `transform`·`opacity`만 애니메이션(높이는 `grid-template-rows: 0fr → 1fr`, 위치는 FLIP), `transition: all`과 장식용 무한 반복 금지, 새로 쓴 CSS마다 `@media (prefers-reduced-motion: reduce)` 포함.

## 끝내기 전에

- [ ] **첫인상이 편안한가:** 과장된 AI 장식도 죽은 흑백 와이어프레임도 아니며, 1순위 정보와 주 행동(있으면 채운 버튼 하나)이 첫 화면에 선명하다. 굵은 글자가 화면의 절반을 넘지 않는다.
- [ ] **눈으로 고쳤는가:** 390·1280 캡처를 직접 열어 보고 크게 들키는 셋을 고친 뒤 다시 찍었다. 사진이 이름·재료·장소와 맞고, 이웃한 구역이 같은 꼴이 아니다. 화면을 보지 못했으면 보고에 적었다.
- [ ] **요청과 체계:** 요청한 화면·기능·상태를 빠짐없이 구현했고, `DESIGN.md`와 기존 디자인 체계를 따랐으며(새 프로젝트면 서비스의 꼴 한 벌), 지어낸 실적·개발용 문구가 없다.
- [ ] **접근성·조작:** 모든 컨트롤이 키보드로 닿고 포커스가 보이며, 모달·시트·메뉴의 포커스 이동·Esc·복귀가 동작한다.
- [ ] **가독성·넘침:** 글자 12px 이상·대비 4.5:1 이상·터치 44px(최소 24px)이고, 320·390px 폭에서 넘치거나 잘리지 않는다.
- [ ] **검사와 보고:** `scripts/audit.mjs` error가 0이고(기존 화면 리모델링 시 `scripts/preserve.mjs` `--verify` error 0 포함), `references/checklist.md`를 확인했으며, 브라우저 확인 여부를 나눠 보고했다.

## 패턴 색인

한 줄 설명과 선택 예시는 `references/catalog.md`에 있다. 필요한 패턴만 골라 `patterns/{패턴}/PATTERN.md`를 읽는다.

<!-- index:start -->
### 핵심 패턴 (24)

| 묶음 | 패턴 |
|---|---|
| 등장과 전환 | `enter-exit` 진입/퇴장 애니메이션, `modal-dialog` 모달 다이얼로그 |
| 로딩과 진행 | `skeleton` 스켈레톤 시머, `loading-button` 로딩 버튼 |
| 피드백 | `press-feedback` 프레스 피드백, `toast-stack` 토스트 스택, `tooltip` 툴팁, `form-shake-error` 폼 에러 흔들림 |
| 내비게이션 | `tab-indicator` 탭 인디케이터 슬라이드, `dropdown-menu` 드롭다운 메뉴, `bottom-nav` 하단 탭 바(GNB) |
| 제스처 | `bottom-sheet` 바텀시트 |
| 컨트롤 | `select` 커스텀 셀렉트, `accordion` 아코디언, `switch` 토글 스위치, `checkbox-radio` 체크박스 · 라디오, `search-suggest` 검색어 자동완성, `quantity-stepper` 수량 스테퍼, `segmented-control` 세그먼트 컨트롤 |
| 표면과 스타일 | `screen-kit` 화면 바탕 부품 한 벌 |
| 원칙과 검토 | `motion-principles` 모션 원칙과 토큰, `motion-audit` 모션 검사, `layout-principles` 레이아웃 원칙과 토큰, `layout-audit` 레이아웃 검사 |

### 특수 패턴 — 요청할 때만 (34)

| 묶음 | 패턴 |
|---|---|
| 등장과 전환 | `scroll-reveal` 스크롤 리빌, `sticky-header` 스티키 헤더 전환, `flip-list` 리스트 재배치 (FLIP), `zoom-lightbox` 확대 전환 라이트박스, `spring-physics` 스프링 물리 모션, `theme-toggle` 다크모드 전환, `card-expand` 카드 확장, `card-stack` 카드 묶음, `stretchy-header` 늘어나는 이미지 헤더 |
| 로딩과 진행 | `count-up` 숫자 카운트업, `story-progress` 스토리 프로그레스, `infinite-scroll` 무한 스크롤, `virtual-list` 가상 스크롤, `progress-ring` 원형 진행 링 |
| 피드백 | `like-pop` 좋아요 팝 + 더블탭 버스트, `celebration` 축하 오버레이, `cart-fly` 카트 플라이 |
| 내비게이션 | `carousel` 스냅 캐러셀, `hamburger-menu` 햄버거 메뉴, `page-transition` 화면 전환, `glass-nav` 스크롤 반응 유리 GNB |
| 제스처 | `pull-to-refresh` 당겨서 새로고침, `swipe-to-delete` 밀어서 삭제, `pinch-zoom` 피드 핀치줌, `swipe-dismiss-viewer` 끌어내려 닫는 뷰어, `drag-to-reorder` 끌어서 순서 바꾸기, `long-press-menu` 길게 눌러 메뉴, `edge-swipe-back` 가장자리 스와이프 뒤로가기 |
| 컨트롤 | `floating-label` 플로팅 라벨 입력, `otp-input` 인증번호 입력, `range-slider` 범위 슬라이더, `file-upload` 파일 업로드, `wheel-picker` 휠 피커 |
| 표면과 스타일 | `glass-surface` 유리판 (글라스모피즘) |
<!-- index:end -->

## 쓰지 않는 경우·한계

- 화면이 없는 작업(API·데이터·문서·배포)에는 쓰지 않는다.
- 패턴 코드는 React와 순수 TypeScript다. React Native는 `patterns/layout-principles/references/react-native.md`의 대응표로 옮긴다.
- 정적 검사(`scripts/audit.mjs` `<경로>`)는 소스 텍스트만 읽는다. 실제 대비·넘침·터치 영역·가림은 Chromium/Playwright가 있을 때 `scripts/audit.mjs` `--url`(`scripts/audit-render.mjs`)로 검사할 수 있으며, 키보드·스크린 리더 흐름은 브라우저나 기기에서 직접 확인한다.
