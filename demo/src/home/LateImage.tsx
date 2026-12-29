import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'

/** 이만큼 다가오면 받기 시작한다. loading="lazy"는 화면 밖 1,250px부터 받아 첫 화면을 여는 데 아래 그림까지 끼어든다 */
const AHEAD = '700px'

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'width' | 'height'> & {
  src: string
  srcSet?: string
  width: number
  height: number
  alt: string
  /** 폰(720px 이하)에서 쓰는 그림 */
  phone?: { src: string; width: number; height: number }
}

/** 같은 비율의 빈 그림 — 받기 전에도 자리가 잡혀 있어 화면이 밀리지 않는다 */
const blank = ({ width, height }: { width: number; height: number }) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`)}`

/** 화면에 다가올 때 받는 그림. 지켜볼 수 없는 환경에서는 바로 받는다 */
export const LateImage = ({ src, srcSet, sizes, width, height, alt, phone, ...rest }: Props) => {
  const ref = useRef<HTMLImageElement>(null)
  const [come, setCome] = useState(typeof IntersectionObserver === 'undefined')

  useEffect(
    function receiveWhenClose() {
      if (come || !ref.current) return
      const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setCome(true), { rootMargin: AHEAD })
      // 옆으로 넘기는 줄 안에서는 여유 거리가 듣지 않는다. 줄이 다가오면 그 줄의 그림을 함께 받는다
      observer.observe(ref.current.closest('.apps-row') ?? ref.current)
      return () => observer.disconnect()
    },
    [come],
  )

  const image = (
    <img
      {...rest}
      ref={ref}
      src={come ? src : blank({ width, height })}
      srcSet={come ? srcSet : undefined}
      sizes={come ? sizes : undefined}
      width={width}
      height={height}
      decoding="async"
      alt={alt}
    />
  )
  if (!phone) return image
  return (
    <picture>
      <source media="(max-width: 720px)" srcSet={come ? phone.src : blank(phone)} width={phone.width} height={phone.height} />
      {image}
    </picture>
  )
}
