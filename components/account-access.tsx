'use client'

import Link from 'next/link'
import { UserRound } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { accountMessages, type LanguageCode } from '@/lib/localization'

export function AccountAccess({ language }: { language: LanguageCode }) {
  const { data: session } = authClient.useSession()
  const label = accountMessages[language].account
  const name = session?.user.name?.trim()
  const initials = name
    ?.split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <Link
      href="/account"
      className="account-access"
      aria-label={name ? `${label}: ${name}` : label}
      title={name || label}
    >
      {initials ? <span className="account-avatar" aria-hidden="true">{initials}</span> : <UserRound size={17} aria-hidden="true" />}
      {name && <span className="account-access-name">{name.split(/\s+/)[0]}</span>}
    </Link>
  )
}
