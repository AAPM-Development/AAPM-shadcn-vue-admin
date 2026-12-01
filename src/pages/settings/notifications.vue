<script setup lang="ts">
import NotificationsForm from './components/notifications-form.vue'
import SettingsLayout from './components/settings-layout.vue'
</script>

<template>
  <SettingsLayout>
    <NotificationsForm />
  </SettingsLayout>
</template>

<route lang="yaml">
meta:
  title: 'Notifikasi'
  icon: 'notification'
  parent: '/settings'
</route>
