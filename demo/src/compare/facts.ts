import type { CaseId, Condition } from './cases'

/* 화면마다 잰 값 — evals/benchmark의 집계 JSON에서 옮겼고, compareRuns.test.tsx가 원본과 같은지 견준다.
 * JSON을 통째로 불러오면 첫 화면 번들이 커져 필요한 값만 적는다 */

export type RunFacts = {
  /** 접근성 검사(axe, 390px) 위반 수 */
  axe: number
  /** 12px 미만 글자 수(390px) */
  tinyText: number
  /** 카드형 상자 수 — 많고 적음이 곧 좋고 나쁨은 아니다 */
  boxes: number
  seconds: number
  costUsd: number
  /** 조작 점검 [지킴, 잰 항목]. 조작을 재지 않은 묶음에는 없다 */
  checks?: [number, number]
}

export type CaseFacts = Record<Condition, RunFacts>

export const FACTS: Record<CaseId, CaseFacts> = {
  'cart-edit': {
    baseline: { axe: 0, tinyText: 0, boxes: 5, seconds: 384, costUsd: 1.48, checks: [17, 19] },
    suta: { axe: 0, tinyText: 0, boxes: 5, seconds: 292, costUsd: 1.83, checks: [18, 19] },
  },
  'my-bookings': {
    baseline: { axe: 0, tinyText: 0, boxes: 2, seconds: 248, costUsd: 0.96, checks: [23, 25] },
    suta: { axe: 0, tinyText: 0, boxes: 0, seconds: 264, costUsd: 1.61, checks: [23, 25] },
  },
  'team-members': {
    baseline: { axe: 0, tinyText: 0, boxes: 1, seconds: 188, costUsd: 0.99, checks: [23, 23] },
    suta: { axe: 0, tinyText: 0, boxes: 0, seconds: 244, costUsd: 1.28, checks: [23, 23] },
  },
  'noodle-home-full': {
    baseline: { axe: 0, tinyText: 0, boxes: 15, seconds: 167, costUsd: 0.83 },
    suta: { axe: 0, tinyText: 0, boxes: 1, seconds: 136, costUsd: 1.53 },
  },
  'budget-month': {
    baseline: { axe: 0, tinyText: 5, boxes: 0, seconds: 104, costUsd: 0.67 },
    suta: { axe: 0, tinyText: 0, boxes: 1, seconds: 129, costUsd: 1.14 },
  },
  dashboard: {
    baseline: { axe: 0, tinyText: 0, boxes: 4, seconds: 142, costUsd: 0.91 },
    suta: { axe: 0, tinyText: 0, boxes: 0, seconds: 145, costUsd: 1.19 },
  },
}
