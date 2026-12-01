<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import AuthTitle from './components/auth-title.vue'
</script>

<template>
  <div class="flex items-center justify-center min-h-dvh p-4">
    <main class="flex flex-col gap-4">
      <AuthTitle />
      <Card>
        <CardHeader>
          <CardTitle class="text-2xl">
            {{ $t('forgotPasswordPage.title') }}
          </CardTitle>
          <CardDescription>
            {{ $t('forgotPasswordPage.description') }}
          </CardDescription>
        </CardHeader>
        <CardContent class="grid gap-4">
          <div class="grid gap-2">
            <Label for="email">
              {{ $t('email') }}
            </Label>
            <Input id="email" type="email" placeholder="nama@example.com" autocomplete="email" required />
          </div>
        </CardContent>
        <CardFooter class="flex flex-col gap-2">
          <Button class="w-full">
            {{ $t('forgotPasswordPage.continue') }}
          </Button>

          <p class="text-center text-sm text-muted-foreground">
            {{ $t('forgotPasswordPage.access') }}
            <RouterLink to="/auth/sign-in" class="font-medium text-foreground underline underline-offset-4 aapm-focus rounded-sm">
              {{ $t('forgotPasswordPage.back') }}
            </RouterLink>
          </p>
        </CardFooter>
      </Card>
    </main>
  </div>
</template>

<route lang="yaml">
meta:
  title: 'Lupa kata sandi'
</route>
