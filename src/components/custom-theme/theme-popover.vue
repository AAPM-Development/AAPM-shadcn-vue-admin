<script setup lang="ts">
import { PaintbrushIcon } from '@lucide/vue'
import { useColorMode } from '@vueuse/core'
import { storeToRefs } from 'pinia'

import type { Radius } from '@/constants/themes'
import type { SidebarTone } from '@/stores/sidebar-config'

import SegmentedControl from '@/components/aapm/segmented-control.vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { CONTENT_LAYOUTS, RADIUS, THEME_PRIMARY_COLORS } from '@/constants/themes'
import { useSidebarConfigStore } from '@/stores/sidebar-config'
import { useThemeStore } from '@/stores/theme'

import SettingRow from './setting-row.vue'
import UiSound from './ui-sound.vue'

/** How the app looks for this user, on this device. */
const { theme, radius, contentLayout } = storeToRefs(useThemeStore())
const { navigationMode, tone } = storeToRefs(useSidebarConfigStore())
const mode = useColorMode({ emitAuto: true })

const MODES: { value: 'light' | 'dark' | 'auto', label: string }[] = [
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
  { value: 'auto', label: 'Sistem' },
]
const TONES: { value: SidebarTone, label: string }[] = [
  { value: 'dark', label: 'Gelap' },
  { value: 'theme', label: 'Ikut tema' },
]
const MENUS = [
  { value: 'collapsible' as const, label: 'Bertingkat' },
  { value: 'vercel' as const, label: 'Satu per satu' },
]
const corner = computed({
  get: () => String(radius.value),
  set: value => (radius.value = Number(value) as Radius),
})
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="outline" size="icon-sm" aria-label="Pengaturan tampilan" title="Pengaturan tampilan">
        <PaintbrushIcon />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" :collision-padding="12" class="grid max-h-(--reka-popover-content-available-height) w-[min(21rem,calc(100vw-1.5rem))] gap-4 overflow-y-auto">
      <div>
        <h2 class="font-semibold">
          Pengaturan tampilan
        </h2>
        <p class="text-xs text-muted-foreground">
          Tersimpan di perangkat ini.
        </p>
      </div>
      <SettingRow label="Mode warna">
        <SegmentedControl v-model="mode" block label="Mode warna" :options="MODES" />
      </SettingRow>
      <SettingRow label="Sidebar">
        <SegmentedControl v-model="tone" block label="Sidebar" :options="TONES" />
      </SettingRow>
      <SettingRow label="Menu">
        <SegmentedControl v-model="navigationMode" block label="Menu" :options="MENUS" />
      </SettingRow>
      <SettingRow label="Lebar halaman">
        <SegmentedControl v-model="contentLayout" block label="Lebar halaman" :options="[...CONTENT_LAYOUTS]" />
      </SettingRow>
      <SettingRow label="Sudut">
        <SegmentedControl v-model="corner" block label="Sudut" :options="RADIUS.map(r => ({ value: String(r), label: String(r).replace('.', ',') }))" />
      </SettingRow>
      <SettingRow label="Warna aksen">
        <div role="radiogroup" aria-label="Warna aksen" class="flex flex-wrap gap-1.5">
          <button
            v-for="color in THEME_PRIMARY_COLORS"
            :key="color.theme"
            type="button"
            role="radio"
            :aria-checked="theme === color.theme"
            :aria-label="color.label"
            :title="color.label"
            class="grid size-8 place-items-center rounded-full border border-transparent aapm-motion aapm-focus hover:bg-muted aria-checked:border-foreground"
            @click="theme = color.theme"
          >
            <span class="size-5 rounded-full bg-(--swatch)" :style="{ '--swatch': color.primaryColor }" />
          </button>
        </div>
      </SettingRow>
      <UiSound />
    </PopoverContent>
  </Popover>
</template>
