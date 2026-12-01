<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { focusFirstInvalid, shake } from '@/components/aapm/motion/motion-blur'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/composables/use-auth'
import { AUTH_CONFIG } from '@/config/auth'

import GitHubButton from './github-button.vue'
import GoogleButton from './google-button.vue'
import PrivacyPolicyButton from './privacy-policy-button.vue'
import TermsOfServiceButton from './terms-of-service-button.vue'
import ToForgotPasswordLink from './to-forgot-password-link.vue'

const { login, loading } = useAuth()

/* Blocked sign-in: inline errors, focus the first invalid field, shake the invalid fields (UX-07). */
const formEl = useTemplateRef<HTMLFormElement>('formEl')
const username = shallowRef('')
const password = shallowRef('')
const usernameError = shallowRef('')
const passwordError = shallowRef('')
const showPassword = shallowRef(false)

async function submit() {
  usernameError.value = username.value.trim() ? '' : 'Masukkan nama pengguna.'
  passwordError.value = password.value ? '' : 'Masukkan kata sandi.'
  if (usernameError.value || passwordError.value) {
    await nextTick()
    focusFirstInvalid(formEl.value)
    await shake(formEl.value)
    return
  }
  login()
}
</script>

<template>
  <Card class="w-full min-w-0 max-w-sm wrap-anywhere">
    <CardHeader class="min-w-0 grid-cols-1">
      <CardTitle class="text-2xl" data-display>
        {{ $t('auth.title') }}
      </CardTitle>
      <CardDescription>
        {{ $t('auth.subtitle') }}
      </CardDescription>
    </CardHeader>
    <CardContent class="grid min-w-0 grid-cols-1 gap-4">
      <form ref="formEl" class="grid min-w-0 grid-cols-1 gap-4" novalidate @submit.prevent="submit">
        <div data-slot="field" class="grid min-w-0 grid-cols-1 gap-2">
          <Label for="username">
            Nama pengguna
          </Label>
          <div class="relative">
            <AapmIcon name="user" :size="16" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="username" v-model="username" type="text" placeholder="nama.pengguna" autocomplete="username" required
              class="ps-9" :aria-invalid="usernameError ? 'true' : undefined" aria-describedby="username-error"
            />
          </div>
          <p v-if="usernameError" id="username-error" data-slot="field-error" class="text-sm text-destructive">
            {{ usernameError }}
          </p>
        </div>

        <div data-slot="field" class="grid min-w-0 grid-cols-1 gap-2">
          <div class="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <Label for="password">
              Kata sandi
            </Label>
            <ToForgotPasswordLink />
          </div>
          <div class="relative">
            <AapmIcon name="locked" :size="16" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password" v-model="password" :type="showPassword ? 'text' : 'password'" required placeholder="Kata sandi"
              autocomplete="current-password" class="ps-9 pe-10" :aria-invalid="passwordError ? 'true' : undefined" aria-describedby="password-error"
            />
            <button
              type="button"
              data-slot="show-password"
              class="absolute end-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground aapm-motion aapm-focus"
              :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              <AapmIcon :name="showPassword ? 'hide' : 'view'" :size="16" />
            </button>
          </div>
          <p v-if="passwordError" id="password-error" data-slot="field-error" class="text-sm text-destructive">
            {{ passwordError }}
          </p>
        </div>

        <Button type="submit" class="h-auto min-h-9 w-full whitespace-normal" :disabled="loading" :aria-busy="loading">
          <Spinner v-if="loading" class="mr-2" />
          {{ loading ? $t('auth.signingIn') : $t('auth.title') }}
        </Button>
      </form>

      <template v-if="AUTH_CONFIG.sso.github || AUTH_CONFIG.sso.google">
        <Separator :label="$t('auth.orContinue')" />

        <div class="flex flex-col items-center justify-between gap-4">
          <GitHubButton v-if="AUTH_CONFIG.sso.github" />
          <GoogleButton v-if="AUTH_CONFIG.sso.google" />
        </div>
      </template>

      <!-- Internal ERP: no self sign-up — accounts are provisioned by IT -->
      <CardDescription class="text-pretty">
        {{ $t('auth.access') }}
      </CardDescription>
      <CardDescription class="text-xs">
        {{ $t('auth.agree') }}
        <TermsOfServiceButton />
        {{ $t('auth.and') }}
        <PrivacyPolicyButton />
      </CardDescription>
    </CardContent>
  </Card>
</template>
