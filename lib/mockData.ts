import type { SearchResult, SearchTab } from '@/types/search'

const photo = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=82`
const library: Record<string, { title: string; domain: string; snippet: string; image: string }[]> = {
  ai: [
    { title: 'The next generation of AI computing', domain: 'research.google', snippet: 'Explore how specialized processors are reshaping the way artificial intelligence is trained and deployed across the world.', image: 'photo-1677442136019-21780ecad995' },
    { title: 'Inside the silicon powering modern AI', domain: 'spectrum.ieee.org', snippet: 'A closer look at the architectures, memory systems, and design breakthroughs behind today’s accelerated computing.', image: 'photo-1518770660439-4636190af475' },
    { title: 'An open guide to machine learning', domain: 'developers.google.com', snippet: 'Learn the core ideas behind machine learning, neural networks, and building more capable digital systems.', image: 'photo-1620712943543-bcc4688e7485' },
  ],
  space: [
    { title: 'A new view of the universe', domain: 'science.nasa.gov', snippet: 'Discover recent missions and remarkable observations revealing the structure of our cosmic neighborhood.', image: 'photo-1462331940025-496dfbfc7564' },
    { title: 'The future of space exploration', domain: 'www.nationalgeographic.com', snippet: 'From lunar research to deep-space observatories, meet the ideas moving exploration forward.', image: 'photo-1446776811953-b23d57bd21aa' },
    { title: 'Earth from orbit: a living planet', domain: 'earthobservatory.nasa.gov', snippet: 'See our home planet through satellite imagery and research from scientists around the globe.', image: 'photo-1614730321146-b6fa6a46bcb4' },
  ],
  quantum: [
    { title: 'Quantum computing, explained', domain: 'www.ibm.com', snippet: 'Understand qubits, quantum circuits, and the emerging technologies that may solve tomorrow’s hardest problems.', image: 'photo-1518770660439-4636190af475' },
    { title: 'The quantum frontier', domain: 'www.nature.com', snippet: 'Research teams are exploring how quantum systems can transform materials science and secure communication.', image: 'photo-1635070041078-e363dbe005cb' },
    { title: 'A practical guide to quantum science', domain: 'quantum.country', snippet: 'A visual introduction to the concepts that underpin the rapidly evolving world of quantum technologies.', image: 'photo-1451187580459-43490279c0fa' },
  ],
}

function topicFor(query: string) {
  const normalized = query.toLowerCase()
  if (/space|planet|nasa|universe|mars|moon/.test(normalized)) return 'space'
  if (/quantum|qubit/.test(normalized)) return 'quantum'
  return 'ai'
}

export function createMockResults(query: string, type: SearchTab): SearchResult[] {
  const items = library[topicFor(query)]
  const q = encodeURIComponent(query)
  const base = items.map((item, index) => ({
    title: index === 0 ? `${query}: the essential guide` : item.title,
    link: `https://${item.domain}/search?q=${q}`,
    displayLink: item.domain,
    snippet: `${item.snippet} Explore the latest ideas, discoveries, and practical resources related to ${query}.`,
    image: photo(item.image),
    thumbnail: photo(item.image, 500),
    source: item.domain,
    publishedAt: ['2 hours ago', 'Yesterday', '3 days ago'][index],
    duration: ['08:42', '12:16', '06:38'][index],
  }))
  if (type === 'image') return base.map((item, index) => ({ ...item, title: `${query} — image ${index + 1}` }))
  if (type === 'news') return base.map((item, index) => ({ ...item, title: [`The latest in ${query}`, `${query}: what researchers are watching`, `Inside the global ${query} conversation`][index] }))
  if (type === 'video') return base.map((item, index) => ({ ...item, title: `${query}: a visual introduction`, duration: ['08:42', '12:16', '06:38'][index] }))
  return base
}

export function createAnswer(query: string) {
  const topic = topicFor(query)
  const descriptions: Record<string, string> = {
    ai: `${query} brings together advances in intelligent software, neural networks, and purpose-built processors. Explore the latest research, practical applications, and the people shaping what comes next.`,
    space: `${query} is opening new ways to understand our universe and our place in it. Explore current missions, observations, and discoveries from the wider scientific community.`,
    quantum: `${query} explores the behavior of matter at its smallest scales, opening new possibilities for computing, communication, and scientific discovery.`,
  }
  return descriptions[topic]
}
