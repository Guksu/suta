import { Component, lazy, Suspense, type ReactNode } from 'react'
import { demos, type DemoEntry } from './demos'
import { STRINGS, type Lang } from './i18n'

/* 데모 화면은 그 페이지를 열 때 받는다. 받는 동안은 자리만 잡아 두고, 받지 못하면 다시 불러오는 단추를 보인다. */

// lazy는 한 번만 만든다 — 그릴 때마다 만들면 새 컴포넌트로 여겨 데모의 상태가 지워진다
const PAGES = new Map(demos.map((demo) => [demo.slug, lazy(async () => ({ default: await demo.load() }))]))

/** 새 버전이 배포되면 전에 열어 둔 탭이 찾는 파일은 사라진다. 막아 두지 않으면 화면 전체가 빈다 */
class LoadGuard extends Component<{ lang: Lang; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    if (!this.state.failed) return this.props.children
    const t = STRINGS[this.props.lang]
    return (
      <div className="demo-failed" role="alert">
        <p>{t.loadFailed}</p>
        <button type="button" onClick={() => window.location.reload()}>
          {t.reload}
        </button>
      </div>
    )
  }
}

export const DemoBody = ({ demo, lang }: { demo: DemoEntry; lang: Lang }) => {
  const Page = PAGES.get(demo.slug)!
  const waiting = (
    <div className="demo-wait" aria-busy="true">
      <p role="status">{STRINGS[lang].loading}</p>
    </div>
  )
  return (
    // key: 한 데모를 받지 못했어도 다른 데모로 옮기면 처음부터 다시 그린다
    <LoadGuard key={demo.slug} lang={lang}>
      <Suspense fallback={waiting}>
        <Page />
      </Suspense>
    </LoadGuard>
  )
}
