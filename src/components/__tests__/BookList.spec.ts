import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import BookList from '../BookList.vue'
import type { BookGroup } from '@/lib/group'
import type { Book, Clipping } from '@/lib/types'
import type { BookView } from '@/composables/usePreferences'

function clip(i: number): Clipping {
  return { index: i, bookId: 'x', type: 'highlight', content: `c${i}`, notes: [] }
}

function book(id: string, author: string | undefined, count: number): Book {
  return {
    id,
    title: id,
    displayTitle: `Buch ${id}`,
    displayAuthor: author,
    clippings: Array.from({ length: count }, (_, i) => clip(i)),
    lastAddedAt: new Date('2024-03-05T10:00:00'),
  }
}

const groups: BookGroup[] = [
  { key: 'A', label: 'Autor A', books: [book('a1', 'Autor A', 4), book('a2', 'Autor A', 2)] },
  { key: 'B', label: 'Autor B', books: [book('b1', 'Autor B', 1)] },
]

async function mountList(props: {
  view?: BookView
  grouped?: boolean
  terms?: string[]
  open?: string[]
}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/book/:id', name: 'book', component: { template: '<div />' } }],
  })
  await router.push('/book/a1')
  const open = props.open ?? ['A', 'B']
  return mount(BookList, {
    props: {
      groups,
      view: props.view ?? 'cards',
      grouped: props.grouped ?? true,
      terms: props.terms ?? [],
      maxCount: 4,
      isOpen: (key: string) => open.includes(key),
    },
    global: { plugins: [router] },
  })
}

describe('BookList', () => {
  it('rendert Gruppen mit Überschrift und Büchern als Links', async () => {
    const wrapper = await mountList({})
    expect(wrapper.findAll('[data-testid="author-group"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid="group-toggle"]')).toHaveLength(2)
    const links = wrapper.findAll('a.book')
    expect(links).toHaveLength(3)
    expect(links[0]!.attributes('href')).toBe('/book/a1')
    expect(links[0]!.text()).toContain('Buch a1')
  })

  it('blendet geschlossene Gruppen aus und setzt aria-expanded', async () => {
    const wrapper = await mountList({ open: ['B'] })
    const toggles = wrapper.findAll('[data-testid="group-toggle"]')
    expect(toggles[0]!.attributes('aria-expanded')).toBe('false')
    expect(toggles[1]!.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('a.book')).toHaveLength(1)
  })

  it('meldet "toggle" mit dem Gruppenschlüssel', async () => {
    const wrapper = await mountList({})
    await wrapper.findAll('[data-testid="group-toggle"]')[1]!.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([['B']])
  })

  it('zeigt ohne Gruppierung keine Überschriften, dafür den Autor je Buch', async () => {
    const wrapper = await mountList({ grouped: false })
    expect(wrapper.find('[data-testid="group-toggle"]').exists()).toBe(false)
    expect(wrapper.findAll('.author').map((a) => a.text())).toEqual([
      'Autor A',
      'Autor A',
      'Autor B',
    ])
  })

  it('zeigt Cover, Balken und Datum nur in der Kartenansicht', async () => {
    const cards = await mountList({ view: 'cards' })
    expect(cards.classes()).toContain('cards')
    expect(cards.findAll('.bar')).toHaveLength(3)
    expect(cards.findAllComponents({ name: 'BookCover' })).toHaveLength(3)
    expect(cards.findAll('.meta')[0]!.text()).toContain('2024')

    const list = await mountList({ view: 'list' })
    expect(list.classes()).toContain('list')
    expect(list.find('.bar').exists()).toBe(false)
    expect(list.findAllComponents({ name: 'BookCover' })).toHaveLength(0)
    expect(list.findAll('.meta')[0]!.text()).not.toContain('2024')
  })

  it('skaliert den Balken relativ zu maxCount', async () => {
    const wrapper = await mountList({})
    const widths = wrapper.findAll('.bar > span').map((s) => s.attributes('style'))
    expect(widths[0]).toContain('width: 100%')
    expect(widths[1]).toContain('width: 50%')
    expect(widths[2]).toContain('width: 25%')
  })

  it('hebt Suchbegriffe im Titel hervor', async () => {
    const wrapper = await mountList({ terms: ['a1'] })
    expect(wrapper.findAll('mark').map((m) => m.text())).toContain('a1')
  })
})
