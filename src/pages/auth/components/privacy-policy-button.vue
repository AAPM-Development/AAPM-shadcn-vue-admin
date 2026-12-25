<script setup lang="ts">
import { Button } from '@/components/ui/button'
</script>

<template>
  <Button variant="link" class="inline h-auto max-w-full p-0 align-baseline text-[length:inherit] font-normal whitespace-normal text-muted-foreground underline wrap-anywhere">
    {{ $t('auth.privacy') }}
  </Button>
</template>
