import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { penCovers, penNeedsMore } from './penGlyphs'

/* 종이 위의 잉크 — 볼펜 글씨와 고무인.
 * 글꼴을 그대로 놓으면 같은 숫자가 똑같이 생겨 인쇄처럼 보인다. 글자마다 기울기·높이·크기를 조금씩 달리하고 획도 휜다.
 * 값은 적은 말에서 만든 씨앗으로 정해 다시 그려도 같은 글씨다. */

const seedOf = (text: string) => [...text].reduce((seed, letter) => (seed * 31 + letter.codePointAt(0)!) % 2147483647, 11)

const shaky = (seed: number) => {
  let now = seed || 1
  return () => (now = (now * 16807) % 2147483647) / 2147483647
}

/** 뜻이 이어진 말끼리 한 덩어리로 줄이 바뀐다 */
export const Parts = ({ of }: { of: readonly string[] }) =>
  of.map((part) => (
    <Fragment key={part}>
      <span className="skd-part">{part}</span>{' '}
    </Fragment>
  ))

/** 글씨 필터의 가짓수 — 큰 글씨(w)와 작은 글씨(s)가 여덟 개씩이다 */
const BENDS = 8

type HandProps = {
  children: string
  /** 흔들리는 정도. 작은 종이는 0.6 */
  amp?: number
  /** 같은 말이라도 칸이 다르면 다르게 */
  salt?: string | number
  /** 왼쪽 끝에서 밀리는 폭(px) — 손으로 쓴 줄은 첫 글자가 나란하지 않다 */
  drift?: number
}

export const Hand = ({ children, amp = 1, salt = '', drift = 0 }: HandProps) => {
  // 글꼴에 없는 글자가 섞이면(신청 칸에 적은 가게 이름) 통째로 활자로 둔다
  if (!penCovers(children)) return <span className="skd-hand is-typed">{children}</span>
  const next = shaky(seedOf(`${children}/${salt}`))
  let line = 0
  const style: CSSProperties = {
    transform: `translate(${(next() * drift).toFixed(1)}px, ${((next() - 0.5) * 6 * amp).toFixed(1)}px) rotate(${((next() - 0.5) * 3).toFixed(2)}deg) scale(${(1 + (next() - 0.5) * 0.08).toFixed(3)})`,
    WebkitTextStroke: `${(next() * 0.3 * amp).toFixed(2)}px`,
    filter: `url(#skd-pen-${amp < 1 ? 's' : 'w'}${Math.floor(next() * BENDS)})`,
  }
  return (
    <span className={penNeedsMore(children) ? 'skd-hand is-more' : 'skd-hand'} style={style}>
      {[...children].map((letter, index) => {
        line += (next() - 0.5) * 1.8 * amp
        const comma = letter === ',' ? (next() - 0.5) * 3 * amp : 0
        const turn = ((next() - 0.5) * 7 * amp).toFixed(1)
        return (
          <i key={index} style={{ transform: `translate(${(comma * 0.6).toFixed(1)}px, ${(line + comma).toFixed(1)}px) rotate(${turn}deg) scale(${(1 + (next() - 0.5) * 0.12).toFixed(2)}, ${(1 + (next() - 0.5) * 0.12).toFixed(2)})` }}>
            {letter}
          </i>
        )
      })}
    </span>
  )
}

/** 위 줄과 같다는 표시 — 볼펜 글꼴에 없는 글자라 획 둘을 긋는다 */
export const Ditto = ({ salt }: { salt: number }) => {
  const next = shaky(seedOf(`ditto${salt}`))
  return (
    <svg className="skd-ditto" viewBox="0 0 20 26" style={{ transform: `translate(${(6 + next() * 10).toFixed(1)}px, ${((next() - 0.5) * 7).toFixed(1)}px) rotate(${((next() - 0.5) * 8).toFixed(1)}deg)` }}>
      <path d="M7.500 5.500C7 10 5.500 15.500 3.400 20M15.800 4.600c-.4 4.700-1.800 10.200-3.900 15.200" />
    </svg>
  )
}

/** 상호 끝 글자에 걸쳐 찍은 둥근 도장. text는 두 줄 */
export const Seal = ({ children, className }: { children: string; className?: string }) => (
  <span className={className ? `skd-seal ${className}` : 'skd-seal'}>
    <span>{children}</span>
  </span>
)

/** 상호 고무인 — 상호는 크게, 아래에 주소나 대표 */
export const Stamp = ({ name, seal, children }: { name: string; seal: string; children?: ReactNode }) => (
  <span className="skd-stamp">
    <b>
      {name}
      <Seal>{seal}</Seal>
    </b>
    {children}
  </span>
)

/** 화면에 한 번만 두는 필터 — 볼펜의 휘는 획, 크게 확대한 볼펜 자국, 번진 도장 */
export const InkFilters = () => (
  <svg width="0" height="0" className="skd-ink" aria-hidden="true">
    <defs>
      {(['w', 's'] as const).flatMap((size) =>
        Array.from({ length: BENDS }, (_, index) => (
          <filter key={`${size}${index}`} id={`skd-pen-${size}${index}`} x="-15%" y="-30%" width="130%" height="160%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={size === 'w' ? '.028 .034' : '.05 .06'} numOctaves={1} seed={index * 7 + (size === 'w' ? 2 : 58)} />
            <feDisplacementMap in="SourceGraphic" scale={size === 'w' ? 8 : 4} xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation={size === 'w' ? 0.32 : 0.22} />
          </filter>
        )),
      )}
      <filter id="skd-stamp-ink" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves={2} seed={4} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={1.4} result="d" />
        <feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves={2} seed={9} />
        <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 0 0 2.25" result="g" />
        <feComposite in="d" in2="g" operator="in" />
      </filter>
      <filter id="skd-ballpen" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".008 .01" numOctaves={1} seed={12} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={18} result="d0" />
        <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves={2} seed={5} result="n2" />
        <feDisplacementMap in="d0" in2="n2" scale={2.6} result="d1" />
        <feGaussianBlur in="d1" stdDeviation={1.7} />
        <feComponentTransfer result="d">
          <feFuncA type="linear" slope={2.6} intercept={-0.8} />
        </feComponentTransfer>
        <feTurbulence type="fractalNoise" baseFrequency=".55 .4" numOctaves={3} seed={3} />
        <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -.55 0 0 1.2" result="g" />
        <feComposite in="d" in2="g" operator="in" />
      </filter>
    </defs>
  </svg>
)

/** 1의 삐침인지 7의 가로획인지 갈리지 않는 획. [x, y, 굵기]를 지나는 곡선의 양옆을 이어 붓 자국처럼 굵기가 달라진다 */
const ONE_OR_SEVEN: [number, number, number][] = [
  [545, 259, 10], [549, 257, 18], [562, 252, 15], [577, 246, 16], [590, 240, 20], [599, 240, 23], [602, 249, 22], [600, 268, 17],
  [593, 302, 14], [586, 338, 16], [580, 372, 20], [575, 404, 19], [571, 430, 15], [568, 448, 9], [567, 454, 5],
]

export const oneOrSeven = (() => {
  const last = ONE_OR_SEVEN.length - 1
  const between = ({ from, t, axis }: { from: number; t: number; axis: 0 | 1 | 2 }) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map((step) => ONE_OR_SEVEN[Math.min(last, Math.max(0, from + step))][axis])
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
  }
  const spine = Array.from({ length: last * 10 }, (_, index) => {
    const at = { from: Math.floor(index / 10), t: (index % 10) / 10 }
    return [between({ ...at, axis: 0 }), between({ ...at, axis: 1 }), between({ ...at, axis: 2 })]
  })
  const edge = spine.reduce<number[][]>((points, [x, y, width], index) => {
    const before = spine[Math.max(0, index - 1)]
    const after = spine[Math.min(spine.length - 1, index + 1)]
    const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1
    const nx = ((-(after[1] - before[1]) / length) * width) / 2
    const ny = (((after[0] - before[0]) / length) * width) / 2
    return [[x - nx, y - ny], ...points, [x + nx, y + ny]]
  }, [])
  return `M${edge.map((point) => point.map((value) => value.toFixed(1)).join(' ')).join('L')}Z`
})()
