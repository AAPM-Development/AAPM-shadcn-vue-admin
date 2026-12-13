<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'

import { labelOf, notifySubmitted, rowsOf } from '@/components/aapm/feedback/submit-preview'
import { useBlockedFeedback } from '@/components/aapm/motion/use-blocked-feedback'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { FormItem } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import type { Task } from '../data/schema'
import type { TaskValidator } from '../validators/task.validator'

import { labels, priorities, statuses } from '../data/data'
import { taskValidator } from '../validators/task.validator'

const props = defineProps<{
  task: Task | null
}>()
const emits = defineEmits<{
  close: []
}>()

function getInitialValues(task: Task | null): TaskValidator {
  return {
    title: task ? task.title : '',
    status: task ? task.status : 'backlog',
    label: task ? task.label : 'feature',
    priority: task ? task.priority : 'medium',
  }
}

const blockedRoot = useTemplateRef<HTMLElement>('blockedRoot')
const { submitWith } = useBlockedFeedback(blockedRoot)

const TASK_LABELS = {
  title: 'Judul',
  status: 'Status',
  label: 'Label',
  priority: 'Prioritas',
}

const form = useForm({
  defaultValues: getInitialValues(props.task),
  validators: {
    onSubmit: taskValidator,
    onBlur: taskValidator,
  },
  onSubmit: ({ value }) => {
    notifySubmitted(rowsOf({ ...value, status: labelOf(statuses, value.status), label: labelOf(labels, value.label), priority: labelOf(priorities, value.priority) }, TASK_LABELS))
    emits('close')
  },
})
const submit = submitWith(form)

watch(() => props.task, (task) => {
  form.reset(getInitialValues(task), { keepDefaultValues: true })
})
</script>

<template>
  <div>
    <form ref="blockedRoot" class="w-2/3 space-y-6" @submit.prevent="submit">
      <form.Field name="title">
        <template #default="{ field, state }">
          <FormItem>
            <Label for="task-title">Judul</Label>
            <Input
              id="task-title"
              type="text"
              placeholder="Judul tugas"
              :model-value="field.state.value"
              @input="field.handleChange($event.target.value)"
              @blur="field.handleBlur"
            />
            <FieldError :errors="state.meta.errors" />
          </FormItem>
        </template>
      </form.Field>

      <form.Field name="status">
        <template #default="{ field, state }">
          <FormItem>
            <Label for="task-status">status</Label>
            <Select
              :model-value="field.state.value"
              @update:model-value="(v) => field.handleChange(v as string)"
            >
              <SelectTrigger id="task-status" class="w-[180px]">
                <SelectValue placeholder="Pilih status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem v-for="status in statuses" :key="status.value" :value="status.value">
                    <div class="flex items-center gap-2">
                      <component :is="status.icon" class="size-4 shrink-0" />
                      {{ status.label }}
                    </div>
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldError :errors="state.meta.errors" />
          </FormItem>
        </template>
      </form.Field>

      <form.Field name="label">
        <template #default="{ field, state }">
          <FormItem>
            <Label>label</Label>
            <RadioGroup
              class="flex flex-col space-y-1"
              :model-value="field.state.value"
              @update:model-value="(v) => field.handleChange(v as string)"
            >
              <FormItem
                v-for="label in labels" :key="label.value"
                class="flex items-center space-y-0 gap-x-3"
              >
                <RadioGroupItem :id="`task-label-${label.value}`" :value="label.value" />
                <Label :for="`task-label-${label.value}`" class="font-normal">
                  {{ label.label }}
                </Label>
              </FormItem>
            </RadioGroup>
            <FieldError :errors="state.meta.errors" />
          </FormItem>
        </template>
      </form.Field>
      <form.Field name="priority">
        <template #default="{ field, state }">
          <FormItem>
            <Label>priority</Label>
            <RadioGroup
              class="flex flex-col space-y-1"
              :model-value="field.state.value"
              @update:model-value="(v) => field.handleChange(v as string)"
            >
              <FormItem
                v-for="priority in priorities" :key="priority.value"
                class="flex items-center space-y-0 gap-x-3"
              >
                <RadioGroupItem :id="`task-priority-${priority.value}`" :value="priority.value" />
                <Label :for="`task-priority-${priority.value}`" class="font-normal">
                  {{ priority.label }}
                </Label>
              </FormItem>
            </RadioGroup>
            <FieldError :errors="state.meta.errors" />
          </FormItem>
        </template>
      </form.Field>

      <Button type="submit">
        Simpan
      </Button>
    </form>
  </div>
</template>
