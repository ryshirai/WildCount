/**
 * Lightweight client-only FX event bus (Phase V2).
 *
 * Decouples visual juice triggers (particle bursts, confetti, camera zoom punch,
 * screen flash, hitstop) from game rules and component prop trees.
 * Display-only — never mutates game state.
 */

export type ParticlePalette =
  | 'gold'
  | 'wild'
  | 'cyan'
  | 'violet'
  | 'ruby'
  | 'confetti'

export interface ParticleBurstEvent {
  /** Viewport X in CSS px (omit for horizontal center) */
  x?: number
  /** Viewport Y in CSS px (omit for upper-center stage) */
  y?: number
  /** Particle count before mobile auto-thinning */
  count?: number
  palette?: ParticlePalette
  /** Initial radial speed multiplier */
  speed?: number
  /** Gravity pull per frame */
  gravity?: number
}

export interface ConfettiShowerEvent {
  count?: number
}

export type ScreenFlashTone = 'gold' | 'crimson' | 'cyan' | 'violet'

export interface CameraImpactEvent {
  intensity: 'punch' | 'smash'
  flash?: ScreenFlashTone
  /** Optional brief hitstop invert/bright flash in ms (e.g. 55–75) */
  hitstopMs?: number
}

type BurstListener = (ev: ParticleBurstEvent) => void
type ConfettiListener = (ev: ConfettiShowerEvent) => void
type ImpactListener = (ev: CameraImpactEvent) => void

const burstListeners = new Set<BurstListener>()
const confettiListeners = new Set<ConfettiListener>()
const impactListeners = new Set<ImpactListener>()

export function onParticleBurst(fn: BurstListener): () => void {
  burstListeners.add(fn)
  return () => {
    burstListeners.delete(fn)
  }
}

export function onConfettiShower(fn: ConfettiListener): () => void {
  confettiListeners.add(fn)
  return () => {
    confettiListeners.delete(fn)
  }
}

export function onCameraImpact(fn: ImpactListener): () => void {
  impactListeners.add(fn)
  return () => {
    impactListeners.delete(fn)
  }
}

export function emitParticleBurst(ev: ParticleBurstEvent): void {
  for (const fn of burstListeners) {
    fn(ev)
  }
}

export function emitConfettiShower(ev: ConfettiShowerEvent = {}): void {
  for (const fn of confettiListeners) {
    fn(ev)
  }
}

export function emitCameraImpact(ev: CameraImpactEvent): void {
  for (const fn of impactListeners) {
    fn(ev)
  }
}
