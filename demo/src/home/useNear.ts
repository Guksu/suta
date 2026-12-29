import { useEffect, useState, type RefObject } from 'react'

/** 요소가 화면에 있는지(margin만큼 미리). 지켜볼 수 없는 환경에서는 늘 false다 */
export const useNear = ({ ref, margin }: { ref: RefObject<Element | null>; margin: string }) => {
  const [near, setNear] = useState(false)
  useEffect(
    function watchNear() {
      const target = ref.current
      if (!target || typeof IntersectionObserver === 'undefined') return
      const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: margin })
      observer.observe(target)
      return () => observer.disconnect()
    },
    [ref, margin],
  )
  return near
}
