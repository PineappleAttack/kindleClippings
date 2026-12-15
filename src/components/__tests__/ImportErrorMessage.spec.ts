import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ImportErrorMessage from '../ImportErrorMessage.vue'
import { t } from '@/i18n'

describe('ImportErrorMessage', () => {
  it('zeigt die Meldung als Alert ohne Hinweis', () => {
    const wrapper = mount(ImportErrorMessage, { props: { message: 'Kaputt' } })
    const root = wrapper.get('[data-testid="import-error"]')
    expect(root.attributes('role')).toBe('alert')
    expect(wrapper.findAll('p')).toHaveLength(1)
    expect(wrapper.text()).toBe('Kaputt')
  })

  it('zeigt mit showTip zusätzlich den Hinweis', () => {
    const wrapper = mount(ImportErrorMessage, { props: { message: 'Kaputt', showTip: true } })
    expect(wrapper.findAll('p')).toHaveLength(2)
    expect(wrapper.get('.tip').text()).toBe(t('home.error.tip'))
  })
})
