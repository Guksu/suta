import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ChatAction,
  ChatAnswer,
  ChatBar,
  ChatChip,
  ChatComposer,
  ChatFacts,
  ChatFrame,
  ChatGuess,
  ChatNext,
  ChatPicks,
  ChatScroll,
  ChatSide,
  ChatState,
  ChatTurn,
  chatBuckets,
} from '@skills/screen-kit/assets/ScreenKitChat'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { BUNDLES, COIN, bundleArt, bundleWidth, endArt } from '../../shared/chatPhotos'
import { CHAT_NOODLES, PAST, PORTION, coinWord, cookPlan, pastChats, readNoodle, readPeople, type NoodleId, type PastReply, type Portion } from './chatData'
import './chat-demo.css'

/* 한 줌 — 국수 삶는 양을 묻는 AI 채팅. 첫 물음의 묶음 셋이 답에서 동전 옆의 밑동으로 다시 나온다.
 * 답은 chatData.ts의 셈과 글에서 나온다. 기다림과 글 덩어리가 들어오는 차례만 흉내 낸다. */

type Reply =
  | { kind: 'plan'; people: number; noodle: NoodleId; portion: Portion }
  | { kind: 'broth'; people: number }
  | { kind: 'soggy' }
  | { kind: 'many'; people: number }
  | { kind: 'ask' }
  | { kind: 'past'; reply: PastReply }

type Turn = { id: number; mine: string; reply: Reply; shown: 'waiting' | 'writing' | 'done' | 'stopped' }
/** 대화마다 묶음을 따로 둔다 — 다른 대화를 열어도 만들던 답과 새 대화가 사라지지 않는다. at은 여기서 시작한 대화에만 있다 */
type Talk = { id: string; turns: Turn[]; at?: Date }

const pending = ({ shown }: Turn) => shown === 'waiting' || shown === 'writing'

const changed = ({ talks, chat, id, change }: { talks: Talk[]; chat: string; id: number; change: Partial<Turn> }) =>
  talks.map((talk) => (talk.id === chat ? { ...talk, turns: talk.turns.map((turn) => (turn.id === id ? { ...turn, ...change } : turn)) } : talk))

const COPY = defineCopy({
  ko: {
    brand: '한 줌',
    past: '지난 대화',
    pastTalk: '지난 대화(답 화면)',
    openPast: '지난 대화 열기',
    close: '대화로 돌아가기',
    newChat: '새 대화',
    group: { today: '오늘', week: '지난 7일' },
    month: (month: number) => `${month}월`,
    noPast: '아직 나눈 대화가 없어요',
    ask: '국수, 몇 명이 드세요?',
    picks: '몇 명',
    pickName: (n: number) => `${n}명`,
    pickNote: (grams: number) => `${grams}g`,
    pickSay: (n: number, noodle: string) => `${noodle}으로 ${n}명이 먹을 거예요`,
    label: '물어볼 말',
    placeholder: '예: 소면으로 세 명이 먹어요',
    more: '이어서 물어보세요',
    send: '보내기',
    stop: '답 멈추기',
    noodle: '면 고르기',
    noodles: '면 종류',
    removeNoodle: (name: string) => `${name} 빼기`,
    note: '면마다 익는 시간이 달라요. 봉지에 적힌 시간도 함께 보세요.',
    log: '나눈 대화',
    mine: '내가 한 말:',
    down: '맨 아래로',
    waiting: '답을 준비하고 있어요',
    stopped: '여기서 멈췄어요',
    again: '다시 답하기',
    error: '연결이 끊겨 답을 가져오지 못했어요',
    retry: '다시 시도',
    copy: '답 복사',
    copied: '답을 복사했어요',
    next: '이어서 할 말',
    planLead: ({ noodle, grams, coin }: { noodle: string; grams: number; coin: string }) => `${noodle} ${grams}g, ${coin} 한 줌이에요.`,
    planNote: ({ grams, boil }: { grams: number; boil: number }) => `${grams}g, ${boil}분`,
    otherLead: ({ noodle, grams, minutes }: { noodle: string; grams: number; minutes: number }) => `${noodle} ${grams}g을 ${minutes}분 삶으세요.`,
    bundle: (grams: number) => `${grams}g 묶음`,
    coin: '500원 동전',
    across: (cm: string) => `지름 ${cm}cm`,
    guess: '한 명 몫',
    portion: { less: '적게 80g', usual: '보통 100g', more: '넉넉히 125g' },
    time: (total: number) => `그릇에 담기까지 ${total}분`,
    heat: (n: number) => `물 끓이기 ${n}분`,
    boil: (n: number) => `삶기 ${n}분`,
    rinse: (n: number) => `헹구기 ${n}분`,
    water: '물',
    liters: (n: number) => `${n}L`,
    cold: '끓어오르면',
    coldValue: '찬물 반 컵, 두 번까지',
    salt: '소금',
    saltValue: '면에 간이 있어 넣지 않아요',
    nextBroth: '멸치국물도 알려 줘',
    nextSoggy: '면이 붇지 않게 하려면?',
    brothLead: ({ ml, fish }: { ml: string; fish: number }) => `국물은 물 ${ml}에 멸치 ${fish}마리면 돼요.`,
    brothText: '물이 끓으면 불을 줄이고 15분 더 끓여요. 다시마는 5분이 지나면 먼저 건져야 쓴맛이 나지 않아요.',
    fish: '국물용 멸치',
    fishValue: (n: number) => `${n}마리, 머리와 내장은 떼고`,
    kelp: '다시마',
    kelpValue: '손바닥 크기 한 장',
    soy: '국간장',
    soyValue: (n: number) => `${n}큰술, 마지막에`,
    soggyLead: '국물을 먼저 데워 두고, 면은 맨 나중에 삶으세요.',
    soggyText: '삶은 면은 찬물에 비벼 씻어 겉의 전분을 빼고 물기를 꼭 짜요. 그릇에 담은 면에 뜨거운 국물을 한 번 부었다 따라 내고, 다시 부으면 면이 데워져 국물이 식지 않아요.',
    manyLead: (n: number) => `${n}명 몫은 두 번에 나눠 삶으세요.`,
    manyText: '집에서 쓰는 냄비에는 4명 몫, 400g까지가 알맞아요. 더 넣으면 물이 식어서 면이 서로 붙어요. 첫 번째 면을 헹구는 동안 같은 물에 다음 면을 넣으면 돼요.',
    askLead: '몇 명이 드시는지 적어 주세요.',
    askText: '저는 국수 삶는 양과 시간, 국물 양을 알려 드려요. "소면으로 세 명"처럼 적으면 돼요.',
  },
  en: {
    brand: 'Handful',
    past: 'Past chats',
    pastTalk: 'Past chats (answer screen)',
    openPast: 'Open past chats',
    close: 'Back to the chat',
    newChat: 'New chat',
    group: { today: 'Today', week: 'Last 7 days' },
    month: (month: number) => new Date(2000, month - 1).toLocaleString('en', { month: 'long' }),
    noPast: 'No chats yet',
    ask: 'Noodles for how many?',
    picks: 'How many people',
    pickName: (n: number) => (n === 1 ? '1 person' : `${n} people`),
    pickNote: (grams: number) => `${grams} g`,
    pickSay: (n: number, noodle: string) => `${noodle} for ${n === 1 ? '1 person' : `${n} people`}`,
    label: 'Your question',
    placeholder: 'e.g. thin noodles for three people',
    more: 'Ask a follow-up',
    send: 'Send',
    stop: 'Stop answering',
    noodle: 'Choose noodles',
    noodles: 'Kind of noodles',
    removeNoodle: (name: string) => `Remove ${name}`,
    note: 'Cooking times differ by noodle. Check the time on the package too.',
    log: 'Chat',
    mine: 'You said:',
    down: 'Go to the bottom',
    waiting: 'Working on it',
    stopped: 'Stopped here',
    again: 'Answer again',
    error: 'The connection dropped before the answer arrived',
    retry: 'Try again',
    copy: 'Copy answer',
    copied: 'Answer copied',
    next: 'Follow-ups',
    planLead: ({ grams, coin }: { noodle: string; grams: number; coin: string }) => `Take ${grams} g, a bundle ${coin}.`,
    planNote: ({ grams, boil }: { grams: number; boil: number }) => `${grams} g, ${boil} min`,
    otherLead: ({ noodle, grams, minutes }: { noodle: string; grams: number; minutes: number }) => `Boil ${grams} g of ${noodle.toLowerCase()} for ${minutes} minutes.`,
    bundle: (grams: number) => `${grams} g bundle`,
    coin: '₩500 coin',
    across: (cm: string) => `${cm} cm across`,
    guess: 'Per person',
    portion: { less: 'Light, 80 g', usual: 'Regular, 100 g', more: 'Large, 125 g' },
    time: (total: number) => `In the bowl in ${total} minutes`,
    heat: (n: number) => `Heat water ${n} min`,
    boil: (n: number) => `Boil ${n} min`,
    rinse: (n: number) => `Rinse ${n} min`,
    water: 'Water',
    liters: (n: number) => `${n} L`,
    cold: 'If it foams up',
    coldValue: 'Half a cup of cold water, up to twice',
    salt: 'Salt',
    saltValue: 'None, the noodles are already salted',
    nextBroth: 'Tell me the anchovy broth too',
    nextSoggy: 'How do I keep them from going soft?',
    brothLead: ({ ml, fish }: { ml: string; fish: number }) => `For the broth, use ${ml} of water and ${fish} anchovies.`,
    brothText: 'Once it boils, lower the heat and simmer for 15 minutes. Take the kelp out after the first 5, or it turns bitter.',
    fish: 'Dried soup anchovies',
    fishValue: (n: number) => `${n}, heads and guts removed`,
    kelp: 'Dried kelp',
    kelpValue: 'One palm-sized piece',
    soy: 'Soup soy sauce',
    soyValue: (n: number) => `${n} tbsp, at the end`,
    soggyLead: 'Heat the broth first and boil the noodles last.',
    soggyText: 'Rub the cooked noodles under cold water to wash off the starch, then squeeze them dry. Pour hot broth over them, pour it off once, and fill the bowl again so the noodles warm up and the broth stays hot.',
    manyLead: (n: number) => `For ${n} people, boil them in two batches.`,
    manyText: 'A home pot handles about 400 g, enough for four. Any more cools the water and the noodles stick. Drop the second batch into the same water while you rinse the first.',
    askLead: 'Tell me how many people are eating.',
    askText: 'I can help with noodle amounts, cooking times and broth. Something like “thin noodles for three people” works.',
  },
})

/** 다음 답을 고른다 — 앞에서 정한 사람 수와 면을 이어 쓴다 */
const answer = ({ say, before, noodle }: { say: string; before: Turn[]; noodle: NoodleId }): Reply => {
  const people = [...before].reverse().map(({ reply }) => ('people' in reply ? reply.people : null)).find(Boolean)
  if (/국물|육수|broth/i.test(say) && !readPeople(say)) return { kind: 'broth', people: people ?? 1 }
  if (/붇|불지|퍼지|soft|soggy/i.test(say)) return { kind: 'soggy' }
  const count = readPeople(say)
  if (!count) return { kind: 'ask' }
  return count > 4 ? { kind: 'many', people: count } : { kind: 'plan', people: count, noodle: readNoodle(say) ?? noodle, portion: 'usual' }
}

const HUNGRY = { waiting: 900, writing: 500 }

export const ChatScreen = ({ first }: { first?: 'talk' }) => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const [now] = useState(() => new Date())
  const [view, setView] = useState<'talk' | 'list'>('talk')
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<number>()
  const [noodle, setNoodle] = useState<NoodleId>()
  const [choosing, setChoosing] = useState(false)
  const [status, setStatus] = useState('')
  const [talks, setTalks] = useState<Talk[]>(() =>
    first ? [{ id: 'new-0', at: now, turns: [{ id: 1, mine: t.pickSay(2, CHAT_NOODLES[0].name[lang]), reply: { kind: 'plan', people: 2, noodle: 'somyeon', portion: 'usual' }, shown: 'done' }] }] : [],
  )
  const [current, setCurrent] = useState(first ? 'new-0' : 'new-1')
  /** 말을 보내거나 다시 답하게 하면 누른 단추가 사라진다 — 그때마다 입력창으로 초점을 옮긴다 */
  const [asked, setAsked] = useState(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const talk = talks.find(({ id }) => id === current) ?? { id: current, turns: [] }
  const last = talk.turns.at(-1)
  const working = talk.turns.find(pending)
  const busy = working !== undefined
  const nameOf = (id: NoodleId) => CHAT_NOODLES.find((item) => item.id === id)?.name[lang] ?? ''

  const update = ({ id, change }: { id: number; change: Partial<Turn> }) => setTalks((was) => changed({ talks: was, chat: current, id, change }))

  useEffect(
    function comeInParts() {
      const timers = talks.flatMap(({ id: chat, turns }) =>
        turns.filter(pending).map((turn) => {
          const waiting = turn.shown === 'waiting'
          return window.setTimeout(() => setTalks((was) => changed({ talks: was, chat, id: turn.id, change: { shown: waiting ? 'writing' : 'done' } })), waiting ? HUNGRY.waiting : HUNGRY.writing)
        }),
      )
      return () => timers.forEach((timer) => window.clearTimeout(timer))
    },
    [talks],
  )

  useEffect(
    function returnToInput() {
      // 폰에서는 화면 자판이 올라와 답을 가린다
      if (asked && !window.matchMedia?.('(pointer: coarse)').matches) inputRef.current?.focus({ preventScroll: true })
    },
    [asked],
  )

  const clear = () => {
    setText('')
    setPicked(undefined)
    setNoodle(undefined)
    setChoosing(false)
    setStatus('')
  }

  const say = (words: string) => {
    const mine = words.trim()
    if (!mine || busy) return
    const reply = answer({ say: mine, before: talk.turns, noodle: noodle ?? 'somyeon' })
    const turns: Turn[] = [...talk.turns, { id: (last?.id ?? 0) + 1, mine, reply, shown: 'waiting' }]
    setTalks([...talks.filter(({ id }) => id !== current), { ...talk, at: talk.at ?? (PAST.some(({ id }) => id === current) ? undefined : new Date()), turns }])
    setAsked(asked + 1)
    clear()
  }

  const open = (id: string) => {
    const past = PAST.find((chat) => chat.id === id)
    if (past && !talks.some((item) => item.id === id))
      setTalks([...talks, { id, turns: [{ id: 1, mine: past.title[lang], reply: { kind: 'past', reply: past.reply }, shown: past.reply.state === 'stopped' ? 'stopped' : 'done' }] }])
    setCurrent(id)
    clear()
    setView('talk')
  }

  const pick = (id: string) => {
    const people = Number(id)
    setPicked(people)
    setText(t.pickSay(people, nameOf(noodle ?? 'somyeon')))
  }

  const dropNoodle = () => {
    setNoodle(undefined)
    inputRef.current?.focus()
  }

  const pickNoodle = (id: NoodleId) => {
    setNoodle(id)
    setChoosing(false)
    if (picked) setText(t.pickSay(picked, nameOf(id)))
    inputRef.current?.focus()
  }

  const drawReply = ({ turn, words }: { turn: Turn; words: boolean }): { lead?: string; parts: ReactNode[]; next?: string[] } => {
    const { reply } = turn
    if (reply.kind === 'plan') {
      const { people, portion } = reply
      const plan = cookPlan(reply)
      const name = nameOf(reply.noodle)
      const thin = reply.noodle === 'somyeon'
      return {
        lead: thin ? t.planLead({ noodle: name, grams: plan.grams, coin: coinWord({ grams: plan.grams, lang }) }) : t.otherLead({ noodle: name, grams: plan.grams, minutes: plan.boil }),
        parts: words
          ? []
          : [
              thin && (
                <div className="kit-chat-compare skd-chat-compare" key="compare">
                  <figure>
                    <img src={endArt(plan.grams)} alt="" style={{ '--cm': bundleWidth(plan.grams) } as CSSProperties} />
                    <figcaption>
                      {t.bundle(plan.grams)}
                      <span>{t.across(bundleWidth(plan.grams).toFixed(1))}</span>
                    </figcaption>
                  </figure>
                  <figure>
                    <svg viewBox="0 0 100 100" aria-hidden="true" style={{ '--cm': COIN } as CSSProperties}>
                      <circle cx="50" cy="50" r="50" fill="#b9bcc0" />
                      <circle cx="50" cy="50" r="46.5" fill="#d3d6d9" />
                      <text x="50" y="62" textAnchor="middle" fontSize="35" fontWeight="600" fill="#6e7276">
                        500
                      </text>
                    </svg>
                    <figcaption>
                      {t.coin}
                      <span>{t.across(String(COIN))}</span>
                    </figcaption>
                  </figure>
                </div>
              ),
              <ChatGuess
                key="guess"
                legend={t.guess}
                options={(Object.keys(PORTION) as Portion[]).map((value) => ({ value, label: t.portion[value] }))}
                value={portion}
                onChange={(value) => update({ id: turn.id, change: { reply: { ...reply, portion: value } } })}
              />,
              <div key="time">
                <h3 className="kit-chat-part-title">{t.time(plan.total)}</h3>
                <ChatBar
                  label={t.time(plan.total)}
                  parts={[
                    { label: t.heat(plan.heat), value: plan.heat },
                    { label: t.boil(plan.boil), value: plan.boil, key: true },
                    { label: t.rinse(plan.rinse), value: plan.rinse },
                  ]}
                />
              </div>,
              <ChatFacts
                key="facts"
                rows={[
                  { name: t.water, value: t.liters(people) },
                  { name: t.cold, value: t.coldValue },
                  { name: t.salt, value: t.saltValue },
                ]}
              />,
            ],
        next: [t.nextBroth, t.nextSoggy],
      }
    }
    if (reply.kind === 'broth') {
      const { people } = reply
      const fish = people * 10
      return {
        lead: t.brothLead({ ml: t.liters(Number((people * 0.6).toFixed(1))), fish }),
        parts: [
          <p className="kit-chat-text" key="text">
            {t.brothText}
          </p>,
          !words && (
            <ChatFacts
              key="facts"
              rows={[
                { name: t.fish, value: t.fishValue(fish) },
                { name: t.kelp, value: t.kelpValue },
                { name: t.soy, value: t.soyValue(people) },
              ]}
            />
          ),
        ],
        next: [t.nextSoggy],
      }
    }
    if (reply.kind === 'past') {
      const { lead, text: body, rows } = reply.reply
      return {
        lead: lead?.[lang],
        parts: [
          body && (
            <p className="kit-chat-text" key="text">
              {body[lang]}
            </p>
          ),
          rows && <ChatFacts key="facts" rows={rows.map(({ name, value }) => ({ name: name[lang], value: value[lang] }))} />,
        ],
      }
    }
    const [lead, body] = {
      soggy: [t.soggyLead, t.soggyText],
      many: [t.manyLead('people' in reply ? reply.people : 0), t.manyText],
      ask: [t.askLead, t.askText],
    }[reply.kind]
    return {
      lead,
      parts: [
        <p className="kit-chat-text" key="text">
          {body}
        </p>,
      ],
    }
  }

  const copy = (id: number) => {
    const answerNode = document.getElementById(`chat-answer-${id}`)
    void navigator.clipboard?.writeText(answerNode?.innerText ?? '').then(
      () => setStatus(t.copied),
      () => setStatus(''),
    )
  }

  const redo = (id: number) => {
    if (busy) return
    update({ id, change: { shown: 'waiting', reply: redone(talk.turns.find((turn) => turn.id === id)?.reply) } })
    setAsked(asked + 1)
  }
  /** 끊긴 답과 멈춘 답은 다시 하면 끝까지 나온다 */
  const redone = (reply?: Reply): Reply => {
    if (reply?.kind !== 'past') return reply ?? { kind: 'ask' }
    if (reply.reply.state === 'error')
      return { kind: 'past', reply: { lead: { ko: '끓는 물에 1분이면 돼요.', en: 'One minute in boiling water.' }, text: { ko: '가늘고 질긴 면이라 오래 두면 금세 퍼져요. 바로 찬물에 비벼 씻고 얼음물에 담갔다 건지세요.', en: 'They are thin, so they go soft fast. Rub them in cold water right away and dip them in ice water.' } } }
    return { kind: 'past', reply: { ...reply.reply, state: undefined, text: { ko: '콩국은 걸쭉해서 가는 면은 뭉치기 쉬워요. 찬물에 여러 번 비벼 씻고 얼음물에 한 번 담갔다 건지면 끝까지 쫄깃해요.', en: 'Soy milk is thick, so thin noodles clump. Rinse them several times in cold water, then dip them in ice water and they stay chewy to the end.' } } }
  }

  const composer = (
    <ChatComposer
      inputRef={inputRef}
      value={text}
      onChange={(value) => {
        setText(value)
        setPicked(undefined)
      }}
      onSend={() => say(text)}
      onStop={() => working && update({ id: working.id, change: { shown: 'stopped' } })}
      busy={busy}
      label={t.label}
      placeholder={last ? t.more : t.placeholder}
      send={{ label: t.send, icon: <Icon name="arrow-up" size={20} strokeWidth={2} /> }}
      stopLabel={t.stop}
      chips={
        choosing ? (
          <div className="kit-chat-guess" role="group" aria-label={t.noodles}>
            {CHAT_NOODLES.map(({ id, name }) => (
              <button type="button" className="kit-chat-next-button" key={id} onClick={() => pickNoodle(id)}>
                {name[lang]}
              </button>
            ))}
          </div>
        ) : (
          noodle && (
            <ChatChip remove={{ label: t.removeNoodle(nameOf(noodle)), icon: <Icon name="close" size={16} />, onClick: () => dropNoodle() }}>{nameOf(noodle)}</ChatChip>
          )
        )
      }
      tools={
        <button type="button" className="kit-chat-tool" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          <Icon name="bowl" size={20} />
          {t.noodle}
        </button>
      }
    />
  )

  /** 여기서 시작한 대화도 목록에 선다 — 제목은 처음 물은 말, 아래는 답의 결론 */
  const started = talks.flatMap(({ id, at, turns: [one] }) => {
    if (!at) return []
    const plan = one.reply.kind === 'plan' ? cookPlan(one.reply) : undefined
    return [{ id, at, title: one.mine, note: plan && t.planNote(plan), art: endArt(plan?.grams ?? 100) }]
  })
  const chats = [...started, ...pastChats({ lang, now })]

  const mark = <img className="skd-chat-mark" src={endArt(80)} alt="" width={24} height={24} />

  return (
    <div className="kit-screen skd-chat">
      <ChatFrame
        view={view}
        side={
          <ChatSide
            label={first ? t.pastTalk : t.past}
            brand={
              <>
                {mark}
                {t.brand}
              </>
            }
            newChat={
              <>
                <Icon name="pencil" size={18} />
                {t.newChat}
              </>
            }
            onNew={() => open(`new-${talks.length + 1}`)}
            groups={chatBuckets({ chats, now })}
            groupTitle={({ kind, month }) => (kind === 'month' ? t.month(Number(month?.slice(5))) : t.group[kind])}
            current={current}
            onOpen={(id) => (id === current ? setView('talk') : open(id))}
            empty={t.noPast}
            close={
              <button type="button" className="kit-icon-button kit-chat-close" aria-label={t.close} onClick={() => setView('talk')}>
                <Icon name="close" />
              </button>
            }
          />
        }
      >
        <header className="kit-chat-head">
          <button type="button" className="kit-icon-button" aria-label={t.openPast} onClick={() => setView('list')}>
            <Icon name="menu" />
          </button>
          <p className="kit-chat-head-title">{t.brand}</p>
          <button type="button" className="kit-icon-button" aria-label={t.newChat} onClick={() => open(`new-${talks.length + 1}`)}>
            <Icon name="pencil" size={22} />
          </button>
        </header>
        {talk.turns.length === 0 ? (
          <>
            <div className="kit-chat-start">
              <h1 className="kit-chat-ask">{t.ask}</h1>
              {composer}
              <ChatPicks
                label={t.picks}
                picks={BUNDLES.map((people) => ({ id: String(people), name: t.pickName(people), note: t.pickNote(people * PORTION.usual), art: bundleArt(people) }))}
                picked={picked === undefined ? undefined : String(picked)}
                onPick={pick}
                mark={<Icon name="check" size={18} strokeWidth={2.25} />}
              />
            </div>
            <p className="kit-chat-note">{t.note}</p>
          </>
        ) : (
          <ChatScroll
            label={t.log}
            turnKey={`${current}-${last?.id}`}
            down={{ label: t.down, icon: <Icon name="chevron-down" size={20} /> }}
            dock={
              <>
                {composer}
                <p className="kit-chat-note">{t.note}</p>
              </>
            }
          >
            {talk.turns.map((turn) => {
              const failed = turn.reply.kind === 'past' && turn.reply.reply.state === 'error' && turn.shown === 'done'
              const { lead, parts, next } = drawReply({ turn, words: turn.shown === 'writing' })
              const nothing = turn.shown === 'waiting' || failed || (turn.shown === 'stopped' && turn.reply.kind !== 'past')
              return (
                <ChatTurn key={turn.id} mine={turn.mine} mineLabel={t.mine}>
                  <div id={`chat-answer-${turn.id}`}>
                    <ChatAnswer lead={nothing ? undefined : lead} writing={turn.shown === 'waiting' || turn.shown === 'writing'}>
                      {!nothing && parts}
                      {turn.shown === 'waiting' && <ChatState kind="busy">{t.waiting}</ChatState>}
                      {turn.shown === 'stopped' && (
                        <ChatState kind="stopped" action={{ label: t.again, onClick: () => redo(turn.id) }}>
                          {t.stopped}
                        </ChatState>
                      )}
                      {failed && (
                        <ChatState kind="error" icon={<Icon name="alert" size={20} />} action={{ label: t.retry, onClick: () => redo(turn.id) }}>
                          {t.error}
                        </ChatState>
                      )}
                      {turn.shown === 'done' && !failed && (
                        <div className="kit-chat-actions">
                          <ChatAction label={t.copy} icon={<Icon name="copy" size={20} />} onClick={() => copy(turn.id)} />
                          <ChatAction label={t.again} icon={<Icon name="refresh" size={20} />} onClick={() => redo(turn.id)} />
                        </div>
                      )}
                      {turn.shown === 'done' && turn === last && next && <ChatNext label={t.next} says={next} onSay={say} />}
                    </ChatAnswer>
                  </div>
                </ChatTurn>
              )
            })}
          </ChatScroll>
        )}
        <p className="kit-sr" role="status">
          {status}
        </p>
      </ChatFrame>
    </div>
  )
}
