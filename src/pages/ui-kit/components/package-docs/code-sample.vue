<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { shallowRef } from 'vue'

import { Button } from '@/components/ui/button'

defineProps<{ code: string, label: string }>()

const state = shallowRef<'idle' | 'pending' | 'copied' | 'failed'>('idle')
const feedback = useTimeoutFn(() => state.value = 'idle', 1800, { immediate: false })

async function copyCode(code: string) {
  if (state.value === 'pending')
    return
  feedback.stop()
  state.value = 'pending'
  try {
    await navigator.clipboard.writeText(code)
    state.value = 'copied'
    feedback.start()
  }
  catch {
    state.value = 'failed'
  }
}
</script>

<template>
  <div class="min-w-0 overflow-hidden rounded-lg border border-border bg-muted/55">
    <div class="flex items-center justify-between gap-2 border-b border-border px-3 py-1.5">
      <span class="min-w-0 text-xs font-medium text-muted-foreground wrap-anywhere">{{ label }}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        class="min-h-11 shrink-0 sm:min-h-8"
        :aria-label="`Salin ${label}`"
        :aria-busy="state === 'pending'"
        @click="copyCode(code)"
      >
        {{ state === 'copied' ? 'Tersalin' : state === 'pending' ? 'Menyalin…' : 'Salin' }}
      </Button>
    </div>
    <pre
      :aria-label="label"
      translate="no"
      tabindex="0"
      class="aapm-focus m-0 max-h-104 max-w-full overflow-auto px-4 py-3 font-mono text-xs/6 whitespace-pre-wrap text-foreground wrap-anywhere sm:whitespace-pre sm:wrap-normal"
    ><code>{{ code }}</code></pre>
    <span role="status" class="sr-only">
      {{ state === 'failed' ? 'Penyalinan gagal. Pilih teks kode untuk menyalin manual.' : state === 'copied' ? 'Kode tersalin.' : '' }}
    </span>
    <p v-if="state === 'failed'" class="px-4 pb-3 text-sm text-muted-foreground" aria-hidden="true">
      Penyalinan gagal. Pilih teks kode untuk menyalin manual.
    </p>
  </div>
</template>
