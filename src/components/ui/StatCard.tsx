import React from 'react'

interface Props {
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  valueClass?: string
}

export function StatCard({ label, value, sub, valueClass = '' }: Props) {
  return (
    <div className="bg-app-card border border-app-border rounded-xl p-4">
      <div className="text-[11px] uppercase tracking-wider text-app-muted mb-1.5">{label}</div>
      <div className={`text-[26px] font-semibold tracking-tight num ${valueClass}`}>{value}</div>
      {sub && <div className="text-[11.5px] text-app-faint mt-1">{sub}</div>}
    </div>
  )
}
