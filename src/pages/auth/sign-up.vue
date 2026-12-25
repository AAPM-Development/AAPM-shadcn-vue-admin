<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { AUTH_CONFIG } from '@/config/auth'

import AuthHead from './components/auth-head.vue'
import GitHubButton from './components/github-button.vue'
import GoogleButton from './components/google-button.vue'
import PrivacyPolicyButton from './components/privacy-policy-button.vue'
import TermsOfServiceButton from './components/terms-of-service-button.vue'
</script>

<template>
  <div class="grid min-w-0 grid-cols-1 gap-6">
    <AuthHead :title="$t('signUpPage.title')" :description="$t('signUpPage.description')" />
    <form class="grid gap-4" @submit.prevent>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid gap-2">
          <Label for="first-name">
            {{ $t('signUpPage.firstName') }}
          </Label>
          <Input id="first-name" autocomplete="given-name" required />
        </div>
        <div class="grid gap-2">
          <Label for="last-name">
            {{ $t('signUpPage.lastName') }}
          </Label>
          <Input id="last-name" autocomplete="family-name" required />
        </div>
      </div>
      <div class="grid gap-2">
        <Label for="email">
          {{ $t('email') }}
        </Label>
        <Input
          id="email"
          type="email"
          placeholder="nama@example.com"
          autocomplete="email"
          required
        />
      </div>
      <div class="grid gap-2">
        <Label for="password">
          {{ $t('signUpPage.password') }}
        </Label>
        <Input id="password" type="password" autocomplete="new-password" />
      </div>
      <div class="grid gap-2">
        <Label for="confirm-password">
          {{ $t('signUpPage.confirmPassword') }}
        </Label>
        <Input id="confirm-password" type="password" autocomplete="new-password" />
      </div>
      <Button type="submit" class="w-full">
        {{ $t('signUpPage.create') }}
      </Button>
    </form>

    <template v-if="AUTH_CONFIG.sso.github || AUTH_CONFIG.sso.google">
      <Separator :label="$t('auth.orContinue')" />
      <div class="flex flex-col items-center justify-between gap-4">
        <GitHubButton v-if="AUTH_CONFIG.sso.github" />
        <GoogleButton v-if="AUTH_CONFIG.sso.google" />
      </div>
    </template>

    <div class="grid gap-2 text-center text-pretty text-muted-foreground">
      <p class="text-sm">
        {{ $t('signUpPage.haveAccount') }}
        <RouterLink to="/auth/sign-in" class="font-medium text-foreground underline underline-offset-4 aapm-focus rounded-sm">
          {{ $t('signUpPage.signIn') }}
        </RouterLink>
      </p>
      <p class="text-xs">
        {{ $t('signUpPage.agree') }}
        <TermsOfServiceButton />
        {{ $t('auth.and') }}
        <PrivacyPolicyButton />
      </p>
    </div>
  </div>
</template>

<route lang="yaml">
meta:
  title: 'Daftar'
</route>
