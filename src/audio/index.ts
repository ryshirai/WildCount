/**
 * Public SFX API (D2).
 */

export {
  SfxEngine,
  getSfxEngine,
  playSfx,
  silenceSfx,
  __setSfxEngineForTests,
  type SfxPlayResult,
  type SfxPlaySource,
  type SfxEngineOptions,
} from './sfxEngine'
export {
  SfxSampleLoader,
  playSampleBuffer,
  isAcceptableAudioContentType,
  type SampleLoadStatus,
  type SfxSampleLoaderOptions,
} from './sfxSampleLoader'
export {
  loadSfxSettings,
  saveSfxSettings,
  saveSfxEnabled,
  saveSfxVolume,
  clampVolume,
  parseEnabled,
  DEFAULT_SFX_ENABLED,
  DEFAULT_SFX_VOLUME,
  type SfxSettings,
} from './sfxSettings'
export {
  pitchForBidLand,
  pitchForHeat,
  pitchForRaise,
  decidePlay,
  createSfxPolicyState,
  applyPlayAccepted,
} from './sfxPolicy'
export {
  SFX_CATALOG,
  SAMPLE_SHOWCASE_IDS,
  type SfxId,
  type SfxCategory,
  type SfxPriority,
  type PlaySfxOptions,
} from './sfxTypes'
