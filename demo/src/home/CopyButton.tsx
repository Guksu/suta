import { useEffect, useRef, useState, type RefObject } from 'react'

type Props = {
  /** 복사할 글이 있는 자리 — 입력칸이면 적힌 값을, 아니면 글자를 읽는다 */
  target: RefObject<HTMLElement | null>
  className: string
  label: string
  copied: string
  failed: string
}

const readText = (element: HTMLElement) => (element instanceof HTMLTextAreaElement ? element.value : (element.textContent ?? ''))

/** 복사가 막힌 브라우저에서는 그 자리로 데려가 글을 골라 둔다 — 바로 복사 단축키를 누를 수 있다 */
const selectText = (element: HTMLElement) => {
  element.scrollIntoView({ block: 'center' })
  if (element instanceof HTMLTextAreaElement) element.select()
  else window.getSelection()?.selectAllChildren(element)
}

export const CopyButton = ({ target, className, label, copied, failed }: Props) => {
  const [result, setResult] = useState<'done' | 'fail' | null>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(
    function returnToLabel() {
      if (!result) return
      const timer = setTimeout(() => {
        setResult(null)
        if (button.current) button.current.style.minWidth = ''
      }, 1600)
      return () => clearTimeout(timer)
    },
    [result],
  )

  const copy = async () => {
    const source = target.current
    if (!source || result) return
    // 글자가 바뀌어도 단추가 줄지 않는다
    if (button.current) button.current.style.minWidth = `${button.current.offsetWidth}px`
    try {
      await navigator.clipboard.writeText(readText(source))
      setResult('done')
    } catch {
      setResult('fail')
      selectText(source)
    }
  }

  const said = result === 'done' ? copied : result === 'fail' ? failed : ''
  return (
    <>
      <button ref={button} type="button" className={className} onClick={copy}>
        {said || label}
      </button>
      <span className="sr" role="status">
        {said}
      </span>
    </>
  )
}
