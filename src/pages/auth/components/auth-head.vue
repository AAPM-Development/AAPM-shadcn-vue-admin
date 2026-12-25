<script setup lang="ts">
defineProps<{ title: string, description?: string }>()
</script>

<template>
  <header class="grid min-w-0 gap-1.5 text-center group-data-[variant=panel]/auth:text-start">
    <h1 class="text-2xl font-semibold text-balance" data-display>
      {{ title }}
    </h1>
    <p v-if="description" class="text-sm text-pretty text-muted-foreground">
      {{ description }}
    </p>
  </header>
</template>
