import { Star, StarHalf } from 'lucide-react'
import { cn } from '@/lib/utils'

export function StarRating({
  rating,
  className,
  size = 16,
}: {
  rating: number
  className?: string
  size?: number
}) {
  const full = Math.floor(rating + 0.25)
  const half = rating - full >= 0.25 && rating - full < 0.75
  return (
    <span
      className={cn('inline-flex items-center gap-0.5 text-amber-500', className)}
      aria-label={`${rating.toFixed(1)} estrelas`}
    >
      {Array.from({ length: 5 }, (_, i) => {
        if (i < full)
          return <Star key={i} size={size} fill="currentColor" strokeWidth={0} />
        if (i === full && half)
          return (
            <span key={i} className="relative inline-flex">
              <Star size={size} className="text-slate-300" fill="currentColor" strokeWidth={0} />
              <StarHalf
                size={size}
                fill="currentColor"
                strokeWidth={0}
                className="absolute inset-0"
              />
            </span>
          )
        return (
          <Star
            key={i}
            size={size}
            className="text-slate-300"
            fill="currentColor"
            strokeWidth={0}
          />
        )
      })}
    </span>
  )
}
