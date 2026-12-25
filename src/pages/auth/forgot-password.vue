<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import AuthHead from './components/auth-head.vue'
</script>

<template>
  <div class="grid min-w-0 grid-cols-1 gap-6">
    <AuthHead :title="$t('forgotPasswordPage.title')" :description="$t('forgotPasswordPage.description')" />
    <form class="grid gap-4" @submit.prevent>
      <div class="grid gap-2">
        <Label for="email">
          {{ $t('email') }}
        </Label>
        <Input id="email" type="email" placeholder="nama@example.com" autocomplete="email" required />
      </div>
      <Button type="submit" class="w-full">
        {{ $t('forgotPasswordPage.continue') }}
      </Button>
    </form>
    <p class="text-center text-sm text-pretty text-muted-foreground">
      {{ $t('forgotPasswordPage.access') }}
      <RouterLink to="/auth/sign-in" class="font-medium text-foreground underline underline-offset-4 aapm-focus rounded-sm">
        {{ $t('forgotPasswordPage.back') }}
      </RouterLink>
    </p>
  </div>
</template>

<route lang="yaml">
meta:
  title: 'Lupa kata sandi'
</route>
