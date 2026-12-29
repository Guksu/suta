import { useEffect, useRef, useState } from 'react'
import type { Lang } from '../i18n'
import { CALM, useMedia } from './useMedia'

/** 영어 화면에서는 영어로 돌린 데모를 찍은 것을 보인다 */
const file = ({ name, lang }: { name: string; lang: Lang }) => `${import.meta.env.BASE_URL}home/patterns/${lang === 'en' ? 'en/' : ''}${name}`
/** 움직임이 없는 것 — 원칙·검사와 면의 모습은 그림 한 장이 다 말한다 */
const STILL = new Set(['glass-surface', 'screen-kit', 'motion-audit', 'layout-principles', 'layout-audit'])
/** 영상이 이만큼 늦으면 그림을 먼저 보인다 */
const LATE = 400

type Props = { slug: string; lang: Lang; near: boolean; name: string; pause: string; play: string }

/** 고른 패턴이 움직이는 모습. 새 영상이 돌 준비가 될 때까지 앞의 것을 둔다 — 이름 위를 훑을 때 깜빡이지 않는다 */
export const PatternPreview = ({ slug, lang, near, name, pause, play }: Props) => {
  const box = useRef<HTMLDivElement>(null)
  const calm = useMedia(CALM)
  // 한 번 다가온 뒤에만 받는다. 첫 화면을 여는 데 영상이 끼어들지 않는다
  const [seen, setSeen] = useState(near)
  if (near && !seen) setSeen(true)
  const [stopped, setStopped] = useState(false)
  const moving = !STILL.has(slug) && !calm

  useEffect(
    function showPattern() {
      const frame = box.current
      if (!frame || !seen) return
      const still = new Image()
      still.alt = ''
      still.src = file({ name: `${slug}.webp`, lang })
      if (!moving) return frame.replaceChildren(still)
      const video = document.createElement('video')
      Object.assign(video, { muted: true, loop: true, playsInline: true, src: file({ name: `${slug}.mp4`, lang }) })
      video.setAttribute('aria-hidden', 'true')
      const late = setTimeout(() => frame.replaceChildren(still), LATE)
      const onReady = () => {
        clearTimeout(late)
        frame.replaceChildren(video)
      }
      video.addEventListener('loadeddata', onReady, { once: true })
      video.load()
      return () => {
        clearTimeout(late)
        video.removeEventListener('loadeddata', onReady)
      }
    },
    [slug, lang, seen, moving],
  )

  // 화면에서 벗어났거나 멈춰 두면 돌리지 않는다. 영상은 위 효과가 뒤늦게 끼우므로 끼워질 때마다 다시 본다
  useEffect(
    function runOnlyInView() {
      const frame = box.current
      if (!frame || !moving) return
      const follow = () => {
        const video = frame.querySelector('video')
        if (!video) return
        if (near && !stopped) video.play().catch(() => {})
        else video.pause()
      }
      follow()
      const observer = new MutationObserver(follow)
      observer.observe(frame, { childList: true })
      return () => observer.disconnect()
    },
    [near, stopped, moving],
  )

  return (
    <>
      <div className="pat-play" ref={box} />
      <div className="pat-name">
        <h3>{name}</h3>
        {/* 저절로 도는 것은 멈출 수 있어야 한다(WCAG 2.2.2) */}
        {moving && (
          <button type="button" className="link" onClick={() => setStopped(!stopped)}>
            {stopped ? play : pause}
          </button>
        )}
      </div>
    </>
  )
}
