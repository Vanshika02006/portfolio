import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// GitHub Pages serves the site from https://vanshika02006.github.io/portfolio/, so production builds use that base
export default defineConfig(({ command, isPreview }) => ({ plugins: [react()], base: command === 'build' || isPreview ? '/portfolio/' : '/' }))
