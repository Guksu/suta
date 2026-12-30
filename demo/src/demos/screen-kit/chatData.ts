import { COIN, bundleWidth } from '../../shared/chatPhotos'
import type { Lang } from '../../i18n'
import type { PastChat } from '@skills/screen-kit/assets/ScreenKitChat'

/* 한 줌 — 국수 삶는 양과 시간을 묻는 도우미. 답은 정해 둔 셈과 글에서만 나온다(데모는 어떤 API도 부르지 않는다).
 *
 * 이 서비스의 사실: 국수 양은 그램으로 말하면 모르고 손에 쥔 굵기로 말하면 안다.
 * 어른 한 명 몫이 100g, 지름 2.5cm다. 그래서 첫 물음에 고를 것이 묶음 셋이고, 답은 그 묶음의 밑동을 500원 동전 옆에 놓는다. */

export type NoodleId = 'somyeon' | 'jung' | 'kal'
export type Portion = 'less' | 'usual' | 'more'
type Text = Record<Lang, string>

/** 삶는 시간은 말린 면 가게(noodleData.ts)와 같다 */
export const CHAT_NOODLES: { id: NoodleId; name: Text; minutes: number }[] = [
  { id: 'somyeon', name: { ko: '소면', en: 'Thin wheat noodles' }, minutes: 3 },
  { id: 'jung', name: { ko: '중면', en: 'Medium wheat noodles' }, minutes: 4 },
  { id: 'kal', name: { ko: '칼국수면', en: 'Knife-cut noodles' }, minutes: 7 },
]

/** 한 명 몫(g) */
export const PORTION: Record<Portion, number> = { less: 80, usual: 100, more: 125 }

const WORDS: [RegExp, number][] = [
  [/혼자|한\s?(명|사람|그릇|분)|\b(one|just me|alone)\b/i, 1],
  [/둘|두\s?(명|사람|그릇|분)|\btwo\b/i, 2],
  [/셋|세\s?(명|사람|그릇|분)|\bthree\b/i, 3],
  [/넷|네\s?(명|사람|그릇|분)|\bfour\b/i, 4],
]

/** 적은 말에서 사람 수를 읽는다. 없으면 null */
export const readPeople = (say: string) => {
  const digits = say.match(/(\d+)\s*(명|인분|그릇|사람|분이|people|person|servings?|bowls?)/i)
  if (digits) return Number(digits[1]) || null
  return WORDS.find(([word]) => word.test(say))?.[1] ?? null
}

/** 말에 면 이름이 있으면 그것, 없으면 지금 고른 면 */
export const readNoodle = (say: string): NoodleId | null => {
  if (/칼국수|knife/i.test(say)) return 'kal'
  if (/중면|medium/i.test(say)) return 'jung'
  if (/소면|thin/i.test(say)) return 'somyeon'
  return null
}

/** 묶음의 굵기를 500원 동전에 견준 말 */
export const coinWord = ({ grams, lang }: { grams: number; lang: Lang }) => {
  const ratio = bundleWidth(grams) / COIN
  const at = [0.9, 1.1, 1.4, 1.75].findIndex((limit) => ratio <= limit)
  const words: Text[] = [
    { ko: '500원 동전보다 조금 가는', en: 'a little thinner than a ₩500 coin' },
    { ko: '500원 동전만 한', en: 'about as wide as a ₩500 coin' },
    { ko: '500원 동전보다 조금 굵은', en: 'a little wider than a ₩500 coin' },
    { ko: '500원 동전의 한 배 반쯤 되는', en: 'about one and a half ₩500 coins wide' },
    { ko: '500원 동전의 두 배쯤 되는', en: 'about two ₩500 coins wide' },
  ]
  return words[at === -1 ? 4 : at][lang]
}

/** 물은 면 100g에 1L. 끓이는 시간은 1L에 4분으로 센다 */
export const cookPlan = ({ people, portion, noodle }: { people: number; portion: Portion; noodle: NoodleId }) => {
  const grams = people * PORTION[portion]
  const boil = CHAT_NOODLES.find(({ id }) => id === noodle)?.minutes ?? 3
  const heat = people * 4
  return { grams, water: people, heat, boil, rinse: 1, total: heat + boil + 1 }
}

/* ---------------- 지난 대화 ---------------- */

export type PastReply = { lead?: Text; text?: Text; rows?: { name: Text; value: Text }[]; state?: 'stopped' | 'error' }
type Past = { id: string; ago: number; art?: string; title: Text; note?: Text; reply: PastReply }

const row = ({ ko, en }: { ko: [string, string]; en: [string, string] }) => ({ name: { ko: ko[0], en: en[0] }, value: { ko: ko[1], en: en[1] } })

export const PAST: Past[] = [
  {
    id: 'bibim',
    ago: 0,
    art: 'bibim',
    title: { ko: '비빔국수 두 그릇 양념장', en: 'Sauce for two bowls of spicy noodles' },
    note: { ko: '고추장 3큰술이 바탕', en: 'Start with 3 tbsp gochujang' },
    reply: {
      lead: { ko: '두 그릇이면 고추장 3큰술을 바탕으로 잡으세요.', en: 'For two bowls, start with 3 tablespoons of gochujang.' },
      text: { ko: '설탕이 녹도록 먼저 섞어 두고, 면은 물기를 꼭 짠 뒤에 비벼요.', en: 'Mix it first so the sugar dissolves, and squeeze the noodles dry before tossing.' },
      rows: [
        row({ ko: ['고추장', '3큰술'], en: ['Gochujang', '3 tbsp'] }),
        row({ ko: ['식초', '2큰술'], en: ['Vinegar', '2 tbsp'] }),
        row({ ko: ['설탕', '1큰술 반'], en: ['Sugar', '1½ tbsp'] }),
        row({ ko: ['간장, 참기름', '1큰술씩'], en: ['Soy sauce, sesame oil', '1 tbsp each'] }),
      ],
    },
  },
  {
    id: 'stick',
    ago: 3,
    art: 'kalguksu',
    title: { ko: '칼국수가 자꾸 들러붙어요', en: 'My knife-cut noodles stick together' },
    note: { ko: '밀가루를 털고 물은 넉넉히', en: 'Shake off the flour, use more water' },
    reply: {
      lead: { ko: '면에 묻은 밀가루를 털고, 물이 펄펄 끓을 때 넣으세요.', en: 'Shake the flour off and wait for a full boil.' },
      text: { ko: '밀가루가 남으면 물이 풀처럼 걸쭉해져서 면끼리 붙어요. 넣고 처음 30초 동안은 젓가락으로 저어 주세요. 물은 한 명에 1L예요.', en: 'Leftover flour thickens the water and glues the noodles together. Stir with chopsticks for the first 30 seconds, and use 1 liter of water per person.' },
    },
  },
  {
    id: 'keep',
    ago: 5,
    art: 'janchi',
    title: { ko: '남은 소면은 어떻게 둬요?', en: 'How do I keep leftover dry noodles?' },
    note: { ko: '밀폐해서 서늘한 곳에', en: 'Sealed, somewhere cool' },
    reply: {
      lead: { ko: '밀폐 용기에 넣어 서늘하고 어두운 곳에 두세요.', en: 'Seal them and keep them somewhere cool and dark.' },
      text: { ko: '냉장고는 꺼낼 때마다 물기가 맺혀서 면이 잘 부러져요. 삶은 면이 남았다면 다시 두지 말고 그날 드세요.', en: 'In the fridge, moisture settles on them every time you open it and they snap. Eat cooked noodles the same day.' },
    },
  },
  {
    id: 'kong',
    ago: 41,
    art: 'kong',
    title: { ko: '콩국수에는 무슨 면이 좋아요?', en: 'Which noodles suit cold soy milk soup?' },
    note: { ko: '중면, 4분', en: 'Medium, 4 minutes' },
    reply: {
      lead: { ko: '소면보다 조금 굵은 중면을 4분 삶으세요.', en: 'Boil medium noodles, a little thicker than thin wheat, for 4 minutes.' },
      text: { ko: '콩국은 걸쭉해서 가는 면은 뭉치기 쉬워요. 찬물에 여러 번 비벼 씻고 얼음물에 한 번 담갔다 건지면', en: 'Soy milk is thick, so thin noodles clump. Rinse them several times in cold water, then dip them in ice water and' },
      state: 'stopped',
    },
  },
  {
    id: 'naeng',
    ago: 47,
    art: 'naengmyeon',
    title: { ko: '냉면사리는 몇 분 삶아요?', en: 'How long do I boil naengmyeon?' },
    reply: { state: 'error' },
  },
]

export const pastChats = ({ lang, now }: { lang: Lang; now: Date }): PastChat[] =>
  PAST.map(({ id, ago, art, title, note }) => ({
    id,
    title: title[lang],
    note: note?.[lang],
    art: art && `${import.meta.env.BASE_URL}photos/${art}.webp`,
    at: new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago, ago ? 19 : 0),
  }))
