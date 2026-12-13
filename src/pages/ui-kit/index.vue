<script setup lang="ts">
import { prefersReducedMotion } from '@/components/aapm/motion/easing'
import { BasicPage } from '@/components/global-layout'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { scrollToAnchorWhenStable } from '@/composables/use-anchor-scroll'
import { getLenis } from '@/plugins/smooth-scroll/setup'

import type { KitTab } from './components/kit-anchors'

import webRecipes from '../../../packages/aapm-theme/src/web/recipes.json'
import { KIT_ANCHOR_TAB, KIT_WEB_ANCHOR_FILES } from './components/kit-anchors'
import KitCapabilities from './components/kit-capabilities.vue'
import KitCharts from './components/kit-charts.vue'
import KitControls from './components/kit-controls.vue'
import KitData from './components/kit-data.vue'
import KitErp from './components/kit-erp.vue'
import KitIdentity from './components/kit-identity.vue'
import KitLifecycle from './components/kit-lifecycle.vue'
import KitNavigation from './components/kit-navigation.vue'
import KitOverlays from './components/kit-overlays.vue'
import KitTones from './components/kit-tones.vue'
import KitWebDocs from './components/kit-web-docs.vue'
import KitPackageDocs from './components/package-docs/kit-package-docs.vue'

const TABS = [
  { value: 'kontrol', label: 'Kontrol & input' },
  { value: 'navigasi', label: 'Navigasi & overlay' },
  { value: 'shell', label: 'Shell & konteks' },
  { value: 'data', label: 'Tabel & visual' },
  { value: 'erp', label: 'Komponen ERP' },
  { value: 'siklus', label: 'Siklus & keputusan' },
  { value: 'identitas', label: 'Identitas & sesi' },
  { value: 'kapabilitas', label: 'Kapabilitas' },
] as const satisfies readonly { value: KitTab, label: string }[]
const tab = shallowRef<KitTab>('kontrol')

const route = useRoute()
const router = useRouter()
const galleryAnchor = computed(() => {
  const id = route.hash.slice(1)
  return Object.hasOwn(KIT_ANCHOR_TAB, id) ? id : ''
})
const isGallery = computed(() => route.hash === '#galeri' || Boolean(galleryAnchor.value))
const webAnchors = new Set([...Object.keys(KIT_WEB_ANCHOR_FILES), ...webRecipes.map(({ id }) => `web-${id}`)])
const webAnchor = computed(() => webAnchors.has(route.hash.slice(1)) ? route.hash.slice(1) : '')

function changeGalleryTab(value: string | number) {
  const selected = TABS.find(item => item.value === value)
  if (!selected || selected.value === tab.value)
    return
  tab.value = selected.value
  if (galleryAnchor.value)
    void router.replace({ hash: '#galeri' })
}

async function openAnchor(hash: string) {
  if (!hash)
    return
  tab.value = KIT_ANCHOR_TAB[hash]!
  await nextTick()
  // Lenis owns the window scroll when active; 128px clears the sticky header and the tab strip.
  await scrollToAnchorWhenStable(hash, { scroller: getLenis(), offset: 128, reducedMotion: prefersReducedMotion() })
}
watch(galleryAnchor, openAnchor, { immediate: true })
watch(() => webAnchor.value || (route.hash === '#galeri' ? 'galeri' : ''), async (id) => {
  if (!id)
    return
  await nextTick()
  await scrollToAnchorWhenStable(id, { scroller: getLenis(), offset: 80, reducedMotion: prefersReducedMotion() })
}, { immediate: true })

/** On narrow screens the tab strip scrolls; keep the active tab in view. */
watch(tab, async () => {
  await nextTick()
  document.querySelector('[data-aapm-kit-tabs] [data-slot="tabs-trigger"][data-state="active"]')
    ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
})
</script>

<template>
  <BasicPage
    title="UI Kit AAPM"
    description="Dokumentasi komponen Vue, panduan lintas stack, dan galeri pola ERP AAPM."
  >
    <nav aria-label="Bagian UI Kit" class="mb-6 flex flex-wrap gap-x-3 border-b border-border text-sm sm:gap-x-6">
      <RouterLink v-slot="{ href, navigate }" :to="{ hash: '' }" custom>
        <a
          :href="href"
          :aria-current="!isGallery && !webAnchor ? 'page' : undefined"
          class="aapm-focus border-b-2 border-transparent px-1 py-3 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
          @click.stop="navigate"
        >
          Komponen Vue
        </a>
      </RouterLink>
      <RouterLink v-slot="{ href, navigate }" :to="{ hash: '#lintas-stack' }" custom>
        <a
          :href="href"
          :aria-current="webAnchor ? 'page' : undefined"
          class="aapm-focus border-b-2 border-transparent px-1 py-3 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
          @click.stop="navigate"
        >
          Lintas stack
        </a>
      </RouterLink>
      <RouterLink v-slot="{ href, navigate }" :to="{ hash: '#galeri' }" custom>
        <a
          :href="href"
          :aria-current="isGallery ? 'page' : undefined"
          class="aapm-focus border-b-2 border-transparent px-1 py-3 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
          @click.stop="navigate"
        >
          Galeri ERP
        </a>
      </RouterLink>
    </nav>

    <KitWebDocs v-if="webAnchor" />
    <KitPackageDocs v-else-if="!isGallery" />

    <Tabs v-else id="galeri" :model-value="tab" class="w-full" @update:model-value="changeGalleryTab">
      <div class="sticky top-14 z-20 -mx-4 bg-background/85 px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div class="overflow-x-auto" data-aapm-kit-tabs>
          <TabsList>
            <TabsTrigger v-for="t in TABS" :key="t.value" :value="t.value">
              {{ t.label }}
            </TabsTrigger>
          </TabsList>
        </div>
      </div>
      <TabsContent value="kontrol" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitControls />
      </TabsContent>
      <TabsContent value="navigasi" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitOverlays />
      </TabsContent>
      <TabsContent value="shell" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitNavigation />
      </TabsContent>
      <TabsContent value="data" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitTones />
        <KitData />
        <KitCharts />
      </TabsContent>
      <TabsContent value="erp" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitErp />
      </TabsContent>
      <TabsContent value="siklus" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitLifecycle />
      </TabsContent>
      <TabsContent value="identitas" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitIdentity />
      </TabsContent>
      <TabsContent value="kapabilitas" class="grid min-w-0 grid-cols-1 gap-4 pt-2">
        <KitCapabilities />
      </TabsContent>
    </Tabs>
  </BasicPage>
</template>

<route lang="yaml">
meta:
  title: 'Komponen'
  icon: 'components'
  permission: 'system.design'
</route>
