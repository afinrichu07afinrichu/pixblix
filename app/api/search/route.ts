import { NextRequest, NextResponse } from 'next/server'
import { createAnswer, createMockResults } from '@/lib/mockData'
import type { SearchTab } from '@/types/search'

const allowedTypes = new Set<SearchTab>(['web', 'image', 'news', 'video'])
const questionsFor = (query: string) => [
  { question: `What should I know about ${query}?`, answer: `${query} is an evolving area. Start with trusted educational resources and recent research, then explore applications and viewpoints from across the field.` },
  { question: `Why is ${query} important today?`, answer: `New discoveries and practical advances are bringing ${query} into everyday conversations, research, and technology.` },
  { question: `Where can I learn more about ${query}?`, answer: `Explore university explainers, established research organizations, and first-party resources in the results above.` },
]

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') || '').trim().slice(0, 200)
  const rawType = (searchParams.get('type') || 'web').toLowerCase() as SearchTab
  const type = allowedTypes.has(rawType) ? rawType : 'web'
  const rawStart = Number(searchParams.get('start') || 1)
  const start = Number.isInteger(rawStart) ? Math.min(Math.max(rawStart, 1), 91) : 1
  if (query.length < 1) return NextResponse.json({ error: 'A search query is required.' }, { status: 400 })
  const started = performance.now()
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY
  const cx = process.env.GOOGLE_SEARCH_CX

  if (apiKey && cx && (type === 'web' || type === 'image')) {
    try {
      const params = new URLSearchParams({ key: apiKey, cx, q: query, start: String(start), num: '10' })
      if (type === 'image') params.set('searchType', 'image')
      const response = await fetch(`https://www.googleapis.com/customsearch/v1?${params}`, { signal: AbortSignal.timeout(5000), next: { revalidate: 60 } })
      if (response.ok) {
        const payload = await response.json()
        const items = Array.isArray(payload.items) ? payload.items : []
        const results = items.map((item: Record<string, unknown>) => {
          const image = item.image as Record<string, unknown> | undefined
          const thumbnail = image?.thumbnailLink || item.link
          return { title: String(item.title || 'Search result').slice(0, 300), link: String(item.link || '#'), displayLink: String(item.displayLink || ''), snippet: String(item.snippet || '').slice(0, 600), image: String(item.link || ''), thumbnail: String(thumbnail || '') }
        }).filter((item: {link:string}) => /^https:\/\//i.test(item.link))
        return NextResponse.json({ query, type, results, totalResults: String(payload.searchInformation?.formattedTotalResults || results.length), searchTime: Number(((performance.now() - started) / 1000).toFixed(2)), demo: false, answer: createAnswer(query), questions: questionsFor(query) }, { headers: { 'Cache-Control': 'private, no-store' } })
      }
    } catch { /* A provider timeout or quota issue falls through to demo mode. */ }
  }

  const results = createMockResults(query, type)
  return NextResponse.json({ query, type, results, totalResults: 'About 1,240,000', searchTime: Number(Math.max(.08, (performance.now() - started) / 1000).toFixed(2)), demo: true, answer: createAnswer(query), questions: questionsFor(query) }, { headers: { 'Cache-Control': 'private, no-store' } })
}
