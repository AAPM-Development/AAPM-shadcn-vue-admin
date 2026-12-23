<script setup lang="ts">
import type { Crumb } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { Button } from '@/components/ui/button'

import { wrapButtonClass } from '../work/wrap'
import { SHELL_KEY } from './shell-state'
import { useUnsavedGuard } from './use-unsaved-guard'

/**
 * The safe "Kembali" (UI-FND-005): goes to the parent page from the breadcrumb, never
 * `history.back()` (which can leave the app or land on a stale form), and asks first when the
 * page has unsaved changes.
 */
const props = defineProps<{
  to?: string
  crumbs?: Crumb[]
  /** The arrow alone, for the header: the name is in its label and tooltip. */
  iconOnly?: boolean
}>()
const emit = defineEmits<{ navigate: [to: string] }>()

const shell = inject(SHELL_KEY, null)
const guard = useUnsavedGuard()

const target = computed<Crumb | undefined>(() => {
  if (props.to)
    return { label: 'halaman sebelumnya', to: props.to }
  const crumbs = props.crumbs ?? shell?.crumbs.value ?? []
  return crumbs.slice(0, -1).reverse().find(c => c.to)
})

async function back() {
  const to = target.value?.to
  if (!to || !(await guard.confirmDiscard()))
    return
  emit('navigate', to)
  shell?.navigate(to)
}
</script>

<template>
  <Button v-if="target && iconOnly" data-slot="safe-back" variant="outline" size="icon" class="size-8 shrink-0" :aria-label="`Kembali ke ${target.label}`" :title="`Kembali ke ${target.label}`" @click="back">
    <AapmIcon name="back" :size="16" />
  </Button>
  <Button v-else-if="target" data-slot="safe-back" variant="ghost" size="sm" class="-ms-2 text-muted-foreground" :class="[wrapButtonClass('sm')]" :aria-label="`Kembali ke ${target.label}`" @click="back">
    <AapmIcon name="chevronLeft" :size="16" />
    Kembali
  </Button>
</template>
