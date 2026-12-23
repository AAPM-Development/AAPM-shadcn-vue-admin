<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'

import type { NumberFieldView, NumberKind } from '@/lib/number-field'

import { InputGroup, InputGroupAddon, InputGroupText } from '@/components/ui/input-group'
import { editNumber, leaveNumber, numberFieldOptions, plainNumber, showNumber } from '@/lib/number-field'
import { cn } from '@/lib/utils'

/**
 * A number the Indonesian way: `Rp 1.000.000,00` on screen, `1000000` in the model and in the form that is sent.
 *
 *   <NumberInput v-model="amount" kind="currency" name="amount" />    amount: number | null
 *   <NumberInput v-model.string="amount" kind="currency" />           amount: '1500000.5', digit for digit
 *
 * Typing groups the thousands as it goes; a "." from the number pad is the decimal mark until a third digit behind it shows it
 * stood for thousands. Leaving a money field writes its cents (`,00`).
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  /** `currency`: Rp and two decimals. `quantity`: the decimals it has. `percent`: with %. `integer`: whole numbers. */
  kind?: NumberKind
  /** Most decimals. */
  digits?: number
  negative?: boolean
  /** In front of the figure; `Rp` for a currency. */
  prefix?: string
  /** Behind it: `kg`, `butir`; `%` for a percentage. */
  suffix?: string
  /** Sends the plain figure (`1500000.5`) with a normal form. */
  name?: string
  disabled?: boolean
  class?: HTMLAttributes['class']
}>(), { kind: 'quantity', digits: undefined, prefix: undefined, suffix: undefined, name: undefined })

const [model, modifiers] = defineModel<number | string | null, 'string'>({ default: null })

const options = computed(() => numberFieldOptions(props.kind, props.digits, props.negative))
const before = computed(() => props.prefix ?? (props.kind === 'currency' ? 'Rp' : ''))
const behind = computed(() => props.suffix ?? (props.kind === 'percent' ? '%' : ''))

const view = shallowRef<NumberFieldView>({ text: showNumber(model.value, options.value), caret: 0 })
const plain = computed(() => plainNumber(view.value.text))
const field = useTemplateRef<HTMLInputElement>('field')

/** The model as this field would write it: `"1500000.50"` and `1500000.5` are the same amount. */
const given = (value: number | string | null | undefined) => plainNumber(showNumber(value, { ...options.value, digits: 20 }))
watch([model, options], ([value]) => {
  if (given(value) !== plain.value)
    view.value = { text: showNumber(value, options.value), caret: 0 }
})

function write(next: NumberFieldView) {
  view.value = next
  const text = plain.value
  if (text !== given(model.value))
    model.value = modifiers.string ? text : text === '' ? null : Number(text)
}

let backward = true
function onBeforeInput(event: Event) {
  backward = !(event as InputEvent).inputType?.includes('Forward')
}
function onSelect(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value === view.value.text)
    view.value = { ...view.value, caret: input.selectionStart ?? view.value.caret }
}
function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  const next = editNumber(view.value, input.value, input.selectionStart ?? input.value.length, options.value, backward)
  input.value = next.text
  input.setSelectionRange(next.caret, next.caret)
  write(next)
}
function onLeave() {
  const text = leaveNumber(view.value.text, options.value)
  write({ text, caret: text.length })
}

// A value typed before the page was hydrated, or restored by the browser on Back.
onMounted(() => {
  const input = field.value
  if (input && input.value && input.value !== view.value.text) {
    const next = editNumber({ text: '', caret: 0 }, input.value, input.value.length, options.value)
    write({ text: leaveNumber(next.text, options.value), caret: 0 })
  }
})
</script>

<template>
  <InputGroup data-kind="number" :data-disabled="disabled || undefined" :class="cn('bg-card data-[disabled=true]:bg-muted', props.class)">
    <InputGroupAddon v-if="before">
      <InputGroupText>{{ before }}</InputGroupText>
    </InputGroupAddon>
    <input
      ref="field"
      v-bind="$attrs"
      :value="view.text"
      data-slot="input-group-control"
      type="text"
      autocomplete="off"
      :inputmode="options.digits > 0 ? 'decimal' : 'numeric'"
      :disabled="disabled"
      class="h-full w-full min-w-0 flex-1 rounded-control bg-transparent px-3 py-1 text-end text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:text-muted-foreground md:text-sm numeric"
      @beforeinput="onBeforeInput"
      @input="onInput"
      @keyup="onSelect"
      @click="onSelect"
      @blur="onLeave"
      @keydown.enter="onLeave"
    >
    <InputGroupAddon v-if="behind" align="inline-end">
      <InputGroupText>{{ behind }}</InputGroupText>
    </InputGroupAddon>
    <input v-if="name" type="hidden" :name="name" :value="plain" :disabled="disabled">
  </InputGroup>
</template>
