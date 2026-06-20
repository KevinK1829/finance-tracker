import React from 'react'

type AlertType = 'red' | 'amber' | 'teal'

const typeClasses: Record<AlertType, { border: string; bg: string; iconColor: string }> = {
  red:   { border: 'border-app-red-dim',   bg: 'bg-[#1d1316]', iconColor: 'text-app-red' },
  amber: { border: 'border-app-amber-dim', bg: 'bg-[#1d1810]', iconColor: 'text-app-amber' },
  teal:  { border: 'border-app-teal-dim',  bg: 'bg-[#0c1a17]', iconColor: 'text-app-teal' },
}

interface Props {
  type: AlertType
  icon: string
  title: string
  desc: string
}

export function Alert({ type, icon, title, desc }: Props) {
  const c = typeClasses[type]
  return (
    <div className={`flex gap-3 p-3 rounded-xl border ${c.border} ${c.bg} mb-2 items-start`}>
      <span className={`text-base leading-tight mt-0.5 ${c.iconColor}`}>{icon}</span>
      <div>
        <div className="text-sm font-semibold mb-0.5">{title}</div>
        <div className="text-[12.5px] text-app-muted">{desc}</div>
      </div>
    </div>
  )
}
