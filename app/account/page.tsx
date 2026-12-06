import type { Metadata } from 'next'
import { cookies, headers } from 'next/headers'
import { AccountForm } from '@/components/account-form'
import { AccountPanel } from '@/components/account-panel'
import { auth } from '@/lib/auth'
import { LANGUAGE_OPTIONS, type LanguageCode } from '@/lib/localization'

export const metadata: Metadata = {
  title: 'Pixblix Account',
  description: 'Create or access your Pixblix account and keep your preferences in sync.',
}

export default async function AccountPage() {
  const requestHeaders = await headers()
  const session = await auth.api.getSession({ headers: requestHeaders })
  const cookieStore = await cookies()
  const requestedLanguage = cookieStore.get('pixblix-language')?.value
  const language = LANGUAGE_OPTIONS.some((option) => option.code === requestedLanguage)
    ? (requestedLanguage as LanguageCode)
    : 'en'

  return (
    <main className="account-shell">
      <div className="account-grid" aria-hidden="true" />
      {session?.user ? (
        <AccountPanel name={session.user.name} email={session.user.email} language={language} />
      ) : (
        <AccountForm language={language} />
      )}
    </main>
  )
}
