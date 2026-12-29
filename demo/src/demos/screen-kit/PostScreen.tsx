import { useRef, useState } from 'react'
import { AuthorLine, Avatar, CommentThread, Composer, LikeToggle, PhotoStrip, ReactionBar, hiddenComments, toggleLike, type CommentItem } from '@skills/screen-kit/assets/ScreenKitCommunity'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { POSTS, postPhoto } from './communityData'

/* 글 상세 — 읽는 사람이 여기서 가장 자주 묻는 것은 "그 집 어때?"다. 후기에서는 사진이 글보다 먼저 답하므로 사진이 가장 크다.
 * 상단 바(뒤로) → 분류 글자 + 제목 24/600(글 제목이 곧 화면 제목이라 바에 넣지 않는다) → 작성자 줄(사진이 없어 회색 원 + 사람 선 아이콘) →
 * 사진 3장 가로 줄(한 장이 화면 폭의 86%, "1/3") → 본문 → 반응 막대(공감 토글 · 댓글 수 · 저장·공유) → 띠 → 댓글(아바타 32, 답글 24 + "글쓴이") →
 * "댓글 N개 더 보기" → 댓글 입력 바(반응 막대가 바 높이만큼 올라간 뒤에만 아래에 붙는다 — 공감 버튼을 가리지 않는다).
 * 공감 수·댓글 수는 목록과 같은 견본(communityData.ts)에서 온다 */

const POST = POSTS.find((post) => post.id === 'kalguksu') ?? POSTS[0]

type Reply = { id: string; name: string; writer?: boolean; place: [string, string]; ago: [string, string]; body: [string, string]; likes: number }
type Thread = Reply & { replies?: Reply[] }

const THREADS: Thread[] = [
  {
    id: 'c1',
    name: '성산동산책',
    place: ['망원2동', 'Mangwon 2'],
    ago: ['38분 전', '38 min ago'],
    body: ['혹시 주차할 데 있나요? 부모님 모시고 가 보려고요.', 'Is there parking? I’d like to take my parents.'],
    likes: 1,
    replies: [{ id: 'c1r', name: '국수좋아', writer: true, place: ['망원2동', 'Mangwon 2'], ago: ['31분 전', '31 min ago'], body: ['가게 앞은 어렵고, 걸어서 3분 거리 성미산 공영주차장에 대시면 돼요.', 'Not in front of the shop, but the Seongmisan public lot is a 3-minute walk.'], likes: 2 }],
  },
  { id: 'c2', name: '면순이', place: ['망원2동', 'Mangwon 2'], ago: ['27분 전', '27 min ago'], body: ['겉절이가 맛있다니 가 봐야겠네요. 칼국수는 김치가 반이죠.', 'Good fresh kimchi? Then I have to go. Kimchi is half of knife-cut noodles.'], likes: 4 },
  { id: 'c3', name: '망원토박이', place: ['망원1동', 'Mangwon 1'], ago: ['15분 전', '15 min ago'], body: ['세탁소 자리에 뭐가 들어오나 궁금했는데 칼국수집이었군요. 후기 고마워요!', 'I wondered what was replacing the laundry. Thanks for the review!'], likes: 2 },
]
const SHOWN = THREADS.reduce((sum, thread) => sum + 1 + (thread.replies?.length ?? 0), 0)

const COPY = defineCopy({
  ko: {
    back: '뒤로',
    category: '맛집',
    author: '국수좋아',
    menu: '글 메뉴',
    body: [
      '성미산 올라가는 길, 예전 세탁소 자리에 칼국수집이 생겨서 점심에 다녀왔어요.',
      '바지락칼국수(9,000원)를 시켰는데 면을 직접 뽑으셔서 굵기가 조금씩 다르고 쫄깃해요. 국물은 맑고 시원한 편이고, 같이 나오는 겉절이가 매콤해서 잘 어울렸어요.',
      '자리가 여섯 테이블뿐이라 12시가 넘으면 10분쯤 기다려야 해요. 일요일은 쉰다고 하니 헛걸음하지 마세요.',
    ],
    photos: (n: number) => `사진 ${n}장`,
    like: '공감',
    comments: (n: number) => `댓글 ${n}`,
    save: '저장',
    share: '공유',
    commentsTitle: (n: number) => `댓글 ${n}`,
    writer: '글쓴이',
    likeShort: (n: number) => `공감 ${n}`,
    reply: '답글 달기',
    more: (n: number) => `댓글 ${n}개 더 보기`,
    composer: '댓글',
    placeholder: '댓글을 남겨 보세요',
    send: '등록',
    me: '나',
    now: '방금',
    sent: '댓글을 남겼어요',
  },
  en: {
    back: 'Back',
    category: 'Food',
    author: 'NoodleFan',
    menu: 'Post menu',
    body: [
      'A knife-cut noodle shop opened where the old laundry was, on the way up Seongmisan, so I went for lunch.',
      'I had the clam knife-cut noodles (₩9,000). They pull the noodles by hand, so the width varies a little and they’re chewy. The broth is clear and light, and the spicy fresh kimchi on the side goes well with it.',
      'There are only six tables, so after noon expect about a 10-minute wait. They’re closed on Sundays.',
    ],
    photos: (n: number) => `${n} photos`,
    like: 'Like',
    comments: (n: number) => `${n} comments`,
    save: 'Save',
    share: 'Share',
    commentsTitle: (n: number) => `Comments ${n}`,
    writer: 'Author',
    likeShort: (n: number) => `Like ${n}`,
    reply: 'Reply',
    more: (n: number) => `View ${n} more comments`,
    composer: 'Comment',
    placeholder: 'Add a comment',
    send: 'Post',
    me: 'You',
    now: 'Just now',
    sent: 'Comment posted',
  },
})

/** 영어 화면의 닉네임 — 지어낸 이름을 뜻으로 옮긴다 */
const NAME_EN: Record<string, string> = { 성산동산책: 'SeongsanWalker', 국수좋아: 'NoodleFan', 면순이: 'NoodleLover', 망원토박이: 'MangwonLocal' }

export const PostScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const at = lang === 'en' ? 1 : 0
  const [like, setLike] = useState({ liked: true, count: POST.likes + 1 })
  const [commentLikes, setCommentLikes] = useState<Record<string, { liked: boolean; count: number }>>({})
  const [mine, setMine] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const reactionsRef = useRef<HTMLDivElement>(null)
  const total = POST.comments + mine.length
  const photos = (POST.photos ?? []).map((id) => postPhoto({ id, lang }))

  const nameOf = (name: string) => (lang === 'en' ? (NAME_EN[name] ?? name) : name)
  const toItem = (reply: Reply, size: 'comment' | 'reply'): Omit<CommentItem, 'replies'> => {
    const state = commentLikes[reply.id] ?? { liked: false, count: reply.likes }
    return {
      name: nameOf(reply.name),
      writer: reply.writer ? t.writer : undefined,
      meta: [reply.place[at], reply.ago[at]].filter(Boolean).join(' · '),
      body: reply.body[at],
      avatar: <Avatar size={size} icon={<Icon name="user" size={size === 'reply' ? 14 : 18} />} />,
      actions: (
        <>
          <button type="button" className="kit-comm-text-button" aria-pressed={state.liked} onClick={() => setCommentLikes({ ...commentLikes, [reply.id]: toggleLike(state) })}>
            {t.likeShort(state.count)}
          </button>
          <button type="button" className="kit-comm-text-button">
            {t.reply}
          </button>
        </>
      ),
    }
  }
  const items: CommentItem[] = [
    ...THREADS.map((thread) => ({ ...toItem(thread, 'comment'), replies: thread.replies?.map((reply) => toItem(reply, 'reply')) })),
    ...mine.map((body, index) => toItem({ id: `mine-${index}`, name: t.me, place: [t.now, t.now], ago: ['', ''], body: [body, body], likes: 0 }, 'comment')),
  ]

  return (
    <div className="kit-screen kit-app">
      <div className="kit-column">
        <nav className="kit-topbar" aria-label={t.back}>
          <a className="kit-icon-button" href="#/screen-kit" aria-label={t.back}>
            <Icon name="chevron-left" />
          </a>
        </nav>
        <header className="kit-comm-head">
          <p className="kit-comm-category">{t.category}</p>
          <h2 className="kit-comm-title">{POST.title[at]}</h2>
        </header>
        <AuthorLine
          avatar={<Avatar icon={<Icon name="user" size={22} />} />}
          name={t.author}
          meta={`${POST.place[at]} · ${POST.ago[at]}`}
          menu={
            <button type="button" className="kit-icon-button" aria-label={t.menu}>
              <Icon name="more" />
            </button>
          }
        />
        <PhotoStrip size="wide" label={t.photos(photos.length)} photos={photos} />
        <div className="kit-comm-article">
          {t.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <ReactionBar
          ref={reactionsRef}
          like={<LikeToggle liked={like.liked} count={like.count} label={t.like} icon={<Icon name="heart" size={18} />} onChange={() => setLike(toggleLike(like))} />}
          comments={t.comments(total)}
          actions={
            <>
              <button type="button" className="kit-icon-button" aria-label={t.save}>
                <Icon name="bookmark" size={22} />
              </button>
              <button type="button" className="kit-icon-button" aria-label={t.share}>
                <Icon name="share" size={22} />
              </button>
            </>
          }
        />
        <div className="kit-band" />
        <section className="kit-comm-comments" aria-labelledby="skd-comments">
          <h3 id="skd-comments" className="kit-comm-comments-title">
            {t.commentsTitle(total)}
          </h3>
          <CommentThread items={items} />
          {hiddenComments({ total, shown: SHOWN + mine.length }) > 0 && (
            <button type="button" className="kit-comm-more">
              {t.more(hiddenComments({ total, shown: SHOWN + mine.length }))}
            </button>
          )}
        </section>
        <Composer
          label={t.composer}
          placeholder={t.placeholder}
          sendLabel={t.send}
          anchor={reactionsRef}
          onSubmit={(text) => {
            setMine([...mine, text])
            setStatus(t.sent)
          }}
        />
        <p className="kit-sr" role="status">
          {status}
        </p>
      </div>
    </div>
  )
}
