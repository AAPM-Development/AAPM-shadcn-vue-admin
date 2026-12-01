<script setup lang="ts">
import AppearanceForm from './components/appearance-form.vue'
import SettingsLayout from './components/settings-layout.vue'
</script>

<template>
  <SettingsLayout>
    <AppearanceForm />
  </SettingsLayout>
</template>

<route lang="yaml">
meta:
  title: 'Tampilan'
  icon: 'appearance'
  parent: '/settings'
</route>
