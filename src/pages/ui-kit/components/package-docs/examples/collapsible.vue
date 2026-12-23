<script setup lang="ts">
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from '@aapm/ui-vue'
</script>

<template>
  <Collapsible v-slot="{ open }" class="example">
    <CollapsibleTrigger as-child>
      <Button type="button" variant="outline">
        {{ open ? 'Sembunyikan rincian' : 'Tampilkan rincian' }}
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent>
      <p>Diterima 21/12/2026 oleh Gudang pakan.</p>
    </CollapsibleContent>
  </Collapsible>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  width: min(100%, 22rem);
}
</style>
