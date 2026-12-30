/// <reference types="vite/client" />
/* 두밤 제면소(로그인·가입, 요금제, 결제 데모)의 그림. 파일은 demo/public/photos/mill/.
 * 사진이 아니라 직접 만든 3D 그림이다. 막대에 걸어 말리는 소면이고, 바탕은 비어 있어 색 면이 비친다.
 *   loft — 건조대 전체(로그인)
 *   tag  — 가까이 본 건조대. 맨 앞 막대에 빈 이름표가 걸려 있다(가입). 이름은 화면이 그 위에 적는다
 *          위 240은 하늘이다. 가입은 그 아래부터, 결제의 요약 면은 하늘까지 쓴다
 *   rods — 막대 4·12·40개. 셋이 같은 축척이라 폭이 그대로 견주어진다 */

const src = (file: string) => `${import.meta.env.BASE_URL}photos/mill/${file}.webp`

export const LOFT = { src: src('loft'), width: 1700, height: 1200 }
export const TAG = { src: src('tag'), width: 1700, height: 1440 }

const RODS = { 4: [230, 405], 12: [656, 424], 40: [2093, 499] } as const
export type RodCount = keyof typeof RODS
export const rodsArt = (count: RodCount) => ({ src: src(`rods-${count}`), width: RODS[count][0], height: RODS[count][1] })
