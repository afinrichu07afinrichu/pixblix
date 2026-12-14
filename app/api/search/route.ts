import { NextRequest, NextResponse } from 'next/server'
import type { SearchTab, SearchResult } from '@/types/search'

const allowedTypes = new Set<SearchTab>(['web', 'app', 'image', 'news', 'video', 'place'])
const headers = { 'User-Agent': 'Pixblix/1.0 (public multi-source search)' }
const json = async <T,>(url: string): Promise<T | null> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(9000), headers, next: { revalidate: 300 } })
    if (!response.ok) return null
    return await response.json() as T
  } catch { return null }
}
const xml = async (url: string): Promise<string> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(9000), headers, next: { revalidate: 300 } })
    return response.ok ? await response.text() : ''
  } catch { return '' }
}
const safeLink = (url: unknown, fallback = '') => typeof url === 'string' && /^https?:\/\//i.test(url) ? url : fallback
const plainText = (html: string) => html.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => (() => { const code = Number(n); return code >= 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '' })()).trim()
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }
const rssItems = (body: string, source: string): SearchResult[] => {
  const items = body.match(/<item\b[\s\S]*?<\/item>/gi) || []
  return items.map((item) => {
    const read = (tag: string) => {
      const match = item.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + tag + '>', 'i'))
      return match ? plainText(match[1]) : ''
    }
    const link = safeLink(read('link'))
    return {
      title: read('title') || 'News article',
      link,
      displayLink: host(link),
      snippet: read('description').slice(0, 360) || 'Open the publisher to read this report.',
      source,
      publishedAt: read('pubDate') || 'Recent',
    }
  }).filter((item) => item.link && item.title)
}
const normalizeLink = (value: string) => {
  try {
    const url = new URL(value)
    url.hash = ''
    if (url.hostname.toLowerCase().startsWith('www.')) url.hostname = url.hostname.slice(4)
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1)
    return url.toString()
  } catch { return value }
}
const unique = (items: SearchResult[]) => items.filter((item, index) => item.link && items.findIndex((other) => normalizeLink(other.link) === normalizeLink(item.link)) === index)
const rankResults = (items: SearchResult[], query: string) => {
  const normalizedQuery = query.toLowerCase().trim()
  const terms = normalizedQuery.split(' ').filter((term) => term.length > 1)
  const score = (item: SearchResult) => {
    const title = item.title.toLowerCase()
    const text = `${title} ${item.snippet.toLowerCase()}`
    return (title === normalizedQuery ? 100 : 0)
      + (title.includes(normalizedQuery) ? 40 : 0)
      + terms.reduce((sum, term) => sum + (title.includes(term) ? 8 : 0) + (text.includes(term) ? 2 : 0), 0)
  }
  return [...items].sort((a, b) => score(b) - score(a))
}
type NasaImageItem = { data?: Array<{ title?: string; description?: string; nasa_id?: string; date_created?: string }>; links?: Array<{ href?: string }> }
const newsRss = (query: string) => {
  const url = new URL('https://news.google.com/rss/search')
  url.search = new URLSearchParams({ q: query || 'top news India OR world', hl: 'en-IN', gl: 'IN', ceid: 'IN:en' }).toString()
  return url.toString()
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const query = (params.get('q') || '').replace(/[<>]/g, '').trim().slice(0, 160)
  const rawType = (params.get('type') || params.get('tab') || 'web').toLowerCase() as SearchTab
  const type = allowedTypes.has(rawType) ? rawType : 'web'
  const rawStart = Number(params.get('start') || 1)
  const start = Number.isInteger(rawStart) ? Math.min(Math.max(rawStart, 1), 91) : 1
  if (!query && type !== 'news') return NextResponse.json({ error: 'A search query is required.' }, { status: 400 })
  const effectiveQuery = query || 'top news India OR world'
  const started = performance.now()
  const questions = query ? [
    { question: `What is ${query}?`, answer: 'Explore the linked public references below for definitions and context.' },
    { question: `What is the latest research on ${query}?`, answer: 'Browse research publications and news reports from the linked sources.' },
  ] : []
  let results: SearchResult[] = []
  let answer = ''
  let answerSource = ''
  let total = '0'

  if (type === 'app') {
    const storeUrl = new URL('https://itunes.apple.com/search')
    storeUrl.search = new URLSearchParams({ term: query, entity: 'software', limit: '30', country: 'in' }).toString()
    const [store, play, fdroid] = await Promise.all([
      json<{ resultCount?: number; results?: Array<{ trackName?: string; sellerName?: string; description?: string; trackViewUrl?: string; artworkUrl512?: string; artworkUrl100?: string; averageUserRating?: number; userRatingCount?: number; primaryGenreName?: string }> }>(storeUrl.toString()),
      Promise.resolve({ url: `https://play.google.com/store/search?q=${encodeURIComponent(query)}&c=apps` }),
      Promise.resolve({ url: `https://search.f-droid.org/?q=${encodeURIComponent(query)}` }),
    ])
    const appResults: SearchResult[] = (store?.results || []).map((app) => ({
      title: app.trackName || 'App',
      link: safeLink(app.trackViewUrl),
      displayLink: 'apps.apple.com',
      snippet: `${app.sellerName || 'App publisher'} · ${app.primaryGenreName || 'App'}${app.averageUserRating ? ` · ★ ${app.averageUserRating.toFixed(1)} (${app.userRatingCount || 0} ratings)` : ''}. ${plainText(app.description || '').slice(0, 220)}`,
      source: 'Apple App Store',
      image: safeLink(app.artworkUrl512),
      thumbnail: safeLink(app.artworkUrl100 || app.artworkUrl512),
    })).filter((item) => item.link)
    results = unique([
      ...appResults,
      { title: `Search “${query}” on Google Play`, link: play.url, displayLink: 'play.google.com', snippet: 'Find Android apps on the official Google Play Store. Availability depends on your device and country.', source: 'Google Play' },
      { title: `Search “${query}” on F-Droid`, link: fdroid.url, displayLink: 'f-droid.org', snippet: 'Find free and open-source Android apps in the F-Droid catalogue.', source: 'F-Droid' },
    ]).slice(0, 32)
    total = String(store?.resultCount || results.length)
    answer = `App search for “${query}”. Results include Apple App Store listings and direct searches for Google Play and F-Droid. Open a store result to view availability and install options.`
    answerSource = play.url
  } else if (type === 'image') {
    const commonsUrl = new URL('https://commons.wikimedia.org/w/api.php')
    commonsUrl.search = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: query, gsrnamespace: '6', gsrlimit: '18', prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '640', format: 'json', origin: '*' }).toString()
    const nasaUrl = new URL('https://images-api.nasa.gov/search')
    nasaUrl.search = new URLSearchParams({ q: query, media_type: 'image', page_size: '12' }).toString()
    const archiveUrl = new URL('https://archive.org/advancedsearch.php')
    archiveUrl.search = new URLSearchParams({ q: `(${query}) AND mediatype:image`, fl: 'identifier,title,description', rows: '12', page: String(Math.ceil(start / 12)), output: 'json' }).toString()
    const [commons, nasa, archive] = await Promise.all([
      json<{ query?: { pages?: Record<string, { title?: string; imageinfo?: Array<{ url?: string; thumburl?: string }> }> } }>(commonsUrl.toString()),
      json<{ collection?: { items?: NasaImageItem[] } | NasaImageItem[] }>(nasaUrl.toString()),
      json<{ response?: { docs?: Array<{ identifier?: string; title?: string; description?: string }> } }>(archiveUrl.toString()),
    ])
    const commonsResults = Object.values(commons?.query?.pages || {}).map((page) => {
      const image = page.imageinfo?.[0]
      const full = safeLink(image?.url)
      return { title: (page.title || 'Wikimedia image').replace(/^File:/, ''), link: full || 'https://commons.wikimedia.org', displayLink: 'commons.wikimedia.org', snippet: 'Image from Wikimedia Commons. Check the original file page for its licence.', image: full, thumbnail: safeLink(image?.thumburl, full), source: 'Wikimedia Commons' }
    }).filter((item) => Boolean(item.image))
    const nasaItems: NasaImageItem[] = Array.isArray(nasa?.collection) ? nasa.collection : Array.isArray(nasa?.collection?.items) ? nasa.collection.items : []
    const nasaResults = nasaItems.flatMap((entry) => {
      const data = entry.data?.[0]
      const image = entry.links?.find((link) => link.href)?.href
      const link = data?.nasa_id ? `https://images.nasa.gov/details/${encodeURIComponent(data.nasa_id)}` : safeLink(image)
      return image ? [{ title: data?.title || 'NASA image', link, displayLink: 'images.nasa.gov', snippet: (data?.description || 'Image from NASA public media library.').slice(0, 320), image: safeLink(image), thumbnail: safeLink(image), source: 'NASA' }] : []
    })
    const archiveResults = (archive?.response?.docs || []).map((doc) => {
      const link = doc.identifier ? `https://archive.org/details/${encodeURIComponent(doc.identifier)}` : ''
      const image = doc.identifier ? `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}` : ''
      return { title: doc.title || 'Internet Archive image collection', link, displayLink: 'archive.org', snippet: plainText(doc.description || 'Image collection indexed by Internet Archive.').slice(0, 320), image, thumbnail: image, source: 'Internet Archive' }
    }).filter((item) => item.link)
    results = rankResults(unique([...commonsResults, ...nasaResults, ...archiveResults]), query).slice(0, 30)
    total = String(results.length)
  } else if (type === 'news') {
    const gdeltUrl = new URL('https://api.gdeltproject.org/api/v2/doc/doc')
    gdeltUrl.search = new URLSearchParams({ query: query || '("India" OR "world")', mode: 'ArtList', format: 'json', sort: 'DateDesc', maxrecords: '50', sourcelang: 'english' }).toString()
    const publisherFeeds = [
      { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
      { name: 'BBC India', url: 'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml' },
      { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
      { name: 'DW News', url: 'https://rss.dw.com/rdf/rss-en-all' },
      { name: 'The Guardian', url: 'https://www.theguardian.com/world/rss' },
      { name: 'NPR', url: 'https://feeds.npr.org/1001/rss.xml' },
      { name: 'The Hindu', url: 'https://www.thehindu.com/news/national/feeder/default.rss' },
      { name: 'The Indian Express', url: 'https://indianexpress.com/section/india/feed/' },
      { name: 'NDTV', url: 'https://feeds.feedburner.com/ndtvnews-top-stories' },
      { name: 'PIB India', url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1' },
    ]
    const [googleRssBody, gdelt, ...feedBodies] = await Promise.all([
      xml(newsRss(query || 'India OR world news')),
      json<{ articles?: Array<{ title?: string; url?: string; domain?: string; seendate?: string; socialimage?: string; sourcecountry?: string; language?: string }> }>(gdeltUrl.toString()),
      ...publisherFeeds.map((feed) => xml(feed.url)),
    ])
    const googleResults = rssItems(googleRssBody, 'Google News')
    const queryTerms = query.toLowerCase().split(/\s+/).filter((term) => term.length > 2 && !['the', 'and', 'for', 'with', 'from', 'latest', 'news'].includes(term))
    const publisherResults = feedBodies.flatMap((body, index) =>
      rssItems(body, publisherFeeds[index].name).filter((item) => {
        if (!query) return true
        const searchable = `${item.title} ${item.snippet}`.toLowerCase()
        return queryTerms.length ? queryTerms.every((term) => searchable.includes(term)) : searchable.includes(query.toLowerCase())
      }),
    )
    const gdeltResults = (gdelt?.articles || []).map((article) => {
      const link = safeLink(article.url)
      return {
        title: article.title || 'News report',
        link,
        displayLink: article.domain || host(link),
        snippet: `Reported by ${article.domain || 'news publisher'}${article.sourcecountry ? ` · ${article.sourcecountry}` : ''}.`,
        source: article.domain || 'GDELT News Index',
        publishedAt: article.seendate || 'Recent',
        image: safeLink(article.socialimage),
        thumbnail: safeLink(article.socialimage),
      }
    }).filter((item) => item.link)
    results = rankResults(unique([...publisherResults, ...googleResults, ...gdeltResults]), query).slice(0, 60)
    total = String(results.length)
    answer = query
      ? `News search results for “${query}” from Google News publisher feeds and the GDELT global news index.`
      : 'Latest headlines from multiple international and Indian publishers, alongside Google News and the GDELT global news index. Each story is labelled with its publisher.'
    answerSource = 'https://news.google.com/'
  } else if (type === 'place') {
    const placesUrl = new URL('https://nominatim.openstreetmap.org/search')
    placesUrl.search = new URLSearchParams({ q: query, format: 'jsonv2', addressdetails: '1', limit: '20' }).toString()
    const places = await json<Array<{ place_id?: number; name?: string; display_name?: string; lat?: string; lon?: string; type?: string; class?: string }>>(placesUrl.toString())
    results = (places || []).map((place) => {
      const label = place.name || place.display_name?.split(',')[0] || 'Place'
      const lat = Number(place.lat)
      const lon = Number(place.lon)
      const link = Number.isFinite(lat) && Number.isFinite(lon) ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}` : 'https://www.openstreetmap.org/'
      return { title: label, link, displayLink: 'openstreetmap.org', snippet: [place.type, place.display_name].filter(Boolean).join(' · '), source: 'OpenStreetMap' }
    })
    total = String(results.length)
    answer = `Place results for “${query}” from OpenStreetMap community map data. Verify details and opening hours before travelling.`
    answerSource = 'https://www.openstreetmap.org/'
  } else if (type === 'video') {
    const peerTubeUrl = new URL('https://peertube.tv/api/v1/search/videos')
    peerTubeUrl.search = new URLSearchParams({ search: query, count: '20', sort: '-publishedAt' }).toString()
    const archiveUrl = new URL('https://archive.org/advancedsearch.php')
    archiveUrl.search = new URLSearchParams({ q: `(${query}) AND mediatype:movies`, fl: 'identifier,title,description', rows: '15', page: String(Math.ceil(start / 15)), output: 'json' }).toString()
    const [peerTube, archive] = await Promise.all([
      json<{ data?: Array<{ name?: string; description?: string; url?: string; uuid?: string; thumbnailPath?: string; channel?: { displayName?: string }; publishedAt?: string; duration?: number }> }>(peerTubeUrl.toString()),
      json<{ response?: { docs?: Array<{ identifier?: string; title?: string; description?: string }> } }>(archiveUrl.toString()),
    ])
    const peerResults = (peerTube?.data || []).map((video) => {
      const link = safeLink(video.url, video.uuid ? `https://peertube.tv/videos/watch/${video.uuid}` : '')
      const image = safeLink(video.thumbnailPath, '')
      return { title: video.name || 'PeerTube video', link, displayLink: host(link), snippet: plainText(video.description || 'Community-hosted video.').slice(0, 320), source: `PeerTube${video.channel?.displayName ? ` · ${video.channel.displayName}` : ''}`, duration: video.duration ? `${Math.floor(video.duration / 60)}:${String(video.duration % 60).padStart(2, '0')}` : undefined, image, thumbnail: image, publishedAt: video.publishedAt || undefined }
    }).filter((item) => item.link)
    const archiveResults = (archive?.response?.docs || []).map((video) => {
      const link = video.identifier ? `https://archive.org/details/${encodeURIComponent(video.identifier)}` : ''
      const image = video.identifier ? `https://archive.org/services/img/${encodeURIComponent(video.identifier)}` : ''
      return { title: video.title || 'Internet Archive video', link, displayLink: 'archive.org', snippet: plainText(video.description || 'Video from Internet Archive.').slice(0, 320), source: 'Internet Archive', image, thumbnail: image }
    }).filter((item) => item.link)
    results = rankResults(unique([...peerResults, ...archiveResults]), query).slice(0, 30)
    total = String(results.length)
  } else {
    const wikiUrl = new URL('https://en.wikipedia.org/w/api.php')
    wikiUrl.search = new URLSearchParams({ action: 'query', list: 'search', srsearch: query, srlimit: '8', sroffset: String(start - 1), format: 'json', origin: '*' }).toString()
    const crossrefUrl = new URL('https://api.crossref.org/works')
    crossrefUrl.search = new URLSearchParams({ 'query.bibliographic': query, rows: '5', offset: String(start - 1), select: 'title,URL,abstract,author,published-print,published-online' }).toString()
    const openAlexUrl = new URL('https://api.openalex.org/works')
    openAlexUrl.search = new URLSearchParams({ search: query, per_page: '5', page: String(Math.ceil(start / 5)), select: 'id,doi,title,publication_year,authorships,primary_location,biblio' }).toString()
    const arxivUrl = new URL('https://export.arxiv.org/api/query')
    arxivUrl.search = new URLSearchParams({ search_query: `all:${query}`, start: String(start - 1), max_results: '5', sortBy: 'relevance', sortOrder: 'descending' }).toString()
    const pubmedUrl = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi')
    pubmedUrl.search = new URLSearchParams({ db: 'pubmed', term: query, retmode: 'json', retmax: '5', retstart: String(start - 1), sort: 'relevance' }).toString()
    const booksUrl = new URL('https://openlibrary.org/search.json')
    booksUrl.search = new URLSearchParams({ q: query, limit: '5', page: String(Math.ceil(start / 5)), fields: 'key,title,author_name,first_publish_year,cover_i,edition_count' }).toString()
    const githubUrl = new URL('https://api.github.com/search/repositories')
    githubUrl.search = new URLSearchParams({ q: query, sort: 'stars', order: 'desc', per_page: '5', page: String(Math.ceil(start / 5)) }).toString()
    const stackUrl = new URL('https://api.stackexchange.com/2.3/search/advanced')
    stackUrl.search = new URLSearchParams({ order: 'desc', sort: 'relevance', q: query, site: 'stackoverflow', pagesize: '5', page: String(Math.ceil(start / 5)) }).toString()
    const summaryUrl = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(query.replace(/\s+/g, '_'))
    const duckUrl = `https://api.duckduckgo.com/?${new URLSearchParams({ q: query, format: 'json', no_html: '1', skip_disambig: '1' })}`
    const [wiki, summary, duck, crossref, openAlex, arxivText, pubmed, books, github, stack] = await Promise.all([
      json<{ query?: { search?: Array<{ title: string; snippet: string; pageid: number }> } }>(wikiUrl.toString()),
      json<{ title?: string; extract?: string; content_urls?: { desktop?: { page?: string } }; thumbnail?: { source?: string }; originalimage?: { source?: string } }>(summaryUrl),
      json<{ AbstractText?: string; AbstractURL?: string; RelatedTopics?: Array<{ Text?: string; FirstURL?: string }> }>(duckUrl),
      json<{ message?: { items?: Array<{ title?: string[]; URL?: string; abstract?: string; author?: Array<{ given?: string; family?: string }>; 'published-print'?: { 'date-parts'?: number[][] }; 'published-online'?: { 'date-parts'?: number[][] } }> } }>(crossrefUrl.toString()),
      json<{ results?: Array<{ id?: string; doi?: string; title?: string; publication_year?: number; authorships?: Array<{ author?: { display_name?: string } }>; primary_location?: { landing_page_url?: string } }> }>(openAlexUrl.toString()),
      xml(arxivUrl.toString()),
      json<{ esearchresult?: { idlist?: string[] } }>(pubmedUrl.toString()),
      json<{ docs?: Array<{ key?: string; title?: string; author_name?: string[]; first_publish_year?: number; cover_i?: number }> }>(booksUrl.toString()),
      json<{ items?: Array<{ full_name?: string; html_url?: string; description?: string; stargazers_count?: number; language?: string }> }>(githubUrl.toString()),
      json<{ items?: Array<{ title?: string; link?: string; body?: string; score?: number; answer_count?: number; is_answered?: boolean; tags?: string[] }> }>(stackUrl.toString()),
    ])
    const rows = wiki?.query?.search || []
    const wikiResults = rows.map((item) => ({ title: item.title, link: `https://en.wikipedia.org/?curid=${item.pageid}`, displayLink: 'en.wikipedia.org', snippet: plainText(item.snippet), source: 'Wikipedia' }))
    const crossrefResults = (crossref?.message?.items || []).map((item) => {
      const link = safeLink(item.URL)
      const author = item.author?.slice(0, 2).map((person) => [person.given, person.family].filter(Boolean).join(' ')).filter(Boolean).join(', ')
      const date = item['published-print']?.['date-parts']?.[0]?.[0] || item['published-online']?.['date-parts']?.[0]?.[0]
      return { title: item.title?.[0] || 'Research publication', link, displayLink: host(link), snippet: `${author ? author + '. ' : ''}${plainText(item.abstract || 'Research metadata indexed by Crossref.').slice(0, 300)}`, source: `Crossref${date ? ` · ${date}` : ''}` }
    }).filter((item) => item.link)
    const openAlexResults = (openAlex?.results || []).map((item) => {
      const link = safeLink(item.primary_location?.landing_page_url || item.doi || item.id)
      return { title: item.title || 'Scholarly work', link, displayLink: host(link), snippet: `Academic work${item.publication_year ? ` · ${item.publication_year}` : ''}${item.authorships?.[0]?.author?.display_name ? ` · ${item.authorships[0].author.display_name}` : ''}`, source: 'OpenAlex' }
    }).filter((item) => item.link)
    const arxivResults: SearchResult[] = (arxivText.split('<entry>').slice(1).map((part) => '<entry>' + part.split('</entry>')[0] + '</entry>')).map((entry) => {
      const read = (tag: string) => {
        const match = entry.match(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + tag + '>', 'i'))
        return match ? plainText(match[1]) : ''
      }
      const link = safeLink(read('id'))
      return { title: read('title') || 'arXiv paper', link, displayLink: 'arxiv.org', snippet: read('summary').slice(0, 320), source: 'arXiv', publishedAt: read('published') }
    }).filter((item) => item.link)
    const pubmedResults = (pubmed?.esearchresult?.idlist || []).map((id) => ({ title: `PubMed record ${id}`, link: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, displayLink: 'pubmed.ncbi.nlm.nih.gov', snippet: 'Biomedical and life-sciences literature record. Open PubMed for the abstract and citation details.', source: 'PubMed' }))
    const bookResults = (books?.docs || []).map((book) => {
      const link = book.key ? `https://openlibrary.org${book.key}` : ''
      const image = book.cover_i ? `https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg` : ''
      return { title: book.title || 'Book', link, displayLink: 'openlibrary.org', snippet: `${book.author_name?.slice(0, 3).join(', ') || 'Unknown author'}${book.first_publish_year ? ` · first published ${book.first_publish_year}` : ''}`, source: 'Open Library', image, thumbnail: image }
    }).filter((item) => item.link)
    const githubResults = (github?.items || []).map((item) => {
      const link = safeLink(item.html_url)
      return { title: item.full_name || 'GitHub repository', link, displayLink: 'github.com', snippet: `${item.description || 'Public source-code repository.'}${item.language ? ` · ${item.language}` : ''}`, source: `GitHub · ★ ${item.stargazers_count || 0}` }
    }).filter((item) => item.link)
    const stackResults = (stack?.items || []).map((item) => {
      const link = safeLink(item.link)
      return { title: item.title || 'Stack Overflow question', link, displayLink: host(link), snippet: `${plainText(item.body || 'Community programming question.').slice(0, 260)} · ${item.tags?.slice(0, 3).join(', ') || 'Q&A'}`, source: `Stack Overflow · ${item.score || 0} votes · ${item.answer_count || 0} answers` }
    }).filter((item) => item.link)
    const title = summary?.title || ''
    const excerpt = summary?.extract || duck?.AbstractText || ''
    const summaryResults = title && summary?.content_urls?.desktop?.page ? [{ title, link: safeLink(summary.content_urls.desktop.page), displayLink: 'en.wikipedia.org', snippet: excerpt.slice(0, 360), source: 'Wikipedia', image: safeLink(summary.originalimage?.source), thumbnail: safeLink(summary.thumbnail?.source) }] : []
    const related = Array.isArray(duck?.RelatedTopics) ? duck.RelatedTopics.flatMap((item) => item.Text && item.FirstURL ? [{ title: item.Text.split(' - ')[0].slice(0, 100), link: safeLink(item.FirstURL), displayLink: host(item.FirstURL), snippet: item.Text.slice(0, 300), source: 'DuckDuckGo' }] : []) : []
    results = rankResults(unique([...summaryResults, ...wikiResults, ...crossrefResults, ...openAlexResults, ...arxivResults, ...pubmedResults, ...bookResults, ...githubResults, ...stackResults, ...related]), query).slice(0, 40)
    answer = excerpt ? excerpt.slice(0, 900) : results.length ? `Found public references across ${new Set(results.map((item) => item.source).filter(Boolean)).size} source collections for “${query}”. Open a result to read the original source.` : `No matching public reference was found for “${query}”. Try a shorter or more specific search.`
    answerSource = safeLink(summary?.content_urls?.desktop?.page || duck?.AbstractURL)
    total = String(results.length)
  }

  return NextResponse.json({ query: effectiveQuery, type, results, totalResults: total, searchTime: Number(((performance.now() - started) / 1000).toFixed(2)), demo: false, answer, answerSource, questions }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } })
}
