# 남은 레슨 상태 원의 테 대비

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-10 |
| 작성 | Claude Code |
| 관련 경로 | `skills/suta/patterns/screen-kit/assets/screen-kit-learn.css`, `skills/suta/patterns/screen-kit/PATTERN.md`, `skills/suta/patterns/layout-principles/references/screen-conventions.md`, `demo/src/tests/screenKitLearnCommunity.test.tsx`, README 2벌 배지, `docs/worklog/2026-12-02-learning-community-parts.md`, `docs/worklog/assets/2026-12-10-lesson-circle.jpg`, `docs/releases/v0.29.0.md` |

## 1. 개요

0.29.0 코스 상세의 레슨 행에서 남은 레슨의 상태 원 테가 `#c4c4c4`였다. 흰 면에서 1.74:1이라 글자가 아닌 그래픽의 기준(WCAG 1.4.11, 3:1)에 못 미쳤다. 사용자 승인으로 기본값을 `#949494`로 올렸다. 버전은 0.29.0 그대로다. 같은 작업에서 0.29.0 릴리스 노트를 썼다.

## 2. 작업내용

- `screen-kit-learn.css`의 `.kit-learn-state::before`: `var(--kit-learn-mark-line, #c4c4c4)` → `#949494`. 흰 면 **3.03:1**(이전 1.74:1). 레슨 행은 흰 면 위에만 놓인다(데모 390에서 계산된 바탕 `rgb(255, 255, 255)` 확인). 회색 바탕 `#f3f3f3`에 놓으면 2.7:1 안팎이라 그때는 `--kit-learn-mark-line`을 더 짙게 준다.
- 문서 맞춤: `PATTERN.md` 레슨 행 표("남음 옅은 테" → "남음 회색 테 1.5(흰 면 3:1)")와 커스터마이즈 표(`--kit-learn-mark-line` 기본값), `screen-conventions.md` 코스 상세, CSS 머리 주석. 0.29.0 작업 기록의 "옅은 `#c4c4c4`를 유지" 줄 끝에 이 기록을 가리켰다.
- 테스트 1개(`screenKitLearnCommunity.test.tsx`): 테 기본값과 흰색의 대비가 3 이상. `#c4c4c4`에서 실패하는 것을 먼저 확인했다.
- 화면 비교(390, 배율 2, 영어 데모의 2단원 레슨 행):

![AS-IS · TO-BE](assets/2026-12-10-lesson-circle.jpg)

## 3. 주의사항

- `forced-colors`(고대비)에서는 브라우저가 `box-shadow`를 지워 남음·지금 레슨의 테가 보이지 않는다(Chromium 에뮬레이션에서 계산값 `none`). 이번 변경 전부터 그랬고 고치지 않았다. 완료 원은 `Highlight`로 다시 그린다.
- 모델 실행으로 재지 않았다.
