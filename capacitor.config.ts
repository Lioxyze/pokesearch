import { existsSync } from 'node:fs'
import type { CapacitorConfig } from '@capacitor/cli'
// Le module Google planterait au lancement sans google-services.json : il n'est inclus que si le fichier existe.
const google = existsSync('google-services.json')
const config: CapacitorConfig = {
  appId: 'io.github.lioxyze.pokesearch', appName: 'PokéSearch', webDir: 'dist', backgroundColor: '#16132b',
  android: { includePlugins: ['@capacitor/app', ...(google ? ['@capacitor-firebase/authentication'] : [])] },
  plugins: { FirebaseAuthentication: { skipNativeAuth: true, providers: ['google.com'] } },
}
export default config
