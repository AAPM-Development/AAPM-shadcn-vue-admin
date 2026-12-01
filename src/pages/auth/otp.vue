<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { PinInput, PinInputGroup, PinInputInput } from '@/components/ui/pin-input'
import { AUTH_CONFIG } from '@/config/auth.ts'

import AuthTitle from './components/auth-title.vue'

const value = ref<string[]>([])
function handleComplete(e: string[]) {
  // eslint-disable-next-line no-alert
  alert(e.join(''))
}
</script>

<template>
  <div class="flex items-center justify-center min-h-dvh p-4">
    <main class="flex flex-col gap-4">
      <AuthTitle />
      <Card class="w-full max-w-sm">
        <CardHeader>
          <CardTitle class="text-2xl">
            {{ $t('otpPage.title') }}
          </CardTitle>
          <CardDescription>
            {{ $t('otpPage.description') }}
          </CardDescription>
        </CardHeader>
        <CardContent class="grid gap-4">
          <div class="grid items-center justify-center gap-2">
            <PinInput
              id="pin-input"
              v-model="value"
              placeholder="○"
              @complete="handleComplete"
            >
              <span v-if="AUTH_CONFIG.otpPrefix" class="text-xl">{{ AUTH_CONFIG.otpPrefix }}</span>
              <span v-if="AUTH_CONFIG.otpPrefix">-</span>

              <PinInputGroup>
                <PinInputInput
                  v-for="(id, index) in 6"
                  :key="id"
                  :index="index"
                />
              </PinInputGroup>
            </PinInput>
          </div>
        </CardContent>
        <CardFooter class="flex flex-col gap-2">
          <Button class="w-full" :disabled="value.length < 6">
            {{ $t('otpPage.verify') }}
          </Button>

          <CardDescription>
            {{ $t('otpPage.notReceived') }}
            <Button variant="link" class="px-0 text-muted-foreground">
              {{ $t('otpPage.resend') }}
            </Button>
          </CardDescription>
        </CardFooter>
      </Card>
    </main>
  </div>
</template>

<route lang="yaml">
meta:
  title: 'OTP'
</route>
