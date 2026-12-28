# Debug Maze

Juego educativo de laberinto (React + TypeScript + Vite + TanStack Start + Tailwind CSS v4).

## Scripts
- `npm install` — instala dependencias (versiones fijadas en package.json)
- `npm run dev` — servidor de desarrollo en http://localhost:3000
- `npm run build` — build SPA (salida en `dist/client`, shell `_shell.html`)
- `npm test` — 18 pruebas del motor con Vitest
- `npm run typecheck` — TypeScript estricto

## Estructura
- `src/game/` — motor puro y testeable: niveles, preguntas, IA, render en canvas, audio, almacenamiento, sesión
- `src/components/` — pantallas: inicio, instrucciones, pasarela, juego, reto, final
- `src/routes/` — rutas de TanStack Start
- `artifact/` — entrada alternativa solo para empaquetar una vista previa en un único HTML

## Privacidad
Solo guarda en `localStorage` del navegador: alias, color, silencio y ranking local. No envía datos a ningún servidor.
