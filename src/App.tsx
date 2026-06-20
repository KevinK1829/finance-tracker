import React from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ModalProvider } from './contexts/ModalContext'
import { ToastProvider } from './contexts/ToastContext'
import { Layout } from './components/Layout'
import { Dashboard } from './tabs/Dashboard'
import { Transactions } from './tabs/Transactions'
import { Income } from './tabs/Income'
import { Investments } from './tabs/Investments'
import { Debt } from './tabs/Debt'
import { Planning } from './tabs/Planning'
import { Analytics } from './tabs/Analytics'
import { Settings } from './tabs/Settings'

export default function App() {
  return (
    <HashRouter>
      <ModalProvider>
        <ToastProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"    element={<Dashboard />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/income"       element={<Income />} />
              <Route path="/investments"  element={<Investments />} />
              <Route path="/debt"         element={<Debt />} />
              <Route path="/planning"     element={<Planning />} />
              <Route path="/analytics"    element={<Analytics />} />
              <Route path="/settings"     element={<Settings />} />
            </Routes>
          </Layout>
        </ToastProvider>
      </ModalProvider>
    </HashRouter>
  )
}
