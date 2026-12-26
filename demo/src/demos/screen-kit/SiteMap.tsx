import { defineCopy, useDemoLang } from '../../demoLang'
import { SHOP } from './siteData'

/* 오시는 길 지도 — 성수역 3번 출구에서 가게까지의 길 하나만 짙게 그린 그림.
 * 768 × 520을 기준으로 그리고, 폰은 같은 길을 scale배로 줄인다. 글자는 크기를 그대로 둬야 읽히므로 svg를 통째로 줄이지 않는다.
 * 색과 글자 크기는 site-demo.css의 .skd-map이 토큰으로 정한다(다크에서도 읽히게). */

const COPY = defineCopy({
  ko: { station: '성수역', north: '아차산로', down: '성수이로', street: '연무장길' },
  en: { station: 'Seongsu Stn.', north: 'Achasan-ro', down: 'Seongsui-ro', street: 'Yeonmujang-gil' },
})

type Spot = [x: number, y: number]
type Road = { points: Spot[]; width: number }

const CENTER: Spot = [384, 262]
const RAIL: Spot[] = [[-160, 118], [260, 86], [980, 40]]
/** 3번 출구 → 큰길 → 연무장길 → 가게 */
const ROUTE: Spot[] = [[258, 104], [264, 200], [274, 335], [508, 321]]
const PIN: Spot = [508, 316]

const MAIN: Road[] = [
  { points: RAIL, width: 26 },
  { points: [[214, -120], [246, 90], [292, 640]], width: 22 },
]
const MIDDLE: Road[] = [
  { points: [[-160, 352], [268, 336], [980, 296]], width: 14 },
  { points: [[560, -100], [574, 66], [600, 640]], width: 14 },
  { points: [[-160, 512], [282, 508], [980, 470]], width: 12 },
]
const LANES: Road[] = [
  { points: [[-160, 226], [257, 212], [586, 190], [980, 172]], width: 9 },
  { points: [[78, 100], [92, 344], [100, 640]], width: 9 },
  { points: [[404, 78], [418, 204], [430, 328], [440, 640]], width: 8 },
  { points: [[700, 60], [714, 180], [722, 308], [736, 640]], width: 9 },
  { points: [[274, 422], [594, 404], [980, 388]], width: 8 },
  { points: [[-160, 432], [96, 428], [276, 424]], width: 8 },
  { points: [[496, 196], [506, 324]], width: 7 },
  { points: [[640, 184], [652, 312]], width: 7 },
  { points: [[-20, 226], [-10, 640]], width: 8 },
  { points: [[160, 222], [170, 348]], width: 7 },
]

/** 늘 같은 순서로 나오는 난수 — 건물 자리가 그릴 때마다 바뀌면 안 된다 */
const steadyRandom = (seed: number) => {
  let now = seed
  return () => {
    now = (now * 16807) % 2147483647
    return now / 2147483647
  }
}

/** 건물 — 길과 같은 기울기로 촘촘히 놓고, 길이 그 위를 지나가게 한다 */
const BUILDINGS = (() => {
  const random = steadyRandom(77)
  const blocks: { x: number; y: number; base: number; width: number; height: number }[] = []
  for (let row = -60; row < 600; row += 38) {
    for (let x = -120; x < 900; ) {
      const width = 24 + random() * 40
      const height = 22 + random() * 11
      const gap = 4 + random() * 6
      const base = row - x * 0.055
      if (random() > 0.1) blocks.push({ x, y: base + random() * 3, base, width, height })
      x += width + gap
    }
  }
  return blocks
})()

type SiteMapProps = { size: 'wide' | 'phone' }

const SIZES = {
  wide: { width: 768, height: 520, scale: 1, road: 1, rail: 4, route: 3, exit: 24, labels: { north: [690, 48], down: [286, 462], street: [662, 318] } as Record<string, Spot>, drop: { north: 30, street: 4 } },
  // 길 이름은 좁은 화면에서 잘리지 않는 자리로 옮긴다
  phone: { width: 390, height: 280, scale: 0.6, road: 0.74, rail: 3, route: 2.5, exit: 30, labels: { north: [560, 66], down: [281, 412], street: [640, 319] } as Record<string, Spot>, drop: { north: 20, street: 3 } },
}

export const SiteMap = ({ size }: SiteMapProps) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const { width, height, scale, road, rail, route, exit, labels, drop } = SIZES[size]
  const px = (x: number) => Number(((x - CENTER[0]) * scale + width / 2).toFixed(1))
  const py = (y: number) => Number(((y - CENTER[1]) * scale + height / 2).toFixed(1))
  const line = (points: Spot[]) => points.map(([x, y], index) => `${index ? 'L' : 'M'}${px(x)} ${py(y)}`).join('')
  const roads = ({ list, className, grow = 0 }: { list: Road[]; className: string; grow?: number }) =>
    list.map((item) => <path key={line(item.points)} className={className} d={line(item.points)} strokeWidth={Number(((item.width + grow) * road).toFixed(1))} />)
  const name = ({ at, text, angle, dy }: { at: Spot; text: string; angle: number; dy: number }) => (
    <text x={px(at[0])} y={py(at[1])} dy={dy} transform={`rotate(${angle} ${px(at[0])} ${py(at[1])})`}>
      {text}
    </text>
  )
  // 영어 이름은 한글의 두 배라 폰에서 그림 밖으로 나간다 — 역 상자를 넓히고, 길 이름은 안쪽으로, 가게 이름은 핀 위 가운데로 옮긴다
  const long = lang === 'en'
  const stationWidth = long ? 104 : 74
  const street: Spot = long && size === 'phone' ? [604, 319] : labels.street
  const exitAt = { x: px(ROUTE[0][0] + 2), y: py(ROUTE[0][1] + exit) }

  return (
    // 뜻은 바깥 상자(role="img")의 이름이 말한다
    <svg className="skd-map" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect className="skd-map-ground" width={width} height={height} />
      <g className="skd-map-block">
        {BUILDINGS.map((block) => (
          <rect key={`${block.x} ${block.base}`} x={px(block.x)} y={py(block.y)} width={Number((block.width * scale).toFixed(1))} height={Number((block.height * scale).toFixed(1))} transform={`rotate(-3.2 ${px(block.x)} ${py(block.base)})`} />
        ))}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {roads({ list: [...MAIN, ...MIDDLE, ...LANES], className: 'skd-map-edge', grow: 5 })}
        {roads({ list: [...LANES, ...MIDDLE, ...MAIN], className: 'skd-map-road' })}
        <path className="skd-map-rail" d={line(RAIL)} strokeWidth={rail} />
        <path className="skd-map-route" d={line(ROUTE)} strokeWidth={route} />
      </g>
      <g className="skd-map-names">
        {name({ at: labels.north, text: t.north, angle: -3.7, dy: drop.north })}
        {name({ at: labels.down, text: t.down, angle: 85, dy: 4 })}
        {name({ at: street, text: t.street, angle: -3.3, dy: drop.street })}
      </g>
      <g className="skd-map-station" transform={`translate(${px(258)} ${py(86)})`}>
        <rect x={-stationWidth / 2} y={-15} width={stationWidth} height={30} rx={6} />
        <text y={4.5}>{t.station}</text>
      </g>
      <g className="skd-map-exit">
        <circle cx={exitAt.x} cy={exitAt.y} r={9.5} />
        <text x={exitAt.x} y={exitAt.y + 4.2}>
          3
        </text>
      </g>
      <g className="skd-map-shop" transform={`translate(${px(PIN[0])} ${py(PIN[1])})`}>
        <ellipse cy={1} rx={7} ry={2.5} opacity={0.18} />
        <path d="M0 0C-5-8-15-14.500-15-24.500a15 15 0 0 1 30 0C15-14.500 5-8 0 0Z" />
        <circle cy={-24.5} r={5.5} />
        <text x={long ? 0 : 22} y={long ? -52 : -20} textAnchor={long ? 'middle' : undefined}>
          {SHOP.name[lang]}
        </text>
      </g>
    </svg>
  )
}
