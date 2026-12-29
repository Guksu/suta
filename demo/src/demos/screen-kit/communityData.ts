import { dishName, photoSrc, type DishId } from '../../shared/dishes'
import { sitePhotoAlt, sitePhotoSrc } from '../../shared/sitePhotos'

/* 커뮤니티 목록과 글 상세가 함께 쓰는 견본 — 망원동 이웃(동네 국수 이야기). 닉네임은 지어낸 것이다(실제 인물 아님).
 * 사진은 받은 글에만 있다 — 사진 없는 글은 썸네일 자리가 없다. 반응 수·사진 장수는 이 한 곳에서 목록과 상세로 간다 */

export type CategoryId = 'question' | 'food' | 'lost' | 'share' | 'news'

/** 받은 사진 — 음식 사진(shared/dishes)과 고양이 한 장(shared/sitePhotos) */
export type PostPhotoId = DishId | 'cat'

export type Post = {
  id: string
  category: CategoryId
  /** 한국어·영어 두 벌 */
  title: [string, string]
  excerpt: [string, string]
  place: [string, string]
  ago: [string, string]
  comments: number
  likes: number
  photos?: PostPhotoId[]
}

export const POSTS: Post[] = [
  { id: 'parking', category: 'question', title: ['망원시장 근처 주차 어디가 편해요?', 'Where’s easy parking near Mangwon Market?'], excerpt: ['주말에 부모님이 차로 오시는데 시장 근처에 세울 곳이 있을까요', 'My parents are driving over this weekend. Anywhere to park near the market?'], place: ['망원1동', 'Mangwon 1'], ago: ['12분 전', '12 min ago'], comments: 9, likes: 4 },
  { id: 'bike', category: 'question', title: ['자전거 펑크 때워 주는 곳 있어요?', 'Who fixes bike flats around here?'], excerpt: ['한강 나갔다가 유수지 근처에서 터졌어요. 걸어갈 만한 데면 좋겠어요', 'Got a flat by the reservoir on my way back from the river. Walking distance would be great'], place: ['망원1동', 'Mangwon 1'], ago: ['38분 전', '38 min ago'], comments: 5, likes: 2 },
  { id: 'kalguksu', category: 'food', title: ['성미산 새 칼국수집 후기', 'Review: the new knife-cut noodle place by Seongmisan'], excerpt: ['성미산 올라가는 길, 예전 세탁소 자리에 칼국수집이 생겼어요', 'A noodle shop opened where the old laundry was, on the way up Seongmisan'], place: ['망원2동', 'Mangwon 2'], ago: ['1시간 전', '1 h ago'], comments: 14, likes: 31, photos: ['kalguksu', 'geotjeori', 'mandu'] },
  { id: 'cat', category: 'lost', title: ['줄무늬 고양이 찾아요', 'Lost tabby cat'], excerpt: ['어제 저녁 8시쯤 망원한강공원 입구에서 놓쳤어요. 목걸이는 없고 ‘보리’라고 부르면 돌아봐요', 'Slipped out at 8 last night by Mangwon Hangang Park. No collar, answers to Bori'], place: ['망원2동', 'Mangwon 2'], ago: ['2시간 전', '2 h ago'], comments: 6, likes: 52, photos: ['cat'] },
  { id: 'mandu', category: 'share', title: ['손만두 20개 나눠요 (고기·김치 반반)', 'Giving away 20 handmade dumplings (pork and kimchi)'], excerpt: ['너무 많이 빚었어요. 오늘 저녁 7시 이후 망원역 2번 출구 앞', 'Made too many. After 7 pm today at Mangwon Station exit 2'], place: ['합정동', 'Hapjeong'], ago: ['3시간 전', '3 h ago'], comments: 11, likes: 8, photos: ['mandu', 'manduguk'] },
  { id: 'boots', category: 'share', title: ['아이 겨울 부츠 180 드려요', 'Free kids’ winter boots, EU 28'], excerpt: ['한 해 신어서 밑창은 멀쩡해요. 문 앞에 둘 테니 편할 때 가져가세요', 'Worn one season, soles are fine. I’ll leave them by the door'], place: ['망원2동', 'Mangwon 2'], ago: ['4시간 전', '4 h ago'], comments: 7, likes: 5 },
  { id: 'market', category: 'news', title: ['이번 주 토요일 망원유수지 플리마켓', 'Flea market at Mangwon Reservoir this Saturday'], excerpt: ['오전 11시부터 오후 4시까지, 비 오면 다음 주로 미뤄요', '11 am to 4 pm, moves to next week if it rains'], place: ['망원1동', 'Mangwon 1'], ago: ['5시간 전', '5 h ago'], comments: 3, likes: 19 },
  { id: 'janchi', category: 'food', title: ['성수동 잔치국수집 두 곳 비교해 봤어요', 'I compared two feast-noodle shops in Seongsu'], excerpt: ['멸치 육수 진한 쪽은 연무장길, 고명 푸짐한 쪽은 서울숲 근처', 'Richer anchovy broth on Yeonmujang-gil, more toppings near Seoul Forest'], place: ['성수2가', 'Seongsu 2'], ago: ['어제', 'Yesterday'], comments: 27, likes: 44, photos: ['janchi', 'myeolchi', 'broth', 'eomuk'] },
  { id: 'clinic', category: 'question', title: ['소아과 토요일 오후에 여는 곳 있나요', 'Any pediatric clinic open Saturday afternoon?'], excerpt: ['아이가 금요일 밤부터 열이 나서요. 망원동이나 합정동이면 좋겠어요', 'My kid’s had a fever since Friday night. Mangwon or Hapjeong would be best'], place: ['서교동', 'Seogyo'], ago: ['어제', 'Yesterday'], comments: 21, likes: 6 },
]

export const CATEGORY_IDS: CategoryId[] = ['question', 'food', 'lost', 'share', 'news']

/** 글 사진의 주소와 설명 — 목록과 상세가 같은 것을 쓴다 */
export const postPhoto = ({ id, lang }: { id: PostPhotoId; lang: 'ko' | 'en' }) =>
  id === 'cat' ? { src: sitePhotoSrc(id), alt: sitePhotoAlt({ id, lang }) } : { src: photoSrc(id), alt: dishName({ id, lang }) }
