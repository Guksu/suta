import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

type Props = { className: string; label: string; children: ReactNode; boxRef?: RefObject<HTMLDivElement | null>; onScroll?: () => void }

/** 옆으로 넘기는 줄 — 내용이 넘칠 때만 키보드 초점을 받는다. 넘치지 않는 넓은 화면에서 헛걸음하는 Tab을 만들지 않는다 */
export const Scroller = ({ className, label, children, boxRef, onScroll }: Props) => {
  const own = useRef<HTMLDivElement>(null)
  const ref = boxRef ?? own
  const [over, setOver] = useState(false)

  useEffect(
    function watchOverflow() {
      const box = ref.current
      if (!box || typeof ResizeObserver === 'undefined') return
      const measure = () => setOver(box.scrollWidth > box.clientWidth + 1)
      const observer = new ResizeObserver(measure)
      observer.observe(box)
      for (const child of box.children) observer.observe(child)
      return () => observer.disconnect()
    },
    // 안의 그림이 바뀌면 재는 대상도 바뀐다
    [ref, children],
  )

  return (
    <div ref={ref} className={className} role="group" aria-label={label} tabIndex={over ? 0 : undefined} onScroll={onScroll}>
      {children}
    </div>
  )
}
