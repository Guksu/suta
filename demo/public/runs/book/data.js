// 가람도서관 견본의 자료 한 벌 — 날짜는 모두 여기 적은 날에서 셈한다. 지금은 2026년 12월 9일 수요일로 고정한다.
const TODAY = '2026-12-09'
const LOAN_DAYS = 14
const EXTEND_DAYS = 7
const HOLD_DAYS = 3

const BOOKS = [
  { id: 'carpenter', title: '저녁의 목수', author: '한도윤', kind: '장편소설', borrowed: '2026-11-26', call: '813.7 한25ㅈ', shelf: '2층 종합자료실', pages: 312, publisher: '물푸레책방', year: 2024,
    about: ['낮에는 학교 급식실에서 일하고 저녁이면 버려진 의자를 고치는 정식의 한 해를 따라간다. 동네 사람들이 맡긴 의자마다 앉았던 사람의 버릇이 남아 있다.', '마지막 의자의 주인을 찾는 겨울, 정식은 오래 미뤄 둔 전화를 건다.'] },
  { id: 'garden', title: '겨울 텃밭 일지', author: '서이안', kind: '에세이', borrowed: '2026-11-24', extended: true, call: '525.1 서68ㄱ', shelf: '2층 종합자료실', pages: 228, publisher: '열두이랑', year: 2023,
    about: ['무와 시금치, 마늘과 양파. 겨울에도 자라는 것들을 돌본 백 일의 기록이다. 비닐 한 겹을 덮고 걷는 때를 날씨와 함께 적었다.'] },
  { id: 'tofu', title: '두부 한 모', author: '문정아', kind: '요리 에세이', borrowed: '2026-12-05', call: '594.5 문73ㄷ', shelf: '2층 종합자료실', pages: 184, publisher: '흰그릇', year: 2025,
    about: ['두부 한 모로 차리는 저녁 서른 가지를 이야기와 함께 엮었다. 굽고 조리고 으깨는 법이 한 장에 하나씩 나온다.'] },
  { id: 'cat', title: '고양이는 왜 상자에 들어갈까', author: '오세린', kind: '동물 이야기', borrowed: '2026-12-05', call: '499.7 오54ㄱ', shelf: '1층 어린이·가족실', pages: 256, publisher: '작은발', year: 2024,
    about: ['상자, 창가, 종이봉투. 고양이가 고르는 자리를 따라가며 몸과 마음을 설명한다. 집에서 해 볼 수 있는 관찰 스무 가지가 들어 있다.'] },
  { id: 'train', title: '마지막 완행열차', author: '배지훈', kind: '여행기', arrived: '2026-12-09', call: '816.7 배78ㅁ', shelf: '2층 안내대', pages: 272, publisher: '간이역', year: 2025,
    about: ['역마다 서는 열차를 타고 바다까지 열한 시간. 없어질 노선을 마지막으로 달린 사람들의 이야기를 받아 적었다.'] },
]

const toDate = (iso) => new Date(`${iso}T00:00:00Z`)
const addDays = (iso, days) => new Date(toDate(iso).getTime() + days * 864e5).toISOString().slice(0, 10)
const WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']
const dayOf = (iso) => `${Number(iso.slice(8))}일`
const dateOf = (iso) => `${Number(iso.slice(5, 7))}월 ${dayOf(iso)}`
const fullDate = (iso) => `${dateOf(iso)} ${WEEK[toDate(iso).getUTCDay()]}`
const stampOf = (iso) => `${iso.slice(5, 7)}.${iso.slice(8)}`

// 이번에 연장한 책 — 두 화면이 함께 본다. 저장소를 막은 창에서는 주소(?x=)로 넘긴다
const KEY = 'garam-extended'
const readExtended = () => {
  const fromUrl = (new URLSearchParams(location.search).get('x') ?? '').split(',').filter(Boolean)
  try {
    const saved = sessionStorage.getItem(KEY)
    return saved === null ? fromUrl : saved.split(',').filter(Boolean)
  } catch {
    return fromUrl
  }
}
const writeExtended = (ids) => {
  try {
    sessionStorage.setItem(KEY, ids.join(','))
  } catch {
    // 저장이 막혀도 이 화면 안에서는 그대로 쓴다
  }
}

// 책 한 권의 지금 — 언제까지인지, 연장할 수 있는지
const loanOf = ({ book, extendedNow }) => {
  if (book.arrived) return { held: true, due: addDays(book.arrived, HOLD_DAYS), canExtend: false }
  const base = addDays(book.borrowed, LOAN_DAYS)
  const extended = Boolean(book.extended) || extendedNow
  return { held: false, base, due: extended ? addDays(base, EXTEND_DAYS) : base, next: addDays(base, EXTEND_DAYS), extended, canExtend: !extended }
}
const untilOf = (due) => (due === TODAY ? '오늘까지' : due === addDays(TODAY, 1) ? '내일까지' : `${dateOf(due)}까지`)

// 누르자마자 같은 자리의 글자가 바뀌는 버튼 — 이어진 두 번째 누름이 방금 한 일을 되돌리지 않게 잠깐 받지 않는다
const oncePress = (run) => {
  let last = -Infinity
  return (event) => {
    if (event.timeStamp - last < 600) return
    last = event.timeStamp
    run()
  }
}

// 지난 기록 — 돌려준 날의 차례대로
const RECORDS = [
  { title: '처음 읽는 조수 간만', author: '남시현', returned: '2026-12-05' },
  { title: '한 칸짜리 부엌', author: '윤가을', returned: '2026-11-28' },
  { title: '소금이 오는 길', author: '채만석', returned: '2026-11-24' },
  { title: '비 오는 날의 수선집', author: '정하람', returned: '2026-11-13' },
  { title: '우리 동네 나무 도감', author: '권도현', returned: '2026-10-31' },
  { title: '새벽 네 시의 빵', author: '임서정', returned: '2026-10-23' },
  { title: '바람의 이름들', author: '노지안', returned: '2026-10-14' },
]

// 책 찾기에 나오는 다른 책 — back은 빌려 간 책이 돌아오는 날
const SHELF = [
  { title: '골목의 저녁밥', author: '문정아', call: '594.5 문73ㄱ', shelf: '2층 종합자료실' },
  { title: '봄 텃밭 일지', author: '서이안', call: '525.1 서68ㅂ', shelf: '2층 종합자료실', back: '2026-12-15' },
  { title: '의자의 역사', author: '강루미', call: '638.1 강27ㅇ', shelf: '2층 종합자료실' },
  { title: '강아지는 왜 고개를 갸웃할까', author: '오세린', call: '499.7 오54ㅂ', shelf: '1층 어린이·가족실' },
  { title: '첫 배를 타는 사람들', author: '배지훈', call: '816.7 배78ㅊ', shelf: '2층 종합자료실', back: '2026-12-18' },
]
