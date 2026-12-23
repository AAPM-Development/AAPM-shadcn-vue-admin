<script setup lang="ts">
/** The mark of every wait: an egg on its orbit. It takes the size it is given; still, but visible, with reduced motion. */
</script>

<template>
  <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" data-slot="wait-ring" class="shrink-0 text-primary">
    <circle cx="18" cy="18" r="13" stroke="currentColor" stroke-opacity=".2" stroke-width="3" />
    <g class="origin-center motion-safe:animate-spin">
      <path d="M18 5a13 13 0 0 1 13 13" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      <ellipse cx="31" cy="18.4" rx="3.1" ry="3.9" fill="currentColor" />
    </g>
  </svg>
</template>
