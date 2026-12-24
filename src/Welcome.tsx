import { Buddy } from './QuizScreen'
import { Logo } from './App'
import { NickForm } from './Ranking'
import type { Player } from './cloud'
import type { Save } from './save'

/** Première ouverture : le compte Google est obligatoire, c'est lui qui garde la sauvegarde. */
export function Welcome({ message, onSignIn }: { message: string; onSignIn: () => void }) {
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Bienvenue">
      <Logo />
      <div className="party">{[1, 25, 7].map((id) => <Buddy key={id} id={id} />)}</div>
      <h1>Apprends tous les noms&nbsp;!</h1>
      <p className="soft">Ta sauvegarde te suit sur tous tes téléphones.</p>
      <button className="primary" autoFocus onClick={onSignIn}>Continuer avec Google</button>
      <p className="msg" role="status">{message}</p>
    </div>
  )
}

export function Banned({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Compte bloqué">
      <div className="party"><Buddy id={143} /></div>
      <h1>Compte bloqué</h1><p className="soft">L’admin de PokéSearch a bloqué ce compte.</p>
      <button className="ghost" onClick={onRetry}>Vérifier à nouveau</button><p className="msg" role="status">{message.startsWith('Pas de réseau') ? message : ''}</p>
    </div>
  )
}

interface NickProps { save: Save; update: (fn: (s: Save) => Save) => void; player: Player; ready: boolean; message: string; onRetry: () => void }
/** Ensuite, le pseudo. On attend d'abord la sauvegarde en ligne : un joueur déjà inscrit n'a rien à refaire. */
export function NickPrompt({ save, update, player, ready, message, onRetry }: NickProps) {
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Choisis ton pseudo">
      <div className="party"><Buddy id={133} /></div>
      {ready ? <><h1>Choisis ton pseudo</h1><NickForm save={save} update={update} player={player} /></>
        : <><h1>On récupère ta sauvegarde…</h1><p className="msg" role="status">{message}</p><button className="ghost" onClick={onRetry}>Réessayer</button></>}
    </div>
  )
}
