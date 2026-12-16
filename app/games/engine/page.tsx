import type { Metadata } from 'next'
import Pixblix3DEngine from '@/components/pixblix-3d-engine'

export const metadata: Metadata = {
  title: 'Neon Highway 3D',
  description: 'Play the Pixblix WebGL 3D driving prototype offline in single-player mode.',
  robots: { index: true, follow: true },
}

export default function GameEnginePage() {
  return <Pixblix3DEngine />
}
