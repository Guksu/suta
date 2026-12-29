/// <reference types="vite/client" />
import type { Lang } from '../i18n'
/* 말린 면 가게(서른가락 — 목록·상세 데모)의 사진. 파일은 demo/public/photos/noodles/.
 * 면 서른 가지는 사진이 아니라 직접 만든 그림이다. 폭·두께(mm)를 그대로 물체의 크기로 쓰고 거리와 빛을 고정해,
 * 두 면의 그림을 나란히 놓으면 실제 굵기의 비율이 맞는다. 면마다 세 장 — 결(full)·잘린 밑동(fin)·종이 띠로 묶은 한 봉지(band). 음식 사진은 받은 것이다. */

const src = (file: string) => `${import.meta.env.BASE_URL}photos/noodles/${file}.webp`

/** full — 화면을 채운 면발(가로 100mm). fin — 같은 거리에서 본 잘린 밑동, 아래 74px은 벽이다. band — 받아 보는 모습 그대로의 한 봉지 */
export const NOODLE_VIEWS = ['full', 'fin', 'band'] as const
export type NoodleView = (typeof NOODLE_VIEWS)[number]

/** 품절인 면은 목록에서도 밑동이 보인다 — 칸을 채우게 더 길게 그렸다 */
const LONG = ['heukmi', 'tot']

const ALT: Record<NoodleView, (words: { name: string; lang: Lang }) => string> = {
  full: ({ name, lang }) => (lang === 'en' ? `${name} noodles hanging side by side, close up` : `나란히 걸린 ${name}을 가까이에서 본 모습`),
  fin: ({ name, lang }) => (lang === 'en' ? `The cut ends of the last ${name.toLowerCase()} noodles` : `얼마 남지 않은 ${name}의 잘린 끝`),
  band: ({ name, lang }) => (lang === 'en' ? `One bag of ${name.toLowerCase()}, tied with a white paper band` : `흰 종이 띠로 묶은 ${name} 한 봉지`),
}

const SIZE: Record<NoodleView, { width: number; height: number }> = { full: { width: 1920, height: 960 }, fin: { width: 1920, height: 260 }, band: { width: 1080, height: 720 } }

export const noodlePhoto = ({ id, view, lang, name }: { id: string; view: NoodleView; lang: Lang; name: string }) => ({
  src: src(`${view}-${id}`),
  ...SIZE[view],
  ...(view === 'fin' && LONG.includes(id) && { height: 608 }),
  alt: ALT[view]({ name, lang }),
})

/* ---------------- 봉에 건 서른 가닥 ---------------- */

/** strands.webp — 가닥마다의 [시작, 폭]. 폭에는 양옆 그림자 자리(14씩)가 들어 있다 */
const HUNG = { src: 'strands', total: 1685, bleed: 14 }
const HUNG_AT: [number, number][] = [[0, 30.62], [30.62, 32.5], [63.12, 32.5], [95.62, 33.12], [128.75, 33.12], [161.88, 34.38], [196.25, 35], [231.25, 35.62], [266.88, 36.25], [303.12, 37.5], [340.62, 38.12], [378.75, 38.75], [417.5, 39.38], [456.88, 40.62], [497.5, 41.88], [539.38, 43.75], [583.12, 46.88], [630, 49.38], [679.38, 49.38], [728.75, 51.88], [780.62, 55], [835.62, 55], [890.62, 60], [950.62, 65.62], [1016.25, 70.62], [1086.88, 81.88], [1168.75, 92.5], [1261.25, 108.75], [1370, 125], [1495, 190]]
export const hungStrand = (at: number) => ({ ...HUNG, src: src(HUNG.src), at: HUNG_AT[at][0], size: HUNG_AT[at][1] })

/** hang-phone.webp — 폰에서 뉘어 놓은 서른 가닥. 구간의 높이와 가닥 사이로 자리를 셈한다(1mm가 1.8) */
const LAID = { src: 'hang-phone', total: 514, rows: [60, 64, 62, 80, 84, 164], gaps: [8, 7.2, 7, 4.4, 6, 6] }
export const laidStrands = (bands: { widths: number[] }[]) =>
  bands.flatMap(({ widths }, row) => {
    const gap = LAID.gaps[row]
    const top = LAID.rows.slice(0, row).reduce((sum, height) => sum + height, 0)
    let at = top + (LAID.rows[row] - widths.reduce((sum, width) => sum + width * 1.8, 0) - gap * (widths.length - 1)) / 2 - gap / 2
    return widths.map((width) => {
      const cut = { src: src(LAID.src), total: LAID.total, bleed: gap / 2, at, size: width * 1.8 + gap }
      at += cut.size
      return cut
    })
  })

export const ROD = src('rod')

/* ---------------- 먹는 모습 ---------------- */

type Eaten = 'clear' | 'thick' | 'mixed' | 'cold' | 'fry'
/** dish — 목록의 "어떻게 드실 거예요?"(세로로 긴 칸). cook — 상세의 삶는 구역(가로) */
const EATEN: Record<Eaten, { dish: { width: number; alt: string; altEn: string; position?: string }; cook: { alt: string; altEn: string } }> = {
  clear: { dish: { width: 1100, alt: '국물을 따로 담은 칼국수', altEn: 'Knife-cut noodles with the broth served on the side', position: '66% 50%' }, cook: { alt: '고명을 올린 잔치국수', altEn: 'Feast noodles in broth with egg and vegetable strips' } },
  thick: { dish: { width: 466, alt: '바지락칼국수', altEn: 'Knife-cut noodle soup with clams' }, cook: { alt: '젓가락으로 들어 올린 칼국수', altEn: 'Chopsticks lifting wide noodles from a pot' } },
  mixed: { dish: { width: 700, alt: '비빔국수', altEn: 'Spicy mixed noodles' }, cook: { alt: '깨를 뿌린 비빔국수', altEn: 'Spicy mixed noodles with sesame' } },
  cold: { dish: { width: 466, alt: '오이를 올린 콩국수', altEn: 'Noodles in cold soy milk with cucumber' }, cook: { alt: '스테인리스 그릇에 담은 냉국수', altEn: 'Cold noodles in a steel bowl' } },
  fry: { dish: { width: 622, alt: '버섯을 넣고 볶은 넓은 면', altEn: 'Wide noodles fried with mushrooms' }, cook: { alt: '땅콩을 뿌린 볶음국수', altEn: 'Stir-fried noodles with crushed peanuts' } },
}

export const dishPhoto = ({ kind, lang }: { kind: Eaten; lang: Lang }) => {
  const { width, alt, altEn, position } = EATEN[kind].dish
  return { src: src(`dish-${kind}`), width, height: 960, alt: lang === 'en' ? altEn : alt, position }
}
export const cookPhoto = ({ kind, lang }: { kind: Eaten; lang: Lang }) => {
  const { alt, altEn } = EATEN[kind].cook
  return { src: src(`cook-${kind}`), width: 1280, height: 960, alt: lang === 'en' ? altEn : alt }
}
export const tastePhoto = (lang: Lang) => ({
  src: src('taste'),
  width: 960,
  height: 960,
  alt: lang === 'en' ? 'Five small noodle bundles in white paper bands marked 0.9, 1, 1.5, 4 and 7' : '흰 종이 띠로 묶은 작은 면 다발 다섯. 띠에 0.9, 1, 1.5, 4, 7이 크게 적혀 있다',
})

/* ---------------- 출처 ---------------- */

const CC0 = { license: 'CC0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' }
const CC_BY = { license: 'CC BY 2.0', licenseUrl: 'https://creativecommons.org/licenses/by/2.0/' }
type Credit = { src: string; name: string; nameEn: string; title: string; /** 원본에 작가 이름이 없으면 비운다 */ author?: string; license: string; licenseUrl: string; source: string }

/** 출처 페이지(#/credits)가 보여 주는 것 — 면 그림은 우리 것이라 받은 음식 사진만 적는다 */
export const NOODLE_CREDITS: Credit[] = [
  { src: 'photos/noodles/dish-clear.webp', name: '국물을 따로 담은 칼국수', nameEn: 'Noodles with broth on the side', title: 'PxHere 737996', ...CC0, source: 'https://pxhere.com/en/photo/737996' },
  { src: 'photos/noodles/dish-thick.webp', name: '바지락칼국수', nameEn: 'Clam noodle soup', title: 'PxHere 1078092', author: 'JeongHO Suh (daecheonnet)', ...CC0, source: 'https://pxhere.com/en/photo/1078092' },
  { src: 'photos/noodles/dish-mixed.webp', name: '비빔국수(목록과 상세의 두 장)', nameEn: 'Spicy mixed noodles (both crops)', title: 'PxHere 1078088', author: 'JeongHO Suh (daecheonnet)', ...CC0, source: 'https://pxhere.com/en/photo/1078088' },
  { src: 'photos/noodles/dish-cold.webp', name: '콩국수', nameEn: 'Noodles in cold soy milk', title: 'Kong-guksu.jpg', author: 'lazy fri13th', ...CC_BY, source: 'https://commons.wikimedia.org/wiki/File:Kong-guksu.jpg' },
  { src: 'photos/noodles/dish-fry.webp', name: '버섯과 볶은 넓은 면', nameEn: 'Wide noodles with mushrooms', title: 'PxHere 1173358', ...CC0, source: 'https://pxhere.com/en/photo/1173358' },
  { src: 'photos/noodles/cook-clear.webp', name: '잔치국수', nameEn: 'Feast noodles', title: 'PxHere 1078089', author: 'JeongHO Suh (daecheonnet)', ...CC0, source: 'https://pxhere.com/en/photo/1078089' },
  { src: 'photos/noodles/cook-thick.webp', name: '칼국수', nameEn: 'Knife-cut noodles', title: 'Kal-guksu_4.jpg', author: 'insatiablemunch', ...CC_BY, source: 'https://commons.wikimedia.org/wiki/File:Kal-guksu_4.jpg' },
  { src: 'photos/noodles/cook-cold.webp', name: '냉국수', nameEn: 'Cold noodles', title: 'PxHere 1615741', ...CC0, source: 'https://pxhere.com/en/photo/1615741' },
  { src: 'photos/noodles/cook-fry.webp', name: '볶음국수', nameEn: 'Stir-fried noodles', title: 'PxHere 774746', ...CC0, source: 'https://pxhere.com/en/photo/774746' },
]
/** 직접 만든 그림의 견본으로 보일 한 장 */
export const NOODLE_RENDER_SAMPLE = 'photos/noodles/full-kal.webp'
