<script setup lang="ts">
import { computed } from 'vue'

import type { ComponentPart } from './reference/types'

const props = defineProps<{ part: ComponentPart }>()

const sections = computed(() => [
  { key: 'props', title: 'Props', empty: 'Tidak ada prop khusus.', rows: props.part.props ?? [] },
  { key: 'slots', title: 'Slots', empty: 'Tidak ada slot.', rows: props.part.slots ?? [] },
  { key: 'events', title: 'Events', empty: 'Tidak ada event khusus.', rows: props.part.events ?? [] },
])
</script>

<template>
  <div class="grid min-w-0 gap-5">
    <section v-for="section in sections" :key="section.key" :aria-label="section.title" class="min-w-0 space-y-2">
      <h4 class="text-sm font-semibold">
        {{ section.title }}
      </h4>
      <table v-if="section.rows.length" class="w-full table-fixed text-start text-sm/5">
        <caption class="sr-only">
          {{ section.title }} {{ part.name }}
        </caption>
        <thead class="border-b border-border text-xs text-muted-foreground">
          <tr>
            <th scope="col" class="w-[44%] pb-2 pr-3 text-start font-medium">
              Nama dan tipe
            </th>
            <th scope="col" class="pb-2 text-start font-medium">
              Keterangan
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border/65">
          <tr v-for="[name, type, description, defaultValue] in section.rows" :key="name" class="align-top">
            <th scope="row" class="py-2 pr-3 text-start font-normal wrap-anywhere">
              <code class="font-mono text-xs font-semibold">{{ name }}</code>
              <span class="block font-mono text-xs text-muted-foreground">{{ type }}</span>
            </th>
            <td class="py-2 wrap-anywhere">
              <span>{{ description }}</span>
              <span v-if="defaultValue" class="mt-0.5 block text-xs text-muted-foreground">
                Bawaan: <code>{{ defaultValue }}</code>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="text-sm text-muted-foreground">
        {{ section.empty }}
      </p>
    </section>

    <section aria-label="Keyboard" class="space-y-2">
      <h4 class="text-sm font-semibold">
        Keyboard
      </h4>
      <dl v-if="part.keyboard?.length" class="divide-y divide-border/65 rounded-md border border-border">
        <div v-for="[keys, description] in part.keyboard" :key="keys" class="grid gap-1.5 px-3 py-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <dt class="min-w-0">
            <kbd class="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground wrap-anywhere">{{ keys }}</kbd>
          </dt>
          <dd class="text-sm/5">
            {{ description }}
          </dd>
        </div>
      </dl>
      <p v-else class="text-sm text-muted-foreground">
        Bagian ini tidak memiliki interaksi keyboard sendiri.
      </p>
    </section>
  </div>
</template>
