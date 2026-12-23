<script setup lang="ts">
import BrandMark from '@/components/aapm/brand-mark.vue'
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
</script>

<!-- The first load of the app only: the whole screen, in the colour of the page. It leaves with the first paint of the app. -->
<template>
  <div role="status" data-slot="splash" class="fixed inset-0 grid place-content-center justify-items-center gap-5 bg-background">
    <BrandMark variant="logo" alt="" class="h-10" />
    <p class="flex items-center gap-2.5 text-sm text-muted-foreground">
      <WaitRing class="size-6" />Menyiapkan aplikasi…
    </p>
  </div>
</template>
