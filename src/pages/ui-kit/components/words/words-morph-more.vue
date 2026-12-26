<script setup lang="ts">
import { useColorMode } from '@vueuse/core'

import { illustrations } from '@/components/aapm/kit/illustrations'
import { MorphIcon, revealFrom, useWord, zoom } from '@/components/aapm/motion/words'
import { Button } from '@/components/ui/button'
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from '@/components/ui/navigation-menu'

import WordCard from './word-card.vue'

/* The real theme of the app: the page opens in its other one from the button */
const { store, state } = useColorMode()
const dark = computed(() => state.value === 'dark')
function switchTheme(event: MouseEvent) {
  void revealFrom(event.currentTarget as HTMLElement, async () => {
    store.value = dark.value ? 'light' : 'dark'
    await nextTick()
  })
}

const MENUS = [
  { name: 'Produk', wide: true, links: [['ERP', 'Pembelian, gudang, dan keuangan'], ['Farm Monitoring', 'Kandang dan produksi harian'], ['SDM', 'Cuti, lembur, dan penggajian']] },
  { name: 'Solusi', wide: false, links: [['Peternakan layer', 'Dari DOC sampai telur']] },
  { name: 'Bantuan', wide: false, links: [['Panduan', 'Langkah demi langkah'], ['Hubungi kami', 'Senin sampai Sabtu']] },
] as const

const photo = useTemplateRef<HTMLImageElement>('photo')
useWord(photo, zoom)
</script>

<template>
  <WordCard id="reveal-from" hint="Tekan tombolnya">
    <Button variant="outline" @click="switchTheme">
      <MorphIcon :name="dark ? 'moon' : 'sun'" :size="18" />{{ dark ? 'Tema gelap' : 'Tema terang' }}
    </Button>
  </WordCard>
  <WordCard id="menu-morph" hint="Arahkan ke tiap menu">
    <NavigationMenu class="self-start">
      <NavigationMenuList>
        <NavigationMenuItem v-for="menu in MENUS" :key="menu.name">
          <NavigationMenuTrigger>{{ menu.name }}</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul class="grid gap-0.5" :class="menu.wide ? 'w-60' : 'w-44'">
              <li v-for="[title, text] in menu.links" :key="title">
                <NavigationMenuLink href="#kata-menu-morph" @click.prevent>
                  <span class="font-medium">{{ title }}</span>
                  <span class="text-xs text-muted-foreground">{{ text }}</span>
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  </WordCard>
  <WordCard id="zoom" hint="Tekan fotonya">
    <figure class="grid justify-items-center gap-2 text-sm text-muted-foreground">
      <img ref="photo" :src="illustrations.produksi" alt="Ilustrasi produksi telur" width="144" height="96" data-zoom-width="640" class="h-24 w-36 rounded-lg border bg-muted object-cover aapm-focus">
      <figcaption>Produksi, 14 Desember</figcaption>
    </figure>
  </WordCard>
</template>
