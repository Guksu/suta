/* "같은 요청, 두 결과"에 싣는 실행 목록 — 화면 부품(CompareRuns.tsx)과 빌드 플러그인(demo/benchmarkRuns.ts)이 함께 읽는다.
 * 화면 자체는 여기 없다: evals/benchmark/artifacts의 보존 묶음에서 빌드할 때 꺼낸다(복사본을 두지 않는다).
 * 고르는 기준: suta를 실은 쪽은 요청마다 가장 새 판으로 끝까지 돈 첫 실행, suta 없는 쪽은 같은 모델로 만들어 둔 첫 실행. 잘 나온 것만 고르지 않는다.
 * suta 없는 쪽은 suta 판과 상관없으므로 다시 만들지 않았다 — 그래서 두 조건의 묶음이 다르다.
 * interaction-v0360은 창 결함을 고친 뒤 다시 만든 것이다. 고치기 전 실행(real-app-v0360의 같은 요청, 61/67)이 있다는 사실은 화면에도 적는다 */

export type Condition = 'baseline' | 'suta'
export const CONDITIONS: Condition[] = ['baseline', 'suta']

export type CaseId = 'cart-edit' | 'my-bookings' | 'team-members' | 'noodle-home-full' | 'budget-month' | 'dashboard'

export type CompareCase = {
  id: CaseId
  /** 조건마다 화면을 꺼낼 묶음 — evals/benchmark/artifacts/<이름>.json.gz */
  archives: Record<Condition, string>
  /** 요청문이 데스크톱을 말한 화면 — 자리가 넓으면 만든 폭 그대로 한 장씩 보인다 */
  desktop: boolean
}

const REMADE = { baseline: 'interaction-v0350', suta: 'interaction-v0360' }
const REAL_APP = { baseline: 'product-hero', suta: 'real-app-v0360' }

export const CASES: CompareCase[] = [
  { id: 'noodle-home-full', archives: REAL_APP, desktop: false },
  { id: 'cart-edit', archives: REMADE, desktop: false },
  { id: 'my-bookings', archives: REMADE, desktop: false },
  { id: 'team-members', archives: REMADE, desktop: true },
  { id: 'budget-month', archives: REAL_APP, desktop: false },
  { id: 'dashboard', archives: REAL_APP, desktop: true },
]
export const isCaseId = (id: unknown): id is CaseId => CASES.some((entry) => entry.id === id)

/** 사이트 뿌리에 둔다 — 화면이 부르는 photos/…가 demo/public/photos와 같은 자리를 가리켜 사진을 또 복사하지 않아도 된다 */
export const runFileName = ({ id, condition }: { id: CaseId; condition: Condition }) => `run-${id}-${condition}.html`
