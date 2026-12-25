<script setup lang="ts">
import { notify } from '@/components/aapm/feedback/notify'
import { Button } from '@/components/ui/button'
import { PinInput, PinInputGroup, PinInputInput } from '@/components/ui/pin-input'
import { AUTH_CONFIG } from '@/config/auth.ts'

import AuthHead from './components/auth-head.vue'

const value = ref<string[]>([])
function verify() {
  notify.success('Kode diterima')
}
</script>

<template>
  <form class="grid min-w-0 grid-cols-1 gap-6" @submit.prevent="verify">
    <AuthHead :title="$t('otpPage.title')" :description="$t('otpPage.description')" />
    <div class="flex justify-center">
      <PinInput id="pin-input" v-model="value" placeholder="○" @complete="verify">
        <span v-if="AUTH_CONFIG.otpPrefix" class="text-xl">{{ AUTH_CONFIG.otpPrefix }}</span>
        <span v-if="AUTH_CONFIG.otpPrefix">-</span>

        <PinInputGroup>
          <PinInputInput v-for="(id, index) in 6" :key="id" :index="index" />
        </PinInputGroup>
      </PinInput>
    </div>
    <Button type="submit" class="w-full" :disabled="value.length < 6">
      {{ $t('otpPage.verify') }}
    </Button>
    <p class="text-center text-sm text-muted-foreground">
      {{ $t('otpPage.notReceived') }}
      <Button type="button" variant="link" class="h-auto p-0">
        {{ $t('otpPage.resend') }}
      </Button>
    </p>
  </form>
</template>

<route lang="yaml">
meta:
  title: 'OTP'
</route>
