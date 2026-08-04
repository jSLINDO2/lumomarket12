import { Star } from 'lucide-react'

export default function RatingStars({ rating = 0, size = 14, showValue = true, count }) {
  const rounded = Math.round(rating * 2) / 2

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <span style={{ display: 'inline-flex', gap: 1 }}>
        {[1, 2, 3, 4, 5].map((i) => {
          const filled = i <= rounded
          const half = !filled && i - 0.5 === rounded
          return (
            <Star
              key={i}
              size={size}
              fill={filled ? '#FBBF3D' : half ? 'url(#half)' : 'none'}
              color={filled || half ? '#FBBF3D' : 'var(--border-strong)'}
              strokeWidth={1.5}
            />
          )
        })}
      </span>
      {showValue && (
        <span style={{ fontSize: size - 1, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
          {rating.toFixed(1)}
          {count != null && <span style={{ color: 'var(--text-tertiary)' }}> ({count})</span>}
        </span>
      )}
    </span>
  )
}
