import type { Character } from '../../domain/types'

/** Retrato del personaje o emblema con sus iniciales. */
export function Portrait({ c, size = 48 }: { c: Pick<Character, 'portrait' | 'name'>; size?: number }) {
  const initials = c.name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?'
  if (c.portrait) {
    return <img src={c.portrait} alt="" className="shrink-0 rounded-full border-2 border-gold object-cover" style={{ width: size, height: size }} />
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full border-2 border-gold bg-charcoal font-serif font-bold text-gold"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  )
}
