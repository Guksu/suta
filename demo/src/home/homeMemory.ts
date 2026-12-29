import { isCaseId, type CaseId } from '../compare/cases'
import type { DemoTier } from '../demos'
import { isAskId, type AskId } from './homeCopy'

/* 첫 화면을 떠났다가 돌아왔을 때 보던 자리를 되살린다.
 * 기록 칸(history.state)마다 번호를 남기고 그 번호로 따로 담는다 — 첫 화면을 두 번 거친 뒤 뒤로 가도 저마다의 자리로 돌아온다.
 * 로고(#/)로 새로 들어온 칸에는 번호가 없으므로 맨 위에서 시작한다 */

const KEY = 'suta-home'
const TIERS = ['all', 'core', 'specialty'] as const
export type TierFilter = 'all' | DemoTier

export type HomeMemory = {
  asked: AskId
  caseId: CaseId
  query: string
  tier: TierFilter
  /** 폰에서 특수 패턴까지 펼쳤는지 */
  open: boolean
  /** 누르고 나간 패턴 — 돌아오면 그 링크에 초점을 둔다 */
  gone: string
  y: number
}

/** #/패턴·#/credits가 아니면 첫 화면이다. #works처럼 구역으로 가는 주소도 첫 화면 안이다 */
export const isHomeHash = (hash: string) => !/^#\/./.test(hash)

/** 구역으로 바로 들어온 주소(#patterns)의 구역 이름. 그 밖에는 빈 글자 */
export const sectionOf = (hash: string) => (/^#[^/]/.test(hash) ? hash.slice(1) : '')

const entryOf = (state: unknown) => {
  const entry = (state as { sutaHome?: unknown } | null)?.sutaHome
  return typeof entry === 'string' ? entry : ''
}

/** 지금 칸의 번호. 처음 온 칸이면 새 번호를 남긴다 */
export const markHome = () => {
  const kept = entryOf(window.history.state)
  if (kept) return kept
  const entry = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  window.history.replaceState({ ...window.history.state, sutaHome: entry }, '')
  return entry
}

export const keepHome = ({ entry, memory }: { entry: string; memory: HomeMemory }) => {
  try {
    window.sessionStorage.setItem(`${KEY}:${entry}`, JSON.stringify(memory))
  } catch {
    // 저장이 막힌 브라우저에서는 처음부터 보인다
  }
}

export const recallHome = (): HomeMemory | null => {
  const entry = entryOf(window.history.state)
  if (!entry) return null
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(`${KEY}:${entry}`) ?? 'null') as HomeMemory | null
    if (!kept || !isAskId(kept.asked) || !isCaseId(kept.caseId) || !TIERS.includes(kept.tier) || typeof kept.y !== 'number') return null
    return { ...kept, open: kept.open === true }
  } catch {
    return null
  }
}
