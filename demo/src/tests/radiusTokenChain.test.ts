import { parseTokenDefaults } from '../../../scripts/lib/motionTokenChain'
import { findRadiusMismatches, findUnchainedRadius, findUnknownRadiusTokens } from '../../../scripts/lib/radiusTokenChain'

const TOKENS = `
:root {
  --space-2: 8px;
  --radius-tag: 6px; /* 꼬리표 */
  --radius-control: 8px;
  --radius-full: 999px;
  --radius-button: var(--radius-control);
  --radius-button-small: var(--radius-tag);
  --radius-search: var(--radius-button);
  --radius-chip: var(--radius-full);
}
`

const values = (css: string) => findUnchainedRadius(css).map((found) => found.value)

describe('radiusTokenChain — 반경이 토큰을 거치는가', () => {
  it('공개 변수의 기본값이 숫자로 끝나면 잡는다 — 서비스의 꼴을 바꿔도 그 부품만 따라오지 않는다', () => {
    const found = findUnchainedRadius('.modal {\n  border-radius: var(--modal-radius, 16px);\n}')
    expect(found).toEqual([{ line: 2, value: '16px', text: 'border-radius: var(--modal-radius, 16px);' }])
  })

  it('맨 숫자도 잡는다 — px·rem 모두', () => {
    expect(values('.a {\n  border-radius: 10px;\n}\n.b {\n  border-radius: 1.5rem;\n}')).toEqual(['10px', '1.5rem'])
  })

  it('토큰을 거친 사슬의 맨 끝 숫자는 통과한다', () => {
    expect(values('.a {\n  border-radius: var(--modal-radius, var(--radius-surface, 16px));\n}\n.b {\n  border-radius: var(--radius-button, var(--radius-control, 8px));\n}')).toEqual([])
  })

  it('네 모서리를 따로 적은 값과 모서리 하나짜리 속성도 본다', () => {
    const css = '.a {\n  border-radius: var(--sheet-radius, 20px) var(--radius-sheet, 24px) 0 0;\n  border-top-left-radius: 4px;\n  border-end-start-radius: 5px;\n}'
    expect(values(css)).toEqual(['20px', '4px', '5px'])
  })

  it('이름에 radius가 든 사용자 정의 속성도 본다 — 내부 변수로 옮겨 적은 숫자가 빠져나가지 않게', () => {
    expect(values('.a {\n  --_radius: var(--glass-radius, 16px);\n  --gnav-pill-radius: 12px;\n  --_pad: 2px;\n}')).toEqual(['16px', '12px'])
  })

  it('0·퍼센트·999px·9999px은 단계가 아니다 — 각진 끝, 원, 알약이다', () => {
    expect(values('.a {\n  border-radius: 0 0px 50% 999px;\n}\n.b {\n  border-radius: 9999px;\n}\n.c {\n  border-radius: 14% / 8%;\n}')).toEqual([])
  })

  it('min()의 상한은 통과한다 — 작은 사진·긴 행이 둥근 벌에서 알약이 되지 않게 묶는 값이다', () => {
    expect(values('.a {\n  border-radius: min(var(--radius-media, var(--radius-tag, 6px)), 12px);\n}\n.b {\n  border-radius: min(var(--_radius), 6px);\n}')).toEqual([])
  })

  it('반경 변수가 없는 min()의 숫자는 잡는다 — 묶을 대상이 없는 맨 숫자다', () => {
    expect(values('.a {\n  border-radius: min(12px, 50%);\n}')).toEqual(['12px'])
  })

  it('min() 안이라도 토큰을 거치지 않은 사슬 끝은 잡는다', () => {
    expect(values('.a {\n  border-radius: min(var(--media-radius, 10px), 12px);\n}')).toEqual(['10px'])
  })

  it('calc()에서 더하고 빼는 값은 통과한다 — 바깥 상자의 안쪽 여백만큼 줄이는 값이다', () => {
    expect(values('.a {\n  border-radius: calc(var(--_radius) - 2px);\n}\n.b {\n  border-radius: calc(var(--radius-card, 12px) + 4px);\n}\n.c {\n  border-radius: max(0px, calc(var(--radius-card, 12px) - 5px));\n}')).toEqual([])
  })

  it('빼는 값이 여백 토큰의 기본값이어도 통과한다 — 여백은 반경이 아니다', () => {
    expect(values('.a {\n  border-radius: max(0px, calc(var(--radius-chip, var(--radius-full, 999px)) - var(--space-1, 4px)));\n}')).toEqual([])
    expect(values('.a {\n  border-radius: var(--space-1, 4px);\n}')).toEqual(['4px'])
  })

  it('반경 변수가 없는 calc()와 곱하는 값은 잡는다', () => {
    expect(values('.a {\n  border-radius: calc(10px - var(--_pad));\n}\n.b {\n  border-radius: calc(var(--_radius-scale) * 8px);\n}')).toEqual(['10px', '8px'])
  })

  it('calc() 안이라도 토큰을 거치지 않은 사슬 끝은 잡는다', () => {
    expect(values('.a {\n  border-radius: calc(var(--lpm-radius, 16px) - 6px);\n}')).toEqual(['16px'])
  })

  it('같은 줄에 "토큰 밖" 주석이 있으면 이유가 적힌 예외로 보고 통과한다', () => {
    expect(values('.a {\n  border-radius: 2px; /* 토큰 밖: 색종이 조각 */\n}')).toEqual([])
  })

  it('다른 줄의 "토큰 밖" 주석은 이 줄의 이유가 아니다', () => {
    expect(values('.a {\n  /* 토큰 밖: 윗줄 */\n  border-radius: 2px;\n}')).toEqual(['2px'])
  })

  it('반경이 아닌 속성의 숫자와 주석 안의 숫자는 보지 않는다', () => {
    expect(values('/* border-radius: 10px; */\n.a {\n  padding: 10px;\n  --_thumb-size: 24px;\n  border: 1px solid red; /* 반경 12px */\n}')).toEqual([])
  })

  it('@keyframes 안과 여러 줄 값의 둘째 줄도 그 줄 번호로 잡는다', () => {
    const css = '@keyframes x {\n  from {\n    border-radius: 16px;\n  }\n}\n.a {\n  border-radius:\n    var(--radius-tag, 6px)\n    7px;\n}'
    expect(findUnchainedRadius(css).map((found) => [found.line, found.value])).toEqual([[3, '16px'], [9, '7px']])
  })
})

describe('radiusTokenChain — 사슬 끝 숫자가 토큰 기본값과 같은가', () => {
  const tokens = parseTokenDefaults(TOKENS)
  const mismatches = (css: string) => findRadiusMismatches({ css, tokens })

  it('토큰 기본값과 같으면 통과한다 — 역할 이름은 별칭이 가리키는 값으로 본다', () => {
    const css = '.a {\n  border-radius: var(--radius-tag, 6px);\n}\n.b {\n  border-radius: var(--x, var(--radius-button, var(--radius-control, 8px)));\n}\n.c {\n  border-radius: var(--radius-chip, var(--radius-full, 999px));\n}'
    expect(mismatches(css)).toEqual([])
  })

  it('다르면 잡는다 — 토큰 파일이 있을 때와 없을 때 모서리가 달라진다', () => {
    expect(mismatches('.a {\n  border-radius: var(--radius-control, 10px);\n}')).toEqual([
      { line: 2, token: '--radius-control', fallback: '10px', expected: '8px' },
    ])
  })

  it('역할 이름이 다른 바탕 토큰을 거치면 잡는다 — 끝 숫자만 보면 6px로 맞아 보인다', () => {
    expect(mismatches('.a {\n  border-radius: var(--radius-button, var(--radius-tag, 6px));\n}')).toEqual([
      { line: 2, token: '--radius-button', fallback: 'var(--radius-tag, 6px)', expected: 'var(--radius-control, 8px)' },
    ])
  })

  it('역할 이름 뒤에 바탕 토큰 없이 숫자가 오면 잡는다 — 역할 이름이 없는 옛 토큰 파일에서 값을 바꿔도 따라오지 않는다', () => {
    expect(mismatches('.a {\n  border-radius: var(--radius-button-small, 6px);\n}')).toEqual([
      { line: 2, token: '--radius-button-small', fallback: '6px', expected: 'var(--radius-tag, 6px)' },
    ])
  })

  it('알약(999px)은 바탕 토큰 없이 끝나도 된다 — 단계가 아니라 모양이라 바꿀 값이 없다', () => {
    expect(mismatches('.a {\n  border-radius: var(--radius-chip, 999px);\n}')).toEqual([])
  })

  it('별칭의 별칭도 끝까지 따라간다', () => {
    expect(mismatches('.a {\n  border-radius: var(--radius-search, var(--radius-button, var(--radius-control, 8px)));\n}')).toEqual([])
    expect(mismatches('.a {\n  border-radius: var(--radius-search, var(--radius-control, 8px));\n}')).toEqual([])
  })

  it('사슬이 부품의 변수나 min()으로 이어지면 끝값을 견주지 않는다', () => {
    expect(mismatches('.a {\n  border-radius: var(--radius-tag, var(--card-radius));\n}\n.b {\n  border-radius: var(--radius-control, min(var(--radius-tag, 6px), 4px));\n}')).toEqual([])
  })

  it('반경이 아닌 토큰은 보지 않는다', () => {
    expect(mismatches('.a {\n  padding: var(--space-2, 4px);\n}')).toEqual([])
  })
})

describe('radiusTokenChain — 토큰 파일에 없는 이름을 가리키는가', () => {
  const tokens = parseTokenDefaults(TOKENS)

  it('--radius- 이름의 철자가 틀리면 잡는다 — 사슬이 늘 맨 끝 숫자로 떨어진다', () => {
    const css = '.a {\n  border-radius: var(--menu-radius, var(--radius-contrl, 8px));\n}'
    expect(findUnknownRadiusTokens({ css, tokens })).toEqual([{ line: 2, token: '--radius-contrl' }])
  })

  it('부품의 공개 변수와 내부 변수는 토큰이 아니다', () => {
    expect(findUnknownRadiusTokens({ css: '.a {\n  border-radius: var(--_radius, var(--menu-radius, 0));\n}', tokens })).toEqual([])
  })
})
