import { afterNextRender, Component, input } from '@angular/core'

// Add @aapm/theme/tokens and @aapm/theme/web to the app's global styles.
@Component({
  selector: 'aapm-example',
  standalone: true,
  template: `
    <main class="aapm-web-card">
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

  constructor() {
    afterNextRender(() => {
      void import('@aapm/theme/web-init')
    })
  }
}
