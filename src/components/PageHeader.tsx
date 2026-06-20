import React from 'react'

interface Props {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export function PageHeader({ eyebrow, title, subtitle, actions }: Props) {
  return (
    <div className="flex items-end justify-between mb-5 gap-4 flex-wrap">
      <div>
        {eyebrow && <div className="text-[10.5px] uppercase tracking-widest text-app-faint font-semibold mb-1">{eyebrow}</div>}
        <h1 className="text-[21px] font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-[12.5px] text-app-muted mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  )
}
