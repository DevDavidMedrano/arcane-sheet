import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './presentation/App'
import { AuthGate } from './presentation/components/AuthGate'
import { seedExampleIfEmpty } from './application/characters'
import { SERVER_MODE } from './infrastructure/sync'

// En modo servidor los personajes vienen del servidor: no se crea el ejemplo en cada navegador.
if (!SERVER_MODE) seedExampleIfEmpty().catch(console.error)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {SERVER_MODE ? <AuthGate><App /></AuthGate> : <App />}
  </StrictMode>,
)
