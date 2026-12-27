<script setup lang="ts">
/**
 * Faceted ruby life gemstones with shatter / pulse FX when count drops.
 */
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    lives: number
    /** Cap visible gems (extra shown as ×N) */
    maxVisible?: number
    sizeClass?: string
    compact?: boolean
  }>(),
  {
    maxVisible: 5,
    sizeClass: 'text-[10px]',
    compact: false,
  },
)

const prevLives = ref(props.lives)
const breaking = ref(0)
const pulseKey = ref(0)
let breakTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => props.lives,
  (next, prev) => {
    if (typeof prev !== 'number') {
      prevLives.value = next
      return
    }
    if (next < prev) {
      breaking.value = Math.min(prev - next, 3)
      pulseKey.value += 1
      if (breakTimer) clearTimeout(breakTimer)
      breakTimer = setTimeout(() => {
        breaking.value = 0
        prevLives.value = next
      }, 700)
    } else {
      prevLives.value = next
      breaking.value = 0
    }
  },
)

const visibleCount = computed(() =>
  Math.min(Math.max(props.lives, 0), props.maxVisible),
)

const isCompact = computed(
  () =>
    props.compact ||
    props.sizeClass.includes('10px') ||
    props.sizeClass.includes('11px'),
)
</script>

<template>
  <div
    v-if="lives > 0 || breaking > 0"
    class="life-gems flex items-center justify-center"
    :class="isCompact ? 'gap-[3px]' : 'gap-1'"
    :aria-label="`ライフ ${lives}`"
  >
    <span
      v-for="i in visibleCount"
      :key="`h-${i}-${pulseKey}`"
      class="life-gem"
      :class="[
        isCompact ? 'life-gem--compact' : '',
        pulseKey > 0 ? 'life-heart-remain-pulse' : '',
      ]"
      aria-hidden="true"
    />
    <span
      v-for="i in breaking"
      :key="`b-${i}-${pulseKey}`"
      class="life-gem life-gem--break life-heart-break"
      :class="isCompact ? 'life-gem--compact' : ''"
      aria-hidden="true"
    />
    <span
      v-if="lives > maxVisible"
      class="ml-0.5 font-num font-bold leading-none text-rose-200/95"
      :class="isCompact ? 'text-[9px]' : 'text-[10px]'"
      >×{{ lives }}</span
    >
  </div>
</template>
