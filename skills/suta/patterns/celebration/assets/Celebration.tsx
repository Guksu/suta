import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { burstPieces, guardAction, prefersReducedMotion } from './createCelebration'
import { createModalPress } from './createModalPress'
import './celebration.css'

type CelebrationProps = {
  open: boolean
  onClose: () => void
  /** 한 줄 제목 — 대화상자의 이름으로 읽힌다("오늘 목표 달성!") */
  title: string
  /** 큰 보상 글자("+100P") — 설명과 함께 읽힌다 */
  reward?: ReactNode
  /** 한 줄 설명("8,000걸음을 걸었어요") */
  description?: ReactNode
  /** 보상 그림 — 메달·트로피 아이콘이나 그림. 장식이라 낭독하지 않는다(제목이 뜻을 전한다) */
  figure?: ReactNode
  /** 버튼은 하나다. 기본 "확인" */
  actionLabel?: string
  /** 버튼을 눌렀을 때 — 없으면 onClose */
  onAction?: () => void
  /** 한 번 터지는 조각 수(기본 14). 0이면 조각 없이 */
  pieces?: number
  /** 조각 궤적의 seed — 같은 값이면 같은 모양 */
  seed?: number
  className?: string
}

/**
 * 축하 오버레이 — 지금 화면 위에 어둡게 깔고 큰 보상 그림 하나·한 줄 제목·보상·버튼 하나를 띄운다.
 * 네이티브 <dialog>.showModal()이라 포커스 가두기·뒤 화면 잠금·Esc는 브라우저가 맡는다.
 * 닫을 때 곧바로 dialog.close()를 부른다 — 그래야 뒤 화면이 바로 눌린다. 나가는 움직임은 CSS가 붙들어 보여 준다(celebration.css).
 * 조각은 열릴 때 한 번 위로 퍼져 그림 둘레에 남고(무한 반복 없음), 동작 줄이기면 날지 않고 제자리에 놓인다.
 * 이룬 순간(목표 달성·레벨 업·배지·하루 한 번 출석)에만 쓴다. 자주 생기는 작은 적립은 토스트 한 줄로 알린다.
 * open 상태는 부모가 소유한다 — Esc·바깥 누름은 onClose를 부를 뿐 스스로 닫지 않는다.
 * 브라우저가 스스로 닫아 버린 경우에도 onClose로 알리고, 부모가 open을 그대로 두면 다시 연다.
 */
export const Celebration = ({ open, onClose, onAction, actionLabel = '확인', pieces = 14, seed = 1, ...content }: CelebrationProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const actionRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const openRef = useRef(open)
  openRef.current = open
  // 브라우저가 스스로 닫을 때마다 올린다 — open prop이 그대로여도 아래 동기화가 다시 돌게 한다
  const [nativeCloses, setNativeCloses] = useState(0)
  const titleId = useId()
  const textId = useId()

  // 나가는 동안은 마지막으로 열려 있던 모습을 보인다 — 부모는 닫으면서 받은 것을 비우기 쉽고, 그러면 빈 창이 줄어들며 사라진다
  const look = { ...content, actionLabel, pieces, seed }
  const lookRef = useRef(look)
  if (open) lookRef.current = look
  const shown = lookRef.current
  const hasText = shown.reward !== undefined || shown.description !== undefined

  // 몇 번째 축하인가 — 조각의 key다. 닫히는 도중 다시 열면 창이 화면에서 사라진 적이 없어, 새로 붙여야 한 번 더 터진다
  const [wasOpen, setWasOpen] = useState(false)
  const [round, setRound] = useState(0)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setRound(round + 1)
  }

  useEffect(
    function syncOpenState() {
      const dialog = dialogRef.current
      if (!dialog) return
      if (open && !dialog.open) {
        dialog.showModal()
        // 버튼이 하나뿐이라 바로 그 버튼에 — Enter 한 번으로 이어 간다
        actionRef.current?.focus()
      }
      if (!open && dialog.open) dialog.close()
    },
    [open, nativeCloses],
  )

  useEffect(function routeNativeCloseToParent() {
    const dialog = dialogRef.current
    if (!dialog) return
    // Esc — 브라우저가 스스로 닫는 것을 막고 부모에게 닫기를 요청한다(닫을지는 부모가 정한다)
    const handleCancel = (event: Event) => {
      if (!event.cancelable) return // 막을 수 없는 Esc다 — 곧 close가 이어 오니 아래에서 한 번만 알린다
      event.preventDefault()
      if (openRef.current) onCloseRef.current()
    }
    // 브라우저가 우리를 거치지 않고 닫은 경우 — 사용자 조작 없이 이어진 두 번째 Esc(크롬은 cancel을 막지 못하게 한다).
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
    const action = actionRef.current
    if (!dialog || !action) return
    const stopPress = createModalPress({
      dialog,
      onBackdrop: () => {
        if (openRef.current) onCloseRef.current()
      },
    })
    const stopGuard = guardAction({ dialog, action })
    return () => {
      stopPress()
      stopGuard()
    }
  }, [])

  const handleAction = () => {
    if (!openRef.current) return // 이미 닫혔다 — 보상 하나에 onAction이 두 번 불리지 않게
    ;(onAction ?? onClose)()
  }

  // 한 번도 열지 않았으면 그리지 않는다. 동작 줄이기면 날지 않고 그림 둘레 제자리에 놓인다
  const burst = round > 0 ? burstPieces({ count: shown.pieces, seed: shown.seed }) : []
  const motion = prefersReducedMotion() ? 'still' : 'burst'

  return (
    <dialog
      ref={dialogRef}
      className={shown.className ? `celebration ${shown.className}` : 'celebration'}
      aria-labelledby={titleId}
      aria-describedby={hasText ? textId : undefined}
    >
      <div className="celebration-stage">
        {burst.length > 0 && (
          <div key={round} className="celebration-burst" aria-hidden="true" data-motion={motion}>
            {burst.map((piece, index) => (
              <span
                key={index}
                className={`celebration-piece celebration-piece--${piece.shape}`}
                data-tone={piece.tone}
                style={{ '--x': `${piece.x}px`, '--y': `${piece.y}px`, '--r': `${piece.rotate}deg`, '--delay': `${piece.delayMs}ms` } as CSSProperties}
              />
            ))}
          </div>
        )}
        {shown.figure && (
          <div className="celebration-figure" aria-hidden="true">
            {shown.figure}
          </div>
        )}
      </div>
      {/* 스크롤하는 칸 — 그림은 밖에 둔다. 안에 두면 패널 밖으로 날아가는 조각이 잘린다 */}
      <div className="celebration-body">
        <h2 id={titleId} className="celebration-title">
          {shown.title}
        </h2>
        {hasText && (
          <div id={textId} className="celebration-text">
            {shown.reward !== undefined && <p className="celebration-reward">{shown.reward}</p>}
            {shown.description !== undefined && <p className="celebration-description">{shown.description}</p>}
          </div>
        )}
        <div className="celebration-foot">
          <button ref={actionRef} type="button" className="celebration-action" onClick={handleAction}>
            {shown.actionLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
