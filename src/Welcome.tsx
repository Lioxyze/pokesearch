import { Buddy } from './QuizScreen'
import { Logo } from './App'

/** Premier lancement : connexion Google proposée d'abord, jeu sans compte possible. */
export function Welcome({ message, onSignIn, onGuest }: { message: string; onSignIn: () => void; onGuest: () => void }) {
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Bienvenue">
      <Logo />
      <div className="party">{[1, 25, 7].map((id) => <Buddy key={id} id={id} />)}</div>
      <h1>Apprends tous les noms&nbsp;!</h1>
      <p className="soft">Connecte-toi pour retrouver ta sauvegarde sur tous tes téléphones.</p>
      <button className="primary" autoFocus onClick={onSignIn}>Continuer avec Google</button>
      <button className="ghost" onClick={onGuest}>Jouer sans compte</button>
      <p className="msg" role="status">{message}</p>
    </div>
  )
}
