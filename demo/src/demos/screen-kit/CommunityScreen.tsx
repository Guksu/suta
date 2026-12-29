import { useState } from 'react'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { LeadPost, PopularList, PostRow, ReactionCount, WriteButton, rankBy } from '@skills/screen-kit/assets/ScreenKitCommunity'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { TownTabs } from './AppTabs'
import { CATEGORY_IDS, POSTS, postPhoto, type CategoryId } from './communityData'

/* 커뮤니티 목록 — 이웃이 여기서 가장 자주 묻는 것은 "지금 동네에 무슨 일이 있나"다.
 * 그래서 첫 화면에 글이 다섯 개 이상 보인다: 앱 머리(동네 이름 + 검색·알림) → 분류 글자 탭 → 공감을 가장 많이 받은 글 하나(사진 350×168, 300 안) →
 * 이번 주 인기 글 셋(번호 + 제목 + 공감) → 구역 띠 한 번 → 글 행 → 떠 있는 글쓰기(내려 읽는 동안 접힌다).
 * 위의 네 글은 "전체"에만 있고 아래 목록에 다시 넣지 않는다. 분류마다 색 꼬리표를 달지 않고, 목록의 하트는 회색이다 */

const LEAD = rankBy({ items: POSTS.filter((post) => post.photos), value: (post) => post.likes, limit: 1 })[0]
const POPULAR = rankBy({ items: POSTS.filter((post) => post !== LEAD), value: (post) => post.likes, limit: 3 })

/** 글이 이만큼뿐이면 목록 끝을 말해 준다 — 아래 빈 자리가 덜 불러온 화면으로 읽히지 않게 */
const SHORT_FEED = 3

const COPY = defineCopy({
  ko: {
    title: '망원동 이웃',
    search: '검색',
    alerts: '알림',
    filterLabel: '분류',
    all: '전체',
    categories: { question: '동네 질문', food: '맛집', lost: '분실/실종', share: '나눔', news: '소식' } as Record<CategoryId, string>,
    feedLabel: '글 목록',
    comments: '댓글',
    likes: '공감',
    photo: '사진',
    write: '글쓰기',
    popular: '이번 주 인기 글',
    empty: '이 분류의 글이 아직 없어요',
    end: (category: string) => `${category} 글을 처음부터 다 봤어요`,
  },
  en: {
    title: 'Mangwon Neighbors',
    search: 'Search',
    alerts: 'Notifications',
    filterLabel: 'Category',
    all: 'All',
    categories: { question: 'Questions', food: 'Food', lost: 'Lost & found', share: 'Giveaways', news: 'News' } as Record<CategoryId, string>,
    feedLabel: 'Posts',
    comments: 'Comments',
    likes: 'Likes',
    photo: 'Photos',
    write: 'Write',
    popular: 'Popular this week',
    empty: 'No posts in this category yet',
    end: (category: string) => `That’s every post in ${category}`,
  },
})

export const CommunityScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const at = lang === 'en' ? 1 : 0 // 견본의 [한국어, 영어] 두 벌
  const [category, setCategory] = useState<'all' | CategoryId>('all')
  const all = category === 'all'
  const posts = POSTS.filter((post) => (all ? post !== LEAD && !POPULAR.includes(post) : post.category === category))
  const options: { value: 'all' | CategoryId; label: string }[] = [{ value: 'all', label: t.all }, ...CATEGORY_IDS.map((id) => ({ value: id, label: t.categories[id] }))]
  const counts = (comments: number, likes: number) => (
    <>
      <ReactionCount icon={<Icon name="message" size={16} />} value={comments} label={t.comments} />
      <ReactionCount icon={<Icon name="heart" size={16} />} value={likes} label={t.likes} />
    </>
  )

  return (
    <div className="kit-screen kit-app skd-app skd-town">
      <div className="kit-column">
        <AppBar
          title={t.title}
          actions={
            <>
              <button type="button" className="kit-icon-button" aria-label={t.search}>
                <Icon name="search" />
              </button>
              <button type="button" className="kit-icon-button" aria-label={t.alerts}>
                <Icon name="bell" />
              </button>
            </>
          }
        />
        <div className="kit-tabs" role="group" aria-label={t.filterLabel}>
          {options.map((option) => (
            <button key={option.value} type="button" className="kit-tab" aria-current={option.value === category ? 'true' : undefined} onClick={() => setCategory(option.value)}>
              {option.label}
            </button>
          ))}
        </div>

        {all && (
          <>
            <LeadPost
              href="#/screen-kit"
              photo={{ ...postPhoto({ id: LEAD.photos?.[0] ?? 'cat', lang }), position: '50% 0' }}
              title={LEAD.title[at]}
              excerpt={LEAD.excerpt[at]}
              meta={`${t.categories[LEAD.category]} · ${LEAD.place[at]} · ${LEAD.ago[at]}`}
              counts={counts(LEAD.comments, LEAD.likes)}
            />
            <section className="kit-comm-popular" aria-labelledby="skd-comm-popular">
              <div className="kit-block-head">
                <h2 className="kit-block-title" id="skd-comm-popular">
                  {t.popular}
                </h2>
              </div>
              <PopularList items={POPULAR.map((post) => ({ href: '#/screen-kit', title: post.title[at], count: <ReactionCount icon={<Icon name="heart" size={16} />} value={post.likes} label={t.likes} /> }))} />
            </section>
            <div className="kit-band" />
          </>
        )}

        {posts.length === 0 ? (
          <p className="kit-head-sub skd-empty">{t.empty}</p>
        ) : (
          <ul className="kit-comm-feed" aria-label={t.feedLabel}>
            {posts.map((post) => (
              <li key={post.id}>
                <PostRow
                  href="#/screen-kit"
                  category={all ? t.categories[post.category] : undefined}
                  title={post.title[at]}
                  excerpt={post.excerpt[at]}
                  meta={`${post.place[at]} · ${post.ago[at]}`}
                  counts={counts(post.comments, post.likes)}
                  photoLabel={t.photo}
                  photo={post.photos ? { src: postPhoto({ id: post.photos[0], lang }).src, count: post.photos.length } : undefined}
                />
              </li>
            ))}
          </ul>
        )}
        {!all && posts.length > 0 && posts.length <= SHORT_FEED && <p className="kit-comm-end">{t.end(t.categories[category])}</p>}

        <WriteButton label={t.write} icon={<Icon name="pencil" size={18} />} />
        <TownTabs current="posts" />
      </div>
    </div>
  )
}
