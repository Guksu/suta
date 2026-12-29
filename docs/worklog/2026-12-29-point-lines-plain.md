# 짚는 상세의 선을 React 없이도 긋게, 글꼴이 늦게 와도 맞게

| 항목 | 내용 |
|------|------|
| 날짜 | 2026-12-29 |
| 작성 | Claude Code |
| 관련 경로 | `skills/suta/patterns/screen-kit/`(`catalogPointDraw.ts`·`ScreenKitCatalogPoint.tsx`·`references/catalog-scene.md`), `demo/src/tests/catalogPointDraw.test.ts` |

## 1. 개요

광물 가게를 만든 쪽이 "선 긋기가 React 부품 안에 있어 순수 HTML에서는 셈을 다시 써야 했다"고 짚었다. 큰 물건에서 선을 뽑아 자리마다 적는 상세다. 선의 끝은 글이 몇 줄인지에 달려 있어 화면을 재야 한다.

## 2. 작업내용

- 재는 일을 `catalogPointDraw.ts`로 옮겼다. 순수 HTML은 `createPointLines({ root }).show({ points, thing })`를 부른다. React 부품도 같은 함수로 잰다.
- **글꼴이 늦게 오면 선이 어긋나던 결함을 고쳤다.** 장면의 크기만 지켜보고 있어서, 글의 줄 수만 바뀌면 다시 재지 않았다. 개발 서버에서 오른쪽 글이 20~31px 다른 자리에 섰다. 이제 글 상자의 크기도 지켜본다.
- 테스트 3개를 먼저 쓰고 만들었다.

Chromium에서 옮기기 전과 뒤를 견줬다. 한국어·영어, 폭 1440·1280·390·320의 여덟 화면에서 선·점·글의 자리가 모두 같다. 순수 HTML로 그은 선도 네 폭에서 React가 그은 선과 같다.

모습이 바뀌지 않아 전후 그림은 두지 않는다.

## 3. 주의사항

- `ScreenKitCatalogPoint.tsx`를 복사해 간 곳은 `catalogPointDraw.ts`도 함께 옮겨야 한다.
- 글 상자마다 `data-point`가 있어야 한다. 폰의 이름표는 `points`와 같은 차례여야 한다.
