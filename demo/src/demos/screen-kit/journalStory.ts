import type { Lang } from '../../i18n'
import type { JournalPhotoId } from '../../shared/journalPhotos'

/* 12월호의 8분 글 — 「겨울에는 밀을 밟는다」. 글은 손만두가 나올 때까지 읽는 길이다(READ_SPEED로 재고 journal.test.tsx가 지킨다).
 * 본문의 셈은 STORY_FACTS에서 나온다. 숫자를 고치면 두 언어의 글과 이 표를 함께 고친다. */

/** 1분에 읽는 양(사진을 보는 시간까지) — 한국어는 빈칸을 뺀 글자, 영어는 낱말 */
export const READ_SPEED = { ko: 320, en: 205 } satisfies Record<Lang, number>

/** 밭과 만두의 셈 — 밭 80 × 50m, 두 발로 한 번에 덮는 폭 0.25m */
export const STORY_FACTS = {
  field: { length: 80, width: 50, step: 0.25 },
  /** 거둔 밀과 빻고 남은 밀가루(kg) */
  wheat: 1400,
  flourRate: 0.7,
  sack: 20,
  /** 손만두 한 접시에 드는 밀가루(kg, 덧가루까지) */
  perPlate: 0.055,
  platesPerDay: 60,
  openDays: 6,
  myRows: 6,
}

/** 읽는 동안 나온 음식 — 삶는 시간(분)이 그 자리이고, 사진의 폭도 그 비를 따른다 */
export type Served = 3 | 6 | 8

export type StoryBlock =
  | { kind: 'p'; text: string }
  | { kind: 'h2'; text: string }
  | { kind: 'photo'; photo: JournalPhotoId; width: 'text' | 'wide' | 'full'; caption: string }
  | { kind: 'served'; minutes: Served }

const p = (text: string): StoryBlock => ({ kind: 'p', text })
const h2 = (text: string): StoryBlock => ({ kind: 'h2', text })
const served = (minutes: Served): StoryBlock => ({ kind: 'served', minutes })
const photo = (id: JournalPhotoId, width: 'text' | 'wide' | 'full', caption: string): StoryBlock => ({ kind: 'photo', photo: id, width, caption })

export const STORY: Record<Lang, StoryBlock[]> = {
  ko: [
    p('밀밭은 밟으면 안 되는 곳인 줄 알았다. 푸른 잎이 줄지어 올라온 밭에 신발을 신고 들어가라고 했을 때, 나는 잘못 들은 줄 알고 다시 물었다. 밭 주인 정순호 씨는 대답 대신 먼저 들어갔다. 밀이 난 줄 위에 두 발을 나란히 놓고, 반 발짝씩 옆으로 옮기며 걸었다. 지나간 자리에는 잎이 납작하게 누워 있었다.'),
    p('지난해 12월 28일, 가게가 쉬는 일요일이었다. 만두피에 쓸 밀을 보러 가는 길이었다. 용산에서 여섯 시 반 기차를 타고 구례에 닿으니 아홉 시였다. 밭에는 서리가 하얗게 내려 있었고, 장화를 빌려 신은 뒤에도 한참을 기다려야 했다. 꽁꽁 언 땅은 밟아도 눌리지 않는다. 열한 시가 되어 겉흙이 풀리고 물기가 가시자 정순호 씨가 장갑을 꼈다. 세 시가 넘으면 녹은 흙이 신에 달라붙어 밀이 뿌리째 뽑혀 나온다. 하루에 밟을 수 있는 시간은 그 사이 네 시간이다.'),
    photo('fog', 'full', '아홉 시의 아래쪽 들. 넓은 이쪽은 트랙터로 누른다.'),
    p('기다리는 두 시간 동안 부엌에서 칼국수를 얻어먹었다. 정순호 씨의 아내 박영자 씨가 지난여름에 거둔 밀로 민 것이었다. 면은 우리 가게 것보다 굵고 색이 짙었다. 간은 간장 하나로 했고 고명은 없었다. 박영자 씨는 밀을 서른 해 키웠지만 빵은 구워 본 적이 없다고 했다. 이 밭의 밀은 잘 부풀지 않는다. 대신 얇게 밀어도 찢어지지 않아서, 동네에서는 예부터 국수를 밀고 만두를 빚었다. 만두피를 이 밀로 바꾸기로 한 것은 그 국수를 다 먹고 나서다.'),
    h2('서리는 뿌리를 들어 올린다'),
    p('겨울 밭의 흙은 밤마다 부푼다. 흙 속의 물이 얼면서 바늘 같은 기둥으로 자라고, 그 기둥이 겉흙을 들어 올린다. 흙만 올라가는 것이 아니다. 10월 20일에 뿌린 밀은 이때 잎이 서너 장, 뿌리는 손가락 하나 길이다. 흙이 들리면 뿌리도 같이 들린다. 낮에 얼음이 녹으면 흙은 도로 내려앉지만 뿌리는 제자리로 돌아가지 못한다. 흙과 뿌리 사이에 빈틈이 생기고, 그 틈으로 찬바람이 든다. 봄에 누렇게 죽은 밀은 얼어 죽은 것보다 말라 죽은 것이 많다고 한다.'),
    p('정순호 씨가 호미로 한 포기를 떠서 보여 주었다. 잎은 멀쩡한데 뿌리 절반이 흙 밖에 나와 있었다. 그 옆을 손끝으로 눌렀더니 겉이 푹 꺼졌다. 속이 비어 있다는 뜻이었다.'),
    p('그래서 밟는다. 들뜬 흙을 발로 눌러 뿌리에 도로 붙여 주는 일이다. 밟히면 잎이 상하는데, 상한 밀은 키를 키우는 대신 곁에서 새 줄기를 낸다. 한 알에서 한 줄기로 자랄 밀이 서너 줄기가 된다. 줄기마다 이삭이 하나씩 달리니 밟은 밭이 밟지 않은 밭보다 더 많이 낸다. 너무 일찍 자란 밀도 밟는다. 따뜻한 가을에 웃자란 밀은 속이 물러서 첫 추위에 쓰러지는데, 한 번 밟혀 주저앉은 밀은 그 자리에서 버틴다.'),
    served(3),
    h2('한 줄은 80미터다'),
    p('밭은 길이가 80미터, 폭이 50미터다. 두 발로 한 번에 덮는 폭이 25센티미터이니 다 밟으려면 이백 줄을 걸어야 한다. 이백 줄이면 16킬로미터다. 반 발짝씩 걷기 때문에 한 줄에 이 분 반이 걸리고, 갔다가 돌아오면 오 분이다. 하루 네 시간을 쉬지 않고 걸어야 백 줄 가까이 밟는다. 그래서 혼자서는 이틀 일이다.'),
    p('트랙터에 롤러를 달면 반나절에 끝난다. 정순호 씨도 아래쪽 넓은 밭은 그렇게 한다. 이 밭은 둑이 굽어 있어서 기계가 모서리를 돌지 못한다. 예순일곱인 그가 어릴 때는 동네 사람들이 한 줄로 서서 어깨를 붙이고 밟았고, 학교에서도 반 아이들을 데리고 나왔다고 한다. 지금은 부부 둘이 나온다. 사람이 더 오면 그만큼 일찍 끝난다.'),
    p('나는 여섯 줄을 밟았다. 처음 두 줄은 발밑만 보았다. 셋째 줄부터 소리가 들렸다. 들뜬 흙은 마른 빵처럼 바스러지고, 이미 밟은 흙은 아무 소리도 내지 않는다. 소리가 나는 쪽으로 발을 옮기면 되니 줄을 따로 맞추지 않아도 된다. 앞에서 걷던 정순호 씨는 한 번도 뒤를 돌아보지 않았는데, 소리만 듣고 내가 어디를 빼먹었는지 알았다.'),
    p('넷째 줄부터 정강이가 당겼다. 옆걸음은 평소에 안 쓰던 근육을 쓴다. 잘 밟는 법을 물었더니 무거운 사람이 유리하다는 답이 돌아왔다. 다만 장화는 바닥이 닳은 것을 신어야 한다. 새 장화는 홈이 깊어서 흙을 물고, 흙을 문 장화는 밀을 뽑는다. 빌려 신은 장화의 바닥을 뒤집어 보니 고무신처럼 매끈했다.'),
    photo('half', 'wide', '왼쪽은 갈아만 둔 밭, 오른쪽은 밀이 난 밭. 오른쪽만 밟는다.'),
    p('여섯 줄을 걷는 데 이십 분이 걸렸다. 내가 밟은 땅은 120제곱미터, 밭의 백분의 삼이다. 돌아보니 걸어온 자리만 빛이 달랐다. 누운 잎이 해를 되비춰 밭에 은색 줄이 여섯 개 나 있었다. 사흘이면 잎이 다시 일어서서 어디를 밟았는지 모르게 된다고 했다.'),
    h2('유월에는 열흘 안에 벤다'),
    p('밟힌 밀은 그대로 겨울을 난다. 3월에 다시 푸르러지고, 4월 말에 이삭을 내밀고, 5월이 가면서 누렇게 변한다. 그동안 정순호 씨에게서 사진이 다섯 번 왔다. 마지막 사진에는 글이 없었다. 이삭이 고개를 숙인 사진이었고, 내려오라는 말이었다.'),
    photo('ripe', 'text', '6월 초의 같은 밭. 손을 얹으면 이삭이 마른 소리를 낸다.'),
    p('장마가 오기 전에 베어야 한다. 다 익은 밀이 비를 맞으면 이삭에 달린 채로 싹이 튼다. 싹이 튼 밀은 빻아서 반죽해도 힘이 없어, 국수는 끊어지고 만두피는 찢어진다. 다 익은 날부터 비가 오는 날까지, 길어야 열흘이다. 올해는 6월 11일에 베었다. 1,400킬로그램이 나왔다. 넉넉한 해는 아니라고 했다.'),
    p('밀은 빻으면 줄어든다. 껍질과 씨눈을 덜어 내고 나면 열에 일곱이 남는다. 980킬로그램, 20킬로그램짜리 포대로 마흔아홉 개다. 갓 벤 밀은 바로 빻지 않는다. 두 달을 말려 두었다가 8월에 빻았고, 우리 주방에는 9월 첫날부터 올라온다.'),
    served(6),
    p('빻는 날에는 나도 내려갔다. 방앗간은 밭에서 차로 십 분 거리에 있다. 밀은 쇠 롤러 사이를 여러 번 지나며 조금씩 벌어지고, 그때마다 체가 껍질을 걸러 낸다. 곱게 거를수록 하얘지지만 향은 빠진다. 많이 거른 가루와 덜 거른 가루를 양 손바닥에 놓고 비벼 보았다. 덜 거른 쪽에서 볕에 말린 이불 냄새가 났다. 그것으로 정했다.'),
    h2('밭 하나가 마흔아홉 주'),
    p('우리 가게는 이 밀을 만두피에만 쓴다. 국수에는 여러 곳의 밀을 섞는다. 만두피는 밀가루와 물과 소금뿐이라 밀 맛이 숨을 데가 없다. 색도 새하얗지 않다. 껍질이 조금 섞여 있어서 찌고 나면 옅은 회색이 돈다. 처음 온 손님은 오래된 반죽이 아니냐고 묻는다. 그러면 밭 이름과 밀을 벤 날짜가 적힌 빈 포대를 보여 준다.'),
    p('손만두 한 접시에는 여섯 개가 오르고, 밀가루는 덧가루까지 55그램이 든다. 하루에 예순 접시쯤 나간다. 일주일에 엿새를 여니 한 주에 20킬로그램, 딱 한 포대다. 마흔아홉 포대면 마흔아홉 주. 9월에 뜯기 시작했으니 내년 8월 초면 바닥이 보일 것이고, 그 무렵에 새로 빻은 밀이 올라온다. 누가 맞춘 것도 아닌데 밭 하나가 만두의 한 해가 된다.'),
    photo('dough', 'wide', '9월 밀가루로 뭉친 만두피 반죽. 덧가루까지 한 접시에 55그램이 든다.'),
    p('계산을 하나 더 해 보았다. 이백 줄에서 980킬로그램이 나왔으니 한 줄에 밀가루 4.9킬로그램, 손만두로 아흔 접시쯤이다. 내가 걸은 여섯 줄이면 오백사십 접시, 아흐레 동안 파는 양이다. 이십 분을 걷고 아흐레 치를 얻은 셈인데, 나머지 백아흔네 줄은 정순호 씨 부부가 걸었다.'),
    p('이번 달 27일 일요일에도 구례에 간다. 장화는 이번에 새로 샀고, 바닥이 닳으라고 한 달째 주방에서 신고 있다. 지금 찜기에 올라가 있는 손만두는 지난겨울에 밟은 그 밭의 밀이다. 여기까지 읽었으면 팔 분이 거의 다 되었을 것이다. 고개를 들어도 좋다.'),
    served(8),
  ],
  en: [
    p('I had always taken it that a wheat field was a place you kept your feet out of. So when I was told to put my boots on and walk straight into one, over rows of young green leaves, I thought I had misheard and asked again. Jeong Sunho, whose field it is, answered by going in first. He set both feet side by side on a row of wheat and moved along it sideways, half a step at a time. Behind him the leaves lay flat.'),
    p('It was Sunday, December 28 last year, a day the shop is closed, and I had gone to look at wheat for our dumpling skins. I had taken the 6:30 train from Yongsan, and it was nine when I got to Gurye, at the foot of Jirisan. The field was white with frost. I borrowed a pair of boots and then we stood about for a long time, because ground that is frozen solid will not press down however hard you tread. At eleven, when the surface had thawed and the wet had gone out of it, he pulled on his gloves. After three the thawed soil starts to stick to your boots, and the wheat comes up with it, roots and all. That leaves four hours a day.'),
    photo('fog', 'full', 'The lower field at nine. This wide side is done by tractor.'),
    p('We spent the two hours of waiting in the kitchen, over a bowl of knife-cut noodles. His wife, Park Youngja, had rolled them from the wheat they cut that summer. They were thicker than the ones we serve and darker. The seasoning was soy sauce and nothing else, and there was no topping. She has grown wheat for thirty years, she said, and never once baked a loaf of bread. The wheat from this field does not rise much. What it does do is roll out thin without tearing, so people here have always made noodles and dumplings with it. I decided to change the flour for our dumpling skins when I had finished that bowl.'),
    h2('Frost lifts the roots'),
    p('In winter the soil of a field swells every night. The water in it freezes, grows into columns as fine as needles, and the columns lift the surface. They do not lift only the soil. Wheat sown on October 20 has three or four leaves by now, and roots about as long as a finger. When the soil goes up, the roots go up with it. By day the ice melts and the soil settles again, but the roots cannot find their way back to where they were. A gap opens between root and soil, and cold wind gets in. People here say that most of the wheat you find yellow and dead in spring did not freeze. It dried out.'),
    p('He dug up one plant with a hand hoe to show me. The leaves looked perfectly well, and half the roots were out in the air. I pressed the ground next to it with a fingertip and the crust gave way. There was nothing underneath.'),
    p('So you walk on it. You push the lifted soil down with your feet until it holds the roots again. The leaves get hurt, and wheat that has been hurt puts out new stems at its side instead of growing taller. A seed that would have made one stem makes three or four. Each stem carries one ear, which is why a field that has been walked on gives more than one that has not. Wheat that has come up too fast gets the same treatment. After a warm autumn it is tall and soft inside, and the first real cold knocks it over. Wheat that has already been pressed down once stays where it is.'),
    served(3),
    h2('One row is 80 meters'),
    p('The field is 80 meters long and 50 wide. Two feet side by side cover 25 centimeters, so doing all of it means walking two hundred rows. Two hundred rows is 16 kilometers. In half steps one row takes two and a half minutes, and there and back is five. If you walk for all four hours without stopping, you get through nearly a hundred. For one person that is two days of work.'),
    p('Hitch a roller to a tractor and it is done by lunch. That is how he does the big field further down. Up here the bank curves, and the machine cannot get round the corners. He is sixty-seven. When he was a boy the whole village stood in one line, shoulder to shoulder, and trod the fields together, and the school brought its classes out to help. Now it is he and his wife. If anyone else turns up, they finish that much sooner.'),
    p('I did six rows. For the first two I looked at nothing but my feet. From the third I began to hear it. Lifted soil breaks under you like dry bread, and soil that has already been pressed makes no sound at all. You only have to move your feet toward the noise, and the line looks after itself. He was walking ahead of me and never once turned round, but he knew from the sound exactly where I had missed.'),
    p('From the fourth row my shins began to ache. Walking sideways uses muscles you did not know about. I asked what the trick was, and was told that it helps to be heavy. The boots matter too. They have to be worn smooth. New ones have deep treads that bite into the soil, and boots that bite pull the wheat up. I turned over the pair I had borrowed. The soles were as flat as a slipper.'),
    photo('half', 'wide', 'Plowed ground on the left, wheat on the right. Only the right side gets walked on.'),
    p('The six rows took me twenty minutes. That is 120 square meters, three percent of the field. When I looked back, the light was different where I had been. The flattened leaves threw the sun back, and six silver stripes ran down the field. In three days, he said, the leaves would be standing again and nobody would be able to tell where I had walked.'),
    h2('In June there are ten days to cut it'),
    p('Pressed down, the wheat gets through the winter. In March it turns green again, at the end of April the ears come out, and as May goes by it yellows. In that time he sent me five photos. The last one came without a message. It showed the ears with their heads bent, and it meant come down.'),
    photo('ripe', 'text', 'The same field in early June. Lay a hand on it and the ears rustle.'),
    p('It has to be cut before the monsoon. If ripe wheat is rained on, it sprouts while it is still on the ear. You can mill sprouted wheat, but the dough has no strength. Noodles made with it break, and dumpling skins tear. From the day it is ripe to the day the rain comes there are ten days at the most. This year he cut on June 11. The field gave 1,400 kilograms. Not a generous year, he said.'),
    p('Wheat shrinks when you mill it. Take away the bran and the germ, and seven parts in ten are left. That is 980 kilograms, or forty-nine sacks of twenty. You do not mill it fresh from the field either. It was left to dry for two months and milled in August, and it has been coming up to our kitchen since the first of September.'),
    served(6),
    p('I went down for the milling. The mill is ten minutes from the field by car. The wheat passes between steel rollers again and again, opening a little more each time, and after every pass a sieve takes out some of the bran. The more you sift, the whiter it gets, and the less it smells of anything. I rubbed some of the fine flour into one palm and some of the coarser into the other. The coarser one smelled like bedding that has been out in the sun. That was the one we took.'),
    h2('One field, forty-nine weeks'),
    p('We use this wheat for dumpling skins and nothing else. The noodles are made from a blend of several farms. A dumpling skin is flour, water and salt, so there is nowhere for the taste of the wheat to hide. It is not pure white either. A little of the bran is still in there, and once steamed the skins have a pale gray cast. New customers ask whether the dough is old. We show them an empty sack, with the name of the field and the day it was cut written on it.'),
    p('A plate of dumplings is six, and it takes 55 grams of flour, counting what goes on the board. We sell about sixty plates a day. We are open six days, so a week comes to 20 kilograms, which is one sack exactly. Forty-nine sacks, forty-nine weeks. We opened the first one in September, so the last should run low in early August, and that is when the new flour arrives. Nobody planned it, but one field makes our dumplings for a year.'),
    photo('dough', 'wide', 'Dough for the skins, made with the September flour. A plate takes 55 grams, counting what stays on the board.'),
    p('I did one more sum. Two hundred rows gave 980 kilograms, so one row is 4.9 kilograms of flour, or about ninety plates. My six rows make five hundred and forty plates, which is what we sell in nine days. Twenty minutes of walking for nine days of dumplings sounds like a bargain, until you remember that he and his wife walked the other hundred and ninety-four.'),
    p('I am going back to Gurye this Sunday, the 27th. This time I have bought my own boots, and I have been wearing them in the kitchen for a month to get the soles down. The dumplings in the steamer now are from the field we walked on last winter. If you have read this far, your eight minutes are nearly up. You can lift your head.'),
    served(8),
  ],
}
