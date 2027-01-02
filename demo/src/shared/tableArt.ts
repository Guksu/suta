/// <reference types="vite/client" />
/* 긴 상(행사 웹 데모)의 그림 열두 조각. 사진이 아니라 직접 만든 3D 그림이다.
 * 상 하나를 위에서 똑바로 내려다보고 10m마다 잘랐다 — 차례대로 붙이면 이음새 없이 이어진다. 한 조각이 국숫집 한 곳의 자리다 */
export const TABLE_SIZE = { width: 600, height: 820 }
export const tablePiece = (index: number) => `${import.meta.env.BASE_URL}photos/table/${String(index + 1).padStart(2, '0')}.webp`
