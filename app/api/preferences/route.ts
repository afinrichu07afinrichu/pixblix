import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { pixblixPreferences } from '@/lib/db/schema'
import { LANGUAGE_OPTIONS } from '@/lib/localization'

const themes = ['dark', 'light', 'ocean', 'graphite'] as const

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user.id ?? null
}

export async function GET() {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [preference] = await db
    .select({ language: pixblixPreferences.language, theme: pixblixPreferences.theme })
    .from(pixblixPreferences)
    .where(eq(pixblixPreferences.userId, userId))
    .limit(1)

  return NextResponse.json(preference ?? null)
}

export async function PUT(request: Request) {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as
    | { language?: unknown; theme?: unknown }
    | null
  const language = body?.language
  const theme = body?.theme
  const validLanguage = LANGUAGE_OPTIONS.some((option) => option.code === language)
  const validTheme = themes.some((option) => option === theme)

  if (!validLanguage || !validTheme) {
    return NextResponse.json({ error: 'Invalid preferences' }, { status: 400 })
  }

  await db
    .insert(pixblixPreferences)
    .values({ userId, language: language as string, theme: theme as string })
    .onConflictDoUpdate({
      target: pixblixPreferences.userId,
      set: { language: language as string, theme: theme as string, updatedAt: new Date() },
    })

  return NextResponse.json({ saved: true })
}
