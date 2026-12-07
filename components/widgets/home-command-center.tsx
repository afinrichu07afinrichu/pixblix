'use client'

import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { ArrowUpRight, Check, CloudSun, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { normalizeWebUrl, openExternalWebUrl } from '@/components/in-app-browser'

type WeatherPayload = { current?: { temperature_2m?: number; relative_humidity_2m?: number; wind_speed_10m?: number; weather_code?: number } }
type Story = { id: number; title: string; url?: string; by: string; score: number }
const fetchJson = async <T,>(url: string): Promise<T> => { const response = await fetch(url); if (!response.ok) throw new Error('Could not load live data'); return response.json() }
export const quickLaunchApps = [
  { name: 'Google', url: 'https://www.google.com', mark: 'G' }, { name: 'YouTube', url: 'https://www.youtube.com', mark: 'YT' },
  { name: 'Gmail', url: 'https://mail.google.com', mark: 'GM' }, { name: 'Drive', url: 'https://drive.google.com', mark: 'DR' },
  { name: 'Calendar', url: 'https://calendar.google.com', mark: 'CA' }, { name: 'Maps', url: 'https://maps.google.com', mark: 'MP' },
  { name: 'News', url: 'https://news.google.com', mark: 'NW' }, { name: 'Translate', url: 'https://translate.google.com', mark: 'TR' },
  { name: 'Photos', url: 'https://photos.google.com', mark: 'PH' }, { name: 'Meet', url: 'https://meet.google.com', mark: 'ME' },
  { name: 'GitHub', url: 'https://github.com', mark: 'GH' }, { name: 'ChatGPT', url: 'https://chatgpt.com', mark: 'AI' },
]
const weatherLabel: Record<number, string> = { 0: 'Clear sky', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Snow', 80: 'Rain showers', 95: 'Thunderstorm' }

export function HomeCommandCenter({ onSearch, onOpen }: { onSearch: (query: string) => void; onOpen: (url: string) => void }) {
  const [notes, setNotes] = useState('')
  const [todos, setTodos] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [customTiles, setCustomTiles] = useState<Array<{ name: string; url: string; mark: string }>>([])
  const [tileFormOpen, setTileFormOpen] = useState(false)
  const [tileName, setTileName] = useState('')
  const [tileUrl, setTileUrl] = useState('')
  const [tileError, setTileError] = useState('')
  const [clock, setClock] = useState(() => new Date())
  const lat = 9.9312; const lon = 76.2673
  const { data: weather } = useSWR<WeatherPayload>(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`, fetchJson, { refreshInterval: 900000 })
  const { data: topIds } = useSWR<number[]>('https://hacker-news.firebaseio.com/v0/topstories.json', fetchJson, { revalidateOnFocus: false })
  const storyKey = topIds?.slice(0, 5).map((id) => `https://hacker-news.firebaseio.com/v0/item/${id}.json`).join('|')
  const { data: stories } = useSWR<Story[]>(storyKey || null, async (key: string) => Promise.all(key.split('|').map((url) => fetchJson<Story>(url))), { revalidateOnFocus: false })
  const localTime = useMemo(() => new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(clock), [clock])

  useEffect(() => {
    try {
      setNotes(localStorage.getItem('pixblix-notes') || '')
      setTodos(JSON.parse(localStorage.getItem('pixblix-todos') || '[]') as string[])
      setCustomTiles(JSON.parse(localStorage.getItem('pixblix-tiles') || '[]') as Array<{ name: string; url: string; mark: string }>)
    } catch { setTodos([]); setCustomTiles([]) }
    const timer = window.setInterval(() => setClock(new Date()), 60000)
    return () => window.clearInterval(timer)
  }, [])

  function saveTodos(next: string[]) { setTodos(next); try { localStorage.setItem('pixblix-todos', JSON.stringify(next)) } catch {} }
  return <section className="command-center" aria-label="Personal digital command center">
    <div className="dock-panel">
      <div className="widget-heading"><div><span className="eyebrow">YOUR DIGITAL DESK</span><h2>Quick launch</h2></div><span className="live-indicator"><i/> LOCAL WORKSPACE</span></div>
      <div className="app-dock">{[...quickLaunchApps, ...customTiles].map((tile, index) => { const href = normalizeWebUrl(tile.url); if (!href) return null; return <a key={`${tile.name}-${index}`} href={href} target="_blank" rel="noopener noreferrer" className="dock-tile" aria-label={`Open ${tile.name} in a new tab`} onClick={(event) => { if (window.top && window.top !== window) { event.preventDefault(); openExternalWebUrl(href) } }}><span className="dock-mark">{tile.mark}</span><span>{tile.name}</span><ExternalLink size={12}/></a> })}<button className="dock-tile add-tile" onClick={() => { setTileFormOpen(!tileFormOpen); setTileError('') }} aria-expanded={tileFormOpen}><span className="dock-mark"><Plus size={15}/></span><span>Add tile</span></button></div>
      {tileFormOpen && <form className="tile-form" onSubmit={(event) => { event.preventDefault(); try { const parsed = normalizeWebUrl(tileUrl); if (!parsed) throw new Error(); const name = tileName.trim().slice(0, 24); if (!name) throw new Error(); const next = [...customTiles, { name, url: parsed, mark: name.slice(0, 2).toUpperCase() }].slice(0, 12); setCustomTiles(next); localStorage.setItem('pixblix-tiles', JSON.stringify(next)); setTileName(''); setTileUrl(''); setTileError(''); setTileFormOpen(false) } catch { setTileError('Enter a tile name and a valid website URL.') } }}><label>Tile name<input value={tileName} onChange={(event) => setTileName(event.target.value)} maxLength={24} required placeholder="Portfolio"/></label><label>Website URL<input value={tileUrl} onChange={(event) => setTileUrl(event.target.value)} required placeholder="https://example.com"/></label>{tileError && <p role="alert">{tileError}</p>}<button type="submit">Save tile</button></form>}
    </div>
    <div className="widget-grid">
      <article className="widget weather-widget"><div className="widget-heading"><div><span className="eyebrow">ATMOSPHERE</span><h2>Kochi, India</h2></div><CloudSun size={20}/></div><div className="weather-temp">{weather?.current?.temperature_2m ?? '—'}<span>°C</span></div><p className="weather-desc">{weather?.current?.weather_code !== undefined ? weatherLabel[weather.current.weather_code] || 'Current conditions' : 'Live conditions loading'}</p><div className="weather-stats"><span>Humidity <b>{weather?.current?.relative_humidity_2m ?? '—'}%</b></span><span>Wind <b>{weather?.current?.wind_speed_10m ?? '—'} km/h</b></span></div></article>
      <article className="widget notes-widget"><div className="widget-heading"><div><span className="eyebrow">SCRATCHPAD</span><h2>Notes & focus</h2></div><Check size={18}/></div><label className="sr-only" htmlFor="pixblix-notes">Personal notes</label><textarea id="pixblix-notes" value={notes} onChange={(event) => { setNotes(event.target.value); try { localStorage.setItem('pixblix-notes', event.target.value) } catch {} }} placeholder="Capture a thought while it is fresh…"/><form className="todo-form" onSubmit={(event) => { event.preventDefault(); const next = draft.trim(); if (next) { saveTodos([...todos, next].slice(0, 12)); setDraft('') } }}><input aria-label="Add a focus item" placeholder="Add a focus item" value={draft} onChange={(event) => setDraft(event.target.value)}/><button aria-label="Add focus item" type="submit"><Plus size={16}/></button></form><div className="todo-list">{todos.map((task, index) => <div className="todo-row" key={`${task}-${index}`}><span>{task}</span><button aria-label={`Remove ${task}`} onClick={() => saveTodos(todos.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={14}/></button></div>)}</div></article>
      <article className="widget news-widget"><div className="widget-heading"><div><span className="eyebrow">LIVE SIGNAL</span><h2>Top stories</h2></div><span className="live-indicator"><i/> HACKER NEWS</span></div>{stories?.map((story) => <button className="story-row" type="button" key={story.id} onClick={() => onOpen(story.url || `https://news.ycombinator.com/item?id=${story.id}`)}><span className="story-score">{story.score}</span><span>{story.title}</span><ArrowUpRight size={14}/></button>) || <p className="widget-muted">Connecting to public live news…</p>}<button className="widget-more-button" type="button" onClick={() => onOpen('https://news.ycombinator.com')}>Open Hacker News <ArrowUpRight size={13}/></button></article>
      <article className="widget time-widget"><div><span className="eyebrow">WORLD CLOCK</span><h2>Local time</h2></div><div className="world-clock">{localTime}</div><p className="widget-muted">Device time · updates every minute</p><button className="widget-more-button" onClick={() => onSearch('science discoveries')}>Find something unexpected <ArrowUpRight size={13}/></button></article>
    </div>
  </section>
}
