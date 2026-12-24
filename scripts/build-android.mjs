// Fabrique release/PokeSearch.apk, signé avec la clé stable de .signing (à sauvegarder : sans elle, plus de mise à jour possible).
import { execFileSync, execSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash, randomBytes } from 'node:crypto'
import { join, resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..'); process.chdir(root)
if (!existsSync('.signing/kileki.jks') && !process.argv.includes('--nouvelle-cle')) {
  console.error('Clé de signature absente (.signing/). Remets ta copie de sauvegarde. Si elle est perdue : npm run android -- --nouvelle-cle, puis lis docs/REPRISE.md.')
  process.exit(1)
}
const jdkDir = resolve('.tools/jdk')
const env = { ...process.env, JAVA_HOME: join(jdkDir, readdirSync(jdkDir)[0]), ANDROID_HOME: resolve('.tools/sdk') }
const run = (cmd, cwd = root) => execSync(cmd, { cwd, env, stdio: 'inherit' })

if (!process.argv.includes('--skip-web')) run('npm run build')
if (!existsSync('android')) {
  run('npx cap add android')
  run('npx capacitor-assets generate --android --iconBackgroundColor "#2b2753" --iconBackgroundColorDark "#2b2753" --splashBackgroundColor "#2b2753" --splashBackgroundColorDark "#2b2753"')
}
if (existsSync('google-services.json')) copyFileSync('google-services.json', 'android/app/google-services.json')
// Icône de la barre de notifications : une étoile, en blanc uni comme Android le demande.
writeFileSync('android/app/src/main/res/drawable/ic_stat_poke.xml', `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#FFFFFFFF" android:pathData="M12,1l3,8l8,3l-8,3l-3,8l-3,-8l-8,-3l8,-3z"/>
</vector>
`)
// Installateur des mises à jour : nos fichiers Java et sa permission.
for (const f of readdirSync('native')) copyFileSync(join('native', f), join('android/app/src/main/java/io/github/lioxyze/pokesearch', f))
const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8')
if (!manifest.includes('REQUEST_INSTALL_PACKAGES')) writeFileSync('android/app/src/main/AndroidManifest.xml', manifest.replace('</manifest>', '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n</manifest>'))
run('npx cap sync android')
writeFileSync('android/local.properties', `sdk.dir=${env.ANDROID_HOME.replaceAll('\\', '/')}\n`)

if (!existsSync('.signing/kileki.jks')) {
  mkdirSync('.signing', { recursive: true })
  const pass = randomBytes(24).toString('hex')
  writeFileSync('.signing/keystore.properties', `password=${pass}\n`)
  execFileSync(join(env.JAVA_HOME, 'bin/keytool.exe'), ['-genkeypair', '-keystore', '.signing/kileki.jks', '-alias', 'kileki', '-keyalg', 'RSA',
    '-keysize', '2048', '-validity', '10950', '-storepass:env', 'KS_PASS', '-keypass:env', 'KS_PASS', '-dname', 'CN=Kileki'], { env: { ...env, KS_PASS: pass } })
}
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const [a, b, c] = version.split('.').map(Number)
let vars = readFileSync('android/variables.gradle', 'utf8')
if (!vars.includes('rgcfaIncludeGoogle')) writeFileSync('android/variables.gradle', vars.replace('ext {', 'ext {\n    rgcfaIncludeGoogle = true'))
let g = readFileSync('android/app/build.gradle', 'utf8')
g = g.replace(/versionCode \d+/, `versionCode ${a * 10000 + b * 100 + c}`).replace(/versionName ".*"/, `versionName "${version}"`)
if (!g.includes('signingConfigs')) g = g.replace(/buildTypes \{\s*release \{/, `signingConfigs {
        release {
            def ks = new Properties()
            file('../../.signing/keystore.properties').withInputStream { ks.load(it) }
            storeFile file('../../.signing/kileki.jks')
            storePassword ks.password
            keyAlias 'kileki'
            keyPassword ks.password
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release`)
writeFileSync('android/app/build.gradle', g)
run('.\\gradlew.bat assembleRelease --console=plain -q', resolve('android'))
mkdirSync('release', { recursive: true })
copyFileSync('android/app/build/outputs/apk/release/app-release.apk', 'release/PokeSearch.apk')
// Annonce de cette APK aux applis installées : à pousser seulement après l'avoir publiée sur GitHub.
writeFileSync('apk.json', JSON.stringify({ code: a * 10000 + b * 100 + c, url: `https://github.com/Lioxyze/pokesearch/releases/download/v${version}/PokeSearch.apk`, sha256: createHash('sha256').update(readFileSync('release/PokeSearch.apk')).digest('hex') }) + '\n')
console.log('OK release/PokeSearch.apk')
