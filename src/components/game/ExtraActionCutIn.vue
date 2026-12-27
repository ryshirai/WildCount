<script setup lang="ts">
/**
 * Short impact banner for extra actions (特殊能力 / セイム / チェンジ).
 * Lighter than CoyoteCutIn — ~1.4s hold then fade.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { emitCameraImpact, emitParticleBurst } from '@/utils/fxBus'

export type ExtraFxKind =
  | 'reverse'
  | 'shot'
  | 'draw1'
  | 'life_double'
  | 'same'
  | 'change'

const props = withDefaults(
  defineProps<{
    kind: ExtraFxKind
    /** Actor display name */
    actorName?: string
    /** Target name (shot / draw1) */
    targetName?: string
    /** Bid value when relevant */
    bidValue?: number | null
    durationMs?: number
  }>(),
  {
    actorName: '',
    targetName: '',
    bidValue: null,
    durationMs: 1600,
  },
)

const emit = defineEmits<{
  done: []
}>()

const phase = ref<'in' | 'out'>('in')
let dismissTimer: ReturnType<typeof setTimeout> | null = null
let outTimer: ReturnType<typeof setTimeout> | null = null

const meta = computed(() => {
  switch (props.kind) {
    case 'reverse':
      return {
        emoji: '🔄',
        eyebrow: 'TURN REVERSAL',
        title: 'リバース！',
        line: '手番が逆回りになった',
        tone: 'cyan' as const,
      }
    case 'shot':
      return {
        emoji: '🎯',
        eyebrow: 'TARGET LOCK',
        title: 'ショット！',
        line: props.targetName
          ? `次は ${props.targetName} の番`
          : '次の手番を指名した',
        tone: 'gold' as const,
      }
    case 'draw1':
      return {
        emoji: '🃏',
        eyebrow: 'EXTRA DRAW',
        title: 'ドロー！',
        line: props.targetName
          ? `${props.targetName} に札が1枚増えた`
          : '誰かに札が1枚増えた',
        tone: 'violet' as const,
      }
    case 'life_double':
      return {
        emoji: '⚡',
        eyebrow: 'HIGH STAKES SKILL',
        title: 'ダブル！',
        line: '次のコヨーテはライフ −2',
        tone: 'red' as const,
      }
    case 'same':
      return {
        emoji: '✋',
        eyebrow: 'SAME CALL',
        title: 'セイム！',
        line:
          props.bidValue != null
            ? `宣言 ${props.bidValue} のままパス`
            : '宣言そのままでパス',
        tone: 'sand' as const,
      }
    case 'change':
      return {
        emoji: '🔀',
        eyebrow: 'REBID SHIFT',
        title: 'チェンジ！',
        line: '直前の宣言を付け直し！',
        tone: 'amber' as const,
      }
    default:
      return {
        emoji: '✨',
        eyebrow: 'SPECIAL SKILL',
        title: 'アクション！',
        line: '',
        tone: 'gold' as const,
      }
  }
})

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
}

function beginOut() {
  if (phase.value === 'out') return
  phase.value = 'out'
  if (dismissTimer) {
    clearTimeout(dismissTimer)
    dismissTimer = null
  }
  outTimer = setTimeout(finish, 280)
}

onMounted(() => {
  // Phase V2: trigger camera impact + physical spark burst per skill kind
  switch (props.kind) {
    case 'life_double':
      emitCameraImpact({ intensity: 'smash', flash: 'cyan', hitstopMs: 60 })
      emitParticleBurst({ count: 72, palette: 'cyan', speed: 12.2 })
      break
    case 'reverse':
      emitCameraImpact({ intensity: 'punch', flash: 'cyan' })
      emitParticleBurst({ count: 52, palette: 'cyan', speed: 9.5 })
      break
    case 'shot':
      emitCameraImpact({ intensity: 'punch', flash: 'gold' })
      emitParticleBurst({ count: 48, palette: 'gold', speed: 9.5 })
      break
    case 'draw1':
      emitCameraImpact({ intensity: 'punch', flash: 'violet' })
      emitParticleBurst({ count: 48, palette: 'violet', speed: 9.2 })
      break
    default:
      emitCameraImpact({ intensity: 'punch', flash: 'gold' })
      emitParticleBurst({ count: 32, palette: 'gold', speed: 7.8 })
      break
  }

  const hold = Math.max(600, props.durationMs - 280)
  dismissTimer = setTimeout(beginOut, hold)
})

onUnmounted(() => {
  clearTimers()
})
</script>

<template>
  <div
    class="extra-fx"
    :class="[
      phase === 'out' ? 'extra-fx--out' : 'extra-fx--in',
      `extra-fx--${meta.tone}`,
    ]"
    role="status"
    aria-live="polite"
    @click="beginOut"
  >
    <div class="extra-fx__scrim" aria-hidden="true" />
    <div class="extra-fx__slash" aria-hidden="true" />

    <!-- Phase V2: Skill-specific high-impact SVG overlay FX -->
    <!-- Lightning bolts for ダブル (life_double) -->
    <svg
      v-if="kind === 'life_double'"
      class="extra-fx__svg extra-fx__svg--lightning"
      viewBox="0 0 1000 600"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        class="extra-fx__bolt extra-fx__bolt--main"
        points="520,0 475,145 545,235 480,380 515,600"
      />
      <polyline
        class="extra-fx__bolt extra-fx__bolt--branch"
        points="475,145 395,245 430,305"
      />
      <polyline
        class="extra-fx__bolt extra-fx__bolt--branch"
        points="545,235 630,315 595,385"
      />
    </svg>

    <!-- Counter-rotating energy ring for リバース (reverse) -->
    <svg
      v-else-if="kind === 'reverse'"
      class="extra-fx__svg extra-fx__svg--reverse"
      viewBox="0 0 320 320"
      aria-hidden="true"
    >
      <circle
        class="extra-fx__rev-ring extra-fx__rev-ring--outer"
        cx="160"
        cy="160"
        r="128"
      />
      <circle
        class="extra-fx__rev-ring extra-fx__rev-ring--inner"
        cx="160"
        cy="160"
        r="96"
      />
      <path
        class="extra-fx__rev-arc"
        d="M 258 124 A 104 104 0 0 0 62 124"
      />
      <polygon class="extra-fx__rev-head" points="54,132 76,120 62,104" />
      <path
        class="extra-fx__rev-arc"
        d="M 62 196 A 104 104 0 0 0 258 196"
      />
      <polygon class="extra-fx__rev-head" points="266,188 244,200 258,216" />
    </svg>

    <!-- Target lock-on reticle for ショット (shot) -->
    <svg
      v-else-if="kind === 'shot'"
      class="extra-fx__svg extra-fx__svg--shot"
      viewBox="0 0 320 320"
      aria-hidden="true"
    >
      <circle class="extra-fx__reticle-outer" cx="160" cy="160" r="118" />
      <circle class="extra-fx__reticle-inner" cx="160" cy="160" r="64" />
      <line class="extra-fx__reticle-line" x1="160" y1="18" x2="160" y2="86" />
      <line class="extra-fx__reticle-line" x1="160" y1="234" x2="160" y2="302" />
      <line class="extra-fx__reticle-line" x1="18" y1="160" x2="86" y2="160" />
      <line class="extra-fx__reticle-line" x1="234" y1="160" x2="302" y2="160" />
    </svg>

    <!-- Arcane pulse ring for ドロー (draw1) -->
    <svg
      v-else-if="kind === 'draw1'"
      class="extra-fx__svg extra-fx__svg--draw1"
      viewBox="0 0 320 320"
      aria-hidden="true"
    >
      <rect
        class="extra-fx__draw-card"
        x="114"
        y="86"
        width="92"
        height="148"
        rx="14"
      />
      <circle class="extra-fx__draw-ring" cx="160" cy="160" r="122" />
    </svg>

    <div class="extra-fx__card">
      <span class="extra-fx__emoji" aria-hidden="true">{{ meta.emoji }}</span>
      <div class="extra-fx__text">
        <p class="extra-fx__eyebrow font-num">{{ meta.eyebrow }}</p>
        <p v-if="actorName" class="extra-fx__actor">{{ actorName }}</p>
        <p class="extra-fx__title">{{ meta.title }}</p>
        <p v-if="meta.line" class="extra-fx__line">{{ meta.line }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.extra-fx {
  pointer-events: auto;
  position: fixed;
  inset: 0;
  z-index: 55;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.extra-fx__scrim {
  position: absolute;
  inset: 0;
  background: rgba(6, 10, 18, 0.55);
}

.extra-fx__slash {
  position: absolute;
  left: -10%;
  right: -10%;
  height: 7.5rem;
  transform: rotate(-6deg);
  opacity: 0.9;
}

.extra-fx--cyan .extra-fx__slash {
  background: linear-gradient(
    90deg,
    transparent,
    rgba(45, 212, 191, 0.35),
    rgba(45, 212, 191, 0.55),
    rgba(45, 212, 191, 0.35),
    transparent
  );
}
.extra-fx--gold .extra-fx__slash {
  background: linear-gradient(
    90deg,
    transparent,
    rgba(201, 168, 76, 0.35),
    rgba(240, 215, 140, 0.55),
    rgba(201, 168, 76, 0.35),
    transparent
  );
}
.extra-fx--violet .extra-fx__slash {
  background: linear-gradient(
    90deg,
    transparent,
    rgba(167, 139, 250, 0.35),
    rgba(196, 181, 253, 0.5),
    rgba(167, 139, 250, 0.35),
    transparent
  );
}
.extra-fx--red .extra-fx__slash {
  background: linear-gradient(
    90deg,
    transparent,
    rgba(248, 113, 113, 0.35),
    rgba(252, 165, 165, 0.5),
    rgba(248, 113, 113, 0.35),
    transparent
  );
}
.extra-fx--sand .extra-fx__slash {
  background: linear-gradient(
    90deg,
    transparent,
    rgba(214, 199, 168, 0.28),
    rgba(232, 220, 190, 0.45),
    rgba(214, 199, 168, 0.28),
    transparent
  );
}
.extra-fx--amber .extra-fx__slash {
  background: linear-gradient(
    90deg,
    transparent,
    rgba(251, 191, 36, 0.35),
    rgba(253, 224, 71, 0.5),
    rgba(251, 191, 36, 0.35),
    transparent
  );
}

.extra-fx__card {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.9rem;
  min-width: min(21rem, 88vw);
  max-width: 26rem;
  padding: 1rem 1.4rem;
  border-radius: 0.85rem;
  border-top: 3px solid rgba(255, 240, 180, 0.92);
  border-bottom: 3px solid rgba(255, 240, 180, 0.92);
  border-left: 1px solid rgba(255, 209, 92, 0.4);
  border-right: 1px solid rgba(255, 209, 92, 0.4);
  background: linear-gradient(
    145deg,
    rgba(18, 28, 48, 0.96),
    rgba(8, 12, 24, 0.98)
  );
  transform: skewX(-8deg);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.06) inset,
    0 20px 50px rgba(0, 0, 0, 0.65),
    0 0 42px rgba(255, 209, 92, 0.25);
}

.extra-fx--red .extra-fx__card {
  border-top-color: #67f8ff;
  border-bottom-color: #ff6b8b;
  background: linear-gradient(
    145deg,
    rgba(42, 10, 26, 0.96),
    rgba(10, 14, 30, 0.98)
  );
  box-shadow:
    0 20px 55px rgba(0, 0, 0, 0.72),
    0 0 48px rgba(0, 245, 255, 0.34);
}

.extra-fx--cyan .extra-fx__card {
  border-top-color: #2ee6d6;
  border-bottom-color: #2ee6d6;
  box-shadow:
    0 20px 50px rgba(0, 0, 0, 0.65),
    0 0 42px rgba(46, 230, 214, 0.35);
}

.extra-fx--violet .extra-fx__card {
  border-top-color: #c4b5fd;
  border-bottom-color: #c4b5fd;
  box-shadow:
    0 20px 50px rgba(0, 0, 0, 0.65),
    0 0 42px rgba(167, 139, 250, 0.35);
}

.extra-fx__emoji {
  flex-shrink: 0;
  font-size: 2.35rem;
  line-height: 1;
  transform: skewX(8deg);
  filter: drop-shadow(0 2px 10px rgba(0, 0, 0, 0.5));
}

.extra-fx__text {
  min-width: 0;
  flex: 1;
  transform: skewX(8deg);
}

.extra-fx__eyebrow {
  margin: 0 0 0.1rem;
  font-size: 0.625rem;
  font-weight: 900;
  letter-spacing: 0.24em;
  color: rgba(255, 232, 150, 0.92);
}

/* Skill-specific SVG overlays */
.extra-fx__svg {
  pointer-events: none;
  position: absolute;
  z-index: 1;
}

.extra-fx__svg--lightning {
  inset: 0;
  width: 100%;
  height: 100%;
}

.extra-fx__bolt {
  fill: none;
  stroke: #ffffff;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0 0 14px #00f5ff) drop-shadow(0 0 28px #2ee6d6);
  animation: extra-fx-bolt-flash 0.58s ease-out both;
}

.extra-fx__bolt--main {
  stroke-width: 11;
}

.extra-fx__bolt--branch {
  stroke-width: 5.5;
  opacity: 0.85;
  animation-delay: 0.05s;
}

.extra-fx__svg--reverse,
.extra-fx__svg--shot,
.extra-fx__svg--draw1 {
  width: min(76vmin, 26rem);
  height: min(76vmin, 26rem);
}

.extra-fx__rev-ring {
  fill: none;
  stroke-linecap: round;
  transform-origin: 160px 160px;
}

.extra-fx__rev-ring--outer {
  stroke: rgba(46, 230, 214, 0.72);
  stroke-width: 3.5;
  stroke-dasharray: 28 14;
  filter: drop-shadow(0 0 12px rgba(46, 230, 214, 0.75));
  animation: extra-fx-rev-spin-ccw 1.4s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.extra-fx__rev-ring--inner {
  stroke: rgba(255, 209, 92, 0.65);
  stroke-width: 2.5;
  stroke-dasharray: 18 12;
  animation: extra-fx-rev-spin-cw 1.4s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.extra-fx__rev-arc {
  fill: none;
  stroke: #8ffcf2;
  stroke-width: 5;
  stroke-linecap: round;
  transform-origin: 160px 160px;
  filter: drop-shadow(0 0 12px #2ee6d6);
  animation: extra-fx-rev-spin-ccw 1.2s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.extra-fx__rev-head {
  fill: #fff8d6;
  transform-origin: 160px 160px;
  animation: extra-fx-rev-spin-ccw 1.2s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.extra-fx__svg--shot {
  animation: extra-fx-reticle-lock 0.62s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.extra-fx__reticle-outer {
  fill: none;
  stroke: rgba(255, 209, 92, 0.85);
  stroke-width: 3;
  stroke-dasharray: 20 10;
  filter: drop-shadow(0 0 14px rgba(255, 209, 92, 0.75));
}

.extra-fx__reticle-inner {
  fill: none;
  stroke: rgba(255, 86, 118, 0.9);
  stroke-width: 2.5;
  filter: drop-shadow(0 0 12px rgba(255, 56, 92, 0.7));
}

.extra-fx__reticle-line {
  stroke: #fff3b8;
  stroke-width: 3;
  stroke-linecap: round;
  filter: drop-shadow(0 0 8px #ffd15c);
}

.extra-fx__draw-card {
  fill: rgba(167, 139, 250, 0.14);
  stroke: #e9d5ff;
  stroke-width: 3;
  transform-origin: 160px 160px;
  filter: drop-shadow(0 0 16px rgba(167, 139, 250, 0.8));
  animation: extra-fx-draw-card 0.72s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.extra-fx__draw-ring {
  fill: none;
  stroke: rgba(196, 181, 253, 0.75);
  stroke-width: 3;
  stroke-dasharray: 12 10;
  transform-origin: 160px 160px;
  animation: extra-fx-rev-spin-cw 1.5s linear both;
}

.extra-fx__actor {
  margin: 0 0 0.15rem;
  font-size: 0.7rem;
  letter-spacing: 0.04em;
  color: rgba(214, 199, 168, 0.85);
}

.extra-fx__title {
  margin: 0;
  font-family: var(--font-display, ui-sans-serif), system-ui, sans-serif;
  font-size: 1.55rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1.1;
  color: #f5e6b8;
  text-shadow: 0 0 18px rgba(201, 168, 76, 0.35);
}

.extra-fx--cyan .extra-fx__title {
  color: #5eead4;
  text-shadow: 0 0 18px rgba(45, 212, 191, 0.4);
}
.extra-fx--violet .extra-fx__title {
  color: #ddd6fe;
  text-shadow: 0 0 18px rgba(167, 139, 250, 0.4);
}
.extra-fx--red .extra-fx__title {
  color: #fecaca;
  text-shadow: 0 0 18px rgba(248, 113, 113, 0.4);
}
.extra-fx--amber .extra-fx__title {
  color: #fde68a;
  text-shadow: 0 0 18px rgba(251, 191, 36, 0.4);
}

.extra-fx__line {
  margin: 0.3rem 0 0;
  font-size: 0.8rem;
  line-height: 1.35;
  color: rgba(232, 220, 190, 0.9);
}

/* enter / leave */
.extra-fx--in .extra-fx__scrim {
  animation: extra-fx-scrim-in 0.28s ease-out both;
}
.extra-fx--in .extra-fx__slash {
  animation: extra-fx-slash-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.extra-fx--in .extra-fx__card {
  animation: extra-fx-card-in 0.45s 0.05s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.extra-fx--in .extra-fx__emoji {
  animation: extra-fx-emoji-pop 0.5s 0.12s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.extra-fx--out {
  pointer-events: none;
}
.extra-fx--out .extra-fx__scrim {
  animation: extra-fx-scrim-out 0.28s ease-in both;
}
.extra-fx--out .extra-fx__slash,
.extra-fx--out .extra-fx__card {
  animation: extra-fx-out 0.28s ease-in both;
}

@keyframes extra-fx-scrim-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes extra-fx-scrim-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
@keyframes extra-fx-slash-in {
  from {
    opacity: 0;
    transform: rotate(-6deg) scaleX(0.4);
  }
  to {
    opacity: 0.9;
    transform: rotate(-6deg) scaleX(1);
  }
}
@keyframes extra-fx-card-in {
  0% {
    opacity: 0;
    transform: skewX(-8deg) scale(1.85);
  }
  58% {
    opacity: 1;
    transform: skewX(-8deg) scale(0.95);
  }
  100% {
    opacity: 1;
    transform: skewX(-8deg) scale(1);
  }
}
@keyframes extra-fx-bolt-flash {
  0% {
    opacity: 0;
    stroke-width: 20;
  }
  16% {
    opacity: 1;
    stroke-width: 14;
  }
  38% {
    opacity: 0.3;
  }
  52% {
    opacity: 0.95;
  }
  100% {
    opacity: 0;
    stroke-width: 4;
  }
}
@keyframes extra-fx-rev-spin-ccw {
  0% {
    opacity: 0;
    transform: scale(1.45) rotate(160deg);
  }
  25% {
    opacity: 0.95;
  }
  100% {
    opacity: 0;
    transform: scale(0.86) rotate(-220deg);
  }
}
@keyframes extra-fx-rev-spin-cw {
  0% {
    opacity: 0;
    transform: scale(0.7) rotate(-90deg);
  }
  30% {
    opacity: 0.9;
  }
  100% {
    opacity: 0;
    transform: scale(1.18) rotate(180deg);
  }
}
@keyframes extra-fx-reticle-lock {
  0% {
    opacity: 0;
    transform: scale(2.2) rotate(-45deg);
  }
  55% {
    opacity: 1;
    transform: scale(0.92) rotate(4deg);
  }
  75% {
    opacity: 1;
    transform: scale(1.03) rotate(0deg);
  }
  100% {
    opacity: 0.28;
    transform: scale(1) rotate(0deg);
  }
}
@keyframes extra-fx-draw-card {
  0% {
    opacity: 0;
    transform: scale(0.35) rotateY(80deg) rotate(-14deg);
  }
  50% {
    opacity: 0.95;
    transform: scale(1.1) rotateY(0deg) rotate(4deg);
  }
  100% {
    opacity: 0;
    transform: scale(1.25) rotate(0deg);
  }
}
@keyframes extra-fx-emoji-pop {
  0% {
    transform: skewX(8deg) scale(0.4) rotate(-20deg);
    opacity: 0;
  }
  60% {
    transform: skewX(8deg) scale(1.18) rotate(6deg);
    opacity: 1;
  }
  100% {
    transform: skewX(8deg) scale(1) rotate(0);
  }
}
@keyframes extra-fx-out {
  to {
    opacity: 0;
    transform: skewX(-8deg) scale(0.92) translateY(-8px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .extra-fx--in .extra-fx__scrim,
  .extra-fx--in .extra-fx__slash,
  .extra-fx--in .extra-fx__card,
  .extra-fx--in .extra-fx__emoji,
  .extra-fx--out .extra-fx__scrim,
  .extra-fx--out .extra-fx__slash,
  .extra-fx--out .extra-fx__card,
  .extra-fx__bolt,
  .extra-fx__rev-ring,
  .extra-fx__rev-arc,
  .extra-fx__rev-head,
  .extra-fx__svg--shot,
  .extra-fx__draw-card,
  .extra-fx__draw-ring {
    animation: none !important;
  }
  .extra-fx__svg {
    display: none !important;
  }
}
</style>
