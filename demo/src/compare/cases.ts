/* "같은 요청, 두 결과"에 싣는 실행 목록 — 화면 부품(CompareRuns.tsx)과 빌드 플러그인(demo/benchmarkRuns.ts)이 함께 읽는다.
 * 화면 자체는 여기 없다: evals/benchmark/artifacts의 보존 묶음에서 빌드할 때 꺼낸다(복사본을 두지 않는다).
 * 고르는 기준: 같은 모델로 두 조건을 함께 잰 가장 최근 두 묶음의 모든 요청, 조건마다 첫 실행. 잘 나온 것만 고르지 않는다.
 * 더 나중의 real-app-v0360은 suta 쪽만 만든 묶음이라 여기 싣지 않았다(조작 점검 61/67 — docs/comparisons.md). */

export type Condition = 'baseline' | 'suta'
export const CONDITIONS: Condition[] = ['baseline', 'suta']

export type CaseId = 'cart-edit' | 'my-bookings' | 'team-members' | 'noodle-home-full' | 'budget-month' | 'dashboard'

export type CompareCase = {
  id: CaseId
  /** evals/benchmark/artifacts/<archive>.json.gz */
  archive: string
  /** 요청문이 데스크톱을 말한 화면 — 1280 폭으로도 볼 수 있게 한다 */
  desktop: boolean
}

export const CASES: CompareCase[] = [
  { id: 'cart-edit', archive: 'interaction-v0350', desktop: false },
  { id: 'my-bookings', archive: 'interaction-v0350', desktop: false },
  { id: 'team-members', archive: 'interaction-v0350', desktop: true },
  { id: 'noodle-home-full', archive: 'product-hero', desktop: false },
  { id: 'budget-month', archive: 'product-hero', desktop: false },
  { id: 'dashboard', archive: 'product-hero', desktop: true },
]

/** 사이트 뿌리에 둔다 — 화면이 부르는 photos/…가 demo/public/photos와 같은 자리를 가리켜 사진을 또 복사하지 않아도 된다 */
export const runFileName = ({ id, condition }: { id: CaseId; condition: Condition }) => `run-${id}-${condition}.html`
