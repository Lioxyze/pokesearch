import { existsSync } from 'node:fs'
import type { CapacitorConfig } from '@capacitor/cli'
// Le module Google planterait au lancement sans google-services.json : il n'est inclus que si le fichier existe.
const google = existsSync('google-services.json')
const config: CapacitorConfig = {
  appId: 'io.github.lioxyze.pokesearch', appName: 'PokéSearch', webDir: 'dist', backgroundColor: '#17142f',
  android: { includePlugins: ['@capacitor/app', '@capgo/capacitor-updater', '@capacitor/local-notifications', ...(google ? ['@capacitor-firebase/authentication'] : [])] },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_poke', iconColor: '#b9a5ff' },
    FirebaseAuthentication: { skipNativeAuth: true, providers: ['google.com'] },
    // Mises à jour gérées par src/update.ts depuis notre site ; aucune donnée envoyée au service de l'éditeur du module.
    CapacitorUpdater: { autoUpdate: false, resetWhenUpdate: true, appReadyTimeout: 15000, statsUrl: '', updateUrl: '', channelUrl: '' },
  },
}
export default config
