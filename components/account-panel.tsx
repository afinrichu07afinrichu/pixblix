'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { accountMessages, type LanguageCode } from '@/lib/localization'

export function AccountPanel({ name, email, language }: { name: string; email: string; language: LanguageCode }) {
  const router = useRouter()
  const copy = accountMessages[language]
  const [signOutError, setSignOutError] = useState(false)
  const [loading, setLoading] = useState(false)
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  async function handleSignOut() {
    setLoading(true)
    setSignOutError(false)
    try {
      const result = await authClient.signOut()
      if (result.error) {
        setSignOutError(true)
        return
      }
      router.replace('/')
      router.refresh()
    } catch {
      setSignOutError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="account-card account-profile" aria-labelledby="account-title">
      <div className="account-mark" aria-hidden="true">P</div>
      <p className="account-eyebrow">PIXBLIX ACCOUNT</p>
      <h1 id="account-title">{copy.profileTitle}</h1>
      <p className="account-description">{copy.accountReady}</p>
      <div className="profile-identity">
        <span className="profile-avatar" aria-hidden="true">{initials || 'P'}</span>
        <div><strong>{name}</strong><span>{email}</span></div>
      </div>
      {signOutError && <p className="account-error" role="alert">{copy.genericError}</p>}
      <button className="account-submit account-signout" type="button" onClick={handleSignOut} disabled={loading}>
        {loading ? copy.pleaseWait : copy.signOut}
      </button>
      <Link className="account-back" href="/">{copy.backToPixblix}</Link>
    </section>
  )
}
