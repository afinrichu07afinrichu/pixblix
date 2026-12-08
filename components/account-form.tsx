'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { accountMessages, type LanguageCode } from '@/lib/localization'

export function AccountForm({ language }: { language: LanguageCode }) {
  const router = useRouter()
  const copy = accountMessages[language]
  const [mode, setMode] = useState<'sign-up' | 'sign-in'>('sign-up')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const isSignUp = mode === 'sign-up'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(false)
    setLoading(true)

    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })

      if (result.error) {
        setError(true)
        return
      }

      router.push('/')
      router.refresh()
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="account-card" aria-labelledby="account-title">
      <div className="account-mark" aria-hidden="true">P</div>
      <p className="account-eyebrow">PIXBLIX ACCOUNT</p>
      <h1 id="account-title">{isSignUp ? copy.createTitle : copy.signInTitle}</h1>
      <p className="account-description">{copy.description}</p>

      <div className="account-mode-switch" role="group" aria-label={copy.account}>
        <button type="button" aria-pressed={isSignUp} className={isSignUp ? 'active' : ''} onClick={() => { setMode('sign-up'); setError(false) }}>
          {copy.createAccount}
        </button>
        <button type="button" aria-pressed={!isSignUp} className={!isSignUp ? 'active' : ''} onClick={() => { setMode('sign-in'); setError(false) }}>
          {copy.signIn}
        </button>
      </div>

      <form className="account-form" onSubmit={handleSubmit}>
        {isSignUp && (
          <label>
            <span>{copy.name}</span>
            <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required maxLength={80} />
          </label>
        )}
        <label>
          <span>{copy.email}</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} />
        </label>
        <label>
          <span>{copy.password}</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignUp ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} />
          {isSignUp && <small>{copy.passwordHint}</small>}
        </label>
        {error && <p className="account-error" role="alert">{copy.genericError}</p>}
        <button className="account-submit" type="submit" disabled={loading}>
          {loading ? copy.pleaseWait : isSignUp ? copy.createAccount : copy.signIn}
        </button>
      </form>
      <p className="account-footnote">{copy.secureNote}</p>
    </section>
  )
}
