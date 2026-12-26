/**
 * 굵기 토큰 사슬 검사의 순수 로직 — 패턴 CSS의 글자 굵기가 굵기 토큰을 거치는지 본다.
 *
 * 왜: 서비스의 꼴이 획이 가는 글꼴(SUIT)을 고르면 `--weight-…` 값을 한 단계씩 올린다. `font-weight: 600`으로 적은 부품은 그대로 남아,
 * 한 화면의 주 버튼끼리 굵기가 달라진다(loading-button 600, kit-button 700).
 *
 * 기본값이 토큰과 다른 곳과 없는 이름은 motionTokenChain.ts의 findStaleFallbacks·findUnknownTokens가 함께 본다.
 */
import { declarations, lineAt, mask } from './motionTokenChain.ts'

export type WeightFinding = { line: number; value: string; text: string }

const EXEMPT = '토큰 밖'
const WEIGHT_PROP = /^(font-weight|--[\w-]*weight[\w-]*)$/
const WEIGHT = /(?<![\w.#-])([1-9]\d{2}|bold|bolder|lighter|normal)(?![\w%-])/g

/** 굵기 토큰을 거치지 않은 굵기 — 숫자 바로 앞이 `var(--weight-이름,`이 아니면 사슬 밖이다 */
export const findUnchainedWeight = (css: string): WeightFinding[] => {
  const lines = css.split('\n')
  const found: WeightFinding[] = []
  for (const { prop, value, valueStart } of declarations(mask(css))) {
    if (!WEIGHT_PROP.test(prop)) continue
    for (const match of value.matchAll(WEIGHT)) {
      const index = match.index ?? 0
      if (/var\(\s*--weight-[\w-]+\s*,\s*$/.test(value.slice(0, index))) continue
      const line = lineAt(css, valueStart + index)
      const original = lines[line - 1] ?? ''
      if (original.includes(EXEMPT)) continue
      found.push({ line, value: match[1], text: original.trim() })
    }
  }
  return found
}
