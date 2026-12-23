<script setup lang="ts">
import { Button, Label, Popover, PopoverContent, PopoverTrigger, Switch } from '@aapm/ui-vue'
import { ref, useId } from 'vue'

const id = useId()
const overdue = ref(false)
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button type="button" variant="outline">
        Saring{{ overdue ? ' (1)' : '' }}
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" aria-label="Saringan">
      <div class="field">
        <Label :for="id">Lewat tempo saja</Label>
        <Switch :id="id" v-model="overdue" />
      </div>
    </PopoverContent>
  </Popover>
</template>

<style scoped>
.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
</style>
