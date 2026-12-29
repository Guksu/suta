/**
 * layout-principles — 업무 도구의 바깥 틀과 부속의 꼴(의존성 0).
 *
 * 왜: 판(시간표·표·줄 목록)이 달라도 바깥이 "높이 48 흰 줄 + 밑줄 메뉴 + 오른쪽 끝의 시각·이름·톱니"로 같으면 한 회사가 낸
 * 업종별 제품으로 읽힌다(가린 판정 세 사람이 모두 그렇게 말했다, 2026-12-28). 메뉴 수 하나로 틀을 정한 탓이었다.
 * 어떻게: 일의 조건이 쓸 수 있는 틀을 거르고, 남은 것 가운데 서비스 이름이 고른다. 실제 도구도 메뉴가 셋이라고 같은 머리를 쓰지 않는다.
 * 무엇을 바꾸지 않나: 색(무채색 포함)과 뜻. 채운 강조색은 지금 할 처리 하나, 빨강은 한도를 넘긴 값 — 어느 꼴에서나 같다.
 * 그래서 어두운 띠는 이름으로 고르지 않는다. 어두운 곳에서 쓰거나 오늘의 회차·지점을 늘 봐야 할 때만이다.
 *
 * 명령은 scripts/identity.mjs '이름' --menus 3 --side, 그리는 것은 screen-kit-desk-frame.css(틀)와 screen-kit-desk-work-look.css(꼴).
 */
import { drawOf, normalizeName } from './identity.ts'

export type DeskFrameId = 'side' | 'top' | 'rail' | 'dark-top' | 'spine' | 'panel' | 'dock'
export type DeskLookId = 'face' | 'edge' | 'ring' | 'tab'
export type Desk = { frame: DeskFrameId; look: DeskLookId }

/** 도구 하나의 조건 — 화면마다가 아니라 도구 전체로 한 번 센다. 화면마다 다시 고르면 메뉴를 누를 때 틀이 바뀐다 */
export type DeskTool = {
  /** 메뉴 수 — 설정과 도움말은 빼고 */
  menus: number
  /** 화면마다 옆 칸(고를 줄이나 고른 것)이 있다 */
  side?: boolean
  /** 어두운 곳에서 쓴다(주방·공연장) */
  dark?: boolean
  /** 오늘의 회차나 지점 몇을 늘 봐야 한다 */
  passes?: boolean
}

type FrameRule = { label: string; weight: number; fits: (tool: DeskTool) => boolean }

const inDark = (tool: DeskTool) => tool.dark === true || tool.passes === true

/** 틀 일곱 — 비중은 메뉴가 여섯 이하인 실제 도구 19곳의 머리를 갈래로 센 수에 맞췄다(머리줄 없음 5 · 옆 칸의 머리 4 · 큰 날짜 머리와 아래 띠 4 · 아이콘 줄 3 · 흰 한 줄 2).
 * 한 갈래가 절반을 넘지 않게 머리줄 없음은 4, 날짜 머리는 3으로 눌렀다 */
export const DESK_FRAMES: Record<DeskFrameId, FrameRule> = {
  side: { label: '옆 메뉴 224', weight: 6, fits: (tool) => tool.menus >= 7 },
  top: { label: '위 줄 48에 글자 메뉴', weight: 2, fits: (tool) => tool.menus <= 6 },
  rail: { label: '위 줄 48 + 왼쪽 아이콘 줄 56', weight: 3, fits: (tool) => tool.menus >= 3 && tool.menus <= 6 },
  spine: { label: '위 줄 없이 왼쪽 띠 72 — 이름·메뉴·시각·사람이 띠에, 판은 큰 제목으로 시작', weight: 3, fits: (tool) => tool.menus <= 8 },
  panel: { label: '위 줄 없이 옆 칸의 머리에 이름·메뉴·찾기 — 판이 창 높이를 다 쓴다', weight: 4, fits: (tool) => tool.menus <= 4 && tool.side === true },
  dock: { label: '위에는 큰 날짜와 시각, 메뉴는 아래 띠 56', weight: 3, fits: (tool) => tool.menus <= 5 },
  'dark-top': { label: '어두운 띠 64에 회차·지점', weight: 1, fits: () => false },
}

/** 부속의 꼴 넷 — 고른 메뉴와 줄, 찾기 칸, 지금 시각, 처리 버튼의 짜임, 쇠 표시, 되돌리기가 한 벌로 움직인다.
 * 낱낱이 따로 고르면 서로 어긋난 화면이 나온다. 고른 줄은 실제 도구에서 옅은 면이 가장 많아(9 · 테두리 4 · 막대 3 · 회색 면 3) 조금 더 준다 */
export const DESK_LOOKS: Record<DeskLookId, { label: string; weight: number }> = {
  face: { label: '옅은 면', weight: 4 },
  edge: { label: '막대', weight: 3 },
  ring: { label: '테두리', weight: 3 },
  tab: { label: '판과 이어지는 면', weight: 3 },
}

/** 그 도구가 쓸 수 있는 틀 — 메뉴가 여섯 이하면 늘 셋 이상이다 */
export const deskFramesFor = (tool: DeskTool): DeskFrameId[] =>
  inDark(tool) ? ['dark-top'] : (Object.keys(DESK_FRAMES) as DeskFrameId[]).filter((id) => DESK_FRAMES[id].fits(tool))

/** 후보마다 따로 뽑아 차례를 세운다(비중 있는 순위 뽑기) — 후보 하나가 빠져도 나머지의 차례가 그대로라, 메뉴가 하나 늘었다고 틀이 바뀌지 않는다 */
const ranked = <T extends string>({ name, axis, options }: { name: string; axis: string; options: Array<[T, number]> }): T[] =>
  options
    .map(([id, weight]) => ({ id, score: Math.log(Math.max(drawOf({ name, axis: `${axis}:${id}` }), Number.EPSILON)) / weight }))
    .sort((a, b) => b.score - a.score)
    .map((one) => one.id)

/** 서비스 이름 + 일의 조건 → 틀과 부속의 꼴. 같은 이름과 조건이면 늘 같다. variant를 올리면 틀도 꼴도 다른 다음 후보다 */
export const pickDesk = ({ name, tool, variant = 1, fixed = {} }: { name: string; tool: DeskTool; variant?: number; fixed?: Partial<Desk> }): Desk => {
  const seed = normalizeName(name)
  const frames = ranked({ name: seed, axis: 'desk-frame', options: deskFramesFor(tool).map((id) => [id, DESK_FRAMES[id].weight]) })
  const looks = ranked({ name: seed, axis: 'desk-look', options: (Object.keys(DESK_LOOKS) as DeskLookId[]).map((id) => [id, DESK_LOOKS[id].weight]) })
  return { frame: fixed.frame ?? frames[(variant - 1) % frames.length], look: fixed.look ?? looks[(variant - 1) % looks.length] }
}

/** 톤(data-suta-tone)을 붙인 요소에 함께 붙인다 — screen-kit-desk-work-look.css가 읽는다. 기본 꼴(옅은 면)에는 붙일 것이 없다 */
export const deskAttributes = (desk: Desk): Record<string, string> => (desk.look === 'face' ? {} : { 'data-suta-desk': desk.look })

/** 한 줄 설명 — "왼쪽 띠 72 · 막대" */
export const describeDesk = (desk: Desk) => `${DESK_FRAMES[desk.frame].label} · 고른 것은 ${DESK_LOOKS[desk.look].label}`

/** DESIGN.md에 적을 줄 — 다음 화면이 같은 틀을 이어받게 한다 */
export const formatDeskNote = (desk: Desk) =>
  [
    `- 업무 틀: ${DESK_FRAMES[desk.frame].label}(\`data-frame="${desk.frame}"\`, React는 \`<DeskFrame kind="${desk.frame}">\`). 모든 화면이 이 틀이다`,
    `- 업무 부속: 고른 것은 ${DESK_LOOKS[desk.look].label}${desk.look === 'face' ? '(기본 — 붙일 속성 없음)' : `(\`data-suta-desk="${desk.look}"\`를 톤 속성 곁에, \`screen-kit-desk-work-look.css\`를 함께)`}. 메뉴·줄·찾기·지금 시각·처리 버튼·쇠 표시가 한 벌로 따라온다`,
    '',
  ].join('\n')
