import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import router from '../router'
import LearningHub from '../pages/LearningHub.vue'
import { catalog } from '../data/learningHub/catalog'

const progressKey = 'english-learning-hub:experienced:v1'

afterEach(() => localStorage.clear())

describe('Learning Hub entry points', () => {
  it('opens the new learning experience at the homepage and retains its old URLs', () => {
    for (const path of ['/', '/learning-hub', '/learning-hub-preview']) {
      const route = router.resolve(path)
      expect(route.name).toBe('learning-hub')
      expect(route.matched).toHaveLength(1)
    }
  })

  it('keeps the old app and all its existing detail, history and review URLs', () => {
    for (const [path, name] of [['/legacy', 'home'], ['/history', 'history'], ['/review', 'review'], ['/word/example', 'word-detail']]) {
      const route = router.resolve(path)
      expect(route.name).toBe(name)
      expect(route.matched[0]?.path).toBe('/legacy')
      expect(route.matched).toHaveLength(2)
    }
  })

  it('renders only one legacy entrance and preserves the current interaction and progress', async () => {
    await router.push('/')
    await router.isReady()
    const wrapper = mount(LearningHub, { global: { plugins: [router] } })
    expect(wrapper.text()).toContain('感受词义，而不只是背诵。')
    expect(wrapper.findAll('.hub-nav a')).toHaveLength(1)
    expect(wrapper.get('.legacy-link').attributes('href')).toBe('/legacy')
    await wrapper.get('#word-search').setValue('Adapt')
    const button = (label: string) => wrapper.findAll('button').find(el => el.text() === label)!
    await button('切换手机窄屏').trigger('click')
    await button('改成纵排').trigger('click')
    expect(wrapper.text()).toContain('这就是 adapt')
    await button('标记已体验').trigger('click')
    expect(JSON.parse(localStorage.getItem(progressKey) || '[]')).toHaveLength(1)
    wrapper.unmount()
    const restored = mount(LearningHub, { global: { plugins: [router] } })
    expect(restored.text()).toContain(`1 / ${catalog.length}`)
    restored.unmount()
  })
})
