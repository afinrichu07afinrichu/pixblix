import { Suspense } from 'react'
import PixblixApp from '@/components/pixblix-app'

export default function Home() {
  return <Suspense fallback={<main className="app-shell" aria-label="Loading Pixblix" />}><PixblixApp /></Suspense>
}
