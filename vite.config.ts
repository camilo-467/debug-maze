import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// El orden importa: TanStack Start antes que el plugin de React.
export default defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    // SPA: el juego es 100 % cliente (canvas, audio, localStorage).
    tanstackStart({ srcDirectory: 'src', spa: { enabled: true } }),
    viteReact(),
  ],
})
