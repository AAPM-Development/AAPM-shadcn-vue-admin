<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import theme from '../../../../packages/aapm-theme/package.json'
import recipes from '../../../../packages/aapm-theme/src/web/recipes.json'
import CodeSample from './package-docs/code-sample.vue'
import '../../../../packages/aapm-theme/src/web.css'

// Trusted, repo-owned fragments. This exact HTML is built into @aapm/theme and copied as source.
const snippets = import.meta.glob<string>('/packages/aapm-theme/src/web/*.html', {
  eager: true,
  import: 'default',
  query: '?raw',
})
const categories = [
  { value: 'forms', label: 'Aksi dan formulir' },
  { value: 'data', label: 'Konten dan data' },
  { value: 'navigation', label: 'Navigasi' },
  { value: 'feedback', label: 'Status dan overlay' },
] as const
const examples = recipes.map((recipe) => {
  const html = snippets[`/packages/aapm-theme/src/web/${recipe.id}.html`]
  if (html === undefined)
    throw new Error(`Missing AAPM recipe: ${recipe.id}`)
  return { ...recipe, hash: `#web-${recipe.id}`, html }
})
const route = useRoute()
const query = shallowRef('')
const category = shallowRef('')
const search = useTemplateRef<HTMLInputElement>('webSearch')
const results = computed(() => {
  const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return examples.filter(recipe => (!category.value || category.value === recipe.category)
    && words.every(word => `${recipe.title} ${recipe.id} ${recipe.description}`.toLowerCase().includes(word)))
})

function clear(focus = true) {
  query.value = ''
  category.value = ''
  if (focus)
    search.value?.focus()
}

watch(() => route.hash, (hash) => {
  if (examples.some(recipe => recipe.hash === hash) && !results.value.some(recipe => recipe.hash === hash))
    clear(false)
})
onMounted(() => {
  void import('../../../../packages/aapm-theme/src/runtime/web-app')
})

const integrations = [
  { label: 'Komponen Vue', stacks: 'Vue 3.5+, Nuxt', entry: '@aapm/ui-vue', detail: 'Komponen interaktif dan CSS terkompilasi. Tidak perlu memasang Tailwind di aplikasi konsumen.' },
  { label: 'Web tanpa ketergantungan framework', stacks: 'HTML, Laravel/Blade, CodeIgniter, React, Svelte, Angular', entry: '@aapm/theme/tokens + /web + /web-init', detail: 'Salin markup. CSS tidak me-reset halaman; script opsional mengaktifkan Tabs dan Dialog.' },
  { label: 'Adapter styling', stacks: 'Bootstrap 5.3, Tailwind 4 atau 3', entry: '@aapm/theme/bootstrap · /tailwind · /tailwind-preset', detail: 'Pakai komponen dan perilaku dari stack tujuan, lalu terapkan tema AAPM.' },
  { label: 'Aplikasi native', stacks: 'React Native, Jetpack Compose, SwiftUI, Flutter, WPF', entry: 'aapm-kit native <platform> <folder>', detail: 'Tema, loader, dan gerak utama sebagai kode sumber platform, dengan panduan di foldernya. Kemampuan tiap platform berbeda; SwiftUI belum dikompilasi.' },
  { label: 'Token tanpa CSS', stacks: 'Alat desain, grafik, dan UI native lain', entry: '@aapm/theme/js · /native-tokens · /design-tokens', detail: 'Pakai nilai tema dengan komponen masing-masing. Paket ini tidak mencoba menjalankan HTML di UI native.' },
]
const install = `npm install ./aapm-theme-${theme.version}.tgz\nnpm exec -- aapm-kit web ./public/aapm`
const imports = `import '@aapm/theme/tokens'\nimport '@aapm/theme/web'\n\n// Jalankan setelah mount, hanya jika memakai Tabs atau Dialog:\nvoid import('@aapm/theme/web-init')`
const links = '<link rel="stylesheet" href="/aapm/aapm-tokens.css">\n<link rel="stylesheet" href="/aapm/aapm-web.css">\n<script src="/aapm/aapm-web.js" defer></' + 'script>'
const dtcgFile = new URL('../../../../packages/aapm-theme/dist/aapm-design-tokens.json', import.meta.url).href
const nativeFile = new URL('../../../../packages/aapm-theme/dist/aapm-native-tokens.json', import.meta.url).href
</script>

<template>
  <div class="@container min-w-0 max-w-5xl space-y-9 pb-10">
    <section aria-labelledby="lintas-stack" class="rounded-xl border border-border bg-card p-5 shadow-card sm:p-7">
      <p class="eyebrow text-muted-foreground">
        Panduan integrasi
      </p>
      <h2 id="lintas-stack" class="mt-2 scroll-mt-24 font-display text-3xl font-semibold tracking-title">
        Satu design system, beberapa cara pakai
      </h2>
      <p class="mt-3 max-w-[66ch] text-sm/6 text-muted-foreground">
        Bagikan token AAPM lintas stack. Pilih komponen Vue siap pakai, markup HTML/CSS, atau adapter sesuai teknologi aplikasi. Pola ERP dan aturan bisnis tetap milik aplikasi.
      </p>
      <dl class="mt-6 grid min-w-0 gap-5 border-t border-border pt-5 @2xl:grid-cols-2">
        <div v-for="integration in integrations" :key="integration.label" class="min-w-0 space-y-1">
          <dt class="font-semibold">
            {{ integration.label }}
          </dt>
          <dd class="min-w-0 space-y-1 text-sm/6 text-muted-foreground">
            <p>{{ integration.stacks }}</p>
            <code class="block text-xs font-medium text-foreground wrap-anywhere" translate="no">{{ integration.entry }}</code>
            <p>{{ integration.detail }}</p>
          </dd>
        </div>
      </dl>
    </section>

    <section aria-labelledby="web-install" class="grid min-w-0 gap-3">
      <h3 id="web-install" class="font-display text-xl font-semibold">
        Pasang sesuai cara kerja proyek Anda
      </h3>
      <p class="max-w-[70ch] text-sm/6 text-muted-foreground">
        Pasang tarball lokal atau ekstrak ZIP web langsung jika tidak memakai Node.js. Setelah memasang, pilih komponen di bawah dan salin kode. Atur <code translate="no">data-theme="dark"</code> pada <code translate="no">html</code> untuk mode gelap.
      </p>
      <div class="grid min-w-0 gap-3 @2xl:grid-cols-2">
        <CodeSample :code="install" label="instalasi tarball dan salin aset" class="@2xl:col-span-2" />
        <CodeSample :code="imports" label="impor dengan bundler" />
        <CodeSample :code="links" label="HTML tanpa bundler" />
      </div>
    </section>

    <section aria-labelledby="ekspor-token" class="grid min-w-0 gap-3 rounded-lg border border-border bg-card p-4 sm:p-5">
      <h3 id="ekspor-token" class="scroll-mt-24 font-display text-xl font-semibold">
        Token untuk aplikasi native dan alat desain
      </h3>
      <p class="max-w-[70ch] text-sm/6 text-muted-foreground">
        Pilih JSON native untuk warna, ukuran, dan motion, atau DTCG 2025.10 untuk pipeline desain. Gunakan token ini dengan kontrol bawaan platform Anda, bukan CSS web.
      </p>
      <div class="aapm-web-actions">
        <a class="aapm-web-button" data-variant="outline" :href="nativeFile" download="aapm-native-tokens.json">Unduh JSON native</a>
        <a class="aapm-web-button" data-variant="outline" :href="dtcgFile" download="aapm-design-tokens.json">Unduh DTCG</a>
      </div>
    </section>

    <div class="grid min-w-0 gap-4">
      <h3 class="font-display text-xl font-semibold">
        Komponen HTML/CSS
      </h3>
      <div class="grid min-w-0 gap-3 rounded-lg border border-border bg-card p-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,14rem)] sm:p-4">
        <div class="grid min-w-0 gap-1.5">
          <label class="text-sm font-medium" for="web-search">Cari komponen web</label>
          <input id="web-search" ref="webSearch" v-model="query" type="search" autocomplete="off" class="aapm-web-input" placeholder="Contoh: data table…" @keydown.esc="clear()">
        </div>
        <div class="grid min-w-0 gap-1.5">
          <label class="text-sm font-medium" for="web-category">Kategori</label>
          <select id="web-category" v-model="category" class="aapm-web-input">
            <option value="">
              Semua kategori
            </option>
            <option v-for="item in categories" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </div>
        <p role="status" class="text-sm text-muted-foreground @2xl:col-span-2">
          {{ results.length }} dari {{ examples.length }} komponen
        </p>
      </div>
      <div v-if="!results.length" class="aapm-web-empty">
        <p class="aapm-web-card-title">
          Tidak ada komponen yang cocok.
        </p>
        <p class="aapm-web-hint">
          Ubah kata kunci atau lihat semua kategori.
        </p>
        <button class="aapm-web-button" data-variant="outline" type="button" data-reset-web-search @click="clear()">
          Reset pencarian
        </button>
      </div>
      <nav v-if="results.length" aria-label="Contoh HTML/CSS" class="flex flex-wrap gap-2">
        <RouterLink
          v-for="recipe in results"
          :key="recipe.id"
          v-slot="{ href, navigate }"
          :to="{ hash: recipe.hash }"
          custom
        >
          <a
            :href="href"
            :aria-current="route.hash === recipe.hash ? 'location' : undefined"
            class="aapm-focus inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 text-sm font-medium hover:bg-muted aria-[current=location]:border-primary aria-[current=location]:bg-primary/10"
            translate="no"
            @click.stop="navigate"
          >
            {{ recipe.title }}
          </a>
        </RouterLink>
      </nav>
      <article v-for="recipe in results" :key="recipe.id" :aria-labelledby="`web-${recipe.id}`" :data-web-recipe="recipe.id" class="grid min-w-0 gap-3 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div class="space-y-1">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h4 :id="`web-${recipe.id}`" class="scroll-mt-24 text-lg font-semibold" translate="no">
              {{ recipe.title }}
            </h4>
            <span class="font-mono text-xs text-muted-foreground" translate="no">{{ recipe.runtime ? 'HTML + JS' : 'HTML/CSS' }}</span>
          </div>
          <p class="text-sm/6 text-muted-foreground">
            {{ recipe.description }}
          </p>
        </div>
        <!-- eslint-disable-next-line vue/no-v-html -- this value is a source-controlled HTML fragment, never user content -->
        <div class="min-w-0 rounded-lg border border-border bg-background p-4" data-aapm-web-preview v-html="recipe.html" />
        <p class="max-w-[70ch] text-sm/6 text-muted-foreground">
          {{ recipe.guidance }}
        </p>
        <details class="min-w-0">
          <summary class="aapm-focus min-h-8 cursor-pointer rounded-md text-sm leading-8 font-semibold">
            Lihat kode HTML
          </summary>
          <CodeSample :code="recipe.html" :label="`HTML ${recipe.title}`" />
        </details>
      </article>
    </div>
  </div>
</template>
