import { defineConfig } from 'vitest/config'

// Config separada: los tests del motor no necesitan el plugin de TanStack Start.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
})
