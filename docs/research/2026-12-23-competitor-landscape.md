# 시중 디자인·Anti-AI-Slop 플러그인 9종 비교 조사 (`suta v0.32.0` 기준)

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-23 |
| 기준 버전 | `suta v0.32.0` |
| 목적 | 시중 인기 디자인·Anti-AI-Slop 에이전트 플러그인 9종의 구조·기능·한계를 직접 확인해 `suta`의 경쟁 위치와 `v0.33+` 전략 우선순위를 도출한다 |
| 연관 설계 문서 | `docs/design/2026-12-23-v033-competitive-roadmap.md` |

이 문서에서 처음 나오는 주요 전문용어를 먼저 한 줄로 푼다.

- **AI 슬롭(AI slop)**: 과장된 그라데이션·카드 남발·형광 배지·제각각인 여백처럼 AI가 기계적으로 만든 티가 나는 UI를 뜻한다.
- **브라운필드(Brownfield)**: 아무 코드도 없는 백지에서 새로 짓는 작업(그린필드)과 달리, 이미 운영 중이거나 기존 코드가 쌓인 화면을 유지하면서 개선하는 작업이다.
- **BM25**: 문서 안 단어 빈도와 문서 길이를 가중해 검색 순위를 매기는 텍스트 검색 알고리즘(Best Matching 25)이다.
- **SARIF**: 정적 분석 결과를 GitHub Code Scanning 같은 지속적 통합(CI) 도구에 표준 형식으로 전달하는 JSON 규격(Static Analysis Results Interchange Format)이다.
- **OKLCH**: 사람 눈이 느끼는 밝기(L)·채도(C)·색상(H)에 맞춘 지각 균등 색 공간이다.
- **CVD**: 적록·청황 등 특정 색 조합을 구별하기 어려운 색각 이상(Color Vision Deficiency)이다.
- **RTL**: 아랍어·히브리어처럼 오른쪽에서 왼쪽으로 읽고 배치하는 글 방향(Right-to-Left)이다.
- **WCAG 2.5.8**: 웹 접근성 국제 표준(WCAG 2.2)의 최소 터치·클릭 영역 기준(24×24px 이상, Target Size Minimum)이다.
- **PostToolUse 훅**: 코딩 에이전트가 파일을 쓰거나 수정한 직후 자동으로 실행되어 오류를 돌려보내는 검사 장치다.
- **포커스 트랩(focus trap)**: 모달·시트가 열려 있을 때 키보드 Tab 이동이 창 밖 배경으로 빠져나가지 않게 가두는 접근성 처리다.
- **제로 디펜던시(의존성 0)**: 외부 npm 패키지에 의존하지 않고 표준 브라우저 API와 TypeScript만으로 동작하는 코드 구조다.
- **텔레메트리(telemetry)**: 사용자 환경의 실행 기록이나 지표를 외부 서버로 수집·전송하는 기능이다.
- **바이브코딩(vibecoding)**: 세부 설계 없이 프롬프트 지시만으로 빠르게 뽑아낸 코드와 화면을 가리킨다.

---

## 1. 조사 배경과 방법

2026년 들어 코딩 에이전트(Claude Code·Codex 등)용 UI 디자인 스킬과 Anti-AI-Slop 플러그인 생태계가 빠르게 커졌다. 순수 마크다운 지침을 넘어 검색 데이터베이스, 컴파일된 정적 검사 엔진, 브라우저 실측 도구, 기존 화면 리모델링 워크플로까지 도구 유형이 분화했다.

`suta`는 `v0.32.0` 기준으로 패턴 58종, 3-Layer OKLCH 색상·다크 엔진, 사용 문제 중심 편집 훅을 갖췄다. 다음 판(`v0.33+`) 방향을 정하기 전에, 현재 시장에서 가장 많이 쓰이거나 뚜렷한 접근법을 가진 공개 도구 9종과 `suta v0.32.0`을 사실 기반으로 대조했다.

- **조사 기준일과 방법**: 2026-12-23 시점에 GitHub 공개 저장소 9곳의 스타 수, 라이선스, 디렉터리·스크립트·명령 구조, 공개 문서를 직접 확인했다.
- **기준선(`suta v0.32.0`) 확인**: 저장소 내 실제 파일(`skills/suta/`, `scripts/`, `docs/comparisons.md`, `README.md`, `README.ko.md`)과 테스트·정적 검사 결과를 그대로 대조했다.
- **조사 범위의 한계**: 공개 저장소 확인과 구조 비교에 집중했다. 9종 전체를 같은 프롬프트로 실행하는 실측 벤치마크는 수행하지 않았고, 유료 Pro 티어 기능은 각 저장소가 공개 문서에 밝힌 범위만 적었다.

---

## 2. 시중 인기 디자인·Anti-AI-Slop 플러그인 9종 비교표

2026-12-23 GitHub 직접 확인 기준, 스타 수가 많은 순서로 정리했다.

| 플러그인 (버전) | 스타 | 라이선스·과금 | 핵심 방식 | 강점 | 한계 |
|---|---:|---|---|---|---|
| `anthropics/skills` (`frontend-design`) | 211.0k | Apache-2.0 (무료) | Anthropic 공식 저장소의 순수 마크다운 스킬 | 코딩 전 미적 방향을 먼저 잡게 해 가장 넓은 기본 채택 기반을 가짐 | 스크립트 0개, 편집 훅 0개, 컴포넌트 코드 0개, 대비·레이아웃 검증 없음 |
| `nextlevelbuilder/ui-ux-pro-max-skill` | 167.3k | MIT + Pro 티어 | 로컬 BM25 검색 DB(업종·스타일·팔레트·타이포그래피·22개 스택) + 명령줄 도구(CLI) | 20개 이상 에이전트 호스트에서 빠르게 참고 디자인 지식을 조회 | 조언용 조회 DB에 그침. 복붙형 의존성 0 인터랙션 코어, 편집 훅, 결정론적 CSS·레이아웃 린터 없음 |
| `Leonxlnx/taste-skill` (v2.6.0) | 132.5k | MIT (무료) | 아트 디렉션·비주얼 키트(사이트 56종·대시보드 20종 방향) + 오프라인 시각 도구 7종(`look.mjs`·`layout.mjs`·`aperture.mjs`·`paint.mjs`·`gradient.mjs`·`style.mjs`·`button.mjs`) | 쉬운 문구 가이드, 로컬 Chromium 브라우저 검사, 한국어 포함 5개 언어 README로 진입 장벽이 낮음 | 웹사이트·포트폴리오·사진·미디어 구도에 집중. 시트·포커스 트랩·가상 목록·휠 피커·스와이프 삭제·RTL 같은 React/TS 접근성 인터랙션·제스처 라이브러리 없음 |
| `pbakaus/impeccable` (v4.13.16 / engine 0.1.51) | 129.7k | Apache-2.0 + Pro 규칙 | 24개 목적별 슬래시 명령(`polish`·`bolder`·`quieter`·`distill`·`critique`·`audit`·`harden`·`live`·`init`→`PRODUCT.md`·`document`→`DESIGN.md`·`extract`) + 컴파일된 Rust 바이너리 엔진 | 63개 결정론적 규칙, PostToolUse 훅, `--sarif`/`--gitlab` URL·소스 스캔 CLI, Chrome 확장, 브라우저 실시간 변형 전환, ~20개 에이전트 하네스 지원 | 컴파일된 Rust 바이너리와 유료 Pro 규칙 구조. 검증된 의존성 0 UI·제스처 컴포넌트 코드나 한국어·모바일 제품 관례는 제공하지 않음 |
| `Nutlope/hallmark` (v2.0.0, Together AI) | 72.1k | MIT (무료) | 8KB 이하 큐레이션 머티리얼 테마 50종(스크린샷 포함) + Wikimedia Commons CC 사진 755장 + 3단계 `sloplint.mjs --render` | 8개 폭 실측(Floor/Reflex/Finish) + 새 컨텍스트 서브 에이전트 리뷰, `/hallmark redesign`(`--before`/`--kept`로 링크·필드·핸들러·제목 보존), 편집 시 Floor 훅(`install-hook.mjs`) | 단독 HTML/CSS 웹·마케팅 페이지 중심. 렌더 검사에 Puppeteer+Chrome 필수. 재사용 가능한 React/TS 접근성 컴포넌트·제스처 라이브러리 없음 |
| `emilkowalski/skills` | 67.4k | MIT (무료) | Vercel·Linear 경험 기반 디자인 엔지니어링·모션 스킬 20종+(`emil-design-eng`·`animate`·`animate-expo`·`gestures`·`apple-design`·`mobile-native`·`break-ui`·`fix-layout-shift`·`interrupt-ui`·`ui-research`·`prototype`) | 인터랙션·모션·레이아웃 시프트·모바일 네이티브 감각에 대한 밀도 높은 도메인 전문 지식 | 순수 마크다운 문서. 컴포넌트 코드 0개, 결정론적 훅·린터 0개, 색상 엔진 0개 |
| `heydamir/unslop` | 33.0k | CC-BY-4.0 | 기존 바이브코딩 화면용 레드라인(화면의 수정 지점을 짚는 검수) 9단계 워크플로(Audit→Direction→간격·색·아이콘·문구·타이포·레이아웃·디테일·비주얼·모션 9패스) | 라이브 URL에 바로 적용 가능. Playwright+ffmpeg로 전후 스토리 영상 생성 | 순수 워크플로 지침. CC-BY-4.0(MIT 비호환), 재사용 컴포넌트 라이브러리·편집 훅·OKLCH 색상 생성기 없음 |
| `Dammyjay93/interface-design` | 6.2k | MIT (무료) | 마케팅 사이트가 아닌 대시보드·앱·도구·관리자 패널 전용 지침 + `.interface-design/system.md` 세션 영속 메모리 | `design-review`·`design-deslop`과 영속 메모리로 제품 UI 세션 간 일관성 유지 | 순수 마크다운(스크립트·훅·컴포넌트 없음). 마지막 커밋이 약 6개월 전으로 정체 상태 |
| `oil-oil/oil-ui` (v0.37~0.38) | 4.8k | MIT + $19.99 Pro | 전체 수명주기 워크플로 + 오프라인 3방향 HTML 탐색기(`build_explorer.py`) + 실브라우저 시각 리뷰(`shoot.mjs`) + 동반 스킬(`oil-motion-effect`·`oil-ux`) | 141개 라이브 예시, 한국어 포함 6개 언어 README, 탐색→구현→시각 검증의 일관된 흐름 | 기존 코드베이스 리모델링과 `DESIGN.md` 거버넌스가 $19.99 Pro에 잠김. 58종 규모의 테스트된 컴포넌트 라이브러리 없음 |

9종의 생태계 지형은 크게 세 갈래로 나뉜다.

1. **순수 마크다운 지침형** (`anthropics/skills`, `emilkowalski/skills`, `interface-design`): 설치가 가볍고 방향 잡기에 좋지만, 실행 코드와 기계적 검증이 없어 결과 품질이 모델의 그날 판단에 좌우된다.
2. **탐색·아트디렉션·참고 DB형** (`ui-ux-pro-max-skill`, `taste-skill`, `oil-ui`): 초기 시각 방향 탐색과 웹사이트·포트폴리오 인상을 빠르게 끌어올리지만, 실제 프로덕션 앱의 인터랙션·접근성 코어는 개발자 몫으로 남긴다.
3. **검사 엔진·브라운필드 리모델링형** (`impeccable`, `hallmark`, `unslop`): 이미 만든 화면을 실측하고 고치는 흐름이 강하지만, 재사용 가능한 React/TS 컴포넌트·제스처 라이브러리나 OKLCH 라이트/다크 색상 엔진은 다루지 않는다.

---

## 3. 기능 매트릭스 (`suta v0.32.0` vs 상위 9종)

표 기호: **●** 직접 지원 · **◐** 부분 지원(지침 수준·유료 잠금·바이너리/라이선스 제약 등 조건부) · **○** 미지원

| 도구 | 복붙형 검증 컴포넌트 | 제스처·접근성 코어 | OKLCH 색상·다크 엔진 | 편집 훅 | 정적 검사 | 배포용 브라우저 실측 | 기존 화면 리모델링·보존 검사 | `DESIGN.md` 메모리 | 순수 오픈소스·무텔레메트리 |
|---|---|---|---|---|---|---|---|---|---|
| **`suta v0.32.0`** | **●** (58패턴·14 `screen-kit`, 1,784 테스트) | **●** (의존성 0 TS 코어·RTL) | **●** (`palette.mjs --both`·440쌍·CVD) | **●** (`post-edit-hook.mjs`) | **●** (`audit.mjs`, 234파일 0/0) | **○** (내부 `measure.mjs`만) | **○** | **○** | **●** (MIT·순수 Node 22) |
| `anthropics/skills` (`frontend-design`) | **○** | **○** | **○** | **○** | **○** | **○** | **○** | **○** | **●** (Apache-2.0) |
| `ui-ux-pro-max-skill` | **○** (조회 DB만) | **○** | **○** (팔레트 DB 조회만) | **○** | **○** | **○** | **○** | **○** | **◐** (MIT + Pro) |
| `taste-skill` (v2.6.0) | **○** | **○** | **◐** (`paint.mjs`·`gradient.mjs`) | **○** | **○** | **●** (로컬 Chromium 검사) | **○** | **○** | **●** (MIT) |
| `impeccable` (v4.13.16) | **○** | **○** | **○** | **●** (PostToolUse) | **●** (63규칙·SARIF) | **●** (URL 스캔·Chrome 확장) | **◐** (조향 명령, 보존 계약 미명시) | **●** (`PRODUCT.md`·`DESIGN.md`) | **◐** (Rust 바이너리 + Pro) |
| `hallmark` (v2.0.0) | **○** (단독 HTML 테마 50종) | **○** | **○** | **●** (Floor 훅) | **●** (`sloplint.mjs` Floor) | **●** (`--render`, 8개 폭) | **●** (`redesign` `--before`/`--kept`) | **○** | **●** (MIT) |
| `emilkowalski/skills` | **○** | **○** (지침만, 코드 없음) | **○** | **○** | **○** | **○** | **○** | **○** | **●** (MIT) |
| `unslop` | **○** | **○** | **○** | **○** | **○** | **◐** (URL 워크플로·영상 생성) | **◐** (9단계 지침, 기계 검증 없음) | **○** | **◐** (CC-BY-4.0) |
| `interface-design` | **○** | **○** | **○** | **○** | **○** | **○** | **◐** (`design-review`/`deslop` 지침) | **●** (`.interface-design/system.md`) | **●** (MIT) |
| `oil-ui` (v0.37~0.38) | **○** (라이브 예시 141개) | **○** | **○** | **○** | **○** | **●** (`shoot.mjs`·탐색기) | **◐** ($19.99 Pro 잠금) | **◐** ($19.99 Pro 잠금) | **◐** (MIT + $19.99 Pro) |

매트릭스를 가로로 보면 시장의 공백이 선명하다. 왼쪽 세 열(검증된 컴포넌트·제스처 코어·OKLCH 색상 엔진)을 갖춘 도구는 `suta`뿐이다. 반대로 오른쪽 세 열(배포용 브라우저 실측·기존 화면 리모델링/보존 검사·`DESIGN.md` 영속 메모리)은 `impeccable`·`hallmark`·`interface-design`·`oil-ui`가 이미 채웠고 `suta`가 비어 있다.

---

## 4. `suta`의 독보적 강점 5가지

경쟁 9종과 나란히 놓았을 때 과장 없이 확인되는 `suta v0.32.0`의 강점은 다섯 가지다.

1. **테스트로 검증된 의존성 0 컴포넌트·제스처 코어 58종과 `screen-kit` 14종**
   상위 9종 중 어느 도구도 프로젝트에 바로 복사해 쓰는 접근성 UI 컴포넌트와 제스처 코어 라이브러리를 함께 배포하지 않는다. `suta`는 `skills/suta/patterns/` 아래 58개 패턴을 의존성 0 TypeScript 코어, React 래퍼, 접근성 CSS로 나누어 제공한다. 이 동작은 132개 테스트 파일의 1,784개 단위 테스트(총 1,906건 실행)로 검증한다. 모달·바텀시트 포커스 트랩, 가상 목록, 휠 피커, 스와이프 삭제, RTL 대응, 14종 `screen-kit` 화면 바탕 부품은 프롬프트 지침만으로 안정적으로 생성하기 어려운 실전 제품 엔지니어링 영역이다.

2. **Google M3·Apple HIG·Toss TDS 원리를 코드로 옮긴 3-Layer OKLCH 색상·다크 엔진**
   대부분의 경쟁 도구는 팔레트 추천 목록이나 사전 제작 테마를 제시하는 데 그친다. `suta`는 원시 색·의미 토큰·컴포넌트 토큰의 3계층(3-Layer) 색상 체계 위에서 `skills/suta/scripts/palette.mjs --both`를 제공한다. 이 명령 하나로 밝은 브랜드색(`#03c75a`, `#ff6f0f` 등)을 어둡게 뭉개지 않으면서 원본 발색과 글자 대비를 동시에 지키고 다크 모드까지 자동 파생한다. 4단 단조 증가 다크 표면(`canvas < surface < surface-elevated < surface-subtle`), 4종 라이트/다크 톤 프리셋(`warm-everyday`·`clean-product`·`editorial-calm`·`crisp-commerce`)의 440/440 쌍 대비 통과, CVD(색각 이상) 검사가 모두 결정론적 코드로 뒷받침된다.

3. **디자인을 위축시키지 않는 사용 문제 중심 PostToolUse 훅과 경고 0건 정적 감사**
   `skills/suta/scripts/post-edit-hook.mjs`는 키보드 접근 불가, 대비 부족, 320·390px 가로 넘침, 레이아웃 속성 애니메이션, 동작 줄이기 누락처럼 실제 사용이 망가지는 오류와 사용 문제 경고만 편집 중 되돌려준다. 취향 경고는 편집 훅에서 침묵시키고 `skills/suta/scripts/audit.mjs` CLI로 분리해, 에이전트가 과도한 경고에 위축되지 않게 설계했다. 정적 검사기는 `skills/suta` 234개 파일 전체에서 error 0건·warn 0건을 유지한다.

4. **100% 읽을 수 있는 순수 Node 22 + MIT 오픈소스(무바이너리·무텔레메트리·무페이월)**
   `impeccable`은 컴파일된 Rust 바이너리와 유료 Pro 규칙을 쓰고, `oil-ui`는 핵심 브라운필드·`DESIGN.md` 기능을 $19.99 Pro 뒤에 두며, `ui-ux-pro-max-skill`도 Pro 티어를 운영한다. `unslop`은 CC-BY-4.0 라이선스라 MIT 프로젝트와 결이 다르다. `suta`는 실행 스크립트와 패턴 코드 전체가 사람이 바로 읽고 고칠 수 있는 Node 22·TypeScript·CSS이며, 외부 전송이나 유료 잠금 없이 MIT 라이선스로 완전히 열려 있다.

5. **실패·비용·잔여 결함까지 공개하는 투명한 비교 기록**
   `docs/comparisons.md`와 `docs/comparisons.en.md`는 잘 나온 실행을 골라 싣지 않고 각 조건의 첫 실행을 그대로 비교한다. 블라인드 판정에서 진 요청, 생성 시간과 비용 증가, 심지어 `v0.32.0` 실측에서 발견한 잔여 결함(`crm-customers`의 `.kit-desk-open` 높이 21px 미달 및 1280px 폭 400px 상세 패널 겹침)까지 숨기지 않고 공개한다. 실무 개발자가 도구의 한계를 미리 알고 도입할 수 있는 신뢰 자산이다.

---

## 5. `suta`가 현재 밀리는 지점 4가지

현재 `suta v0.32.0`이 경쟁 도구들에 비해 분명히 약하거나 비어 있는 지점은 네 가지다.

1. **기존 화면 리모델링(브라운필드) 워크플로와 기능 보존 검사 부재**
   실무에서는 백지 화면 생성보다 이미 있는 화면이나 바이브코딩 산출물을 다듬는 요청이 더 잦다. `hallmark`는 `/hallmark redesign`과 `--before`/`--kept`로 기존 링크·입력 필드·이벤트 핸들러·제목이 빠지지 않았는지 기계적으로 대조하고, `impeccable`은 24개 조향 명령으로 기존 화면을 단계별로 손보며, `unslop`은 기존 URL을 9단계로 점검한다. `suta`는 새 화면 생성과 사용 문제 수정 규칙은 있으나, 기존 화면을 안전하게 개편하면서 원래 기능을 지켰는지 확인하는 전용 절차와 보존 검사가 없다.

2. **설치 사용자에게 배포되는 브라우저 실측 CLI 부재**
   `suta`의 정적 검사(`audit.mjs`)는 소스 코드만 보므로 실제 렌더링 뒤 생기는 결함을 놓친다. `v0.32.0` 실측에서 확인된 `crm-customers` 테이블 이름 버튼(`.kit-desk-open`)의 21px 높이(WCAG 2.5.8 24px 미만)와 1280px 폭에서 400px 옆 패널이 표 우측 열을 가리는 현상이 대표적이다. 이 지표를 재는 코드(`scripts/benchmark/measure.mjs`)는 현재 저장소 내부 벤치마크 도구에만 있고 `skills/suta/scripts/`로 배포되지 않는다. 그 결과 사용자는 `hallmark`(`sloplint.mjs --render`)·`impeccable`(URL 스캔+`--sarif`)·`taste-skill`(로컬 Chromium 검사)·`oil-ui`(`shoot.mjs`)처럼 설치 즉시 브라우저 실측을 돌릴 수 없다.

3. **세션을 넘나드는 영속 프로젝트 디자인 메모리(`DESIGN.md`) 부재**
   한 프로젝트에서 로그인·목록·상세·설정 화면을 여러 세션에 걸쳐 만들 때, 처음 정한 톤 프리셋·브랜드색·반경·밀도 결정을 기록하고 다음 세션이 자동으로 이어받는 표준 흐름이 없다. `impeccable`(`PRODUCT.md`·`DESIGN.md`), `interface-design`(`.interface-design/system.md`), `oil-ui`(`DESIGN.md` 거버넌스, Pro)는 이 문제를 영속 문서로 풀었다. `suta`는 기존 디자인 체계를 우선한다는 원칙은 있지만, 디자인 체계가 없는 새 프로젝트가 첫 화면에서 내린 결정을 다음 화면으로 넘기는 장치가 빠져 있다.

4. **README 첫인상 노후화와 핵심 스킬 문서의 한국어 단일 언어 한계**
   `README.md`와 `README.ko.md` 상단 대표 비교 이미지와 표가 아직 `v0.14` 시절 결과다. `v0.30`의 톤 프리셋 4종과 `v0.32`의 3-Layer OKLCH 색상·다크 엔진을 거치며 결과물이 크게 달라졌는데도, 저장소를 처음 연 사람은 옛 `v0.14` 화면과 구버전 수치를 먼저 보게 된다. 또한 데모와 README는 한국어·영어를 함께 제공하지만 에이전트가 실제로 읽는 `skills/suta/SKILL.md`와 패턴별 `PATTERN.md`는 한국어 단일 언어다. 한국어 포함 다국어 README를 제공하는 `taste-skill`(5개 언어)·`oil-ui`(6개 언어) 및 영어 기본 글로벌 생태계와 견주면 영어권 에이전트 사용자의 초기 도입 장벽이 높다.

---

## 6. 전략적 시사점 — 포지셔닝과 차용할 핵심 패턴 4가지

### 정면 대결 대신 선택해야 할 포지션: "Product UI Engineering Kit"

`suta`가 피해야 할 싸움은 분명하다.

- `anthropics/skills`나 `emilkowalski/skills` 같은 순수 마크다운 미학·감각 담론 경쟁으로는 `suta`의 테스트된 코드 자산이 드러나지 않는다.
- `taste-skill`이나 `hallmark`가 주력하는 단독 마케팅 페이지·포트폴리오·사진 아트디렉션 경쟁에 에너지를 쏟으면 강점이 분산된다.
- `impeccable`처럼 컴파일된 바이너리, 유료 Pro 규칙, 24개 슬래시 명령으로 몸집을 키우는 방향은 `suta`의 경량 진입·완전 MIT 원칙과 충돌한다.

`suta`가 잡아야 할 자리는 **"Product UI Engineering Kit"(프로덕트 UI 엔지니어링 키트)**다.

- 대상 화면: 일회성 홍보 페이지가 아니라 사용자가 매일 조작하는 웹·모바일 **제품 화면**(앱, 대시보드, 관리 표, 커머스, 예약·폼, 학습, 커뮤니티).
- 핵심 가치: 의존성 0 인터랙션·제스처 컴포넌트 58종 + 3-Layer OKLCH 라이트/다크 색상 엔진 + 사용 문제 중심 편집 훅 + 정적·브라우저 실측 검증이 하나로 묶인 100% MIT 오픈소스 엔지니어링 키트.
- 차별점: "그럴듯해 보이는 시안 한 장"이 아니라, 키보드·포커스·터치 영역·다크 모드·좁은 폭·RTL까지 실제 배포 수준으로 버티는 화면을 만든다.

### 경쟁 생태계에서 차용해 `v0.33+`에 녹일 핵심 패턴 4가지

`suta`의 순수 Node 22·MIT·경량 진입 원칙을 유지하면서, 5절의 공백과 실무 내구성을 함께 메우기 위해 다음 4단계 패턴을 순차 도입한다.

1. **브라운필드 리모델링 + 기계적 기능 보존 검사 + 무료 MIT `DESIGN.md` 메모리 (Phase 1)**
   - *착안*: `hallmark`의 `/hallmark redesign`(`--before`/`--kept` 보존 대조), `impeccable`·`unslop`의 기존 화면 개선 절차, `interface-design`·`oil-ui`(Pro)의 `DESIGN.md` 영속 메모리.
   - *`suta`식 적용*: 기존 제품 화면의 링크·폼 입력 필드·이벤트 핸들러·제목 구조를 스냅샷으로 비교하는 순수 Node 보존 검사기(`preserve.mjs`)와 절차를 추가하고, 프로젝트 루트 `DESIGN.md`에 확정한 톤·토큰·예외 결정을 저장해 다음 세션이 그대로 이어받게 한다. 경쟁 도구가 유료로 잠근 거버넌스를 MIT 무료 기본 기능으로 제공한다.

2. **배포용 브라우저 실측 검사 CLI (+ `v0.32` 후속 결함 해결) (Phase 2)**
   - *착안*: `hallmark`의 `sloplint.mjs --render`, `taste-skill`의 로컬 Chromium 검사, `oil-ui`의 `shoot.mjs`, `impeccable`의 URL 스캔.
   - *`suta`식 적용*: 저장소 내부 벤치마크(`scripts/benchmark/measure.mjs`)의 실측 기준(320·390·1280px 가로 넘침, 12px 미만 글자, WCAG 2.5.8 24px 미만 터치 영역, 요소 겹침·패널 가림, 계산 대비 4.5:1)을 `skills/suta/scripts/` 배포용 단독 CLI(`audit-render.mjs`·`audit.mjs --url`)로 승격하고, `v0.32.0` 실측에서 확인된 `screen-kit-desk.css` 결함 2건을 함께 고친다.

3. **README 첫인상 최신화(`v0.32+`)와 포지셔닝·영문 진입 전략 정리 (Phase 3)**
   - *착안*: `taste-skill`(5개 언어)·`oil-ui`(6개 언어)의 명확한 진입 문서와 `suta` 고유 자산인 투명한 전후 비교.
   - *`suta`식 적용*: `README.md`·`README.ko.md` 상단의 옛 `v0.14` 대표 비교를 최신 버전 실측으로 교체해 톤 프리셋·OKLCH 다크 모드·브라운필드 도구의 발전을 즉시 보여주고, 영어권 진입 전략(영문 `SKILL.md` 병행 여부)을 사용자 확인 뒤 반영한다.

4. **실무 에지 케이스·중간 인터럽트 스트레스 검증 체계 (`stress-check`) (Phase 4)**
   - *착안*: `emilkowalski/skills`의 `break-ui`(최악 데이터 주입)·`interrupt-ui`(애니메이션 중간 취소·연타)·`fix-layout-shift`(레이아웃 이동 제거).
   - *`suta`식 적용*: 긴 한글·영문 텍스트, 0건/999+건, 200% 확대, 닫히는 중 재오픈·빠른 연타 시나리오를 `skills/suta/references/stress-check.md`와 핵심 패턴 회귀 테스트로 고정해 프롬프트 조언을 검증된 코드 방어로 끌어올린다.

위 4단계의 구체적인 브랜치·수정 파일·수용 기준·에이전트 인수인계 절차는 연관 설계 문서 `docs/design/2026-12-23-v033-competitive-roadmap.md`에서 다룬다.
