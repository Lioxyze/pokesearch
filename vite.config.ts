import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Numéro de version web = nombre de commits. Il augmente à chaque push : c'est ce que l'appli compare au lancement.
const build = Number(execSync('git rev-list --count HEAD').toString())
// Chemins relatifs : le même build sert au site (sous-dossier GitHub Pages) et à l'APK.
export default defineConfig({ base: './', plugins: [react()], server: { port: 5317 }, define: { __BUILD__: build } })
