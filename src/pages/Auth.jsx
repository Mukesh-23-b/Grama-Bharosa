import React, { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ShoppingBag, Store } from 'lucide-react'
import { useShop } from '../lib/store'
import { accounts, cloud, api, digest, uid, save } from '../lib/data'
import { actors } from '../lib/catalog'
import { Input, Orb, Voice, Motif, Language } from '../components/UI'
export function DemoSwitch({ next }) {
  const { t, signIn } = useShop()
  if (cloud) return null
  return (
    <div className="stack demo">
      <div className="kicker">{t('Try a demo account')}</div>
      <div className="row">
        <button
          className="btn outline grow"
          onClick={() => signIn(actors[0], next)}
        >
          <ShoppingBag />
          {t('Buyer')}
        </button>
        <button
          className="btn outline grow"
          onClick={() => signIn(actors[1], next)}
        >
          <Store />
          {t('Artisan')}
        </button>
      </div>
      <select
        aria-label="Select demo profile"
        value=""
        onChange={(e) =>
          signIn(
            actors.find((u) => u.id === e.target.value),
            next,
          )
        }
      >
        <option value="" disabled>
          Other makers & admin
        </option>
        {actors.slice(1).map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} {a.craft && '· ' + a.craft}
          </option>
        ))}
      </select>
      <small>
        Local preview only. Use sample details. Demo accounts share data on this
        device.
      </small>
    </div>
  )
}
export function Auth() {
  const { t, run, signIn, busy, toast, go } = useShop(),
    { pathname } = useLocation(),
    [params] = useSearchParams()
  const [mode, change] = useState(pathname.slice(1)),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [code, setCode] = useState(''),
    [challenge, setChallenge] = useState(null),
    [error, setError] = useState('')
  const target = params.get('next'),
    next =
      target?.startsWith('/') && !target.startsWith('//') ? target : undefined
  const suffix = next ? '?next=' + encodeURIComponent(next) : ''
  const title = {
    login: t('Sign in'),
    register: t('Register'),
    'forgot-password': 'Reset password',
    'reset-password': 'Choose a new password',
    verify: 'Verify email',
    mfa: 'Two-step verification',
  }[mode]
  const account = accounts().find((a) => a.email === email.trim().toLowerCase())
  function send(mode) {
    const n = (crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000
    setChallenge({ otp: String(n), until: Date.now() + 600000, mode, tries: 0 })
    setCode('')
    change(mode)
  }
  async function submit(e) {
    e.preventDefault()
    setError('')
    const address = email.toLowerCase().trim()
    await run(async () => {
      try {
        if (mode === 'login') {
          if (cloud) {
            const r = await api.auth.loginViaEmailPassword(address, password)
            signIn(r.user, next)
            return
          }
          if (
            !account ||
            (await digest(password, account.salt)) !== account.hash
          )
            throw Error('Incorrect email or password.')
          if (account.mfa) send('mfa')
          else signIn(account, next)
        } else if (mode === 'register') {
          if (cloud) {
            await api.auth.register({ email: address, password })
            change('verify')
          } else {
            if (account) throw Error('Already registered. Please sign in.')
            send('verify')
          }
        } else if (mode === 'forgot-password') {
          if (cloud) {
            await api.auth.resetPasswordRequest(address)
            toast('Use the reset instructions in your email.')
            change('reset-password')
          } else {
            if (!account) throw Error('No local profile with this email.')
            send('reset-password')
          }
        } else {
          if (!cloud) {
            if (
              !challenge ||
              challenge.mode !== mode ||
              challenge.until < Date.now() ||
              challenge.tries >= 5
            )
              throw Error('Start again to request a fresh code.')
            if (code !== challenge.otp) {
              setChallenge({ ...challenge, tries: challenge.tries + 1 })
              throw Error('Incorrect code.')
            }
            if (mode === 'mfa') {
              signIn(account, next)
              return
            }
            const salt = uid(),
              hash = await digest(password, salt)
            if (mode === 'verify') {
              const a = {
                email: address,
                id: uid(),
                hash,
                salt,
                profile_complete: false,
              }
              save('accounts', [...accounts(), a])
              signIn(a, next)
            } else {
              save(
                'accounts',
                accounts().map((a) =>
                  a.id === account.id ? { ...a, salt, hash } : a,
                ),
              )
              toast('Password updated')
              go('/login' + suffix)
            }
          } else if (mode === 'verify') {
            await api.auth.verifyOtp({ email: address, otpCode: code })
            const r = await api.auth.loginViaEmailPassword(address, password)
            signIn(r.user, next)
          } else if (mode === 'reset-password') {
            await api.auth.resetPassword({
              resetToken: code,
              newPassword: password,
            })
            toast('Password updated')
            go('/login')
          } else api.auth.redirectToLogin(location.href.split('#')[0])
        }
      } catch (e) {
        setError(e.message || 'Unable to sign in.')
      }
    })
  }
  return (
    <main className="page wrap">
      <div className="box auth stack">
        <Motif />
        <h1>{title}</h1>
        {mode === 'login' && <DemoSwitch next={next} />}
        <form className="stack" onSubmit={submit}>
          {['login', 'register', 'forgot-password'].includes(mode) && (
            <Input
              label={t('Email')}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
          {['verify', 'mfa', 'reset-password'].includes(mode) && (
            <>
              {!cloud && challenge && (
                <div className="hint">
                  Local demo code · <b>{challenge.otp}</b> (no email sent)
                </div>
              )}
              <Input
                label={
                  cloud && mode === 'reset-password'
                    ? 'Email reset token'
                    : 'Verification code'
                }
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </>
          )}
          {['login', 'register', 'reset-password'].includes(mode) && (
            <Input
              type="password"
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
              minLength={mode === 'login' ? 1 : 8}
              label={mode === 'reset-password' ? 'New password' : t('Password')}
              placeholder={cloud ? 'Password' : 'Use a test password only'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn">
            {mode === 'login' ? title : t('Continue')}
          </button>
        </form>
        {mode === 'verify' && (
          <button
            className="link"
            onClick={() =>
              run(async () => {
                if (cloud) await api.auth.resendOtp(email)
                else send('verify')
                toast('Code renewed')
              })
            }
          >
            Resend code
          </button>
        )}
        {mode === 'login' ? (
          <>
            {cloud && (
              <>
                <button
                  className="btn outline"
                  onClick={() =>
                    api.auth.loginWithProvider(
                      'google',
                      location.href.split('#')[0],
                    )
                  }
                >
                  Continue with Google
                </button>
                <button
                  className="link"
                  onClick={() =>
                    api.auth.redirectToLogin(location.href.split('#')[0])
                  }
                >
                  Use hosted sign-in / MFA
                </button>
              </>
            )}
            <div className="row spread">
              <Link className="link" to={'/register' + suffix}>
                {t('Register')}
              </Link>
              <Link className="link" to={'/forgot-password' + suffix}>
                {t('Forgot password?')}
              </Link>
            </div>
          </>
        ) : (
          <Link
            className="link"
            to={'/login' + suffix}
            onClick={() => change('login')}
          >
            {t('Sign in')}
          </Link>
        )}
      </div>
    </main>
  )
}
export function Onboarding({ upgrade = false }) {
  const { user, t, run, profile, go, busy } = useShop(),
    [d, set] = useState({
      name: user.name || user.full_name || '',
      kind: upgrade ? 'artisan' : '',
      village: user.village || '',
      state: user.state || '',
      craft: '',
    })
  const [step, advance] = useState(0)
  const questions = [
    ['name', 'Tell me your name'],
    ['village', 'Where are you from?'],
    ['state', 'State'],
    ...(d.kind === 'artisan' ? [['craft', 'What do you make?']] : []),
  ]
  const [key, prompt] = questions[step]
  const put = (v) => set({ ...d, [key]: v })
  function next(e) {
    e.preventDefault()
    if (!d[key].trim()) return
    if (step === questions.length - 1)
      run(async () => {
        await profile({ ...d, profile_complete: true })
        if (d.kind === 'artisan') go('/seller')
        else if (
          ['/login', '/register', '/seller'].includes(
            location.hash.split('?')[0].slice(1),
          )
        )
          go('/marketplace')
      })
    else advance(step + 1)
  }
  return (
    <main className="wrap page">
      <section className="box auth stack">
        <div className="row spread">
          <span className="row">
            <Orb />
            Oryn
          </span>
          <Language />
        </div>
        {!d.kind ? (
          <>
            <h2>{t('Your profile')}</h2>
            {['Buyer', 'Artisan'].map((kind) => (
              <button
                key={kind}
                className="btn outline"
                onClick={() => set({ ...d, kind: kind.toLowerCase() })}
              >
                {t(kind)}
              </button>
            ))}
          </>
        ) : (
          <form className="stack" onSubmit={next}>
            <small>
              {step + 1} / {questions.length}
            </small>
            <h2>{t(prompt)}</h2>
            <div className="row">
              <input
                key={key}
                aria-label={prompt}
                required
                value={d[key]}
                onChange={(e) => put(e.target.value)}
              />
              <Voice set={put} />
            </div>
            <button className="btn" disabled={busy}>
              {t('Continue')}
            </button>
            {(step > 0 || !upgrade) && (
              <button
                type="button"
                className="link"
                onClick={() =>
                  step ? advance(step - 1) : set({ ...d, kind: '' })
                }
              >
                Back
              </button>
            )}
          </form>
        )}
        {upgrade && !cloud && <DemoSwitch />}
      </section>
    </main>
  )
}
