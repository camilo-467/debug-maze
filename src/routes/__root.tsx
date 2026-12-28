/// <reference types="vite/client" />
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import appCss from '~/styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Debug Maze · Caza bugs, aprende código' },
      {
        name: 'description',
        content:
          'Juego educativo de laberinto: recorre el código, esquiva bugs y responde retos de programación para ganar puntos, insignias y un lugar en el podio.',
      },
      { name: 'theme-color', content: '#1b2130' },
      { property: 'og:title', content: 'Debug Maze · Caza bugs, aprende código' },
      { property: 'og:type', content: 'website' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <p className="glass rounded-2xl p-8">Página no encontrada.</p>
    </main>
  ),
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
