<script setup lang="ts">
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { useWord } from '@/components/aapm/motion/words'
import { autoGrow, charLimit, clearable, fieldState, peekPassword, rating, selectAll, tagInput } from '@/components/aapm/motion/words/fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import WordCard from './word-card.vue'

const STAR = 'M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z'
const stars = useTemplateRef<HTMLElement>('stars')
useWord(stars, el => rating(el))

const tags = useTemplateRef<HTMLElement>('tags')
useWord(tags, el => tagInput(el, { tags: ['Jagung', 'Dedak'] }))

const secretField = useTemplateRef<HTMLElement>('secretField')
useWord(secretField, el => peekPassword(el.querySelector('input')!, el.querySelector('button')!))

/* A code that has to be free: the answer comes from a pretend server */
const TAKEN = ['UD01', 'CV02']
const checked = useTemplateRef<HTMLElement>('checked')
const code = shallowRef('')
let round = 0
async function check() {
  const mine = ++round
  const value = code.value.trim().toUpperCase()
  if (!value) {
    fieldState(checked.value!, 'idle')
    return
  }
  fieldState(checked.value!, 'checking')
  await new Promise(resolve => setTimeout(resolve, 900))
  if (mine === round && checked.value)
    fieldState(checked.value, TAKEN.includes(value) ? 'invalid' : 'valid', TAKEN.includes(value) ? `${value} sudah dipakai pemasok lain` : `${value} bisa dipakai`)
}

const limited = useTemplateRef<HTMLElement>('limited')
useWord(limited, el => charLimit(el.querySelector('textarea')!, el.querySelector<HTMLElement>('[data-counter]')!))

const growing = useTemplateRef<HTMLElement>('growing')
useWord(growing, el => autoGrow(el.querySelector('textarea')!, { maxRows: 5 }))

const search = useTemplateRef<HTMLElement>('search')
const wanted = shallowRef('Kandang B')
useWord(search, el => clearable(el.querySelector('input')!))

const picks = useTemplateRef<HTMLElement>('picks')
useWord(picks, (el) => {
  const [master, ...boxes] = [...el.querySelectorAll('input')]
  return selectAll(master!, boxes)
})
</script>

<template>
  <WordCard id="rating" hint="Pilih satu bintang">
    <fieldset ref="stars" class="mw-rating flex-col gap-1">
      <legend class="mb-1 text-center text-sm">
        Mutu telur dari UD Sumber Telur
      </legend>
      <span class="flex"><label v-for="n in 5" :key="n"><input type="radio" name="mw-mutu" :value="n" :aria-label="`${n} bintang`" :checked="n === 3"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" /></svg></label></span>
      <span data-mw-rating-text class="numeric text-sm text-muted-foreground">3 dari 5</span>
    </fieldset>
  </WordCard>

  <WordCard id="tag-input" hint="Ketik, lalu Enter atau koma">
    <div class="grid w-full max-w-72 gap-2">
      <Label for="mw-bahan">Bahan campuran</Label>
      <div ref="tags" class="mw-tags text-sm" data-name="bahan[]">
        <input id="mw-bahan" autocomplete="off" placeholder="Tambah bahan">
      </div>
    </div>
  </WordCard>

  <WordCard id="peek-password" hint="Tekan ikon mata">
    <div class="grid w-full max-w-64 gap-2">
      <Label for="mw-sandi">Sandi</Label>
      <div ref="secretField" class="relative">
        <Input id="mw-sandi" type="password" default-value="panen-pagi-42" autocomplete="off" class="pe-10" />
        <Button size="icon-sm" variant="ghost" class="absolute end-0.5 top-0.5" />
      </div>
    </div>
  </WordCard>

  <WordCard id="field-check" hint="Ketik UD01, lalu kode lain">
    <div class="grid w-full max-w-64 gap-2 self-start pt-6">
      <Label for="mw-kode">Kode pemasok</Label>
      <div ref="checked" class="mw-field">
        <Input id="mw-kode" v-model="code" autocomplete="off" class="pe-10 uppercase" maxlength="6" @update:model-value="check" />
        <span data-mw-slot class="absolute end-2.5 top-2"><WaitRing data-mw-busy kind="pure" class="size-5" /></span>
      </div>
      <p class="text-sm text-muted-foreground">
        Dipakai di setiap faktur.
      </p>
    </div>
  </WordCard>

  <WordCard id="char-limit" hint="Ketik sampai penuh">
    <div ref="limited" class="grid w-full max-w-72 gap-2">
      <Label for="mw-sms">Pesan untuk sopir</Label>
      <Textarea id="mw-sms" maxlength="60" default-value="Tolong masuk lewat gerbang barat" class="min-h-20" />
      <span data-counter class="justify-self-end" />
    </div>
  </WordCard>

  <WordCard id="auto-grow" hint="Tekan Enter beberapa kali">
    <div ref="growing" class="grid w-full max-w-72 content-start gap-2 self-start pt-2">
      <Label for="mw-catatan">Catatan kandang</Label>
      <Textarea id="mw-catatan" default-value="Ayam di sisi utara lebih tenang sejak kipas diganti." />
      <Button size="sm" class="justify-self-start">
        Simpan
      </Button>
    </div>
  </WordCard>

  <WordCard id="clearable" hint="Tekan silang atau Esc">
    <div class="grid w-full max-w-64 gap-2">
      <Label for="mw-saring">Saring kandang</Label>
      <div ref="search">
        <Input id="mw-saring" v-model="wanted" autocomplete="off" />
      </div>
      <p class="text-sm text-muted-foreground" role="status">
        {{ wanted ? `Menampilkan "${wanted}"` : 'Menampilkan semua kandang' }}
      </p>
    </div>
  </WordCard>

  <WordCard id="check-mixed" hint="Centang satu, lalu semua">
    <ul ref="picks" class="grid gap-2.5 text-sm">
      <li><label class="flex items-center gap-2.5 font-medium"><input type="checkbox" class="mw-check">Semua kandang</label></li>
      <li v-for="(name, i) in ['Kandang A', 'Kandang B', 'Kandang C', 'Kandang D']" :key="name" class="ps-6">
        <label class="flex items-center gap-2.5"><input type="checkbox" class="mw-check" :checked="i === 1">{{ name }}</label>
      </li>
    </ul>
  </WordCard>
</template>
