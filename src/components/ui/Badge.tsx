import React from 'react'

type Color = 'teal' | 'amber' | 'red' | 'green' | 'muted'

const colorClasses: Record<Color, string> = {
  teal:  'bg-app-teal-dim text-app-teal',
  amber: 'bg-app-amber-dim text-app-amber',
  red:   'bg-app-red-dim text-app-red',
  green: 'bg-[#0d3320] text-app-green',
  muted: 'bg-app-card2 text-app-muted',
}

interface Props {
  color: Color
  children: React.ReactNode
  className?: string
}

export function Badge({ color, children, className = '' }: Props) {
  return (
    <span className={`inline-block text-[10.5px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide ${colorClasses[color]} ${className}`}>
      {children}
    </span>
  )
}
