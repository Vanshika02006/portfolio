import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vercel serves the site from the domain root (it sets VERCEL=1 during its builds).
// GitHub Pages serves it from https://vanshika02006.github.io/portfolio/, so other production builds use that base.
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  base: process.env.VERCEL ? '/' : command === 'build' || isPreview ? '/portfolio/' : '/',
}))
