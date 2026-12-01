<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

import AuthTitle from './components/auth-title.vue'
import GitHubButton from './components/github-button.vue'
import GoogleButton from './components/google-button.vue'
import PrivacyPolicyButton from './components/privacy-policy-button.vue'
import TermsOfServiceButton from './components/terms-of-service-button.vue'
</script>

<template>
  <div class="flex items-center justify-center min-h-dvh p-4">
    <main class="flex flex-col gap-4">
      <AuthTitle />
      <Card class="max-w-sm mx-auto">
        <CardHeader>
          <CardTitle class="text-xl">
            {{ $t('signUpPage.title') }}
          </CardTitle>
          <CardDescription>
            {{ $t('signUpPage.description') }}
            {{ $t('signUpPage.haveAccount') }}
            <Button
              variant="link" class="px-0 text-muted-foreground"
              @click="$router.push('/auth/sign-in')"
            >
              {{ $t('signUpPage.signIn') }}
            </Button>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div class="grid gap-4">
            <div class="grid grid-cols-2 gap-4">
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

            <Separator :label="$t('auth.orContinue')" />

            <div class="flex flex-col items-center justify-between gap-4">
              <GitHubButton />
              <GoogleButton />
            </div>

            <CardDescription>
              {{ $t('signUpPage.agree') }}
              <TermsOfServiceButton />
              {{ $t('auth.and') }}
              <PrivacyPolicyButton />
            </CardDescription>
          </div>
        </CardContent>
      </Card>
    </main>
  </div>
</template>

<route lang="yaml">
meta:
  title: 'Daftar'
</route>
