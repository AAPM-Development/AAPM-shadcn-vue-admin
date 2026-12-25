import type { ElementRef } from '@angular/core'

import { afterNextRender, Component, DestroyRef, inject, input, viewChild } from '@angular/core'

import { spotlight } from '@aapm/theme/words'

// Add @aapm/theme/tokens, @aapm/theme/web and @aapm/theme/words.css to the app's global styles.
@Component({
  selector: 'aapm-example',
  standalone: true,
  template: `
    <main #card class="aapm-web-card mw-spotlight">
      <h1>AAPM di Angular</h1>
      <div class="aapm-web-tabs" data-aapm-tabs data-aapm-value="summary">
        <div class="aapm-web-tab-list" data-aapm-tab-list aria-label="Rincian" hidden>
          <button type="button" data-aapm-tab="summary">Ringkasan</button>
          <button type="button" data-aapm-tab="history">Riwayat</button>
        </div>
        <section class="aapm-web-tab-panel" data-aapm-panel="summary">1.240 unit tersedia.</section>
        <section class="aapm-web-tab-panel" data-aapm-panel="history">Pemeriksaan selesai.</section>
      </div>
      <div>
        <button class="aapm-web-button" type="button" [attr.data-aapm-show-dialog]="dialogId()">Buka konfirmasi</button>
        <dialog class="aapm-web-dialog" [id]="dialogId()" data-aapm-dialog [attr.aria-labelledby]="dialogId() + '-title'">
          <h2 [id]="dialogId() + '-title'">Tinjau laporan stok</h2>
          <form method="dialog"><button class="aapm-web-button" type="submit">Tutup</button></form>
        </dialog>
      </div>
    </main>
  `,
})
export class AapmExample {
  readonly dialogId = input('angular-stock')
  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card')

  constructor() {
    const destroyed = inject(DestroyRef)
    afterNextRender(() => {
      void import('@aapm/theme/web-init')
      // A word returns its own cleanup.
      destroyed.onDestroy(spotlight(this.card().nativeElement))
    })
  }
}
