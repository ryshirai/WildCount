import { describe, expect, it, vi } from 'vitest'
import {
  emitCameraImpact,
  emitConfettiShower,
  emitParticleBurst,
  onCameraImpact,
  onConfettiShower,
  onParticleBurst,
} from '@/utils/fxBus'

describe('fxBus', () => {
  it('delivers particle bursts and cleans up on unsubscribe', () => {
    const fn = vi.fn()
    const off = onParticleBurst(fn)
    emitParticleBurst({ x: 100, y: 200, count: 20, palette: 'gold' })
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith({ x: 100, y: 200, count: 20, palette: 'gold' })
    off()
    emitParticleBurst({ count: 10 })
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('delivers confetti shower and camera impact events', () => {
    const confettiFn = vi.fn()
    const impactFn = vi.fn()
    const offConfetti = onConfettiShower(confettiFn)
    const offImpact = onCameraImpact(impactFn)

    emitConfettiShower({ count: 80 })
    emitCameraImpact({ intensity: 'smash', flash: 'crimson', hitstopMs: 65 })

    expect(confettiFn).toHaveBeenCalledWith({ count: 80 })
    expect(impactFn).toHaveBeenCalledWith({
      intensity: 'smash',
      flash: 'crimson',
      hitstopMs: 65,
    })

    offConfetti()
    offImpact()
  })
})
