import { Suspense } from 'react'
import PixblixApp from '@/components/pixblix-app'

export default function SearchPage() {
  return <Suspense fallback={<main className="app-shell" aria-label="Loading search results" />}><PixblixApp /></Suspense>
}
