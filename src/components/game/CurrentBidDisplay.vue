<script setup lang="ts">
/**
 * Center bid display with dopamine micro-fx (D1):
 * number slam + floating delta + declare burst + HEAT / RALLY / RAISE labels.
 *
 * Layout stays fixed: font sizes / footer height never swap on burst.
 * Scale / opacity FX only (absolute overlays).
 */
import { computed, ref, watch } from 'vue'
import { pitchForBidLand, playSfx } from '@/audio'
import { playHaptic } from '@/haptics'
import { emitCameraImpact, emitParticleBurst } from '@/utils/fxBus'
import FxSparkleBurst from '@/components/common/FxSparkleBurst.vue'
import type { RaiseIntensity } from '@/utils/resultDrama'
import {
  classifyRaise,
  heatStageLabel,
  raiseIntensityFromTier,
  raiseTierLabel,
  shouldShowRally,
  type HeatLevel,
  type RaiseClassification,
  type RaiseTier,
} from '@/utils/bidDrama'

const props = withDefaults(
  defineProps<{
    currentBid: number | null
    turnsUntilSelf?: number
    compact?: boolean
    showTurnsHint?: boolean
    /**
     * Whose turn (e.g. "🦊 キツネ" / "あなた").
     * Mobile puts this above the bid number so the eye hits it first.
     */
    turnCaption?: string | null
    /** Gold emphasis when it is the local player's turn */
    isSelfTurn?: boolean
    /** Confirmed bids this round (HEAT / RALLY). */
    bidCount?: number
    heat?: HeatLevel
  }>(),
  {
    showTurnsHint: true,
    bidCount: 0,
    heat: 'none',
    turnCaption: null,
    isSelfTurn: false,
  },
)

const orbRef = ref<HTMLElement | null>(null)
const popKey = ref(0)
const popClass = ref('')
const floatDeltas = ref<{ id: number; text: string; sign: 'up' | 'down' }[]>([])
/** Full declare impact when bid is set / raised */
const declareBurst = ref<{
  key: number
  value: number
  delta: number | null
  intensity: RaiseIntensity
  tier: RaiseTier
  doubleRaise: boolean
  raiseLabel: string | null
} | null>(null)
/** Short RALLY flash on each consecutive bid ≥ 2 */
const rallyFlash = ref<{ key: number; n: number } | null>(null)
let deltaSeq = 0
let burstSeq = 0
let rallySeq = 0
let burstTimer: ReturnType<typeof setTimeout> | null = null
let rallyTimer: ReturnType<typeof setTimeout> | null = null
let prevBid: number | null | undefined = undefined

const heat = computed((): HeatLevel => props.heat ?? 'none')
const heatLabel = computed(() => heatStageLabel(heat.value))
const heatRank = computed(() => {
  switch (heat.value) {
    case 'warm':
      return 1
    case 'heating':
      return 2
    case 'danger':
      return 3
    case 'wild':
      return 4
    default:
      return 0
  }
})
const showRallyBadge = computed(
  () => shouldShowRally(props.bidCount ?? 0) && (props.bidCount ?? 0) >= 2,
)

watch(
  () => props.currentBid,
  (next) => {
    // Skip first paint / null→null
    if (prevBid === undefined) {
      prevBid = next
      return
    }
    if (next === prevBid) return

    const from = prevBid
    prevBid = next

    // Pop animation restart
    popKey.value += 1
    if (from == null && next != null) {
      popClass.value = 'bid-num--slam'
      fireDeclareBurst(next, classifyRaise(null, next))
    } else if (next == null) {
      popClass.value = 'bid-num--fade'
    } else if (from != null && next > from) {
      const raise = classifyRaise(from, next)
      const intensity = raiseIntensityFromTier(raise)
      popClass.value =
        raise.tier === 'wild' || raise.tier === 'big'
          ? 'bid-num--up bid-num--hard'
          : raise.tier === 'nice'
            ? 'bid-num--up bid-num--hard'
            : intensity === 'soft'
              ? 'bid-num--up bid-num--soft'
              : 'bid-num--up'
      spawnDelta(`+${next - from}`, 'up')
      fireDeclareBurst(next, raise)
      maybeFlashRally()
    } else if (from != null && next < from) {
      popClass.value = 'bid-num--down'
      spawnDelta(`${next - from}`, 'down')
    } else {
      popClass.value = 'bid-num--slam'
    }
  },
)

// Sync rally when bidCount jumps (reconnect / multi-hop) without bid value change
watch(
  () => props.bidCount,
  (n, prev) => {
    if (prev == null) return
    if (typeof n !== 'number' || n < 2) return
    if (n > prev) maybeFlashRally()
  },
)

function fireDeclareBurst(value: number, raise: RaiseClassification) {
  if (burstTimer) clearTimeout(burstTimer)
  const intensity = raiseIntensityFromTier(raise)
  declareBurst.value = {
    key: ++burstSeq,
    value,
    delta: raise.delta,
    intensity,
    tier: raise.tier,
    doubleRaise: raise.doubleRaise,
    raiseLabel: raiseTierLabel(raise),
  }
  // D2: land SFX — public bid only; pitch from HEAT + RAISE (no private info)
  const pitch = pitchForBidLand({
    heat: heat.value,
    tier: raise.tier,
  })
  const gain =
    raise.tier === 'wild' ? 1 : raise.tier === 'big' ? 0.92 : raise.tier === 'nice' ? 0.85 : 0.72
  if (raise.tier === 'wild') {
    playSfx('bid_wild', { pitch: Math.min(1.35, pitch), gain: 1 })
  } else {
    playSfx('bid_land', { pitch, gain })
  }
  // D4: haptic only on WILD CALL (limited wiring; not every bid land)
  if (raise.tier === 'wild') {
    playHaptic('wild_call')
  }

  // Phase V2: physical spark explosion at medallion orb + camera zoom punch / WILD hitstop
  const rect = orbRef.value?.getBoundingClientRect()
  const cx = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.5
  const cy = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.44
  const isWild = raise.tier === 'wild'
  const isBig = raise.tier === 'big' || raise.doubleRaise
  const isNiceOrOpen = raise.tier === 'nice' || intensity === 'open'

  emitParticleBurst({
    x: cx,
    y: cy,
    count: isWild ? 82 : isBig ? 54 : isNiceOrOpen ? 36 : 24,
    palette: isWild ? 'wild' : raise.doubleRaise ? 'cyan' : 'gold',
    speed: isWild ? 12.5 : isBig ? 9.5 : 7.2,
    gravity: 0.22,
  })

  if (isWild) {
    emitCameraImpact({
      intensity: 'smash',
      flash: 'crimson',
      hitstopMs: 65,
    })
  } else if (isBig || isNiceOrOpen) {
    emitCameraImpact({
      intensity: 'punch',
      flash: raise.doubleRaise ? 'cyan' : 'gold',
    })
  } else {
    emitCameraImpact({ intensity: 'punch' })
  }

  const hold =
    raise.tier === 'wild'
      ? 1300
      : raise.tier === 'big'
        ? 1200
        : raise.tier === 'nice'
          ? 1100
          : intensity === 'soft'
            ? 700
            : 1050
  burstTimer = setTimeout(() => {
    declareBurst.value = null
    burstTimer = null
  }, hold)
}

function maybeFlashRally() {
  const n = props.bidCount ?? 0
  if (!shouldShowRally(n)) return
  if (rallyTimer) clearTimeout(rallyTimer)
  rallyFlash.value = { key: ++rallySeq, n }
  rallyTimer = setTimeout(() => {
    rallyFlash.value = null
    rallyTimer = null
  }, 900)
}

function spawnDelta(text: string, sign: 'up' | 'down') {
  const id = ++deltaSeq
  floatDeltas.value = [...floatDeltas.value.slice(-3), { id, text, sign }]
  window.setTimeout(() => {
    floatDeltas.value = floatDeltas.value.filter((d) => d.id !== id)
  }, 900)
}

const hasBid = computed(() => props.currentBid != null)

const display = computed(() =>
  props.currentBid == null ? '—' : String(props.currentBid),
)

/**
 * Fixed type scale — never changes during declare burst.
 * compact: mobile + short desktop (FHD); keep sm: from ballooning on wide short screens.
 */
const numSizeClass = computed(() =>
  props.compact
    ? 'text-[2.85rem] sm:text-[3rem] lg:text-[2.75rem]'
    : 'text-[3.5rem] sm:text-[4rem] xl:text-[4.5rem]',
)

/** Natural Japanese status under the bid number */
const turnsHintText = computed(() => {
  if (props.turnsUntilSelf == null) return null
  if (props.turnsUntilSelf === 0) return 'あなたの手番です'
  if (props.turnsUntilSelf === 1) return '次はあなたの手番です'
  return `あと${props.turnsUntilSelf}人であなたの手番です`
})

const sparkleDensity = computed(() => {
  const b = declareBurst.value
  if (!b) return 'md' as const
  if (b.tier === 'wild' || b.tier === 'big' || b.intensity === 'open') return 'lg' as const
  return 'md' as const
})
</script>

<template>
  <!--
    Outer wrapper allows 「宣言！+N」to sit outside the visual frame.
    Parent panels should use overflow-visible.
  -->
  <div
    class="relative flex flex-col items-center text-center"
    :class="heat !== 'none' ? `bid-heat bid-heat--${heat}` : ''"
  >
    <!-- HEAT pip meter + stage label (persistent while elevated) -->
    <div
      v-if="heatLabel"
      class="bid-heat-chip bid-heat-meter pointer-events-none mb-1"
      :class="[
        compact ? 'text-[9px]' : 'text-[10px] sm:text-[11px]',
        `bid-heat-chip--${heat}`,
      ]"
      role="status"
      :aria-label="`卓の盛り上がり ${heatLabel}`"
    >
      <span class="bid-heat-pips" aria-hidden="true">
        <span
          v-for="idx in 4"
          :key="idx"
          class="bid-heat-pip"
          :class="idx <= heatRank ? `bid-heat-pip--on-${heat}` : ''"
        />
      </span>
      <span class="bid-heat-meter__label">{{ heatLabel }}</span>
    </div>

    <!-- Frame content only: turn (optional) + core medallion + turns hint -->
    <div class="relative flex w-full flex-col items-center">
      <!-- SP / compact: whose turn above the bid (name only — seats already mark turn) -->
      <div
        v-if="turnCaption"
        class="mb-1.5 flex max-w-full items-center justify-center gap-1.5 rounded-full border px-2.5 py-0.5"
        :class="[
          compact ? 'text-[11px]' : 'text-xs',
          isSelfTurn
            ? 'border-gold-300/70 bg-gold-400/20 font-bold text-gold-50 shadow-[0_0_14px_rgba(255,209,92,0.4)]'
            : 'border-gold-400/25 bg-night-900/85 font-semibold text-sand',
        ]"
        role="status"
        :aria-label="isSelfTurn ? 'あなたの手番' : `${turnCaption}の手番`"
      >
        <span
          class="inline-flex h-1.5 w-1.5 shrink-0 rounded-full"
          :class="isSelfTurn ? 'animate-pulse bg-gold-300' : 'bg-gold-400/60'"
          aria-hidden="true"
        />
        <span class="min-w-0 truncate">{{ turnCaption }}</span>
      </div>

      <!-- Luxury forged casino core medallion with HEAT blazing aura -->
      <div
        ref="orbRef"
        class="bid-core-orb"
        :class="[
          compact ? 'bid-core-orb--compact' : '',
          heat !== 'none' ? `bid-core-orb--heat-${heat}` : '',
          declareBurst ? 'bid-core-orb--slam' : '',
        ]"
      >
        <!-- Flame aura behind core at danger / wild HEAT -->
        <div class="bid-core-fire" aria-hidden="true" />

        <p
          class="bid-core-eyebrow relative z-[2] font-bold tracking-[0.2em]"
          :class="compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'"
        >
          現在の宣言
        </p>

        <!-- Fixed stage: min size so transform FX don't reflow the table -->
        <div
          class="relative mt-0.5 flex items-center justify-center"
          :class="
            compact
              ? 'min-h-[3rem] min-w-[4.5rem]'
              : 'min-h-[4rem] min-w-[6rem] sm:min-h-[4.5rem]'
          "
        >
          <!-- Soft glow ring on pop (absolute — no layout) -->
          <div
            v-if="popClass"
            :key="`glow-${popKey}`"
            class="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            :class="[
              compact ? 'h-20 w-20' : 'h-28 w-28 sm:h-36 sm:w-36',
              popClass.includes('down') ? 'bid-glow--down' : 'bid-glow--up',
              heat !== 'none' ? `bid-glow--heat-${heat}` : '',
            ]"
            aria-hidden="true"
          />

          <!-- Declare impact overlays (absolute only) -->
          <template v-if="declareBurst">
            <div
              :key="`ripple-a-${declareBurst.key}`"
              class="bid-declare-ripple pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              :class="[
                compact ? 'h-32 w-32' : 'h-44 w-44 sm:h-52 sm:w-52',
                `bid-declare-ripple--${declareBurst.intensity}`,
                `bid-declare-ripple--tier-${declareBurst.tier}`,
                declareBurst.doubleRaise ? 'bid-declare-ripple--double' : '',
              ]"
              aria-hidden="true"
            />
            <div
              v-if="declareBurst.intensity !== 'soft'"
              :key="`ripple-b-${declareBurst.key}`"
              class="bid-declare-ripple bid-declare-ripple--delay pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              :class="[
                compact ? 'h-32 w-32' : 'h-44 w-44 sm:h-52 sm:w-52',
                `bid-declare-ripple--${declareBurst.intensity}`,
                `bid-declare-ripple--tier-${declareBurst.tier}`,
              ]"
              aria-hidden="true"
            />
            <!-- Double-raise extra ring -->
            <div
              v-if="declareBurst.doubleRaise"
              :key="`ripple-dbl-${declareBurst.key}`"
              class="bid-declare-ripple bid-declare-ripple--double-ring pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              :class="compact ? 'h-36 w-36' : 'h-48 w-48 sm:h-56 sm:w-56'"
              aria-hidden="true"
            />
            <div
              v-if="declareBurst.intensity !== 'soft'"
              class="pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 sm:h-32 sm:w-32"
              aria-hidden="true"
            >
              <FxSparkleBurst :density="sparkleDensity" palette="gold" />
            </div>
            <!-- Echo: same type size as number; grows via CSS scale only -->
            <span
              :key="`echo-${declareBurst.key}`"
              class="bid-declare-echo pointer-events-none absolute left-1/2 top-1/2 font-num font-black tabular-nums text-gold-200"
              :class="[
                numSizeClass,
                declareBurst.intensity === 'hard' ||
                declareBurst.intensity === 'open' ||
                declareBurst.tier === 'nice'
                  ? 'bid-declare-echo--hard'
                  : '',
                declareBurst.tier === 'wild' ? 'bid-declare-echo--wild' : '',
              ]"
              aria-hidden="true"
            >
              {{ declareBurst.value }}
            </span>
          </template>

          <!-- Stable number (fixed font size; pop via transform classes) -->
          <p
            :key="popKey"
            class="bid-num relative z-[2] font-num font-black leading-none tabular-nums"
            :class="[
              numSizeClass,
              popClass,
              declareBurst ? 'bid-num--declare' : '',
              heat === 'wild' ? 'bid-num--heat-wild' : '',
              hasBid ? 'bid-num--metallic' : 'text-gold-200/40',
            ]"
            :aria-label="hasBid ? `現在の宣言 ${display}` : 'まだ宣言されていません'"
          >
            {{ display }}
          </p>

          <!-- Floating deltas (absolute, inside frame) -->
          <span
            v-for="d in floatDeltas"
            :key="d.id"
            class="bid-delta pointer-events-none absolute left-1/2 top-0 z-[3] font-num font-black tabular-nums"
            :class="[
              compact ? 'text-base' : 'text-lg sm:text-xl',
              d.sign === 'up' ? 'bid-delta--up' : 'bid-delta--down',
            ]"
            aria-hidden="true"
          >
            {{ d.text }}
          </span>
        </div>

        <!-- Empty bid: avoid hollow dash-only feel -->
        <p
          v-if="!hasBid"
          class="relative z-[2] mt-0.5 text-sand-dim/85"
          :class="compact ? 'text-[10px]' : 'text-[11px]'"
        >
          未宣言
        </p>
      </div>

      <!-- Turns hint stays below medallion (stable height only when shown) -->
      <div
        v-if="showTurnsHint && turnsHintText"
        class="relative mt-1.5 flex min-h-[1.45rem] items-center justify-center sm:mt-2 sm:min-h-[1.65rem]"
      >
        <p
          class="rounded-full border px-3 py-0.5 shadow-sm"
          :class="[
            compact ? 'text-[11px]' : 'text-xs sm:text-sm',
            turnsUntilSelf === 0
              ? 'border-gold-300/60 bg-gold-400/20 font-semibold text-gold-50 shadow-[0_0_14px_rgba(255,209,92,0.3)]'
              : 'border-gold-400/25 bg-night-950/75 text-sand-dim',
          ]"
        >
          {{ turnsHintText }}
        </p>
      </div>
    </div>

    <!--
      「宣言！」/ NICE·BIG·WILD / RALLY — outside the frame, below the block.
      Does not affect frame size; parent needs overflow-visible.
    -->
    <div
      v-if="declareBurst || rallyFlash || showRallyBadge"
      class="pointer-events-none absolute left-1/2 top-full z-20 flex -translate-x-1/2 flex-col items-center gap-1"
      :class="compact ? 'mt-1.5' : 'mt-2'"
    >
      <div
        v-if="declareBurst"
        :key="`badge-${declareBurst.key}`"
        class="bid-declare-badge flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-gold-400/55 bg-night-950/95 px-4 py-1.5 shadow-[0_0_28px_rgba(201,168,76,0.45)] backdrop-blur-sm sm:px-5 sm:py-2"
        :class="[
          compact ? 'text-xs' : 'text-sm sm:text-base',
          declareBurst.tier === 'wild'
            ? 'bid-declare-badge--wild'
            : declareBurst.tier === 'big'
              ? 'bid-declare-badge--big'
              : declareBurst.tier === 'nice'
                ? 'bid-declare-badge--nice'
                : '',
          declareBurst.doubleRaise ? 'bid-declare-badge--double' : '',
        ]"
        role="status"
      >
        <template v-if="declareBurst.raiseLabel">
          <span class="font-bold tracking-[0.12em] text-gold-50">
            {{ declareBurst.raiseLabel }}
          </span>
        </template>
        <template v-else>
          <span class="font-bold tracking-[0.16em] text-gold-50">宣言！</span>
          <span
            v-if="declareBurst.delta != null && declareBurst.delta > 0"
            class="font-display text-lg font-bold tabular-nums text-gold-100 sm:text-xl"
          >
            +{{ declareBurst.delta }}
          </span>
          <span
            v-else
            class="font-display text-lg font-bold tabular-nums text-gold-100 sm:text-xl"
          >
            {{ declareBurst.value }}
          </span>
        </template>
      </div>

      <!-- RALLY flash (2nd+ consecutive bid) -->
      <div
        v-if="rallyFlash || showRallyBadge"
        :key="rallyFlash ? `rally-${rallyFlash.key}` : 'rally-steady'"
        class="bid-rally-badge"
        :class="[
          compact ? 'text-[10px]' : 'text-xs',
          rallyFlash ? 'bid-rally-badge--flash' : 'bid-rally-badge--steady',
          heat === 'danger' || heat === 'wild' ? 'bid-rally-badge--hot' : '',
        ]"
        role="status"
        :aria-label="`連続宣言 ${rallyFlash?.n ?? bidCount} 回`"
      >
        連続 ×{{ rallyFlash?.n ?? bidCount }}
      </div>
    </div>
  </div>
</template>
