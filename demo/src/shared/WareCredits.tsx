import type { Lang } from '../i18n'
import { WARE_SAMPLE } from './warePhotos'

/* 출처 페이지의 그릇 가게 데모 구역 — 모두 직접 만든 그림이다. 글꼴(Wanted Sans)은 npm 패키지라 글꼴 구역에 이미 적혀 있다 */

const COPY = {
  ko: {
    title: '그릇 가게 데모의 그림',
    name: '그릇 마흔네 점과 국수 상차림',
    body: '직접 만든 3D 그림이고, 실제 상품을 찍은 사진이 아닙니다. 지름과 높이를 cm 그대로 만들어 한 장면 안의 크기 비율이 맞습니다. 가게 이름도 직접 그렸습니다.',
  },
  en: {
    title: 'Pictures in the bowl shop demo',
    name: 'Forty-four pieces and the noodle table',
    body: 'Made in 3D for this site, not photos of real products. Every piece is modeled at its width and height in centimeters, so sizes within a scene compare correctly. The shop name is drawn for this site too.',
  },
}

export const WareCredits = ({ lang }: { lang: Lang }) => {
  const t = COPY[lang]
  return (
    <>
      <h2>{t.title}</h2>
      <ul className="credits-list">
        <li>
          <img className="dish-photo credits-thumb" src={`${import.meta.env.BASE_URL}${WARE_SAMPLE}`} alt="" width={48} height={48} loading="lazy" decoding="async" />
          <span className="credits-body">
            <strong>{t.name}</strong>
            <span>{t.body}</span>
          </span>
        </li>
      </ul>
    </>
  )
}
