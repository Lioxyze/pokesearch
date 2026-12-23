import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Chemins relatifs : le même build sert au site (sous-dossier GitHub Pages) et à l'APK.
export default defineConfig({ base: './', plugins: [react()], server: { port: 5317 } })
