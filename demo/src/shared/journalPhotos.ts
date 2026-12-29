/// <reference types="vite/client" />
import type { RunCredit } from '../home/runCredits'
import type { Lang } from '../i18n'
/* 국수집이 달마다 내는 읽을거리(매체 홈·기사 데모)의 사진. 파일은 demo/public/photos/journal/{id}.webp.
 * 가게 사진(sitePhotos.ts)과 따로 둔다 — 저쪽은 음식과 가게, 이쪽은 밭과 재료와 만드는 사람의 손이다.
 * 글 속에 나오는 음식 세 그릇은 가게 사진을 그대로 쓴다. 출처 페이지(#/credits)가 JOURNAL_CREDITS를 보여 준다. */

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
const BY2 = 'https://creativecommons.org/licenses/by/2.0/'
const pxhere = (id: number) => ({ title: `PxHere ${id}`, source: `https://pxhere.com/en/photo/${id}` })

export const JOURNAL_PHOTOS = {
  field: { width: 803, height: 803, alt: '갈아 놓은 밭에서 허리를 굽히고 괭이질하는 사람', altEn: 'A farmer bent over a hoe in a plowed field' },
  jars: { width: 692, height: 461, alt: '돌담 아래 모여 있는 장독', altEn: 'Clay jars gathered under a stone wall' },
  foot: { width: 900, height: 600, alt: '물레 위에서 그릇을 빚는 두 손', altEn: 'Two hands shaping a bowl on a wheel' },
  radish: { width: 480, height: 480, alt: '쌓아 둔 흰 무', altEn: 'A pile of white radishes' },
  salt: { width: 480, height: 480, alt: '나무 절구에 담은 굵은소금', altEn: 'Coarse salt in a wooden mortar' },
  garlic: { width: 480, height: 480, alt: '통마늘', altEn: 'Whole garlic bulbs' },
  shoal: { width: 1064, height: 740, alt: '맑은 바다에 모여든 작은 물고기 떼', altEn: 'A shoal of small fish in clear water' },
  hands: { width: 715, height: 794, alt: '흙이 잔뜩 묻은 손바닥', altEn: 'An open palm covered in soil' },
  fog: { width: 1800, height: 781, alt: '안개가 낀 겨울 아침의 푸른 밭', altEn: 'A green field on a foggy winter morning' },
  half: { width: 1120, height: 540, alt: '반은 갈아 놓은 흙이고 반은 푸른 싹이 난 밭', altEn: 'A field, half plowed soil and half green shoots' },
  ripe: { width: 900, height: 601, alt: '누렇게 익은 밀 이삭 위에 얹은 손', altEn: 'A hand resting on ripe ears of wheat' },
  dough: { width: 1440, height: 960, alt: '밀가루를 뿌린 나무 상 위에서 반죽 덩이를 받쳐 든 두 손', altEn: 'Two hands holding a ball of dough over a floured board' },
  pot: { width: 2000, height: 1250, alt: '어두운 부엌에서 김이 오르는 냄비', altEn: 'A pot steaming in a dark kitchen' },
} satisfies Record<string, { width: number; height: number; alt: string; altEn: string }>

export type JournalPhotoId = keyof typeof JOURNAL_PHOTOS

/** 별책의 표지(pot)를 이루는 나머지 세 장 — 폰의 구도와, 글자 앞에 설 냄비와 김만 남긴 투명한 그림. 모두 pot과 같은 사진이다 */
export const JOURNAL_COVER = {
  phone: { file: 'pot-phone', width: 780, height: 990 },
  front: { file: 'pot-front', width: 2000, height: 1250 },
  phoneFront: { file: 'pot-phone-front', width: 780, height: 990 },
} as const

export const journalCoverSrc = (part: keyof typeof JOURNAL_COVER) => `${import.meta.env.BASE_URL}photos/journal/${JOURNAL_COVER[part].file}.webp`

export const journalPhotoSrc = (id: JournalPhotoId) => `${import.meta.env.BASE_URL}photos/journal/${id}.webp`

export const journalPhoto = ({ id, lang }: { id: JournalPhotoId; lang: Lang }) => {
  const { width, height, alt, altEn } = JOURNAL_PHOTOS[id]
  return { src: journalPhotoSrc(id), width, height, alt: lang === 'en' ? altEn : alt }
}

type JournalCredit = Omit<RunCredit, 'shot'> & { photo: JournalPhotoId }
type Row = Omit<JournalCredit, 'license' | 'licenseUrl' | 'changes' | 'changesEn'>
const CHANGES = { changes: '자르고 크기를 줄인 뒤 색을 옅게 고침', changesEn: 'Cropped, resized and toned down in color' }
const cc0 = (row: Row): JournalCredit => ({ ...row, ...CHANGES, license: 'CC0', licenseUrl: CC0 })

export const JOURNAL_CREDITS: JournalCredit[] = [
  cc0({ photo: 'field', name: '괭이질하는 사람', nameEn: 'Farmer with a hoe', ...pxhere(629589) }),
  { photo: 'jars', name: '돌담 아래 장독', nameEn: 'Jars under a stone wall', title: 'Korea-Namsa.village-01.jpg', author: 'frakorea', license: 'CC BY 2.0', licenseUrl: BY2, source: 'https://commons.wikimedia.org/wiki/File:Korea-Namsa.village-01.jpg', ...CHANGES },
  cc0({ photo: 'foot', name: '그릇을 빚는 손', nameEn: 'Hands shaping a bowl', ...pxhere(1292592) }),
  cc0({ photo: 'radish', name: '흰 무', nameEn: 'White radishes', ...pxhere(1340789) }),
  cc0({ photo: 'salt', name: '굵은소금', nameEn: 'Coarse salt', ...pxhere(1135962), author: 'ARPRO97' }),
  cc0({ photo: 'garlic', name: '통마늘', nameEn: 'Garlic', ...pxhere(469) }),
  cc0({ photo: 'shoal', name: '물고기 떼', nameEn: 'Shoal of fish', ...pxhere(1346510) }),
  cc0({ photo: 'hands', name: '흙 묻은 손', nameEn: 'Hand covered in soil', ...pxhere(1409231) }),
  cc0({ photo: 'fog', name: '안개 낀 밭', nameEn: 'Field in fog', title: 'Smoke Field Landscape', author: 'Bonnie Moreland', source: 'https://negativespace.co/smoke-field-landscape/' }),
  cc0({ photo: 'half', name: '반은 흙, 반은 싹', nameEn: 'Half soil, half shoots', ...pxhere(10712) }),
  cc0({ photo: 'ripe', name: '익은 밀 위의 손', nameEn: 'Hand on ripe wheat', ...pxhere(678136) }),
  cc0({ photo: 'dough', name: '받쳐 든 반죽', nameEn: 'Dough held in two hands', title: 'Homemade Bread Dough', author: 'Matt Bango', source: 'https://negativespace.co/homemade-bread-dough/' }),
  { ...cc0({ photo: 'pot', name: '별책 표지의 냄비', nameEn: 'Pot on the special issue cover', ...pxhere(917756) }), changes: '자르고 김과 상판의 밝기를 낮춘 뒤 냄비와 김을 배경에서 따로 떼어 냄', changesEn: 'Cropped, steam and stovetop toned down, pot and steam cut out from the background' },
]
