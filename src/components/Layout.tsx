import React, { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { isPersonalBuild } from '../env'

const NAV = [
  { path: '/dashboard',    label: 'Dashboard',       icon: '◫', key: '0' },
  { path: '/transactions', label: 'Transactions',     icon: '⇄', key: '1' },
  { path: '/income',       label: 'Income',           icon: '↑', key: '2' },
  { path: '/investments',  label: 'Investments',      icon: '◔', key: '3' },
  { path: '/debt',         label: 'Debt & Priorities',icon: '⊟', key: '4' },
  { path: '/planning',     label: 'Planning',         icon: '◷', key: '5' },
  { path: '/analytics',    label: 'Analytics',        icon: '▤', key: '6' },
]

export function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const map: Record<string, string> = {
        '0': '/dashboard', '1': '/transactions', '2': '/income',
        '3': '/investments', '4': '/debt', '5': '/planning', '6': '/analytics',
      }
      if (map[e.key]) { navigate(map[e.key]); setSidebarOpen(false) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <div className="grid min-h-screen" style={{ gridTemplateColumns: 'auto 1fr' }}>
      {/* mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-app-bg2 border-b border-app-border px-3.5 py-2.5 flex items-center gap-2.5">
        <button
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-app-border rounded-lg bg-transparent text-app-text cursor-pointer"
          onClick={() => setSidebarOpen((v) => !v)}
        >
          ☰ Menu
        </button>
        <b className="text-sm tracking-tight">Ledger</b>
      </div>

      {/* sidebar */}
      <nav
        className={`bg-app-bg2 border-r border-app-border flex flex-col gap-1 px-3 py-4 h-screen sticky top-0 overflow-y-auto w-[212px] scrollbar-thin
          md:translate-x-0 md:static
          fixed top-0 left-0 z-50 transition-transform duration-200
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="flex items-center gap-2 px-2 pb-4 pt-1">
          <span className="w-2 h-2 rounded-[2px] bg-app-teal shadow-[0_0_10px_#00d4aa]" />
          <b className="text-[15px] tracking-tight">Ledger</b>
          <span className="ml-auto text-[11px] text-app-faint font-mono">
            {isPersonalBuild ? 'personal' : 'template'}
          </span>
        </div>

        {NAV.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] cursor-pointer no-underline border transition-colors duration-100 ${
                isActive
                  ? 'bg-app-card text-app-text border-app-border2'
                  : 'text-app-muted border-transparent hover:bg-app-card hover:text-app-text'
              }`
            }
          >
            <span className="w-4 text-center text-sm opacity-90">{item.icon}</span>
            <span>{item.label}</span>
            <span className="ml-auto text-[10px] text-app-faint font-mono">{item.key}</span>
          </NavLink>
        ))}

        <div className="h-px bg-app-border mx-1 my-2" />

        <NavLink
          to="/settings"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] cursor-pointer no-underline border transition-colors duration-100 ${
              isActive
                ? 'bg-app-card text-app-text border-app-border2'
                : 'text-app-muted border-transparent hover:bg-app-card hover:text-app-text'
            }`
          }
        >
          <span className="w-4 text-center text-sm opacity-90">⚙</span>
          <span>Settings</span>
        </NavLink>

        <div className="mt-auto px-2 pt-4 text-[10.5px] text-app-faint leading-relaxed">
          Local-only. Data lives in this browser.
        </div>
      </nav>

      {/* overlay for mobile */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* main content */}
      <main className="px-6 py-6 pb-16 max-w-[1280px] w-full mt-11 md:mt-0">
        {children}
      </main>
    </div>
  )
}
