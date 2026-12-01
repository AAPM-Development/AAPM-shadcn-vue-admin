<script setup lang="ts">
import type { NotificationItem } from '@/design-system/contracts'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import StateChip from '@/components/aapm/tone/state-chip.vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatRelativeId } from '@/lib/format-id'

import { wrapButtonClass } from '../work/wrap'

/**
 * Header notifications (UI-FND-007). Renders what it is given and emits intents; delivery,
 * grouping rules and retention are the inbox (PC13, B4).
 */
const props = defineProps<{ items: NotificationItem[] }>()
const emit = defineEmits<{ open: [item: NotificationItem], markRead: [id: string], markAllRead: [] }>()

const open = shallowRef(false)
const unread = computed(() => props.items.filter(n => !n.read).length)
const at = (v: number | Date) => (v instanceof Date ? v.getTime() : v)

function choose(item: NotificationItem) {
  open.value = false
  emit('open', item)
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <button
        type="button"
        data-slot="notification-panel"
        :aria-label="unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'"
        class="relative grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground aapm-motion aapm-focus aapm-press"
      >
        <AapmIcon name="notification" :size="18" />
        <span v-if="unread" aria-hidden="true" data-tone="red" class="numeric absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-(--tone-fg) px-1 text-micro leading-none font-semibold text-(--tone-bg) ring-2 ring-background">
          {{ unread > 9 ? '9+' : unread }}
        </span>
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" :side-offset="8" class="w-[min(24rem,calc(100vw-1.5rem))] rounded-2xl p-1.5 shadow-(--shadow-pop)">
      <div class="grid rounded-surface-core">
        <div class="flex min-w-0 flex-wrap items-center justify-between gap-2 px-2.5 pt-1.5 pb-2">
          <p class="text-sm font-semibold">
            Notifikasi
          </p>
          <Button v-if="unread" variant="ghost" size="xs" :class="wrapButtonClass('xs')" @click="emit('markAllRead')">
            Tandai semua dibaca
          </Button>
        </div>
        <p v-if="!items.length" class="px-2.5 pt-2 pb-6 text-center text-sm text-muted-foreground">
          Belum ada notifikasi.
        </p>
        <ul v-else class="grid max-h-[min(26rem,60dvh)] gap-0.5 overflow-y-auto">
          <li v-for="n in items" :key="n.id">
            <button
              type="button"
              data-slot="notification-item"
              class="grid w-full min-w-0 grid-cols-[0.5rem_minmax(0,1fr)] items-start gap-x-2.5 gap-y-1 rounded-xl px-2.5 py-2.5 text-start hover:bg-muted aapm-motion aapm-focus"
              @click="choose(n)"
            >
              <span class="mt-1.5 size-2 rounded-full" :class="n.read ? 'bg-transparent' : 'bg-primary'" :aria-label="n.read ? undefined : 'Belum dibaca'" />
              <span class="grid min-w-0 gap-1">
                <span class="text-sm wrap-anywhere" :class="n.read ? 'text-muted-foreground' : 'font-medium'">{{ n.title }}</span>
                <span v-if="n.body" class="text-xs wrap-anywhere text-muted-foreground">{{ n.body }}</span>
                <span class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <StateChip v-if="n.state" :state="n.state" />
                  <time :datetime="new Date(at(n.at)).toISOString()">{{ formatRelativeId(at(n.at)) }}</time>
                </span>
              </span>
            </button>
          </li>
        </ul>
      </div>
    </PopoverContent>
  </Popover>
</template>
