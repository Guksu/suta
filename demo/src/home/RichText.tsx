import type { ReactNode } from 'react'

const MARKS = /\*\*(.+?)\*\*|\[\[(.+?)\]\]/

/** 글 안의 표시 두 가지를 읽는다 — **…**는 밝게, [[…]]는 줄을 바꾸지 않는 묶음. 서로 품을 수 있다 */
export const RichText = ({ text }: { text: string }): ReactNode => {
  const found = text.match(MARKS)
  if (!found || found.index === undefined) return text
  const [whole, strong, together] = found
  return (
    <>
      {text.slice(0, found.index)}
      {strong ? (
        <mark>
          <RichText text={strong} />
        </mark>
      ) : (
        <span className="nb">
          <RichText text={together} />
        </span>
      )}
      <RichText text={text.slice(found.index + whole.length)} />
    </>
  )
}
