import type { Text } from './siteData'

/* 채용 관리의 견본 — 망원점(12월 14일)을 여는 국수집의 열여섯 공고와 지원자 서른여덟 명.
 * 단계마다의 수·가장 오래 기다린 날·뽑은 수는 모두 사람 목록에서 센다 */

export type Role = 'kitchen' | 'hall' | 'delivery' | 'office'
export type Career = 'new' | 'junior' | 'senior'
export type Branch = 'seongsu' | 'mangwon' | 'hq' | 'mill'
export type Kind = 'full' | 'contract' | 'part'
export type Pay = { kind: 'hour' | 'month'; amount: number } | null
export type Stage = 'new' | 'call' | 'meet' | 'hired'
export type Job = { id: string; branch: Branch; role: Role; career: Career; kind: Kind; pay: Pay; due: string | null; posted: string; need: number; title: Text; hours: Text; star?: boolean }

const hour = (amount: number): Pay => ({ kind: 'hour', amount })
const month = (amount: number): Pay => ({ kind: 'month', amount })
const job = (id: string, branch: Branch, role: Role, career: Career, kind: Kind, pay: Pay, due: string | null, posted: string, need: number, title: [string, string], hours: [string, string], star?: boolean): Job => ({
  id, branch, role, career, kind, pay, due: due && `2026-${due}`, posted: `2026-${posted}`, need, title: { ko: title[0], en: title[1] }, hours: { ko: hours[0], en: hours[1] }, star,
})

export const JOBS: Job[] = [
  job('hallLead', 'mangwon', 'hall', 'senior', 'full', month(320), '12-01', '11-17', 1, ['홀 매니저', 'Floor manager'], ['주 5일 10–20시', '5 days, 10 to 8'], true),
  job('kitchenAm', 'seongsu', 'kitchen', 'new', 'part', hour(12000), '12-02', '11-20', 2, ['주방 보조 (오전)', 'Kitchen help, mornings'], ['평일 8–13시', 'Weekdays 8 to 1'], true),
  job('mandu', 'mangwon', 'kitchen', 'new', 'part', hour(12500), '12-04', '11-22', 2, ['만두 빚기 (아침)', 'Dumpling maker, early'], ['평일 6–10시', 'Weekdays 6 to 10']),
  job('openHall', 'mangwon', 'hall', 'new', 'part', hour(12000), '12-05', '11-24', 3, ['홀 서빙 (점심)', 'Server, lunch'], ['평일 11–15시', 'Weekdays 11 to 3']),
  job('cook', 'mangwon', 'kitchen', 'junior', 'full', month(300), '12-06', '11-18', 2, ['조리사', 'Cook'], ['주 5일 9–18시', '5 days, 9 to 6'], true),
  job('dish', 'seongsu', 'kitchen', 'new', 'part', hour(12000), '12-07', '11-25', 1, ['설거지 (저녁)', 'Dishwasher, evenings'], ['평일 17–22시', 'Weekdays 5 to 10']),
  job('openEve', 'mangwon', 'hall', 'new', 'part', hour(12500), '12-08', '11-24', 2, ['홀 서빙 (저녁)', 'Server, evenings'], ['평일 17–22시', 'Weekdays 5 to 10']),
  job('rider', 'seongsu', 'delivery', 'new', 'part', hour(13000), '12-09', '11-19', 1, ['점심 배달', 'Lunch rider'], ['평일 11–14시', 'Weekdays 11 to 2']),
  job('weekend', 'seongsu', 'hall', 'new', 'part', hour(12500), '12-11', '11-23', 2, ['주말 홀 서빙', 'Weekend server'], ['토·일 11–20시', 'Sat, Sun 11 to 8']),
  job('hallEve', 'seongsu', 'hall', 'new', 'part', hour(12000), '12-12', '11-26', 1, ['홀 서빙 (저녁)', 'Server, evenings'], ['평일 17–22시', 'Weekdays 5 to 10']),
  job('chef', 'hq', 'kitchen', 'senior', 'full', null, '12-14', '11-16', 1, ['메뉴 개발 셰프', 'Menu chef'], ['주 5일 9–18시', '5 days, 9 to 6']),
  job('buyer', 'hq', 'office', 'junior', 'full', null, '12-16', '11-18', 1, ['식자재 구매', 'Ingredient buyer'], ['주 5일 9–18시', '5 days, 9 to 6']),
  job('account', 'hq', 'office', 'senior', 'contract', month(360), '12-18', '11-22', 1, ['회계 담당', 'Accountant'], ['주 5일 9–18시', '5 days, 9 to 6']),
  job('noodle', 'mill', 'kitchen', 'junior', 'full', month(300), '12-20', '11-26', 1, ['제면사', 'Noodle maker'], ['주 5일 5–14시', '5 days, 5 to 2']),
  job('ops', 'hq', 'office', 'junior', 'full', month(340), null, '11-10', 1, ['매장 운영 담당', 'Store operations'], ['주 5일 9–18시', '5 days, 9 to 6']),
  job('driver', 'mill', 'delivery', 'junior', 'contract', month(290), null, '11-19', 1, ['새벽 배송', 'Early delivery driver'], ['주 6일 4–10시', '6 days, 4 to 10']),
]

export type Fit = 'yes' | 'part' | 'no'
export type Applicant = {
  id: string
  job: string
  stage: Stage
  /** 이 단계에 온 지 며칠 */
  days: number
  name: Text
  phone: string
  /** 비슷한 일을 한 햇수 */
  years: number
  /** 공고 시간에 나올 수 있나 */
  time: Fit
  /** 가게까지 걸리는 분 */
  away: number
  /** 보건증이 있나 */
  health: boolean
  said?: Text
  /** 면접 보는 날 */
  meet?: string
}

/** 공고 단계 며칠 이름 / 영어 이름 햇수 시간 거리 보건증 [면접 날] */
const PEOPLE = `
hallLead new 4 문소라 Moon Sora 6 yes 18 y
hallLead new 1 양태호 Yang Taeho 2 part 35 n
hallLead call 2 구본희 Koo Bonhee 5 yes 24 y
hallLead meet 1 민경아 Min Kyunga 8 yes 12 y 12-01
kitchenAm new 2 표승우 Pyo Seungwoo 0 yes 9 n
kitchenAm new 1 심재희 Shim Jaehee 1 yes 21 y
kitchenAm new 0 라은비 Ra Eunbi 0 part 14 n
kitchenAm call 1 하동수 Ha Dongsoo 3 yes 30 y
kitchenAm meet 2 엄지연 Eom Jiyeon 2 yes 16 y 12-02
kitchenAm hired 3 천미숙 Chun Misook 7 yes 11 y
mandu new 2 방순옥 Bang Soonok 11 yes 7 y
mandu call 1 여정민 Yeo Jungmin 0 yes 26 n
mandu call 1 지현숙 Ji Hyunsook 4 yes 13 y
openHall new 2 공유림 Kong Yurim 1 yes 20 y
openHall new 0 맹지훈 Maeng Jihoon 0 yes 17 n
openHall meet 1 곽도희 Kwak Dohee 2 yes 8 y 12-03
openHall hired 4 피서윤 Pi Seoyoon 1 yes 15 y
cook new 1 탁영호 Tak Youngho 4 yes 40 y
cook call 2 봉수진 Bong Sujin 2 yes 22 y
cook meet 3 채형식 Chae Hyungsik 3 yes 19 y 12-02
cook meet 3 우다경 Woo Dakyung 2 yes 28 y 12-02
dish new 1 염상철 Yeom Sangchul 5 yes 10 y
openEve new 1 제갈민 Jegal Min 0 yes 12 n
openEve call 0 옥지수 Ok Jisoo 1 part 25 y
rider call 3 설기현 Seol Kihyun 2 yes 6 y
rider hired 2 국승찬 Kook Seungchan 3 yes 14 y
weekend meet 2 편하린 Pyeon Harin 0 yes 18 y 12-05
weekend hired 5 연수호 Yeon Suho 1 yes 9 y
hallEve new 0 소유진 So Yujin 1 yes 23 y
chef new 1 기태준 Ki Taejun 9 yes 44 y
chef call 4 온세라 On Sera 6 yes 31 y
chef meet 2 금동현 Keum Donghyun 12 yes 27 y 12-04
buyer new 2 명나래 Myung Narae 3 yes 33 y
account call 1 변성혜 Byun Sunghye 8 yes 38 y
ops meet 1 추민석 Choo Minseok 3 yes 29 y 12-03
driver new 1 어진규 Eo Jingyu 5 yes 16 y
noodle new 0 석보람 Seok Boram 2 yes 21 y
noodle call 2 감우성 Kam Woosung 4 yes 13 y`

const SAID: Record<string, Text> = {
  문소라: { ko: '칼국숫집 홀을 6년 맡았고 직원 넷과 일했어요. 12월 7일부터 나올 수 있어요.', en: 'Ran the floor of a noodle shop for six years with four staff. Free from Dec 7.' },
  양태호: { ko: '카페에서 2년 일했어요. 월요일은 학원이 있어 오후 3시부터 돼요.', en: 'Two years in a cafe. On Mondays I have class until 3 pm.' },
  표승우: { ko: '집이 가게 뒤 골목이라 아침 일찍 나올 수 있어요. 주방 일은 처음이에요.', en: 'I live in the alley behind the shop. First kitchen job.' },
  심재희: { ko: '급식실에서 1년 동안 재료를 다듬었어요.', en: 'A year of prep work in a school kitchen.' },
  라은비: { ko: '방학 동안은 매일, 3월부터는 화·목만 돼요.', en: 'Every day over the break, Tue and Thu from March.' },
  방순옥: { ko: '시장에서 11년 동안 만두를 빚었어요. 한 시간에 300개쯤 해요.', en: 'Eleven years making dumplings at the market, about 300 an hour.' },
  공유림: { ko: '점심이 바쁜 백반집에서 1년 일했어요.', en: 'A year at a busy lunch diner.' },
  맹지훈: { ko: '처음이지만 서서 하는 일은 자신 있어요.', en: 'New to this, but I am fine on my feet all day.' },
  탁영호: { ko: '한식 조리 기능사가 있어요. 1월에 망원동으로 이사해요.', en: 'Certified Korean cook, moving to Mangwon in January.' },
  염상철: { ko: '호텔 설거지를 5년 했어요. 저녁이 더 편해요.', en: 'Five years washing dishes at a hotel. Evenings suit me.' },
  제갈민: { ko: '밤 10시까지 매일 돼요. 보건증은 이번 주에 받아요.', en: 'Free until 10 every night. Health card due this week.' },
  소유진: { ko: '성수 본점에 자주 가요. 메뉴는 거의 다 알아요.', en: 'I eat at the Seongsu shop often and know the menu.' },
  기태준: { ko: '면 메뉴를 9년 만들었어요. 겨울 메뉴 세 가지를 붙였어요.', en: 'Nine years of noodle menus. Three winter dishes attached.' },
  명나래: { ko: '채소 구매를 3년 맡았어요. 가락시장 새벽 거래가 익숙해요.', en: 'Three years buying vegetables, used to the dawn market.' },
  어진규: { ko: '1톤 트럭을 5년 몰았어요.', en: 'Five years driving a one-tonne truck.' },
  석보람: { ko: '제면기를 두 해 만졌어요. 새벽 출근이 괜찮아요.', en: 'Two years on noodle machines. Early starts are fine.' },
}

export const APPLICANTS: Applicant[] = PEOPLE.trim()
  .split('\n')
  .map((line, index) => {
    const [job, stage, days, ko, family, given, years, time, away, health, meet] = line.split(' ')
    return {
      id: `p${index}`, job, stage: stage as Stage, days: Number(days), name: { ko, en: `${family} ${given}` }, phone: `010-0${(137 + index * 211) % 900 + 100}-${(4021 + index * 1733) % 9000 + 1000}`,
      years: Number(years), time: time as Fit, away: Number(away), health: health === 'y', said: SAID[ko], meet: meet && `2026-${meet}`,
    }
  })
