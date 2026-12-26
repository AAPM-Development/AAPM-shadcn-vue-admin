<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { dropZone, useWord } from '@/components/aapm/motion/words'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import WordCard from './word-card.vue'

/* A plain estimate for the picture; a real form asks its own rules */
const secret = shallowRef('')
const level = computed(() => {
  const s = secret.value
  return s ? Math.max(1, [s.length >= 8, /[a-z]/.test(s) && /[A-Z]/.test(s), /\d/.test(s), /[^\w\s]/.test(s) || s.length >= 14].filter(Boolean).length) : 0
})
const LEVELS = ['Belum diisi', 'Lemah', 'Cukup', 'Baik', 'Kuat']

const zone = useTemplateRef<HTMLElement>('zone')
const files = shallowRef<string[]>([])
useWord(zone, el => dropZone(el, list => (files.value = list.map(file => file.name))))

const STEPS = ['Data kandang', 'Populasi', 'Pakan', 'Periksa']
const step = shallowRef(1)
const stateOf = (i: number) => (i < step.value ? 'done' : i === step.value ? 'current' : undefined)
</script>

<template>
  <WordCard id="strength" hint="Ketik sandi baru">
    <div class="grid w-full max-w-64 gap-2">
      <Label for="mw-sandi">Sandi baru</Label>
      <Input id="mw-sandi" v-model="secret" type="password" autocomplete="new-password" aria-describedby="mw-sandi-kuat" />
      <div class="mw-strength" :data-level="level" aria-hidden="true">
        <i /><i /><i /><i />
      </div>
      <p id="mw-sandi-kuat" class="text-sm text-muted-foreground" role="status">
        Kekuatan: {{ LEVELS[level] }}
      </p>
    </div>
  </WordCard>
  <WordCard id="drop-zone" hint="Seret foto atau PDF ke sini">
    <label ref="zone" class="mw-drop grid w-full max-w-72 cursor-pointer justify-items-center gap-1.5 px-4 py-6 text-center text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
      <input type="file" class="sr-only" multiple accept="image/*,.pdf">
      <AapmIcon name="cloudUpload" :size="24" class="text-muted-foreground" />
      <span class="font-medium">Seret berkas ke sini, atau pilih</span>
      <span class="text-muted-foreground" role="status">{{ files.length ? files.join(', ') : 'Foto atau PDF' }}</span>
    </label>
  </WordCard>
  <WordCard id="steps" @play="take => (step = take % STEPS.length)">
    <ol class="mw-steps w-full max-w-80">
      <li v-for="(name, i) in STEPS" :key="name" :data-state="stateOf(i)" :aria-current="i === step ? 'step' : undefined">
        {{ name }}
      </li>
    </ol>
  </WordCard>
</template>
