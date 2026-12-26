---
name: modal-dialog
description: 화면 가운데 창을 띄우고 뒤 배경을 어둡게 잠그는 모달 다이얼로그(modal dialog) 컴포넌트를 구현한다 — 백드롭 페이드, 패널 스케일 진입, 포커스 트랩·Esc·포커스 복귀 포함. "모달, 다이얼로그, 팝업, 확인창, 알림창, 가운데 뜨는 창, 오버레이" 요청과 확인·입력·안내를 배경 위에 띄울 때 쓴다. 기존 적용분의 모달 열리는 속도·크기·닫기 방식 수정에도 쓴다.
---

# modal-dialog — 모달 다이얼로그

라이브 데모: https://guksu.github.io/suta/#/modal-dialog

## 언제 쓰는가

주문 취소 확인, 로그인 요구, 약관 안내처럼 **사용자의 답을 받기 전엔 뒤 화면을 만질 수 없어야 하는** 순간. 배경이 어두워지며 패널이 떠오르는 모션은 "지금 이 결정에 집중하라"는 신호다. 바텀시트(모바일 목록 선택)·토스트(답 필요 없음)와 구분한다 — 모달은 반드시 답(확인/취소)이 있다.

**기술 선택:** 네이티브 `<dialog>` + `showModal()` + CSS transition. 포커스 트랩·배경 inert·Esc 닫기·닫힌 뒤 포커스 복귀를 브라우저가 전부 처리하므로 접근성을 직접 재구현하지 않는다. 닫을 때는 **곧바로 `close()`를 부른다.** 브라우저는 `close()`가 불릴 때까지 뒤 화면을 막기 때문에, 움직임이 끝난 뒤에 부르면 그동안 누른 것이 사라진다. 나가는 움직임은 CSS가 `display`·`overlay`를 `allow-discrete`로 붙들어 보여 주고, 들어오는 출발점은 `@starting-style`이 준다. 기다릴 타이머나 `animationend`가 없다.

| 파일 | 층 | 복사 대상 |
|------|-----|----------|
| `assets/modal-dialog.css` | 패널·백드롭 진입/퇴장 전이, 휠이 뒤 화면으로 이어지지 않게 끊기, reduced-motion | 모든 프로젝트 |
| `assets/Modal.tsx` | React 래퍼 (open 동기화, Esc·백드롭·뒤로 가기 라우팅) | React 프로젝트만 |
| `assets/createModalPress.ts` | 코어 — 바깥 누름으로 닫기, 창을 닫은 누름의 두 번째나 창을 닫은 키가 뒤 화면까지 누르지 않게 막기. 축하 창(`patterns/celebration`)이 같은 파일을 쓴다 | 모든 프로젝트 |
| `assets/createPressGuard.ts` | 코어 — 창을 닫은 자리의 두 번째 누름 막기. `createModalPress.ts`가 import한다. `<dialog>`가 아닌 창에도 쓸 수 있어 시트·드로어·사진 창 패턴이 같은 파일을 쓴다 | 모든 프로젝트 |
| `assets/createBackDismiss.ts` | 코어 — 뒤로 가기로 닫기(`patterns/bottom-sheet`와 같은 파일) | `Modal.tsx`를 쓰는 프로젝트, 뒤로 가기로 닫을 프로젝트 |

TS가 아닌 프로젝트에 복사할 때는 타입 표기를 벗겨 .jsx로 저장한다 — 로직은 그대로다.

## 사용 방법 — React

```tsx
import { useState } from 'react'
import { Modal } from './Modal'

const CancelOrder = () => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>주문 취소</button>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy="cancel-title">
        <h2 id="cancel-title">주문을 취소할까요?</h2>
        <p>조리가 시작되면 취소할 수 없어요.</p>
        <button type="button" onClick={() => setOpen(false)}>돌아가기</button>
        <button type="button" onClick={confirmCancel}>취소하기</button>
      </Modal>
    </>
  )
}
```

- `open`은 부모가 소유한다. Esc·백드롭 클릭은 `onClose`를 부를 뿐 스스로 닫지 않는다 — "정말 닫을까요?"처럼 닫기를 거부하는 로직을 부모가 넣을 수 있다.
- `labelledBy`에 제목 요소 id를 넘기면 스크린 리더가 모달 진입 시 제목을 읽는다.
- 파괴적 확인(삭제·결제)이면 `dismissOnBackdrop={false}`로 실수 닫힘을 막는다.
- `closeOnBack`을 켜면 열려 있는 동안 뒤로 가기가 페이지를 떠나지 않고 모달을 닫는다(기본 꺼짐).

## 사용 방법 — 순수 JS (React 없음)

```html
<dialog class="modal" id="cancel-dialog" aria-labelledby="cancel-title">
  <div class="modal-body">
    <h2 id="cancel-title">주문을 취소할까요?</h2>
    <button type="button" data-close>돌아가기</button>
  </div>
</dialog>
```

```js
import { createModalPress } from './createModalPress.js'

const dialog = document.getElementById('cancel-dialog')
document.getElementById('open').addEventListener('click', () => dialog.showModal())
dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close())

// 바깥 누름으로 닫기 + 두 번 누른 사람의 두 번째 누름 막기. Esc는 브라우저가 닫는다
createModalPress({ dialog, onBackdrop: () => dialog.close() })
```

## 상태와 경계

패턴을 붙인 뒤 화면에서 생기는 상황이다. "처리"가 `assets`면 이 패턴의 코드가 하고, `프로젝트`면 옮기는 쪽에서 챙긴다.

| 상황 | 어떻게 되어야 하나 | 처리 |
|---|---|---|
| 내용이 화면보다 길다 | 패널은 `min(80vh, 640px)`에서 멈추고 `.modal-body`가 스크롤한다. 끝에서 더 굴려도 뒤 페이지는 움직이지 않는다(`overscroll-behavior: contain`). 버튼은 내용 끝에 있어 끝까지 내려야 보이므로, 약관처럼 긴 글은 모달 대신 화면으로 옮긴다 | `assets` / 내용 길이는 프로젝트 |
| 모달 안 글자가 공백 없이 길다(주소·이메일이 든 버튼 문구) | 패널 폭 안에서 꺾인다. 버튼·flex 칸 안의 글자도 같다(`overflow-wrap: anywhere`) | `assets` |
| 확인 버튼을 마우스나 손가락으로 두 번 누른다 | 첫 누름에 창이 닫히고, 같은 자리(24px 안)의 다음 누름은 0.5초 동안 삼킨다. 확인 동작이 두 번 돌지도, 뒤 화면의 버튼이 눌리지도 않는다. 창이 조건부로 그려지거나 행과 함께 지워져도 같다. 키보드로 두 번 누르면 두 번째 Enter는 포커스가 돌아간 여는 버튼을 누른다 | `assets` — `createPressGuard` |
| 입력칸의 Enter(`onKeyDown`)로 저장하고 닫는다, 안쪽 창이 Esc를 직접 받아 닫는다 | 그 키는 뗄 때까지 더 일하지 않는다. 포커스를 돌려받은 여는 버튼이 눌려 창이 다시 열리거나 바깥 창까지 닫히지 않는다 | `assets` — `createModalPress` |
| 닫히는 동안(약 190ms) 뒤 화면의 버튼을 누른다 | 바로 눌린다. 창을 닫은 바로 그 자리만 위의 규칙으로 0.5초 쉰다. 같은 창을 다시 열면 닫히던 자리에서 되돌아온다. 움직임이 끝난 뒤에 `close()`를 부르게 바꾸면 이 누름이 사라진다 | `assets` |
| 입력칸의 글자를 끌어 고르다 패널 밖에서 손을 뗀다, 안쪽 파일 입력에서 고르기를 취소한다 | 창은 그대로 열려 있다. 바깥 누름은 창의 상자 밖에서 누르기 시작한 것만 센다 | `assets` |
| 모달 위에 모달을 연다 | 나중에 연 것이 위에 뜬다. Esc는 위의 것만 닫고, 포커스는 아래 모달에서 그것을 연 버튼으로 돌아간다. 백드롭이 두 겹이라 뒤가 더 어두워진다. 크롬은 두 창이 모두 사용자 조작 없이 열리면(페이지가 뜨자마자 잇달아) Esc 한 번에 둘 다 닫는다 | `assets`(네이티브 `<dialog>`) |
| 모달 안에서 메뉴·툴팁·자동완성을 쓴다 | 안쪽 것이 열려 있으면 첫 Esc는 그것만 닫는다. 툴팁과 제안 목록은 패널 밖으로 나간 부분이 패널의 `overflow: hidden`에 잘린다. 패널 가장자리의 툴팁은 안쪽 방향으로 정한다 | `assets` / 방향은 프로젝트 |
| 닫기를 거부한다(저장 중·한 번 더 확인) | `onClose`에서 `open`을 내리지 않으면 열린 채 남는다. 크롬은 사용자 조작 없이 이어진 두 번째 Esc를 막지 못하게 하고 바로 닫는데, 그때도 `onClose`를 부르고 `open`이 그대로면 다시 연다. `closeOnBack`이면 뒤로 가기도 몇 번을 눌러도 창이 받는다. 끝내 거부하면 뒤로 가기로 페이지를 떠날 수 없으므로, 저장이 끝나거나 실패하면 닫히게 한다 | `assets` / 거부하는 때는 프로젝트 |
| 열린 모달을 다른 모달로 바꾼다 | 나중에 열 것을 JSX에서 뒤에 둔다. 앞에 두면 새 창이 먼저 열리며 닫힐 창 안의 버튼을 돌아갈 자리로 기억해, 닫은 뒤 포커스가 문서 맨 앞으로 떨어진다 | `프로젝트` |
| 확인을 누른 뒤 요청이 진행 중이다 | 모달을 닫지 않는다. 확인 버튼에 `aria-busy="true"`를 걸어 다시 눌리지 않게 하고 `onClose`는 무시한다. 실패하면 모달 안에 `role="alert"` 한 줄로 알리고 버튼을 되살린다 | 프로젝트 |
| 모달을 연 버튼이 닫는 사이 사라진다(행 삭제) | 브라우저가 포커스를 돌려보낼 곳이 없어 문서 맨 앞으로 떨어진다. 닫은 뒤 목록 제목이나 다음 행으로 `focus()`를 옮긴다 | 프로젝트 |
| 창이나 어두운 배경 위에서 휠을 굴린다 | 뒤 화면은 움직이지 않는다. `showModal()`은 누름만 막아서 CSS가 `overscroll-behavior: contain`으로 끊는다. `html`에 `overflow: hidden`을 거는 방식으로 바꾸지 않는다. `body`에 `overflow-x: hidden`이 있는 페이지에서 붙은 머리가 사라지고 스크롤 자리가 튄다 | `assets` |
| 뒤로 가기를 누른다 | `closeOnBack`이면 모달만 닫히고 페이지는 그대로다. 버튼·Esc·백드롭으로 닫으면 쌓아 둔 history 항목을 걷는다. 겹친 창을 한 번에 닫거나 시트에서 모달로 넘어가도 남는 항목이 없다 | `assets` — `createBackDismiss` |
| 열린 채 화면이 바뀐다 | `<dialog>`가 문서에서 빠지며 배경의 inert가 함께 풀린다. 모달 안의 링크(`<a href>`)로 넘어갔으면 history는 건드리지 않는다. 버튼에서 라우터로 옮기면 경로가 바뀐 뒤에 닫는다. 자료를 받는 동안 닫으면 그 이동이 취소될 수 있다 | `assets` / 버튼으로 옮기기는 프로젝트 |
| 모달 안 입력창에 화면 키보드가 올라온다 | 패널은 화면 가운데에 있어 아래쪽이 키보드에 가린다. 입력이 있는 창은 좁은 화면에서 `patterns/bottom-sheet`나 전체 화면으로 낸다 | 프로젝트 |

## 커스터마이즈 포인트

| 대상 | 방법 |
|------|------|
| 속도 | `--modal-duration` (기본 250ms = 토큰 `base` — 닫힘은 자동으로 0.75배, 퇴장은 진입보다 짧게) |
| 크기 | `--modal-width`(min(420px, 100vw-32px)), 높이는 내용 기준·최대 80vh |
| 배경·모서리 | `--modal-bg`(기본은 `--color-surface-elevated`, 없으면 `--color-surface`, 그것도 없으면 흰색), `--modal-border`·`--modal-color`, `--modal-radius`(기본은 반경 토큰 `--radius-surface`, 없으면 16px), `--modal-backdrop`(기본은 `--scrim`, 없으면 검정 50%) |
| 진입 방향 | `@starting-style` 안의 `translateY(12px)` — 아래에서 떠오름. 위에서 내려오게 하려면 음수로 |

## 함께 쓰는 패턴

- `patterns/dropdown-menu` — 메뉴의 "삭제"가 여는 확인창. 메뉴가 먼저 닫히며 포커스를 `⋯`로 돌려 두므로, 모달을 닫으면 포커스가 `⋯`로 돌아온다.
- `patterns/bottom-sheet` — 좁은 화면에서 목록 고르기·입력은 시트로 낸다. 모달 안에서 시트를 열면 시트가 모달 뒤에 깔려 눌리지 않는다. 모달을 닫으며 시트를 연다.
- `patterns/loading-button` — 확인 버튼의 진행 표시. 요청이 끝날 때까지 모달을 열어 두고 버튼만 바꾼다.
- `patterns/toast-stack` — 모달을 닫은 뒤의 결과 알림. 모달이 열린 동안 띄운 토스트는 백드롭 뒤에 깔리므로 닫은 다음에 띄운다.

## 주의사항

- **`showModal()`이지 `show()`가 아니다** — `show()`는 배경 잠금·포커스 트랩·`::backdrop`이 없다.
- 바깥 누름은 `event.target === dialog`이면서 누른 자리가 창의 상자 밖일 때다(`createModalPress`). 직접 짜면서 `target`만 보면, dialog에 준 여백을 눌러도 창이 닫힌다.
- 모달 안 첫 포커스는 브라우저가 첫 포커스 가능 요소에 준다. 파괴적 버튼이 첫 번째면 실수 Enter로 실행될 수 있으니 안전한 버튼(돌아가기)을 앞에 둔다.
- 스크롤은 `.modal-body`가 담당한다 — dialog 자체에 `overflow: hidden`을 둔 것은 둥근 모서리 안으로 내용을 자르기 위해서다.
- 모달은 맨 위 층(top layer)에 뜬다. `z-index`가 아무리 커도 모달 밖의 요소는 그 위로 올라오지 못한다. 모달 위에 보여야 하는 것은 `<dialog>` 안에 그린다.
- `closeOnBack`은 history에 주소가 같은 항목을 하나 쌓는다. 같은 주소의 `popstate`에 데이터를 다시 불러오는 라우터에서는 닫을 때마다 그 동작이 돈다. 그런 프로젝트는 라우터의 방식으로 대신한다.
- **reduced-motion 대응 내장** — 이동·스케일 없이 100ms 페이드로 대체한다. 블록 제거 금지.
- **브라우저 차이.** `overlay` 전이는 크로뮴 계열만 안다. 사파리·파이어폭스에서는 닫힐 때 어두운 배경이 먼저 사라지고 패널만 옅어진다. `@starting-style`을 모르는 옛 브라우저에서는 움직임 없이 바로 열리고 닫힌다. 기능은 같다. 나가는 동안 맨 위 층에서 빠지므로, `transform`·`filter`가 걸린 조상 안에 그린 창은 그 조상 자리로 튄다. 모달은 `body` 가까이에 그린다. 휠을 끊는 `overscroll-behavior`도 넘치지 않는 상자에는 듣지 않는 옛 브라우저가 있다. 그때는 뒤 화면이 굴러간다. 크로뮴에서만 확인했다.
