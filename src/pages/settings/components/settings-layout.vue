<script setup lang="ts">
import { BasicPage, TwoColAside, TwoColLayout } from '@/components/global-layout'

import { settingsNavItems } from '../data/settings-nav'
</script>

<template>
  <BasicPage
    title="Pengaturan"
    description="Kelola pengaturan akun dan aplikasi Anda."
  >
    <TwoColLayout>
      <template #aside>
        <TwoColAside :nav="settingsNavItems" />
      </template>

      <slot />
    </TwoColLayout>
  </BasicPage>
</template>
