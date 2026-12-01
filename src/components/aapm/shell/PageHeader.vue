<script setup lang="ts">
import type { PageAction } from '@/design-system/contracts'
import type { SemanticState } from '@/design-system/states'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import StateChip from '@/components/aapm/tone/state-chip.vue'
import ReasonedAction from '@/components/aapm/work/ReasonedAction.vue'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

import SafeBack from './SafeBack.vue'

/**
 * Page header (UI-FND-006): what this page is, its state, and what you can do here. One primary
 * action stays visible at every width; the others sit beside it from `sm` up and fold into
 * "Aksi lain" below. Every action is a ReasonedAction, so a blocked one says why.
 */
const props = defineProps<{
  title: string
  description?: string
  eyebrow?: string
  state?: SemanticState
  actions?: PageAction[]
  /** Show the safe "Kembali" to the parent page. */
  back?: boolean
}>()
const emit = defineEmits<{ action: [intent: string] }>()

const primary = computed(() => props.actions?.find(a => a.primary) ?? props.actions?.[0])
const secondary = computed(() => (props.actions ?? []).filter(a => a !== primary.value))
const blockedReason = (a: PageAction) => (a.availability?.state === 'disabled' ? a.availability.reason : undefined)
</script>

<template>
  <header data-slot="page-header" class="grid min-w-0 gap-3 pb-2">
    <SafeBack v-if="back" class="justify-self-start" />
    <div class="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div class="grid min-w-0 flex-1 basis-72 gap-1.5">
        <p v-if="eyebrow" class="eyebrow justify-self-start rounded-full border border-border/70 px-2.5 py-0.5 wrap-anywhere text-muted-foreground">
          {{ eyebrow }}
        </p>
        <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 class="min-w-0 text-page font-semibold tracking-display text-balance wrap-anywhere sm:text-page-lg">
            {{ title }}
          </h1>
          <StateChip v-if="state" :state="state" size="md" />
        </div>
        <p v-if="description" class="max-w-prose text-sm text-pretty wrap-anywhere text-muted-foreground">
          {{ description }}
        </p>
      </div>

      <div v-if="primary" class="flex max-w-full min-w-0 flex-wrap items-center gap-2">
        <div v-if="secondary.length" data-slot="page-actions-inline" class="hidden flex-wrap items-center gap-2 sm:flex">
          <ReasonedAction v-for="a in secondary" :key="a.intent" variant="outline" :availability="a.availability ?? { state: 'available' }" @activate="emit('action', a.intent)">
            <AapmIcon v-if="a.icon" :name="a.icon" :size="16" />
            {{ a.label }}
          </ReasonedAction>
        </div>
        <div v-if="secondary.length" data-slot="page-actions-overflow" class="sm:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="outline" size="icon" aria-label="Aksi lain" class="aapm-press">
                <AapmIcon name="more" :size="16" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-[min(18rem,calc(100vw-2rem))]">
              <DropdownMenuItem
                v-for="a in secondary"
                :key="a.intent"
                :disabled="!!blockedReason(a)"
                class="items-start"
                @select="emit('action', a.intent)"
              >
                <AapmIcon v-if="a.icon" :name="a.icon" :size="16" class="mt-0.5" />
                <span class="grid min-w-0">
                  <span class="wrap-anywhere">{{ a.label }}</span>
                  <span v-if="blockedReason(a)" class="text-xs wrap-anywhere text-muted-foreground">{{ blockedReason(a) }}</span>
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <ReasonedAction :availability="primary.availability ?? { state: 'available' }" @activate="emit('action', primary.intent)">
          <AapmIcon v-if="primary.icon" :name="primary.icon" :size="16" />
          {{ primary.label }}
        </ReasonedAction>
      </div>
    </div>
  </header>
</template>
