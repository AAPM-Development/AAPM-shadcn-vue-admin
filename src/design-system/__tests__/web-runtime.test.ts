// @vitest-environment happy-dom

import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const script = join(process.cwd(), 'packages/aapm-theme/src/web-runtime.js')
function tabs(name: string) {
  return `
<div data-aapm-tabs class="aapm-web-tabs" data-aapm-value="stock">
  <div hidden data-aapm-tab-list aria-label="${name}">
    <button type="button" data-aapm-tab="stock">Stok</button>
    <button type="button" data-aapm-tab="locked" disabled>Terkunci</button>
    <button type="button" data-aapm-tab="history">Riwayat</button>
  </div>
  <section data-aapm-panel="stock">Jumlah stok</section>
  <section data-aapm-panel="locked">Proses terkunci</section>
  <section data-aapm-panel="history">Riwayat stok</section>
</div>`
}

function root() {
  return document.querySelector<HTMLElement>('[data-aapm-tabs]')!
}

async function boot() {
  await import('../../../packages/aapm-theme/src/web-runtime.js')
  if (document.readyState === 'loading')
    document.dispatchEvent(new Event('DOMContentLoaded'))
  await settle()
}

async function settle() {
  await new Promise(resolve => setTimeout(resolve, 10))
}

afterEach(() => document.body.replaceChildren())

describe('aAPM framework-free browser behavior', () => {
  it('is safe as a side-effect import in a server build', () => {
    expect(() => execFileSync(process.execPath, [script], { stdio: 'pipe' })).not.toThrow()
  })

  it('upgrades plain HTML into named tabs with a single selected panel and unique IDs', async () => {
    document.body.innerHTML = tabs('Stok gudang A') + tabs('Stok gudang B')
    expect(document.querySelector('[data-aapm-tab-list]')?.hasAttribute('hidden')).toBe(true)
    expect(document.querySelector('[data-aapm-panel="history"]')?.hasAttribute('hidden')).toBe(false)
    await boot()
    expect(document.querySelectorAll('[role="tablist"]:not([hidden])')).toHaveLength(2)
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    expect(new Set(buttons.map(button => button.id)).size).toBe(buttons.length)
    expect(new Set(buttons.map(button => button.getAttribute('aria-controls'))).size).toBe(buttons.length)
    expect(root().querySelectorAll('[role="tabpanel"]:not([hidden])')).toHaveLength(1)
    expect(root().querySelector('[aria-selected="true"]')?.textContent).toBe('Stok')
  })

  it('supports keyboard navigation, skips disabled tabs, and emits one public change event', async () => {
    document.body.innerHTML = tabs('Stok')
    const values: string[] = []
    root().addEventListener('aapm-change', event => values.push((event as CustomEvent<{ value: string }>).detail.value))
    await boot()
    const stock = root().querySelector<HTMLButtonElement>('[data-aapm-tab="stock"]')!
    stock.focus()
    stock.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    expect(document.activeElement?.textContent).toBe('Riwayat')
    expect(root().querySelector('[aria-selected="true"]')?.textContent).toBe('Riwayat')
    expect(root().querySelector('[data-aapm-panel="history"]')?.hasAttribute('hidden')).toBe(false)
    expect(values).toEqual(['history'])
    expect(root().getAttribute('data-aapm-value')).toBe('history')
    root().setAttribute('data-aapm-value', 'stock')
    await settle()
    expect(root().querySelector('[aria-selected="true"]')?.textContent).toBe('Stok')
    expect(values).toEqual(['history'])
  })

  it('leaves malformed tab markup readable and disconnected from keyboard interception', async () => {
    document.body.innerHTML = tabs('Invalid').replace('data-aapm-panel="history"', 'data-aapm-panel="other"')
    await boot()
    expect(root().querySelector('[role="tablist"]')).toBeNull()
    expect(root().querySelectorAll('[data-aapm-panel]:not([hidden])')).toHaveLength(3)
  })

  it('opens a native dialog when its target arrives after the trigger', async () => {
    document.body.innerHTML = '<button type="button" data-aapm-show-dialog="test-dialog">Buka</button>'
    await boot()
    const trigger = document.querySelector('button')!
    expect(trigger.hasAttribute('data-aapm-ready')).toBe(false)
    document.body.insertAdjacentHTML('beforeend', '<dialog id="test-dialog" data-aapm-dialog aria-label="Konfirmasi">Lanjut?</dialog>')
    await settle()
    expect(trigger.hasAttribute('data-aapm-ready')).toBe(true)
    trigger.click()
    expect(document.querySelector('dialog')!.open).toBe(true)
    expect(() => trigger.click()).not.toThrow()
  })
})
