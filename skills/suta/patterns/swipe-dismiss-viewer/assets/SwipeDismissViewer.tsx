import { useEffect, useRef, type RefObject } from 'react'
import { createSwipeDismiss } from './createSwipeDismiss'
import './swipe-dismiss-viewer.css'

type SwipeDismissViewerProps = {
  src: string
  alt: string
  /** 열 때 출발하고 닫을 때 돌아갈 썸네일 */
  returnTo?: RefObject<HTMLElement | null>
  /** 복귀 애니메이션이 끝난 뒤 — 여기서 뷰어를 언마운트한다 */
  onClose: () => void
  /** 닫기 버튼의 이름 — 기본 '닫기' */
  closeLabel?: string
  className?: string
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * createSwipeDismiss의 React 래퍼 — 마운트되면 썸네일에서 열리고, 끌어내리거나 Esc·닫기 버튼으로 닫힌다.
 * open 상태는 부모가 소유한다: 열려면 마운트, onClose가 오면 언마운트.
 */
export const SwipeDismissViewer = ({ src, alt, returnTo, onClose, closeLabel = '닫기', className }: SwipeDismissViewerProps) => {
  const viewerRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const controllerRef = useRef<ReturnType<typeof createSwipeDismiss> | null>(null)
  const closingRef = useRef(false)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  /** 뷰어가 받은 키 — 닫히는 중에 또 누른 키와, 안쪽 메뉴·툴팁이 이미 쓴 키(defaultPrevented)는 건드리지 않는다 */
  const handleKey = (event: Pick<KeyboardEvent, 'key' | 'repeat' | 'defaultPrevented' | 'preventDefault' | 'stopPropagation'>) => {
    if (closingRef.current || event.defaultPrevented) return
    if (event.key === 'Escape') {
      event.preventDefault() // 뷰어를 연 시트·모달까지 같은 키로 닫히지 않게 — 여기서 쓴 Esc라고 표시한다
      controllerRef.current?.close()
    }
    // 썸네일을 연 Enter를 누르고 있으면 자동 반복이 닫기 버튼을 눌러 열고 닫기를 되풀이한다
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
    // 뷰어 안에서 포커스를 받는 것은 닫기 버튼 하나다 — Tab이 뒤 화면으로 나가지 않게 붙잡는다
    if (event.key === 'Tab') {
      event.preventDefault()
      event.stopPropagation() // 뷰어를 시트 안에 두면 시트가 같은 Tab을 받아 포커스를 시트의 첫 버튼으로 옮긴다
      closeRef.current?.focus()
    }
  }

  useEffect(
    function bindViewer() {
      const viewer = viewerRef.current
      const image = imageRef.current
      if (!viewer || !image) return
      // 닫히면 열었던 요소로 포커스를 돌려보낸다. 닫기가 정해진 순간에 한 번만 — 움직임이 끝난 뒤에 돌려보내면
      // 그사이 누른 뒤 화면 입력칸의 포커스를 빼앗는다. 닫기를 거치지 않고 사라지면(화면 이동) 정리할 때 돌려보낸다
      let opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const returnFocus = () => {
        if (opener?.isConnected) opener.focus({ preventScroll: true })
        opener = null
      }
      closingRef.current = false
      const controller = createSwipeDismiss({
        viewer,
        image,
        returnTo: () => returnTo?.current ?? null,
        onDismissStart: () => {
          closingRef.current = true
          returnFocus()
        },
        onDismiss: () => onCloseRef.current(),
        spring: prefersReducedMotion() ? { stiffness: 600, damping: 50 } : undefined,
      })
      controllerRef.current = controller
      controller.open()

      closeRef.current?.focus({ preventScroll: true })

      const onKeydown = (event: KeyboardEvent) => {
        // 포커스가 뷰어 밖에 있을 때만 여기까지 온다
        if (closingRef.current || event.defaultPrevented || (event.key !== 'Escape' && event.key !== 'Tab')) return
        // 뷰어 위에 뜬 모달·메뉴 안이면 그 창의 키다
        const layer = event.target instanceof Element ? event.target.closest('dialog, [role="dialog"], [role="menu"]') : null
        if (layer && !layer.contains(viewer)) return
        // 포커스를 되찾을 수 있을 때만 키를 쓴다. 모달 아래에 깔렸거나 닫힌 모달 안에 숨은 뷰어는 focus()가 듣지 않는다 —
        // 그때 키를 막으면 위의 모달이나 페이지에서 Tab이 멈춘다
        closeRef.current?.focus({ preventScroll: true })
        if (viewer.contains(document.activeElement)) handleKey(event)
      }
      // 뒤 화면이 휠로 굴러가면 돌아갈 썸네일 자리가 달라진다 — 뷰어 위의 휠은 막는다
      const blockWheel = (event: WheelEvent) => event.preventDefault()
      window.addEventListener('keydown', onKeydown)
      viewer.addEventListener('wheel', blockWheel, { passive: false })
      return () => {
        window.removeEventListener('keydown', onKeydown)
        viewer.removeEventListener('wheel', blockWheel)
        controller.destroy()
        returnFocus()
      }
    },
    // returnTo는 ref 객체라 안정적이다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  return (
    <div
      ref={viewerRef}
      className={className ? `viewer ${className}` : 'viewer'}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      // 사진을 누르면 포커스가 여기로 온다(Tab 순서에는 들지 않는다) — 없으면 뒤 화면으로 빠져 Tab·Esc를 뒤의 시트가 받는다
      tabIndex={-1}
      onKeyDown={(event) => {
        // 포털로 그린 것(뷰어 위에 뜬 모달)의 키도 React에서는 여기로 온다 — 뷰어 안에서 누른 것만 받는다
        if (event.currentTarget.contains(event.target as Node)) handleKey(event)
      }}
    >
      <div className="viewer-backdrop" />
      <img ref={imageRef} src={src} alt={alt} className="viewer-image" draggable={false} />
      <button ref={closeRef} type="button" className="viewer-chrome viewer-close" aria-label={closeLabel} onClick={() => controllerRef.current?.close()}>
        ✕
      </button>
    </div>
  )
}
