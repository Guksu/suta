import { useRef, useState, type FormEvent } from 'react'
import { FieldGroup, Field, PasswordField } from '@skills/screen-kit/assets/ScreenKit'
import { AgreeList, Gate, agreeState, checkFields } from '@skills/screen-kit/assets/ScreenKitGate'
import { defineCopy, useDemoLang } from '../../demoLang'
import { LOFT, TAG } from '../../shared/millPhotos'
import { MillLogo, TagText, useMill } from './millShop'
import './mill-demo.css'

const COPY = defineCopy({
  ko: {
    login: { title: '로그인', other: '처음이세요?', link: '회원가입', submit: '로그인', reset: '비밀번호 찾기', done: '로그인했어요.' },
    join: { title: '회원가입', lead: '가입하면 막대에 걸 이름표부터 만들어요.', other: '이미 쓰고 계세요?', link: '로그인', submit: '가입하기' },
    fields: { shop: '가게 이름', email: '이메일', password: '비밀번호', show: '보기', hide: '숨기기' },
    hint: '여덟 자 이상',
    errors: { shop: '가게 이름을 적어 주세요.', email: '이메일 주소를 확인해 주세요.', password: '비밀번호를 적어 주세요.', short: '여덟 자 이상으로 적어 주세요.', agree: '필수 약관에 동의해 주세요.' },
    agree: { label: '약관 동의', all: '모두 동의', view: '보기', terms: '(필수) 이용약관', privacy: '(필수) 개인정보 수집과 이용', news: '(선택) 새 면 소식 받기' },
  },
  en: {
    login: { title: 'Log in', other: 'New here?', link: 'Sign up', submit: 'Log in', reset: 'Forgot password', done: 'You’re logged in.' },
    join: { title: 'Sign up', lead: 'We start by making the name tag for your rods.', other: 'Have an account?', link: 'Log in', submit: 'Create account' },
    fields: { shop: 'Shop name', email: 'Email', password: 'Password', show: 'Show', hide: 'Hide' },
    hint: 'At least 8 characters',
    errors: { shop: 'Enter your shop name.', email: 'Check the email address.', password: 'Enter your password.', short: 'Use at least 8 characters.', agree: 'Agree to the required terms.' },
    agree: { label: 'Terms', all: 'Agree to all', view: 'View', terms: '(Required) Terms of use', privacy: '(Required) Privacy policy', news: '(Optional) News about new noodles' },
  },
})

const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value.trim())

const Art = ({ join }: { join: boolean }) => {
  const { shop } = useMill()
  const t = COPY[useDemoLang()]
  const art = join ? TAG : LOFT
  return (
    <svg className="skd-mill-art" data-join={join ? '' : undefined} viewBox={join ? '0 240 1700 1200' : '0 0 1700 1200'} preserveAspectRatio="xMinYMin slice">
      <image href={art.src} width={art.width} height={art.height} />
      {join && <TagText name={shop.trim()} sample={t.fields.shop} />}
    </svg>
  )
}

/** 로그인과 가입 — 같은 틀이라 링크로 오가도 로고·폼·그림 면의 자리가 그대로다 */
export const GateScreen = ({ first }: { first: 'login' | 'join' }) => {
  const t = COPY[useDemoLang()]
  const { shop, setShop, go } = useMill()
  const [join, setJoin] = useState(first === 'join')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState<string[]>([])
  const [errors, setErrors] = useState<Partial<Record<'shop' | 'email' | 'password', string>>>({})
  const [agreeError, setAgreeError] = useState(false)
  const [done, setDone] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const words = join ? t.join : t.login
  const terms = [
    { value: 'terms', required: true, label: t.agree.terms, href: '#terms' },
    { value: 'privacy', required: true, label: t.agree.privacy, href: '#privacy' },
    { value: 'news', required: false, label: t.agree.news },
  ]

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = checkFields({
      values: { shop, email, password },
      rules: {
        shop: (value) => (!join || value.trim() ? null : t.errors.shop),
        email: (value) => (isEmail(value) ? null : t.errors.email),
        password: (value) => (join ? (value.length >= 8 ? null : t.errors.short) : value ? null : t.errors.password),
      },
    })
    const missing = join ? agreeState({ items: terms, values: agreed }).missing : null
    setErrors(result.errors)
    setAgreeError(missing !== null)
    setDone(false)
    if (result.first) form.current?.querySelector<HTMLInputElement>(`[name="${result.first}"]`)?.focus()
    else if (missing) form.current?.querySelector<HTMLInputElement>(`[name="${missing}"]`)?.focus()
    else if (join) go('plans')
    else setDone(true)
  }

  // 고쳐 적기 시작하면 그 칸의 오류를 지운다 — 맞는지는 다시 누를 때 본다
  const write = ({ name, value }: { name: 'shop' | 'email' | 'password'; value: string }) => {
    ;({ shop: setShop, email: setEmail, password: setPassword })[name](value)
    setErrors((now) => ({ ...now, [name]: undefined }))
  }

  const flip = () => {
    setJoin(!join)
    setErrors({})
    setAgreeError(false)
    setDone(false)
  }

  return (
    <div className="kit-screen skd-mill">
      <Gate
        art={<Art join={join} />}
        logo={<MillLogo />}
        other={
          <>
            <span className="kit-gate-ask">{words.other} </span>
            <button type="button" className="kit-gate-link" onClick={flip}>
              {words.link}
            </button>
          </>
        }
      >
        <form className="kit-gate-form" ref={form} noValidate onSubmit={submit}>
          <h1 className="kit-gate-title" tabIndex={-1}>
            {words.title}
          </h1>
          {join && <p className="kit-gate-lead">{t.join.lead}</p>}
          <FieldGroup label={words.title}>
            {join && <Field label={t.fields.shop} name="shop" maxLength={24} autoComplete="off" value={shop} error={errors.shop} onChange={(event) => write({ name: 'shop', value: event.target.value })} />}
            <Field label={t.fields.email} name="email" type="email" inputMode="email" autoComplete="off" value={email} error={errors.email} onChange={(event) => write({ name: 'email', value: event.target.value })} />
            <PasswordField
              label={t.fields.password}
              name="password"
              autoComplete="off"
              placeholder={join ? t.hint : ' '}
              showText={t.fields.show}
              hideText={t.fields.hide}
              value={password}
              error={errors.password}
              onChange={(event) => write({ name: 'password', value: event.target.value })}
            />
          </FieldGroup>
          {join && (
            <AgreeList
              label={t.agree.label}
              allLabel={t.agree.all}
              items={terms}
              values={agreed}
              viewText={t.agree.view}
              error={agreeError ? t.errors.agree : undefined}
              onView={({ event }) => event.preventDefault()}
              onChange={(next) => {
                setAgreed(next)
                setAgreeError(false)
              }}
            />
          )}
          <button type="submit" className="kit-button">
            {words.submit}
          </button>
          {!join && (
            <>
              <p className="kit-gate-foot">
                <a className="kit-gate-link" href="#reset" onClick={(event) => event.preventDefault()}>
                  {t.login.reset}
                </a>
              </p>
              <p className="skd-mill-status" role="status">
                {done && t.login.done}
              </p>
            </>
          )}
        </form>
      </Gate>
    </div>
  )
}
