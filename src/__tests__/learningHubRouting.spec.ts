import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import router from '../router'
import LearningHub from '../pages/LearningHub.vue'
import { catalog, dailyLessons, lessonNumbers, lessonTitles } from '../data/learningHub/catalog'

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

  it('starts at the latest dated lesson and keeps original lesson identifiers', async () => {
    localStorage.setItem(progressKey, JSON.stringify(['13-adapt']))
    const wrapper = mount(LearningHub, { global: { plugins: [router] } })
    expect((wrapper.get('#lesson-filter').element as HTMLSelectElement).value).toBe(String(lessonNumbers[0]))
    expect(wrapper.text()).toContain(lessonTitles[lessonNumbers[0]! - 1])
    expect(wrapper.text()).toContain(`1 / ${catalog.length}`)
    expect(catalog.find(w => w.id==='13-adapt')?.word).toBe('Adapt')
    expect(new Set(catalog.map(w=>w.id)).size).toBe(catalog.length)
    wrapper.unmount()
  })

  it('renders all appended lesson words and completes their word-specific motions', async () => {
    const wrapper = mount(LearningHub, { global: { plugins: [router] } })
    for (const lesson of dailyLessons) {
      await wrapper.get('#lesson-filter').setValue(String(lesson.lesson))
      expect(wrapper.findAll('.entry')).toHaveLength(5)
      for (const word of lesson.words) {
        const entry = wrapper.findAll('.entry').find(el=>el.get('strong').text()===word.word)
        await entry!.trigger('click')
        expect(wrapper.get('.intro h2').text()).toBe(word.word)
        expect(wrapper.get('.scene-header').text()).toContain('1 / '+word.motion.frames.length)
        for(let i=1;i<word.motion.frames.length;i++) {
          await wrapper.get('.controls .primary').trigger('click')
        }
        expect(wrapper.get('.feedback').text()).toBe(word.motion.insight)
        expect(wrapper.get('.controls .primary').attributes('disabled')).toBeDefined()
      }
    }
    wrapper.unmount()
  })

  it('renders only one legacy entrance and preserves the current interaction and progress', async () => {
    await router.push('/')
    await router.isReady()
    const wrapper = mount(LearningHub, { global: { plugins: [router] } })
    expect(wrapper.text()).toContain('感受词义，而不只是背诵。')
    expect(wrapper.findAll('.hub-nav a')).toHaveLength(1)
    expect(wrapper.get('.legacy-link').attributes('href')).toBe('/legacy')
    await wrapper.get('#lesson-filter').setValue('13')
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
