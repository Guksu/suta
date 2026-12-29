import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Lang } from '../i18n'
import { CopyButton } from './CopyButton'
import { HOME_COPY, INSTALL_COMMANDS, REPO_BLOB } from './homeCopy'

/** 입력칸을 글의 높이만큼 늘린다 — field-sizing을 모르는 브라우저에서만 */
const useGrow = ({ box, text }: { box: RefObject<HTMLTextAreaElement | null>; text: string }) =>
  useEffect(
    function growWithText() {
      if (window.CSS?.supports?.('field-sizing', 'content')) return
      const grow = () => {
        if (!box.current) return
        box.current.style.height = 'auto'
        box.current.style.height = `${box.current.scrollHeight + 1}px`
      }
      grow()
      window.addEventListener('resize', grow)
      return () => window.removeEventListener('resize', grow)
    },
    [box, text],
  )

/** ③ 설치 — 두 줄을 실행하고, 만들고 싶은 화면을 적는다 */
export const Install = ({ lang, commands }: { lang: Lang; commands: RefObject<HTMLElement | null> }) => {
  const t = HOME_COPY[lang]
  const box = useRef<HTMLTextAreaElement>(null)
  // 직접 적은 말은 언어를 바꿔도 남긴다
  const [mine, setMine] = useState<string | null>(null)
  const text = mine ?? t.mine
  useGrow({ box, text })
  const [before, after] = t.installNote.split('{README}')

  return (
    <section className="install" id="install" aria-labelledby="install-title">
      <h2 id="install-title" className="install-lead">
        {t.installLead}
      </h2>
      <div className="cmd">
        {/* 긴 명령이 좁은 칸을 넘친다 — 키보드로도 넘겨 볼 수 있게 초점을 받는다 */}
        <pre role="group" tabIndex={0} aria-label={t.commandsLabel}>
          <code ref={commands}>{INSTALL_COMMANDS}</code>
        </pre>
        <CopyButton target={commands} className="btn" label={t.copyCmd} copied={t.copied} failed={t.copyFail} />
      </div>
      <label className="install-lead" htmlFor="mine">
        {t.installNext}
      </label>
      <div className="mine">
        <textarea ref={box} id="mine" rows={1} spellCheck={false} value={text} onChange={(event) => setMine(event.target.value)} />
        <CopyButton target={box} className="btn btn-fill" label={t.copyAsk} copied={t.copied} failed={t.copyFail} />
      </div>
      <p className="install-note">
        {before}
        {/* 화면 언어의 README — 영어가 README.md(정본), 한국어가 README.ko.md다 */}
        <a href={`${REPO_BLOB}/${t.readmeFile}`}>README</a>
        {after}
      </p>
    </section>
  )
}
