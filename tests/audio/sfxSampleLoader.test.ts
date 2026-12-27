import { describe, expect, it, vi } from 'vitest'
import {
  isAcceptableAudioContentType,
  SfxSampleLoader,
  type AudioDecoderLike,
} from '../../src/audio/sfxSampleLoader'

function makeFakeBuffer(duration = 0.25): AudioBuffer {
  return { duration } as unknown as AudioBuffer
}

function makeResponse(opts: {
  ok: boolean
  status?: number
  contentType?: string | null
  bytes?: Uint8Array
}): Response {
  const bytes = opts.bytes ?? new Uint8Array([1, 2, 3, 4])
  return {
    ok: opts.ok,
    status: opts.status ?? (opts.ok ? 200 : 404),
    headers: {
      get: (name: string) =>
        name.toLowerCase() === 'content-type' ? (opts.contentType ?? null) : null,
    },
    arrayBuffer: async () => bytes.buffer.slice(0),
  } as unknown as Response
}

describe('isAcceptableAudioContentType', () => {
  it('accepts audio/*, application/octet-stream, application/ogg, and null', () => {
    expect(isAcceptableAudioContentType('audio/mpeg')).toBe(true)
    expect(isAcceptableAudioContentType('audio/ogg; codecs=vorbis')).toBe(true)
    expect(isAcceptableAudioContentType('application/octet-stream')).toBe(true)
    expect(isAcceptableAudioContentType('application/ogg')).toBe(true)
    expect(isAcceptableAudioContentType(null)).toBe(true)
  })

  it('rejects SPA HTML and text/json responses', () => {
    expect(isAcceptableAudioContentType('text/html; charset=utf-8')).toBe(false)
    expect(isAcceptableAudioContentType('application/json')).toBe(false)
    expect(isAcceptableAudioContentType('text/plain')).toBe(false)
  })
})

describe('SfxSampleLoader', () => {
  it('loads mp3 and caches decoded AudioBuffer', async () => {
    const fakeBuf = makeFakeBuffer(0.4)
    const fetchFn = vi.fn(async () =>
      makeResponse({ ok: true, contentType: 'audio/mpeg' }),
    )
    const decoder: AudioDecoderLike = {
      decodeAudioData: vi.fn(async () => fakeBuf),
    }

    const loader = new SfxSampleLoader({
      fetchFn: fetchFn as unknown as typeof fetch,
      versionUrl: (p) => p,
    })

    expect(loader.getStatus('coyote')).toBe('idle')
    expect(loader.getBuffer('coyote')).toBeNull()

    const loaded = await loader.load('coyote', decoder)
    expect(loaded).toBe(fakeBuf)
    expect(loader.getStatus('coyote')).toBe('ready')
    expect(loader.getBuffer('coyote')).toBe(fakeBuf)
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(fetchFn).toHaveBeenCalledWith('/sfx/coyote.mp3', {
      cache: 'force-cache',
    })

    // Second load hits cache without re-fetching
    const cached = await loader.load('coyote', decoder)
    expect(cached).toBe(fakeBuf)
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })

  it('falls back from 404 mp3 to ogg', async () => {
    const oggBuf = makeFakeBuffer(0.3)
    const fetchFn = vi.fn(async (url: string) => {
      if (url.endsWith('.mp3')) {
        return makeResponse({ ok: false, status: 404 })
      }
      return makeResponse({ ok: true, contentType: 'audio/ogg' })
    })
    const decoder: AudioDecoderLike = {
      decodeAudioData: vi.fn(async () => oggBuf),
    }

    const loader = new SfxSampleLoader({
      fetchFn: fetchFn as unknown as typeof fetch,
      versionUrl: (p) => p,
    })

    const loaded = await loader.load('bid_wild', decoder)
    expect(loaded).toBe(oggBuf)
    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(fetchFn).toHaveBeenNthCalledWith(1, '/sfx/bid_wild.mp3', {
      cache: 'force-cache',
    })
    expect(fetchFn).toHaveBeenNthCalledWith(2, '/sfx/bid_wild.ogg', {
      cache: 'force-cache',
    })
  })

  it('rejects SPA 200 text/html fallback without calling decodeAudioData', async () => {
    const fetchFn = vi.fn(async () =>
      makeResponse({ ok: true, contentType: 'text/html; charset=utf-8' }),
    )
    const decodeSpy = vi.fn(async () => makeFakeBuffer())
    const decoder: AudioDecoderLike = { decodeAudioData: decodeSpy }

    const loader = new SfxSampleLoader({
      fetchFn: fetchFn as unknown as typeof fetch,
      versionUrl: (p) => p,
    })

    const res = await loader.load('special_shatter', decoder)
    expect(res).toBeNull()
    expect(loader.getStatus('special_shatter')).toBe('missing')
    expect(decodeSpy).not.toHaveBeenCalled()

    // Cached as missing — no repeat fetch
    const again = await loader.load('special_shatter', decoder)
    expect(again).toBeNull()
    expect(fetchFn).toHaveBeenCalledTimes(2) // mp3 + ogg once
  })

  it('handles decodeAudioData rejection gracefully and marks missing', async () => {
    const fetchFn = vi.fn(async () =>
      makeResponse({ ok: true, contentType: 'audio/mpeg' }),
    )
    const decoder: AudioDecoderLike = {
      decodeAudioData: vi.fn(async () => {
        throw new Error('corrupt audio')
      }),
    }

    const loader = new SfxSampleLoader({
      fetchFn: fetchFn as unknown as typeof fetch,
      versionUrl: (p) => p,
    })

    const res = await loader.load('result_win', decoder)
    expect(res).toBeNull()
    expect(loader.getStatus('result_win')).toBe('missing')
  })

  it('deduplicates concurrent loads for the same id', async () => {
    const buf = makeFakeBuffer(0.15)
    let resolveFetch!: (res: Response) => void
    const fetchFn = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        }),
    )
    const decoder: AudioDecoderLike = {
      decodeAudioData: vi.fn(async () => buf),
    }

    const loader = new SfxSampleLoader({
      fetchFn: fetchFn as unknown as typeof fetch,
      versionUrl: (p) => p,
    })

    const p1 = loader.load('card_flip', decoder)
    const p2 = loader.load('card_flip', decoder)
    expect(loader.getStatus('card_flip')).toBe('loading')
    expect(fetchFn).toHaveBeenCalledTimes(1)

    resolveFetch(makeResponse({ ok: true, contentType: 'audio/mpeg' }))
    const [r1, r2] = await Promise.all([p1, p2])
    expect(r1).toBe(buf)
    expect(r2).toBe(buf)
  })
})
