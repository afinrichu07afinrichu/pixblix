'use client'

import { useState, type FormEvent } from 'react'
import { Check, ShieldCheck, UserRound, X } from 'lucide-react'

export type NeuralProfile = {
  name: string
  email: string
  color: 'cyan' | 'violet' | 'gold' | 'blue'
  guest?: boolean
}

const colorOptions: Array<{ id: NeuralProfile['color']; label: string }> = [
  { id: 'cyan', label: 'Cyan' },
  { id: 'violet', label: 'Violet' },
  { id: 'gold', label: 'Amber' },
  { id: 'blue', label: 'Blue' },
]

export function NeuralIdModal({ initialProfile, onSave, onGuest, onClose }: {
  initialProfile: NeuralProfile | null
  onSave: (profile: NeuralProfile) => void
  onGuest: () => void
  onClose?: () => void
}) {
  const [name, setName] = useState(initialProfile?.guest ? '' : initialProfile?.name || '')
  const [email, setEmail] = useState(initialProfile?.email || '')
  const [color, setColor] = useState<NeuralProfile['color']>(initialProfile?.color || 'cyan')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanName = name.trim().slice(0, 32)
    const cleanEmail = email.trim().slice(0, 254)
    if (!cleanName) {
      setError('Add a name for your local profile.')
      return
    }
    onSave({ name: cleanName, email: cleanEmail, color })
  }

  return (
    <div className="neural-id-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && onClose) onClose() }}>
      <section className="neural-id-modal" role="dialog" aria-modal="true" aria-labelledby="neural-id-title">
        {onClose && <button className="neural-id-close" type="button" aria-label="Close profile editor" onClick={onClose}><X size={18}/></button>}
        <div className="neural-id-symbol" aria-hidden="true"><UserRound size={22}/></div>
        <p className="neural-id-eyebrow">PIXBLIX · LOCAL PROFILE</p>
        <h2 id="neural-id-title">{initialProfile ? 'Your Neural ID' : 'Create your Neural ID'}</h2>
        <p className="neural-id-description">Personalize Pixblix on this browser. No Google sign-in, client ID, or password required.</p>
        <form onSubmit={submit}>
          <label className="neural-id-field">Name<input value={name} onChange={(event) => { setName(event.target.value); setError('') }} autoComplete="name" maxLength={32} required placeholder="How should we address you?"/></label>
          <label className="neural-id-field">Email <span>(optional)</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} placeholder="you@example.com"/></label>
          <fieldset className="neural-id-colors"><legend>Avatar color</legend><div>{colorOptions.map((option) => <button key={option.id} type="button" className={`neural-color neural-color-${option.id} ${color === option.id ? 'selected' : ''}`} aria-label={`${option.label} avatar color`} aria-pressed={color === option.id} onClick={() => setColor(option.id)}>{color === option.id && <Check size={15}/>}</button>)}</div></fieldset>
          {error && <p className="neural-id-error" role="alert">{error}</p>}
          <button className="neural-id-submit" type="submit">{initialProfile ? 'Save profile' : 'Continue'} <span aria-hidden="true">→</span></button>
        </form>
        <button className="neural-id-guest" type="button" onClick={onGuest}>{initialProfile?.guest ? 'Continue as Guest' : 'Use Guest Mode'}</button>
        <p className="neural-id-privacy"><ShieldCheck size={13}/> Stored in this browser only. This profile is not verified authentication.</p>
      </section>
    </div>
  )
}
