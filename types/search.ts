export type SearchTab = 'web' | 'app' | 'image' | 'news' | 'video' | 'place'
export type SearchResult = {
  title: string
  link: string
  displayLink: string
  snippet: string
  image?: string
  thumbnail?: string
  duration?: string
  source?: string
  publishedAt?: string
}
export type SearchResponse = {
  query: string
  type: SearchTab
  results: SearchResult[]
  totalResults: string
  searchTime: number
  demo: boolean
  answer: string
  answerSource?: string
  questions: { question: string; answer: string }[]
}
