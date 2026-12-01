<script setup lang="ts">
import AuthShell from '@/components/aapm/shell/AuthShell.vue'

import AuthTitle from './auth-title.vue'
import LoginForm from './login-form.vue'

/** The AAPM sign-in on the layer's AuthShell: green brand bumper on the left, the form on the right. */
</script>

<template>
  <AuthShell words="Selamat datang / kembali.">
    <template #title="{ paused }">
      <AuthTitle :paused="paused" />
    </template>
    <LoginForm class="border-0 shadow-none" />
  </AuthShell>
</template>
