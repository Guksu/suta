import { clockOf } from '@skills/screen-kit/assets/deskBoard'
import type { Lang } from '../../i18n'
import type { ChangeId, NoteId, OrderLine, Place } from './serviceDay'
import { shortName } from './shopApp'
import { ROOMS, type RoomId } from './siteData'

/* 업무 화면 셋(주문 · 주방 전표 · 별실)이 함께 쓰는 말 — 자리 이름, 바꿔 달라는 것, 걸린 시간. 화면마다 따로 적으면 "홀 3"과 "3번 자리"가 섞인다 */

/** 앞말의 받침으로 이음을 고른다 — "문자를"·"주문을". 숫자로 끝나면 숫자의 소리로 */
export const josa = (word: string, open: string, closed: string) => {
  const last = word.trim().at(-1) ?? ''
  const code = last.charCodeAt(0) - 0xac00
  const has = code >= 0 && code < 11172 ? code % 28 > 0 : '013678'.includes(last)
  return word + (has ? closed : open)
}

/** 걸린 시간 — "19분" · "1시간 30분" */
export const span = ({ minutes, lang }: { minutes: number; lang: Lang }) => {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (lang === 'en') return [hours > 0 && `${hours} hr`, (rest > 0 || hours === 0) && `${rest} min`].filter(Boolean).join(' ')
  return [hours > 0 && `${hours}시간`, (rest > 0 || hours === 0) && `${rest}분`].filter(Boolean).join(' ')
}

/** 판의 줄·고르는 칸에 들어가는 짧은 방 이름 — 영어의 "Room"은 칸 이름이 이미 말한다 */
export const roomShort = ({ room, lang }: { room: RoomId; lang: Lang }) => ROOMS[room].name[lang].replace(/ Room$/, '')

/** 홀 3 · 창가방 · 포장 12:40 */
export const placeName = ({ place, pickup, lang }: { place: Place; pickup?: number; lang: Lang }) => {
  if (place === 'togo') return `${lang === 'en' ? 'Pickup' : '포장'}${pickup === undefined ? '' : ` ${clockOf(pickup)}`}`
  if (place === 'window' || place === 'inner' || place === 'attic') return ROOMS[place].name[lang]
  return `${lang === 'en' ? 'Table' : '홀'} ${place.slice(1)}`
}

export const CHANGE: Record<ChangeId, Record<Lang, string>> = {
  large: { ko: '곱빼기', en: 'Large' },
  mild: { ko: '덜 맵게', en: 'Less spicy' },
  noScallion: { ko: '파 빼고', en: 'No scallions' },
  noEgg: { ko: '지단 빼고', en: 'No egg strips' },
  apart: { ko: '면 따로 담기', en: 'Noodles packed apart' },
  chicken: { ko: '닭고기 더', en: 'Extra chicken' },
  laver: { ko: '김가루 더', en: 'Extra seaweed' },
}

/** 넣지 말아야 하는 것 — 주방 전표에서 꼬리표가 뒤집힌다 */
export const LEFT_OUT: ChangeId[] = ['noScallion', 'noEgg']

export const NOTE: Record<NoteId, Record<Lang, string>> = {
  highChair: { ko: '아기 의자 하나 놓아 주세요', en: 'One high chair, please' },
  twoChairs: { ko: '아기 의자 두 개 놓아 주세요', en: 'Two high chairs, please' },
  cake: { ko: '케이크를 미리 맡겨요', en: 'Dropping off a cake first' },
  quiet: { ko: '조용한 방으로 부탁했어요', en: 'Asked for a quiet room' },
  birthday: { ko: '아버지 생신이에요', en: "It's their father's birthday" },
}

/** 막대 안의 줄임 — "닭칼 2, 손만두 1" */
export const tinyText = ({ lines, lang }: { lines: readonly OrderLine[]; lang: Lang }) => lines.map((line) => `${TINY[line.id][lang]}\u00a0${line.count}`).join(', ')

/** "칼국수 2, 손만두 1" — 수는 이름에서 떨어지지 않는다 */
export const linesText = ({ lines, lang }: { lines: readonly OrderLine[]; lang: Lang }) => lines.map((line) => `${shortName({ id: line.id, lang })}\u00a0${line.count}`).join(', ')

/** 그림이 없는 자리의 짧은 이름 — 띠의 "비빔 7, 잔치 7" */
export const TINY: Record<string, Record<Lang, string>> = {
  kal: { ko: '닭칼', en: 'Chicken' },
  bajirak: { ko: '바지락', en: 'Clam' },
  janchi: { ko: '잔치', en: 'Feast' },
  bibim: { ko: '비빔', en: 'Spicy' },
  dongchi: { ko: '냉국수', en: 'Chilled' },
  mandu: { ko: '손만두', en: 'Dumplings' },
  gamja: { ko: '감자전', en: 'Potato' },
  kimchi: { ko: '김치전', en: 'Kimchi' },
}
