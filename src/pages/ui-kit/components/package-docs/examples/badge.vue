<script setup lang="ts">
import { Badge, Button } from '@aapm/ui-vue'
import { ref } from 'vue'

const reviewed = ref(false)
</script>

<template>
  <div class="example">
    <p role="status">
      <Badge as="span" :variant="reviewed ? 'default' : 'outline'">
        {{ reviewed ? 'Ditinjau' : 'Menunggu tinjauan' }}
      </Badge>
    </p>
    <Button type="button" variant="outline" @click="reviewed = !reviewed">
      {{ reviewed ? 'Batalkan tinjauan' : 'Tandai ditinjau' }}
    </Button>
  </div>
</template>

<style scoped>
.example {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
}
</style>
