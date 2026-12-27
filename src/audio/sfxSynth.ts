/**
 * Procedural SFX via Web Audio (lightweight, tight commercial synth).
 *
 * Tuned for crisp, tactile casino-table feedback without heavy reverb or
 * bloated brass pads:
 * - Chip clicks, ivory knocks, card flicks, tight sub-thumps
 * - Rising Balatro-style count pings, crystal shatter, multiplier boost
 * - Serves as primary UI synth AND zero-latency fallback when `public/sfx/`
 *   recorded samples are absent or still loading.
 */

import type { SfxId } from './sfxTypes'

export type SynthOpts = {
  ctx: AudioContext
  dest: AudioNode
  /** Absolute AudioContext time to start */
  when: number
  gain: number
  pitch: number
}

/** Reuse a single white-noise buffer per AudioContext to avoid per-click GC. */
const noiseCache = new WeakMap<AudioContext, AudioBuffer>()

function getSharedNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const cached = noiseCache.get(ctx)
  if (cached) return cached
  const seconds = 0.35
  const len = Math.max(1, Math.floor((ctx.sampleRate || 44100) * seconds))
  const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  noiseCache.set(ctx, buf)
  return buf
}

function envGain(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  peak: number,
  attack: number,
  decay: number,
): GainNode {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, when)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), when + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay)
  g.connect(dest)
  return g
}

function osc(
  ctx: AudioContext,
  type: OscillatorType,
  freq: number,
  when: number,
  duration: number,
  dest: AudioNode,
): OscillatorNode {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(Math.max(20, freq), when)
  o.connect(dest)
  o.start(when)
  o.stop(when + duration + 0.02)
  return o
}

function pitchSweepOsc(
  ctx: AudioContext,
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  when: number,
  duration: number,
  dest: AudioNode,
  rampDur = duration,
): OscillatorNode {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(Math.max(20, startFreq), when)
  o.frequency.exponentialRampToValueAtTime(
    Math.max(20, endFreq),
    when + Math.max(0.005, rampDur),
  )
  o.connect(dest)
  o.start(when)
  o.stop(when + duration + 0.02)
  return o
}

function playFilteredNoise(
  ctx: AudioContext,
  dest: AudioNode,
  when: number,
  duration: number,
  peak: number,
  filterType: BiquadFilterType,
  freq: number,
  q = 1.2,
  endFreq?: number,
): void {
  const src = ctx.createBufferSource()
  src.buffer = getSharedNoiseBuffer(ctx)
  const g = envGain(ctx, dest, when, peak, 0.003, duration)
  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(Math.max(40, freq), when)
  if (endFreq != null) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      when + Math.max(0.01, duration),
    )
  }
  filter.Q.setValueAtTime(q, when)
  src.connect(filter)
  filter.connect(g)
  src.start(when)
  src.stop(when + duration + 0.025)
}

/** Schedule a named SFX into the graph. Returns approx duration (s). */
export function scheduleSfx(id: SfxId, opts: SynthOpts): number {
  const { ctx, dest, when, gain, pitch } = opts
  const p = pitch
  const g = gain

  switch (id) {
    case 'ui_tick': {
      // Tactile casino chip / dial click — snappy transient + woody pitched pop
      playFilteredNoise(
        ctx,
        dest,
        when,
        0.016,
        g * 0.14,
        'bandpass',
        Math.min(7000, 2400 * p),
        2.2,
      )
      const body = envGain(ctx, dest, when, g * 0.24, 0.002, 0.036)
      pitchSweepOsc(ctx, 'sine', 1080 * p, 760 * p, when, 0.04, body, 0.024)
      return 0.048
    }

    case 'ui_boundary': {
      // Soft muted wood bumper (replaces harsh raw square beep)
      const body = envGain(ctx, dest, when, g * 0.22, 0.003, 0.055)
      pitchSweepOsc(ctx, 'triangle', 195 * p, 112 * p, when, 0.06, body, 0.045)
      playFilteredNoise(ctx, dest, when, 0.02, g * 0.06, 'lowpass', 650, 0.8)
      return 0.065
    }

    case 'bid_land': {
      // Crisp ceramic chip slam onto emerald felt + bright brass confirmation ping
      const thump = envGain(ctx, dest, when, g * 0.42, 0.003, 0.11)
      pitchSweepOsc(ctx, 'sine', 165 * p, 72 * p, when, 0.12, thump, 0.08)

      playFilteredNoise(ctx, dest, when, 0.026, g * 0.15, 'bandpass', 2100, 1.8)

      const ping = envGain(ctx, dest, when + 0.014, g * 0.26, 0.002, 0.11)
      osc(ctx, 'triangle', 740 * p, when + 0.014, 0.12, ping)

      const overtone = envGain(ctx, dest, when + 0.014, g * 0.11, 0.002, 0.065)
      osc(ctx, 'sine', 1480 * p, when + 0.014, 0.075, overtone)
      return 0.18
    }

    case 'bid_wild': {
      // High-impact WILD CALL smash — punchy sub drop + sharp rim snap + crisp power fifth
      const sub = envGain(ctx, dest, when, g * 0.56, 0.003, 0.2)
      pitchSweepOsc(ctx, 'sine', 145 * p, 46 * p, when, 0.22, sub, 0.15)

      playFilteredNoise(
        ctx,
        dest,
        when,
        0.055,
        g * 0.22,
        'bandpass',
        2900,
        1.4,
        1400,
      )

      const chord = [587.33, 880, 1174.66] // D5 - A5 - D6 tight metallic hit
      chord.forEach((f, idx) => {
        const t = when + 0.015 + idx * 0.022
        const eg = envGain(ctx, dest, t, g * (0.24 - idx * 0.04), 0.004, 0.19)
        osc(ctx, idx === 2 ? 'sine' : 'triangle', f * p, t, 0.21, eg)
      })
      return 0.34
    }

    case 'turn_self': {
      // Clear "your turn" attention chime — soft felt knock + bright C5-E5-G5 bell triad
      const knock = envGain(ctx, dest, when, g * 0.36, 0.004, 0.1)
      pitchSweepOsc(ctx, 'sine', 175 * p, 96 * p, when, 0.11, knock, 0.07)
      playFilteredNoise(ctx, dest, when, 0.022, g * 0.07, 'bandpass', 1800, 1.5)

      const notes = [523.25, 659.25, 783.99] // C5 E5 G5
      notes.forEach((f, i) => {
        const t = when + 0.04 + i * 0.095
        const peak = g * (0.44 - i * 0.04)
        const eg = envGain(ctx, dest, t, peak, 0.005, 0.19)
        osc(ctx, 'sine', f * p, t, 0.21, eg)
        const bright = envGain(ctx, dest, t, peak * 0.34, 0.003, 0.09)
        osc(ctx, 'triangle', f * 2 * p, t, 0.1, bright)
      })
      return 0.44
    }

    case 'extra': {
      // Snappy special ability trigger — crisp air glint + rising harmonic shimmer
      playFilteredNoise(
        ctx,
        dest,
        when,
        0.085,
        g * 0.16,
        'bandpass',
        1200,
        1.8,
        3600,
      )
      const lead = envGain(ctx, dest, when, g * 0.28, 0.004, 0.16)
      pitchSweepOsc(ctx, 'triangle', 392 * p, 880 * p, when, 0.18, lead, 0.11)
      const spark = envGain(ctx, dest, when + 0.025, g * 0.2, 0.004, 0.15)
      pitchSweepOsc(
        ctx,
        'sine',
        587.33 * p,
        1318.5 * p,
        when + 0.025,
        0.16,
        spark,
        0.1,
      )
      return 0.24
    }

    case 'coyote': {
      // COYOTE! showdown sting — chest punch + 3 rapid claw swipes + taut rising sting
      const hit = envGain(ctx, dest, when, g * 0.58, 0.004, 0.22)
      pitchSweepOsc(ctx, 'sine', 115 * p, 42 * p, when, 0.24, hit, 0.16)

      // 3-claw razor swipes synced to the 3-claw SVG cut-in
      const clawOffsets = [0, 0.048, 0.096]
      clawOffsets.forEach((off, i) => {
        playFilteredNoise(
          ctx,
          dest,
          when + off,
          0.055,
          g * (0.22 - i * 0.03),
          'bandpass',
          1700 + i * 450,
          1.6,
          4400,
        )
      })

      const sting = envGain(ctx, dest, when + 0.05, g * 0.34, 0.015, 0.34)
      pitchSweepOsc(
        ctx,
        'triangle',
        310 * p,
        620 * p,
        when + 0.05,
        0.38,
        sting,
        0.22,
      )
      const edge = envGain(ctx, dest, when + 0.07, g * 0.15, 0.01, 0.22)
      pitchSweepOsc(
        ctx,
        'sine',
        620 * p,
        932.33 * p,
        when + 0.07,
        0.26,
        edge,
        0.18,
      )
      return 0.48
    }

    case 'card_flip': {
      // Crisp playing card snap / flick
      playFilteredNoise(
        ctx,
        dest,
        when,
        0.028,
        g * 0.18,
        'bandpass',
        Math.min(6800, 2600 * p),
        1.4,
        1400,
      )
      const flick = envGain(ctx, dest, when, g * 0.18, 0.002, 0.034)
      pitchSweepOsc(ctx, 'triangle', 1360 * p, 860 * p, when, 0.038, flick, 0.024)
      return 0.052
    }

    case 'count_ping': {
      // Balatro-style bright rising score-tally chime
      playFilteredNoise(
        ctx,
        dest,
        when,
        0.014,
        g * 0.09,
        'highpass',
        3000,
        1.0,
      )
      const body = envGain(ctx, dest, when, g * 0.3, 0.002, 0.095)
      osc(ctx, 'sine', 660 * p, when, 0.1, body)
      const bell = envGain(ctx, dest, when, g * 0.16, 0.002, 0.055)
      osc(ctx, 'triangle', 1320 * p, when, 0.06, bell)
      return 0.11
    }

    case 'special_shatter': {
      // Crisp glass / jewel shatter for MAX→0
      const impact = envGain(ctx, dest, when, g * 0.42, 0.003, 0.12)
      pitchSweepOsc(ctx, 'sine', 140 * p, 52 * p, when, 0.14, impact, 0.09)

      playFilteredNoise(
        ctx,
        dest,
        when,
        0.065,
        g * 0.28,
        'highpass',
        2200,
        1.1,
      )

      const shards = [
        { f: 2180, off: 0.008, dur: 0.075, amp: 0.2 },
        { f: 2940, off: 0.034, dur: 0.09, amp: 0.17 },
        { f: 3620, off: 0.065, dur: 0.105, amp: 0.15 },
        { f: 4410, off: 0.102, dur: 0.085, amp: 0.12 },
      ]
      for (const s of shards) {
        const t = when + s.off
        const eg = envGain(ctx, dest, t, g * s.amp, 0.002, s.dur)
        osc(ctx, 'triangle', Math.min(9000, s.f * p), t, s.dur + 0.01, eg)
      }
      return 0.26
    }

    case 'special_boost': {
      // Crisp multiplier surge (×2 at high pitch / 1/2 at low pitch)
      const pulse = envGain(ctx, dest, when, g * 0.36, 0.003, 0.14)
      pitchSweepOsc(ctx, 'sine', 180 * p, 340 * p, when, 0.16, pulse, 0.11)

      playFilteredNoise(
        ctx,
        dest,
        when,
        0.075,
        g * 0.14,
        'bandpass',
        2000 * p,
        1.6,
        4600 * p,
      )

      const arp = [523.25, 783.99, 1046.5] // C5 -> G5 -> C6 tight sparkle
      arp.forEach((f, idx) => {
        const t = when + idx * 0.048
        const eg = envGain(ctx, dest, t, g * (0.3 - idx * 0.03), 0.003, 0.15)
        osc(ctx, 'sine', f * p, t, 0.17, eg)
        const hi = envGain(ctx, dest, t, g * 0.13, 0.002, 0.085)
        osc(ctx, 'triangle', f * 2 * p, t, 0.09, hi)
      })
      return 0.32
    }

    case 'result_slam': {
      // Showdown verdict slam — tight low thud + metallic lock click + clean fifth
      const sub = envGain(ctx, dest, when, g * 0.58, 0.003, 0.24)
      pitchSweepOsc(ctx, 'sine', 110 * p, 44 * p, when, 0.26, sub, 0.17)

      playFilteredNoise(ctx, dest, when, 0.05, g * 0.2, 'bandpass', 1900, 1.5)

      const lock = envGain(ctx, dest, when + 0.02, g * 0.28, 0.004, 0.18)
      osc(ctx, 'triangle', 440 * p, when + 0.02, 0.2, lock)
      const fifth = envGain(ctx, dest, when + 0.02, g * 0.18, 0.004, 0.15)
      osc(ctx, 'sine', 659.25 * p, when + 0.02, 0.17, fifth)
      return 0.32
    }

    case 'result_win': {
      // Crisp, sparkling casino victory arpeggio (light, bright, non-bloated)
      const notes = [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
      notes.forEach((f, i) => {
        const t = when + i * 0.075
        const isFinal = i === notes.length - 1
        const decay = isFinal ? 0.3 : 0.17
        const eg = envGain(ctx, dest, t, g * (isFinal ? 0.34 : 0.27), 0.005, decay)
        osc(ctx, 'sine', f * p, t, decay + 0.02, eg)
        const glint = envGain(ctx, dest, t, g * 0.13, 0.003, 0.09)
        osc(ctx, 'triangle', f * 2 * p, t, 0.1, glint)
      })
      // Subtle top sparkle on final beat
      const tEnd = when + 3 * 0.075
      const shimmer = envGain(ctx, dest, tEnd, g * 0.14, 0.006, 0.26)
      osc(ctx, 'sine', 1318.5 * p, tEnd, 0.28, shimmer) // E6
      return 0.56
    }

    case 'result_lose': {
      // Clean descending defeat sting — crisp & compact
      const notes = [392, 349.23, 293.66] // G4 F4 D4
      notes.forEach((f, i) => {
        const t = when + i * 0.105
        const isFinal = i === notes.length - 1
        const decay = isFinal ? 0.26 : 0.17
        const eg = envGain(ctx, dest, t, g * 0.26, 0.008, decay)
        osc(ctx, 'triangle', f * p, t, decay + 0.02, eg)
      })
      // Soft muted thud on final beat
      const thud = envGain(ctx, dest, when + 0.21, g * 0.22, 0.004, 0.16)
      pitchSweepOsc(ctx, 'sine', 110 * p, 64 * p, when + 0.21, 0.18, thud, 0.12)
      return 0.48
    }

    case 'timer_pulse': {
      // Subtle dual heartbeat thump
      const eg1 = envGain(ctx, dest, when, g * 0.18, 0.004, 0.085)
      pitchSweepOsc(ctx, 'sine', 92 * p, 64 * p, when, 0.095, eg1, 0.06)
      const eg2 = envGain(ctx, dest, when + 0.15, g * 0.12, 0.004, 0.085)
      pitchSweepOsc(ctx, 'sine', 78 * p, 56 * p, when + 0.15, 0.095, eg2, 0.06)
      return 0.28
    }

    default:
      return 0
  }
}
