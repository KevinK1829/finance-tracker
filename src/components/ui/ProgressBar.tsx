import React from 'react'

interface Props {
  value: number  // 0–100
  color?: string
  height?: number
}

export function ProgressBar({ value, color = '#00d4aa', height = 6 }: Props) {
  return (
    <div className="bg-app-bg rounded-full overflow-hidden w-full" style={{ height }}>
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
      />
    </div>
  )
}
