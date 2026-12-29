import { phoneLabels, placeNotes, pointSide, wirePath, type PointSide, type Spot } from './catalogPoint'
import type { PhotoBox } from './catalogScale'

/** 짚는 상세(.kit-point)의 선을 화면에서 재어 긋는다. 프레임워크와 무관하다 — React는 measurePoint로 재고, 순수 HTML은 createPointLines가 재고 긋는다.
 *  글이 몇 줄이 되는지는 그려 본 뒤에야 알기 때문에 CSS만으로는 되지 않는다. 겹치지 않게 놓는 셈은 catalogPoint.ts에 있다. */

export type PointSpec = {
  /** 고르는 것을 바꿔도 같은 자리면 같은 id. 순수 HTML은 글 상자의 data-point와 맞춘다 */
  id: string
  /** 사진 속의 자리(0~1) */
  x: number
  y: number
  /** 글이 설 쪽 — 비우면 가까운 쪽 */
  side?: PointSide
  /** 글이 설 높이(사진의 비율) — 선이 물건의 잘 보이는 데를 가로지를 때만 */
  at?: number
  /** 폰의 이름표를 점에서 떼는 거리(px). 비우면 물건의 바깥쪽으로 셈한다 */
  phone?: [number, number]
}

export const WHOLE: PhotoBox = { left: 0, top: 0, right: 1, bottom: 1 }

/** 첫 줄의 가운데가 글 상자의 위 끝에서 떨어진 거리와 글끼리의 사이, 글과 선 사이(px) */
const LEAD = 13
const NOTE_GAP = 28
const WIRE_GAP = 14
/** 긴 제목 아래로 물건을 내릴 때 글과 물건 사이(px) */
const SAY_GAP = 24

/** push는 긴 제목을 피해 물건을 내리는 만큼, more는 글이 다 서도록 장면을 늘리는 만큼(px) */
export type PointDrawing = { wires: { id: string; d: string; dot: Spot }[]; tops: Record<string, number>; labels: Record<string, Spot>; push: number; more: number }

/** 지금 그려진 자리를 잰다. 짚을 자리가 없거나 아직 보이지 않으면 null. thing은 사진 속 물건의 바깥 끝(비율) */
export const measurePoint = ({ root, points, thing = WHOLE }: { root: HTMLElement; points: PointSpec[]; thing?: PhotoBox }): PointDrawing | null => {
  const photo = root.querySelector<HTMLElement>('.kit-point-photo[data-on]')
  const stage = root.getBoundingClientRect()
  if (points.length === 0 || !photo || stage.width === 0) return null
  const box = photo.getBoundingClientRect()
  const spots = points.map(({ x, y }) => ({ x: box.left - stage.left + x * box.width, y: box.top - stage.top + y * box.height }))
  const next: PointDrawing = { wires: [], tops: {}, labels: {}, push: 0, more: 0 }
  if (getComputedStyle(root).getPropertyValue('--_look').trim() !== 'web') {
    const scene = photo.parentElement?.getBoundingClientRect() ?? stage
    const from = scene.top - stage.top // 이름표는 그림의 칸 안에서만 움직인다 — 제목이나 사는 줄을 덮지 않게
    const labels = [...root.querySelectorAll<HTMLElement>('.kit-point-tags > span')]
    const { left, right, top, bottom } = thing
    const seats = phoneLabels({
      points: points.map(({ phone }, index) => ({ x: spots[index].x, y: spots[index].y - from, width: labels[index]?.offsetWidth ?? 0, move: phone })),
      centre: { x: box.left - stage.left + ((left + right) / 2) * box.width, y: box.top - scene.top + ((top + bottom) / 2) * box.height },
      inline: stage.width,
      block: scene.height,
    }).map(({ x, y }) => ({ x, y: y + from }))
    points.forEach(({ id }, index) => {
      next.labels[id] = seats[index]
      next.wires.push({ id, dot: spots[index], d: `M${spots[index].x} ${spots[index].y}L${seats[index].x} ${seats[index].y}` })
    })
    return next
  }
  // 지금 화면에 들어 있는 만큼을 빼고 재야 다시 재어도 같은 값이 나온다
  const [push, more] = ['--push', '--more'].map((name) => Number.parseFloat(root.style.getPropertyValue(name)) || 0)
  const say = root.querySelector('.kit-point-say')?.getBoundingClientRect()
  const [head, middle] = [thing.top, (thing.top + thing.bottom) / 2].map((at) => box.top + at * box.height - push)
  // 제목 옆으로 물건의 모서리가 지나는 것은 두고, 글이 물건의 가운데까지 내려오면 물건을 글 아래로 내린다
  if (say && say.right > box.left + thing.left * box.width && say.bottom > middle) next.push = Math.max(0, Math.ceil(say.bottom + SAY_GAP - head))
  const below = [...(root.querySelector('.kit-point-buy')?.children ?? [])].map((part) => part.getBoundingClientRect())
  const notes = new Map([...root.querySelectorAll<HTMLElement>('.kit-point-note')].map((note) => [note.dataset.point, note]))
  for (const side of ['start', 'end'] as const) {
    const own = points.flatMap((point, index) => {
      const note = notes.get(point.id)
      return pointSide(point) === side && note ? [{ point, spot: spots[index], note }] : []
    })
    // 글의 아래 끝 — 사는 줄에서 이 글기둥 밑에 놓인 것의 위. 치수 글은 낮고 고르는 그림은 높다
    const column = own[0]?.note.getBoundingClientRect()
    const under = below.filter(({ left, right }) => column && left < column.right && right > column.left).map(({ top }) => top - stage.top)
    const ceiling = Math.min(stage.height, ...under) - NOTE_GAP - more
    const notesAt = own.map(({ point, spot, note }) => {
      const at = note.getBoundingClientRect()
      return {
        spot,
        x: at.right - stage.left < spot.x ? at.right - stage.left + WIRE_GAP : at.left - stage.left - WIRE_GAP,
        y: point.at === undefined ? spot.y : box.top - stage.top + point.at * box.height,
        height: note.offsetHeight,
      }
    })
    const tops = placeNotes({ notes: notesAt, floor: side === 'start' && say ? say.bottom - stage.top + NOTE_GAP : 0, ceiling, gap: NOTE_GAP, lead: LEAD })
    next.more = Math.max(next.more, ...notesAt.map(({ height }, index) => Math.ceil(tops[index] + height - ceiling)))
    own.forEach(({ point }, index) => {
      const { spot, x } = notesAt[index]
      next.tops[point.id] = tops[index]
      next.wires.push({ id: point.id, dot: spot, d: wirePath({ from: { x, y: tops[index] + LEAD }, to: spot }) })
    })
  }
  return next
}

/** 장면과 글 상자의 크기가 바뀔 때마다 다시 부른다 — 글꼴이 늦게 오면 장면은 그대로인데 글의 줄 수만 바뀐다 */
export const watchPoint = ({ root, onResize }: { root: HTMLElement; onResize: () => void }) => {
  if (typeof ResizeObserver === 'undefined') return () => {}
  const watch = new ResizeObserver(onResize)
  for (const part of [root, ...root.querySelectorAll('.kit-point-say, .kit-point-note')]) watch.observe(part)
  return () => watch.disconnect()
}

const SVG = 'http://www.w3.org/2000/svg'

/** 순수 HTML에서 잰 대로 놓고 긋는다. 마크업은 screen-kit-catalog-point.css 머리 주석의 kit-point이고,
 *  글 상자(.kit-point-note)마다 data-point에 id를, 폰의 이름표(.kit-point-tags > span)는 points와 같은 차례로 둔다.
 *  고르는 것이 바뀌면 사진의 data-on과 글을 바꾼 뒤 show를 다시 부른다 */
export const createPointLines = ({ root }: { root: HTMLElement }) => {
  let shown: { points: PointSpec[]; thing?: PhotoBox } = { points: [] }
  let unwatch = () => {}

  const draw = () => {
    const notes = new Map([...root.querySelectorAll<HTMLElement>('.kit-point-note')].map((note) => [note.dataset.point, note]))
    // 글이 설 쪽을 먼저 정해야 그 자리에서 높이가 재어진다
    for (const point of shown.points) notes.get(point.id)?.setAttribute('data-side', pointSide(point))
    const next = measurePoint({ root, ...shown })
    root.style.setProperty('--push', `${next?.push ?? 0}px`)
    root.style.setProperty('--more', `${next?.more ?? 0}px`)
    const tags = root.querySelectorAll<HTMLElement>('.kit-point-tags > span')
    shown.points.forEach(({ id }, index) => {
      notes.get(id)?.style.setProperty('--top', `${next?.tops[id] ?? 0}px`)
      tags[index]?.style.setProperty('--x', `${next?.labels[id]?.x ?? 0}px`)
      tags[index]?.style.setProperty('--y', `${next?.labels[id]?.y ?? 0}px`)
    })
    const lines = (next?.wires ?? []).map(({ d, dot }) => {
      const [group, path, circle] = ['g', 'path', 'circle'].map((name) => document.createElementNS(SVG, name))
      path.setAttribute('d', d)
      for (const [name, value] of [['cx', dot.x], ['cy', dot.y], ['r', 3.5]] as const) circle.setAttribute(name, String(value))
      group.append(path, circle)
      return group
    })
    root.querySelector('.kit-point-wires')?.replaceChildren(...lines)
  }

  return {
    show: (next: { points: PointSpec[]; thing?: PhotoBox }) => {
      unwatch()
      shown = next
      draw()
      unwatch = watchPoint({ root, onResize: draw }) // 글이 갈렸을 수 있어 그때마다 새로 붙인다
    },
    stop: () => unwatch(),
  }
}
