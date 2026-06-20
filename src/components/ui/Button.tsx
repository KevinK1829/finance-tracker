import React from 'react'

type Variant = 'primary' | 'ghost' | 'danger' | 'default'
type Size = 'sm' | 'md'

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  children: React.ReactNode
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-app-teal text-[#04241d] border-app-teal font-semibold hover:bg-[#15e3bb]',
  ghost:   'bg-transparent border-app-border hover:bg-[#26262f] hover:border-[#42424f]',
  danger:  'text-app-red border-app-red-dim bg-transparent hover:bg-app-red-dim',
  default: 'bg-app-card2 text-app-text border-app-border2 hover:bg-[#26262f] hover:border-[#42424f]',
}

const sizeClasses: Record<Size, string> = {
  sm: 'px-2.5 py-1 text-xs',
  md: 'px-3.5 py-1.5 text-[13px]',
}

export function Button({ variant = 'default', size = 'md', className = '', children, ...props }: Props) {
  return (
    <button
      {...props}
      className={`inline-flex items-center gap-1.5 border rounded-lg font-[inherit] cursor-pointer transition-colors duration-100 disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {children}
    </button>
  )
}
