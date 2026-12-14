import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // Pure-logic tests only (no DOM rendering), so the node environment
    // is enough and keeps the suite fast.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
