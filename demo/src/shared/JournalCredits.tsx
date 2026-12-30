import type { Lang } from '../i18n'
import { JOURNAL_CREDITS, journalPhotoSrc } from './journalPhotos'

/* 출처 페이지의 매체 데모 구역 — 원본 사진 열여섯 장과 제목·본문 글꼴 */

const COPY = {
  ko: {
    title: '매체 데모의 사진과 글꼴',
    body: '제목과 숫자는 고운바탕, 긴 기사의 본문은 Noto Serif KR입니다. 둘 다 SIL Open Font License 1.1이고, 화면에 나오는 글자만 남겼습니다. 원본 사진은 아래 열여섯 장입니다.',
    source: '원본',
    noAuthor: '원본에 작가 이름 없음',
    license: '글꼴의 저작권 표시와 라이선스 전문',
  },
  en: {
    title: 'Photos and typefaces in the magazine demos',
    body: 'Headlines and figures are set in Gowun Batang and the long article in Noto Serif KR. Both are under the SIL Open Font License 1.1, reduced to the characters on the screens. The sixteen original photos are listed below.',
    source: 'Original',
    noAuthor: 'No author named at the source',
    license: 'Font copyright notices and license text',
  },
}

export const JournalCredits = ({ lang }: { lang: Lang }) => {
  const t = COPY[lang]
  return (
    <>
      <h2>{t.title}</h2>
      <p className="credits-note">
        {t.body} <a href={`${import.meta.env.BASE_URL}licenses/fonts-OFL.txt`}>{t.license}</a>
      </p>
      <ul className="credits-list">
        {JOURNAL_CREDITS.map((credit) => (
          <li key={credit.source}>
            <img className="dish-photo credits-thumb" src={journalPhotoSrc(credit.photo)} alt="" width={48} height={48} loading="lazy" decoding="async" />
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
              <span>{lang === 'en' ? credit.changesEn : credit.changes}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
