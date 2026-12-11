import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { AppProvider } from './AppContext.tsx'
import { applyTheme, getActiveTheme } from './utils/theme.ts'
import './index.css'

if (typeof window !== 'undefined') {
  applyTheme(getActiveTheme());
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>,
)