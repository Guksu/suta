import { useState } from 'react'
import { AppBar, ChipRow } from '@skills/screen-kit/assets/ScreenKitApp'
import { PopularList, PostRow, ReactionCount, WriteButton, rankBy } from '@skills/screen-kit/assets/ScreenKitCommunity'
import { Icon } from '@skills/layout-principles/assets/Icon'
import { photoSrc } from '../../shared/dishes'
import { defineCopy, useDemoLang } from '../../demoLang'
import { CATEGORY_IDS, POSTS, type CategoryId } from './communityData'

/* 커뮤니티 목록 — 앱 머리(동네 이름 + 검색·알림) → 분류 칩 줄(고른 것 검정 채움) → 이번 주 인기 글(상자 없이 순위 1~3) →
 * 구역 띠 → 글 행(분류 글자 → 제목 → 본문 첫 줄 → 동네·시간 ↔ 댓글·공감 수, 사진이 있는 글만 오른쪽 72 + "+2") →
 * 떠 있는 글쓰기 알약. 분류마다 색 꼬리표를 달지 않고, 목록의 하트는 회색이다 */

const POPULAR = rankBy({ items: POSTS, value: (post) => post.likes, limit: 3 })

const COPY = defineCopy({
  ko: {
    title: '망원동 이웃',
    search: '검색',
    alerts: '알림',
    filterLabel: '분류',
    all: '전체',
    categories: { question: '동네 질문', food: '맛집', lost: '분실/실종', share: '나눔', news: '소식' } as Record<CategoryId, string>,
    popularLabel: '이번 주 인기 글',
    popularAside: '공감 많은 순',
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
    popularLabel: 'Popular this week',
    popularAside: 'Most liked',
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
  const posts = POSTS.filter((post) => category === 'all' || post.category === category)
  const counts = (comments: number, likes: number) => (
    <>
      <ReactionCount icon={<Icon name="message" size={16} />} value={comments} label={t.comments} />
      <ReactionCount icon={<Icon name="heart" size={16} />} value={likes} label={t.likes} />
    </>
  )

  return (
    <div className="kit-screen kit-app">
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
        <ChipRow
          label={t.filterLabel}
          value={category}
          onChange={(value) => setCategory(value as 'all' | CategoryId)}
          options={[{ value: 'all', label: t.all }, ...CATEGORY_IDS.map((id) => ({ value: id, label: t.categories[id] }))]}
        />

        <section className="kit-comm-popular" aria-labelledby="skd-popular">
          <div className="kit-block-head">
            <h2 id="skd-popular" className="kit-block-title">
              {t.popularLabel}
            </h2>
            <p className="kit-block-aside">{t.popularAside}</p>
          </div>
          <PopularList
            items={POPULAR.map((post) => ({
              href: '#/screen-kit',
              title: post.title[at],
              count: <ReactionCount icon={<Icon name="heart" size={16} />} value={post.likes} label={t.likes} />,
            }))}
          />
        </section>
        <div className="kit-band" />

        {posts.length === 0 ? (
          <p className="kit-head-sub skd-empty">{t.empty}</p>
        ) : (
          <ul className="kit-comm-feed" aria-label={t.feedLabel}>
            {posts.map((post) => (
              <li key={post.id}>
                <PostRow
                  href="#/screen-kit"
                  category={t.categories[post.category]}
                  title={post.title[at]}
                  excerpt={post.excerpt[at]}
                  meta={`${post.place[at]} · ${post.ago[at]}`}
                  counts={counts(post.comments, post.likes)}
                  photoLabel={t.photo}
                  photo={post.photos ? { src: photoSrc(post.photos[0]), count: post.photos.length } : undefined}
                />
              </li>
            ))}
          </ul>
        )}

        <WriteButton label={t.write} icon={<Icon name="pencil" size={18} />} />
      </div>
    </div>
  )
}
