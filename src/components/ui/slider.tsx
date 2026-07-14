import { type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

/**
 * Slider nativo estilizado (thumb grande para uso com o polegar no campo).
 */
export function Slider({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="range"
      className={cn(
        'h-3 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-field-600',
        '[&::-webkit-slider-thumb]:h-8 [&::-webkit-slider-thumb]:w-8 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-field-600 [&::-webkit-slider-thumb]:shadow-md',
        '[&::-moz-range-thumb]:h-8 [&::-moz-range-thumb]:w-8 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-field-600',
        className
      )}
      {...props}
    />
  )
}
