<script setup lang="ts">
import type { DateValue } from '@internationalized/date'
import type { HTMLAttributes } from 'vue'

import { parseDate } from '@internationalized/date'
import { CalendarDays } from '@lucide/vue'
import { PopoverAnchor } from 'reka-ui'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'

import { Calendar } from '@/components/ui/calendar'
import { InputGroup, InputGroupAddon, InputGroupButton } from '@/components/ui/input-group'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { readDate, showDate, typeDate } from '@/lib/date-field'
import { cn } from '@/lib/utils'

/**
 * A date: type `23/12/2026` or pick it. The model and a normal form get `2026-12-23`. Each field owns its calendar, so two dates side
 * by side (from, to) never open together. A click in the field opens the calendar and leaves the caret where it is, ready to type.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** First and last day that may be chosen, `2026-12-01`. */
  min?: string | null
  max?: string | null
  name?: string
  disabled?: boolean
  class?: HTMLAttributes['class']
}>(), { min: undefined, max: undefined, name: undefined })
const model = defineModel<string | null>({ default: null })

const UNKNOWN = 'Tanggal tidak dikenal. Contoh: 23/12/2026.'
const text = shallowRef(showDate(model.value))
const wrong = shallowRef('')
const open = shallowRef(false)
const field = useTemplateRef<HTMLInputElement>('field')
watch(model, (iso) => {
  if (iso !== readDate(text.value))
    text.value = showDate(iso)
  wrong.value = ''
  field.value?.setCustomValidity('')
})

const day = (iso: string | null | undefined) => (iso && readDate(iso) ? parseDate(readDate(iso)!) : undefined)
const outside = (iso: string) => Boolean((props.min && iso < props.min) || (props.max && iso > props.max))
const chosen = computed({
  get: () => day(model.value),
  set: (value: DateValue | undefined) => {
    model.value = value?.toString() ?? null
    text.value = showDate(model.value)
    open.value = false
    field.value?.focus()
  },
})

let erasing = false
function onBeforeInput(event: Event) {
  erasing = (event as InputEvent).inputType?.startsWith('delete') ?? false
}
function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  const typed = typeDate(input.value, input.selectionStart === input.value.length, erasing)
  if (typed !== input.value)
    input.value = typed
  text.value = typed
  const iso = /\d{4}$/.test(typed) ? readDate(typed) : null
  if (iso && !outside(iso))
    model.value = iso
}
function onLeave() {
  const iso = readDate(text.value)
  const bad = text.value.trim() !== '' && (!iso || outside(iso))
  wrong.value = !bad ? '' : iso ? `Pilih tanggal ${[props.min && `mulai ${showDate(props.min)}`, props.max && `sampai ${showDate(props.max)}`].filter(Boolean).join(' ')}.` : UNKNOWN
  field.value?.setCustomValidity(wrong.value)
  model.value = bad ? null : iso
  if (!bad)
    text.value = showDate(iso)
}

let byButton = false
function onButton() {
  byButton = !open.value
}
function onOpenFocus(event: Event) {
  if (!byButton)
    event.preventDefault() // opened by a click in the field: the caret stays there
  byButton = false
}
/** A click in the field itself is not "outside" its calendar. */
function onOutside(event: CustomEvent<{ originalEvent: Event }>) {
  if ((event.detail.originalEvent.target as Node | null) === field.value)
    event.preventDefault()
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverAnchor as-child>
      <InputGroup data-kind="date" :class="cn('bg-card', props.class)">
        <input
          ref="field"
          placeholder="hh/bb/tttt"
          v-bind="$attrs"
          :value="text"
          data-slot="input-group-control"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :disabled="disabled"
          :aria-invalid="wrong ? 'true' : ($attrs['aria-invalid'] as 'true' | undefined)"
          :title="wrong || undefined"
          class="h-full w-full min-w-0 flex-1 rounded-control bg-transparent px-3 py-1 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:text-muted-foreground md:text-sm numeric"
          @beforeinput="onBeforeInput"
          @input="onInput"
          @blur="onLeave"
          @click="open = true"
          @keydown.enter="onLeave"
          @keydown.esc="open = false"
        >
        <InputGroupAddon align="inline-end">
          <PopoverTrigger as-child>
            <InputGroupButton size="icon-xs" aria-label="Pilih tanggal" title="Pilih tanggal" :disabled="disabled" @click="onButton">
              <CalendarDays aria-hidden="true" />
            </InputGroupButton>
          </PopoverTrigger>
        </InputGroupAddon>
        <input v-if="name" type="hidden" :name="name" :value="model ?? ''" :disabled="disabled">
      </InputGroup>
    </PopoverAnchor>
    <PopoverContent align="start" :collision-padding="8" class="w-auto p-0" aria-label="Kalender" @open-auto-focus="onOpenFocus" @interact-outside="onOutside">
      <Calendar v-model="chosen" locale="id-ID" layout="month-and-year" initial-focus :default-placeholder="chosen ?? day(min)" :min-value="day(min)" :max-value="day(max)" />
    </PopoverContent>
  </Popover>
</template>
