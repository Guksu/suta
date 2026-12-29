import type { Lang } from '../i18n'
import { NOODLE_CREDITS, NOODLE_RENDER_SAMPLE } from './noodlePhotos'

/* 출처 페이지의 말린 면 가게 데모 구역 — 직접 만든 3D 그림, 받은 사진 한 장, 이름 글꼴 */

const COPY = {
  ko: {
    title: '말린 면 가게 데모의 사진과 글꼴',
    body: '가게 이름과 봉지의 글자는 Pretendard 가변 글꼴에서 이름과 숫자만 남긴 것입니다. SIL Open Font License 1.1이고, 이름을 Strand Mark로 바꿨습니다.',
    license: '글꼴의 저작권 표시와 라이선스 전문',
    render: '면 서른 가지와 맛보기 묶음',
    renderBody: '직접 만든 3D 그림이고, 실제 상품을 찍은 사진이 아닙니다. 폭과 두께를 mm 그대로 만들고 모두 같은 거리에서 그렸습니다.',
    source: '원본',
    noAuthor: '원본에 작가 이름 없음',
    changes: '크기를 줄이고 WebP로 바꿨습니다.',
  },
  en: {
    title: 'Photos and typeface in the dried noodle shop demo',
    body: 'The shop name and the lettering on the bags use the Pretendard variable font, under the SIL Open Font License 1.1, reduced to the name and the digits and renamed Strand Mark.',
    license: 'Font copyright notices and license text',
    render: 'The thirty noodles and the tasting set',
    renderBody: '3D renders made for this site, not photos of real products. Each noodle is modeled at its width and depth in millimeters and drawn from the same distance.',
    source: 'Original',
    noAuthor: 'No author named at the source',
    changes: 'Resized and converted to WebP.',
  },
}

export const NoodleCredits = ({ lang }: { lang: Lang }) => {
  const t = COPY[lang]
  const thumb = (src: string) => <img className="dish-photo credits-thumb" src={`${import.meta.env.BASE_URL}${src}`} alt="" width={48} height={48} loading="lazy" decoding="async" />
  return (
    <>
      <h2>{t.title}</h2>
      <p className="credits-note">
        {t.body} <a href={`${import.meta.env.BASE_URL}licenses/fonts-OFL.txt`}>{t.license}</a>
      </p>
      <ul className="credits-list">
        <li>
          {thumb(NOODLE_RENDER_SAMPLE)}
          <span className="credits-body">
            <strong>{t.render}</strong>
            <span>{t.renderBody}</span>
          </span>
        </li>
        {NOODLE_CREDITS.map((credit) => (
          <li key={credit.source}>
            {thumb(credit.src)}
            <span className="credits-body">
              <strong>{lang === 'en' ? credit.nameEn : credit.name}</strong>
              <span>
                {credit.author ?? t.noAuthor} ·{' '}
                <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
                  {credit.license}
                </a>{' '}
                ·{' '}
                <a href={credit.source} target="_blank" rel="noreferrer">
                  {t.source}: {credit.title}
                </a>
              </span>
              <span>{t.changes}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
