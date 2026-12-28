// Entrada alternativa SOLO para empaquetar el juego en un único HTML (vista previa publicada).
// En Lovable / producción se usa TanStack Start (src/routes).
import { createRoot } from 'react-dom/client'
import { App } from '~/components/App'
import '~/styles.css'

const el = document.getElementById('root')
if (el) createRoot(el).render(<App />)
