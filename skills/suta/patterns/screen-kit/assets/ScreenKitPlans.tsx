import { useId, type CSSProperties, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-plans.css'

/* screen-kit 이어진 요금제 열의 얇은 React 래퍼 — 모양은 screen-kit-plans.css가 정한다.
 * 기능이 달라서 "무엇이 맞는지" 고르는 요금제에 쓴다. 다른 점이 양 하나뿐이면 ScreenKitGate.tsx의 TierRow다. */

export type PlanLine = { label: string; value?: ReactNode }

export type Plan = {
  id: string
  name: string
  /** 누구를 위한 것인지 한 줄 */
  fit: ReactNode
  /** 형식을 맞춘 값 */
  price: ReactNode
  unit: ReactNode
  /** 실제로 낼 돈 한 줄("1년 2,592,000원") */
  note?: ReactNode
  /** 버튼이나 링크(.kit-button). 권하는 하나만 채우고 나머지는 .kit-button-outline */
  action: ReactNode
  /** 다른 점만. 모두에 들어 있는 것은 foot에 한 번 적는다 */
  lines: PlanLine[]
}

/** 요금제마다 같은 항목을 같은 차례로 세운다. 한 요금제에만 있는 항목도 모두에게 줄이 생긴다 */
export const planLines = (plans: Pick<Plan, 'lines'>[]): PlanLine[][] => {
  const labels = [...new Set(plans.flatMap(({ lines }) => lines.map(({ label }) => label)))]
  return plans.map(({ lines }) => labels.map((label) => lines.find((line) => line.label === label) ?? { label }))
}

type PlanColumnsProps = {
  /** 셋이나 넷(둘~다섯). 싼 것부터 */
  plans: Plan[]
  /** 권하는 요금제의 id — 색 면이 되고, 폰에서 먼저 열려 있다 */
  pick: string
  /** 권하는 요금제의 낭독 글자. 화면에는 색 면이 대신한다 */
  pickLabel?: string
  /** 제목과 월·연 전환 */
  head?: ReactNode
  /** 열의 수만큼 똑같이 나뉘는 그림 한 장(<img width height alt="">) — 열마다 그 요금제에서 갖는 것이 그 자리에 있다 */
  scene?: ReactNode
  /** 모두에 들어 있는 것 한 번 */
  foot?: ReactNode
  /** 없는 항목에 적을 말 */
  noneText: string
  /** 폰에서 요금제를 고르는 칸의 이름 */
  tabsLabel: string
}

export const PlanColumns = ({ plans, pick, pickLabel, head, scene, foot, noneText, tabsLabel }: PlanColumnsProps) => {
  const group = useId()
  const lines = planLines(plans)
  return (
    <div className="kit-plans" style={{ '--kit-plans-lines': lines[0]?.length ?? 0 } as CSSProperties}>
      {head && <div className="kit-plans-head">{head}</div>}
      {scene && (
        <div className="kit-plans-scene" aria-hidden="true">
          {scene}
        </div>
      )}
      <div className="kit-plans-tabs" role="radiogroup" aria-label={tabsLabel}>
        {plans.map(({ id, name, price }) => (
          <label key={id} className="kit-plans-tab">
            <input type="radio" name={group} defaultChecked={id === pick} />
            <span>{name}</span> <strong>{price}</strong>
          </label>
        ))}
      </div>
      <ul className="kit-plans-list">
        {plans.map((plan, index) => (
          <li key={plan.id} className="kit-plan" data-pick={plan.id === pick ? '' : undefined}>
            <h2 className="kit-plan-name">
              {plan.name}
              {plan.id === pick && pickLabel && <span className="kit-sr"> {pickLabel}</span>}
            </h2>
            <p className="kit-plan-fit">{plan.fit}</p>
            <p className="kit-plan-price">
              {plan.price} <small>{plan.unit}</small>
            </p>
            <p className="kit-plan-note">{plan.note}</p>
            <div className="kit-plan-action">{plan.action}</div>
            <dl className="kit-plan-lines">
              {lines[index].map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd data-none={value === undefined ? '' : undefined}>{value ?? noneText}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {foot && <p className="kit-plans-foot">{foot}</p>}
    </div>
  )
}
