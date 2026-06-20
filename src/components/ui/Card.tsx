import React from 'react'

interface Props {
  children: React.ReactNode
  className?: string
  pad?: boolean
}

export function Card({ children, className = '', pad = false }: Props) {
  return (
    <div className={`bg-app-card border border-app-border rounded-xl ${pad ? 'p-5' : 'p-4'} ${className}`}>
      {children}
    </div>
  )
}
