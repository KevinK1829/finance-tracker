import React from 'react'

type NoteType = 'default' | 'amber' | 'red'

const borderColor: Record<NoteType, string> = {
  default: 'border-l-app-teal',
  amber: 'border-l-app-amber',
  red: 'border-l-app-red',
}

interface Props {
  children: React.ReactNode
  type?: NoteType
  className?: string
}

export function Note({ children, type = 'default', className = '' }: Props) {
  return (
    <div className={`text-xs text-app-muted bg-app-bg2 border border-app-border border-l-2 ${borderColor[type]} px-3 py-2.5 rounded-r-lg rounded-l-none ${className}`}>
      {children}
    </div>
  )
}
