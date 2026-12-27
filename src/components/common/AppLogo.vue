<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg'
    showWordmark?: boolean
    /** Hero presentation on HomeView: forged brass halo & luminous metallic wordmark */
    hero?: boolean
  }>(),
  { size: 'md', showWordmark: true, hero: false },
)
</script>

<template>
  <div
    class="inline-flex items-center"
    :class="hero ? 'gap-3.5 sm:gap-4' : 'gap-2.5'"
  >
    <div
      class="rf-logo-orb relative shrink-0"
      :class="[
        hero ? 'rf-logo-orb--hero' : '',
        size === 'lg'
          ? 'h-14 w-14 sm:h-16 sm:w-16'
          : size === 'sm'
            ? 'h-8 w-8'
            : 'h-10 w-10',
      ]"
    >
      <span
        v-if="hero"
        class="rf-logo-orb__halo"
        aria-hidden="true"
      />
      <div class="rf-logo-orb__inner h-full w-full overflow-hidden rounded-full">
        <img
          src="/brand/logo-mark.webp"
          alt=""
          width="64"
          height="64"
          class="h-full w-full object-cover"
          decoding="async"
        />
      </div>
    </div>
    <h1
      v-if="showWordmark"
      class="rf-wordmark font-display font-bold tracking-wide"
      :class="[
        hero ? 'rf-wordmark--hero' : '',
        size === 'lg'
          ? 'text-3xl sm:text-4xl lg:text-[2.65rem]'
          : size === 'sm'
            ? 'text-lg'
            : 'text-xl sm:text-2xl',
      ]"
    >
      Wild Count
    </h1>
  </div>
</template>
