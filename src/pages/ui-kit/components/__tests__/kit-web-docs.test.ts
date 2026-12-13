// @vitest-environment happy-dom

import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import KitWebDocs from '../kit-web-docs.vue'

async function renderCatalog(hash: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/ui-kit', component: { render: () => null } }],
  })
  await router.push(`/ui-kit${hash}`)
  const view = mount(KitWebDocs, { global: { plugins: [router] } })
  return { view, router }
}

describe('hTML/CSS recipe navigation', () => {
  it('identifies only the exact recipe fragment as current, including after navigation', async () => {
    const { view, router } = await renderCatalog('#web-card')
    try {
      const nav = view.get('nav[aria-label="Contoh HTML/CSS"]')
      const current = () => nav.findAll('a[aria-current]').map(link => [link.text(), link.attributes('aria-current')])
      expect(current()).toEqual([['Card', 'location']])
      await router.push('/ui-kit#web-disclosure')
      await flushPromises()
      expect(current()).toEqual([['Disclosure', 'location']])
    }
    finally {
      view.unmount()
    }
  })

  it('does not claim a recipe is current when the browser opens the introduction', async () => {
    const { view } = await renderCatalog('#lintas-stack')
    try {
      expect(view.findAll('nav[aria-label="Contoh HTML/CSS"] a[aria-current]')).toHaveLength(0)
    }
    finally {
      view.unmount()
    }
  })

  it('filters by name and category and restores the full list with a clear action', async () => {
    const { view } = await renderCatalog('#lintas-stack')
    try {
      const query = view.get('input[type="search"]')
      const category = view.get('select')
      const cards = () => view.findAll('[data-web-recipe]').map(card => card.attributes('data-web-recipe'))
      const total = cards().length
      await query.setValue('  data TABLE ')
      expect(cards()).toEqual(['table'])
      await category.setValue('forms')
      expect(cards()).toEqual([])
      expect(view.text()).toContain('Tidak ada komponen yang cocok.')
      await view.get('[data-reset-web-search]').trigger('click')
      expect(cards()).toHaveLength(total)
      expect(total).toBeGreaterThan(15)
    }
    finally {
      view.unmount()
    }
  })
})
