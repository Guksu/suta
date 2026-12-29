import { createElement } from 'react'
import { hasSolid, ICONS, SOLID_ICONS, solidAttrs, type IconName } from './icons'

type IconProps = {
  name: IconName
  size?: number
  strokeWidth?: number
  /** 글자 없이 아이콘만 있는 버튼이면 뜻을 적는다(화면 낭독기가 읽는다). 옆에 글자가 있으면 비워서 숨긴다 */
  label?: string
  /** 채운 꼴 — 선택된 탭·눌린 찜. 안쪽 선은 `--icon-cutout`(기본 흰색)으로 남는다. 채운 꼴이 없는 이름(icons.ts SOLID_ICONS에 없다)은 선 그대로다 */
  filled?: boolean
  /** 선과 채움을 함께 담고 CSS가 고르게 한다 — 하단 탭 바의 탭 아이콘에 쓴다(bottom-nav의 data-suta-nav). 처음에는 선만 보인다 */
  withSolid?: boolean
  className?: string
}

const lineShapes = (name: IconName) => ICONS[name].map(([tag, attrs], index) => createElement(tag, { key: index, ...attrs }))

const solidShapes = ({ name, strokeWidth }: { name: IconName; strokeWidth: number }) =>
  (SOLID_ICONS[name] ?? []).map(([tag, attrs, kind], index) => createElement(tag, { key: index, ...attrs, ...solidAttrs({ kind, strokeWidth }) }))

/** 선 아이콘 한 벌의 React 래퍼 — 색은 글자 색(currentColor)을 따른다 */
export const Icon = ({ name, size = 24, strokeWidth = 1.75, label, filled = false, withSolid = false, className }: IconProps) => {
  const solid = hasSolid(name)
  const both = withSolid && solid
  const onlySolid = filled && solid && !both

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={onlySolid ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      data-solid={both ? '' : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {both ? (
        <>
          <g>{lineShapes(name)}</g>
          <g fill="currentColor" display="none">
            {solidShapes({ name, strokeWidth })}
          </g>
        </>
      ) : onlySolid ? (
        solidShapes({ name, strokeWidth })
      ) : (
        lineShapes(name)
      )}
    </svg>
  )
}
