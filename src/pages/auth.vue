<script setup lang="ts">
import AuthShell from '@/components/aapm/shell/AuthShell.vue'
import { useAuth } from '@/composables/use-auth'

/* Every auth step is a child of this page: only the content of the card changes, the ribbon flows on. */
const route = useRoute()
const { loading } = useAuth()
</script>

<template>
  <AuthShell :variant="route.meta.authVariant" :busy="loading">
    <router-view v-slot="{ Component, route: step }">
      <Transition
        mode="out-in"
        enter-active-class="aapm-motion"
        enter-from-class="opacity-0"
        leave-active-class="aapm-motion"
        leave-to-class="opacity-0"
      >
        <component :is="Component" :key="step.path" />
      </Transition>
    </router-view>
  </AuthShell>
</template>

<route lang="yaml">
meta:
  layout: false
</route>
