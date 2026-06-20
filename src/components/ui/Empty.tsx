import React from 'react'

interface Props {
  title: string
  sub?: string
}

export function Empty({ title, sub }: Props) {
  return (
    <div className="text-center py-10 px-5">
      <div className="text-3xl opacity-40 mb-2">○</div>
      <div className="text-sm text-app-text mb-1">{title}</div>
      {sub && <div className="text-xs text-app-muted">{sub}</div>}
    </div>
  )
}
