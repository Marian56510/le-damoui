import { useSyncExternalStore } from 'react'
const Q = '(prefers-reduced-motion: reduce)'
/** Vrai si l'appareil demande moins de mouvement. Le premier rendu reste identique à celui du serveur. */
export const useStill = () => useSyncExternalStore(f => { const m = matchMedia(Q); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, () => matchMedia(Q).matches, () => false)
