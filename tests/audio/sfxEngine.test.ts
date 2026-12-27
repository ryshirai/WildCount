import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  __setSfxEngineForTests,
  SfxEngine,
  playSfx,
} from '../../src/audio/sfxEngine'
import { SfxSampleLoader } from '../../src/audio/sfxSampleLoader'
import { SFX_CATALOG, type SfxId } from '../../src/audio/sfxTypes'

/** Lightweight mock AudioContext verifying sample vs synth node creation. */
function createMockAudioContext() {
  const startedSampleSources: Array<{
    buffer: AudioBuffer | null
    playbackRate: number
    startWhen: number
  }> = []
  let oscillatorCount = 0

  const makeParam = (initial = 1) => {
    const param = {
      value: initial,
      setValueAtTime: vi.fn((v: number) => {
        param.value = v
      }),
      exponentialRampToValueAtTime: vi.fn((v: number) => {
        param.value = v
      }),
    }
    return param
  }

  const ctx = {
    state: 'running' as AudioContextState,
    currentTime: 1.0,
    sampleRate: 44100,
    destination: { connect: vi.fn() },
    resume: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async () => ({ duration: 0.35 }) as AudioBuffer),
    createGain: vi.fn(() => ({
      gain: makeParam(1),
      connect: vi.fn(),
    })),
    createDynamicsCompressor: vi.fn(() => ({
      threshold: makeParam(-8),
      knee: makeParam(12),
      ratio: makeParam(4),
      attack: makeParam(0.003),
      release: makeParam(0.08),
      connect: vi.fn(),
    })),
    createOscillator: vi.fn(() => {
      oscillatorCount += 1
      return {
        type: 'sine',
        frequency: makeParam(440),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }
    }),
    createBiquadFilter: vi.fn(() => ({
      type: 'bandpass',
      frequency: makeParam(1000),
      Q: makeParam(1),
      connect: vi.fn(),
    })),
    createBuffer: vi.fn((_ch: number, len: number) => {
      const data = new Float32Array(len)
      return {
        duration: len / 44100,
        getChannelData: () => data,
      }
    }),
    createBufferSource: vi.fn(() => {
      const rate = makeParam(1)
      const node = {
        buffer: null as AudioBuffer | null,
        playbackRate: rate,
        connect: vi.fn(),
        start: vi.fn((when: number) => {
          startedSampleSources.push({
            buffer: node.buffer,
            playbackRate: rate.value,
            startWhen: when,
          })
        }),
        stop: vi.fn(),
      }
      return node
    }),
  }

  return {
    ctx: ctx as unknown as AudioContext,
    startedSampleSources,
    getOscillatorCount: () => oscillatorCount,
  }
}

/** Minimal in-memory localStorage for Node vitest. */
function installMemoryStorage() {
  const map = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
      setItem: (k: string, v: string) => {
        map.set(k, String(v))
      },
      removeItem: (k: string) => {
        map.delete(k)
      },
      clear: () => map.clear(),
    },
    configurable: true,
    writable: true,
  })
}

describe('SfxEngine', () => {
  let engine: SfxEngine
  let now = 10_000

  beforeEach(() => {
    installMemoryStorage()
    now = 10_000
    engine = new SfxEngine({
      headless: true,
      dryRun: true,
      now: () => now,
    })
    engine.unlock()
    __setSfxEngineForTests(engine)
  })

  it('SFX OFF never reports played', () => {
    engine.setEnabled(false)
    const r = engine.play('coyote')
    expect(r.played).toBe(false)
    if (!r.played) expect(r.reason).toBe('muted')
    expect(engine.playLog).toHaveLength(0)
  })

  it('plays after unlock when enabled', () => {
    const r = engine.play('bid_land', { pitch: 1.1 })
    expect(r.played).toBe(true)
    if (r.played) {
      expect(r.id).toBe('bid_land')
      expect(r.pitch).toBe(1.1)
    }
    expect(engine.playLog).toHaveLength(1)
  })

  it('persists mute across new engine instance', () => {
    engine.setEnabled(false)
    const next = new SfxEngine({
      headless: true,
      dryRun: true,
      now: () => now,
    })
    next.unlock()
    expect(next.isEnabled()).toBe(false)
    expect(next.play('ui_tick').played).toBe(false)
  })

  it('toggleEnabled and volume', () => {
    expect(engine.isEnabled()).toBe(true)
    engine.toggleEnabled()
    expect(engine.isEnabled()).toBe(false)
    engine.setVolume(0.2)
    expect(engine.getVolume()).toBe(0.2)
  })

  it('playSfx uses singleton', () => {
    const r = playSfx('turn_self')
    expect(r.played).toBe(true)
  })

  it('does not stack same id within cooldown', () => {
    expect(engine.play('ui_tick').played).toBe(true)
    now += 5
    expect(engine.play('ui_tick').played).toBe(false)
    now += 50
    expect(engine.play('ui_tick').played).toBe(true)
  })

  it('reports dry_run source and supports all catalog SFX IDs', () => {
    const ids = Object.keys(SFX_CATALOG) as SfxId[]
    for (const id of ids) {
      now += 1000
      const r = engine.play(id)
      expect(r.played).toBe(true)
      if (r.played) expect(r.source).toBe('dry_run')
    }
  })
})

describe('SfxEngine hybrid sample + synth playback', () => {
  it('plays decoded recorded sample with playbackRate=pitch when available', async () => {
    installMemoryStorage()
    const mock = createMockAudioContext()
    const sampleBuf = { duration: 0.42 } as unknown as AudioBuffer
    mock.ctx.decodeAudioData = vi.fn(async () => sampleBuf)

    const fetchFn = vi.fn(async () => ({
      ok: true,
      headers: { get: () => 'audio/mpeg' },
      arrayBuffer: async () => new Uint8Array([9, 8, 7]).buffer,
    }))
    const loader = new SfxSampleLoader({
      fetchFn: fetchFn as unknown as typeof fetch,
      versionUrl: (p) => p,
    })

    const hybrid = new SfxEngine({
      headless: true,
      dryRun: false,
      preloadSamples: false,
      sampleLoader: loader,
      audioContextFactory: () => mock.ctx,
      now: () => 20_000,
    })
    hybrid.unlock()
    await hybrid.preloadSamples(['coyote'])

    const res = hybrid.play('coyote', { pitch: 1.15 })
    expect(res.played).toBe(true)
    if (res.played) {
      expect(res.source).toBe('sample')
      expect(res.pitch).toBe(1.15)
    }
    expect(mock.startedSampleSources).toHaveLength(1)
    expect(mock.startedSampleSources[0]?.buffer).toBe(sampleBuf)
    expect(mock.startedSampleSources[0]?.playbackRate).toBe(1.15)
    expect(mock.getOscillatorCount()).toBe(0)
  })

  it('falls back seamlessly to procedural synth when sample is missing', async () => {
    installMemoryStorage()
    const mock = createMockAudioContext()
    const fetchFn = vi.fn(async () => ({
      ok: false,
      status: 404,
      headers: { get: () => null },
      arrayBuffer: async () => new ArrayBuffer(0),
    }))
    const loader = new SfxSampleLoader({
      fetchFn: fetchFn as unknown as typeof fetch,
      versionUrl: (p) => p,
    })

    let t = 30_000
    const hybrid = new SfxEngine({
      headless: true,
      dryRun: false,
      preloadSamples: false,
      sampleLoader: loader,
      audioContextFactory: () => mock.ctx,
      now: () => t,
    })
    hybrid.unlock()

    // Every catalog SFX ID renders cleanly via synth fallback
    const newIds: SfxId[] = [
      'bid_wild',
      'count_ping',
      'special_shatter',
      'special_boost',
      'coyote',
      'card_flip',
      'bid_land',
      'ui_tick',
      'ui_boundary',
      'turn_self',
      'extra',
      'result_slam',
      'result_win',
      'result_lose',
      'timer_pulse',
    ]
    for (const id of newIds) {
      t += 1500
      const res = hybrid.play(id, { pitch: 1.08 })
      expect(res.played).toBe(true)
      if (res.played) expect(res.source).toBe('synth')
    }
    expect(mock.getOscillatorCount()).toBeGreaterThan(newIds.length)
  })
})
