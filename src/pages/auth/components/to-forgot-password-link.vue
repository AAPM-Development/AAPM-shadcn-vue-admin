<script setup lang="ts">
import { Button } from '@/components/ui/button'
</script>

<template>
  <Button variant="link" class="h-auto min-h-0 max-w-full p-0 text-start font-normal whitespace-normal text-muted-foreground wrap-anywhere" @click="$router.push('/auth/forgot-password')">
    {{ $t('forgotPassword') }}
  </Button>
</template>
