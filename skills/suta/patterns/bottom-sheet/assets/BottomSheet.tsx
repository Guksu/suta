import { useEffect, useRef, type ReactNode } from 'react'
import { createBackDismiss } from './createBackDismiss'
import { createPressGuard } from './createPressGuard'
import { createSheetDrag } from './createSheetDrag'
import './bottom-sheet.css'

type BottomSheetProps = {
  open: boolean
  onClose: () => void
  children: ReactNode
  /** 스크린 리더가 읽을 시트 이름 (예: "주문 옵션"). 시트 안에 제목이 보이면 labelledBy를 쓴다 */
  label?: string
  /** 시트 안 제목 요소의 id — 보이는 제목이 곧 시트 이름이 된다 */
  labelledBy?: string
  /** 이만큼 끌어내리면 닫힘 (기본 120px) */
  dismissThresholdPx?: number
  /** 스냅 위치들(px, 0=전체 열림). 지정하면 마지막 스냅(가장 낮게 열림)에서 시작하고,
   *  드래그로 스냅 사이를 오가며, 마지막 스냅 아래로 끌면 닫힌다. 0을 포함하라 */
  snapOffsetsPx?: number[]
  /** 뒤로 가기(안드로이드 버튼·브라우저 뒤로)로 닫기 — 열려 있는 동안 history에 항목을 하나 쌓는다 (기본 false) */
  closeOnBack?: boolean
  className?: string
}

/** Tab이 멈추는 요소 — 시트 안에서만 돌게 하려고 처음과 끝을 찾는 데 쓴다 */
const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** 지금 열려 있는 시트들(열린 순서). Escape·Tab은 맨 위 시트만 받는다 */
const openSheets: HTMLElement[] = []

/** 시트 위에 뜬 창(모달·드로어·뷰어)의 키인가 — 그 창이 쓰게 둔다. 시트 안에 그린 <dialog>도 시트 위에 뜬다.
 *  <dialog>의 Esc는 브라우저가 닫아 쓴 표시(defaultPrevented)가 없다. 안에 그린 메뉴·뷰어는 스스로 표시하므로 여기서 가르지 않는다 */
const isForWindowAbove = ({ event, sheet }: { event: KeyboardEvent; sheet: HTMLElement }) => {
  const target = event.target instanceof Element ? event.target : null
  const layer = target?.closest<HTMLElement>(sheet.contains(target) ? 'dialog' : 'dialog, [role="dialog"], [role="alertdialog"]')
  if (layer) return !layer.contains(sheet) && !openSheets.includes(layer)
  const active = document.activeElement
  if (active && active !== document.body) return false
  // 포커스가 풀린 채 온 키다. 모달에 가려진 시트는 focus()가 듣지 않는다 — 되찾을 수 있을 때만 시트의 키다
  sheet.focus({ preventScroll: true })
  return document.activeElement !== sheet
}

/** body 스크롤을 잠근 시트 수와, 마지막 시트가 닫힐 때 잠그기 전 값으로 되돌리는 함수 */
let scrollLocks = 0
let restoreBodyScroll: (() => void) | undefined

/**
 * body 스크롤을 잠근다 — 반환한 함수가 푼다. 첫 시트가 잠그고 마지막 시트가 닫힐 때 푼다.
 * 시트마다 "잠그기 전 값"을 따로 기억하면, 겹친 시트가 연 순서와 다르게 닫힐 때(한 번에 둘 다 닫기 포함)
 * 나중에 열린 시트가 기억해 둔 hidden을 되돌려 놓아 페이지가 잠긴 채 남는다
 */
const lockBodyScroll = () => {
  scrollLocks += 1
  if (scrollLocks === 1) {
    const { body, documentElement: root } = document
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
    const widthBefore = root.clientWidth
    body.style.overflow = 'hidden'
    // 스크롤바가 사라지며 넓어진 만큼 채운다 — 없으면 뒤 화면이 스크롤바 폭만큼 옆으로 흔들린다.
    // 잠근 뒤에 재므로 스크롤바가 자리를 차지하지 않는 환경(모바일·scrollbar-gutter: stable)에서는 0이다
    const widened = root.clientWidth - widthBefore
    if (widened > 0) body.style.paddingRight = `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + widened}px`
    restoreBodyScroll = () => {
      body.style.overflow = previous.overflow
      body.style.paddingRight = previous.paddingRight
    }
  }
  return () => {
    scrollLocks -= 1
    if (scrollLocks > 0) return
    restoreBodyScroll?.()
    restoreBodyScroll = undefined
  }
}

/**
 * createSheetDrag 코어의 React 래퍼 — 백드롭·Esc·드래그(·뒤로 가기) 로 닫힌다.
 * 시트는 언마운트하지 않고 data-open으로 여닫아 닫힘 애니메이션을 CSS에 맡긴다.
 * 열리면 포커스를 시트로 옮겨 그 안에 가두고, 닫히면 열었던 요소로 돌려보낸다.
 */
export const BottomSheet = ({
  open,
  onClose,
  children,
  label,
  labelledBy,
  dismissThresholdPx,
  snapOffsetsPx,
  closeOnBack = false,
  className,
}: BottomSheetProps) => {
  const sheetRef = useRef<HTMLElement | null>(null)
  const backdropRef = useRef<HTMLDivElement | null>(null)
  // 최신 콜백을 ref로 들고 있어 인라인 함수를 넘겨도 리스너가 재등록되지 않는다
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  // 스냅 배열은 내용으로 비교한다 — [0, 260]처럼 인라인으로 넘기면 렌더마다 새 배열이라,
  // 배열 자체를 의존성으로 쓰면 다시 그려질 때마다 드래그가 다시 붙고 시트가 처음 스냅으로 되돌아간다
  const snapsRef = useRef(snapOffsetsPx)
  snapsRef.current = snapOffsetsPx
  const snapKey = snapOffsetsPx?.join(',') ?? ''

  useEffect(
    function lockScrollWhileOpen() {
      if (!open) return
      return lockBodyScroll()
    },
    [open],
  )

  useEffect(
    function holdFocusWhileOpen() {
      const sheet = sheetRef.current
      if (!open || !sheet) return
      const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
      openSheets.push(sheet)
      // 시트 안의 요소가 이미 포커스를 가져갔으면(자식의 autoFocus) 건드리지 않는다
      if (!sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true })

      const isTop = () => openSheets[openSheets.length - 1] === sheet
      const handleKeydown = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' && event.key !== 'Tab') return
        // 안쪽의 메뉴·툴팁·자동완성이나 위에 뜬 창이 이미 쓴 키다 — 같은 키로 시트까지 닫지 않는다
        if (event.defaultPrevented || !isTop() || isForWindowAbove({ event, sheet })) return
        if (event.key === 'Escape') {
          if (event.repeat) return // 위의 창을 닫은 Escape를 아직 누르고 있다 — 시트까지 닫지 않는다
          event.preventDefault() // 시트를 연 드로어·상세까지 같은 키로 닫히지 않게 — 여기서 쓴 키라고 표시한다
          onCloseRef.current()
          return
        }
        const active = document.activeElement
        // 포커스가 시트 밖에 있다(시트 위에 뜬 확대본·알림의 버튼) — 가두는 것은 시트 안의 Tab뿐이다
        if (!sheet.contains(active)) return
        const stops = Array.from(sheet.querySelectorAll<HTMLElement>(TABBABLE))
        const first = stops[0]
        const last = stops[stops.length - 1]
        if (!first) {
          event.preventDefault()
          sheet.focus({ preventScroll: true })
        } else if (event.shiftKey && (active === first || active === sheet)) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && active === last) {
          event.preventDefault()
          first.focus()
        }
      }
      document.addEventListener('keydown', handleKeydown)

      return () => {
        document.removeEventListener('keydown', handleKeydown)
        const index = openSheets.indexOf(sheet)
        if (index !== -1) openSheets.splice(index, 1)
        // 열었던 요소가 그사이 사라졌으면(삭제된 행 등) 돌려보낼 곳이 없다 — 그때는 화면을 바꾸는 쪽에서 포커스를 정한다.
        // 함께 닫힌 시트 안에 있어도(시트 위 시트를 한 번에 닫기) 보내지 않는다 — 곧 감춰져 포커스가 사라진다.
        // 그 시트가 자신을 연 요소로 돌려보낸다
        if (opener?.isConnected && !opener.closest('.bottom-sheet[data-open="false"]')) {
          opener.focus({ preventScroll: true })
        }
      }
    },
    [open],
  )

  useEffect(
    function closeOnBackButton() {
      if (!open || !closeOnBack) return
      let release = () => {}
      // 알리기 전에 다시 걸어 둔다. 부모가 닫으면 아래 정리가 바로 풀고, 닫기를 거부하면 다음 뒤로 가기도 창이 받는다
      const hold = () => {
        release = createBackDismiss({
          onDismiss: () => {
            hold()
            onCloseRef.current()
          },
        })
      }
      hold()
      return () => release()
    },
    [open, closeOnBack],
  )

  useEffect(function swallowSecondPress() {
    const sheet = sheetRef.current
    const backdrop = backdropRef.current
    if (!sheet || !backdrop) return
    return createPressGuard({ targets: [sheet, backdrop], isOpen: () => sheet.dataset.open === 'true' })
  }, [])

  useEffect(
    function attachDragToDismiss() {
      const sheet = sheetRef.current
      if (!sheet) return
      return createSheetDrag({
        sheet,
        onDismiss: () => onCloseRef.current(),
        dismissThresholdPx,
        snapOffsetsPx: snapsRef.current,
      })
    },
    [dismissThresholdPx, snapKey],
  )

  useEffect(
    function openAtInitialSnap() {
      const sheet = sheetRef.current
      const snaps = snapsRef.current
      if (!sheet || !snaps?.length) return
      if (!open) {
        sheet.style.transform = '' // 인라인을 걷어야 CSS의 translateY(100%)로 닫힌다
        return
      }
      // 마지막(가장 낮게 열리는) 스냅에서 시작. rAF 없이 즉시 설정해도
      // data-open 전환과 같은 커밋이라 닫힘 위치(100%)에서 스냅 위치로 transition된다
      sheet.style.transform = `translateY(${Math.max(...snaps)}px)`
    },
    [open, snapKey],
  )

  return (
    <>
      <div
        ref={backdropRef}
        className="sheet-backdrop"
        data-open={open ? 'true' : 'false'}
        onClick={() => onCloseRef.current()}
      />
      <section
        ref={sheetRef}
        className={className ? `bottom-sheet ${className}` : 'bottom-sheet'}
        data-open={open ? 'true' : 'false'}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-hidden={!open}
        // 시트 자신이 포커스를 받는다(Tab 순서에는 들지 않는다) — 열리자마자 첫 버튼에 포커스를 주면 실수로 실행된다
        tabIndex={-1}
      >
        <div className="sheet-handle" aria-hidden="true" />
        {children}
      </section>
    </>
  )
}
