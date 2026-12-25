<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'

import { Toaster } from '@/components/ui/sonner'

import { toastsOwner, waitLabel } from './wait'
import WaitRing from './WaitRing.vue'

/**
 * Every message of the app in one stack at the bottom right: the newest below the older ones, "Memuat data…" always the lowest.
 * Put it once in the root of the app.
 */
const props = withDefaults(defineProps<{
  /** Room a phone's bottom bar needs, any CSS length. */
  phoneClearance?: string
}>(), { phoneClearance: '1rem' })
defineSlots<{ 'wait-icon'?: () => any }>()

const me = Symbol('toasts')
const mine = computed(() => toastsOwner.value === me)
onMounted(() => {
  toastsOwner.value ??= me
  watch(toastsOwner, owner => owner ?? (toastsOwner.value = me))
})
onBeforeUnmount(() => {
  if (mine.value)
    toastsOwner.value = undefined
})

const lift = computed(() => (waitLabel.value ? 'calc(4rem + 0.5rem)' : '0px')) // the waiting line and the gap above it
const offset = computed(() => ({ bottom: `calc(1rem + ${lift.value})`, right: '1rem' }))
const phoneOffset = computed(() => ({ bottom: `calc(${props.phoneClearance} + ${lift.value})`, left: '1rem', right: '1rem' }))
</script>

<template>
  <Toaster v-if="mine" position="bottom-right" expand close-button :visible-toasts="4" :gap="8" :offset="offset" :mobile-offset="phoneOffset" container-aria-label="Pesan" />
  <Transition
    enter-active-class="transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none"
    enter-from-class="translate-y-2 opacity-0"
    leave-active-class="transition-opacity duration-150 motion-reduce:transition-none"
    leave-to-class="opacity-0"
  >
    <div
      v-if="mine && waitLabel"
      role="status"
      data-slot="wait-toast"
      class="pointer-events-none fixed right-4 bottom-(--wait-bottom) z-(--z-toast) flex min-h-16 w-[min(22.25rem,calc(100vw-2rem))] items-center gap-3 rounded-panel border border-border bg-popover px-4 py-3 text-sm font-medium text-popover-foreground shadow-(--shadow-pop) [--wait-bottom:var(--wait-phone)] sm:[--wait-bottom:1rem]"
      :style="{ '--wait-phone': phoneClearance }"
    >
      <slot name="wait-icon">
        <WaitRing class="size-10" />
      </slot>
      <span class="min-w-0 wrap-anywhere">{{ waitLabel }}</span>
    </div>
  </Transition>
</template>
