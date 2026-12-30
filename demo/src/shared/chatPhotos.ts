/// <reference types="vite/client" />
/* 국수 도우미(한 줌 — AI 채팅 데모)의 그림. 파일은 demo/public/photos/chat/.
 * 사진이 아니라 직접 만든 3D 그림이다. 1명 몫 100g을 지름 2.5cm로 두고 넓이가 무게를 따르게 그려,
 * 어느 둘을 나란히 놓아도 실제 굵기의 비율이 맞는다.
 *   bundle — 종이 띠로 묶은 한 묶음(1·2·4명). 셋이 같은 축척·같은 바닥선이다
 *   end    — 묶음의 밑동을 정면에서 본 것. 그림의 폭이 곧 지름이다 */

const src = (file: string) => `${import.meta.env.BASE_URL}photos/chat/${file}.webp`

export const BUNDLES = [1, 2, 4] as const
export const bundleArt = (people: (typeof BUNDLES)[number]) => ({ src: src(`bundle-${people}`), width: 520, height: 390 })

/** 1~4명 × 적게·보통·넉넉히(80·100·125g) */
export const END_GRAMS = [80, 100, 125, 160, 200, 240, 250, 300, 320, 375, 400, 500]
export const endArt = (grams: number) => src(`end-${grams}`)

/** 묶음의 지름(cm) — 100g이 2.5cm이고 넓이가 무게를 따른다 */
export const bundleWidth = (grams: number) => 2.5 * Math.sqrt(grams / 100)
/** 500원 동전의 지름(cm) */
export const COIN = 2.65
