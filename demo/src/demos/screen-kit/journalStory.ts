import type { Lang } from '../../i18n'
import type { JournalBarId } from '../../shared/journalPhotos'

/* 12월호의 8분 글 — 「밟지 않은 두 줄」. 구례의 밀밭에서 두 줄만 밟지 않고 남겨 달마다 키를 쟀다. 앞선 두 줄이 유월에 뒤집힌다.
 * 글은 손만두가 쪄지는 동안 읽는 길이다(READ_SPEED로 재고 journal.test.tsx가 지킨다).
 * 막대와 숫자와 표는 모두 HEIGHTS에서, 본문의 셈은 STORY_FACTS에서 나온다. 숫자를 고치면 두 언어의 글과 이 표를 함께 고친다. */

/** 1분에 읽는 양(사진을 보는 시간까지) — 한국어는 빈칸을 뺀 글자, 영어는 낱말 */
export const READ_SPEED = { ko: 360, en: 205 } satisfies Record<Lang, number>

/** 밭과 만두의 셈 — 밭 80 × 50m, 두 발로 한 번에 덮는 폭 0.25m */
export const STORY_FACTS = {
  field: { length: 80, width: 50, step: 0.25 },
  /** 밟지 않고 남긴 줄, 부부가 밟은 줄(한 사람), 글쓴이가 밟은 줄 */
  rows: { left: 2, each: 96, mine: 6 },
  /** 거둔 밀(kg) — 남긴 두 줄, 밟은 줄 */
  harvest: { left: 6, trod: 1394 },
  flourRate: 0.7,
  sack: 20,
  /** 손만두 한 접시에 드는 밀가루(kg, 덧가루까지) */
  perPlate: 0.055,
  platesPerDay: 60,
  openDays: 6,
}

type Height = {
  date: string
  /** 남긴 두 줄과 밟은 줄의 키(cm) */
  left: number
  trod: number
  leftPhoto?: JournalBarId
  trodPhoto?: JournalBarId
}

export const HEIGHTS: Height[] = [
  { date: '2025-10-20', left: 0, trod: 0 },
  { date: '2025-11-28', left: 9, trod: 9, leftPhoto: 'left-11' },
  { date: '2025-12-28', left: 14, trod: 4, leftPhoto: 'left-12' },
  { date: '2026-01-28', left: 15, trod: 7, leftPhoto: 'left-01', trodPhoto: 'trod-01' },
  { date: '2026-02-28', left: 18, trod: 12, leftPhoto: 'left-02', trodPhoto: 'trod-02' },
  { date: '2026-03-28', left: 31, trod: 26, leftPhoto: 'left-03', trodPhoto: 'trod-03' },
  { date: '2026-04-28', left: 67, trod: 58, leftPhoto: 'left-04', trodPhoto: 'trod-04' },
  { date: '2026-05-28', left: 104, trod: 88, leftPhoto: 'left-05', trodPhoto: 'trod-05' },
  { date: '2026-06-11', left: 31, trod: 91 },
]

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** 좁은 칸의 달과 날 — 막대 아래와 기록표. 막대 아래에서는 폰이 달만 보인다 */
export const dayParts = ({ date, lang }: { date: string; lang: Lang }) => {
  const [, month, day] = date.split('-').map(Number)
  return lang === 'ko' ? { month: `${month}월`, day: `${day}일` } : { month: MONTHS[month - 1].slice(0, 3), day: String(day) }
}
/** 여백과 절정에 서는 날짜 — 영어는 본문처럼 달을 줄이지 않는다("Night, June 8" 곁에 "Jun 11"이 서지 않게) */
export const dayText = ({ date, lang }: { date: string; lang: Lang }) => {
  const [, month, day] = date.split('-').map(Number)
  return lang === 'ko' ? `${month}월 ${day}일` : `${MONTHS[month - 1]} ${day}`
}

/** 줄 끝에서 갈라지면 안 되는 말을 붙인다 — 이름과 '씨', 줄 끝에 홀로 남는 I */
export const bindWords = ({ text, lang }: { text: string; lang: Lang }) =>
  lang === 'ko' ? text.replace(/ (?=씨(?:[^가-힣]|[가는의]))/g, '\u00a0') : text.replace(/\bI (?=\w)/g, 'I\u00a0')

type Scene = { when: string; text: string[] }

export type StoryText = {
  title: string
  say: string
  /** 막대의 이름 — 남긴 두 줄의 키 */
  heights: string
  names: [string, string]
  opening: string[]
  frost: { title: string; kitchen: Scene; field: Scene; hand: string }
  bare: string
  rows: Scene & { title: string }
  quote: { text: string; who: string }
  /** 달마다 온 사진 — 28일의 키와 함께 선다 */
  spring: { date: string; text: string }[]
  rain: Scene
  peak: { left: string; trod: string; caption: string }
  after: string[]
  flour: Scene & { title: string }
  record: {
    title: string
    note: string
    caption: string
    head: [string, string, string, string]
    /** 그날 한 일 */
    did: Record<string, string>
    total: { caption: string; head: string; rows: (count: number) => string; all: string; sum: string; each: string }
  }
}

export const STORY: Record<Lang, StoryText> = {
  ko: {
    title: '밟지 않은 두 줄',
    say: '구례에서는 겨울에 사람이 밀밭에 들어가 밀을 밟는다. 정순호 씨는 해마다 두 줄만 밟지 않고 남긴다. 까닭을 물었더니 유월에 보면 안다고 했다.',
    heights: '밟지 않은 두 줄의 키',
    names: ['남긴 줄', '밟은 줄'],
    opening: [
      '밀밭은 밟으면 안 되는 곳인 줄 알았다. 푸른 잎이 줄지어 올라온 밭에 장화를 신고 들어가라고 했을 때, 나는 잘못 들은 줄 알고 다시 물었다.',
      '밭 주인 정순호 씨는 대답 대신 먼저 들어가 밭 가운데쯤에 대나무 막대 둘을 꽂았다. 건너편 끝까지 걸어가 다시 둘을 꽂으니 막대와 막대 사이에 밀이 두 줄 들어갔다. “이 두 줄은 놔둬요.” 나머지는 다 밟는다고 했다.',
      '왜 남기느냐고 묻자 그는 막대를 한 번 더 눌러 박으며, 아버지가 하던 대로 하는 것이고 해마다 누가 꼭 물어본다고 했다. 그날 두 줄의 키는 14센티미터였다. 나는 수첩에 그 숫자를 적었다.',
    ],
    frost: {
      title: '서리는 뿌리를 들어 올린다',
      kitchen: {
        when: '오전 9시',
        text: [
          '구례에는 두 시간 먼저 와 있었다. 지난해 12월 28일, 가게가 쉬는 일요일이었고, 만두피에 쓸 밀을 보러 내려간 길이었다. 용산에서 여섯 시 반 기차를 타고 내리니 아홉 시였다. 꽁꽁 언 땅은 밟아도 눌리지 않아서, 겉흙이 풀릴 때까지는 밭에 들어갈 수가 없었다.',
          '기다리는 동안 부엌에서 칼국수를 얻어먹었다. 정순호 씨의 아내 박영자 씨가 지난여름에 거둔 밀로 민 것으로, 면은 우리 가게 것보다 굵고 색이 짙었다. 간은 간장 하나였고 고명은 없었다. 박영자 씨는 밀을 서른 해 키웠지만 빵은 구워 본 적이 없다고 했다. 이 밭의 밀은 잘 부풀지 않는 대신 얇게 밀어도 찢어지지 않아서, 동네에서는 예부터 국수를 밀고 만두를 빚었다. 그 국수를 다 먹고 나서 만두피를 이 밀로 바꾸기로 했다.',
          '겨울 밭의 흙은 밤마다 부푼다. 흙 속의 물이 얼면서 바늘 같은 기둥으로 자라고, 그 기둥이 겉흙을 들어 올린다. 흙이 들리면 뿌리도 같이 들린다. 낮에 얼음이 녹으면 흙은 도로 내려앉지만 뿌리는 제자리로 돌아가지 못하고, 그 틈으로 찬바람이 든다. 봄에 누렇게 죽은 밀은 얼어 죽은 것보다 말라 죽은 것이 많다고 한다.',
        ],
      },
      field: {
        when: '오전 11시',
        text: [
          '서리가 걷히자 정순호 씨가 호미로 한 포기를 떴다. 잎은 멀쩡한데 뿌리 절반이 흙 밖에 나와 있었다. “여기 눌러 봐요.” 그 옆을 손끝으로 누르니 속이 비어 있던 흙이 그대로 푹 꺼졌다.',
          '밟기는 들뜬 흙을 발로 눌러 뿌리에 도로 붙여 주는 일이다. 밟힌 잎은 상한다. 상한 밀은 한동안 자라지 않고 그동안 곁에서 새 줄기를 내서, 한 알에서 한 줄기로 자랄 밀이 서너 줄기가 된다.',
          '듣고 나니 두 줄이 더 이상했다. 밟는 게 좋은 일이라면 두 줄은 손해를 보라고 남긴 셈이 아니냐고 했더니, 정순호 씨는 손해는 손해라고 했다. “두 줄 값이면 해마다 할 만해요.”',
        ],
      },
      hand: '뿌리를 떠 보여 준 손.',
    },
    bare: '왼쪽은 갈아만 둔 밭, 오른쪽은 밀이 난 밭. 오른쪽만 밟는다.',
    rows: {
      title: '한 줄은 80미터다',
      when: '오후 3시까지',
      text: [
        '밭은 길이가 80미터, 폭이 50미터다. 두 발로 한 번에 덮는 폭이 25센티미터이니 줄은 이백 줄이고, 두 줄을 빼면 백아흔여덟 줄을 걸어야 한다. 반 발짝씩 옆으로 걷기 때문에 한 줄에 이 분 반이 걸린다. 트랙터에 롤러를 달면 반나절에 끝나지만, 이 밭은 둑이 굽어 있어 기계가 모서리를 돌지 못한다. 예순일곱인 정순호 씨가 어릴 때는 동네 사람들이 한 줄로 서서 어깨를 붙이고 밟았고, 학교에서도 반 아이들을 데리고 나왔다고 한다.',
        '밟을 수 있는 시간도 짧다. 오전 열한 시가 되어야 겉흙이 풀리고, 오후 세 시가 넘으면 녹은 흙이 신에 달라붙어 밀이 뿌리째 뽑혀 나온다. 네 시간 동안 정순호 씨 부부가 아흔여섯 줄씩 밟았고 나는 여섯 줄을 밟았다. 옆걸음은 평소에 안 쓰던 근육을 써서 넷째 줄부터 정강이가 당겼다. 장화는 바닥이 닳은 것이 좋다. 새 장화는 홈이 깊어서 흙을 물고, 흙을 문 장화는 밀을 뽑는다.',
        '처음 두 줄은 발밑만 보았는데 셋째 줄부터 소리가 들렸다. 들뜬 흙은 마른 빵처럼 바스러지고, 이미 밟은 흙은 아무 소리도 내지 않는다. 소리가 나는 쪽으로 발을 옮기면 되니 줄을 따로 맞추지 않아도 된다. 앞에서 걷던 정순호 씨는 뒤를 한 번도 돌아보지 않고 소리만으로 내가 어디를 빼먹었는지 알았다.',
        '세 시에 밭을 나오며 돌아보니 누운 잎이 해를 되비춰 밭이 온통 은색이었고, 그 가운데 푸른 줄 두 개가 서 있었다. 밟은 밀은 4센티미터로 주저앉았고 남긴 밀은 그대로 14센티미터였다. 아무리 봐도 남긴 쪽이 잘될 것 같다고, 까닭을 한 번만 더 말해 달라고 했다. 정순호 씨는 둑에 앉아 장화의 흙을 털고 있었다.',
      ],
    },
    quote: { text: '“말로 하면 안 믿어요. 유월에 와서 봐요.”', who: '정순호, 예순일곱' },
    spring: [
      { date: '2026-01-28', text: '달마다 28일에 사진이 왔다. 두 줄과 그 옆 줄에 접자를 하나씩 세운 사진이고, 글은 없었다. 첫 사진에서는 두 줄만 밀밭 같았다. 밟은 쪽은 흙이 더 많이 보여서, 누가 실수로 밟고 간 화분 같기도 했다.' },
      { date: '2026-02-28', text: '주방 벽에 사진을 나란히 붙였다. 주방장이 지나가다가 어느 쪽이 우리 밀이냐고 묻기에 키 작은 쪽이라고 하자, 그 뒤로는 묻지 않았다. 눈이 한 번 내려 접자의 아래쪽 눈금이 묻혀 있었는데, 정순호 씨는 눈을 털지 않고 눈 위로 나온 길이에 묻힌 길이를 더해 적어 보냈다.' },
      { date: '2026-03-28', text: '둘 다 푸르러졌고, 밟은 줄이 따라붙어 차이가 5센티미터로 줄었다. 전화를 걸어 이제 같아지는 거냐고 물었다. “한 포기에 줄기가 몇인지 세어 봐요.” 비료를 뿌리는 중이라며 그 말만 하고 끊었다. 사진을 키워 세어 보니 밟은 쪽은 넷, 남긴 쪽은 둘이었다.' },
      { date: '2026-04-28', text: '이삭이 나오면서 다시 벌어졌다. 남긴 두 줄은 이삭도 먼저 내밀었다. 키가 큰 만큼 볕을 먼저 받는다. 이대로라면 밟은 우리가 틀린 것 같았고, 여섯 줄이라도 걸은 다리가 억울했다.' },
      { date: '2026-05-28', text: '내 허리를 넘는 키다. 사진 속의 두 줄은 밭 위로 솟은 울타리 같았고 이삭도 굵어 보였다. 차이는 16센티미터로 가장 크게 벌어졌다. 나는 처음으로 답장을 보내, 내년에는 다 남기면 안 되느냐고 물었다. 읽었다는 표시만 뜨고 답은 오지 않았다.' },
    ],
    rain: {
      when: '6월 8일 밤',
      text: [
        '장마는 두 주쯤 남아 있었다. 열하루에 베기로 날을 잡아 두고 기차표도 끊어 두었다. 다 익은 밀이 비를 오래 맞으면 이삭에 달린 채로 싹이 튼다. 싹이 튼 밀은 빻아서 반죽해도 힘이 없어, 국수는 끊어지고 만두피는 찢어진다. 그래서 익은 날부터 장마가 오는 날까지, 길어야 열흘 안에 베어야 한다.',
        '그 사흘 전 밤에 비가 왔다. 구례에 47밀리미터가 내렸고 새벽에는 바람이 불었다는 것을 아침 뉴스로 알았다. 성수동은 조용했다.',
        '사진은 오지 않았다. 표를 바꿀까요 하고 물었더니 이번에는 답이 왔다. “그냥 와요.”',
        '열하루 아침 아홉 시, 둑에 올라서서 밭을 내려다보았다. 대나무 막대 네 개는 겨울에 꽂은 자리에 그대로 서 있었다. 막대 사이에 접자를 세웠다.',
      ],
    },
    peak: { left: '밟지 않은 두 줄의 키', trod: '같은 날, 바로 옆 밟은 줄', caption: '뒤에 선 것과 앞에 누운 것. 같은 비를 맞았다.' },
    after: [
      '두 줄은 누워 있었다. 104센티미터까지 자란 밀이 북쪽으로 쓰러져 서로를 깔고 있었고, 접자가 가리킨 31은 3월 28일의 키와 같은 숫자였다. 바로 옆의 밟은 줄은 같은 비와 같은 바람을 맞고 서 있었다.',
      '정순호 씨가 두 포기를 뽑아 밑동을 내밀었다. 남긴 밀은 이쑤시개만 하고 밟은 밀은 나무젓가락만 했다. 겨울에 주저앉은 밀은 키를 키우지 못하는 동안 뿌리와 밑동을 키운다. 두 줄은 한 번도 주저앉은 적이 없어서 위로만 자랐다.',
      '반년 동안 나는 키만 재고 있었다. 접자로 잴 수 있는 것이 그것뿐이었다.',
    ],
    flour: {
      title: '밀가루는 마흔아홉 포대다',
      when: '12월, 성수동',
      text: [
        '그날 1,400킬로그램을 거뒀다. 누운 두 줄에서도 6킬로그램이 나와 함께 자루에 담았다. 갓 벤 밀은 바로 빻지 않는다. 두 달을 말려 두었다가 8월에 빻으니 밀가루 980킬로그램, 20킬로그램짜리 포대로 마흔아홉 개가 나왔다. 우리 가게는 손만두를 하루 예순 접시쯤 내고 한 주에 한 포대를 뜯으니, 밭 하나로 마흔아홉 주의 만두를 빚는 셈이다.',
        '빻는 날에는 나도 내려갔다. 많이 거른 가루와 덜 거른 가루를 양 손바닥에 놓고 비벼 보니, 덜 거른 쪽에서 볕에 말린 이불 냄새가 나서 그것으로 정했다.',
        '지금 찜기에 올라가 있는 손만두가 그 밀이다. 피가 새하얗지 않고 옅은 회색이 돈다. 오래된 반죽이냐고 묻는 손님에게는 밀을 벤 날짜가 적힌 빈 포대를 보여 준다.',
        '이번 달 27일 일요일에 다시 구례에 간다. 올해는 막대를 내가 꽂기로 했다.',
      ],
    },
    record: {
      title: '밭의 기록',
      note: '키는 접자로 잰 줄마다 세 곳의 가운데 값이다. 10월과 11월은 정순호 씨의 영농 일지에서 옮겼다. 12월 28일에 밟은 줄은 밟은 직후에 쟀다.',
      caption: '잰 날마다 남긴 두 줄과 밟은 줄의 키',
      head: ['잰 날', '남긴 줄, cm', '밟은 줄, cm', '차이'],
      did: { '2025-10-20': '씨를 뿌렸다', '2025-12-28': '밟았다', '2026-06-11': '베었다' },
      total: { caption: '거둔 밀의 무게', head: '거둔 밀', rows: (count) => `${count}줄`, all: '합 200줄', sum: '모두', each: '한 줄에' },
    },
  },
  en: {
    title: 'Two rows\nleft standing',
    say: 'Every winter in Gurye, farmers walk on their young wheat, row by row. Each year Jeong Sunho leaves two rows alone. I asked him why. Come back in June, he said, and you’ll see.',
    heights: 'Height of the two rows',
    names: ['Left alone', 'Trodden'],
    opening: [
      'I had always thought a wheat field was a place you kept off. So when I was handed a pair of boots and told to walk into one, straight across the young green rows, I assumed I had misheard, and asked again.',
      'Jeong Sunho, who owns the field, answered by going in ahead of me. Near the middle he pushed two bamboo poles into the soil, walked to the far end and set two more. Exactly two rows of wheat ran between them. “Leave those two,” he said. Everything else we were going to walk on.',
      'I asked what the two rows were for. He gave the nearest pole one more shove. His father had done it this way, he said, and every year somebody asks. The two rows stood 14 centimeters tall that day. I wrote the number in my notebook.',
    ],
    frost: {
      title: 'Frost lifts the roots',
      kitchen: {
        when: '9 a.m.',
        text: [
          'I had reached Gurye two hours before that. It was December 28 last year, a Sunday, when the shop is closed, and I had come down to look at wheat for our dumpling skins. The 6:30 train from Yongsan gets in at nine. But ground that is frozen hard won’t give under a boot, and until the top layer thawed there was nothing to do in the field.',
          'So I waited in the kitchen, over a bowl of knife-cut noodles. Park Youngja, who is married to Sunho, had rolled them from last summer’s wheat. They were thicker than ours and darker, seasoned with soy sauce and served with nothing on top. In thirty years of growing wheat, she told me, she has never baked a loaf of bread. Wheat from this field barely rises. What it does is roll out thin without tearing, which is why people around here have always made noodles and dumplings with it. By the time I finished the bowl I had decided to change our flour.',
          'Winter soil swells every night. The water in it freezes into columns as thin as needles, and the columns push the surface up, roots and all. By day the ice melts and the soil settles back, but the roots don’t. They hang in the gap, and cold air gets in. Much of the wheat found yellow and dead in spring, I was told, did not freeze. It dried out.',
        ],
      },
      field: {
        when: '11 a.m.',
        text: [
          'Once the frost had cleared, Sunho lifted a single plant with a hand hoe. The leaves looked perfectly healthy. Half the roots were out in the air. “Press here,” he said. I put a finger on the ground beside it and the crust, hollow underneath, gave way.',
          'Treading is how you put the roots back. You press the lifted soil down onto them with your own weight. It bruises the leaves, and bruised wheat stops growing for a while. In the meantime it sends up new shoots from the base, so a seed that would have made one stem makes three or four.',
          'Which made the two rows stranger still. If treading was good for wheat, weren’t those two being set up to lose? They were, he said. “For what two rows cost me, it’s worth doing every year.”',
        ],
      },
      hand: 'The hand that dug up the roots for me.',
    },
    bare: 'Bare plowed soil on the left, wheat on the right. Only the right side gets walked on.',
    rows: {
      title: 'One row is 80 meters',
      when: 'Until 3 p.m.',
      text: [
        'The field is 80 meters long and 50 wide. A pair of boots side by side covers 25 centimeters, so that makes two hundred rows, or one hundred and ninety-eight once you leave out two. You go sideways, half a step at a time, and a row takes two and a half minutes. A tractor with a roller would finish in half a day, but the bank curves here and a machine can’t turn in the corners. Sunho is sixty-seven. When he was a boy the whole village did it, standing in a line with their shoulders touching, and the school sent its classes out to help.',
        'There isn’t much time to do it in. The surface doesn’t thaw until eleven, and after three the wet soil sticks to your boots and pulls the wheat out by the roots. In those four hours Sunho and Youngja did ninety-six rows each. I did six. Walking sideways works muscles I never use, and by the fourth row my shins ached. The best boots for this are worn-out ones. New soles have deep treads, deep treads hold soil, and boots that hold soil pull up wheat.',
        'For the first two rows I watched my feet. Somewhere in the third I began to hear it. Lifted soil crackles like stale bread, and soil that has been walked on makes no sound at all. You don’t need a line to follow. You just step toward the noise. Sunho, ahead of me, never once looked back, and he knew from the sound alone which spots I had missed.',
        'When we came out at three I turned around. The flattened leaves were throwing back the light, and the whole field had gone silver except for two green stripes standing in the middle. The trodden wheat had sunk to 4 centimeters. The two rows were still at 14. They looked like the ones that would do well, and I asked him, one last time, to tell me why. He was sitting on the bank, knocking the mud off his boots.',
      ],
    },
    quote: { text: '“You wouldn’t believe me. Come\u00a0and\u00a0look in June.”', who: 'Jeong Sunho, sixty-seven' },
    spring: [
      { date: '2026-01-28', text: 'A photo came on the 28th of every month: two folding rulers, one standing in the two rows and one in the row beside them, and no message. In the first, only the two rows looked like a wheat field. The trodden side was mostly soil, like a flowerpot somebody had stepped on by accident.' },
      { date: '2026-02-28', text: 'I taped the photos up in a line on the kitchen wall. Our head cook asked which side was ours. The short side, I said, and he didn’t ask again. It had snowed, and the bottom of each ruler was buried. Sunho hadn’t brushed the snow away. He had measured what showed, added what was under it, and sent me the sum.' },
      { date: '2026-03-28', text: 'Both sides had turned properly green, and the trodden row had closed the gap to 5 centimeters. I called to ask whether they were going to end up the same. “Count the stems on one plant,” he said. He was spreading fertilizer, and hung up. I enlarged the photo and counted: four on the trodden side, two on the other.' },
      { date: '2026-04-28', text: 'The ears came out and the gap opened again. The two rows had put theirs out first. The taller you are, the sooner you get the sun. It was starting to look as if walking on the rest had been a mistake, and my shins felt cheated, six rows or not.' },
      { date: '2026-05-28', text: 'By now they would have come past my waist. In the photo the two rows stood up out of the field like a fence, and their ears looked fatter. The gap was 16 centimeters, the widest yet. For the first time I wrote back. Couldn’t we leave all of it alone next year? The message was marked as read. No answer came.' },
    ],
    rain: {
      when: 'Night, June 8',
      text: [
        'The monsoon was about two weeks off. We had settled on the eleventh for the harvest, and I had my train ticket. If ripe wheat stays wet too long it sprouts in the ear, and sprouted wheat makes flour with no strength in it. Noodles snap. Dumpling skins tear. So between the day it ripens and the day the rains arrive you have ten days at most to cut it.',
        'It rained three nights before. Gurye had 47 millimeters, and wind toward dawn. I learned that from the morning news. In Seongsu-dong the night had been quiet.',
        'No photo came. I asked whether I should change my ticket, and this time he answered. “Just come.”',
        'At nine in the morning on the eleventh I stood on the bank and looked down at the field. All four bamboo poles were where he had put them in winter. I stood the ruler up between them.',
      ],
    },
    peak: { left: 'Height of the two rows we left alone', trod: 'Same day, the trodden row right beside them', caption: 'Some of it stood and some of it lay down. The same rain fell on both.' },
    after: [
      'The two rows were lying down. Wheat that had grown to 104 centimeters had gone over to the north and lay piled on itself, and the ruler said 31, the same number as on March 28. The row beside it had been through the same rain and the same wind, and it was standing.',
      'Sunho pulled up two plants and held out the bases. The one we had left alone was as thick as a toothpick, the one we had walked on as thick as a wooden chopstick. Wheat that gets pressed down in winter can’t put on height, so it puts on roots and stem instead. The two rows had never once been pressed down, and all they had done was go up.',
      'For half a year I had been measuring height. It was the only thing a ruler could measure.',
    ],
    flour: {
      title: 'Forty-nine sacks of flour',
      when: 'December, Seongsu-dong',
      text: [
        'We brought in 1,400 kilograms that day. Even the two fallen rows gave 6, and they went into the sacks with the rest. New wheat isn’t milled right away. It dried for two months, and in August it became 980 kilograms of flour, or forty-nine sacks of 20 kilograms. The shop makes about sixty plates of dumplings a day and opens one sack a week, so one field is forty-nine weeks of dumplings.',
        'I went down for the milling too, and rubbed finely sifted flour in one palm and coarser flour in the other. The coarser one smelled like a quilt that had been out in the sun, so we took that.',
        'The dumplings in the steamer right now are made from that wheat. The skins aren’t bright white. There is a little gray in them. When a customer asks whether the dough is old, we bring out an empty sack with the day the wheat was cut written on it.',
        'On Sunday, December 27, I’m going back to Gurye. This year I get to set the poles.',
      ],
    },
    record: {
      title: 'The field record',
      note: 'Each height is the middle of three readings along the row. October and November come from Sunho’s farm diary. On December 28 the trodden row was measured right after we walked on it.',
      caption: 'Height of the two rows and of the trodden row on each day',
      head: ['In cm', '2 rows', 'Trodden', 'Gap'],
      did: { '2025-10-20': 'sown', '2025-12-28': 'trodden', '2026-06-11': 'cut' },
      total: { caption: 'Weight of the harvest', head: 'Harvest', rows: (count) => `${count} rows`, all: 'All 200', sum: 'Total', each: 'Per row' },
    },
  },
}

/** 처음부터 끝까지 읽는 글 — 막대·표·사진 설명은 세지 않는다 */
export const storyWords = (lang: Lang) => {
  const { title, say, opening, frost, rows, quote, spring, rain, after, flour } = STORY[lang]
  return [title, say, ...opening, frost.title, ...frost.kitchen.text, ...frost.field.text, rows.title, ...rows.text, quote.text, ...spring.map(({ text }) => text), ...rain.text, ...after, flour.title, ...flour.text]
}
