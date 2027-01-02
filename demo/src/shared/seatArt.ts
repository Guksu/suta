/// <reference types="vite/client" />
/* 몇 자리(작업실 웹 데모)의 모형 그림. 사진이 아니라 직접 만든 3D 그림이다.
 * 모든 모형을 같은 각도와 같은 축척으로 그렸고 의자에만 색을 칠했다. span은 그림 폭이 나타내는 실제 길이(m), 둘레의 빈칸은 모두 0.9m다 */
const art = (name: string, width: number, height: number) => ({ src: `${import.meta.env.BASE_URL}photos/seats/${name}.webp`, width, height })

export const SEAT_PAD = 0.9
export const SEAT_ART = {
  store: { ...art('store', 1400, 802), span: 21.43 },
  stair: { ...art('stair', 480, 420), span: 5.17 },
  nine: { ...art('nine', 1271, 830), span: 11.56 },
  round: { ...art('round', 1040, 672), span: 15.08 },
  lane: { ...art('lane', 1000, 566), span: 13.91 },
  platform: { ...art('platform', 760, 534), span: 9.02 },
  corner: { ...art('corner', 640, 483), span: 6.98 },
}
export const NINE_SHOTS = { eye: art('e1', 1400, 875), plan: art('plan', 1000, 617), counter: art('e2', 1400, 875) }
