<script setup lang="ts">
import { Label, Switch } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const enabled = ref(false)
</script>

<template>
  <div class="example">
    <div class="field">
      <Switch :id="id" v-model="enabled">
        <template #thumb="{ checked }">
          <span class="indicator" aria-hidden="true">{{ checked ? '✓' : '' }}</span>
        </template>
      </Switch>
      <Label :for="id">Notifikasi email</Label>
    </div>
    <p role="status">
      {{ enabled ? 'Aktif' : 'Nonaktif' }}
    </p>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  gap: 0.75rem;
}
.field {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}
.indicator {
  display: block;
  color: var(--primary);
  font-size: 0.65rem;
  text-align: center;
}
</style>
