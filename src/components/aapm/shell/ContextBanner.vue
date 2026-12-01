<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { Button } from '@/components/ui/button'

import { wrapButtonClass } from '../work/wrap'

/** Another tab switched company or site; this tab's data still belongs to the old context. */
defineProps<{ show: boolean }>()
const emit = defineEmits<{ reload: [] }>()
</script>

<template>
  <Transition
    enter-active-class="aapm-motion motion-reduce:transition-none"
    enter-from-class="opacity-0 -translate-y-1"
    leave-active-class="aapm-motion motion-reduce:transition-none"
    leave-to-class="opacity-0"
  >
    <div v-if="show" data-slot="context-banner" role="status" class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-warning/30 bg-warning-soft px-4 py-2 text-sm sm:px-6">
      <AapmIcon name="warning" :size="16" class="shrink-0 text-warning" />
      <p class="min-w-0 flex-1 wrap-anywhere">
        <span class="font-medium">Konteks diubah di tab lain.</span>
        <span class="text-muted-foreground"> Data di tab ini masih milik konteks sebelumnya.</span>
      </p>
      <Button size="sm" variant="outline" :class="[wrapButtonClass('sm')]" @click="emit('reload')">
        Muat ulang
      </Button>
    </div>
  </Transition>
</template>
