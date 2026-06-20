import React from 'react'

interface Props {
  k: string
  v: React.ReactNode
  last?: boolean
}

export function KV({ k, v, last = false }: Props) {
  return (
    <div className={`flex justify-between items-center py-1.5 text-sm ${!last ? 'border-b border-app-border' : ''}`}>
      <span className="text-app-muted">{k}</span>
      <span className="num">{v}</span>
    </div>
  )
}
