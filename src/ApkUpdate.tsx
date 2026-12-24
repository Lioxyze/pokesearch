import { useState } from 'react'
import { APK_URL, canInstall, installApk } from './update'

/** Nouvelle partie Android : un bouton, et l'appli fait le reste. */
export function ApkUpdate({ onLater }: { onLater: () => void }) {
  const [percent, setPercent] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const [failed, setFailed] = useState(false)
  const go = async () => {
    setMsg(''); setPercent(0)
    const error = await installApk(setPercent)
    setPercent(null); setFailed(!!error); setMsg(error || 'Touche « Mettre à jour » dans la fenêtre d’Android, puis « Ouvrir ».')
  }
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Mise à jour">
      <img className="prize" src="./logo.svg" alt="" />
      <h1>Nouvelle version !</h1>
      {canInstall ? <>
        <p className="soft">Ta progression est gardée.</p>
        {percent !== null && <i className="bar thick"><i style={{ width: `${percent}%` }} /></i>}
        <button className="primary" disabled={percent !== null} onClick={() => void go()}>{percent === null ? 'Mettre à jour' : `Téléchargement… ${percent} %`}</button>
      </> : <>
        <p className="soft">Installe cette version une dernière fois à la main. Ensuite, l’appli s’occupera de tout.</p>
        <a className="primary link" href={APK_URL}>Télécharger</a>
      </>}
      <button className="ghost" disabled={percent !== null} onClick={onLater}>Plus tard</button>
      <p className="msg" role="status">{msg}</p>
      {failed && <a className="soft" href={APK_URL}>Télécharger depuis le navigateur</a>}
    </div>
  )
}
