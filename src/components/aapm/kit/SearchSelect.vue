<script setup lang="ts" generic="V extends string | number">
import type { HTMLAttributes } from 'vue'

import { Check, ChevronsUpDown, Search, X } from '@lucide/vue'
import { ComboboxAnchor, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxPortal, ComboboxRoot, ComboboxTrigger, ComboboxViewport } from 'reka-ui'
import { computed, shallowRef, watch } from 'vue'

import { InputGroup, InputGroupAddon, InputGroupButton } from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

/**
 * One choice from a long list (a supplier, a product, an account): type to narrow it down, arrows and Enter to choose. With `remote`
 * the list comes from the server: listen to `search`, load, hand over the new `options`.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  options: SearchOption<V>[]
  placeholder?: string
  emptyText?: string
  /** `search` tells what to look for; the options are shown as they come. */
  remote?: boolean
  /** The options are on their way. */
  busy?: boolean
  clearable?: boolean
  name?: string
  disabled?: boolean
  class?: HTMLAttributes['class']
}>(), { placeholder: 'Cari atau pilih', emptyText: 'Tidak ditemukan.', clearable: true, name: undefined })
const emit = defineEmits<{ search: [text: string] }>()
const model = defineModel<V | null>({ default: null })

/** The chosen option stays known after a search has replaced the list. */
const known = shallowRef<SearchOption<V>>()
watch([model, () => props.options], ([value, options]) => {
  known.value = options.find(option => option.value === value) ?? (known.value?.value === value ? known.value : undefined)
}, { immediate: true })
const shown = (value: unknown) => (value === null || value === undefined || value === '' ? '' : known.value?.value === value ? known.value.label : String(value))
const chosen = computed({
  get: () => model.value ?? undefined,
  set: value => (model.value = (value as V | undefined) ?? null),
})
const open = shallowRef(false)
function onText(text: string) {
  if (open.value && text !== shown(model.value))
    emit('search', text)
}
</script>

<script lang="ts">
export interface SearchOption<V extends string | number = string> {
  value: V
  label: string
  /** A second line: a code, an address, what is left in stock. */
  note?: string
  disabled?: boolean
}
</script>

<template>
  <ComboboxRoot v-model="chosen" v-model:open="open" open-on-click :ignore-filter="remote" :disabled="disabled" class="min-w-0">
    <ComboboxAnchor as-child>
      <InputGroup data-kind="search-select" :data-disabled="disabled || undefined" :class="cn('bg-card data-[disabled=true]:bg-muted', props.class)">
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <ComboboxInput
          v-bind="$attrs"
          :display-value="shown"
          :placeholder="placeholder"
          data-slot="input-group-control"
          autocomplete="off"
          class="h-full w-full min-w-0 flex-1 truncate rounded-control bg-transparent py-1 ps-2 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:text-muted-foreground md:text-sm"
          @update:model-value="onText"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton v-if="clearable && model !== null && !disabled" size="icon-xs" aria-label="Kosongkan pilihan" title="Kosongkan pilihan" @click.stop="model = null">
            <X aria-hidden="true" />
          </InputGroupButton>
          <ComboboxTrigger v-else as-child>
            <InputGroupButton size="icon-xs" tabindex="-1" aria-label="Buka pilihan" :disabled="disabled">
              <ChevronsUpDown aria-hidden="true" />
            </InputGroupButton>
          </ComboboxTrigger>
        </InputGroupAddon>
        <input v-if="name" type="hidden" :name="name" :value="model ?? ''" :disabled="disabled">
      </InputGroup>
    </ComboboxAnchor>
    <ComboboxPortal>
      <ComboboxContent
        data-slot="combobox-list"
        position="popper"
        align="start"
        :side-offset="4"
        :collision-padding="8"
        :aria-busy="busy || undefined"
        class="z-50 w-(--reka-combobox-trigger-width) min-w-56 overflow-hidden rounded-panel border border-border bg-popover text-popover-foreground shadow-(--shadow-pop)"
      >
        <ComboboxViewport class="max-h-72 overflow-y-auto overscroll-contain p-1">
          <ComboboxEmpty class="px-3 py-4 text-center text-sm text-muted-foreground">
            {{ busy ? 'Mencari…' : emptyText }}
          </ComboboxEmpty>
          <ComboboxItem
            v-for="option in options"
            :key="option.value"
            :value="option.value"
            :text-value="option.label"
            :disabled="option.disabled"
            data-slot="combobox-item"
            class="flex min-h-9 cursor-default items-center gap-2 rounded-control px-2.5 py-1.5 text-sm select-none data-disabled:opacity-50 data-highlighted:bg-accent data-highlighted:text-accent-foreground pointer-coarse:min-h-11"
          >
            <span class="grid min-w-0 flex-1">
              <span class="wrap-anywhere">{{ option.label }}</span>
              <span v-if="option.note" class="text-xs text-muted-foreground wrap-anywhere">{{ option.note }}</span>
            </span>
            <ComboboxItemIndicator><Check class="size-4 text-primary" aria-hidden="true" /></ComboboxItemIndicator>
          </ComboboxItem>
        </ComboboxViewport>
      </ComboboxContent>
    </ComboboxPortal>
  </ComboboxRoot>
</template>
