/* AI 채팅의 판정 — Enter가 하는 일, 보내기 자리의 상태, 지난 대화의 날짜 묶음, 맨 아래 여부, 막대 조각의 글자 자리.
 * DOM을 모르는 순수 함수다. 화면 연결은 ScreenKitChat.tsx, 모양은 screen-kit-chat.css. */

export type EnterAction = 'send' | 'newline' | 'none'

type EnterKey = {
  key: string
  shiftKey: boolean
  isComposing: boolean
  keyCode: number
  /** 화면 자판을 쓰는 기기(pointer: coarse) */
  touch: boolean
}

/** 한글은 마지막 글자를 조합하는 채로 Enter를 누른다. 그 Enter로 보내면 마지막 글자가 입력창에 남아 한 번 더 간다.
 * 사파리는 조합을 끝내는 Enter에서 isComposing이 이미 false라 keyCode 229도 본다 */
export const enterAction = ({ key, shiftKey, isComposing, keyCode, touch }: EnterKey): EnterAction => {
  if (key !== 'Enter' || isComposing || keyCode === 229) return 'none'
  return shiftKey || touch ? 'newline' : 'send'
}

export type ComposerState = 'empty' | 'send' | 'stop'

/** 답을 만드는 동안에는 늘 멈추기다 — 다음 말을 적고 있어도 두 말이 겹쳐 나가지 않는다 */
export const composerState = ({ text, attached, busy }: { text: string; attached: number; busy: boolean }): ComposerState => {
  if (busy) return 'stop'
  return text.trim() || attached > 0 ? 'send' : 'empty'
}

export type ChatBucket<Chat> = {
  kind: 'today' | 'week' | 'month'
  /** kind가 month일 때만 — "2026-11" */
  month?: string
  chats: Chat[]
}

/** 오늘 → 지난 7일 → 달. 시각이 아니라 날짜로 세므로 어젯밤 것은 "오늘"에 들지 않는다 */
export const chatBuckets = <Chat extends { at: Date }>({ chats, now }: { chats: Chat[]; now: Date }): ChatBucket<Chat>[] => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7)
  const buckets = new Map<string, ChatBucket<Chat>>()

  for (const chat of [...chats].sort((a, b) => b.at.getTime() - a.at.getTime())) {
    const month = `${chat.at.getFullYear()}-${String(chat.at.getMonth() + 1).padStart(2, '0')}`
    const kind = chat.at >= today ? 'today' : chat.at >= weekAgo ? 'week' : 'month'
    const key = kind === 'month' ? month : kind
    const bucket = buckets.get(key) ?? { kind, ...(kind === 'month' && { month }), chats: [] }
    bucket.chats.push(chat)
    buckets.set(key, bucket)
  }
  return [...buckets.values()]
}

/** 손가락이 조금 튕겨도 "맨 아래로" 단추가 깜빡이지 않게 48px은 맨 아래로 본다 */
export const atEnd = ({ scrollTop, clientHeight, scrollHeight, slack = 48 }: { scrollTop: number; clientHeight: number; scrollHeight: number; slack?: number }) =>
  scrollHeight - clientHeight - scrollTop <= slack

/** 긴 질문은 위를 조금 넘긴다 — 질문이 창의 절반을 넘으면 끝이 가운데에 오게 해, 답의 첫 줄이 보인다 */
export const questionOffset = ({ question, view }: { question: number; view: number }) => Math.max(0, question - view / 2)

/** 막대 밖에 적는 이름의 자리 — 맨 앞 조각이면 앞, 양 끝이면 양쪽, 나머지는 끝 */
export const outsideAlign = (inside: boolean[]): 'start' | 'end' | 'between' => {
  const first = inside[0] === false
  const last = inside.length > 1 && inside.at(-1) === false
  return first ? (last ? 'between' : 'start') : 'end'
}

/** 이름 셋부터가 막대 밖이면 어느 조각의 것인지 알 수 없다 — 조각마다 한 줄로 세운다 */
export const needsRows = (inside: boolean[]) => inside.filter((fits) => !fits).length > 2

/** 보내기를 두 번 누르면 두 번째가 같은 자리의 멈추기를 누른다 — 보낸 직후의 멈추기는 흘려보낸다 */
export const STOP_GUARD = 400
export const canStop = ({ sentAt, now }: { sentAt: number | null; now: number }) => sentAt === null || now - sentAt >= STOP_GUARD

/** 글자의 대략 폭 — 한글·한자는 0.92em, 나머지는 0.56em. 재지 않고도 칸에 들어가는지 가를 만큼만 맞는다 */
export const textWidth = ({ text, size }: { text: string; size: number }) =>
  [...text].reduce((sum, letter) => sum + (/[ᄀ-ᇿ⺀-鿿가-힯豈-﫿]/.test(letter) ? 0.92 : 0.56) * size, 0)

/** 조각마다 이름과 값이 안에 들어가는가. 못 들어가면 막대 아래에 적는다 — 빈 조각으로 두지 않는다 */
export const barLabels = ({ parts, width, size = 14, padding = 24 }: { parts: { label: string; value: number }[]; width: number; size?: number; padding?: number }) => {
  const total = parts.reduce((sum, { value }) => sum + value, 0)
  return parts.map(({ label, value }) => total > 0 && (value / total) * width >= textWidth({ text: label, size }) + padding)
}
