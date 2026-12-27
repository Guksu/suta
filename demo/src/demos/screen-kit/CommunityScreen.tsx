import { useState } from 'react'
import { AppBar } from '@skills/screen-kit/assets/ScreenKitApp'
import { LeadPost, PostRow, ReactionCount, WriteButton, rankBy } from '@skills/screen-kit/assets/ScreenKitCommunity'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { defineCopy, useDemoLang } from '../../demoLang'
import { TownTabs } from './AppTabs'
import { CATEGORY_IDS, POSTS, postPhoto, type CategoryId } from './communityData'

/* 커뮤니티 목록 — 이웃이 여기서 가장 자주 묻는 것은 "지금 동네에 무슨 일이 있나"다.
 * 그래서 공감을 가장 많이 받은 글 하나가 사진과 함께 가장 크다(화면 양 끝까지). 앱 머리(동네 이름 + 검색·알림) → 분류 글자 탭 →
 * 머리 글 → 구역 띠 한 번 → 글 행(분류 글자 → 제목 → 본문 첫 줄 → 동네·시간과 댓글·공감 수, 사진이 있는 글만 오른쪽 72 + "+2") → 떠 있는 글쓰기.
 * 머리 글은 "전체"에만 있고 아래 목록에 다시 넣지 않는다. 분류마다 색 꼬리표를 달지 않고, 목록의 하트는 회색이다 */

const LEAD = rankBy({ items: POSTS.filter((post) => post.photos), value: (post) => post.likes, limit: 1 })[0]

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
    empty: '이 분류의 글이 아직 없어요',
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
    empty: 'No posts in this category yet',
  },
})

export const CommunityScreen = () => {
  const lang = useDemoLang()
  const t = COPY[lang]
  const at = lang === 'en' ? 1 : 0 // 견본의 [한국어, 영어] 두 벌
  const [category, setCategory] = useState<'all' | CategoryId>('all')
  const lead = category === 'all' ? LEAD : undefined
  const posts = POSTS.filter((post) => (category === 'all' || post.category === category) && post !== lead)
  const options: { value: 'all' | CategoryId; label: string }[] = [{ value: 'all', label: t.all }, ...CATEGORY_IDS.map((id) => ({ value: id, label: t.categories[id] }))]
  const counts = (comments: number, likes: number) => (
    <>
      <ReactionCount icon={<Icon name="message" size={16} />} value={comments} label={t.comments} />
      <ReactionCount icon={<Icon name="heart" size={16} />} value={likes} label={t.likes} />
    </>
  )

  return (
    <div className="kit-screen kit-app skd-app">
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

        {lead && (
          <>
            <LeadPost
              href="#/screen-kit"
              photo={{ ...postPhoto({ id: lead.photos?.[0] ?? 'cat', lang }), position: '50% 25%' }}
              category={t.categories[lead.category]}
              title={lead.title[at]}
              excerpt={lead.excerpt[at]}
              meta={`${lead.place[at]} · ${lead.ago[at]}`}
              counts={counts(lead.comments, lead.likes)}
            />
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
                  category={category === 'all' ? t.categories[post.category] : undefined}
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

        <WriteButton label={t.write} icon={<Icon name="pencil" size={18} />} />
        <TownTabs current="posts" />
      </div>
    </div>
  )
}
