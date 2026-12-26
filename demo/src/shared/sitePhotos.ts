/// <reference types="vite/client" />
import type { Lang } from '../i18n'
/* 소비자용 웹 화면(홈·상세·별실 예약·예약 완료·정기배송)이 쓰는 사진의 단일 출처.
 * 파일은 demo/public/photos/site/{id}.webp — 첫 화면 큰 사진 200KB, 나머지 90KB, 모두 합쳐 1.6MB 이하.
 * 앱 데모의 음식 사진(dishes.ts)과 따로 둔다. 저쪽은 4:3 하나로 작게 쓰고, 이쪽은 폭 전체로 크게 쓴다.
 * 한 요리는 큰 파일 하나로 여러 자리를 덮고, 자리마다 어디를 보여 줄지는 SITE_SPOTS의 초점이 정한다.
 * 출처 페이지(#/credits)가 SITE_CREDITS를 그대로 보여 준다 — 사진을 바꾸거나 더하면 출처도 함께 고친다. */

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
const BY2 = 'https://creativecommons.org/licenses/by/2.0/'
const BY2_KR = 'https://creativecommons.org/licenses/by/2.0/kr/'
const BY4 = 'https://creativecommons.org/licenses/by/4.0/'
const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(' ', '_'))}`
const pxhere = (id: number) => `https://pxhere.com/en/photo/${id}`

/** 받아서 손본 사진 하나의 출처 — 같은 원본에서 자른 파일은 이 한 줄을 함께 쓴다 */
type StockCredit = {
  kind: 'stock'
  name: string
  nameEn: string
  /** 원본 쪽에 적힌 제목이나 파일 이름 */
  title: string
  /** 원본 쪽에 작가 이름이 없으면 비운다(CC0만) */
  author?: string
  license: 'CC0' | 'CC BY 2.0' | 'CC BY 2.0 KR' | 'CC BY 4.0'
  licenseUrl: string
  source: string
}
/** 직접 만든 3D 그림의 출처 — 그림은 우리 것이고 재질·소품만 받아 썼다 */
type RenderCredit = {
  kind: 'render'
  name: string
  nameEn: string
  assets: { title: string; author: string; source: string }[]
}
export type SiteCredit = StockCredit | RenderCredit

const stock = (credit: Omit<StockCredit, 'kind'>): SiteCredit => ({ kind: 'stock', ...credit })
const render = (credit: Omit<RenderCredit, 'kind'>): SiteCredit => ({ kind: 'render', ...credit })
const haven = ({ slug, title, author }: { slug: string; title: string; author: string }) => ({ title, author, source: `https://polyhaven.com/a/${slug}` })

export const SITE_CREDITS = {
  janchi: stock({ name: '잔치국수', nameEn: 'Feast noodles', title: 'PxHere 1078089', author: 'JeongHO Suh (daecheonnet)', license: 'CC0', licenseUrl: CC0, source: pxhere(1078089) }),
  bibim: stock({ name: '비빔국수', nameEn: 'Spicy mixed noodles', title: 'PxHere 1078088', author: 'JeongHO Suh (daecheonnet)', license: 'CC0', licenseUrl: CC0, source: pxhere(1078088) }),
  kal: stock({ name: '닭칼국수', nameEn: 'Chicken knife-cut noodles', title: 'Korean.noodle-Kalguksu-01.jpg', author: 'jslander', license: 'CC BY 2.0', licenseUrl: BY2, source: commons('Korean.noodle-Kalguksu-01.jpg') }),
  haemul: stock({ name: '해물칼국수', nameEn: 'Seafood knife-cut noodles', title: 'Kal-guksu 4.jpg', author: 'insatiablemunch', license: 'CC BY 2.0', licenseUrl: BY2, source: commons('Kal-guksu 4.jpg') }),
  bajirak: stock({ name: '바지락칼국수', nameEn: 'Clam knife-cut noodles', title: 'PxHere 1078092', author: 'JeongHO Suh (daecheonnet)', license: 'CC0', licenseUrl: CC0, source: pxhere(1078092) }),
  mandu: stock({ name: '손만두', nameEn: 'Handmade dumplings', title: 'Jjin-mandu 3.jpg', author: 'Chloe Lim', license: 'CC BY 2.0', licenseUrl: BY2, source: commons('Jjin-mandu 3.jpg') }),
  gamja: stock({ name: '감자전', nameEn: 'Potato pancakes', title: '원주행복한집밥 감자전 IMG 0699.jpg', author: 'Choikwangmo9', license: 'CC0', licenseUrl: CC0, source: commons('원주행복한집밥 감자전 IMG 0699.jpg') }),
  dongchi: stock({ name: '냉국수', nameEn: 'Chilled broth noodles', title: 'PxHere 1615741', license: 'CC0', licenseUrl: CC0, source: pxhere(1615741) }),
  kimchi: stock({ name: '김치전', nameEn: 'Kimchi pancake', title: 'PxHere 1040357', license: 'CC0', licenseUrl: CC0, source: pxhere(1040357) }),
  nests: stock({ name: '칼국수 생면', nameEn: 'Fresh noodle nests', title: 'PxHere 778944', license: 'CC0', licenseUrl: CC0, source: pxhere(778944) }),
  bowl: stock({ name: '따로 담은 면과 육수', nameEn: 'Noodles and broth served apart', title: 'PxHere 737996', license: 'CC0', licenseUrl: CC0, source: pxhere(737996) }),
  cut: stock({ name: '칼국수 반죽 썰기', nameEn: 'Cutting the noodle dough', title: 'Kal-guksu 3.jpg', author: '백만볼투', license: 'CC BY 4.0', licenseUrl: BY4, source: commons('Kal-guksu 3.jpg') }),
  broth: stock({ name: '육수 재료', nameEn: 'Broth ingredients', title: 'Broth ingredients.jpg', author: '굿바이 조미료', license: 'CC BY 2.0 KR', licenseUrl: BY2_KR, source: commons('Broth ingredients.jpg') }),
  dough: stock({ name: '국수 반죽', nameEn: 'Noodle dough', title: 'Homemade Bread Dough (Negative Space)', author: 'Matt Bango', license: 'CC0', licenseUrl: CC0, source: 'https://negativespace.co/homemade-bread-dough/' }),
  rooms: render({
    name: '별실(창가방·안쪽방·다락방)',
    nameEn: 'Private rooms (Window, Inner and Attic)',
    assets: [
      haven({ slug: 'oak_veneer_01', title: 'Oak Veneer 01', author: 'Jenelle van Heerden' }),
      haven({ slug: 'laminate_floor_02', title: 'Laminate Floor 02', author: 'Dario Barresi, Charlotte Baglioni' }),
      haven({ slug: 'painted_plaster_wall', title: 'Painted Plaster Wall', author: 'Amal Kumar' }),
      haven({ slug: 'rough_linen', title: 'Rough Linen', author: 'colormass, Rico Cilliers' }),
      haven({ slug: 'painted_brick', title: 'Painted Brick', author: 'Amal Kumar' }),
      haven({ slug: 'ceramic_vase_04', title: 'Ceramic Vase 04', author: 'James Ray Cock' }),
      haven({ slug: 'potted_plant_01', title: 'Potted Plant 01', author: 'Rico Cilliers' }),
      haven({ slug: 'potted_plant_02', title: 'Potted Plant 02', author: 'Rico Cilliers' }),
      haven({ slug: 'suburban_garden', title: 'Suburban Garden', author: 'Dimitrios Savva, Jarod Guest' }),
      haven({ slug: 'overcast_industrial_courtyard', title: 'Overcast Industrial Courtyard', author: 'Grzegorz Wronkowski' }),
    ],
  }),
} satisfies Record<string, SiteCredit>

export type SiteCreditId = keyof typeof SITE_CREDITS

/** width·height는 저장한 파일의 크기다(img의 자리 잡기용). alt는 한국어, altEn은 영어 화면용 */
type SitePhoto = { width: number; height: number; alt: string; altEn: string; credit: SiteCreditId }

const photo = ({ size, alt, altEn, credit }: { size: [number, number]; alt: string; altEn: string; credit: SiteCreditId }): SitePhoto => ({
  width: size[0],
  height: size[1],
  alt,
  altEn,
  credit,
})

export const SITE_PHOTOS = {
  'janchi-hero': photo({ size: [2400, 1308], alt: '달걀지단과 실고추, 김을 올린 잔치국수', altEn: 'Feast noodles topped with egg ribbons, chili threads and seaweed', credit: 'janchi' }),
  'janchi-hero-phone': photo({ size: [1080, 1108], alt: '달걀지단과 실고추, 김을 올린 잔치국수', altEn: 'Feast noodles topped with egg ribbons, chili threads and seaweed', credit: 'janchi' }),
  janchi: photo({ size: [1360, 1042], alt: '맑은 국물에 달걀지단과 김, 파를 올린 잔치국수', altEn: 'Feast noodles in clear broth with egg ribbons, seaweed and scallion', credit: 'janchi' }),
  bibim: photo({ size: [1440, 1067], alt: '양념에 비빈 가는 면에 오이와 깨를 올린 비빔국수', altEn: 'Thin noodles tossed in chili sauce, topped with cucumber and sesame', credit: 'bibim' }),
  kal: photo({ size: [1480, 990], alt: '김가루와 쪽파를 올린 닭칼국수', altEn: 'Chicken knife-cut noodles topped with seaweed flakes and scallion', credit: 'kal' }),
  'kal-phone': photo({ size: [1100, 960], alt: '김가루와 쪽파를 올린 닭칼국수', altEn: 'Chicken knife-cut noodles topped with seaweed flakes and scallion', credit: 'kal' }),
  haemul: photo({ size: [660, 528], alt: '젓가락으로 면을 들어 올린 해물칼국수', altEn: 'Chopsticks lifting noodles from a bowl of seafood knife-cut noodles', credit: 'haemul' }),
  'haemul-hero': photo({ size: [1728, 1134], alt: '쇠젓가락으로 넓적한 면을 들어 올린 칼국수', altEn: 'Steel chopsticks lifting wide knife-cut noodles out of the broth', credit: 'haemul' }),
  'haemul-hero-phone': photo({ size: [1040, 1136], alt: '쇠젓가락으로 넓적한 면을 들어 올린 칼국수', altEn: 'Steel chopsticks lifting wide knife-cut noodles out of the broth', credit: 'haemul' }),
  bajirak: photo({ size: [1080, 720], alt: '김치와 함께 나온 바지락칼국수', altEn: 'Clam knife-cut noodles served with kimchi', credit: 'bajirak' }),
  mandu: photo({ size: [660, 528], alt: '나무 도마에 놓인 손만두', altEn: 'Handmade dumplings on a wooden board', credit: 'mandu' }),
  gamja: photo({ size: [640, 512], alt: '흰 접시에 겹쳐 놓은 감자전 세 장', altEn: 'Three potato pancakes on a white plate', credit: 'gamja' }),
  dongchi: photo({ size: [660, 528], alt: '스테인리스 그릇에 담아 고춧가루를 올린 냉국수', altEn: 'Chilled broth noodles with chili flakes in a steel bowl', credit: 'dongchi' }),
  kimchi: photo({ size: [660, 528], alt: '바삭하게 부친 김치전', altEn: 'Crisp kimchi pancake', credit: 'kimchi' }),
  nests: photo({ size: [1280, 915], alt: '한 덩이씩 말아 둔 칼국수 생면', altEn: 'Fresh knife-cut noodles rolled into nests', credit: 'nests' }),
  dough: photo({ size: [2000, 1067], alt: '밀가루를 뿌린 작업대 위로 두 손에 받쳐 든 국수 반죽', altEn: 'Two hands holding noodle dough over a floured worktop', credit: 'dough' }),
  cut: photo({ size: [708, 531], alt: '반죽을 칼로 써는 모습', altEn: 'Dough being cut into noodles with a knife', credit: 'cut' }),
  broth: photo({ size: [640, 480], alt: '육수에 넣는 멸치와 다시마, 황태', altEn: 'Dried anchovies, kelp and pollock for the broth', credit: 'broth' }),
  bowl: photo({ size: [1560, 936], alt: '나무 식탁에 놓인 칼국수 면과 따로 담은 육수', altEn: 'Knife-cut noodles and a separate bowl of broth on a wooden table', credit: 'bowl' }),
  'window-a': photo({ size: [1520, 950], alt: '창가에 긴 의자와 나무 식탁이 놓인 창가방', altEn: 'The Window Room with a bench and a wooden table by the window', credit: 'rooms' }),
  'window-b': photo({ size: [960, 600], alt: '방 안쪽에서 본 창가방 식탁과 창', altEn: 'The Window Room table and window seen from inside the room', credit: 'rooms' }),
  'window-c': photo({ size: [1200, 750], alt: '수저와 주전자를 차린 창가방 식탁', altEn: 'The Window Room table set with chopsticks, spoons and a kettle', credit: 'rooms' }),
  'window-d': photo({ size: [960, 600], alt: '창틀에 놓인 흰 병과 창밖 담장', altEn: 'A white vase on the windowsill and the garden wall outside', credit: 'rooms' }),
  'inner-a': photo({ size: [1520, 950], alt: '한지 창 옆에 긴 식탁이 놓인 안쪽방', altEn: 'The Inner Room with a long table beside a paper-screen window', credit: 'rooms' }),
  'inner-b': photo({ size: [960, 600], alt: '식탁 끝에서 본 안쪽방', altEn: 'The Inner Room seen from the end of the table', credit: 'rooms' }),
  'inner-c': photo({ size: [960, 600], alt: '수저와 주전자를 차린 안쪽방 식탁', altEn: 'The Inner Room table set with chopsticks, spoons and kettles', credit: 'rooms' }),
  'inner-d': photo({ size: [960, 600], alt: '한지 창 옆 긴 의자 자리', altEn: 'The bench seat beside the paper-screen window', credit: 'rooms' }),
  'attic-a': photo({ size: [1520, 950], alt: '나무 들보 아래 긴 식탁이 놓인 다락방', altEn: 'The Attic Room with a long table under wooden beams', credit: 'rooms' }),
  'attic-b': photo({ size: [960, 600], alt: '창 쪽에서 본 다락방', altEn: 'The Attic Room seen from the window', credit: 'rooms' }),
  'attic-c': photo({ size: [960, 600], alt: '수저와 주전자를 차린 다락방 식탁', altEn: 'The Attic Room table set with chopsticks, spoons and kettles', credit: 'rooms' }),
  'attic-d': photo({ size: [960, 600], alt: '다락방 끝의 창', altEn: 'The window at the far end of the Attic Room', credit: 'rooms' }),
} satisfies Record<string, SitePhoto>

export type SitePhotoId = keyof typeof SITE_PHOTOS

/** 화면의 한 자리 — focus는 그 자리의 object-position이다. 폰에서 파일이나 초점이 다르면 phone*에 적는다 */
type SiteSpot = { photo: SitePhotoId; focus: string; phonePhoto?: SitePhotoId; phoneFocus?: string }

const spot = ({ photo: id, focus = '50% 50%', ...phone }: { photo: SitePhotoId; focus?: string; phonePhoto?: SitePhotoId; phoneFocus?: string }): SiteSpot => ({
  photo: id,
  focus,
  ...phone,
})

/** 같은 파일을 자리마다 다르게 잘라 쓴다. 틀의 비율은 화면이 정하고, 그 틀 안에서 무엇이 보일지를 여기서 맞춘다 */
export const SITE_SPOTS = {
  // 홈 — 첫 화면(이 폭만 큰 파일), 메뉴 격자, 정기배송 반반 구역, 매장 구역
  homeHero: spot({ photo: 'janchi-hero', focus: '50% 42%', phonePhoto: 'janchi-hero-phone', phoneFocus: '50% 40%' }),
  menuKal: spot({ photo: 'kal', focus: '62% 50%' }),
  menuBajirak: spot({ photo: 'bajirak' }),
  menuBibim: spot({ photo: 'bibim', focus: '75% 50%' }),
  menuJanchi: spot({ photo: 'janchi', focus: '27% 50%' }),
  menuMandu: spot({ photo: 'mandu' }),
  menuGamja: spot({ photo: 'gamja' }),
  menuDongchi: spot({ photo: 'dongchi' }),
  menuKimchi: spot({ photo: 'kimchi' }),
  menuHaemul: spot({ photo: 'haemul' }),
  homeNoodles: spot({ photo: 'nests' }),
  homeRoom: spot({ photo: 'window-a' }),
  // 상세 — 사진 묶음 셋과 포장 안내
  dishMain: spot({ photo: 'kal', phonePhoto: 'kal-phone' }),
  dishCut: spot({ photo: 'cut' }),
  dishBroth: spot({ photo: 'broth' }),
  dishTakeout: spot({ photo: 'bowl', focus: '50% 100%' }),
  // 정기배송 — 첫 화면, 국수 셋, 구성표, 띠, 신청 칸의 큰 사진(세로 2:3)과 고르는 작은 사진
  subscribeHero: spot({ photo: 'haemul-hero', focus: '58% 50%', phonePhoto: 'haemul-hero-phone', phoneFocus: '50% 50%' }),
  weeklyBibim: spot({ photo: 'bibim', focus: '0% 50%', phoneFocus: '70% 50%' }),
  weeklyJanchi: spot({ photo: 'janchi', focus: '50% 35%', phoneFocus: '25% 50%' }),
  weeklyKal: spot({ photo: 'kal', phoneFocus: '45% 50%' }),
  boxNoodles: spot({ photo: 'nests', focus: '100% 50%' }),
  doughBand: spot({ photo: 'dough', focus: '50% 0%', phoneFocus: '77% 50%' }),
  pickJanchi: spot({ photo: 'janchi', focus: '30% 50%', phonePhoto: 'janchi-hero-phone', phoneFocus: '50% 45%' }),
  pickBibim: spot({ photo: 'bibim', focus: '46% 50%' }),
  pickKal: spot({ photo: 'kal', focus: '44% 50%', phonePhoto: 'kal-phone', phoneFocus: '50% 50%' }),
  thumbJanchi: spot({ photo: 'janchi', focus: '50% 40%' }),
  thumbBibim: spot({ photo: 'bibim' }),
  thumbKal: spot({ photo: 'kal' }),
  // 별실 예약 — 방마다 큰 사진 하나, 작은 사진 둘, 모두 보기에서만 나오는 둘. 바지락칼국수는 세 방이 함께 쓴다
  windowA: spot({ photo: 'window-a', focus: '42% 50%' }),
  windowB: spot({ photo: 'window-b', focus: '46% 50%' }),
  windowC: spot({ photo: 'window-c', focus: '60% 50%' }),
  windowD: spot({ photo: 'window-d' }),
  innerA: spot({ photo: 'inner-a', focus: '50% 60%' }),
  innerB: spot({ photo: 'inner-b', focus: '50% 60%' }),
  innerC: spot({ photo: 'inner-c' }),
  innerD: spot({ photo: 'inner-d', focus: '50% 60%' }),
  atticA: spot({ photo: 'attic-a', focus: '50% 70%' }),
  atticB: spot({ photo: 'attic-b', focus: '50% 70%' }),
  atticC: spot({ photo: 'attic-c' }),
  atticD: spot({ photo: 'attic-d', focus: '50% 60%' }),
  roomMeal: spot({ photo: 'bajirak', focus: '50% 55%' }),
  roomMenu: spot({ photo: 'bowl', focus: '0% 50%' }),
  // 예약 완료 — 예약한 방의 차린 식탁
  bookedWindow: spot({ photo: 'window-c', focus: '62% 50%' }),
  bookedInner: spot({ photo: 'inner-c' }),
  bookedAttic: spot({ photo: 'attic-c' }),
} satisfies Record<string, SiteSpot>

export type SiteSpotId = keyof typeof SITE_SPOTS

/** 배포 경로(VITE_BASE)를 따라가는 사진 주소 — public/ 아래 파일은 base 뒤에 붙는다 */
export const sitePhotoSrc = (id: SitePhotoId) => `${import.meta.env.BASE_URL}photos/site/${id}.webp`

/** 고른 언어의 대체 글 — 이름이 바로 옆에 있는 메뉴 칸은 이것 대신 빈 alt를 쓴다 */
export const sitePhotoAlt = ({ id, lang }: { id: SitePhotoId; lang: Lang }) => (lang === 'en' ? SITE_PHOTOS[id].altEn : SITE_PHOTOS[id].alt)

/** 이 출처에서 나온 사진들 — 출처 페이지가 첫 사진을 견본으로 쓴다 */
export const siteCreditPhotos = (credit: SiteCreditId) => (Object.keys(SITE_PHOTOS) as SitePhotoId[]).filter((id) => SITE_PHOTOS[id].credit === credit)
