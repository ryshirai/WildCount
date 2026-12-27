/**
 * Hybrid AudioBuffer sample loader for optional recorded SFX (`public/sfx/{id}.{mp3,ogg}`).
 *
 * Design goals:
 * - Zero-latency playback: `getBuffer(id)` is synchronous; uncached IDs fall back
 *   immediately to `sfxSynth.ts` while loading in the background for next play.
 * - SPA-fallback safe: Cloudflare Pages (`_redirects`) and Vite dev server may
 *   return HTTP 200 `text/html` for missing files. Reject non-audio content types
 *   before calling `decodeAudioData`.
 * - Probe once per session: missing / decode-failed IDs are cached as `'missing'`
 *   so we never spam repeated network requests.
 */

import { withAssetVersion } from '@/config/assetVersion'
import type { SfxId } from './sfxTypes'

export type SampleLoadStatus = 'idle' | 'loading' | 'ready' | 'missing'

export type AudioDecoderLike = Pick<AudioContext, 'decodeAudioData'>

export type SfxSampleLoaderOptions = {
  /** Public directory URL prefix (no trailing slash). Default: `'/sfx'`. */
  basePath?: string
  /** Extension probe order. Default: `['mp3', 'ogg']`. */
  extensions?: readonly string[]
  /** Injectable fetch implementation (tests). Defaults to `globalThis.fetch`. */
  fetchFn?: typeof fetch
  /** Optional URL cache-buster. Defaults to `withAssetVersion`. */
  versionUrl?: (path: string) => string
}

export type PlaySampleOpts = {
  when: number
  gain: number
  pitch: number
}

const DEFAULT_EXTENSIONS: readonly string[] = ['mp3', 'ogg']

/**
 * Reject obvious SPA/error responses (`text/html`, `application/json`, `text/plain`, etc.)
 * while permitting standard audio MIME types and generic `application/octet-stream`
 * or empty content-type headers (some dev servers/proxies omit it).
 */
export function isAcceptableAudioContentType(contentType: string | null): boolean {
  if (!contentType) return true
  const normalized = contentType.toLowerCase().split(';')[0]?.trim() ?? ''
  if (!normalized) return true
  if (normalized.startsWith('audio/')) return true
  if (normalized === 'application/octet-stream') return true
  if (normalized === 'application/ogg') return true
  return false
}

export class SfxSampleLoader {
  private readonly basePath: string
  private readonly extensions: readonly string[]
  private readonly fetchFn: typeof fetch | undefined
  private readonly versionUrl: (path: string) => string

  private buffers = new Map<SfxId, AudioBuffer>()
  private statuses = new Map<SfxId, SampleLoadStatus>()
  private inflight = new Map<SfxId, Promise<AudioBuffer | null>>()

  constructor(opts?: SfxSampleLoaderOptions) {
    this.basePath = (opts?.basePath ?? '/sfx').replace(/\/+$/, '')
    this.extensions = opts?.extensions ?? DEFAULT_EXTENSIONS
    this.fetchFn =
      opts?.fetchFn ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : undefined)
    this.versionUrl = opts?.versionUrl ?? withAssetVersion
  }

  getStatus(id: SfxId): SampleLoadStatus {
    return this.statuses.get(id) ?? 'idle'
  }

  /** Synchronous fast path for zero-latency playback. */
  getBuffer(id: SfxId): AudioBuffer | null {
    return this.buffers.get(id) ?? null
  }

  /**
   * Probe `basePath/{id}.{ext}` in order, decode into an AudioBuffer, and cache.
   * Deduplicates concurrent calls and never throws.
   */
  load(id: SfxId, decoder: AudioDecoderLike): Promise<AudioBuffer | null> {
    const existing = this.buffers.get(id)
    if (existing) return Promise.resolve(existing)

    const status = this.statuses.get(id)
    if (status === 'missing') return Promise.resolve(null)

    const pending = this.inflight.get(id)
    if (pending) return pending

    if (!this.fetchFn) {
      this.statuses.set(id, 'missing')
      return Promise.resolve(null)
    }

    this.statuses.set(id, 'loading')
    const task = this.fetchAndDecode(id, decoder).finally(() => {
      this.inflight.delete(id)
    })
    this.inflight.set(id, task)
    return task
  }

  /** Fire-and-forget parallel preload for showcase IDs. Never throws. */
  async preload(ids: readonly SfxId[], decoder: AudioDecoderLike): Promise<void> {
    await Promise.all(ids.map((id) => this.load(id, decoder)))
  }

  /** Clear cached buffers & statuses (tests / hot reload). */
  reset(): void {
    this.buffers.clear()
    this.statuses.clear()
    this.inflight.clear()
  }

  private async fetchAndDecode(
    id: SfxId,
    decoder: AudioDecoderLike,
  ): Promise<AudioBuffer | null> {
    const fetchFn = this.fetchFn
    if (!fetchFn) {
      this.statuses.set(id, 'missing')
      return null
    }

    for (const ext of this.extensions) {
      const url = this.versionUrl(`${this.basePath}/${id}.${ext}`)
      try {
        const res = await fetchFn(url, { cache: 'force-cache' })
        if (!res.ok) continue

        const contentType = res.headers?.get?.('content-type') ?? null
        if (!isAcceptableAudioContentType(contentType)) continue

        const arrayBuffer = await res.arrayBuffer()
        if (!arrayBuffer || arrayBuffer.byteLength === 0) continue

        // Copy slice so decodeAudioData detaching does not surprise mocks/callers
        const decoded = await decoder.decodeAudioData(arrayBuffer.slice(0))
        if (decoded) {
          this.buffers.set(id, decoded)
          this.statuses.set(id, 'ready')
          return decoded
        }
      } catch {
        // Network error, 404, or decode failure — try next extension or fall back to synth
      }
    }

    this.statuses.set(id, 'missing')
    return null
  }
}

/**
 * Play a decoded sample buffer with pitch (`playbackRate`) and gain at `when`.
 * Returns approximate playback duration in seconds.
 */
export function playSampleBuffer(
  ctx: AudioContext,
  dest: AudioNode,
  buffer: AudioBuffer,
  opts: PlaySampleOpts,
): number {
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const rate = Math.min(2.5, Math.max(0.4, opts.pitch))
  src.playbackRate.setValueAtTime(rate, opts.when)

  const g = ctx.createGain()
  g.gain.setValueAtTime(Math.max(0.0001, opts.gain), opts.when)

  src.connect(g)
  g.connect(dest)
  src.start(opts.when)

  return (buffer.duration || 0) / rate
}
