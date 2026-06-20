import React from 'react'

interface Props {
  label: string
  children: React.ReactNode
  className?: string
}

export function FormField({ label, children, className = '' }: Props) {
  return (
    <label className={`block mb-2.5 ${className}`}>
      <span className="block text-[11px] text-app-muted mb-1.5 uppercase tracking-wide">{label}</span>
      {children}
    </label>
  )
}
