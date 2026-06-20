import React from 'react'

interface Option<T> {
  value: T
  label: string
}

interface Props<T> {
  options: Option<T>[]
  value: T
  onChange: (v: T) => void
}

export function Seg<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <div className="inline-flex bg-app-bg border border-app-border2 rounded-lg p-0.5 gap-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={`px-3 py-1 rounded-md text-[12.5px] font-[inherit] cursor-pointer border-none transition-colors ${
            o.value === value
              ? 'bg-app-card2 text-app-text'
              : 'bg-transparent text-app-muted hover:text-app-text'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
