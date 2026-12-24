import { useState } from 'react'
import { artUrl, type Species } from './data'
import { Card, Pic } from './QuizScreen'
import type { Save } from './save'

/** Avant un nouveau niveau : on regarde chaque carte avec son nom, puis on cache le nom pour se tester de tête. */
export function Learn({ level, species, save, onReady, onQuit }: { level: number; species: Species[]; save: Save; onReady: () => void; onQuit: () => void }) {
  const [i, setI] = useState(0)
  const [hidden, setHidden] = useState(false)
  const s = species[i], lastOne = i === species.length - 1
  const go = (d: number) => { setHidden(false); setI(i + d) }
  return (
    <div className="shell quiz">
      <header className="top"><button className="ghost small" onClick={onQuit}>Quitter</button><span>Niveau {level} · Découverte</span><b>{i + 1} / {species.length}</b></header>
      <i className="bar"><i style={{ width: `${(100 * (i + 1)) / species.length}%` }} /></i>
      <main className="learn">
        <Card key={s.id} save={save} species={s} shine><Pic src={artUrl(s.id)} alt={hidden ? 'Pokémon' : s[save.lang]} /></Card>
        <button className="reveal" aria-label={hidden ? 'Montrer le nom' : 'Cacher le nom'} onClick={() => setHidden(!hidden)}>
          <b>{hidden ? '? ? ?' : s[save.lang]}</b><span>{hidden ? 'Touche pour vérifier' : 'Touche pour cacher'}</span>
        </button>
        <button className="primary" onClick={() => (lastOne ? onReady() : go(1))}>{lastOne ? 'Je suis prêt' : 'Suivant'}</button>
        <div className="pair"><button className="ghost" disabled={!i} onClick={() => go(-1)}>Précédent</button><button className="ghost" onClick={onReady}>Passer</button></div>
      </main>
    </div>
  )
}
