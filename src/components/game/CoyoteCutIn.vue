<script setup lang="ts">
/**
 * Full-screen "COYOTE!" showdown cut-in (Phase V3).
 * Brief hitstop flash → 3-claw SVG slash + spark explosion →
 * Challenger vs Bidder dramatic slow-zoom hold (~2.45s, tap to skip).
 */
import { onMounted, onUnmounted, ref } from 'vue'
import PlayerAvatar from '@/components/game/PlayerAvatar.vue'
import { emitCameraImpact, emitParticleBurst } from '@/utils/fxBus'

const props = withDefaults(
  defineProps<{
    challengerName: string
    challengerAvatar: string
    challengerAvatarSrc?: string | null
    bidderName?: string
    bidderAvatar?: string | null
    bidderAvatarSrc?: string | null
    bidValue?: number | null
    /** Auto-dismiss after this many ms (default ~2.45s) */
    durationMs?: number
  }>(),
  {
    bidderName: '',
    bidderAvatar: null,
    bidderAvatarSrc: null,
    bidValue: null,
    durationMs: 2450,
  },
)

const emit = defineEmits<{
  done: []
  skip: []
}>()

const phase = ref<'in' | 'out'>('in')
let dismissTimer: ReturnType<typeof setTimeout> | null = null
let outTimer: ReturnType<typeof setTimeout> | null = null
let sparkTimer: ReturnType<typeof setTimeout> | null = null

function finish() {
  emit('done')
}

function clearTimers() {
  if (dismissTimer) {
    clearTimeout(dismissTimer)
    dismissTimer = null
  }
  if (outTimer) {
    clearTimeout(outTimer)
    outTimer = null
  }
  if (sparkTimer) {
    clearTimeout(sparkTimer)
    sparkTimer = null
  }
}

function beginOut() {
  if (phase.value === 'out') return
  phase.value = 'out'
  if (dismissTimer) {
    clearTimeout(dismissTimer)
    dismissTimer = null
  }
  outTimer = setTimeout(finish, 300)
}

function onSkip() {
  emit('skip')
  beginOut()
}

onMounted(() => {
  // Phase V3: instant hitstop flash + heavy camera smash + 3-claw spark burst
  emitCameraImpact({
    intensity: 'smash',
    flash: 'crimson',
    hitstopMs: 80,
  })
  sparkTimer = setTimeout(() => {
    emitParticleBurst({
      count: 78,
      palette: 'wild',
      speed: 13.5,
      gravity: 0.2,
    })
    sparkTimer = null
  }, 150)

  const hold = Math.max(900, props.durationMs - 300)
  dismissTimer = setTimeout(beginOut, hold)
})

onUnmounted(() => {
  clearTimers()
})
</script>

<template>
  <div
    class="coyote-cutin"
    :class="phase === 'out' ? 'coyote-cutin--out' : 'coyote-cutin--in'"
    role="dialog"
    aria-modal="true"
    aria-label="コヨーテ！"
    @click="onSkip"
  >
    <!-- Flash & radial speedlines -->
    <div class="coyote-cutin__flash" aria-hidden="true" />
    <div class="coyote-cutin__vignette" aria-hidden="true" />
    <div class="coyote-cutin__speedlines" aria-hidden="true" />

    <!-- 3-claw SVG slash across screen -->
    <svg
      class="coyote-claw-svg"
      viewBox="0 0 1200 720"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        class="coyote-claw-path coyote-claw-path--1"
        d="M -60 580 Q 480 260 1260 50"
      />
      <path
        class="coyote-claw-path coyote-claw-path--2"
        d="M -40 650 Q 540 330 1280 120"
      />
      <path
        class="coyote-claw-path coyote-claw-path--3"
        d="M 10 710 Q 610 400 1290 195"
      />
    </svg>

    <!-- Diagonal crimson-gold showdown band with slow-zoom hold -->
    <div class="coyote-vs-band">
      <div class="coyote-vs-band__inner">
        <!-- Challenger -->
        <div class="coyote-vs-fighter coyote-vs-fighter--challenger">
          <div class="coyote-vs-fighter__ring" aria-hidden="true" />
          <PlayerAvatar
            :avatar="challengerAvatar"
            :avatar-src="challengerAvatarSrc"
            :name="challengerName"
            size="lg"
            hide-name
            highlighted
          />
          <span class="coyote-vs-fighter__role font-num">CHALLENGER</span>
          <span class="coyote-vs-fighter__name">{{ challengerName }}</span>
        </div>

        <!-- Center COYOTE! kinetic title -->
        <div class="coyote-vs-center">
          <p class="coyote-cutin__eyebrow font-num">WILD SHOWDOWN</p>
          <h2 class="coyote-cutin__title">
            <span class="coyote-cutin__title-jp">コヨーテ！</span>
            <span class="coyote-cutin__title-en font-num" aria-hidden="true"
              >COYOTE!</span
            >
          </h2>
          <p class="coyote-cutin__who">
            <template v-if="bidderName && bidValue != null">
              <span class="text-gold-100/90">宣言</span>
              <span class="coyote-cutin__bid font-num">{{ bidValue }}</span>
              <span class="text-gold-100/90">に勝負！</span>
            </template>
            <template v-else>
              <span class="text-gold-100/90">全カード公開へ！</span>
            </template>
          </p>
        </div>

        <!-- Bidder (shown when bidder info exists) -->
        <div
          v-if="bidderName && (bidderAvatar || bidderAvatarSrc)"
          class="coyote-vs-fighter coyote-vs-fighter--bidder"
        >
          <PlayerAvatar
            :avatar="bidderAvatar ?? '🐺'"
            :avatar-src="bidderAvatarSrc"
            :name="bidderName"
            size="lg"
            hide-name
          />
          <span class="coyote-vs-fighter__role font-num">BIDDER</span>
          <span class="coyote-vs-fighter__name">{{ bidderName }}</span>
        </div>
      </div>
    </div>

    <p class="coyote-cutin__hint">タップでスキップ</p>

    <!-- Impact corners -->
    <div
      class="coyote-cutin__corner coyote-cutin__corner--tl"
      aria-hidden="true"
    />
    <div
      class="coyote-cutin__corner coyote-cutin__corner--br"
      aria-hidden="true"
    />
  </div>
</template>
