import { useSyncExternalStore } from 'react'

const media = (query: string) => (typeof window.matchMedia === 'function' ? window.matchMedia(query) : undefined)

/** 화면 조건이 맞는지. 조건이 바뀌면 다시 그린다 */
export const useMedia = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const list = media(query)
      list?.addEventListener('change', onChange)
      return () => list?.removeEventListener('change', onChange)
    },
    () => media(query)?.matches ?? false,
  )

export const CALM = '(prefers-reduced-motion: reduce)'
/** 폰 배치(720px 이하)가 아닌 폭 — home.css의 경계와 같다 */
export const WIDE = '(min-width: 721px)'
/** 폰 배치(720px 이하) */
export const PHONE = '(max-width: 720px)'
