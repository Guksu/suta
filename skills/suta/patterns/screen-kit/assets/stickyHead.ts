/* screen-kit — 내리면 답이 남는 머리. 의존성 0, 순수 JS로도 쓴다(타입 표기만 벗긴다).
 *
 * 왜 필요한가: 앱의 첫 화면은 큰 덩어리 하나로 답한다("18:57에 가져가세요"). 목록까지 내리면 그 답도 뒤로 버튼도 화면 밖으로 나가,
 * 지금 어디에 있고 무엇을 기다리는지 모르게 된다. 머리를 위에 붙이고, 큰 덩어리가 지나간 뒤에는 그 답을 한 줄로 머리에 남긴다.
 *   data-stuck   내용이 머리 밑으로 들어왔다 — 1px 선(사진 위 머리는 흰 바탕까지)이 선다
 *   data-passed  답이 적힌 줄이 다 지나갔다 — 큰 제목이 물러나고 답 한 줄(17/600)이 그 자리에 선다
 * 모양은 screen-kit-app.css(.kit-appbar-answer)와 screen-kit-detail.css(.kit-hero-head)가 정한다.
 *
 *   const stop = watchHead({ head: document.querySelector('.kit-appbar') })
 *   const stop = watchHead({ head: document.querySelector('.kit-hero-head'), photo: document.querySelector('.kit-hero'), marks: ['.kit-info-name'] }) */

/** 머리가 답을 넘겨받는 줄 — 앞에서부터 처음 찾은 것. 다른 줄이면 그 줄에 data-head-mark를 단다 */
export const HEAD_MARKS = ['[data-head-mark]', '.kit-first-value', '.kit-visit-when', '.kit-first-line', '.kit-first-name', '.kit-first-tag-name', '.kit-first', '.kit-first-done']

type HeadStateInput = {
  /** 머리 밑으로 들어온 길이(px) — 앱 머리는 내린 만큼, 사진 위 머리는 사진 끝이 머리 끝을 넘어선 만큼 */
  under: number
  /** 답이 적힌 줄의 끝이 머리 끝보다 얼마나 아래에 있는가(px). 그런 줄이 화면에 없으면 null */
  left: number | null
}

/** 반올림으로 0.5px쯤 어긋난 것은 맨 위로 본다 — 멈춰 있는 화면에 선이 서지 않게 */
export const headState = ({ under, left }: HeadStateInput) => ({ stuck: under > 0.5, passed: left !== null && left <= 0.5 })

type WatchHeadInput = {
  head: HTMLElement
  /** 답이 적힌 줄을 찾는 선택자 — 기본은 첫 덩어리의 큰 글자(HEAD_MARKS) */
  marks?: readonly string[]
  /** 사진 위에 뜬 머리면 그 사진 — 사진이 지나갈 때까지 흰 바탕을 깔지 않는다 */
  photo?: Element | null
}

/** 머리에 data-stuck·data-passed를 붙였다 뗀다. 창이 아니라 안쪽 칸이 스크롤해도 된다 — 스크롤을 문서에서 받는다(capture) */
export const watchHead = ({ head, marks = HEAD_MARKS, photo }: WatchHeadInput) => {
  const scope = head.parentElement
  if (!scope) return () => {}
  const read = () => {
    const bar = head.getBoundingClientRect()
    // 화면을 옮겨 줄이 바뀌어도 그때의 줄을 본다
    const mark = marks.map((selector) => scope.querySelector(selector)).find(Boolean)?.getBoundingClientRect()
    const { stuck, passed } = headState({
      // 화면 틀이 위쪽에 여백을 두었으면 그만큼은 내린 것이 아니다
      under: photo ? bar.bottom - photo.getBoundingClientRect().bottom : bar.top - scope.getBoundingClientRect().top - (parseFloat(getComputedStyle(scope).paddingTop) || 0),
      left: mark && mark.height > 0 ? mark.bottom - bar.bottom : null,
    })
    head.toggleAttribute('data-stuck', stuck)
    head.toggleAttribute('data-passed', passed)
  }
  read()
  document.addEventListener('scroll', read, { capture: true, passive: true })
  window.addEventListener('resize', read)
  return () => {
    document.removeEventListener('scroll', read, { capture: true })
    window.removeEventListener('resize', read)
  }
}
