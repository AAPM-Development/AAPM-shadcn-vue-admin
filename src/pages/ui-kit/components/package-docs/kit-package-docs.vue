<script setup lang="ts">
import type { Component } from 'vue'

import { computed, defineAsyncComponent, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { prefersReducedMotion } from '@/components/aapm/motion/easing'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { scrollToAnchorWhenStable } from '@/composables/use-anchor-scroll'
import { getLenis } from '@/plugins/smooth-scroll/setup'

import CodeSample from './code-sample.vue'
import PartReference from './part-reference.vue'
import { filterPackageSections, PACKAGE_FAMILIES } from './reference'

const route = useRoute()
const router = useRouter()

const DEFAULT_FAMILY = PACKAGE_FAMILIES.find(item => item.id === 'button')!
const family = computed(() => PACKAGE_FAMILIES.find(item => route.hash === familyHash(item.id)) ?? DEFAULT_FAMILY)
const query = shallowRef('')
const searchInput = useTemplateRef<HTMLInputElement>('searchInput')
const sections = computed(() => filterPackageSections(query.value))
const matchCount = computed(() => sections.value.reduce((count, section) => count + section.families.length, 0))
const selectedInResults = computed(() => sections.value.some(section => section.families.some(item => item.id === family.value.id)))
const examplePath = computed(() => `./examples/${family.value.id}.vue`)
const exampleFiles = import.meta.glob<Component>('./examples/*.vue', { import: 'default' })
const examples = Object.fromEntries(Object.entries(exampleFiles).map(([path, load]) => [path, defineAsyncComponent(load)]))
const code = import.meta.glob<string>('./examples/*.vue', { query: '?raw', import: 'default', eager: true })
const importCode = computed(() => {
  const names = family.value.parts.map(part => part.name)
  return names.length === 1
    ? `import { ${names[0]} } from '@aapm/ui-vue'`
    : `import {\n  ${names.join(',\n  ')},\n} from '@aapm/ui-vue'`
})

const installCode = 'pnpm add @aapm/ui-vue'
const stylesCode = 'import \'@aapm/ui-vue/styles.css\''

function familyHash(id: string) {
  return `#komponen-${id}`
}

function selectFamily(event: Event) {
  const select = event.currentTarget as HTMLSelectElement
  void router.push({ hash: familyHash(select.value) })
}

function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}

watch(() => family.value.id, async (id) => {
  await nextTick()
  const target = familyHash(id).slice(1)
  if ((document.getElementById(target)?.getBoundingClientRect().top ?? 80) < 80)
    await scrollToAnchorWhenStable(target, { scroller: getLenis(), offset: 80, reducedMotion: prefersReducedMotion() })
})
</script>

<template>
  <div class="@container min-w-0">
    <div class="grid min-w-0 gap-6 @3xl:grid-cols-[10.5rem_minmax(0,1fr)] @3xl:gap-8">
      <nav aria-label="Komponen Vue" class="min-w-0 self-start @3xl:sticky @3xl:top-20">
        <div class="mb-3 grid gap-1.5">
          <label for="package-component-search" class="text-sm font-semibold">Cari komponen Vue</label>
          <input
            id="package-component-search"
            ref="searchInput"
            v-model="query"
            type="search"
            autocomplete="off"
            class="aapm-focus min-h-11 w-full rounded-md border border-input bg-card px-3 text-base text-foreground @3xl:text-sm"
            placeholder="Contoh: Dialog…"
            @keydown.esc.stop="clearSearch"
          >
          <p role="status" class="text-xs leading-5 text-muted-foreground">
            {{ query.trim() ? `${matchCount} dari ${PACKAGE_FAMILIES.length} komponen` : `${PACKAGE_FAMILIES.length} komponen` }}
          </p>
        </div>
        <div v-if="!matchCount" class="space-y-2 rounded-md border border-border bg-card p-3 text-sm">
          <p>Tidak ada komponen yang cocok.</p>
          <button type="button" class="aapm-focus min-h-11 rounded-md px-2 font-semibold underline underline-offset-4 hover:bg-muted" @click="clearSearch">
            Hapus pencarian
          </button>
        </div>
        <div v-else class="grid gap-1.5 @3xl:hidden">
          <label for="package-component-picker" class="text-sm font-medium">Pilih komponen</label>
          <select
            id="package-component-picker"
            :value="selectedInResults ? family.id : ''"
            class="aapm-focus min-h-11 w-full rounded-md border border-input bg-card px-3 text-base text-foreground"
            @change="selectFamily"
          >
            <option v-if="!selectedInResults" value="" disabled>
              Pilih dari hasil
            </option>
            <optgroup v-for="section in sections" :key="section.name" :label="section.name">
              <option v-for="item in section.families" :key="item.id" :value="item.id">
                {{ item.name }}
              </option>
            </optgroup>
          </select>
        </div>
        <div v-if="matchCount" class="hidden max-h-[calc(100dvh-14rem)] space-y-3 overflow-y-auto border-r border-border px-1 pb-4 @3xl:block">
          <div v-for="section in sections" :key="section.name" class="grid">
            <p class="px-2 pb-0.5 text-xs font-semibold text-muted-foreground">
              {{ section.name }}
            </p>
            <RouterLink
              v-for="item in section.families"
              :key="item.id"
              v-slot="{ href, navigate }"
              :to="{ hash: familyHash(item.id) }"
              custom
            >
              <a
                :href="href"
                :aria-current="family.id === item.id ? 'page' : undefined"
                class="aapm-focus min-h-8 content-center rounded-md px-2 py-1 text-sm hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
                @click.stop="navigate"
              >
                {{ item.name }}
              </a>
            </RouterLink>
          </div>
        </div>
      </nav>

      <article :key="family.id" :aria-labelledby="familyHash(family.id).slice(1)" class="grid min-w-0 max-w-4xl gap-7 pb-6">
        <header class="min-w-0 space-y-2">
          <p class="font-mono text-xs font-medium text-muted-foreground" translate="no">
            @aapm/ui-vue
          </p>
          <h2 :id="familyHash(family.id).slice(1)" class="scroll-mt-20 font-display text-3xl font-semibold tracking-title" translate="no">
            {{ family.name }}
          </h2>
          <p class="max-w-[65ch] text-sm/6 text-muted-foreground">
            {{ family.description }}
          </p>
        </header>

        <section aria-label="Contoh interaktif" class="min-w-0 rounded-lg border border-border bg-card">
          <Tabs default-value="preview" :unmount-on-hide="false" class="gap-0">
            <div class="rounded-t-lg border-b border-border bg-card px-3 py-2">
              <TabsList aria-label="Contoh komponen">
                <TabsTrigger value="preview">
                  Pratinjau
                </TabsTrigger>
                <TabsTrigger value="code">
                  Kode Vue
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent
              value="preview"
              class="rounded-b-lg bg-card p-4 sm:p-7"
            >
              <div class="grid min-h-42 min-w-0 place-items-center">
                <component :is="examples[examplePath]" />
              </div>
            </TabsContent>
            <TabsContent value="code" class="min-w-0 rounded-b-lg bg-card p-3">
              <CodeSample :code="code[examplePath]!" :label="`contoh ${family.name}.vue`" />
            </TabsContent>
          </Tabs>
        </section>

        <section aria-labelledby="kit-import" class="grid min-w-0 gap-3">
          <h3 id="kit-import" class="text-lg font-semibold">
            Impor
          </h3>
          <CodeSample :code="importCode" label="impor komponen" />
          <details class="rounded-md border border-border bg-card px-3 py-2.5 text-sm">
            <summary class="aapm-focus cursor-pointer rounded-xs font-medium">
              Instalasi paket dan CSS
            </summary>
            <div class="mt-3 grid min-w-0 gap-3">
              <p>Butuh Vue 3.5+. Jika paket sudah tersedia di registry privat, jalankan perintah ini. Saat menguji rilis lokal, pasang berkas <code translate="no">.tgz</code> dari <code translate="no">pnpm pack</code>. Muat stylesheet global sekali; Tailwind tidak wajib di proyek konsumen.</p>
              <CodeSample :code="installCode" label="perintah instalasi" />
              <CodeSample :code="stylesCode" label="impor CSS" />
            </div>
          </details>
        </section>

        <section aria-labelledby="kit-api" class="min-w-0 space-y-3">
          <h3 id="kit-api" class="text-lg font-semibold">
            API komponen
          </h3>
          <p v-if="family.note" class="max-w-[70ch] text-sm/6 text-muted-foreground">
            {{ family.note }}
          </p>
          <Accordion type="multiple" :default-value="[family.parts[0]!.name]" class="min-w-0 rounded-lg border border-border bg-card px-3 sm:px-4">
            <AccordionItem v-for="part in family.parts" :key="part.name" :value="part.name">
              <AccordionTrigger>
                <span class="grid min-w-0 gap-0.5">
                  <code class="text-xs font-semibold sm:text-sm">{{ part.name }}</code>
                  <span class="text-xs font-normal leading-5 text-muted-foreground">{{ part.summary }}</span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <PartReference :part="part" />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <div v-for="helper in family.helpers" :key="helper.name" class="grid min-w-0 gap-2 pt-3">
            <h4 class="text-sm font-semibold">
              Utilitas gaya
            </h4>
            <p class="text-sm text-muted-foreground">
              <code>{{ helper.name }}</code> mengembalikan kelas varian. Tipe opsinya tersedia sebagai <code>{{ helper.typeName }}</code>.
            </p>
            <CodeSample :code="`import { ${helper.name}, type ${helper.typeName} } from '@aapm/ui-vue'\n\n${helper.example}`" :label="`utilitas ${helper.name}`" />
          </div>
        </section>
      </article>
    </div>
  </div>
</template>
