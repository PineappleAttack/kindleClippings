import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import App from '../App.vue'
import router from '../router'
import { useLibrary } from '../composables/useLibrary'

describe('App', () => {
  it('zeigt den Titel und die Startseite', async () => {
    router.push('/')
    await router.isReady()
    const wrapper = mount(App, { global: { plugins: [router] } })
    expect(wrapper.text()).toContain('Kindle Clippings')
    // Erst nach dem Lesen des (leeren) Speichers erscheint die Anleitung.
    await useLibrary().ready
    await flushPromises()
    expect(wrapper.text()).toContain('My Clippings.txt')
  })
})
