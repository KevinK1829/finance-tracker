import React, { createContext, useContext, useState, useCallback, useRef } from 'react'

interface ToastContextType {
  toast: (msg: string) => void
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} })

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState('')
  const [visible, setVisible] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const toast = useCallback((m: string) => {
    setMsg(m)
    setVisible(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setVisible(false), 2400)
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 bg-app-card2 border border-app-border2 px-4 py-2.5 rounded-xl text-sm z-[200] shadow-xl pointer-events-none transition-all duration-250 ${visible ? 'opacity-100 -translate-y-1' : 'opacity-0 translate-y-0'}`}
        style={{ transform: `translateX(-50%) translateY(${visible ? '-4px' : '0'})` }}
      >
        {msg}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
