import React from 'react'

export function Eyebrow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`text-[10.5px] uppercase tracking-widest text-app-faint font-semibold ${className}`}>
      {children}
    </div>
  )
}
