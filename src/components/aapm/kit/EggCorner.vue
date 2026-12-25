<script setup lang="ts">
import type { ErpArtwork } from './illustrations'

import ErpIllustration from './ErpIllustration.vue'

defineProps<{ illustration?: ErpArtwork }>()
defineSlots<{ default?: () => any }>()
</script>

<template>
  <span data-kit="egg-corner" class="egg-corner" aria-hidden="true">
    <span class="picture">
      <ErpIllustration v-if="illustration" :name="illustration" class="size-full object-bottom" />
      <slot v-else />
    </span>
  </span>
</template>

<style scoped>
/* Clip only the picture, never a figure, focus ring or chart tooltip in the host. */
.egg-corner {
  --egg: var(--kpi-hue, var(--tone-dot));
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
  user-select: none;
}
.egg-corner::before {
  content: '';
  position: absolute;
  right: -5%;
  bottom: 0;
  translate: 0 28%;
  width: 31%;
  aspect-ratio: 5 / 6;
  border-radius: 50% / 56% 56% 44% 44%;
  background:
    radial-gradient(34% 30% at 68% 64%, var(--aapm-core-white), transparent),
    radial-gradient(40% 34% at 26% 26%, var(--egg), transparent),
    linear-gradient(
      160deg,
      var(--egg),
      color-mix(in oklab, var(--egg) 62%, var(--aapm-core-white)) 55%,
      var(--aapm-core-white)
    );
  box-shadow:
    inset 1rem 0 2rem -0.75rem color-mix(in oklab, var(--aapm-brand-digital-ink) 30%, transparent),
    0 0 2rem 0.3rem color-mix(in oklab, var(--egg) 45%, transparent),
    0 0 6rem 1.4rem color-mix(in oklab, var(--egg) 22%, transparent);
}
.picture {
  position: absolute;
  right: 2%;
  bottom: 5%;
  width: 25%;
  height: 84%;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
  color: var(--aapm-brand-digital-ink);
}
@media (forced-colors: active) {
  .egg-corner {
    display: none;
  }
}
</style>
