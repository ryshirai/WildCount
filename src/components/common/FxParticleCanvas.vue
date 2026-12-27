<script setup lang="ts">
/**
 * Single lightweight full-viewport Canvas particle host (Phase V2).
 *
 * Combines:
 * 1. Subtle ambient desert gold dust / HEAT-driven embers
 * 2. Physical spark bursts (stepper combo, declare landing, skill impacts)
 * 3. Confetti showers
 *
 * Guardrails:
 * - Stops completely under `prefers-reduced-motion: reduce`
 * - Pauses rAF when tab is hidden (`document.hidden`)
 * - Auto-thins particle counts and caps DPR on coarse/mobile viewports
 */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import type { HeatLevel } from '@/utils/bidDrama'
import {
  onConfettiShower,
  onParticleBurst,
  type ConfettiShowerEvent,
  type ParticleBurstEvent,
  type ParticlePalette,
} from '@/utils/fxBus'

const props = withDefaults(
  defineProps<{
    /** Enable ambient gold dust / embers */
    ambient?: boolean
    /** Current table HEAT escalates ember speed & warmth */
    heat?: HeatLevel
  }>(),
  {
    ambient: true,
    heat: 'none',
  },
)

interface AmbientParticle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  alpha: number
  phase: number
}

interface BurstParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vrot: number
  life: number
  decay: number
  color: string
  shape: 'spark' | 'rect'
  gravity: number
}

const PALETTES: Record<ParticlePalette, readonly string[]> = {
  gold: ['#fff8d6', '#ffd15c', '#f59e0b', '#ffffff'],
  wild: ['#ff265c', '#ffd15c', '#ff7b29', '#ffffff', '#ff6b98'],
  cyan: ['#2ee6d6', '#00f5ff', '#ffffff', '#60a5fa'],
  violet: ['#c4b5fd', '#a78bfa', '#f0abfc', '#ffffff'],
  ruby: ['#ff385c', '#fda4af', '#ffd15c', '#ffffff'],
  confetti: ['#ffd15c', '#2ee6d6', '#ff385c', '#ffffff', '#a855f7', '#34d399'],
}

const MAX_BURSTS = 180

const canvasRef = ref<HTMLCanvasElement | null>(null)

let ctx: CanvasRenderingContext2D | null = null
let rafId: number | null = null
let width = 0
let height = 0
let dpr = 1
let reducedMotion = false
let isCompactDevice = false
let unsubBurst: (() => void) | null = null
let unsubConfetti: (() => void) | null = null
let rmQuery: MediaQueryList | null = null

const ambientParticles: AmbientParticle[] = []
const burstParticles: BurstParticle[] = []

function heatNumeric(heat: HeatLevel): number {
  switch (heat) {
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
}

function detectCompactDevice(): boolean {
  try {
    return (
      window.innerWidth < 768 ||
      window.matchMedia('(hover: none), (pointer: coarse)').matches
    )
  } catch {
    return false
  }
}

function detectReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function seedAmbient() {
  ambientParticles.length = 0
  if (!props.ambient || width <= 0 || height <= 0) return
  const count = isCompactDevice ? 16 : 36
  for (let i = 0; i < count; i++) {
    ambientParticles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -(0.16 + Math.random() * 0.42),
      alpha: 0.14 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
    })
  }
}

function resizeCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  isCompactDevice = detectCompactDevice()
  width = window.innerWidth
  height = window.innerHeight
  dpr = Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.25 : 1.5)
  canvas.width = Math.max(1, Math.floor(width * dpr))
  canvas.height = Math.max(1, Math.floor(height * dpr))
  ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  seedAmbient()
}

function spawnBurst(ev: ParticleBurstEvent) {
  if (reducedMotion || document.hidden || width <= 0 || height <= 0) return
  const scale = isCompactDevice ? 0.6 : 1
  const rawCount = ev.count ?? 32
  const count = Math.max(4, Math.round(rawCount * scale))
  const cx = ev.x ?? width * 0.5
  const cy = ev.y ?? height * 0.44
  const cols = PALETTES[ev.palette ?? 'gold']
  const speed = ev.speed ?? 8
  const gravity = ev.gravity ?? 0.22

  for (let i = 0; i < count; i++) {
    if (burstParticles.length >= MAX_BURSTS) {
      burstParticles.shift()
    }
    const ang = Math.random() * Math.PI * 2
    const spd = (0.3 + Math.random() * 0.9) * speed
    burstParticles.push({
      x: cx,
      y: cy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 1.8,
      size: 2.4 + Math.random() * 4.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.34,
      life: 1,
      decay: 0.018 + Math.random() * 0.022,
      color: cols[i % cols.length]!,
      shape: Math.random() > 0.45 ? 'rect' : 'spark',
      gravity,
    })
  }
  ensureLoop()
}

function spawnConfetti(ev: ConfettiShowerEvent) {
  if (reducedMotion || document.hidden || width <= 0 || height <= 0) return
  const scale = isCompactDevice ? 0.55 : 1
  const count = Math.max(16, Math.round((ev.count ?? 95) * scale))
  const cols = PALETTES.confetti
  for (let i = 0; i < count; i++) {
    if (burstParticles.length >= MAX_BURSTS) {
      burstParticles.shift()
    }
    burstParticles.push({
      x: Math.random() * width,
      y: -16 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 4.2,
      vy: 2.2 + Math.random() * 4.6,
      size: 4.5 + Math.random() * 5.2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.24,
      life: 1,
      decay: 0.0055 + Math.random() * 0.005,
      color: cols[i % cols.length]!,
      shape: 'rect',
      gravity: 0.055,
    })
  }
  ensureLoop()
}

function clearCanvas() {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
}

function stopLoop() {
  if (rafId != null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

function tick() {
  if (reducedMotion || document.hidden || !ctx) {
    rafId = null
    return
  }

  ctx.clearRect(0, 0, width, height)

  const h = heatNumeric(props.heat)
  const mult = 1 + h * 0.55

  // 1. Ambient desert gold dust / HEAT embers
  if (props.ambient && ambientParticles.length > 0) {
    const rgb =
      h >= 4
        ? '255, 72, 110'
        : h >= 3
          ? '255, 126, 46'
          : h >= 2
            ? '255, 198, 72'
            : '255, 214, 118'
    for (let i = 0; i < ambientParticles.length; i++) {
      const p = ambientParticles[i]!
      p.phase += 0.022
      p.x += (p.vx + Math.sin(p.phase) * 0.28) * mult
      p.y += p.vy * mult
      if (p.y < -10) {
        p.y = height + 10
        p.x = Math.random() * width
      }
      if (p.x < -10) p.x = width + 10
      if (p.x > width + 10) p.x = -10

      const alpha = Math.min(0.72, p.alpha * (1 + h * 0.14))
      const radius = p.r * (1 + h * 0.1)
      ctx.beginPath()
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${rgb}, ${alpha})`
      ctx.fill()
    }
  }

  // 2. Physical spark bursts & confetti
  for (let i = burstParticles.length - 1; i >= 0; i--) {
    const b = burstParticles[i]!
    b.x += b.vx
    b.y += b.vy
    b.vy += b.gravity
    b.vx *= 0.985
    b.rot += b.vrot
    b.life -= b.decay
    if (b.life <= 0) {
      burstParticles.splice(i, 1)
      continue
    }
    ctx.save()
    ctx.globalAlpha = Math.max(0, b.life)
    ctx.translate(b.x, b.y)
    ctx.rotate(b.rot)
    ctx.fillStyle = b.color
    if (b.shape === 'rect') {
      ctx.fillRect(-b.size * 0.5, -b.size * 0.5, b.size, b.size * 1.45)
    } else {
      ctx.beginPath()
      ctx.moveTo(0, -b.size)
      ctx.lineTo(b.size * 0.4, 0)
      ctx.lineTo(0, b.size)
      ctx.lineTo(-b.size * 0.4, 0)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  // Continue looping while ambient is active or bursts remain
  if ((props.ambient && ambientParticles.length > 0) || burstParticles.length > 0) {
    rafId = requestAnimationFrame(tick)
  } else {
    rafId = null
  }
}

function ensureLoop() {
  if (reducedMotion || document.hidden) return
  if (rafId == null) {
    rafId = requestAnimationFrame(tick)
  }
}

function onVisibilityChange() {
  if (document.hidden) {
    stopLoop()
    burstParticles.length = 0
  } else if (!reducedMotion) {
    ensureLoop()
  }
}

function onReducedMotionChange(e: MediaQueryListEvent) {
  reducedMotion = e.matches
  if (reducedMotion) {
    stopLoop()
    burstParticles.length = 0
    clearCanvas()
  } else {
    ensureLoop()
  }
}

watch(
  () => props.ambient,
  () => {
    seedAmbient()
    if (props.ambient && !reducedMotion) ensureLoop()
  },
)

onMounted(() => {
  reducedMotion = detectReducedMotion()
  resizeCanvas()
  unsubBurst = onParticleBurst(spawnBurst)
  unsubConfetti = onConfettiShower(spawnConfetti)
  window.addEventListener('resize', resizeCanvas, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)
  try {
    rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    rmQuery.addEventListener('change', onReducedMotionChange)
  } catch {
    rmQuery = null
  }
  if (!reducedMotion && props.ambient) {
    ensureLoop()
  }
})

onUnmounted(() => {
  stopLoop()
  unsubBurst?.()
  unsubConfetti?.()
  window.removeEventListener('resize', resizeCanvas)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  rmQuery?.removeEventListener('change', onReducedMotionChange)
})
</script>

<template>
  <canvas
    ref="canvasRef"
    class="pointer-events-none fixed inset-0 z-[65] h-full w-full"
    aria-hidden="true"
  />
</template>
