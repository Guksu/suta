/// <reference types="vite/client" />
import type { Lang } from '../i18n'
/* 말린 면 가게(서른가락 — 목록·상세 데모)의 사진. 파일은 demo/public/photos/noodles/.
 * 면 서른 가지는 사진이 아니라 직접 만든 3D 그림이다. 폭·두께(mm)를 그대로 물체의 크기로 쓰고 카메라와 빛을 고정해,
 * 두 면의 그림을 나란히 놓으면 실제 굵기의 비율이 맞는다. 음식 사진은 가게 사진(sitePhotos.ts)을 쓰고, 잡채 한 장만 새로 받았다. */

/** top — 위에서 60mm 칸을 채운 면발. end — 끝에서 본 다발. band — 종이 띠로 묶은 한 봉지 */
export const NOODLE_VIEWS = ['top', 'end', 'band'] as const
export type NoodleView = (typeof NOODLE_VIEWS)[number]

const SIZE: Record<NoodleView, { width: number; height: number }> = {
  top: { width: 560, height: 560 },
  end: { width: 560, height: 560 },
  band: { width: 1080, height: 720 },
}

const ALT: Record<NoodleView, (words: { name: string; lang: Lang }) => string> = {
  top: ({ name, lang }) => (lang === 'en' ? `${name} noodles filling the frame, seen from above` : `위에서 본 ${name} 면발`),
  end: ({ name, lang }) => (lang === 'en' ? `Cut ends of a bundle of ${name.toLowerCase()} noodles` : `${name} 다발을 자른 끝에서 본 모습`),
  band: ({ name, lang }) => (lang === 'en' ? `A bundle of ${name.toLowerCase()} noodles in a white paper band with its width printed large` : `굵기가 크게 적힌 흰 종이 띠로 묶은 ${name} 다발`),
}

const src = (file: string) => `${import.meta.env.BASE_URL}photos/noodles/${file}.webp`

export const noodlePhoto = ({ id, view, lang, name }: { id: string; view: NoodleView; lang: Lang; name: string }) => ({ src: src(`${view}-${id}`), ...SIZE[view], alt: ALT[view]({ name, lang }) })

const MORE = {
  taste: { width: 960, height: 960, alt: '흰 종이 띠로 묶은 작은 면 다발 다섯', altEn: 'Five small noodle bundles in white paper bands' },
  japchae: { width: 640, height: 480, alt: '접시에 담은 잡채. 볶은 당면 위에 당근과 버섯, 깨가 보인다', altEn: 'A plate of japchae: stir-fried glass noodles with carrot, mushroom and sesame' },
}
export const noodleMore = ({ id, lang }: { id: keyof typeof MORE; lang: Lang }) => {
  const { width, height, alt, altEn } = MORE[id]
  return { src: src(id), width, height, alt: lang === 'en' ? altEn : alt }
}

/** 출처 페이지(#/credits)가 보여 주는 것 — 3D 그림은 우리 것이라 받은 사진만 적는다 */
export const NOODLE_CREDITS = [
  {
    src: 'photos/noodles/japchae.webp',
    name: '잡채',
    nameEn: 'Japchae',
    title: 'Korean cuisine japchae.jpg',
    author: 'jetalone',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Korean_cuisine_japchae.jpg',
  },
]
/** 3D 그림의 견본으로 보일 한 장 */
export const NOODLE_RENDER_SAMPLE = 'photos/noodles/top-kal.webp'
