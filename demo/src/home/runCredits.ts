/* 첫 화면에서 여는 결과 여섯(demo/public/runs)에 실린 사진의 출처. 출처 페이지(#/credits)가 이것을 그대로 보인다.
 * 화면마다 만들 때 적은 출처 표(SOURCES.tsv)를 옮겼고, 원본마다 한 줄이다. 첫 화면의 캡처도 같은 사진을 담고 있다.
 * CC BY는 저작자·라이선스·원본·바꾼 것을 사이트에서 보이게 적어야 한다 */

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
const BY2 = 'https://creativecommons.org/licenses/by/2.0/'
const BY4 = 'https://creativecommons.org/licenses/by/4.0/'
const pxhere = (id: number) => ({ title: `PxHere ${id}`, source: `https://pxhere.com/en/photo/${id}` })
const cleveland = (id: string) => `https://clevelandart.org/art/${id}`
const skitter = (path: string) => `https://skitterphoto.com/photos/${path}`

export type RunCredit = {
  /** 결과의 폴더 이름과 그 사진 하나 — 견본으로 작게 보인다 */
  shot: string
  name: string
  nameEn: string
  title: string
  /** 원본 쪽에 작가 이름이 없으면 비운다(CC0만) */
  author?: string
  license: 'CC0' | 'CC BY 2.0' | 'CC BY 4.0'
  licenseUrl: string
  source: string
  changes: string
  changesEn: string
}

type Row = Omit<RunCredit, 'license' | 'licenseUrl'>
const cc0 = (row: Row): RunCredit => ({ ...row, license: 'CC0', licenseUrl: CC0 })
const mannix = ({ id, ...row }: Omit<Row, 'author' | 'title' | 'source'> & { id: number }): RunCredit => ({
  ...row,
  ...pxhere(id),
  author: 'Nicki Mannix',
  license: 'CC BY 2.0',
  licenseUrl: BY2,
})

const HALFTONE = { changes: '흑백 망점으로 바꿔 신문 지면에 실음', changesEn: 'Turned into a black and white halftone and printed on the newspaper' }

export const RUN_CREDITS: RunCredit[] = [
  cc0({ shot: 'flower/photos/bouquet-two.webp', name: '꽃집, 신문지 두 장 꽃다발과 첫 화면', nameEn: 'Florist, two-sheet bouquet and first screen', title: 'Close up Flower Bouquet', author: 'Solo Shutter', source: 'https://negativespace.co/close-up-flower-bouquet/', changes: '배경을 따고 3D로 그린 신문지에 꽂음. 탭 아이콘은 장미 하나만 자름', changesEn: 'Cut out and placed in newspaper drawn in 3D. The tab icon is one rose from it' }),
  cc0({ shot: 'flower/photos/bouquet-half.webp', name: '꽃집, 신문지 반 장 꽃다발', nameEn: 'Florist, half-sheet bouquet', title: 'tulips on a vase', author: 'Peter Heeling', source: skitter('5474/tulips-on-a-vase'), changes: '배경과 흐린 튤립을 지우고 3D로 그린 신문지에 꽂음', changesEn: 'Background and blurred tulips removed, placed in newspaper drawn in 3D' }),
  cc0({ shot: 'flower/photos/bouquet-one.webp', name: '꽃집, 신문지 한 장 꽃다발', nameEn: 'Florist, one-sheet bouquet', ...pxhere(31512), changes: '배경과 꽃병을 지우고 색을 조금 고쳐 3D로 그린 신문지에 꽂음', changesEn: 'Background and vase removed, colors adjusted slightly, placed in newspaper drawn in 3D' }),
  cc0({ shot: 'flower/photos/market.webp', name: '꽃집, 새벽 꽃시장', nameEn: 'Florist, early flower market', ...pxhere(1409760), changes: '형식만 바꿈. 흑백 망점으로 바꿔 신문 지면에도 실음', changesEn: 'Format only. Also printed on the newspaper as a halftone' }),
  cc0({ shot: 'flower/photos/closing.webp', name: '꽃집, 신문 지면의 사진 하나', nameEn: 'Florist, a picture on the newspaper', title: 'Floral Painting Background', author: 'Floral Portrait Backgrounds', source: 'https://negativespace.co/floral-painting-background/', ...HALFTONE }),
  cc0({ shot: 'flower/photos/closing.webp', name: '꽃집, 신문 지면의 사진 둘', nameEn: 'Florist, another picture on the newspaper', ...pxhere(1408599), ...HALFTONE }),
  cc0({ shot: 'flower/photos/closing.webp', name: '꽃집, 신문 지면의 사진 셋', nameEn: 'Florist, a third picture on the newspaper', title: 'Flower Blossom Iris', author: 'Tim Sullivan', source: 'https://isorepublic.com/photo/flower-blossom-iris/', ...HALFTONE }),
  cc0({ shot: 'clay/photos/wheel-day.webp', name: '도자기 공방, 빚는 사발', nameEn: 'Pottery, bowl on the wheel', ...pxhere(649767), changes: '자르고 크기를 줄임', changesEn: 'Cropped and resized' }),
  cc0({ shot: 'clay/photos/wheel-kiln.webp', name: '도자기 공방, 구운 사발', nameEn: 'Pottery, fired bowl', title: 'Tea Bowl 1700s', author: 'Cleveland Museum of Art', source: cleveland('1991.106'), changes: '사발은 그대로 두고 회색 배경만 이어 그림', changesEn: 'The bowl is unchanged. The gray background was extended' }),
  cc0({ shot: 'clay/photos/plate-day.webp', name: '도자기 공방, 반죽하는 손', nameEn: 'Pottery, kneading clay', ...pxhere(979595), changes: '자르고 크기를 줄임', changesEn: 'Cropped and resized' }),
  cc0({ shot: 'clay/photos/plate-kiln.webp', name: '도자기 공방, 구운 접시', nameEn: 'Pottery, fired plate', title: 'Dish 1100s', author: 'Cleveland Museum of Art', source: cleveland('1924.140'), changes: '접시는 그대로 두고 회색 배경만 이어 그림', changesEn: 'The plate is unchanged. The gray background was extended' }),
  cc0({ shot: 'clay/photos/class-wheel.webp', name: '도자기 공방, 물레 수업', nameEn: 'Pottery, wheel class', title: 'hands shaping clay on a pottery wheel', author: 'Peter Heeling', source: skitter('6674/hands-shaping-clay-on-a-pottery-wheel'), changes: '자르고, 벽의 파란 물감 자국과 위쪽 빨간 줄을 벽 색으로 덮음', changesEn: 'Cropped. Blue paint on the wall and a red line at the top were covered with wall' }),
  cc0({ shot: 'clay/photos/plate-top.webp', name: '도자기 공방, 노란 접시', nameEn: 'Pottery, yellow plate', title: 'Small Dish with Yellow Monochrome Glaze 1723–35', author: 'Cleveland Museum of Art', source: cleveland('2003.260'), changes: '배경을 땀', changesEn: 'Cut out from its background' }),
  cc0({ shot: 'clay/photos/shelves.webp', name: '도자기 공방, 선반', nameEn: 'Pottery, shelves', ...pxhere(890974), changes: '자름', changesEn: 'Cropped' }),
  cc0({ shot: 'clay/photos/glaze.webp', name: '도자기 공방, 푸른 유약', nameEn: 'Pottery, blue glaze', title: 'blue pottery texture', author: 'Lisa Yount', source: skitter('1395/blue-pottery-texture'), changes: '크기를 줄이고 아래쪽을 어둡게 함', changesEn: 'Resized and darkened toward the bottom' }),
  {
    shot: 'oil/photos/field.webp',
    name: '참기름, 참깨밭',
    nameEn: 'Sesame oil, sesame field',
    title: 'Sesamum indicum',
    author: 'Sindhu Haridas',
    license: 'CC BY 4.0',
    licenseUrl: BY4,
    source: 'https://www.inaturalist.org/photos/433452510',
    changes: '자르고 밝기를 고침',
    changesEn: 'Cropped, brightness adjusted',
  },
  cc0({ shot: 'oil/photos/pods.webp', name: '참기름, 참깨 꼬투리', nameEn: 'Sesame oil, sesame pods', title: 'Sesamum indicum', author: '葉子', source: 'https://www.inaturalist.org/photos/110373734', changes: '자르고 밝기를 고침', changesEn: 'Cropped, brightness adjusted' }),
  cc0({ shot: 'oil/photos/bibimbap.webp', name: '참기름, 비빔밥', nameEn: 'Sesame oil, bibimbap', ...pxhere(660831), changes: '자르고 밝기를 고침', changesEn: 'Cropped, brightness adjusted' }),
  cc0({ shot: 'book/photos/shelf-garden.webp', name: '도서관 앱, 책 표지의 천 결', nameEn: 'Library, cloth texture on the covers', ...pxhere(1389664), changes: '결만 뽑아 직접 그린 3D 책 표지에 입힘. 사진은 화면에 없음', changesEn: 'Only the weave was taken and applied to book covers drawn in 3D. The photo itself is not shown' }),
  cc0({ shot: 'swim/photos/lane-2.webp', name: '수영장 앱, 레인과 헤엄치는 사람', nameEn: 'Pool, lanes and swimmers', ...pxhere(749542), changes: '원근을 펴고 색을 고친 뒤 레인과 사람을 따로 오려 다시 놓음', changesEn: 'Perspective flattened, colors adjusted, lanes and swimmers cut apart and rearranged' }),
  mannix({ id: 426484, shot: 'dog/photos/nap-room.webp', name: '유치원 앱, 자는 강아지', nameEn: 'Dog care, sleeping dog', changes: '자르고 위아래를 사진의 어두운 색으로 이어 붙임', changesEn: 'Cropped, extended above and below with its own dark tone' }),
  mannix({ id: 333746, shot: 'dog/photos/nap-paw.webp', name: '유치원 앱, 소파에서 자는 강아지', nameEn: 'Dog care, asleep on the sofa', changes: '아래쪽을 어두운 색으로 이어 붙임', changesEn: 'Extended below with a dark tone' }),
  mannix({ id: 483393, shot: 'dog/photos/arrive.webp', name: '유치원 앱, 스카프를 두른 강아지', nameEn: 'Dog care, dog with a bandana', changes: '형식만 바꿈', changesEn: 'Format only' }),
  mannix({ id: 333836, shot: 'dog/photos/sniff.webp', name: '유치원 앱, 냄새 맡는 두 강아지', nameEn: 'Dog care, two dogs sniffing', changes: '자름', changesEn: 'Cropped' }),
  mannix({ id: 333625, shot: 'dog/photos/run.webp', name: '유치원 앱, 뛰는 두 강아지', nameEn: 'Dog care, two dogs running', changes: '자르고 밝기를 조금 올림', changesEn: 'Cropped, slightly brightened' }),
  mannix({ id: 333248, shot: 'dog/photos/face.webp', name: '유치원 앱, 강아지 얼굴', nameEn: 'Dog care, dog’s face', changes: '얼굴만 자름', changesEn: 'Cropped to the face' }),
  cc0({ shot: 'dog/photos/bowl-full.webp', name: '유치원 앱, 밥그릇', nameEn: 'Dog care, food bowl', ...pxhere(1335669), changes: '자르고 색을 맞춤. 빈 그릇은 사료를 지우고 안쪽을 그려 넣음', changesEn: 'Cropped, colors matched. The empty bowl had the food removed and its inside drawn in' }),
]
