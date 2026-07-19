import { memo } from 'react'
import type { DisplayDrink } from '../lib/drinks'

interface DrinkVisualProps {
  drink: DisplayDrink
  size?: 'small' | 'medium' | 'large'
  rank?: number
}

export const DrinkVisual = memo(function DrinkVisual({ drink, size = 'medium', rank }: DrinkVisualProps) {
  const initials = drink.name.replace(/[·\s]/g, '').slice(0, 4)
  return (
    <div
      className={`drink-visual drink-visual--${size} drink-visual--${drink.packageType}`}
      style={{ '--drink-color': drink.color } as React.CSSProperties}
      aria-hidden="true"
    >
      {rank ? <span className="drink-visual__rank">{rank}</span> : null}
      <span className="drink-visual__cap" />
      <span className="drink-visual__shine" />
      <span className="drink-visual__label">
        <small>{drink.brand}</small>
        <strong>{initials}</strong>
      </span>
    </div>
  )
})
