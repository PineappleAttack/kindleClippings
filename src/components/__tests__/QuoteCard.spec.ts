import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import QuoteCard from '../QuoteCard.vue'
import type { RandomQuote } from '@/lib/quote'
import type { Book } from '@/lib/types'

function makeQuote(displayAuthor?: string): RandomQuote {
  const book: Book = {
    id: 'b1',
    title: 'Titel',
    displayTitle: 'Die Verwandlung',
    displayAuthor,
    clippings: [],
  }
  return {
    book,
    clipping: {
      index: 0,
      bookId: 'b1',
      type: 'highlight',
      content: 'Ein langer, schöner Satz.',
      notes: [],
    },
  }
}

async function mountCard(quote: RandomQuote) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/book/:id', name: 'book', component: { template: '<div />' } }],
  })
  await router.push('/book/b1')
  return mount(QuoteCard, { props: { quote }, global: { plugins: [router] } })
}

describe('QuoteCard', () => {
  it('zeigt Zitat, Buchlink und Autor', async () => {
    const wrapper = await mountCard(makeQuote('Franz Kafka'))
    expect(wrapper.get('blockquote').text()).toBe('Ein langer, schöner Satz.')
    const link = wrapper.get('a')
    expect(link.text()).toBe('Die Verwandlung')
    expect(link.attributes('href')).toBe('/book/b1')
    expect(wrapper.get('.quote-source').text()).toContain('Franz Kafka')
  })

  it('lässt den Autor ohne Autorenangabe weg', async () => {
    const wrapper = await mountCard(makeQuote())
    expect(wrapper.get('.quote-source').text()).toBe('Die Verwandlung')
  })

  it('meldet "another" beim Klick auf den Button', async () => {
    const wrapper = await mountCard(makeQuote())
    await wrapper.get('[data-testid="new-quote"]').trigger('click')
    expect(wrapper.emitted('another')).toHaveLength(1)
  })
})
