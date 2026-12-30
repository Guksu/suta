/// <reference types="vite/client" />
import type { Lang } from '../i18n'
/* 그릇 가게(국수대접 — 목록·상세 데모)의 그림. 파일은 demo/public/photos/wares/, 바탕은 투명하다.
 * 모두 직접 만든 3D 그림이다. 그릇의 지름과 높이를 cm 그대로 만들어 한 장면 안의 크기 비율이 맞는다. */

const src = (file: string) => `${import.meta.env.BASE_URL}photos/wares/${file}.webp`

const SHOTS = {
  'wall-desk': { width: 2160, height: 1144, alt: { ko: '위에서 내려다본 그릇 마흔네 점. 대접과 국 그릇, 접시, 수저 받침이 겹치지 않게 놓여 있다', en: 'Forty-four pieces seen from above: noodle bowls, soup bowls, plates and rests laid out without touching' } },
  'wall-phone': { width: 1000, height: 1360, alt: { ko: '위에서 내려다본 그릇 마흔네 점', en: 'Forty-four pieces seen from above' } },
  'row-noodle': { width: 2000, height: 597, alt: { ko: '한 줄로 놓인 대접 다섯', en: 'Five noodle bowls in a row' } },
  'row-soup': { width: 1400, height: 424, alt: { ko: '한 줄로 놓인 국 그릇 넷', en: 'Four soup bowls in a row' } },
  'row-low': { width: 2160, height: 360, alt: { ko: '한 줄로 놓인 접시 넷과 수저 받침 셋', en: 'Four plates and three rests in a row' } },
  'row-set': { width: 2000, height: 500, alt: { ko: '한 상에 오르는 그릇 다섯', en: 'Five pieces that go on one tray' } },
  'dish-meal': { width: 1800, height: 900, alt: { ko: '비빔국수를 담은 귀얄대접 옆에 국물이 든 흰국그릇과 양념종지, 젓가락이 놓인 상', en: 'A meal with spicy mixed noodles in the brushed bowl, broth in the white soup bowl, sauce and chopsticks' } },
  'dish-wide': { width: 1300, height: 984, alt: { ko: '흰대접에 수북이 쌓인 국수와 귀얄대접에 넓게 펴진 비빔국수', en: 'Noodles piled high in the white bowl and spread wide in the brushed bowl' } },
  flip: { width: 1300, height: 929, alt: { ko: '엎어 놓은 귀얄대접. 가운데 굽은 유약 없이 흙빛이다', en: 'The brushed bowl turned over. Its foot is bare clay' } },
} as const
export type WareShot = keyof typeof SHOTS

export const wareShot = ({ id, lang }: { id: WareShot; lang: Lang }) => {
  const { alt, ...size } = SHOTS[id]
  return { ...size, src: src(id), alt: alt[lang] }
}

/** 한 점만 크게 — 상세의 첫 장면 */
export const wareOne = ({ id, name, lang }: { id: string; name: string; lang: Lang }) => ({ src: src(`one-${id}`), width: 1120, height: 734, alt: lang === 'en' ? `${name}, seen slightly from above` : `조금 위에서 본 ${name}` })

const HERO = { 1: [1600, 1049], 2: [1300, 852], 3: [1300, 852] } as const
export type PieceNo = keyof typeof HERO

/** 귀얄대접 세 점 — 큰 그림(카메라가 같다) · 고르는 칸의 가까운 그림 · 위에서 본 그림 */
export const pieceHero = ({ no, lang }: { no: PieceNo; lang: Lang }) => ({ src: src(`hero${no}`), width: HERO[no][0], height: HERO[no][1], alt: lang === 'en' ? `Brushed bowl no. ${no}, wide, with one turn of white brushwork` : `흰 붓 자국이 한 바퀴 돌아간 넓은 대접 ${no}번` })
export const pieceClose = (no: PieceNo) => ({ src: src(`pick${no}`), width: 420, height: 288 })
export const pieceTop = ({ no, lang }: { no: PieceNo; lang: Lang }) => ({ src: src(`top${no}`), width: 860, height: 860, alt: lang === 'en' ? `Brushed bowl no. ${no} from above` : `위에서 본 귀얄대접 ${no}번` })

/** 출처 페이지의 작은 그림 */
export const WARE_SAMPLE = 'photos/wares/hero1.webp'
