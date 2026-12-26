import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createBackDismiss } from './createBackDismiss'
import { createModalPress } from './createModalPress'
import './modal-dialog.css'

type ModalProps = {
  open: boolean
  onClose: () => void
  children: ReactNode
  /** 스크린 리더가 읽을 제목 요소의 id (내용 안 h2에 같은 id를 붙인다) */
  labelledBy?: string
  /** 백드롭 클릭으로 닫기 허용 (기본 true — 파괴적 확인 모달이면 false) */
  dismissOnBackdrop?: boolean
  /** 뒤로 가기(안드로이드 버튼·브라우저 뒤로)로 닫기 — 열려 있는 동안 history에 항목을 하나 쌓는다 (기본 false) */
  closeOnBack?: boolean
  className?: string
}

/**
 * 네이티브 <dialog>.showModal() 기반 모달 — 포커스 트랩·배경 inert·Esc·포커스 복귀는 브라우저가 담당한다.
 * 닫을 때 곧바로 dialog.close()를 부른다 — 그래야 뒤 화면이 바로 눌린다(close() 전까지 브라우저가 뒤 화면을 막는다).
 * 나가는 움직임은 CSS가 display·overlay를 붙들어 보여 준다(modal-dialog.css). 기다릴 타이머도 이벤트도 없다.
 * open 상태는 부모가 소유한다 — Esc·백드롭은 onClose를 부를 뿐 스스로 닫지 않는다.
 * 브라우저가 스스로 닫아 버린 경우에도 onClose로 알리고, 부모가 open을 그대로 두면 다시 연다.
 */
export const Modal = ({
  open,
  onClose,
  children,
  labelledBy,
  dismissOnBackdrop = true,
  closeOnBack = false,
  className,
}: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const openRef = useRef(open)
  openRef.current = open
  const dismissOnBackdropRef = useRef(dismissOnBackdrop)
  dismissOnBackdropRef.current = dismissOnBackdrop
  // 브라우저가 스스로 닫을 때마다 올린다 — open prop이 그대로여도 아래 동기화가 다시 돌게 한다
  const [nativeCloses, setNativeCloses] = useState(0)

  useEffect(
    function syncOpenState() {
      const dialog = dialogRef.current
      if (!dialog) return

      if (open && !dialog.open) dialog.showModal()
      if (!open && dialog.open) dialog.close()
    },
    [open, nativeCloses],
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

  useEffect(function routeNativeCloseToParent() {
    const dialog = dialogRef.current
    if (!dialog) return
    // Esc — 브라우저가 스스로 닫는 것을 막고 부모에게 닫기를 요청한다(닫을지는 부모가 정한다).
    // open이 이미 내려갔으면 막기만 한다 — 한 번 더 알리면 onClose에서 뒤로 가기·기록을 하는 부모가 그 일을 두 번 한다
    const handleCancel = (event: Event) => {
      if (event.target !== dialog) return // 안쪽 파일 입력의 '취소'도 cancel로 올라온다
      if (!event.cancelable) return // 막을 수 없는 Esc다 — 곧 close가 이어 오니 아래에서 한 번만 알린다
      event.preventDefault()
      if (openRef.current) onCloseRef.current()
    }
    // 브라우저가 우리를 거치지 않고 닫은 경우 — 사용자 조작 없이 이어진 두 번째 Esc(크롬은 cancel을 막지 못하게 한다),
    // 안쪽의 <form method="dialog">. open prop은 아직 true인데 창은 닫혀 있다.
    // 부모에게 알리고, 부모가 open을 그대로 두면(닫기 거부) 위의 동기화가 다시 연다
    const handleClose = () => {
      if (!openRef.current || dialog.open) return // 우리가 닫은 것이거나, 그사이 다시 열렸다
      onCloseRef.current()
      setNativeCloses((count) => count + 1)
    }
    dialog.addEventListener('cancel', handleCancel)
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('cancel', handleCancel)
      dialog.removeEventListener('close', handleClose)
    }
  }, [])

  useEffect(function handlePresses() {
    const dialog = dialogRef.current
    if (!dialog) return
    // 닫히는 중이면(open이 이미 내려갔다) 알리지 않는다 — 위의 Esc와 같은 이유
    return createModalPress({
      dialog,
      onBackdrop: () => {
        if (dismissOnBackdropRef.current && openRef.current) onCloseRef.current()
      },
    })
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className={className ? `modal ${className}` : 'modal'}
      aria-labelledby={labelledBy}
    >
      <div className="modal-body">{children}</div>
    </dialog>
  )
}
