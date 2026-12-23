<script setup lang="ts">
import { Button, DateInput, focusFirstError, FormActions, FormCard, FormGrid, FormItem, Input, NumberInput, Textarea } from '@aapm/ui-vue'
import { computed, nextTick, reactive, ref } from 'vue'

const form = ref<HTMLFormElement>()
const values = reactive({ name: '', date: null as string | null, amount: null as number | null, note: '' })
const tried = ref(false)
const saved = ref(false)
const errors = computed(() => ({
  name: tried.value && !values.name.trim() ? 'Isi nama pemasok.' : null,
  date: tried.value && !values.date ? 'Isi tanggal.' : null,
}))

async function save() {
  tried.value = true
  await nextTick()
  saved.value = !focusFirstError(form.value)
}
</script>

<template>
  <form ref="form" class="example" novalidate @submit.prevent="save">
    <FormCard title="Uang muka">
      <FormGrid>
        <FormItem v-slot="field" label="Pemasok" required :error="errors.name">
          <Input v-bind="field" v-model="values.name" autocomplete="off" />
        </FormItem>
        <FormItem v-slot="field" label="Tanggal" span="short" required :error="errors.date">
          <DateInput v-bind="field" v-model="values.date" />
        </FormItem>
        <FormItem v-slot="field" label="Nominal" span="short" hint="Boleh dikosongkan.">
          <NumberInput v-bind="field" v-model="values.amount" kind="currency" />
        </FormItem>
        <FormItem v-slot="field" label="Catatan" span="full">
          <Textarea v-bind="field" v-model="values.note" rows="2" />
        </FormItem>
      </FormGrid>
      <FormActions>
        <template #status>
          {{ saved ? 'Tersimpan.' : '' }}
        </template>
        <Button type="reset" variant="outline" @click="tried = saved = false">
          Batal
        </Button>
        <Button type="submit">
          Simpan
        </Button>
      </FormActions>
    </FormCard>
  </form>
</template>

<style scoped>
.example {
  width: 100%;
}
</style>
