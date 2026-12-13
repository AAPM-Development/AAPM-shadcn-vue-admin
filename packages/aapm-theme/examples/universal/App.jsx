import { useEffect, useId } from 'react'

import '@aapm/theme/tokens'
import '@aapm/theme/web'

export default function AapmExample() {
  const id = useId()
  useEffect(() => {
    void import('@aapm/theme/web-init')
  }, [])

  return (
    <main className="aapm-web-card">
      <h1>AAPM di React</h1>
      <div className="aapm-web-tabs" data-aapm-tabs="" data-aapm-value="summary">
        <div className="aapm-web-tab-list" data-aapm-tab-list="" aria-label="Rincian" hidden>
          <button type="button" data-aapm-tab="summary">Ringkasan</button>
          <button type="button" data-aapm-tab="history">Riwayat</button>
        </div>
        <section className="aapm-web-tab-panel" data-aapm-panel="summary">1.240 unit tersedia.</section>
        <section className="aapm-web-tab-panel" data-aapm-panel="history">Pemeriksaan selesai.</section>
      </div>
      <div>
        <button className="aapm-web-button" type="button" data-aapm-show-dialog={id}>
          Buka konfirmasi
        </button>
        <dialog className="aapm-web-dialog" id={id} data-aapm-dialog="" aria-labelledby={`${id}-title`}>
          <h2 id={`${id}-title`}>Tinjau laporan stok</h2>
          <form method="dialog"><button className="aapm-web-button" type="submit">Tutup</button></form>
        </dialog>
      </div>
    </main>
  )
}
