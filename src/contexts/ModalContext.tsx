import React, { createContext, useContext, useState, useCallback } from 'react'

interface ModalContextType {
  openModal: (content: React.ReactNode) => void
  closeModal: () => void
}

const ModalContext = createContext<ModalContextType>({ openModal: () => {}, closeModal: () => {} })

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<React.ReactNode>(null)
  const [open, setOpen] = useState(false)

  const openModal = useCallback((c: React.ReactNode) => {
    setContent(c)
    setOpen(true)
  }, [])

  const closeModal = useCallback(() => {
    setOpen(false)
    setTimeout(() => setContent(null), 200)
  }, [])

  return (
    <ModalContext.Provider value={{ openModal, closeModal }}>
      {children}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-5 animate-fade"
          onClick={(e) => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div className="bg-app-card border border-app-border2 rounded-xl p-5 w-full max-w-md max-h-[88vh] overflow-y-auto">
            {content}
          </div>
        </div>
      )}
    </ModalContext.Provider>
  )
}

export function useModal() {
  return useContext(ModalContext)
}
