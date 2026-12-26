<script setup lang="ts">
import type { IconName } from '@/components/aapm/icon/registry'

import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { illustrations } from '@/components/aapm/kit/illustrations'
import WaitRing from '@/components/aapm/kit/WaitRing.vue'
import { useWord } from '@/components/aapm/motion/words'
import { backToTop, jumpTo, keyHints, largeTitle, loadMore, returnPlace, scrollHint, scrollSteps, stickyCta, tabBar, tabOverflow, tree } from '@/components/aapm/motion/words/wayfinding'
import { Button } from '@/components/ui/button'

import WordCard from './word-card.vue'

const COOPS = 'ABCDEFGHIJKLMN'.split('')

/* Back to top: a long list in its own box */
const topBox = useTemplateRef<HTMLElement>('topBox')
const topButton = useTemplateRef<HTMLElement>('topButton')
useWord(topButton, el => backToTop(el, topBox.value!, { after: 0.8, near: 0.3 }))

/* Tree */
const farm = useTemplateRef<HTMLElement>('farm')
const chosen = shallowRef('Kandang A1')
useWord(farm, el => tree(el, { onSelect: row => (chosen.value = row.textContent!.trim()) }))

/* Jump to: the links and their targets share one box with a sticky bar */
const guide = useTemplateRef<HTMLElement>('guide')
const guideBar = useTemplateRef<HTMLElement>('guideBar')
useWord(guide, el => jumpTo(el, { bar: guideBar.value!, history: false }))
const CHAPTERS = [['mw-panduan-timbang', 'Timbang', 'Timbang 50 ekor per kandang, pagi sebelum pakan pertama.'], ['mw-panduan-pakan', 'Pakan', 'Catat pakan masuk dan sisa di silo pada jam yang sama setiap hari.'], ['mw-panduan-panen', 'Panen', 'Hitung per tray. Telur retak dicatat terpisah.']] as const

/* Load more: three pages, then the end */
const rows = shallowRef(5)
const listBox = useTemplateRef<HTMLElement>('listBox')
const sentinel = useTemplateRef<HTMLElement>('sentinel')
useWord(sentinel, el => loadMore(el, async () => {
  await new Promise(resolve => setTimeout(resolve, 900))
  rows.value += 5
  await nextTick()
  return rows.value >= 20 ? 'end' : 'more'
}, { root: listBox.value!, rootMargin: '0px', say: '5 faktur lagi dimuat' }))

/* Large title */
const phone = useTemplateRef<HTMLElement>('phone')
const bigTitle = useTemplateRef<HTMLElement>('bigTitle')
useWord(bigTitle, el => largeTitle(el, phone.value!))

/* Tab bar */
const TABS: [IconName, string][] = [['dashboard', 'Beranda'], ['eggTray', 'Panen'], ['feed', 'Pakan'], ['reports', 'Laporan']]
const tab = shallowRef(0)
const tabs = useTemplateRef<HTMLElement>('tabs')
useWord(tabs, tabBar)

/* Key caps */
const keys = useTemplateRef<HTMLElement>('keys')
const last = shallowRef('')
const COMBO: Record<string, string> = { 'mod+j': 'Catatan panen dibuka', 'shift+?': 'Bantuan dibuka', 'esc': 'Ditutup' }
useWord(keys, el => keyHints(el, { onShortcut: combo => (last.value = COMBO[combo] ?? combo), prevent: true }))

/* Sticky action */
const form = useTemplateRef<HTMLElement>('form')
const save = useTemplateRef<{ $el: HTMLElement }>('save')
const saveBar = useTemplateRef<HTMLElement>('saveBar')
useWord(saveBar, el => stickyCta(el, save.value!.$el, { root: form.value! }))

/* Scroll steps */
const story = useTemplateRef<HTMLElement>('story')
const storyBox = useTemplateRef<HTMLElement>('storyBox')
useWord(story, el => scrollSteps(el, { root: storyBox.value! }))
const STEPS = [['produksi', 'Telur dipanen', 'Dua kali sehari, dicatat per kandang.'], ['gudang', 'Masuk gudang', 'Disortir, ditimbang, lalu disusun per tray.'], ['penjualan', 'Dikirim', 'Surat jalan terbit bersama fakturnya.']] as const

/* Tabs that do not fit */
const PARTS = ['Ringkasan', 'Produksi', 'Pakan', 'Kesehatan', 'Biaya', 'Riwayat']
const part = shallowRef('Ringkasan')
const strip = useTemplateRef<HTMLElement>('strip')
useWord(strip, el => tabOverflow(el))

/* Return to the row that was opened */
const opened = shallowRef('')
const invoices = useTemplateRef<HTMLElement>('invoices')
const INVOICES = Array.from({ length: 14 }, (_, i) => `INV-${String(401 + i).padStart(4, '0')}`)
useWord(invoices, el => returnPlace(el, 'mw-demo-faktur', { scroller: el, fresh: () => false }))

/* Scroll hint */
const terms = useTemplateRef<HTMLElement>('terms')
const hint = useTemplateRef<HTMLElement>('hint')
useWord(hint, el => scrollHint(el, terms.value!))
</script>

<template>
  <WordCard id="back-to-top" hint="Gulir daftarnya ke bawah">
    <div class="relative w-full max-w-72">
      <div ref="topBox" class="h-44 overflow-y-auto rounded-xl border bg-background" tabindex="0" role="region" aria-label="Daftar kandang">
        <h4 class="px-3 pt-3 font-medium">
          Semua kandang
        </h4>
        <p v-for="name in COOPS" :key="name" class="px-3 py-2 text-sm text-muted-foreground">
          Kandang {{ name }}, produksi normal
        </p>
      </div>
      <button ref="topButton" type="button" aria-label="Kembali ke atas" class="mw-back-top absolute end-3 bottom-3 grid size-10 place-items-center rounded-full border bg-card shadow-(--elevation-pop) aapm-focus">
        <svg viewBox="0 0 40 40" class="absolute inset-0 -rotate-90 text-primary" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle data-mw-ring cx="20" cy="20" r="18" pathLength="1" /></svg>
        <AapmIcon name="chevronDown" :size="18" class="rotate-180" />
      </button>
    </div>
  </WordCard>

  <WordCard id="tree" hint="Tekan, atau pakai tombol panah">
    <div class="grid w-full max-w-64 gap-2 text-sm">
      <ul ref="farm" class="mw-tree" aria-label="Lokasi">
        <li>
          <div aria-expanded="true">
            Padang Rantang
          </div>
          <ul>
            <li>
              <div aria-expanded="true">
                Blok A
              </div>
              <ul>
                <li>
                  <div aria-selected="true">
                    Kandang A1
                  </div>
                </li>
                <li><div>Kandang A2</div></li>
              </ul>
            </li>
            <li>
              <div aria-expanded="false">
                Blok B
              </div>
              <ul>
                <li><div>Kandang B1</div></li>
                <li><div>Kandang B2</div></li>
              </ul>
            </li>
          </ul>
        </li>
        <li><div>Gudang pusat</div></li>
      </ul>
      <p role="status" class="text-muted-foreground">
        Dipilih: {{ chosen }}
      </p>
    </div>
  </WordCard>

  <WordCard id="jump-to" hint="Tekan satu bab">
    <div ref="guide" class="relative h-44 w-full max-w-72 overflow-y-auto rounded-xl border bg-background" tabindex="0" role="region" aria-label="Panduan harian">
      <div ref="guideBar" class="sticky top-0 z-10 flex gap-3 border-b bg-card px-3 py-2 text-sm">
        <a v-for="[id, name] in CHAPTERS" :key="id" :href="`#${id}`" class="rounded-sm font-medium text-primary aapm-focus">{{ name }}</a>
      </div>
      <section v-for="[id, name, text] in CHAPTERS" :id="id" :key="id" class="min-h-32 px-3 py-3 text-sm outline-none">
        <h4 class="font-medium">
          {{ name }}
        </h4>
        <p class="text-muted-foreground">
          {{ text }}
        </p>
      </section>
    </div>
  </WordCard>

  <WordCard id="load-more" hint="Gulir sampai ujung">
    <div ref="listBox" class="h-44 w-full max-w-72 overflow-y-auto rounded-xl border bg-background" tabindex="0" role="region" aria-label="Daftar faktur">
      <ul class="divide-y text-sm">
        <li v-for="n in rows" :key="n" class="flex justify-between px-3 py-2">
          <span>INV-{{ String(400 + n).padStart(4, '0') }}</span><span class="numeric text-muted-foreground">Rp {{ (850 + n * 45).toLocaleString('id-ID') }}.000</span>
        </li>
      </ul>
      <div ref="sentinel" class="mw-load-more">
        <WaitRing data-mw-load-busy kind="pure" />
      </div>
    </div>
  </WordCard>

  <WordCard id="large-title" hint="Gulir isinya">
    <div ref="phone" class="h-48 w-full max-w-64 overflow-y-auto rounded-2xl border bg-background" tabindex="0" role="region" aria-label="Kandang di ponsel">
      <header ref="bigTitle" class="mw-large-title">
        <div data-mw-title-bar class="px-4 py-2 text-center text-sm">
          <span data-mw-title-small class="font-semibold">Kandang</span>
        </div>
        <p data-mw-title-big class="px-4 pb-2 font-display text-2xl font-semibold">
          Kandang
        </p>
      </header>
      <p v-for="name in COOPS" :key="name" class="border-b px-4 py-2 text-sm">
        Kandang {{ name }}
      </p>
    </div>
  </WordCard>

  <WordCard id="tab-bar" hint="Tekan satu tujuan">
    <nav ref="tabs" class="mw-tabbar w-full max-w-72 rounded-2xl border bg-card" aria-label="Contoh menu ponsel">
      <a v-for="([icon, name], i) in TABS" :key="name" href="#kata-tab-bar" :aria-current="tab === i ? 'page' : undefined" class="aapm-focus" @click.prevent="tab = i"><AapmIcon :name="icon" :size="20" /><span>{{ name }}</span></a>
    </nav>
  </WordCard>

  <WordCard id="key-press" hint="Tekan Ctrl J, ? atau Esc">
    <div class="grid justify-items-center gap-4 text-sm">
      <ul ref="keys" class="grid gap-2">
        <li class="flex items-center justify-between gap-6">
          Catat panen<span class="flex gap-1"><kbd class="mw-key" data-mw-key="mod">Ctrl</kbd><kbd class="mw-key" data-mw-key="j" data-mw-mod="mod">J</kbd></span>
        </li>
        <li class="flex items-center justify-between gap-6">
          Bantuan<kbd class="mw-key" data-mw-key="?" data-mw-mod="shift">?</kbd>
        </li>
        <li class="flex items-center justify-between gap-6">
          Tutup<kbd class="mw-key" data-mw-key="esc">Esc</kbd>
        </li>
      </ul>
      <p role="status" class="min-h-5 text-muted-foreground">
        {{ last }}
      </p>
    </div>
  </WordCard>

  <WordCard id="sticky-cta" hint="Gulir formulirnya">
    <div ref="form" class="relative h-48 w-full max-w-72 overflow-y-auto rounded-xl border bg-background pb-(--mw-sticky-cta)" tabindex="0" role="region" aria-label="Formulir pesanan">
      <div class="grid gap-2 p-3">
        <p class="font-medium">
          Pesanan 1.200 kg jagung
        </p>
        <Button ref="save" size="sm" class="justify-self-start">
          Kirim pesanan
        </Button>
      </div>
      <p v-for="name in COOPS" :key="name" class="px-3 py-1.5 text-sm text-muted-foreground">
        Kebutuhan kandang {{ name }}, 86 kg
      </p>
      <div ref="saveBar" class="mw-sticky-cta sticky bottom-0 flex items-center justify-between gap-2 border-t bg-card px-3 py-2 text-sm">
        <span class="numeric">1.200 kg</span><Button size="sm">
          Kirim pesanan
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="scroll-steps" hint="Gulir, atau tekan satu langkah">
    <div ref="storyBox" class="h-52 w-full max-w-80 overflow-y-auto rounded-xl border bg-background" tabindex="0" role="region" aria-label="Perjalanan telur">
      <div ref="story" class="mw-scroll-steps grid grid-cols-2 gap-3 px-3">
        <div data-mw-step-pin class="sticky top-6 grid h-40 self-start">
          <img v-for="[art, title] in STEPS" :key="art" data-mw-step-layer :src="illustrations[art]" :alt="title" class="col-start-1 row-start-1 size-full object-contain">
        </div>
        <div class="grid gap-3 py-16">
          <button v-for="[art, title, text] in STEPS" :key="art" type="button" data-mw-step-item class="min-h-24 rounded-md text-start text-sm aapm-focus">
            <span class="font-medium">{{ title }}</span><span class="block text-muted-foreground">{{ text }}</span>
          </button>
        </div>
      </div>
    </div>
  </WordCard>

  <WordCard id="scroll-scale" hint="Gulir isinya">
    <div class="h-48 w-full max-w-72 overflow-y-auto rounded-xl border bg-background" tabindex="0" role="region" aria-label="Kabar kandang">
      <p class="px-4 py-6 text-sm text-muted-foreground">
        Pekan ini kandang B mencapai puncak produksi. Gulir untuk melihat gambarnya.
      </p>
      <div class="px-4">
        <img :src="illustrations['farm-monitoring']" alt="Pemantauan kandang" class="mw-scroll-scale w-full bg-muted">
      </div>
      <p class="px-4 py-6 text-sm text-muted-foreground">
        HDP 91,2%, naik 2,4 poin dari pekan lalu.
      </p>
    </div>
  </WordCard>

  <WordCard id="tab-overflow" hint="Buka menu Lainnya">
    <div class="grid w-full max-w-80 gap-3">
      <div class="flex items-center gap-1 rounded-xl border bg-background p-1">
        <div ref="strip" class="mw-tab-overflow gap-1" role="tablist" aria-label="Bagian flock">
          <button v-for="name in PARTS" :key="name" type="button" role="tab" :aria-selected="part === name" class="shrink-0 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground aapm-focus aria-selected:bg-muted aria-selected:font-medium aria-selected:text-foreground" @click="part = name">
            {{ name }}
          </button>
        </div>
      </div>
      <p class="text-center text-sm text-muted-foreground" role="status">
        Membuka {{ part }}
      </p>
    </div>
  </WordCard>

  <WordCard id="return-place" hint="Gulir, buka satu faktur, lalu kembali">
    <div class="w-full max-w-72">
      <ul v-if="!opened" ref="invoices" class="h-44 overflow-y-auto rounded-xl border bg-background text-sm" tabindex="0" aria-label="Faktur">
        <li v-for="id in INVOICES" :key="id" :data-mw-id="id">
          <button type="button" class="flex w-full justify-between px-3 py-2 aapm-focus" @click="opened = id">
            {{ id }}<AapmIcon name="chevronRight" :size="16" class="text-muted-foreground" />
          </button>
        </li>
      </ul>
      <div v-else class="grid h-44 place-content-center justify-items-center gap-3 rounded-xl border bg-background text-sm">
        <p class="font-medium">
          Faktur {{ opened }}
        </p>
        <Button size="sm" variant="outline" @click="opened = ''">
          Kembali ke daftar
        </Button>
      </div>
    </div>
  </WordCard>

  <WordCard id="scroll-hint" hint="Gulir isinya">
    <div class="relative w-full max-w-72">
      <div ref="terms" class="h-36 overflow-y-auto rounded-xl border bg-background px-3 py-2 text-sm text-muted-foreground" tabindex="0" role="region" aria-label="Aturan biosekuriti">
        <p v-for="text in ['Ganti alas kaki sebelum masuk kandang.', 'Semprot roda kendaraan di gerbang.', 'Tamu wajib mengisi buku kunjungan.', 'Ayam sakit dipisahkan pada hari yang sama.', 'Bangkai tidak disimpan lebih dari enam jam.']" :key="text" class="py-1.5">
          {{ text }}
        </p>
      </div>
      <span ref="hint" class="mw-scroll-hint"><AapmIcon name="chevronDown" :size="18" /></span>
    </div>
  </WordCard>
</template>
