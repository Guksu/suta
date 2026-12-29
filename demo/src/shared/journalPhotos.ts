/// <reference types="vite/client" />
import type { RunCredit } from '../home/runCredits'
import type { Lang } from '../i18n'
/* 국수집이 달마다 내는 읽을거리(매체 홈·기사 데모)의 사진. 파일은 demo/public/photos/journal/{id}.webp.
 * 가게 사진(sitePhotos.ts)과 따로 둔다 — 저쪽은 음식과 가게, 이쪽은 밭과 재료와 만드는 사람의 손이다.
 * 출처 페이지(#/credits)가 JOURNAL_CREDITS를 보여 준다. */

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
const BY2 = 'https://creativecommons.org/licenses/by/2.0/'
const pxhere = (id: number) => ({ title: `PxHere ${id}`, source: `https://pxhere.com/en/photo/${id}` })

export const JOURNAL_PHOTOS = {
  field: { width: 760, height: 760, alt: '하늘 아래 왼쪽은 붉은 흙, 오른쪽은 푸른 싹으로 갈린 밭', altEn: 'A field under a pale sky, split between red soil and green shoots' },
  jars: { width: 692, height: 461, alt: '돌담 아래 모여 있는 장독', altEn: 'Clay jars gathered under a stone wall' },
  jarsNear: { width: 346, height: 216, alt: '뚜껑을 덮은 장독', altEn: 'Clay jars with their lids on' },
  foot: { width: 900, height: 600, alt: '물레 위에서 그릇을 빚는 두 손', altEn: 'Two hands shaping a bowl on a wheel' },
  radish: { width: 480, height: 480, alt: '쌓아 둔 흰 무', altEn: 'A pile of white radishes' },
  salt: { width: 480, height: 480, alt: '나무 절구에 담은 굵은소금', altEn: 'Coarse salt in a wooden mortar' },
  garlic: { width: 480, height: 480, alt: '통마늘', altEn: 'Whole garlic bulbs' },
  shoal: { width: 1064, height: 740, alt: '맑은 바다에 모여든 작은 물고기 떼', altEn: 'A shoal of small fish in clear water' },
  hands: { width: 715, height: 794, alt: '흙이 잔뜩 묻은 손바닥', altEn: 'An open palm covered in soil' },
  half: { width: 1200, height: 432, alt: '왼쪽은 갈아 놓은 붉은 흙이고 오른쪽은 푸른 싹이 난 밭', altEn: 'A field, plowed red soil on the left and green shoots on the right' },
  peak: { width: 1520, height: 950, alt: '비를 맞고 서로 뒤엉켜 옆으로 누운 이삭', altEn: 'Ears of grain knocked over by rain, lying tangled together' },
  lodged: { width: 1200, height: 508, alt: '뒤쪽은 고르게 서 있고 앞쪽은 땅에 납작하게 누운 밭', altEn: 'A field with the crop standing at the back and lying flat in front' },
  pot: { width: 2000, height: 1250, alt: '어두운 부엌에서 김이 오르는 냄비', altEn: 'A pot steaming in a dark kitchen' },
} satisfies Record<string, { width: number; height: number; alt: string; altEn: string }>

export type JournalPhotoId = keyof typeof JOURNAL_PHOTOS

/** 폰의 구도로 다시 자른 같은 사진 */
export const JOURNAL_PHONE = {
  peak: { file: 'peak-phone', width: 780, height: 1373 },
  lodged: { file: 'lodged-phone', width: 660, height: 508 },
} as const

/** 기사의 막대가 되는 밭 — 이름 끝의 두 자리가 잰 달이다. 키는 journalStory.ts의 HEIGHTS가 정하고, 사진은 위가 잘린다. 막대라 alt는 비운다 */
export const JOURNAL_BARS = {
  'left-11': { width: 440, height: 150 },
  'left-12': { width: 440, height: 200 },
  'left-01': { width: 440, height: 210 },
  'left-02': { width: 440, height: 260 },
  'left-03': { width: 440, height: 430 },
  'left-04': { width: 440, height: 900 },
  'left-05': { width: 440, height: 1400 },
  'trod-01': { width: 440, height: 110 },
  'trod-02': { width: 440, height: 180 },
  'trod-03': { width: 440, height: 370 },
  'trod-04': { width: 440, height: 780 },
  'trod-05': { width: 440, height: 1200 },
} satisfies Record<string, { width: number; height: number }>

export type JournalBarId = keyof typeof JOURNAL_BARS

/** 별책의 표지(pot)를 이루는 나머지 세 장 — 폰의 구도와, 글자 앞에 설 냄비와 김만 남긴 투명한 그림. 모두 pot과 같은 사진이다 */
export const JOURNAL_COVER = {
  phone: { file: 'pot-phone', width: 780, height: 990 },
  front: { file: 'pot-front', width: 2000, height: 1250 },
  phoneFront: { file: 'pot-phone-front', width: 780, height: 990 },
} as const

export const journalCoverSrc = (part: keyof typeof JOURNAL_COVER) => `${import.meta.env.BASE_URL}photos/journal/${JOURNAL_COVER[part].file}.webp`

export const journalPhotoSrc = (id: JournalPhotoId | JournalBarId) => `${import.meta.env.BASE_URL}photos/journal/${id}.webp`

export const journalPhoto = ({ id, lang }: { id: JournalPhotoId; lang: Lang }) => {
  const { width, height, alt, altEn } = JOURNAL_PHOTOS[id]
  const phone = id in JOURNAL_PHONE ? JOURNAL_PHONE[id as keyof typeof JOURNAL_PHONE] : undefined
  return { src: journalPhotoSrc(id), width, height, alt: lang === 'en' ? altEn : alt, ...(phone && { phoneSrc: `${import.meta.env.BASE_URL}photos/journal/${phone.file}.webp` }) }
}

export const journalBar = (id: JournalBarId) => ({ src: journalPhotoSrc(id), ...JOURNAL_BARS[id], alt: '' })

/** also는 같은 원본에서 다르게 자른 사진 */
type JournalCredit = Omit<RunCredit, 'shot'> & { photo: JournalPhotoId | JournalBarId; also?: (JournalPhotoId | JournalBarId)[] }
type Row = Omit<JournalCredit, 'license' | 'licenseUrl' | 'changes' | 'changesEn'>
const CHANGES = { changes: '자르고 크기를 줄인 뒤 색을 옅게 고침', changesEn: 'Cropped, resized and toned down in color' }
const cc0 = (row: Row): JournalCredit => ({ ...row, ...CHANGES, license: 'CC0', licenseUrl: CC0 })

export const JOURNAL_CREDITS: JournalCredit[] = [
  cc0({ photo: 'field', also: ['half', 'left-11', 'left-02', 'trod-01', 'trod-02'], name: '반은 흙, 반은 싹(넓은 사진과 11월·1월·2월의 막대 넷에도)', nameEn: 'Half soil, half shoots (also the wide photo and four winter bars)', ...pxhere(10712) }),
  { photo: 'jars', also: ['jarsNear'], name: '돌담 아래 장독', nameEn: 'Jars under a stone wall', title: 'Korea-Namsa.village-01.jpg', author: 'frakorea', license: 'CC BY 2.0', licenseUrl: BY2, source: 'https://commons.wikimedia.org/wiki/File:Korea-Namsa.village-01.jpg', ...CHANGES },
  cc0({ photo: 'foot', name: '그릇을 빚는 손', nameEn: 'Hands shaping a bowl', ...pxhere(1292592) }),
  cc0({ photo: 'radish', name: '흰 무', nameEn: 'White radishes', ...pxhere(1340789) }),
  cc0({ photo: 'salt', name: '굵은소금', nameEn: 'Coarse salt', ...pxhere(1135962), author: 'ARPRO97' }),
  cc0({ photo: 'garlic', name: '통마늘', nameEn: 'Garlic', ...pxhere(469) }),
  cc0({ photo: 'shoal', name: '물고기 떼', nameEn: 'Shoal of fish', ...pxhere(1346510) }),
  cc0({ photo: 'hands', name: '흙 묻은 손', nameEn: 'Hand covered in soil', ...pxhere(1409231) }),
  cc0({ photo: 'left-01', name: '안개 낀 겨울 밭(1월의 막대)', nameEn: 'Winter field in fog (the January bar)', title: 'Smoke Field Landscape', author: 'Bonnie Moreland', source: 'https://negativespace.co/smoke-field-landscape/' }),
  cc0({ photo: 'left-12', name: '서리 앉은 싹(12월의 막대)', nameEn: 'Shoots with frost (the December bar)', ...pxhere(1166793) }),
  cc0({ photo: 'left-03', also: ['trod-03'], name: '푸른 잎(3월의 막대 둘)', nameEn: 'Green blades (the two March bars)', ...pxhere(1294575) }),
  cc0({ photo: 'left-05', also: ['trod-05'], name: '여름 밭(5월의 막대 둘)', nameEn: 'Summer field (the two May bars)', title: 'Wheatfield, summer time', source: 'https://pixnio.com/media/wheatfield-summer-time-field-agriculture-rye' }),
  cc0({ photo: 'left-04', also: ['trod-04'], name: '푸른 이삭(4월의 막대 둘)', nameEn: 'Green ears (the two April bars)', title: 'Wheatfield, straw, green leaves', source: 'https://pixnio.com/media/wheatfield-straw-green-leaves-field-agriculture' }),
  { ...cc0({ photo: 'peak', name: '비에 누운 이삭', nameEn: 'Ears laid flat by rain', title: 'Rye, nature, straw, field', source: 'https://pixnio.com/flora-plants/crops/rye-nature-straw-field-cereal-agriculture' }), changes: '자르고 색을 낮춘 뒤 숫자가 서는 왼쪽 위를 어둡게 눌러 고침', changesEn: 'Cropped, muted, and darkened at the top left where the number stands' },
  cc0({ photo: 'lodged', name: '선 것과 누운 것', nameEn: 'Standing and fallen', ...pxhere(99141) }),
  { ...cc0({ photo: 'pot', name: '별책 표지의 냄비', nameEn: 'Pot on the special issue cover', ...pxhere(917756) }), changes: '자르고 김과 상판의 밝기를 낮춘 뒤 냄비와 김을 배경에서 따로 떼어 냄', changesEn: 'Cropped, steam and stovetop toned down, pot and steam cut out from the background' },
]
