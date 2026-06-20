import React from 'react'
import type { Category } from '../../types'

interface Props {
  cat: Category
  onClick?: () => void
  flagDot?: boolean
}

export function CatTag({ cat, onClick, flagDot }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11.5px] px-2 py-0.5 rounded-full bg-app-card2 border whitespace-nowrap ${onClick ? 'cursor-pointer hover:opacity-80' : ''}`}
      style={{ borderColor: cat.color + '55' }}
      onClick={onClick}
    >
      {flagDot && (
        <span className="w-1.5 h-1.5 rounded-full bg-app-amber inline-block" title="Low confidence — review" />
      )}
      <span>{cat.icon}</span>
      <span>{cat.name}</span>
    </span>
  )
}
