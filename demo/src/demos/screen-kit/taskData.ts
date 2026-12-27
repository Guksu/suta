import type { Text } from './siteData'

/* 내 작업의 견본 — 성수 국수집 본사 네 사람의 두 주. 망원점이 12월 14일에 열어서 일이 그쪽으로 몰려 있다.
 * minutes는 그 일에 드는 시간. 날마다 찬 시간·넘친 시간·옮길 수 있는 날은 모두 이 수의 합이다 */

export type Project = 'mangwon' | 'winter' | 'training'
export type Level = 'urgent' | 'high' | 'normal'
export type TaskStatus = 'todo' | 'doing' | 'review' | 'done'
export type Person = 'jiwoo' | 'taeyun' | 'yuna' | 'sejin'
export type Talk = { who: Person; at: string; text: Text }
export type Task = {
  id: string
  owner: Person
  name: Text
  /** 이번 주 띠의 조각에 적는 짧은 이름 */
  short: Text
  project: Project
  with: Person[]
  level: Level
  due: string
  minutes: number
  status: TaskStatus
  /** 끝낸 때 */
  doneAt?: string
  why?: Text
  steps?: { text: Text; done: boolean }[]
  talk?: Talk[]
}

export const PEOPLE: Person[] = ['jiwoo', 'taeyun', 'yuna', 'sejin']
export const PERSON: Record<Person, Text> = {
  jiwoo: { ko: '한지우', en: 'Jiwoo' },
  taeyun: { ko: '김태윤', en: 'Taeyun' },
  yuna: { ko: '장윤아', en: 'Yuna' },
  sejin: { ko: '오세진', en: 'Sejin' },
}

type Rest = Partial<Pick<Task, 'with' | 'level' | 'status' | 'doneAt' | 'why' | 'steps' | 'talk'>>
const task = (owner: Person, id: string, project: Project, due: string, minutes: number, name: [string, string], short: [string, string], rest: Rest = {}): Task => ({
  id, owner, project, due: `2026-${due}`, minutes, name: { ko: name[0], en: name[1] }, short: { ko: short[0], en: short[1] }, with: [], level: 'normal', status: 'todo', ...rest,
})
const step = (ko: string, en: string, done = false) => ({ text: { ko, en }, done })

export const TASKS: Task[] = [
  task('jiwoo', 'redbean', 'winter', '11-26', 90, ['팥칼국수 시식 의견 반영하기', 'Apply the red bean noodle tasting notes'], ['팥칼국수 의견', 'Tasting notes'], {
    level: 'urgent', status: 'doing', with: ['taeyun'],
    why: { ko: '시식한 23명 가운데 9명이 달다고 했어요. 오늘 오후 3시 조리 회의 전에 고친 배합표가 있어야 해요.', en: '9 of 23 tasters said it was too sweet. The kitchen needs the new ratio before the 3 pm meeting.' },
    steps: [step('의견 23장 나눠 적기', 'Sort the 23 comment cards', true), step('설탕을 줄인 배합표 두 가지', 'Two ratios with less sugar', true), step('조리장에게 배합표 보내기', 'Send the ratio to the head cook')],
    talk: [
      { who: 'taeyun', at: '10:18', text: { ko: '3시 회의에 두 가지 다 끓여 둘게요.', en: 'I will have both ready to taste at 3.' } },
      { who: 'jiwoo', at: '09:26', text: { ko: '설탕 12그램, 9그램으로 나눠 봤어요.', en: 'Split it into 12 g and 9 g of sugar.' } },
    ],
  }),
  task('jiwoo', 'broth', 'mangwon', '11-27', 60, ['망원점 육수 원가표 정리하기', 'Tidy the Mangwon broth cost sheet'], ['육수 원가표', 'Broth costs'], {
    level: 'high',
    why: { ko: '멸치 값이 지난달보다 8% 올랐어요. 이 표가 있어야 메뉴 값을 정할 수 있어요.', en: 'Anchovies are up 8% on last month. Prices cannot be set without this sheet.' },
    steps: [step('11월 거래 명세서 모으기', 'Collect the November invoices', true), step('한 그릇 원가 다시 셈하기', 'Work out the cost per bowl')],
  }),
  task('jiwoo', 'menuboard', 'mangwon', '11-30', 120, ['망원점 메뉴판 인쇄 맡기기', 'Send the Mangwon menu boards to print'], ['메뉴판 인쇄', 'Menu boards'], {
    level: 'high',
    why: { ko: '인쇄소가 오후 5시에 닫아요. 오늘 넘기면 12월 9일에 받아요.', en: 'The printer closes at 5 pm. Sent today, they arrive on Dec 9.' },
    steps: [step('값과 원산지 다시 보기', 'Recheck prices and origins'), step('벽걸이 두 장, 탁상 열여덟 장', 'Two for the wall, eighteen for tables')],
  }),
  task('jiwoo', 'sign', 'mangwon', '11-30', 60, ['망원점 간판 시안 고르기', 'Choose the Mangwon sign draft'], ['간판 시안', 'Sign draft'], {
    status: 'review', with: ['yuna'],
    why: { ko: '세 가지 가운데 하나만 골라 장윤아에게 넘기면 돼요.', en: 'Pick one of the three drafts and hand it to Yuna.' },
    talk: [{ who: 'yuna', at: '09:51', text: { ko: '2번이 밤에 가장 잘 보여요.', en: 'Number 2 reads best at night.' } }],
  }),
  task('jiwoo', 'photo', 'winter', '11-30', 60, ['겨울 메뉴 사진 찍는 날 잡기', 'Book the winter menu photo shoot'], ['사진 찍는 날', 'Photo day'], { with: ['taeyun'] }),
  task('jiwoo', 'minutes', 'training', '11-30', 30, ['지난주 회의록 올리기', 'Post last week’s meeting notes'], ['회의록', 'Notes'], { status: 'done', doneAt: '09:50' }),
  task('jiwoo', 'kitchen', 'mangwon', '12-01', 120, ['망원점 주방 동선 걸어 보기', 'Walk through the Mangwon kitchen'], ['주방 동선', 'Kitchen walk'], {
    level: 'high', with: ['sejin'], why: { ko: '화요일 오전 11시, 시공하는 분이 함께 가요.', en: 'Tuesday 11 am, with the builder.' },
  }),
  task('jiwoo', 'buckwheat', 'winter', '12-01', 90, ['메밀면 납품처 세 곳 견줘 보기', 'Compare three buckwheat suppliers'], ['메밀면 견적', 'Buckwheat quotes'], { with: ['yuna'] }),
  task('jiwoo', 'interview', 'training', '12-02', 120, ['망원점 조리 면접 두 명 보기', 'Interview two Mangwon cooks'], ['면접 두 명', 'Two interviews'], { with: ['sejin'] }),
  task('jiwoo', 'uniform', 'mangwon', '12-02', 60, ['앞치마 열두 벌 주문하기', 'Order twelve aprons'], ['앞치마 주문', 'Aprons']),
  task('jiwoo', 'delivery', 'mangwon', '12-02', 60, ['배달 앱에 망원점 올리기', 'List Mangwon on the delivery apps'], ['배달 앱', 'Delivery apps']),
  task('jiwoo', 'tasting', 'winter', '12-03', 120, ['팥칼국수 두 번째 시식 열기', 'Run the second red bean tasting'], ['두 번째 시식', 'Second tasting'], { with: ['taeyun'] }),
  task('jiwoo', 'hall', 'training', '12-03', 120, ['홀 응대 교육 진행하기', 'Run the floor service training'], ['홀 교육', 'Floor training'], { with: ['sejin'] }),
  task('jiwoo', 'budget', 'mangwon', '12-03', 90, ['오픈 비용 정산하기', 'Settle the opening costs'], ['오픈 비용', 'Opening costs'], { status: 'doing' }),
  task('jiwoo', 'flyer', 'mangwon', '12-04', 90, ['오픈 행사 전단 문구 쓰기', 'Write the opening flyer'], ['전단 문구', 'Flyer copy'], { with: ['yuna'] }),
  task('jiwoo', 'price', 'winter', '12-04', 60, ['팥칼국수 값 정하기', 'Set the red bean noodle price'], ['팥칼국수 값', 'Price']),
  task('jiwoo', 'permit', 'mangwon', '12-04', 60, ['영업 신고 서류 내기', 'File the business permit'], ['영업 신고', 'Permit'], { level: 'high' }),
  task('jiwoo', 'knife', 'training', '12-07', 60, ['칼 다루기 안전 수칙 고치기', 'Revise the knife safety rules'], ['안전 수칙', 'Knife rules']),
  task('jiwoo', 'install', 'mangwon', '12-08', 60, ['간판 다는 날 지켜보기', 'Watch the sign go up'], ['간판 달기', 'Sign fitting'], { with: ['yuna'] }),
  task('jiwoo', 'rehearsal', 'mangwon', '12-10', 180, ['망원점 문 여는 연습하기', 'Rehearse opening day at Mangwon'], ['오픈 연습', 'Rehearsal'], { level: 'high', with: ['sejin', 'taeyun'] }),

  task('taeyun', 'ratio', 'winter', '11-30', 120, ['팥칼국수 두 가지 끓여 두기', 'Cook both red bean noodles'], ['두 가지 끓이기', 'Cook both'], { level: 'high', with: ['jiwoo'], why: { ko: '오후 3시 회의에서 맛을 봐요.', en: 'For the 3 pm tasting.' } }),
  task('taeyun', 'invoice', 'training', '11-30', 60, ['11월 거래 명세서 넘기기', 'Hand over the November invoices'], ['거래 명세서', 'Invoices']),
  task('taeyun', 'anchovy', 'winter', '12-01', 90, ['멸치 새 거래처 만나기', 'Meet a new anchovy supplier'], ['멸치 거래처', 'Supplier']),
  task('taeyun', 'stove', 'mangwon', '12-02', 180, ['망원점 화구 시험하기', 'Test the Mangwon burners'], ['화구 시험', 'Burner test'], { with: ['sejin'] }),
  task('taeyun', 'plating', 'winter', '12-04', 90, ['겨울 메뉴 담음새 정하기', 'Fix the winter plating'], ['담음새', 'Plating']),

  task('yuna', 'signpdf', 'mangwon', '11-30', 90, ['간판 원본 파일 넘기기', 'Hand over the sign artwork'], ['간판 원본', 'Sign artwork'], { with: ['jiwoo'] }),
  task('yuna', 'takeout', 'mangwon', '12-01', 180, ['포장 상자 디자인 고치기', 'Rework the takeout box'], ['포장 상자', 'Takeout box'], { status: 'doing' }),
  task('yuna', 'poster', 'winter', '12-03', 120, ['팥칼국수 포스터 만들기', 'Design the red bean poster'], ['포스터', 'Poster']),
  task('yuna', 'web', 'mangwon', '12-04', 120, ['누리집에 망원점 쪽 더하기', 'Add a Mangwon page to the site'], ['누리집', 'Website']),

  task('sejin', 'hygiene', 'training', '11-27', 60, ['신입 위생 교육 자료 고치기', 'Update the hygiene training pack'], ['위생 자료', 'Hygiene pack'], { level: 'high', why: { ko: '화요일에 신입 네 명이 이 자료로 배워요.', en: 'Four new staff train with it on Tuesday.' } }),
  task('sejin', 'firstload', 'mangwon', '11-30', 120, ['망원점 첫 재료 받기', 'Receive the first Mangwon delivery'], ['첫 재료 받기', 'First delivery'], { why: { ko: '오후 2시에 트럭이 와요. 냉장고부터 비워 두세요.', en: 'The truck comes at 2 pm. Clear the fridge first.' } }),
  task('sejin', 'newstaff', 'training', '12-01', 240, ['신입 네 명 위생 교육', 'Hygiene training for four'], ['위생 교육', 'Hygiene class']),
  task('sejin', 'fridge', 'mangwon', '12-02', 120, ['냉장고 온도 사흘치 적기', 'Log three days of fridge temperatures'], ['냉장고 온도', 'Fridge log']),
  task('sejin', 'rota', 'mangwon', '12-04', 120, ['12월 둘째 주 근무표 짜기', 'Build the rota for opening week'], ['근무표', 'Rota'], { level: 'high' }),
]
