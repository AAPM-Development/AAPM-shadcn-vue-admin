<script setup lang="ts">
import { useColorMode } from '@vueuse/core'

import { Avatar, AvatarImage } from '@/components/ui/avatar'
import { SITE_CONFIG } from '@/config/site'

const mode = useColorMode()
</script>

<template>
  <footer class="min-h-18 flex items-center justify-between">
    <Avatar>
      <AvatarImage :src="`${mode === 'dark' ? SITE_CONFIG.logo.dark : SITE_CONFIG.logo.light}`" alt="Logo" />
    </Avatar>

    <div>© 2026 PT Agung Abadi Putra Mandiri</div>
  </footer>
</template>
