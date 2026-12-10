import { canSend, composerDock, hiddenComments, photoKey, photoLayout, photoPill, rankBy, thumbCount, toggleLike } from '@skills/screen-kit/assets/communityFeed'

/* 커뮤니티 목록·글 상세의 작은 판정 — 사진 수 배지, 글 사진 묶음의 꼴과 "1/3", 키보드 넘김, 공감 토글, 등록 버튼 */

describe('thumbCount — 목록 썸네일 위 사진 수', () => {
  it('보이는 한 장 말고 남은 수만 "+N"', () => {
    expect(thumbCount({ count: 3 })).toBe('+2')
    expect(thumbCount({ count: 2 })).toBe('+1')
  })

  it('한 장이거나 없으면 배지가 없다', () => {
    expect(thumbCount({ count: 1 })).toBeNull()
    expect(thumbCount({ count: 0 })).toBeNull()
  })
})

describe('photoLayout — 글 사진 묶음의 꼴', () => {
  it('없음·한 장 폭 가득·두 장 나란히·세 장부터 가로로 넘기는 줄', () => {
    expect([0, 1, 2, 3, 7].map((count) => photoLayout({ count }))).toEqual(['none', 'single', 'pair', 'strip', 'strip'])
  })
})

describe('photoPill — "1/3" 알약', () => {
  it('지금 사진의 번호와 전체', () => {
    expect(photoPill({ index: 0, count: 3 })).toBe('1/3')
    expect(photoPill({ index: 2, count: 3 })).toBe('3/3')
  })

  it('번호는 범위 안으로 자른다', () => {
    expect(photoPill({ index: 5, count: 3 })).toBe('3/3')
    expect(photoPill({ index: -1, count: 3 })).toBe('1/3')
  })
})

describe('photoKey — 사진 줄의 키보드 넘김', () => {
  it('오른쪽·왼쪽 화살표는 다음·앞, 끝에서 멈춘다(돌지 않는다)', () => {
    expect(photoKey({ key: 'ArrowRight', index: 0, count: 3 })).toBe(1)
    expect(photoKey({ key: 'ArrowLeft', index: 1, count: 3 })).toBe(0)
    expect(photoKey({ key: 'ArrowRight', index: 2, count: 3 })).toBeNull()
    expect(photoKey({ key: 'ArrowLeft', index: 0, count: 3 })).toBeNull()
  })

  it('Home·End는 처음·끝', () => {
    expect(photoKey({ key: 'Home', index: 2, count: 3 })).toBe(0)
    expect(photoKey({ key: 'End', index: 0, count: 3 })).toBe(2)
    expect(photoKey({ key: 'Home', index: 0, count: 3 })).toBeNull()
  })

  it('오른쪽에서 왼쪽으로 쓰는 화면은 화살표가 반대', () => {
    expect(photoKey({ key: 'ArrowLeft', index: 0, count: 3, rtl: true })).toBe(1)
    expect(photoKey({ key: 'ArrowRight', index: 1, count: 3, rtl: true })).toBe(0)
  })

  it('다른 키는 무시한다(Tab·Enter는 브라우저 몫)', () => {
    expect(photoKey({ key: 'Tab', index: 0, count: 3 })).toBeNull()
    expect(photoKey({ key: 'Enter', index: 0, count: 3 })).toBeNull()
  })
})

describe('toggleLike — 공감 토글', () => {
  it('누르면 켜지며 하나 늘고, 다시 누르면 꺼지며 하나 준다', () => {
    expect(toggleLike({ liked: false, count: 31 })).toEqual({ liked: true, count: 32 })
    expect(toggleLike({ liked: true, count: 32 })).toEqual({ liked: false, count: 31 })
  })

  it('수는 0 아래로 내려가지 않는다(서버 수가 늦게 와 0인 채로 끌 때)', () => {
    expect(toggleLike({ liked: true, count: 0 })).toEqual({ liked: false, count: 0 })
  })
})

describe('canSend — 댓글 등록', () => {
  it('빈 칸·공백만 있으면 등록할 수 없다', () => {
    expect(canSend('')).toBe(false)
    expect(canSend('   \n ')).toBe(false)
    expect(canSend('주차는 성미산 공영주차장이요')).toBe(true)
  })
})

describe('hiddenComments — "댓글 N개 더 보기"', () => {
  it('전체에서 보인 수를 뺀다, 모자라면 0', () => {
    expect(hiddenComments({ total: 14, shown: 5 })).toBe(9)
    expect(hiddenComments({ total: 3, shown: 5 })).toBe(0)
  })
})

describe('rankBy — 인기 글 순위', () => {
  const posts = [
    { id: 'a', likes: 19 },
    { id: 'b', likes: 52 },
    { id: 'c', likes: 44 },
    { id: 'd', likes: 44 },
  ]

  it('많은 순으로 위 N개, 같은 수는 원래 순서(먼저 올라온 글)', () => {
    expect(rankBy({ items: posts, value: (post) => post.likes, limit: 3 }).map((post) => post.id)).toEqual(['b', 'c', 'd'])
  })

  it('원래 배열을 바꾸지 않는다', () => {
    rankBy({ items: posts, value: (post) => post.likes, limit: 2 })
    expect(posts.map((post) => post.id)).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('composerDock — 댓글 입력 바를 아래에 붙여도 되는가(반응 막대를 가리지 않게)', () => {
  it('반응 막대의 아래 끝이 바 높이만큼 위로 올라가 있어야 붙인다', () => {
    // 틀 아래 끝 760, 바 64 → 막대 아래 끝이 696 이하일 때만
    expect(composerDock({ anchorBottom: 764, viewBottom: 760, barHeight: 64 })).toBe(false)
    expect(composerDock({ anchorBottom: 700, viewBottom: 760, barHeight: 64 })).toBe(false)
    expect(composerDock({ anchorBottom: 696, viewBottom: 760, barHeight: 64 })).toBe(true)
  })

  it('막대가 위로 지나가 화면 밖이어도 붙인다(댓글을 읽는 중)', () => {
    expect(composerDock({ anchorBottom: -300, viewBottom: 760, barHeight: 64 })).toBe(true)
  })

  it('막대를 모르면(아직 그려지기 전) 붙이지 않는다 — 본문 끝 제자리', () => {
    expect(composerDock({ anchorBottom: Number.NaN, viewBottom: 760, barHeight: 64 })).toBe(false)
  })
})
