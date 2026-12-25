<script setup lang="ts">
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
</script>

<!-- The first load of the app only: the whole screen, in the colour of the page. It leaves with the first paint of the app. -->
<template>
  <div role="status" data-slot="splash" class="fixed inset-0 grid place-content-center justify-items-center gap-5 bg-background">
    <WaitRing class="size-20" />
    <p class="text-sm text-muted-foreground">
      Menyiapkan aplikasi…
    </p>
  </div>
</template>
