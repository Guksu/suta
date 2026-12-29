import { useLayoutEffect, useRef, useState } from 'react'
import { refineFit, sideBearings } from './fitText'

/** 이름이 정해진 폭을 채우게 하는 훅 — 이름이 그림인 첫 화면(SiteHeroWordmark)과 제호가 표지인 매체의 홈(IssueCover)이 함께 쓴다.
 * 셈은 fitText.ts에 있고 여기서는 화면을 재기만 한다. 폰은 줄마다 블록, 넓은 화면은 한 줄로 이어지는(display: inline) <span>을 받는다. */

/** 첫 글자를 당기는 만큼(em)의 처음 값 — CSS의 기본과 같다 */
export const PULL = 0.045
/** 캔버스에 잡는 글자 크기 — 획의 끝이 정수 px로 돌아오는 브라우저가 있어 크게 잡는다 */
const PEN = 400

/** 글자 하나의 양옆 여백(em). 화면에 그리지 않고 캔버스로 잰다 */
const bearingsOf = ({ char, font }: { char: string; font: string }) => {
  const pen = document.createElement('canvas').getContext('2d')
  if (!pen) return { start: PULL, end: PULL }
  pen.font = font
  const { width, actualBoundingBoxLeft, actualBoundingBoxRight } = pen.measureText(char)
  return sideBearings({ advance: width, left: actualBoundingBoxLeft, right: actualBoundingBoxRight, size: PEN })
}

type Fitted = { key: string; wide: number; phone: number; pull: number }
type Room = { inline: number; max: number }

type FitNameInput = {
  /** 폰의 줄 */
  lines: string[]
  /** 재기 전의 어림값(cqi) — 서버가 보낸 첫 그림이 이 크기다 */
  guess: { wide: number; phone: number }
  fit: { wide: Room; phone: Room }
  /** CSS의 letter-spacing과 같은 값(em) — 넓은 화면 */
  tracking: number
  /** 폰의 자간이 다를 때 */
  phoneTracking?: number
  /** 크기의 기준(100cqi)이 되는 상자 */
  root: string
  /** 첫 획을 여백 선에 붙이는 CSS 변수의 이름 */
  pullName: string
}

export const useFitName = ({ lines, guess, fit, tracking, phoneTracking = tracking, root, pullName }: FitNameInput) => {
  const nameRef = useRef<HTMLHeadingElement>(null)
  const key = lines.join('\n')
  const first: Fitted = { key, ...guess, pull: PULL }
  const [fitted, setFitted] = useState(first)
  const current = fitted.key === key ? fitted : first

  useLayoutEffect(
    function 이름을화면폭에맞추기() {
      const heading = nameRef.current
      const box = heading?.closest(root)
      if (!heading || !box) return
      let alive = true
      const measure = () => {
        // 테스트 환경에는 폭을 재는 기능이 없다 — 어림값을 그대로 쓴다
        if (!alive || !box.clientWidth) return
        const style = getComputedStyle(heading)
        const size = parseFloat(style.fontSize)
        const font = `${style.fontWeight} ${PEN}px ${style.fontFamily}`
        const spans = [...heading.children] as HTMLElement[]
        // 폰은 줄마다 블록, 넓은 화면은 한 줄로 잇는다
        const wide = getComputedStyle(spans[0]).display === 'inline'
        const widest = spans.reduce((a, b) => (b.offsetWidth > a.offsetWidth ? b : a))
        const starts = wide ? spans.slice(0, 1) : spans
        const last = wide ? spans[spans.length - 1] : widest
        const measured = wide ? last.offsetLeft + last.offsetWidth - spans[0].offsetLeft : widest.offsetWidth
        const pull = Math.min(...starts.map((line) => bearingsOf({ char: [...line.innerText][0], font }).start))
        const end = bearingsOf({ char: [...last.innerText].at(-1) ?? '', font }).end
        const start = wide ? pull : bearingsOf({ char: [...widest.innerText][0], font }).start
        const at = wide ? 'wide' : 'phone'
        // 끝 글자 뒤에는 자간이 남는다(음수면 그만큼 획이 상자 밖으로 나간다)
        const ink = measured - ((wide ? tracking : phoneTracking) + start + end) * size
        const room = heading.clientWidth - parseFloat(style.getPropertyValue(pullName) || `${PULL}`) * size
        const now = (size / box.clientWidth) * 100
        const next = refineFit({ size: now, measured: ink, available: room, max: fit[at].max })
        // 이미 맞으면 그대로 둔다 — 고친 크기를 다시 재며 맴돌지 않게
        setFitted((before) => {
          const base = before.key === key ? before : first
          const moved = Math.abs(base.pull - pull) > 0.002
          return next === now && !moved ? before : { ...base, [at]: next, pull: moved ? Math.round(pull * 1000) / 1000 : base.pull }
        })
      }
      measure()
      document.fonts?.ready.then(measure)
      const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
      observer?.observe(heading)
      return () => {
        alive = false
        observer?.disconnect()
      }
    },
    [key],
  )

  return { nameRef, wide: current.wide, phone: current.phone, pull: current.pull }
}
