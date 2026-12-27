<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { PlayerSeat as PlayerSeatType } from '@/types/game'
import type { ExtraFxState } from '@/composables/useGameSession'
import PlayerSeat from './PlayerSeat.vue'
import RallyTrail from './RallyTrail.vue'

const props = withDefaults(
  defineProps<{
    players: PlayerSeatType[]
    /** Last bidder → next turn light trail (D1 RALLY) */
    lastBidderId?: string | null
    currentTurnPlayerId?: string | null
    /** Replay trail when this changes (e.g. bidCount) */
    trailKey?: number | string | null
    /** Active special-skill FX for spatial board visuals (Phase V2) */
    extraFx?: ExtraFxState
  }>(),
  {
    lastBidderId: null,
    currentTurnPlayerId: null,
    trailKey: null,
    extraFx: null,
  },
)

/**
 * Place seats on an ellipse. Seat 1 is top-center-ish, going clockwise.
 *
 * Radii leave margin for seat chrome (avatar + chip + card + bid), so seats
 * are not clipped by the stage edge — especially on FHD (short stage height).
 * CSS --seat-density further scales seats when the stage is short.
 */
const seatPositions = computed(() => {
  const n = props.players.length
  // Ellipse: keep seats clear of center bid; vertical radius is tighter so
  // top/bottom seats stay inside short stages (1080p with bid dock).
  const rx = n <= 4 ? 38 : n <= 6 ? 40 : n <= 8 ? 41 : 42
  const ry = n <= 4 ? 34 : n <= 6 ? 35.5 : n <= 8 ? 36.5 : 37.5
  const scale = n <= 4 ? 1.04 : n <= 6 ? 0.92 : n <= 8 ? 0.8 : 0.7

  return props.players.map((player, i) => {
    // Start at top (-90°), go clockwise
    const angleDeg = -90 + (360 / n) * i
    const rad = (angleDeg * Math.PI) / 180
    const x = 50 + rx * Math.cos(rad)
    const y = 50 + ry * Math.sin(rad)
    return { player, x, y, scale }
  })
})

/** Active turn seat for spotlight cone tracking. */
const activeTurnSeat = computed(
  () =>
    seatPositions.value.find(
      (s) => s.player.isCurrentTurn && s.player.lives > 0,
    ) ?? null,
)

/**
 * Continuous shortest-arc angle (deg) from center (50, 50) to active seat.
 * Board aspect ratio is 5:4, so dx/dy are weighted by 5 and 4.
 * Beam extends along +Y, so we subtract 90° from atan2(dy, dx).
 */
const spotlightDeg = ref<number>(0)
let hasSpotlightAngle = false

watch(
  activeTurnSeat,
  (seat) => {
    if (!seat) return
    const dx = (seat.x - 50) * 5
    const dy = (seat.y - 50) * 4
    const raw = (Math.atan2(dy, dx) * 180) / Math.PI - 90
    if (!hasSpotlightAngle) {
      spotlightDeg.value = raw
      hasSpotlightAngle = true
      return
    }
    const prev = spotlightDeg.value
    const diff = ((((raw - prev) % 360) + 540) % 360) - 180
    spotlightDeg.value = prev + diff
  },
  { immediate: true },
)
/**
 * Phase V2: Spatial shot / draw1 targeting beam on the 5:4 board.
 * Coordinates map directly onto SVG viewBox="0 0 100 80" (x% → 0..100, y% → 0..80).
 */
const targetBeam = computed(() => {
  const fx = props.extraFx
  if (!fx || (fx.kind !== 'shot' && fx.kind !== 'draw1')) return null

  const targetSeat =
    (fx.targetName
      ? seatPositions.value.find((s) => s.player.name === fx.targetName)
      : null) ??
    (fx.kind === 'shot' ? activeTurnSeat.value : null)
  if (!targetSeat) return null

  const actorSeat =
    (fx.actorName
      ? seatPositions.value.find(
          (s) =>
            s.player.name === fx.actorName ||
            (fx.actorName === 'あなた' && s.player.isSelf),
        )
      : null) ?? null

  const x1 = actorSeat ? actorSeat.x : 50
  const y1 = actorSeat ? actorSeat.y * 0.8 : 40
  const x2 = targetSeat.x
  const y2 = targetSeat.y * 0.8
  return {
    key: fx.key,
    kind: fx.kind,
    x1,
    y1,
    x2,
    y2,
  }
})
</script>

<template>
  <!--
    Outer stage is a size container; board shrinks to fit both axes
    (see .player-circle-stage in main.css). Seats sit inside the board.
    --seat-base-scale is player-count scale; CSS container queries multiply
    --seat-density so FHD / short stages do not overflow the felt.
  -->
  <div class="player-circle-stage">
    <div class="player-circle-stage__board">
      <!-- Turn spotlight beam rotating from table center toward active turn seat -->
      <div
        v-if="activeTurnSeat"
        class="turn-spotlight pointer-events-none"
        :class="activeTurnSeat.player.isSelf ? 'turn-spotlight--self' : ''"
        :style="{ '--spot-deg': `${spotlightDeg}deg` }"
        aria-hidden="true"
      />

      <!-- Phase V2: Spatial board FX for Reverse / Shot / Draw1 / Double -->
      <div
        v-if="extraFx?.kind === 'reverse'"
        :key="`rev-${extraFx.key}`"
        class="board-reverse-ring pointer-events-none"
        aria-hidden="true"
      />
      <div
        v-if="extraFx?.kind === 'life_double'"
        :key="`dbl-${extraFx.key}`"
        class="board-double-surge pointer-events-none"
        aria-hidden="true"
      />
      <svg
        v-if="targetBeam"
        :key="`beam-${targetBeam.key}`"
        class="board-shot-svg pointer-events-none"
        :class="targetBeam.kind === 'draw1' ? 'board-shot-svg--violet' : ''"
        viewBox="0 0 100 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line
          class="board-shot-line"
          :x1="targetBeam.x1"
          :y1="targetBeam.y1"
          :x2="targetBeam.x2"
          :y2="targetBeam.y2"
        />
        <circle
          class="board-shot-reticle"
          :cx="targetBeam.x2"
          :cy="targetBeam.y2"
          r="5.5"
        />
        <circle
          class="board-shot-dot"
          :cx="targetBeam.x2"
          :cy="targetBeam.y2"
          r="1.4"
        />
      </svg>

      <RallyTrail
        :players="players"
        :from-id="lastBidderId"
        :to-id="currentTurnPlayerId"
        :flash-key="trailKey"
      />
      <div
        v-for="{ player, x, y, scale } in seatPositions"
        :key="player.id"
        class="player-circle-stage__seat absolute z-10"
        :style="{
          left: `${x}%`,
          top: `${y}%`,
          '--seat-base-scale': String(scale),
        }"
      >
        <PlayerSeat :player="player" />
      </div>
    </div>
  </div>
</template>
