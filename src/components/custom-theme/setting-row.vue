<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <div class="grid gap-1.5">
    <p class="text-xs font-medium text-muted-foreground">
      {{ label }}
    </p>
    <slot />
  </div>
</template>
