import type { Lang } from '../i18n'
import { NOODLE_CREDITS, NOODLE_RENDER_SAMPLE } from './noodlePhotos'

/* 출처 페이지의 말린 면 가게 데모 구역 — 직접 만든 면 그림, 받은 음식 사진, 글꼴 */

const COPY = {
  ko: {
    title: '말린 면 가게 데모의 사진과 글꼴',
    body: '두 화면의 글자는 Pretendard 가변 글꼴에서 쓰는 글자만 남긴 것입니다. SIL Open Font License 1.1이고, 이름을 Strand Sans로 바꿨습니다. 가게 이름은 같은 글꼴의 글자에 세로 획을 늘여 그렸습니다.',
    license: '글꼴의 저작권 표시와 라이선스 전문',
    render: '면 서른 가지와 맛보기 묶음',
    renderBody: '직접 만든 그림이고, 실제 상품을 찍은 사진이 아닙니다. 폭과 두께를 mm 그대로 만들고 모두 같은 거리에서 그렸습니다.',
    chat: '국수 도우미(한 줌) 데모의 면 묶음',
    chatBody: '직접 만든 3D 그림입니다. 100g을 지름 2.5cm로 두고 모두 같은 축척으로 그렸습니다. 500원 동전은 크기만 맞춘 도형입니다.',
    mill: '두밤 제면소(로그인·요금제·결제) 데모의 말리는 소면',
    bench: '밀대방(요금제 세 열) 데모의 작업대',
    benchBody: '직접 만든 3D 그림입니다. 열 위에 걸린 막대의 수는 그 열에 적힌 수와 같습니다.',
    seats: '몇 자리(작업실) 데모의 모형',
    seatsBody: '직접 만든 3D 그림입니다. 국숫집 일곱 채를 같은 각도와 같은 축척으로 그렸습니다.',
    table: '긴 상(행사) 데모의 상',
    tableBody: '직접 만든 3D 그림입니다. 120m 상 하나를 위에서 내려다보고 10m마다 잘라 열두 조각으로 두었습니다.',
    millBody: '직접 만든 3D 그림입니다. 요금제의 막대 4·12·40개는 같은 축척으로 그렸습니다.',
    source: '원본',
    noAuthor: '원본에 작가 이름 없음',
    changes: '잘라 내고 색을 맞춘 뒤 크기를 줄여 WebP로 바꿨습니다.',
  },
  en: {
    title: 'Photos and typeface in the dried noodle shop demo',
    body: 'Both screens use the Pretendard variable font, under the SIL Open Font License 1.1, reduced to the characters they show and renamed Strand Sans. The shop name is drawn from the same letters with their upright strokes extended.',
    license: 'Font copyright notices and license text',
    render: 'The thirty noodles and the tasting set',
    bench: 'The counter in the Pin Room (plan columns) demo',
    benchBody: 'A 3D picture made for this site. The rods hanging above each column match the number in its list.',
    seats: 'The models in the How Many Seats (studio) demo',
    seatsBody: 'A set of 3D pictures made for this site. Seven noodle shops drawn from one angle at one scale.',
    table: 'The table in the Long Table (event) demo',
    tableBody: 'A 3D picture made for this site. One 120 m table seen from straight above, cut into twelve pieces of 10 m.',
    renderBody: 'Pictures made for this site, not photos of real products. Each noodle is modeled at its width and depth in millimeters and drawn from the same distance.',
    chat: 'The bundles in the noodle helper (Handful) demo',
    chatBody: '3D pictures made for this site. A 100 g bundle is 2.5 cm across and all of them are drawn to one scale. The ₩500 coin is a plain shape matched only in size.',
    mill: 'The hanging noodles in the Two Nights (login, plans, payment) demo',
    millBody: '3D pictures made for this site. The 4, 12 and 40 rods in the plans are drawn to one scale.',
    source: 'Original',
    noAuthor: 'No author named at the source',
    changes: 'Cropped, color-matched, resized and converted to WebP.',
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
        <li>
          {thumb('photos/chat/end-200.webp')}
          <span className="credits-body">
            <strong>{t.chat}</strong>
            <span>{t.chatBody}</span>
          </span>
        </li>
        <li>
          {thumb('photos/mill/loft.webp')}
          <span className="credits-body">
            <strong>{t.mill}</strong>
            <span>{t.millBody}</span>
          </span>
        </li>
        <li>
          {thumb('photos/bench/bench.webp')}
          <span className="credits-body">
            <strong>{t.bench}</strong>
            <span>{t.benchBody}</span>
          </span>
        </li>
        <li>
          {thumb('photos/seats/nine.webp')}
          <span className="credits-body">
            <strong>{t.seats}</strong>
            <span>{t.seatsBody}</span>
          </span>
        </li>
        <li>
          {thumb('photos/table/02.webp')}
          <span className="credits-body">
            <strong>{t.table}</strong>
            <span>{t.tableBody}</span>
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
