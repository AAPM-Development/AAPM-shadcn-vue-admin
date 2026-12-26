<script setup lang="ts">
import { shakeField } from '@/components/aapm/motion/motion-blur'
import { MorphIcon, RollingNumber } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PinInput, PinInputGroup, PinInputInput } from '@/components/ui/pin-input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'

import WordCard from './word-card.vue'
import SetFields from './words-form-fields.vue'
import SetForms from './words-form-forms.vue'
import WordsFormMore from './words-form-more.vue'

const pin = ref<string[]>([])
const lamp = shallowRef(true)
const age = ref([28])
const trays = shallowRef(12)
const COLORS = [['Hijau', 'bg-(--chart-1)'], ['Jingga', 'bg-(--chart-2)'], ['Biru', 'bg-(--chart-3)'], ['Ungu', 'bg-(--chart-4)'], ['Emas', 'bg-(--chart-5)']] as const
const color = shallowRef(0)
function pick(event: KeyboardEvent, by: number) {
  event.preventDefault()
  color.value = (color.value + by + COLORS.length) % COLORS.length
  ;(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=radio]')[color.value]?.focus()
}
const field = useTemplateRef<HTMLElement>('field')
</script>

<template>
  <WordCard id="floating-label" hint="Isi kolomnya">
    <div class="mw-float w-full max-w-64">
      <Input id="mw-berat" placeholder=" " autocomplete="off" />
      <label for="mw-berat" class="text-sm">Berat bersih (kg)</label>
    </div>
  </WordCard>
  <WordCard id="input-otp" hint="Ketik enam angka">
    <PinInput id="mw-otp" v-model="pin" otp>
      <PinInputGroup>
        <PinInputInput v-for="(n, i) in 6" :key="n" :index="i" :aria-label="`Angka ${n}`" />
      </PinInputGroup>
    </PinInput>
  </WordCard>
  <WordCard id="switch-stretch" hint="Geser sakelarnya">
    <div class="flex items-center gap-3">
      <Switch id="mw-lampu" v-model="lamp" /><Label for="mw-lampu">Lampu kandang</Label>
    </div>
  </WordCard>
  <WordCard id="checkbox-draw" hint="Centang beberapa">
    <div class="grid gap-3">
      <div v-for="t in ['Vaksin ND', 'Vitamin', 'Timbang sampel']" :key="t" class="flex items-center gap-2.5">
        <Checkbox :id="`mw-${t}`" :default-value="t === 'Vitamin'" /><Label :for="`mw-${t}`">{{ t }}</Label>
      </div>
    </div>
  </WordCard>
  <WordCard id="radio-ring" hint="Pilih satu">
    <RadioGroup default-value="Pagi" class="grid gap-3">
      <div v-for="t in ['Pagi', 'Siang', 'Malam']" :key="t" class="flex items-center gap-2.5">
        <RadioGroupItem :id="`mw-${t}`" :value="t" /><Label :for="`mw-${t}`">{{ t }}</Label>
      </div>
    </RadioGroup>
  </WordCard>
  <WordCard id="slider-tooltip" hint="Geser titiknya">
    <div class="grid w-full max-w-64 gap-3">
      <p class="flex items-baseline justify-between text-sm">
        Umur ayam <RollingNumber :value="age[0]!" suffix=" minggu" class="font-semibold" />
      </p>
      <!-- The kit names the root; a screen reader stands on the thumb. -->
      <Slider v-model="age" :min="18" :max="90" @vue:mounted="({ el }) => el?.querySelector('[role=slider]')?.setAttribute('aria-label', 'Umur ayam')" />
    </div>
  </WordCard>
  <WordCard id="number-stepper" hint="Tambah atau kurangi">
    <div class="flex items-center gap-2 rounded-xl border p-1.5">
      <Button variant="ghost" size="icon" aria-label="Kurangi" :disabled="trays <= 0" @click="trays--">
        <MorphIcon name="minus" :size="16" />
      </Button>
      <RollingNumber :value="trays" suffix=" tray" class="min-w-24 text-center text-lg font-semibold" />
      <Button variant="ghost" size="icon" aria-label="Tambah" @click="trays++">
        <MorphIcon name="plus" :size="16" />
      </Button>
    </div>
  </WordCard>
  <WordCard id="color-swatch" hint="Pilih warna">
    <div class="grid justify-items-center gap-3">
      <div role="radiogroup" aria-label="Warna kategori" class="flex gap-3" @keydown.right="pick($event, 1)" @keydown.left="pick($event, -1)">
        <button
          v-for="([name, bg], i) in COLORS" :key="name" type="button" role="radio" :aria-checked="color === i" :aria-label="name" :tabindex="color === i ? 0 : -1"
          class="mw-swatch size-9 rounded-full aapm-focus" :class="bg" @click="color = i"
        />
      </div>
      <p class="text-sm text-muted-foreground">
        {{ COLORS[color]![0] }}
      </p>
    </div>
  </WordCard>
  <WordCard id="listbox-select" hint="Buka daftarnya">
    <Select default-value="a">
      <SelectTrigger class="w-52" aria-label="Kandang">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="k in ['a', 'b', 'c', 'd']" :key="k" :value="k">
          Kandang {{ k.toUpperCase() }}
        </SelectItem>
      </SelectContent>
    </Select>
  </WordCard>
  <WordCard id="shake" @play="shakeField(field)">
    <div ref="field" data-slot="field" class="grid w-full max-w-64 gap-2">
      <Label for="mw-shake">Berat kotor</Label>
      <Input id="mw-shake" model-value="-12" aria-invalid="true" aria-describedby="mw-shake-e" />
      <p id="mw-shake-e" class="text-sm text-destructive">
        Berat tidak boleh kurang dari nol.
      </p>
    </div>
  </WordCard>
  <WordsFormMore />
  <SetFields />
  <SetForms />
</template>
