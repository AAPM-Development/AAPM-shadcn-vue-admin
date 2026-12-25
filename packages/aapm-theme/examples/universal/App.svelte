<script>
  import { magnetic } from '@aapm/theme/words'
  import { onMount } from 'svelte'
  import '@aapm/theme/tokens'
  import '@aapm/theme/web'
  import '@aapm/theme/words.css'

  // Pass a different id for each repeated example on the page.
  let { id = 'svelte-stock' } = $props()
  onMount(() => { void import('@aapm/theme/web-init') })
</script>

<main class="aapm-web-card">
  <h1>AAPM di Svelte</h1>
  <div class="aapm-web-tabs" data-aapm-tabs data-aapm-value="summary">
    <div class="aapm-web-tab-list" data-aapm-tab-list aria-label="Rincian" hidden>
      <button type="button" data-aapm-tab="summary">Ringkasan</button>
      <button type="button" data-aapm-tab="history">Riwayat</button>
    </div>
    <section class="aapm-web-tab-panel" data-aapm-panel="summary">1.240 unit tersedia.</section>
    <section class="aapm-web-tab-panel" data-aapm-panel="history">Pemeriksaan selesai.</section>
  </div>
  <div>
    <!-- A word returns its own cleanup, which is what Svelte runs on unmount. -->
    <button class="aapm-web-button" type="button" data-aapm-show-dialog={id} {@attach magnetic}>Buka konfirmasi</button>
    <dialog class="aapm-web-dialog" {id} data-aapm-dialog aria-labelledby="{id}-title">
      <h2 id="{id}-title">Tinjau laporan stok</h2>
      <form method="dialog"><button class="aapm-web-button" type="submit">Tutup</button></form>
    </dialog>
  </div>
</main>
