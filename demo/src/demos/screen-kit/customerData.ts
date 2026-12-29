import type { Text } from './siteData'

/* 고객 관리의 견본 — 성수 국수집에 단체로 시키는 서른 곳. 주문은 한 줄에 "달날 메뉴 몇 인분"(1204j42 = 12월 4일 잔치국수 42)로 적고,
 * 최근 주문·한 해 금액·보통 간격·다음 예상은 모두 이 줄에서 셈한다. 학교는 방학에, 웨딩홀은 한여름과 한겨울에 비고 회사는 요일이 정해져 있다 */

export type Grade = 'vip' | 'gold' | 'basic'
export type Status = 'active' | 'dormant' | 'leaving'
export type DishCode = 'j' | 'b' | 'k' | 'a' | 'm' | 'g'

export const DISHES: Record<DishCode, { name: Text; unit: number }> = {
  j: { name: { ko: '잔치국수', en: 'Feast noodles' }, unit: 7000 },
  b: { name: { ko: '비빔국수', en: 'Spicy noodles' }, unit: 9000 },
  k: { name: { ko: '닭칼국수', en: 'Chicken noodles' }, unit: 9000 },
  a: { name: { ko: '바지락칼국수', en: 'Clam noodles' }, unit: 9500 },
  m: { name: { ko: '손만두', en: 'Dumplings' }, unit: 7500 },
  g: { name: { ko: '감자전', en: 'Potato pancakes' }, unit: 9000 },
}

export type Order = { date: string; dish: DishCode; servings: number; amount: number }
export type Call = { date: string; by: Text; text: Text }
export type Customer = {
  id: string
  name: Text
  company: Text | null
  grade: Grade
  status: Status
  joined: number
  phone: string
  place: Text
  memo: Text | null
  calls: Call[]
  orders: Order[]
  /** 탈퇴를 요청한 날과 까닭 */
  leave?: { date: string; why: Text }
}

const readOrders = (line: string): Order[] =>
  line.split(' ').map((entry) => {
    const month = entry.slice(0, 2)
    const dish = entry[4] as DishCode
    const servings = Number(entry.slice(5))
    return { date: `${month === '12' ? 2025 : 2026}-${month}-${entry.slice(2, 4)}`, dish, servings, amount: servings * DISHES[dish].unit }
  })

type Raw = Omit<Customer, 'orders' | 'calls' | 'status' | 'company'> & { orders: string; calls?: Call[]; status?: Status; company?: Text }

const JIWOO: Text = { ko: '한지우', en: 'Jiwoo' }
const TAEYUN: Text = { ko: '김태윤', en: 'Taeyun' }

const RAW: Raw[] = [
  {
    id: 'jungim', name: { ko: '한정임', en: 'Han Jungim' }, company: { ko: '정임네 카페', en: "Jungim's Cafe" }, grade: 'gold', joined: 2024, phone: '010-0427-1183',
    place: { ko: '성수이로 14길 9, 1층', en: '9 Seongsui-ro 14-gil, 1F' },
    memo: { ko: '만두는 익히지 않고 얼려서 보내요. 일요일 아침 9시 전에 받아야 해요.', en: 'Send the dumplings frozen, uncooked. Needs them before 9 on Sunday.' },
    calls: [
      { date: '2026-10-30', by: JIWOO, text: { ko: '11월 1일 손만두 28인분 받음', en: 'Took 28 dumplings for Nov 1' } },
      { date: '2026-10-02', by: JIWOO, text: { ko: '추석 뒤라 평소보다 4인분 더', en: 'Four more than usual after Chuseok' } },
    ],
    orders: '1214m24 1228m28 0111m24 0125m25 0208m29 0222m29 0308m32 0322m32 0405m24 0419m30 0503m31 0517m25 0531m26 0614m25 0628m30 0712m29 0726m28 0809m25 0823m29 0906m28 0920m28 1004m32 1018m29 1101m28',
  },
  {
    id: 'green', name: { ko: '윤채원', en: 'Yoon Chaewon' }, company: { ko: '그린오피스', en: 'Green Office' }, grade: 'gold', joined: 2023, phone: '010-0914-6620',
    place: { ko: '아차산로 17길 48, 6층', en: '48 Achasan-ro 17-gil, 6F' },
    memo: { ko: '수요일 점심 12시 10분 도착. 1층 경비실에 맡기면 안 돼요.', en: 'Wednesday lunch, arrive 12:10. Do not leave it with the front desk.' },
    calls: [{ date: '2026-11-02', by: TAEYUN, text: { ko: '비빔 대신 잔치국수로 바꿈', en: 'Switched from spicy to feast noodles' } }],
    orders: '1203j37 1217b33 1231j36 0114b30 0128j32 0211b32 0225j32 0311b36 0325j37 0408b38 0422j38 0506b32 0520j34 0603b35 0617j34 0701b35 0715j34 0729b37 0909j34 0923b34 1007j30 1021b32 1104j31',
  },
  {
    id: 'brew', name: { ko: '차서진', en: 'Cha Seojin' }, company: { ko: '뚝섬 브루어리', en: 'Ttukseom Brewery' }, grade: 'gold', joined: 2024, phone: '010-0362-7745',
    place: { ko: '왕십리로 5길 21, 지하 1층', en: '21 Wangsimni-ro 5-gil, B1' },
    memo: { ko: '금요일 안주로 내요. 감자전은 초간장을 두 배로.', en: 'Served as bar food on Fridays. Double the soy dip for pancakes.' },
    calls: [{ date: '2026-11-05', by: JIWOO, text: { ko: '맥주 축제가 끝나고 다시 정하자고 함', en: 'Will decide after the beer festival' } }],
    orders: '1205m25 1219g18 0213g18 0227m20 0313g19 0327m24 0410g26 0424m21 0508g18 0522m20 0605g24 0619m23 0703g18 0717m21 0731g26 0814m22 0828g26 0911m19 0925g18 1009m25 1023g26 1106m21',
  },
  {
    id: 'studio', name: { ko: '정하은', en: 'Jung Haeun' }, company: { ko: '스튜디오 온', en: 'Studio On' }, grade: 'gold', joined: 2024, phone: '010-0785-2091',
    place: { ko: '연무장길 33, 3층', en: '33 Yeonmujang-gil, 3F' },
    memo: { ko: '촬영이 있는 목요일에만. 오이를 못 드시는 분이 한 분 있어요.', en: 'Only on Thursday shoots. One person cannot eat cucumber.' },
    orders: '1204b13 1225j12 0115b16 0205j13 0226b16 0319j17 0409b13 0430j12 0521b14 0611j12 0702b15 0723j12 0813b15 0903j12 0924b14 1015j14 1105b12',
  },
  {
    id: 'park', name: { ko: '박시우', en: 'Park Siwoo' }, grade: 'basic', joined: 2025, phone: '010-0156-3398',
    place: { ko: '뚝섬로 3길 6, 402호', en: '6 Ttukseom-ro 3-gil, #402' },
    memo: { ko: '달마다 친구들 모임. 문 앞에 두고 문자만 보내요.', en: 'Monthly get-together. Leave it at the door and text.' },
    orders: '1201k7 1231k8 0130k6 0301k6 0329k6 0430k5 0528k6 0627k5 0729k4 0828k5 0927k5 1029k7',
  },
  {
    id: 'workshop', name: { ko: '노현우', en: 'Noh Hyunwoo' }, company: { ko: '연무장 공방', en: 'Yeonmu Workshop' }, grade: 'basic', joined: 2025, phone: '010-0833-5072',
    place: { ko: '연무장길 71, 안쪽 건물', en: '71 Yeonmujang-gil, rear building' },
    memo: { ko: '트럭은 골목 안까지 못 들어가요. 손수레로 옮겨요.', en: 'The truck cannot enter the alley. Bring the hand cart.' },
    orders: '1224j12 0122k10 0220j10 0325k14 0425j11 0528k13 0628j13 0729k14 0929k13 1030j14',
  },
  {
    id: 'flora', name: { ko: '김서연', en: 'Kim Seoyeon' }, company: { ko: '플로라디자인', en: 'Flora Design' }, grade: 'vip', joined: 2023, phone: '010-0248-9914',
    place: { ko: '성수일로 8길 5, 2층', en: '5 Seongsuil-ro 8-gil, 2F' },
    memo: { ko: '월요일 회의 전에 받아요. 매운 것은 반만.', en: 'Before the Monday meeting. Half of them mild.' },
    calls: [{ date: '2026-11-13', by: JIWOO, text: { ko: '11월 16일 잔치국수 28인분 받음', en: 'Took 28 feast noodles for Nov 16' } }],
    orders: '1201b34 1215j29 1229b27 0112j31 0126b29 0209j27 0223b26 0309j30 0323b28 0406j36 0420b38 0504j51 0518b42 0601j31 0615b33 0629j31 0713b28 0727j26 0810b32 0824j27 0907b28 0921j31 1005b33 1019j28 1102b32 1116j28',
  },
  {
    id: 'yoga', name: { ko: '문지호', en: 'Moon Jiho' }, company: { ko: '뚝섬 요가', en: 'Ttukseom Yoga' }, grade: 'basic', joined: 2025, phone: '010-0671-4406',
    place: { ko: '뚝섬로 1길 43, 4층', en: '43 Ttukseom-ro 1-gil, 4F' },
    memo: { ko: '토요일 수업이 끝나는 1시 반. 그릇은 월요일에 가져와요.', en: '1:30 after the Saturday class. Pick the bowls up on Monday.' },
    orders: '1227b17 0221b15 0321b14 0418b15 0516b16 0613b14 0711b17 0808b16 0905b16 1003b16 1031b18',
  },
  {
    id: 'hotel', name: { ko: '서유경', en: 'Seo Yukyung' }, company: { ko: '호텔 리안', en: 'Hotel Rian' }, grade: 'vip', joined: 2022, phone: '010-0509-1267',
    place: { ko: '아차산로 111, 직원 식당', en: '111 Achasan-ro, staff canteen' },
    memo: { ko: '지하 하역장으로. 들어갈 때 방문증을 받아요.', en: 'Use the basement dock. Collect a visitor pass.' },
    calls: [{ date: '2026-11-24', by: TAEYUN, text: { ko: '연말 행사로 12월 25일은 60인분 예상', en: 'Expects 60 on Dec 25 for a year-end event' } }],
    orders: '1212a54 1226j48 0109a40 0123j35 0206a41 0220j38 0306a39 0320j40 0403a37 0417j40 0501a41 0515j42 0529a39 0612j35 0626a39 0710j39 0724a37 0807j39 0821a39 0904j41 0918a40 1002j37 1016a41 1030j41 1113a39 1127j37',
  },
  {
    id: 'hanbit', name: { ko: '박지아', en: 'Park Jia' }, company: { ko: '한빛웨딩홀', en: 'Hanbit Wedding Hall' }, grade: 'vip', joined: 2023, phone: '010-0140-8853',
    place: { ko: '왕십리로 222, 3층 주방', en: '222 Wangsimni-ro, 3F kitchen' },
    memo: { ko: '식이 끝나는 1시에 맞춰요. 육수는 통째로, 면은 두 번에 나눠서.', en: 'Time it for 1 pm. Broth in one pot, noodles in two batches.' },
    calls: [{ date: '2026-11-26', by: TAEYUN, text: { ko: '12월은 토요일 두 번만 예식', en: 'Only two Saturday weddings in December' } }],
    orders: '1206j90 1213j70 0321j80 0411j120 0418j140 0425j110 0509j150 0516j160 0523j130 0530j120 0606j90 0912j80 0919j100 1003j130 1010j150 1017j160 1024j140 1031j150 1107j120 1114j110 1121j95 1128j90',
  },
  {
    id: 'school', name: { ko: '장미정', en: 'Jang Mijung' }, company: { ko: '성수초등학교', en: 'Seongsu Elementary' }, grade: 'gold', joined: 2024, phone: '010-0966-3140',
    place: { ko: '뚝섬로 88, 후문 급식실', en: '88 Ttukseom-ro, rear gate' },
    memo: { ko: '땅콩과 깨를 빼요. 세금계산서는 달마다 한 번.', en: 'No peanuts or sesame. One tax invoice a month.' },
    orders: '1204j42 1218k40 0305j38 0319k44 0409j40 0430k46 0514j52 0528k44 0611j42 0625k40 0903j38 0917k42 1008j48 1029k46 1112j44 1126k42',
  },
  {
    id: 'church', name: { ko: '홍예린', en: 'Hong Yerin' }, company: { ko: '서울숲 교회', en: 'Seoul Forest Church' }, grade: 'gold', joined: 2023, phone: '010-0318-6675',
    place: { ko: '서울숲2길 40, 지하 식당', en: '40 Seoulsup 2-gil, basement' },
    memo: { ko: '둘째 주 일요일 11시 반. 어르신이 많아 면을 짧게.', en: 'Second Sunday, 11:30. Cut the noodles short for the elderly.' },
    orders: '1214m72 0111j45 0208m50 0308j46 0412m43 0510j46 0614m52 0712j49 0809m48 0913j50 1011m45 1108j48',
  },
  {
    id: 'lab', name: { ko: '유건우', en: 'Yoo Geonwoo' }, company: { ko: '성수 디자인랩', en: 'Seongsu Design Lab' }, grade: 'gold', joined: 2024, phone: '010-0592-8031',
    place: { ko: '성수이로 22길 37, 5층', en: '37 Seongsui-ro 22-gil, 5F' },
    memo: { ko: '채식하는 분이 셋이라 칼국수는 채소 육수로 세 그릇.', en: 'Three vegetarians: three bowls in vegetable broth.' },
    orders: '1217b19 0114k17 0211b21 0311k21 0408b20 0506k18 0603b16 0701k19 0729b17 0826k21 0923b18 1021k19 1118b21',
  },
  {
    id: 'sports', name: { ko: '남궁현', en: 'Namgung Hyun' }, company: { ko: '성동구 체육회', en: 'Seongdong Sports' }, grade: 'vip', joined: 2022, phone: '010-0073-5528',
    place: { ko: '고산자로 270, 체육관 앞', en: '270 Gosanja-ro, by the gym' },
    memo: { ko: '대회 날은 두 곳으로 나눠 보내요. 영수증은 체육회 이름으로.', en: 'Split between two sites on match days. Receipt to the club.' },
    orders: '1212j40 0116m28 0220j30 0314m46 0328j52 0411m60 0425j58 0509m64 0523j60 0613m44 0905j48 0919m56 1003j72 1017m68 1031j60 1114m54 1128j50',
  },
  {
    id: 'photo', name: { ko: '조민서', en: 'Cho Minseo' }, company: { ko: '한강 사진관', en: 'Hangang Photo' }, grade: 'basic', joined: 2025, phone: '010-0881-2219',
    place: { ko: '성수일로 12, 1층', en: '12 Seongsuil-ro, 1F' },
    memo: { ko: '화요일은 쉬어요. 전화는 오후 3시 뒤에.', en: 'Closed on Tuesdays. Call after 3 pm.' },
    orders: '1212m9 0126j9 0309m11 0420j9 0529m10 0710j10 0818m10 0929j8 1110m8',
  },
  {
    id: 'mood', name: { ko: '전하람', en: 'Jeon Haram' }, company: { ko: '무드 스튜디오', en: 'Mood Studio' }, grade: 'basic', joined: 2025, phone: '010-0235-7760',
    place: { ko: '연무장5가길 18, 2층', en: '18 Yeonmujang 5ga-gil, 2F' },
    memo: { ko: '촬영 중이면 전화를 못 받아요. 문자로 먼저.', en: 'Cannot pick up during shoots. Text first.' },
    orders: '1204b10 0108m9 0212b11 0319m9 0426b12 0531m11 0806m13 0910b12 1012m11 1119b12',
  },
  {
    id: 'kangdh', name: { ko: '강도현', en: 'Kang Dohyun' }, grade: 'basic', joined: 2025, phone: '010-0416-9902',
    place: { ko: '왕십리로 10길 8, 1103호', en: '8 Wangsimni-ro 10-gil, #1103' },
    memo: { ko: '부모님 생신 때 시켜요.', en: 'Orders for the parents’ birthdays.' },
    orders: '0214k3 0508k4 0822k3 1129k4',
  },
  {
    id: 'leekj', name: { ko: '이경준', en: 'Lee Kyungjun' }, grade: 'gold', joined: 2024, phone: '010-0750-4483',
    place: { ko: '서울숲길 19, 201호', en: '19 Seoulsup-gil, #201' },
    memo: { ko: '달리기 모임 뒤에 먹어요. 7시까지 꼭.', en: 'For after the running club. By 7 without fail.' },
    orders: '1222k11 0119a13 0216k14 0318a14 0415k12 0513a15 0612k16 0708a12 0805k12 0902a17 0930k15 1030a14 1125k16',
  },
  {
    id: 'limty', name: { ko: '임태윤', en: 'Lim Taeyoon' }, grade: 'basic', joined: 2024, phone: '010-0627-3315', status: 'leaving',
    place: { ko: '성수이로 7가길 2, 301호', en: '2 Seongsui-ro 7ga-gil, #301' },
    memo: { ko: '12월에 부산으로 이사해요.', en: 'Moving to Busan in December.' },
    leave: { date: '2026-11-28', why: { ko: '부산으로 이사해서 더 시킬 수 없다고 했어요.', en: 'Moving to Busan, so no more orders.' } },
    orders: '0110m4 0328m5 0620m6 0912m4 1024m5',
  },
  {
    id: 'baesm', name: { ko: '배수민', en: 'Bae Sumin' }, grade: 'basic', joined: 2026, phone: '010-0302-6641',
    place: { ko: '뚝섬로 34길 12, 502호', en: '12 Ttukseom-ro 34-gil, #502' },
    memo: { ko: '초인종이 고장 나 전화해야 해요.', en: 'The doorbell is broken. Call on arrival.' },
    orders: '0402b4 0616b3 0828b5 1112b4',
  },
  {
    id: 'songdi', name: { ko: '송다인', en: 'Song Dain' }, grade: 'basic', joined: 2026, phone: '010-0948-1076',
    place: { ko: '아차산로 5길 27, 203호', en: '27 Achasan-ro 5-gil, #203' },
    memo: { ko: '젓가락은 빼 주세요.', en: 'No chopsticks, please.' },
    orders: '0218m3 0505a4 0730m3 1030a4',
  },
  {
    id: 'kwonny', name: { ko: '권나연', en: 'Kwon Nayeon' }, grade: 'basic', joined: 2026, phone: '010-0181-5834',
    place: { ko: '성수일로 4가길 11, 101호', en: '11 Seongsuil-ro 4ga-gil, #101' },
    memo: { ko: '강아지가 있어 문 앞에 두지 않아요.', en: 'Has a dog. Do not leave it at the door.' },
    orders: '0315j2 0524j4 0808j3 1005j3',
  },
  {
    id: 'koec', name: { ko: '고은채', en: 'Ko Eunchae' }, grade: 'basic', joined: 2026, phone: '010-0573-2290',
    place: { ko: '서울숲4길 15, 3층', en: '15 Seoulsup 4-gil, 3F' },
    memo: { ko: '국물은 싱겁게.', en: 'Light on the salt.' },
    orders: '0508k3 0711j4 0913k3 1118j4',
  },
  {
    id: 'choimj', name: { ko: '최민재', en: 'Choi Minjae' }, grade: 'basic', joined: 2025, phone: '010-0899-7123', status: 'dormant',
    place: { ko: '왕십리로 31길 4, 804호', en: '4 Wangsimni-ro 31-gil, #804' },
    memo: { ko: '여름에 면이 불었다고 하셔서 한 그릇 값을 돌려드렸어요.', en: 'Refunded one bowl in summer: the noodles were soggy.' },
    orders: '1220k3 0216k4 0430k3 0702k2',
  },
  {
    id: 'ohsm', name: { ko: '오승민', en: 'Oh Seungmin' }, grade: 'basic', joined: 2025, phone: '010-0264-3907', status: 'dormant',
    place: { ko: '고산자로 14길 26, 2층', en: '26 Gosanja-ro 14-gil, 2F' },
    memo: null,
    orders: '1231j3 0301j3 0530j4',
  },
  {
    id: 'shinjh', name: { ko: '신재훈', en: 'Shin Jaehoon' }, grade: 'basic', joined: 2025, phone: '010-0715-8468', status: 'dormant',
    place: { ko: '뚝섬로 52길 9, 지하', en: '9 Ttukseom-ro 52-gil, basement' },
    memo: { ko: '바지락에 모래가 있었다고 하셨어요. 사과 전화 드림.', en: 'Found sand in the clams. We called to apologise.' },
    orders: '0117a4 0328a3 0615a3',
  },
  {
    id: 'ahnsy', name: { ko: '안소율', en: 'Ahn Soyul' }, company: { ko: '빛나 플라워', en: 'Bitna Flowers' }, grade: 'gold', joined: 2023, phone: '010-0437-6059', status: 'dormant',
    place: { ko: '성수이로 3길 16, 1층', en: '16 Seongsui-ro 3-gil, 1F' },
    memo: { ko: '7월에 가게를 옮기고 나서 연락이 없어요.', en: 'No word since they moved shops in July.' },
    orders: '1211j13 0106j13 0203j15 0303j17 0402j16 0502j14 0528j13 0625j13',
  },
  {
    id: 'hwangdy', name: { ko: '황도윤', en: 'Hwang Doyoon' }, grade: 'basic', joined: 2025, phone: '010-0920-1548', status: 'dormant',
    place: { ko: '아차산로 9길 33, 602호', en: '33 Achasan-ro 9-gil, #602' },
    memo: null,
    orders: '1214b2 0216b3 0520b3',
  },
  {
    id: 'ryusa', name: { ko: '류시안', en: 'Ryu Sian' }, grade: 'basic', joined: 2025, phone: '010-0386-4771', status: 'leaving',
    place: { ko: '서울숲6길 21, 401호', en: '21 Seoulsup 6-gil, #401' },
    memo: { ko: '문자 광고를 끊어 달라고 하셨어요.', en: 'Asked us to stop sending offers.' },
    leave: { date: '2026-11-29', why: { ko: '문자 광고를 받고 싶지 않다고 했어요.', en: 'Does not want our text offers.' } },
    orders: '0101j2 0216j4 0418j3',
  },
  {
    id: 'seokjh', name: { ko: '석지후', en: 'Seok Jihoo' }, grade: 'basic', joined: 2025, phone: '010-0654-2387', status: 'dormant',
    place: { ko: '연무장15길 7, 302호', en: '7 Yeonmujang 15-gil, #302' },
    memo: null,
    orders: '0124m3 0405m3 0628m2',
  },
]

export const CUSTOMERS: Customer[] = RAW.map(({ orders, calls = [], status = 'active', company = null, ...rest }) => ({ ...rest, calls, status, company, orders: readOrders(orders) }))

/** 오늘 이미 전화한 두 곳 — 화면을 열었을 때 "오늘 전화할 고객 8명 중 2명"의 둘 */
export const CALLED_TODAY: Record<string, { at: string; result: 'ordered' | 'again'; day: string; servings?: number }> = {
  flora: { at: '09:40', result: 'ordered', day: '2026-12-03', servings: 28 },
  yoga: { at: '10:05', result: 'again', day: '2026-12-03' },
}
