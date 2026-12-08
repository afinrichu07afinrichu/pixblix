import { NextRequest, NextResponse } from 'next/server'
import type { SearchTab, SearchResult } from '@/types/search'

const allowedTypes = new Set<SearchTab>(['web', 'image', 'news', 'video'])
const json = async <T,>(url: string): Promise<T | null> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(7000), headers: { 'User-Agent': 'Pixblix/1.0 (keyless public search)' }, next: { revalidate: 300 } })
    if (!response.ok) return null
    return await response.json() as T
  } catch { return null }
}
const safeLink = (url: unknown, fallback = '') => typeof url === 'string' && /^https:\/\//i.test(url) ? url : fallback
const plainText = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const query = (params.get('q') || '').replace(/[<>]/g, '').trim().slice(0, 160)
  const rawType = (params.get('type') || params.get('tab') || 'web').toLowerCase() as SearchTab
  const type = allowedTypes.has(rawType) ? rawType : 'web'
  const rawStart = Number(params.get('start') || 1)
  const start = Number.isInteger(rawStart) ? Math.min(Math.max(rawStart, 1), 91) : 1
  if (!query) return NextResponse.json({ error: 'A search query is required.' }, { status: 400 })
  const started = performance.now()
  const questions = [
    { question: `What is ${query}?`, answer: 'Explore the linked public references below for definitions and context.' },
    { question: `What is the latest research on ${query}?`, answer: 'Browse recent reporting and research links in the News tab.' },
  ]
  let results: SearchResult[] = []
  let answer = ''
  let answerSource = ''
  let total = '0'

  if (type === 'image') {
    const url = new URL('https://commons.wikimedia.org/w/api.php')
    url.search = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: query, gsrnamespace: '6', gsrlimit: '24', prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '640', format: 'json', origin: '*' }).toString()
    const payload = await json<{ query?: { pages?: Record<string, { title?: string; imageinfo?: Array<{ url?: string; thumburl?: string }> }> } }>(url.toString())
    results = Object.values(payload?.query?.pages || {}).map((page) => {
      const image = page.imageinfo?.[0]
      const full = safeLink(image?.url)
      return { title: (page.title || 'Wikimedia image').replace(/^File:/, ''), link: full || 'https://commons.wikimedia.org', displayLink: 'commons.wikimedia.org', snippet: 'Image from Wikimedia Commons', image: full, thumbnail: safeLink(image?.thumburl, full) }
    }).filter((item) => Boolean(item.image))
    total = String(results.length)
  } else if (type === 'news') {
    const endpoint = new URL('https://hn.algolia.com/api/v1/search')
    endpoint.search = new URLSearchParams({ query, tags: 'story', hitsPerPage: '20', page: String(Math.floor((start - 1) / 20)) }).toString()
    const payload = await json<{ nbHits?: number; hits?: Array<{ title?: string; story_title?: string; url?: string; objectID?: string; author?: string; created_at?: string; points?: number }> }>(endpoint.toString())
    results = (payload?.hits || []).map((hit) => {
      const link = safeLink(hit.url, `https://news.ycombinator.com/item?id=${hit.objectID || ''}`)
      return { title: hit.title || hit.story_title || 'Hacker News story', link, displayLink: new URL(link).hostname, snippet: `${hit.points || 0} points on Hacker News`, source: hit.author ? `Hacker News · ${hit.author}` : 'Hacker News', publishedAt: hit.created_at ? new Date(hit.created_at).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : 'Recent', image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=640&q=75', thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=640&q=75' }
    })
    total = String(payload?.nbHits || results.length)
  } else if (type === 'video') {
    const encoded = encodeURIComponent(query)
    results = [
      { title: `Search YouTube for ${query}`, link: `https://www.youtube.com/results?search_query=${encoded}`, displayLink: 'youtube.com', snippet: 'Open YouTube to explore videos related to your search.', source: 'YouTube', duration: 'Search videos', image: 'https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=640&q=75', thumbnail: 'https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=640&q=75' },
      { title: `Search Vimeo for ${query}`, link: `https://vimeo.com/search?q=${encoded}`, displayLink: 'vimeo.com', snippet: 'Browse creator videos on Vimeo.', source: 'Vimeo', duration: 'Search videos', image: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=640&q=75', thumbnail: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=640&q=75' },
    ]
    total = '2 video search sources'
  } else {
    const searchUrl = new URL('https://en.wikipedia.org/w/api.php')
    searchUrl.search = new URLSearchParams({ action: 'query', list: 'search', srsearch: query, srlimit: '10', sroffset: String(start - 1), format: 'json', origin: '*' }).toString()
    const crossrefUrl = new URL('https://api.crossref.org/works')
    crossrefUrl.search = new URLSearchParams({ 'query.bibliographic': query, rows: '5', offset: String(start - 1), select: 'title,URL,abstract,author,published-print,published-online' }).toString()
    const stackExchangeUrl = new URL('https://api.stackexchange.com/2.3/search/advanced')
    stackExchangeUrl.search = new URLSearchParams({ order: 'desc', sort: 'relevance', q: query, site: 'stackoverflow', pagesize: '5', page: String(Math.ceil(start / 10)) }).toString()
    const [searchPayload, summary, duck, communityPayload, crossrefPayload, stackExchangePayload] = await Promise.all([
      json<{ query?: { search?: Array<{ title: string; snippet: string; pageid: number }>; searchinfo?: { totalhits?: number } } }>(searchUrl.toString()),
      json<{ title?: string; extract?: string; content_urls?: { desktop?: { page?: string } }; thumbnail?: { source?: string }; originalimage?: { source?: string } }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.replace(/\s+/g, '_'))}`),
      json<{ AbstractText?: string; AbstractURL?: string; RelatedTopics?: Array<{ Text?: string; FirstURL?: string }> }>(`https://api.duckduckgo.com/?${new URLSearchParams({ q: query, format: 'json', no_html: '1', skip_disambig: '1' })}`),
      json<{ nbHits?: number; hits?: Array<{ title?: string; story_title?: string; url?: string; objectID?: string; author?: string; points?: number }> }>(`https://hn.algolia.com/api/v1/search?${new URLSearchParams({ query, tags: 'story', hitsPerPage: '10', page: String(Math.floor((start - 1) / 10)) })}`),
      json<{ message?: { items?: Array<{ title?: string[]; URL?: string; abstract?: string; author?: Array<{ given?: string; family?: string }>; 'published-print'?: { 'date-parts'?: number[][] }; 'published-online'?: { 'date-parts'?: number[][] } }> } }>(crossrefUrl.toString()),
      json<{ items?: Array<{ title?: string; link?: string; body?: string; score?: number; answer_count?: number; is_answered?: boolean; tags?: string[] }> }>(stackExchangeUrl.toString()),
    ])
    const searchRows = searchPayload?.query?.search || []
    const wikipediaResults = searchRows.map((item) => {
      const link = `https://en.wikipedia.org/?curid=${item.pageid}`
      return { title: item.title, link, displayLink: 'en.wikipedia.org', snippet: plainText(item.snippet), source: 'Wikipedia', image: '', thumbnail: '' }
    })
    const communityResults = (communityPayload?.hits || []).map((hit) => {
      const link = safeLink(hit.url, `https://news.ycombinator.com/item?id=${hit.objectID || ''}`)
      return {
        title: hit.title || hit.story_title || 'Hacker News discussion',
        link,
        displayLink: new URL(link).hostname,
        snippet: `${hit.points || 0} points · shared by ${hit.author || 'Hacker News readers'}`,
        source: 'Hacker News',
      }
    })
    const researchResults = (crossrefPayload?.message?.items || []).map((item) => {
      const link = safeLink(item.URL)
      const author = item.author?.slice(0, 2).map((person) => [person.given, person.family].filter(Boolean).join(' ')).filter(Boolean).join(', ')
      const dateParts = item['published-print']?.['date-parts']?.[0] || item['published-online']?.['date-parts']?.[0]
      const publishedAt = dateParts?.length ? String(dateParts[0]) : undefined
      return {
        title: item.title?.[0] || 'Research publication',
        link,
        displayLink: link ? new URL(link).hostname : 'api.crossref.org',
        snippet: `${author ? `${author}. ` : ''}${plainText(item.abstract || 'Research publication indexed by Crossref.').slice(0, 360)}`,
        source: `Crossref${publishedAt ? ` · ${publishedAt}` : ''}`,
      }
    }).filter((item) => item.link)
    const stackExchangeResults = (stackExchangePayload?.items || []).map((item) => {
      const link = safeLink(item.link)
      const tags = item.tags?.slice(0, 3).join(', ')
      return {
        title: item.title || 'Stack Overflow question',
        link,
        displayLink: link ? new URL(link).hostname : 'stackoverflow.com',
        snippet: `${plainText(item.body || 'Community programming question.').slice(0, 320)}${tags ? ` · ${tags}` : ''}`,
        source: `Stack Overflow · ${item.score || 0} votes · ${item.answer_count || 0} answers${item.is_answered ? ' · answered' : ''}`,
      }
    }).filter((item) => item.link)
    const title = summary?.title || ''
    const excerpt = summary?.extract || duck?.AbstractText || ''
    const summaryResult = title && summary?.content_urls?.desktop?.page ? [{
      title,
      link: safeLink(summary.content_urls.desktop.page),
      displayLink: 'en.wikipedia.org',
      snippet: excerpt.slice(0, 360),
      source: 'Wikipedia',
      image: safeLink(summary.originalimage?.source),
      thumbnail: safeLink(summary.thumbnail?.source),
    }] : []
    const related = duck?.RelatedTopics?.flatMap((item) => item.Text && item.FirstURL ? [{
      title: item.Text.split(' - ')[0].slice(0, 100),
      link: safeLink(item.FirstURL),
      displayLink: 'duckduckgo.com',
      snippet: item.Text.slice(0, 400),
      source: 'DuckDuckGo',
    }] : []) || []
    results = [...summaryResult, ...wikipediaResults.slice(0, 5), ...researchResults.slice(0, 5), ...stackExchangeResults.slice(0, 5), ...communityResults.slice(0, 5), ...related.slice(0, 5)]
      .filter((item, index, list) => item.link && list.findIndex((other) => other.link === item.link) === index)
      .slice(0, 20)
    answer = excerpt ? excerpt.slice(0, 900) : results.length ? `Found ${results.length} public references across the available sources for “${query}”. Open a result to read the source.` : `No matching public reference was found for “${query}”. Try a shorter or more specific search.`
    answerSource = safeLink(summary?.content_urls?.desktop?.page || duck?.AbstractURL)
    total = String(results.length)
  }

  return NextResponse.json({ query, type, results, totalResults: total, searchTime: Number(((performance.now() - started) / 1000).toFixed(2)), demo: false, answer, answerSource, questions }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } })
}
