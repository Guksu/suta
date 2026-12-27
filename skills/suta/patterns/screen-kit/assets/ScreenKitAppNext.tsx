import { useId, type CSSProperties, type ReactNode } from 'react'
import './screen-kit.css'
import './screen-kit-app-next.css'

/* 앱의 첫 덩어리 아래, 둘째 구역 — 그 목록을 사람이 무엇으로 찾는지가 꼴을 정한다(시각·날짜·사진·눈으로 고르기). 모양은 screen-kit-app-next.css */

type NextSectionProps = {
  title: string
  /** 위와 가르는 법 — 바로 위가 흰 목록이면 band(회색 띠 8), 짧은 화면이면 line, 사진·색 띠·회색 벽 아래면 주지 않는다 */
  edge?: 'band' | 'line'
  /** 제목 옆의 글자 링크 — 목록이 이게 전부면 두지 않는다 */
  aside?: { label: string; href: string }
  children: ReactNode
  className?: string
}

export const NextSection = ({ title, edge, aside, children, className }: NextSectionProps) => {
  const id = useId()
  return (
    <section className={className ? `kit-next ${className}` : 'kit-next'} data-edge={edge} aria-labelledby={id}>
      <div className="kit-next-head">
        <h2 className="kit-next-title" id={id}>
          {title}
        </h2>
        {aside && (
          <a className="kit-next-aside" href={aside.href}>
            {aside.label}
          </a>
        )}
      </div>
      {children}
    </section>
  )
}

const Name = ({ name, href, onOpen }: { name: string; href?: string; onOpen?: () => void }) =>
  href ? (
    <a className="kit-next-name" href={href} onClick={onOpen}>
      {name}
    </a>
  ) : (
    <span className="kit-next-name">{name}</span>
  )

export type NextRow = {
  id: string
  /** 앞자리 — lead가 time이면 "11:00", date면 "12월 14일" */
  when?: string
  /** 앞자리 사진 — lead가 photo일 때. 이름이 곁에 글자로 있어 낭독기에는 읽히지 않는다 */
  photo?: string
  name: string
  /** 보조 줄 — 이름씨와 숫자로 12자 안쪽("6개 남음", "12월 21일 반납") */
  sub?: ReactNode
  /** 오른쪽 끝의 값이나 버튼 */
  value?: ReactNode
  href?: string
  onOpen?: () => void
  /** 이미 지난 시각 — 글자가 옅어진다 */
  past?: boolean
}

type NextRowsProps = {
  rows: NextRow[]
  /** 무엇으로 찾는가 — time은 시각이 16/600으로 맨 앞(높이 56), date는 날짜가 14/400으로 앞(64), photo는 사진 48이 앞(72 — 날짜는 보조 줄 맨 앞에). 없으면 이름부터 */
  lead?: 'time' | 'date' | 'photo'
  /** 행 높이·앞자리 폭 — --kit-next-row·--kit-next-lead */
  style?: CSSProperties
}

/** 시각·날짜·사진 하나로 찾는 목록 */
export const NextRows = ({ rows, lead, style }: NextRowsProps) => (
  <ul className="kit-next-rows" data-lead={lead} style={style} role="list">
    {rows.map(({ id, when, photo, name, sub, value, href, onOpen, past }) => (
      <li key={id} className="kit-next-row" data-past={past ? '' : undefined}>
        {lead && <span className="kit-next-lead">{lead === 'photo' ? photo && <img src={photo} alt="" /> : when}</span>}
        <span className="kit-next-text">
          <Name name={name} href={href} onOpen={onOpen} /> {sub && <small>{sub}</small>}
        </span>
        {value !== undefined && <span className="kit-next-value">{value}</span>}
      </li>
    ))}
  </ul>
)

export type NextCard = {
  id: string
  name: string
  sub?: ReactNode
  photo?: string
  /** 배경을 지운 물건 — 자르지 않고 칸 안에 세운다 */
  cut?: boolean
  href?: string
  onOpen?: () => void
}

type NextStripProps = {
  /** 줄의 낭독 이름 */
  label: string
  cards: NextCard[]
  /** 카드 폭(px) — 셋째나 넷째가 반쯤 걸치는 값. 200(사진)·136(물건)·96(다시 담기) */
  width?: number
  /** 사진 비 — "4 / 3"(기본)·"1"·"3 / 4" */
  ratio?: string
  /** 있으면 카드마다 윤곽선 버튼이 선다 — "다시 담기" */
  take?: string
  onTake?: (id: string) => void
}

/** 눈으로 고르는 줄 — 옆으로 넘긴다 */
export const NextStrip = ({ label, cards, width = 200, ratio, take, onTake }: NextStripProps) => (
  <ul className="kit-next-strip" role="list" aria-label={label} style={{ '--kit-next-card': `${width}px`, ...(ratio && { '--kit-next-ratio': ratio }) } as CSSProperties}>
    {cards.map(({ id, name, sub, photo, cut, href, onOpen }) => (
      <li key={id} className="kit-next-card">
        {photo && <img src={photo} alt="" data-cut={cut ? '' : undefined} />}
        <Name name={name} href={href} onOpen={onOpen} /> {sub && <small>{sub}</small>}
        {take && onTake && (
          <button type="button" className="kit-next-take" onClick={() => onTake(id)}>
            <span className="kit-sr">{name} </span>
            {take}
          </button>
        )}
      </li>
    ))}
  </ul>
)
