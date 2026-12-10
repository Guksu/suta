/* 학습 홈과 코스 상세가 함께 쓰는 견본 코스 — "손칼국수 기초 코스"(성수 면공방).
 * 단원 3개 · 레슨 13개 · 110분(1시간 50분). 앞에서부터 6개를 끝냈다 — 학습 홈의 46%·"레슨 3/5"와 코스 상세가 이 한 값에서 나온다 */

export type CourseLesson = { name: string; nameEn: string; minutes: number }
export type CourseUnit = { name: string; nameEn: string; lessons: CourseLesson[] }

const lesson = (name: string, nameEn: string, minutes: number): CourseLesson => ({ name, nameEn, minutes })

export const COURSE_UNITS: CourseUnit[] = [
  {
    name: '면 반죽 기초',
    nameEn: 'Dough basics',
    lessons: [lesson('밀가루 고르기', 'Choosing flour', 8), lesson('물 양 맞추기', 'Measuring water', 7), lesson('반죽 치대기', 'Kneading', 9), lesson('반죽 숙성하기', 'Resting the dough', 8)],
  },
  {
    name: '멸치 육수 내기',
    nameEn: 'Anchovy broth',
    lessons: [
      lesson('멸치와 다시마 고르기', 'Picking anchovies and kelp', 6),
      lesson('찬물에서 시작하기', 'Starting in cold water', 7),
      lesson('멸치 내장 손질하고 볶기', 'Gutting and toasting anchovies', 8),
      lesson('불 세기와 끓이는 시간', 'Heat and simmer time', 9),
      lesson('국물 간 맞추기', 'Seasoning the broth', 8),
    ],
  },
  {
    name: '칼국수 썰기',
    nameEn: 'Cutting the noodles',
    lessons: [lesson('반죽 밀대로 밀기', 'Rolling the dough', 10), lesson('덧가루 뿌리고 접기', 'Dusting and folding', 8), lesson('칼 두께 맞춰 썰기', 'Cutting even widths', 12), lesson('삶고 찬물에 헹구기', 'Boiling and rinsing', 10)],
  },
]

/** 앞에서부터 끝낸 레슨 수 */
export const COURSE_DONE = 6

export const lessonMinutes = (item: CourseLesson) => item.minutes
