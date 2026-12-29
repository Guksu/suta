/// <reference types="vite/client" />
import type { Lang } from '../i18n'
/* 소비자용 웹 화면(홈·상세·별실 예약·예약 완료·정기배송)이 쓰는 사진의 단일 출처.
 * 파일은 demo/public/photos/site/{id}.webp — 첫 화면 큰 사진 200KB, 나머지 90KB, 모두 합쳐 2MB 이하(소프트웨어 소개의 다섯 장 포함).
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
  lift: stock({ name: '들어 올린 면', nameEn: 'Lifted noodles', title: 'PxHere 1539307', license: 'CC0', licenseUrl: CC0, source: pxhere(1539307) }),
  bibim: stock({ name: '비빔국수', nameEn: 'Spicy mixed noodles', title: 'PxHere 1078088', author: 'JeongHO Suh (daecheonnet)', license: 'CC0', licenseUrl: CC0, source: pxhere(1078088) }),
  kal: stock({ name: '닭칼국수', nameEn: 'Chicken knife-cut noodles', title: 'Korean.noodle-Kalguksu-01.jpg', author: 'jslander', license: 'CC BY 2.0', licenseUrl: BY2, source: commons('Korean.noodle-Kalguksu-01.jpg') }),
  haemul: stock({ name: '해물칼국수', nameEn: 'Seafood knife-cut noodles', title: 'Kal-guksu 4.jpg', author: 'insatiablemunch', license: 'CC BY 2.0', licenseUrl: BY2, source: commons('Kal-guksu 4.jpg') }),
  bajirak: stock({ name: '바지락칼국수', nameEn: 'Clam knife-cut noodles', title: 'PxHere 1078092', author: 'JeongHO Suh (daecheonnet)', license: 'CC0', licenseUrl: CC0, source: pxhere(1078092) }),
  mandu: stock({ name: '손만두', nameEn: 'Handmade dumplings', title: 'Jjin-mandu 3.jpg', author: 'Chloe Lim', license: 'CC BY 2.0', licenseUrl: BY2, source: commons('Jjin-mandu 3.jpg') }),
  gamja: stock({ name: '감자전', nameEn: 'Potato pancakes', title: '원주행복한집밥 감자전 IMG 0699.jpg', author: 'Choikwangmo9', license: 'CC0', licenseUrl: CC0, source: commons('원주행복한집밥 감자전 IMG 0699.jpg') }),
  dongchi: stock({ name: '냉국수', nameEn: 'Chilled broth noodles', title: 'PxHere 1615741', license: 'CC0', licenseUrl: CC0, source: pxhere(1615741) }),
  kimchi: stock({ name: '김치전', nameEn: 'Kimchi pancake', title: 'PxHere 1040357', license: 'CC0', licenseUrl: CC0, source: pxhere(1040357) }),
  nests: stock({ name: '칼국수 생면', nameEn: 'Fresh noodle nests', title: 'PxHere 778944', license: 'CC0', licenseUrl: CC0, source: pxhere(778944) }),
  pull: stock({ name: '면 뽑는 손', nameEn: 'Pulling fresh noodles', title: 'PxHere 116292', license: 'CC0', licenseUrl: CC0, source: pxhere(116292) }),
  steam: stock({ name: '김 오르는 냄비', nameEn: 'Steaming pot', title: 'PxHere 87', license: 'CC0', licenseUrl: CC0, source: pxhere(87) }),
  bowl: stock({ name: '따로 담은 면과 육수', nameEn: 'Noodles and broth served apart', title: 'PxHere 737996', license: 'CC0', licenseUrl: CC0, source: pxhere(737996) }),
  cut: stock({ name: '칼국수 반죽 썰기', nameEn: 'Cutting the noodle dough', title: 'Kal-guksu 3.jpg', author: '백만볼투', license: 'CC BY 4.0', licenseUrl: BY4, source: commons('Kal-guksu 3.jpg') }),
  broth: stock({ name: '육수 재료', nameEn: 'Broth ingredients', title: 'Broth ingredients.jpg', author: '굿바이 조미료', license: 'CC BY 2.0 KR', licenseUrl: BY2_KR, source: commons('Broth ingredients.jpg') }),
  knead: stock({ name: '반죽하는 손', nameEn: 'Kneading the dough', title: 'PxHere 1364439', license: 'CC0', licenseUrl: CC0, source: pxhere(1364439) }),
  cook: stock({ name: '불 위의 냄비', nameEn: 'Pot on the stove', title: 'PxHere 917756', license: 'CC0', licenseUrl: CC0, source: pxhere(917756) }),
  cat: stock({ name: '줄무늬 고양이', nameEn: 'Tabby cat', title: 'PxHere 1374224', author: 'CC0-Photographers', license: 'CC0', licenseUrl: CC0, source: pxhere(1374224) }),
  // 라벨의 글자는 Pretendard와 가게 이름 글꼴이다
  box: render({
    name: '정기배송 상자와 생면 봉지',
    nameEn: 'Delivery box and noodle packs',
    assets: [
      haven({ slug: 'grey_plaster', title: 'Grey Plaster', author: 'Rob Tuytel' }),
      haven({ slug: 'painted_plaster_wall', title: 'Painted Plaster Wall', author: 'Amal Kumar' }),
    ],
  }),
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
  // 소프트웨어 소개(LandingScreen) — 단가 구역의 채소 셋, 명세서를 물린 집게, 영수증을 올린 조리대
  landScallion: stock({ name: '대파', nameEn: 'Scallions', title: 'PxHere 1078866', author: 'CC0-Photographers', license: 'CC0', licenseUrl: CC0, source: pxhere(1078866) }),
  landZucchini: stock({ name: '주키니', nameEn: 'Zucchini', title: 'PxHere 772107', author: 'CC0-Photographers', license: 'CC0', licenseUrl: CC0, source: pxhere(772107) }),
  landOnion: stock({ name: '양파', nameEn: 'Onions', title: 'PxHere 623194', author: 'CC0-Photographers', license: 'CC0', licenseUrl: CC0, source: pxhere(623194) }),
  // 배경을 지우고 빨간 집게를 검게 바꿨다
  landClip: stock({ name: '집게', nameEn: 'Bulldog clip', title: 'PxHere 1159707', author: 'CC0-Photographers', license: 'CC0', licenseUrl: CC0, source: pxhere(1159707) }),
  landCounter: render({
    name: '스테인리스 조리대',
    nameEn: 'Stainless steel counter',
    assets: [
      { title: 'Metal010', author: 'ambientCG', source: 'https://ambientcg.com/view?id=Metal010' },
      haven({ slug: 'yellow_onion', title: 'Yellow Onion', author: 'Kuutti Siitonen' }),
      haven({ slug: 'storeroom', title: 'Storeroom', author: 'Greg Zaal' }),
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
  // 배경을 딴 투명 사진 — 첫 화면에서 글자의 앞과 뒤로 한 번씩 선다
  lift: photo({ size: [1920, 1159], alt: '검은 젓가락으로 가는 면을 들어 올린 국수 그릇', altEn: 'Black chopsticks lifting thin noodles out of a bowl', credit: 'lift' }),
  janchi: photo({ size: [1200, 919], alt: '맑은 국물에 달걀지단과 김, 파를 올린 잔치국수', altEn: 'Feast noodles in clear broth with egg ribbons, seaweed and scallion', credit: 'janchi' }),
  bibim: photo({ size: [760, 563], alt: '양념에 비빈 가는 면에 오이와 깨를 올린 비빔국수', altEn: 'Thin noodles tossed in chili sauce, topped with cucumber and sesame', credit: 'bibim' }),
  kal: photo({ size: [1400, 936], alt: '김가루와 쪽파를 올린 닭칼국수', altEn: 'Chicken knife-cut noodles topped with seaweed flakes and scallion', credit: 'kal' }),
  'kal-phone': photo({ size: [900, 785], alt: '김가루와 쪽파를 올린 닭칼국수', altEn: 'Chicken knife-cut noodles topped with seaweed flakes and scallion', credit: 'kal' }),
  haemul: photo({ size: [660, 528], alt: '젓가락으로 면을 들어 올린 해물칼국수', altEn: 'Chopsticks lifting noodles from a bowl of seafood knife-cut noodles', credit: 'haemul' }),
  bajirak: photo({ size: [1080, 720], alt: '김치와 함께 나온 바지락칼국수', altEn: 'Clam knife-cut noodles served with kimchi', credit: 'bajirak' }),
  mandu: photo({ size: [1100, 880], alt: '나무 도마에 놓인 손만두', altEn: 'Handmade dumplings on a wooden board', credit: 'mandu' }),
  gamja: photo({ size: [480, 384], alt: '흰 접시에 겹쳐 놓은 감자전 세 장', altEn: 'Three potato pancakes on a white plate', credit: 'gamja' }),
  dongchi: photo({ size: [660, 528], alt: '스테인리스 그릇에 담아 고춧가루를 올린 냉국수', altEn: 'Chilled broth noodles with chili flakes in a steel bowl', credit: 'dongchi' }),
  kimchi: photo({ size: [660, 528], alt: '바삭하게 부친 김치전', altEn: 'Crisp kimchi pancake', credit: 'kimchi' }),
  nests: photo({ size: [1700, 956], alt: '한 덩이씩 말아 둔 칼국수 생면', altEn: 'Fresh knife-cut noodles rolled into nests', credit: 'nests' }),
  // 냄비와 김만 남기고 나머지를 첫 화면의 색으로 눌렀다 — 닫는 장면이 바닥글까지 한 면으로 이어진다
  steam: photo({ size: [1920, 1080], alt: '김이 오르는 냄비', altEn: 'A pot with steam rising from it', credit: 'steam' }),
  'steam-phone': photo({ size: [780, 1400], alt: '김이 오르는 냄비', altEn: 'A pot with steam rising from it', credit: 'steam' }),
  pull: photo({ size: [2000, 1333], alt: '밀가루 묻은 손으로 제면기에서 나온 생면을 받아 드는 모습', altEn: 'A floured hand lifting fresh noodles as they come off the cutter', credit: 'pull' }),
  'pull-phone': photo({ size: [900, 1286], alt: '밀가루 묻은 손에 걸린 생면', altEn: 'Fresh noodles draped over a floured hand', credit: 'pull' }),
  knead: photo({ size: [1840, 1035], alt: '어두운 작업대에서 밀가루를 뿌리고 반죽을 치대는 요리사의 손', altEn: 'A cook’s hands kneading dough on a dark, floured worktop', credit: 'knead' }),
  'knead-phone': photo({ size: [900, 1047], alt: '밀가루를 뿌린 작업대에서 반죽을 치대는 손', altEn: 'Hands kneading dough on a floured worktop', credit: 'knead' }),
  cook: photo({ size: [1840, 1035], alt: '어두운 부엌에서 김이 오르는 냄비', altEn: 'A pot steaming in a dark kitchen', credit: 'cook' }),
  'cook-phone': photo({ size: [780, 600], alt: '어두운 부엌에서 김이 오르는 냄비', altEn: 'A pot steaming in a dark kitchen', credit: 'cook' }),
  box: photo({ size: [1200, 1200], alt: '3:00이라고 적힌 생면 봉지와 육수, 고명이 담긴 흰 상자', altEn: 'A white box holding noodle packs marked 3:00, broth and toppings', credit: 'box' }),
  'box-door': photo({ size: [1016, 1148], alt: '문 앞에 놓인 흰 정기배송 상자', altEn: 'A white delivery box on the doorstep', credit: 'box' }),
  'pack-janchi': photo({ size: [780, 1108], alt: '3:00이라고 크게 적힌 잔치국수 생면 봉지', altEn: 'A pack of fresh feast noodles marked 3:00', credit: 'box' }),
  'pack-bibim': photo({ size: [780, 1108], alt: '3:00이라고 크게 적힌 비빔국수 생면 봉지', altEn: 'A pack of fresh spicy noodles marked 3:00', credit: 'box' }),
  'pack-kal': photo({ size: [780, 1108], alt: '6:00이라고 크게 적힌 칼국수 생면 봉지', altEn: 'A pack of fresh knife-cut noodles marked 6:00', credit: 'box' }),
  cut: photo({ size: [708, 531], alt: '반죽을 칼로 써는 모습', altEn: 'Dough being cut into noodles with a knife', credit: 'cut' }),
  broth: photo({ size: [900, 676], alt: '육수에 넣는 멸치와 다시마, 황태', altEn: 'Dried anchovies, kelp and pollock for the broth', credit: 'broth' }),
  cat: photo({ size: [800, 600], alt: '옆을 보고 앉은 줄무늬 고양이', altEn: 'A tabby cat sitting and looking to the side', credit: 'cat' }),
  table: photo({ size: [1680, 1120], alt: '나무 식탁에 놓인 칼국수 면과 따로 담은 육수', altEn: 'Knife-cut noodles and a separate bowl of broth on a wooden table', credit: 'bowl' }),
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
  'land-scallion': photo({ size: [1160, 702], alt: '단으로 묶어 쌓아 둔 대파', altEn: 'Bunches of scallions stacked together', credit: 'landScallion' }),
  'land-zucchini': photo({ size: [1000, 666], alt: '나란히 쌓인 주키니', altEn: 'Zucchini piled side by side', credit: 'landZucchini' }),
  'land-onion': photo({ size: [1160, 773], alt: '껍질째 쌓인 양파', altEn: 'A heap of onions in their skins', credit: 'landOnion' }),
  'land-clip': photo({ size: [440, 507], alt: '검은 집게', altEn: 'A black bulldog clip', credit: 'landClip' }),
  'land-counter': photo({ size: [2000, 933], alt: '스테인리스 조리대', altEn: 'A stainless steel counter', credit: 'landCounter' }),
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
  // 홈 — 첫 화면(투명 사진), 삶는 시간의 높이만큼 세운 사진 셋(board*), 작은 사진(menu*), 정기배송 띠, 닫는 장면
  homeHero: spot({ photo: 'lift' }),
  boardJanchi: spot({ photo: 'janchi', focus: '46% 34%' }),
  boardKal: spot({ photo: 'kal', focus: '56% 50%' }),
  boardMandu: spot({ photo: 'mandu', focus: '50% 50%' }),
  menuKal: spot({ photo: 'kal', focus: '62% 50%' }),
  menuBajirak: spot({ photo: 'bajirak' }),
  menuBibim: spot({ photo: 'bibim', focus: '75% 50%' }),
  menuJanchi: spot({ photo: 'janchi', focus: '27% 50%' }),
  menuMandu: spot({ photo: 'mandu' }),
  menuGamja: spot({ photo: 'gamja' }),
  menuDongchi: spot({ photo: 'dongchi' }),
  menuKimchi: spot({ photo: 'kimchi' }),
  menuHaemul: spot({ photo: 'haemul' }),
  homeKnead: spot({ photo: 'knead', focus: '40% 40%', phonePhoto: 'knead-phone', phoneFocus: '50% 40%' }),
  homeNoodles: spot({ photo: 'nests' }),
  homeClosing: spot({ photo: 'steam', focus: '0% 100%', phonePhoto: 'steam-phone', phoneFocus: '50% 100%' }),
  // 상세 — 사진 묶음 셋과 포장 안내
  dishMain: spot({ photo: 'kal', phonePhoto: 'kal-phone' }),
  dishCut: spot({ photo: 'cut' }),
  dishBroth: spot({ photo: 'broth' }),
  dishTakeout: spot({ photo: 'table', focus: '100% 78%' }),
  // 정기배송 — 첫 화면, 상자에 담기는 셋, 삶는 법, 요일을 고르는 구역, 신청 칸의 봉지(세로 2:3, 고른 국수마다 하나)와 고르는 작은 사진, 닫는 장면
  subscribeHero: spot({ photo: 'pull', focus: '50% 60%', phonePhoto: 'pull-phone', phoneFocus: '60% 0%' }),
  boxNoodles: spot({ photo: 'box', phoneFocus: '50% 0%' }),
  boxBroth: spot({ photo: 'broth' }),
  boxTopping: spot({ photo: 'janchi', focus: '34% 50%' }),
  cookPot: spot({ photo: 'cook', focus: '60% 50%', phonePhoto: 'cook-phone' }),
  weekDoor: spot({ photo: 'box-door', focus: '50% 46%' }),
  pickJanchi: spot({ photo: 'pack-janchi', phoneFocus: '50% 24%' }),
  pickBibim: spot({ photo: 'pack-bibim', phoneFocus: '50% 24%' }),
  pickKal: spot({ photo: 'pack-kal', phoneFocus: '50% 24%' }),
  thumbJanchi: spot({ photo: 'janchi', focus: '50% 40%' }),
  thumbBibim: spot({ photo: 'bibim' }),
  thumbKal: spot({ photo: 'kal' }),
  subscribeClosing: spot({ photo: 'table', focus: '50% 0%', phoneFocus: '60% 0%' }),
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
  roomMenu: spot({ photo: 'table', focus: '100% 60%' }),
  // 예약 완료 — 예약한 방의 차린 식탁
  bookedWindow: spot({ photo: 'window-c', focus: '62% 50%' }),
  bookedInner: spot({ photo: 'inner-c' }),
  bookedAttic: spot({ photo: 'attic-c' }),
  // 소프트웨어 소개 — 품목마다 하나, 집게와 조리대
  landDaepa: spot({ photo: 'land-scallion' }),
  landJukini: spot({ photo: 'land-zucchini' }),
  landYangpa: spot({ photo: 'land-onion' }),
  landClip: spot({ photo: 'land-clip' }),
  landCounter: spot({ photo: 'land-counter' }),
  // 앱 화면 — 수업 앱의 지금 레슨(육수 재료)과 코스 표지, 커뮤니티의 분실 글, 사장 앱의 가게
  learnNow: spot({ photo: 'broth', focus: '50% 42%' }),
  learnCourse: spot({ photo: 'cut' }),
  communityLost: spot({ photo: 'cat', focus: '50% 30%' }),
  ownerShop: spot({ photo: 'inner-a', focus: '50% 60%' }),
} satisfies Record<string, SiteSpot>

export type SiteSpotId = keyof typeof SITE_SPOTS

/** 배포 경로(VITE_BASE)를 따라가는 사진 주소 — public/ 아래 파일은 base 뒤에 붙는다 */
export const sitePhotoSrc = (id: SitePhotoId) => `${import.meta.env.BASE_URL}photos/site/${id}.webp`

/** 고른 언어의 대체 글 — 이름이 바로 옆에 있는 메뉴 칸은 이것 대신 빈 alt를 쓴다 */
export const sitePhotoAlt = ({ id, lang }: { id: SitePhotoId; lang: Lang }) => (lang === 'en' ? SITE_PHOTOS[id].altEn : SITE_PHOTOS[id].alt)

/** 이 출처에서 나온 사진들 — 출처 페이지가 첫 사진을 견본으로 쓴다 */
export const siteCreditPhotos = (credit: SiteCreditId) => (Object.keys(SITE_PHOTOS) as SitePhotoId[]).filter((id) => SITE_PHOTOS[id].credit === credit)
