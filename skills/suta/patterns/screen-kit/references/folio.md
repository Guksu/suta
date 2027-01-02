# 작업실·포트폴리오 웹 부품 쓰는 법

꼴은 `patterns/layout-principles/references/work-shapes.md`에서 먼저 고른다. 이 부품은 크기가 다른 벽, 작품 상세, 이름 목록, 머리다. 작품 한 장·문장·이름만인 첫 화면은 문서의 값으로 짠다.

파일: `screen-kit.css` + `screen-kit-folio.css`, React면 `ScreenKitFolio.tsx`. 스크립트는 없다.

```tsx
import { FolioHead, FolioIndex, FolioWall, FolioWork } from './ScreenKitFolio'

<div className="kit-screen" style={{ '--kit-folio-unit': '3.55cqi' }}>
  <FolioHead brand="몇 자리" navLabel="메뉴" nav={[{ label: '지은 집', href: '/', current: true }]} mail="hello@example.com" />
  <main>
    <h1>국숫집을 지어요. 크기는 평이 아니라 자리로 세요.</h1>
    <FolioWall label="지은 국숫집" pad={0.9} items={[
      { id: 'store', name: '마흔 자리', note: '염창동 옛 창고, 2026', href: '/store', span: 21.43,
        picture: { src: '/store.webp', width: 1400, height: 802, alt: '마흔 자리 국숫집의 모형' } } /* … */]} />
    <FolioIndex label="모형을 남기지 않은 집" rows={[{ year: '2019', name: '여덟 자리', facts: ['강원 속초', '민박의 부엌'] }]} />
  </main>
</div>

<FolioWork title="아홉 자리" facts={[{ term: '곳', value: '서울 연희동' }]} shots={[{ src, width, height, alt, caption: '문 앞에서' }]}>
  <p>국수를 건져 끝자리에 놓기까지 네 걸음을 넘기지 않기로 했어요.</p>
</FolioWork>
```

순수 HTML의 마크업은 `screen-kit-folio.css`의 머리 주석에 있다.

## 벽의 크기 셈

그림 폭 = `span` × `--kit-folio-unit`. 모든 작품이 같은 단위를 쓰므로 크기 차이가 사실이 된다.

- **실제 크기로 가를 때**: `span`은 그림 폭이 나타내는 길이(m·cm)다. 물건 둘레에 빈칸이 있는 그림이면 그 폭을 `pad`에 같은 단위로 적는다. 물건의 왼쪽 끝이 이름과 맞는다. 원근이 있는 그림은 실제 폭으로 셈하지 말고 그림에서 잰다: 물건의 왼쪽 끝(px) ÷ 그림 폭(px) × `span`. 좌우 빈칸이 그림마다 다르면 먼저 같게 자른다.
- **다른 까닭으로 가를 때**: 다 지은 것 12, 설계 중인 것 4처럼 단계를 둘이나 셋만 둔다. `pad`는 0.
- **고른 격자**: 모두 같은 `span`. 4열이면 단위를 `(화면 폭 − 여백 − 사이 셋) ÷ 4`가 되게 준다.
- 단위를 고르는 법: 한 줄에 놓을 작품의 `span − 2 × pad`를 더하고, 단위를 곱한 값에 사이(`--kit-folio-gap`)를 더해 본문 폭을 넘지 않게 한다. 320 폭에서 가장 큰 작품 하나가 들어가야 한다. 둘레의 빈칸(`pad`)은 칸 밖으로 나가므로, 가장 큰 작품의 `pad × 단위`가 좌우 여백보다 크면 가로로 넘친다.

## 바꾸는 값

| 변수 | 기본 | 무엇 |
|---|---|---|
| `--kit-folio-unit` | 3.3cqi | 1단위의 화면 폭. 폰에서는 크게(4.5cqi 안팎) 다시 준다 |
| `--kit-folio-gap` · `--kit-folio-row` | 20 → 40 · 56 → 96 | 작품의 가로 사이 · 줄 사이. 둘레에 빈칸이 없는 사진은 가로를 8~12로 |
| `--kit-folio-label` | 150px | 아주 작은 작품이라도 이름이 갖는 폭. 벽의 절반을 넘지 않는다 |
| `--kit-folio-side` | 400px | 상세의 글 칸 |
| `--kit-folio-shot-gap` | 8px | 상세의 사진 사이. 설명이 달린 사진 뒤에는 24가 더 붙는다 |
| `--kit-folio-term` | 96px | 사실표의 이름 칸 |
| `--kit-folio-columns` | 80px 1fr 1fr 1.5fr | 이름 목록의 열(웹). 사실이 둘이 아니면 바꾼다 |
| `--kit-folio-edge` | 20~56px | 머리와 상세의 좌우 여백 |

## 주의

- 상세가 없는 작품은 `href`를 빼면 눌리지 않는 칸이 된다. 상세가 없는 곳으로 가는 링크를 두지 않는다.
- 이웃 작품 둘은 `FolioWall`에 둘만 넣고 단위를 줄여(웹 2.2cqi) 쓴다. 연락 구역의 값과 시각은 `.kit-folio-facts`로 적는다.
- 벽은 바깥 여백을 갖지 않는다. 감싸는 칸에 머리와 같은 `padding-inline`을 준다.
- 첫 창의 큰 그림은 `loading="lazy"`로 두지 않는다. `width`·`height`를 꼭 적는다.
- 폰의 머리에서는 전자우편이 사라진다. 바닥글이나 연락 구역에 주소를 글자로 둔다.
- 상세는 폰에서 `display: contents`로 차례를 바꾼다(이름 → 첫 사진 → 사실과 글 → 나머지). 낭독과 Tab은 마크업 차례(이름 → 사실과 글 → 사진)를 따른다. 사진에 누를 것을 넣으면 두 차례가 어긋나므로 넣지 않는다.
- 배경을 지운 그림은 쪽의 바탕색과 같은 색에서 찍거나 투명으로 둔다.
