import { useEffect, useState, type RefObject } from 'react'
import type { Lang } from '../i18n'
import { ASKS, HOME_COPY, type AskId } from './homeCopy'
import { Scroller } from './Scroller'

const image = (name: string) => `${import.meta.env.BASE_URL}home/${name}.webp`
/** 그림을 받는 데 이만큼 걸리면 덜 받았어도 펼친다 — 누른 뒤 아무 일도 없는 것처럼 보이지 않게 */
const PATIENCE = 1500

const Screen = ({ id, lang, first }: { id: AskId; lang: Lang; first: boolean }) => {
  const t = HOME_COPY[lang]
  const web = ASKS.find((ask) => ask.id === id)?.web
  const { alts, name } = t.asks[id]
  if (web)
    return (
      <picture className={`stage-web is-${id}`}>
        <source media="(max-width: 720px)" srcSet={image(`${id}-phone`)} width={780} height={web.phone} />
        <img
          src={image(`${id}-1440`)}
          srcSet={`${image(`${id}-1440`)} 1440w, ${image(`${id}-2400`)} 2400w`}
          sizes="100vw"
          width={1440}
          height={web.height}
          alt={alts[0]}
          fetchPriority={first ? 'high' : undefined}
        />
      </picture>
    )
  return (
    <Scroller className="stage-app" label={t.screens(name)}>
      {alts.map((alt, index) => (
        <img key={alt} src={image(`${id}-${index + 1}`)} width={780} height={1688} alt={alt} />
      ))}
    </Scroller>
  )
}

/** 요청으로 나온 화면. 새 그림을 다 받은 다음 앞 화면 위에 펼친다 — 받는 동안 빈 칸이 보이지 않는다 */
export const Stage = ({ asked, lang, calm, boxRef }: { asked: AskId; lang: Lang; calm: boolean; boxRef: RefObject<HTMLDivElement | null> }) => {
  const [first] = useState(asked)
  const [now, setNow] = useState(asked)
  const [before, setBefore] = useState<AskId | null>(null)
  const waiting = asked === now ? null : asked

  useEffect(
    function unrollWhenReady() {
      if (!waiting) return
      let wanted = true
      const images = [...(boxRef.current?.querySelectorAll<HTMLImageElement>(`[data-screen="${waiting}"] img`) ?? [])]
      const ready = Promise.all(images.map((img) => img.decode?.().catch(() => {})))
      const late = new Promise((resolve) => setTimeout(resolve, PATIENCE))
      void Promise.race([ready, late]).then(() => {
        if (!wanted) return
        setBefore(calm ? null : now)
        setNow(waiting)
      })
      return () => {
        wanted = false
      }
    },
    [waiting, now, calm, boxRef],
  )

  // 아래에서 위로: 밀려나는 화면, 보이는 화면, 숨겨서 그림을 받는 화면. 밀려나던 화면을 다시 고르면 그 자리에서 기다린다
  const layers = [...new Set([before, now, waiting].filter((id) => id !== null))]
  const looks = (id: AskId) => (id === now ? (before ? ' is-in' : '') : id === before ? ' is-old' : ' is-wait')

  return (
    <div className="hero-stage" ref={boxRef}>
      {layers.map((id) => (
        <div
          key={id}
          className={`layer${looks(id)}`}
          data-screen={id}
          aria-hidden={id === now ? undefined : true}
          inert={id !== now}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setBefore(null)
          }}
        >
          <Screen id={id} lang={lang} first={id === first} />
        </div>
      ))}
    </div>
  )
}
