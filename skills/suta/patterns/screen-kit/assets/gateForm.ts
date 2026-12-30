/* screen-kit — 웹의 로그인·가입·카드 결제에서 어긋나기 쉬운 판정(의존성 0).
 *
 * 왜 있는가: 빈칸으로 누른 버튼이 어느 칸으로 초점을 옮길지, "모두 동의"가 언제 켜지는지, 카드 칸을 지울 때 빗금에 막히지 않는지,
 * 버튼·요약·내역의 금액이 서로 같은지는 화면마다 다시 짜다가 틀린다. */

/* ---------------- 폼 ---------------- */

type Rule = (value: string) => string | null

/** 규칙은 화면에 보이는 칸의 차례로 적는다 — first가 초점을 옮길 칸이다 */
export const checkFields = <Name extends string>({ values, rules }: { values: Record<Name, string>; rules: Record<Name, Rule> }) => {
  const errors: Partial<Record<Name, string>> = {}
  let first: Name | null = null
  for (const name of Object.keys(rules) as Name[]) {
    const error = rules[name](values[name])
    if (error === null) continue
    errors[name] = error
    first ??= name
  }
  return { errors, first }
}

/* ---------------- 약관 ---------------- */

export type AgreeItem = { value: string; required: boolean }

/** all은 모두 동의 상자의 모습, missing은 켜지 않은 첫 필수 항목(초점을 옮길 곳) — null이면 가입할 수 있다 */
export const agreeState = ({ items, values }: { items: AgreeItem[]; values: string[] }): { all: 'on' | 'off' | 'mixed'; missing: string | null } => {
  const on = items.filter((item) => values.includes(item.value))
  return {
    all: on.length === items.length ? 'on' : on.length === 0 ? 'off' : 'mixed',
    missing: items.find((item) => item.required && !values.includes(item.value))?.value ?? null,
  }
}

export const toggleAll = ({ items, values }: { items: AgreeItem[]; values: string[] }) =>
  agreeState({ items, values }).all === 'on' ? [] : items.map((item) => item.value)

/* ---------------- 카드 칸 ---------------- */

/** 카드 번호는 길어도 19자리다 */
export const cardDigits = (value: string) => value.replace(/\D/g, '').slice(0, 19)

export const formatCard = (value: string) => cardDigits(value).replace(/(\d{4})(?=\d)/g, '$1 ')

const expiryDigits = (value: string) => {
  const digits = value.replace(/\D/g, '')
  const slash = value.indexOf('/')
  const left = slash < 0 ? digits : value.slice(0, slash).replace(/\D/g, '')
  // "5"와 "1/28"은 앞에 0을 채우고, 0을 채운 칸에 이어 적은 "012"는 12로 읽는다
  const padded = /^[2-9]/.test(left) || (slash >= 0 && left.length === 1) ? `0${left}` : slash >= 0 && left.length === 3 && left[0] === '0' ? left.slice(1) : left
  const month = padded.slice(0, 2)
  const year = padded.slice(2) + (slash < 0 ? '' : digits.slice(left.length))
  // 해를 네 자리로 적거나 자동 완성이 넣기도 한다("12/2028") — 다 적으면 뒤 두 자리만 남긴다. 세 자리째에서 자르면 2020년이 된다
  return month + (/^20\d\d/.test(year) ? year.slice(2, 4) : /^20\d$/.test(year) ? year : year.slice(0, 2))
}

/** 빗금은 해를 적기 시작할 때 넣는다. 달만 있을 때 넣으면 지우는 키가 빗금에 막힌다 */
export const formatExpiry = (value: string) => {
  const digits = expiryDigits(value)
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits
}

/** 카드는 적힌 달의 마지막 날까지 쓴다 */
export const expiryState = ({ value, now }: { value: string; now: Date }): 'ok' | 'past' | 'incomplete' => {
  const digits = expiryDigits(value)
  const month = Number(digits.slice(0, 2))
  if (digits.length !== 4 || month < 1 || month > 12) return 'incomplete'
  const year = 2000 + Number(digits.slice(2))
  return year * 12 + month < now.getFullYear() * 12 + now.getMonth() + 1 ? 'past' : 'ok'
}

/** 형식을 맞춰 다시 그린 칸의 값과 커서. 그냥 두면 가운데를 고칠 때마다 커서가 끝으로 튀어 다음 숫자가 엉뚱한 데 들어간다.
 * 커서 뒤에 남은 숫자의 개수를 지킨다. 띄어쓰기·빗금만 지워졌으면 그 앞(Delete 키면 뒤)의 숫자를 대신 지운다 */
export const retype = ({ value, caret, previous, forward, format }: { value: string; caret: number; previous: string; forward?: boolean; format: (value: string) => string }) => {
  const count = (text: string) => text.replace(/\D/g, '').length
  let head = value.slice(0, caret)
  let tail = value.slice(caret)
  if (value.length < previous.length && value.replace(/\D/g, '') === previous.replace(/\D/g, '')) {
    if (forward) tail = tail.replace(/\d/, '')
    else head = head.replace(/\d(?=\D*$)/, '')
  }
  const next = format(head + tail)
  const after = count(tail)
  let at = next.length
  while (at > 0 && count(next.slice(at)) < after) at -= 1
  // 숫자와 구분 글자 사이면 숫자 바로 뒤에 선다
  while (after > 0 && at > 0 && /\D/.test(next[at - 1])) at -= 1
  return { value: next, caret: at }
}

/* ---------------- 금액 ---------------- */

/** monthly는 매달 낼 때의 한 달 값, annual은 1년 치를 한꺼번에 낼 때의 한 달 값(landingPricing.ts와 같은 뜻) */
export const payTotals = ({ monthly, annual, billing }: { monthly: number; annual?: number | null; billing: 'monthly' | 'annual' }) => {
  const months = billing === 'annual' ? 12 : 1
  const base = monthly * months
  const discount = billing === 'annual' && typeof annual === 'number' ? Math.max(0, base - annual * months) : 0
  return { months, base, discount, total: base - discount }
}

/** 31일에 시작한 결제는 짧은 달에서 그 달의 마지막 날이다 */
export const nextPayDate = ({ from, months }: { from: Date; months: number }) => {
  const last = new Date(from.getFullYear(), from.getMonth() + months + 1, 0).getDate()
  return new Date(from.getFullYear(), from.getMonth() + months, Math.min(from.getDate(), last))
}
