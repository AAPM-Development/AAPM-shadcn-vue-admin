// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import TwoColAside from '../two-col-aside.vue'

const nav = [{ title: 'Profil', url: '/settings' }, { title: 'Akun', url: '/settings/account' }]

describe('section menu', () => {
  it.each(['/settings', '/settings/'])('shows the open page at %s, with or without a closing slash', async (path) => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:all(.*)*', component: { render: () => null } }] })
    await router.push(path)
    const w = mount(TwoColAside, { props: { nav }, global: { plugins: [router] } })
    expect(w.get('button').text()).toBe('Profil')
    expect(w.findAll('a').map(a => a.attributes('aria-current'))).toEqual(['page', undefined])
  })
})
