import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import router from '../router'
import LearningHub from '../pages/LearningHub.vue'
import { inlineTokens } from '../data/learningHub/content'
import { DAILY_PROGRESS_KEY, dateKey, dayProgress, recordDaily } from '../data/learningHub/dailyProgress'
import { MOTTO_KEY, nextWelcomeMotto, welcomeMottos } from '../data/learningHub/mottos'
import BrandMark from '../components/learningHub/BrandMark.vue'
import AuthorSignature from '../components/learningHub/AuthorSignature.vue'
import DailyProgressCard from '../components/learningHub/DailyProgressCard.vue'
import LessonCalendar from '../components/learningHub/LessonCalendar.vue'
import { catalog, dailyLessons, lessonNumbers, lessonTitles, lessonDates, toBlocks } from '../data/learningHub/catalog'

const progressKey = 'english-learning-hub:experienced:v1'
async function pickLesson(wrapper:VueWrapper, n:number) {
  if(!wrapper.find('.calendar-popover').exists())await wrapper.get('.calendar-trigger').trigger('click')
  const targetMonth=lessonDates[n]!.slice(0,7)
  const heading=()=>wrapper.get('.calendar-toolbar strong').text()
  const [year,month]=targetMonth.split('-').map(Number)
  const label=`${year}年 ${month}月`
  for(let i=0;i<120&&heading()!==label;i++){
    const [y,m]=heading().match(/\d+/g)!.map(Number)
    const before=y!*12+m!>year!*12+month!
    await wrapper.get(`[aria-label="${before?'上个月':'下个月'}"]`).trigger('click')
  }
  await wrapper.get(`[data-lesson="${n}"]`).trigger('click')
}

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
    const [,m,d]=lessonDates[lessonNumbers[0]!]!.split('-').map(Number)
    expect(wrapper.get('.calendar-selection').text()).toBe(`${m}月${d}日`)
    expect(wrapper.get('.intro .lesson-date').text()).toBe(lessonDates[lessonNumbers[0]!])
    expect(wrapper.get('.intro .lesson-date').attributes('title')).toBe(lessonTitles[lessonNumbers[0]! - 1])
    expect(wrapper.get('.daily-learning-value').text()).toBe('0 / 5')
    expect(wrapper.get('.daily-review-value').text()).toBe('0 个')
    expect(catalog.find(w => w.id==='13-adapt')?.word).toBe('Adapt')
    expect(new Set(catalog.map(w=>w.id)).size).toBe(catalog.length)
    wrapper.unmount()
  })

  it('renders all appended lesson words and completes their word-specific motions', async () => {
    const wrapper = mount(LearningHub, { global: { plugins: [router] } })
    for (const lesson of dailyLessons) {
      await pickLesson(wrapper,lesson.lesson)
      expect(wrapper.findAll('.entry')).toHaveLength(5)
      for (const word of lesson.words) {
        const entry = wrapper.findAll('.entry').find(el=>el.get('strong').text()===word.word)
        await entry!.trigger('click')
        expect(wrapper.get('.intro h2').text()).toBe(word.word)
        if(wrapper.find('.picture-stage').exists()) {
          expect(wrapper.get('.picture-insight').text()).toContain(word.motion.insight)
          expect(wrapper.find('.motion-timeline').exists()).toBe(false)
          continue
        }
        if(wrapper.find('.lab').exists()) {
          expect(wrapper.get('.lab-feedback').text().length).toBeGreaterThan(10)
          continue
        }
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

  it('supports direct inputs in the four hand-crafted word labs and resets them', async () => {
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    await pickLesson(wrapper,14)
    const choose = async (word:string) => {
      await wrapper.findAll('.entry').find(el=>el.get('strong').text()===word)!.trigger('click')
    }
    await choose('Identify')
    await wrapper.get('[aria-label="检查 Name"]').trigger('click')
    expect(wrapper.get('.lab-feedback').classes()).toContain('caution')
    await wrapper.get('[aria-label="检查 Email"]').trigger('click')
    expect(wrapper.get('.lab-feedback').classes()).toContain('success')
    await choose('Anticipate')
    await wrapper.get('.lab-secondary').trigger('click')
    await wrapper.get('.lab-primary').trigger('click')
    expect(wrapper.get('.lab-feedback').text()).toContain('That’s anticipate')
    await choose('Weigh')
    const first=wrapper.get('.job-option.leading').text()
    await wrapper.get('[aria-label="薪资重要程度"]').setValue('10')
    await wrapper.get('[aria-label="时间自由重要程度"]').setValue('90')
    expect(wrapper.get('.job-option.leading').text()).not.toBe(first)
    await pickLesson(wrapper,15)
    await choose('Negotiate')
    await wrapper.get('[aria-label="你的报价"]').setValue('650')
    await wrapper.get('.lab-primary').trigger('click')
    expect(wrapper.get('.lab-feedback').classes()).toContain('caution')
    await wrapper.get('[aria-label="你的报价"]').setValue('730')
    await wrapper.get('.lab-primary').trigger('click')
    expect(wrapper.get('.lab-feedback').text()).toContain('双方同意 ¥730')
    await wrapper.get('.reset-button').trigger('click')
    expect((wrapper.get('[aria-label="你的报价"]').element as HTMLInputElement).value).toBe('650')
    wrapper.unmount()
  })

  it('selects a historical lesson directly by verified date and keeps global search', async () => {
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    expect(lessonDates[1]).toBe('2026-12-17')
    expect(lessonDates[13]).toBe('2026-12-29')
    await pickLesson(wrapper,15)
    expect(wrapper.find('.calendar-popover').exists()).toBe(false)
    await wrapper.get('.calendar-trigger').trigger('click')
    expect(wrapper.get('.calendar-day[data-lesson="15"]').attributes('data-date')).toBe('2026-12-31')
    await wrapper.get('.calendar-day[data-date="2026-12-17"]').trigger('click')
    expect(wrapper.get('.calendar-selection').text()).toContain('12月17日')
    expect(wrapper.find('.calendar-popover').exists()).toBe(false)
    await wrapper.get('.calendar-trigger').trigger('click')
    expect(wrapper.get('.calendar-day[data-lesson="1"]').attributes('aria-pressed')).toBe('true')
    expect(document.getElementById('calendar-date-tooltip')).toBeNull()
    await wrapper.get('.calendar-day[data-lesson="15"]').trigger('mouseenter')
    expect(document.getElementById('calendar-date-tooltip')?.textContent).toContain('Reconcile')
    await wrapper.get('.calendar-day[data-lesson="15"]').trigger('mouseleave')
    expect(document.getElementById('calendar-date-tooltip')).toBeNull()
    expect(wrapper.get('.calendar-selection').text()).toContain('12月17日')
    await wrapper.get('.calendar-trigger').trigger('click')
    await wrapper.get('#word-search').setValue('zzz-not-a-word')
    expect(wrapper.text()).toContain('没有匹配的词汇')
    await wrapper.get('.search-clear').trigger('click')
    expect(wrapper.get('.calendar-selection').text()).toContain('12月17日')
    expect(wrapper.findAll('.entry')).toHaveLength(5)
    await wrapper.get('.calendar-trigger').trigger('click')
    await wrapper.get('.all-lessons').trigger('click')
    expect(wrapper.get('.calendar-selection').text()).toContain('全部词汇')
    expect(wrapper.findAll('.entry').length).toBeGreaterThan(5)
    wrapper.unmount()
  })

  it('navigates between months as new daily lessons arrive', async () => {
    const wrapper=mount(LessonCalendar,{props:{
      modelValue:16,
      lessons:[{number:15,title:'沟通',date:'2026-12-31'},{number:16,title:'新课程',date:'2027-01-01'}],
      today:'2027-01-01',
    }})
    expect(wrapper.find('.calendar-popover').exists()).toBe(false)
    await wrapper.get('.calendar-trigger').trigger('click')
    expect(wrapper.get('.calendar-toolbar strong').text()).toBe('2027年 1月')
    expect(wrapper.get('[aria-label="下个月"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[aria-label="上个月"]').trigger('click')
    expect(wrapper.get('.calendar-toolbar strong').text()).toBe('2026年 12月')
    expect(wrapper.findAll('.today-tag')).toHaveLength(0)
    expect(wrapper.findAll('.calendar-day i')).toHaveLength(0)
    await wrapper.get('[data-date="2026-12-31"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[15]])
    expect(wrapper.find('.calendar-popover').exists()).toBe(false)
    await wrapper.get('.calendar-trigger').trigger('click')
    expect(wrapper.get('[data-date="2027-01-01"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-date="2027-01-01"]').attributes('aria-current')).toBe('date')
    expect(wrapper.findAll('.today-tag')).toHaveLength(1)
    expect(wrapper.get('.today-tag').text()).toBe('今')
    wrapper.unmount()
  })

  it('renders all root formula diagrams and basic markdown safely', async () => {
    expect(inlineTokens('\\+ **bold** and *italic*')).toEqual([
      {kind:'text',text:'+'},{kind:'text',text:' '},{kind:'strong',text:'bold'},{kind:'text',text:' and '},{kind:'em',text:'italic'}
    ])
    expect(toBlocks('- first\n- second')).toEqual([{kind:'list',ordered:false,items:['first','second']}])
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    await pickLesson(wrapper,15)
    for(const word of ['Express','Convince','Reconcile']){
      await wrapper.findAll('.entry').find(el=>el.get('strong').text()===word)!.trigger('click')
      expect(wrapper.get('.root-formula').findAll('.root-part')).toHaveLength(2)
      expect(wrapper.get('.root-plus').text()).toBe('+')
      expect(wrapper.get('.root-formula figcaption').text()).toContain(word)
      expect(wrapper.get('.lesson-content').text()).not.toContain('\\+')
    }
    expect(catalog.every(w=>!/(Current (?:value|selection) unavailable|> \*\*Slider\*\*)/.test(w.body))).toBe(true)
    expect(catalog.find(w=>w.id==='01-assume')?.word).toBe('Assume')
    expect(catalog.find(w=>w.id==='15-reconcile')?.word).toBe('Reconcile')
    wrapper.unmount()
  })

  it('links each word to Cambridge and plays the current word, stopping on selection', async () => {
    const speak=vi.fn(),cancel=vi.fn()
    class MockSpeech {
      lang='';rate=1;voice:unknown;onend:unknown;onerror:unknown
      constructor(public text:string){}
    }
    vi.stubGlobal('speechSynthesis',{speak,cancel,getVoices:()=>[]})
    vi.stubGlobal('SpeechSynthesisUtterance',MockSpeech)
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    try {
      await pickLesson(wrapper,15)
      await wrapper.findAll('.entry').find(el=>el.get('strong').text()==='Reconcile')!.trigger('click')
      expect(wrapper.get('.dictionary-word').attributes('href')).toBe('https://dictionary.cambridge.org/dictionary/english/reconcile')
      expect(wrapper.get('.dictionary-word').attributes('target')).toBe('_blank')
      expect(wrapper.findAll('.intro a')).toHaveLength(1)
      expect(wrapper.get('.pronunciation-button').text()).toBe('')
      await wrapper.get('.pronunciation-button').trigger('click')
      expect(speak).toHaveBeenCalledWith(expect.objectContaining({text:'Reconcile',lang:'en-US'}))
      expect(wrapper.get('.pronunciation-button').attributes('aria-pressed')).toBe('true')
      await pickLesson(wrapper,12)
      expect(cancel).toHaveBeenCalled()
      expect(wrapper.get('.dictionary-word').attributes('href')).toBe('https://dictionary.cambridge.org/dictionary/english/account-for')
      expect(wrapper.get('.pronunciation-button').attributes('aria-pressed')).toBe('false')
    }finally{wrapper.unmount();vi.unstubAllGlobals()}
  })

  it('shows static diagrams immediately for words that do not need clicks', async () => {
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    await pickLesson(wrapper,15)
    expect(wrapper.get('.intro h2').text()).toBe('Express')
    expect(wrapper.get('.picture-stage').text()).toContain('内心')
    expect(wrapper.get('.picture-insight').text()).toContain('Express')
    expect(wrapper.find('.reset-button').exists()).toBe(false)
    expect(wrapper.find('.motion-timeline').exists()).toBe(false)
    wrapper.unmount()
  })

  it('selects a new original welcome line on each visit, without repetition across the pool', () => {
    localStorage.removeItem(MOTTO_KEY)
    const seen=new Set<string>()
    let previous=''
    for(let i=0;i<welcomeMottos.length;i++){
      const motto=nextWelcomeMotto(localStorage)
      expect(seen.has(motto)).toBe(false)
      seen.add(motto)
      previous=motto
    }
    expect(nextWelcomeMotto(localStorage)).not.toBe(previous)
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    expect(wrapper.find('.brand-caption').exists()).toBe(false)
    expect(wrapper.find('.daily-motto').exists()).toBe(false)
    wrapper.unmount()
  })

  it('tracks pointer movement anywhere on the page and recenters when it leaves', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>setTimeout(()=>cb(0),0))
    vi.stubGlobal('cancelAnimationFrame',clearTimeout)
    const wrapper=mount(BrandMark)
    try{
      vi.spyOn(wrapper.element,'getBoundingClientRect').mockReturnValue({left:10,top:10,width:32,height:32,right:42,bottom:42,x:10,y:10,toJSON:()=>({})})
      document.dispatchEvent(new MouseEvent('pointermove',{clientX:600,clientY:300}))
      await vi.advanceTimersByTimeAsync(10)
      expect(wrapper.get('.brand-eyes').attributes('style')).toMatch(/translate\(1\.[0-9]+px,\s*0\.[0-9]+px\)/)
      document.dispatchEvent(new Event('pointerleave'))
      await vi.advanceTimersByTimeAsync(1)
      expect(wrapper.get('.brand-eyes').attributes('style')).toMatch(/translate\(0px,\s*0px\)/)
    }finally{wrapper.unmount();vi.unstubAllGlobals();vi.useRealTimers()}
  })

  it('reveals a private-feeling signature easter egg only when clicked', async () => {
    vi.useFakeTimers()
    const wrapper=mount(AuthorSignature)
    try{
      expect(wrapper.get('.author-signature').text()).toContain('Panjunyuan')
      expect(wrapper.find('.signature-note').exists()).toBe(false)
      const seen=new Set<string>()
      let previous=''
      for(let i=0;i<4;i++){
        await wrapper.get('.author-signature').trigger('click')
        const text=wrapper.get('.signature-note').text()
        expect(seen.has(text)).toBe(false)
        seen.add(text)
        previous=text
        expect(document.querySelectorAll('.signature-particle')).toHaveLength(18)
      }
      expect([...seen].some(text=>/[\u4e00-\u9fff]/.test(text))).toBe(true)
      expect([...seen].some(text=>/^[A-Za-z]/.test(text))).toBe(true)
      expect([...seen].sort()).toEqual(['逮到一只好奇心。 ✦','Congratulations. You found absolutely nothing useful. ✦','这个按钮的唯一职责，就是让你开心一下。 ✦','Nothing to see here. Except you. ✦'].sort())
      await wrapper.get('.author-signature').trigger('click')
      expect(wrapper.get('.signature-note').text()).not.toBe(previous)
      await vi.advanceTimersByTimeAsync(1900)
      expect(document.querySelector('.signature-burst')).toBeNull()
      expect(wrapper.find('.signature-note').exists()).toBe(true)
      await vi.advanceTimersByTimeAsync(2500)
      expect(wrapper.find('.signature-note').exists()).toBe(false)
      expect(document.querySelector('.signature-burst')).toBeNull()
    }finally{wrapper.unmount();vi.useRealTimers()}
  })

  it('keeps the mobile navigation collapsed initially and closes it on explicit word selection', async () => {
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    const button=wrapper.get('.mobile-catalog-toggle')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('.catalog').classes()).not.toContain('catalog-open')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('.catalog').classes()).toContain('catalog-open')
    await wrapper.get('#word-search').setValue('Reconcile')
    expect(button.attributes('aria-expanded')).toBe('true')
    await wrapper.findAll('.entry').find(el=>el.get('strong').text()==='Reconcile')!.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('.intro h2').text()).toBe('Reconcile')
    wrapper.unmount()
  })

  it('keeps a full desktop progress card and a compact expandable mobile dock', async () => {
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    expect(wrapper.get('.desktop-progress .today-card').attributes('style')??'').not.toContain('display: none')
    const toggle=wrapper.get('.mobile-progress-dock .progress-toggle')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('#today-progress-details').attributes('style')).toContain('display: none')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('#today-progress-details').attributes('style')??'').not.toContain('display: none')
    await wrapper.get('.progress-dock').trigger('keydown.esc')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('.lesson-navigation .nav-prev').attributes('aria-label')).toBe('上一个词')
    expect(wrapper.get('.lesson-navigation .nav-next').attributes('aria-label')).toBe('下一个词')
    wrapper.unmount()
  })

  it('changes the progress expression at each learned word and animates review too', async () => {
    const wrapper=mount(DailyProgressCard,{props:{learned:0,reviewed:0,goal:5}})
    const faces=['🙂','😊','😄','😁','🤩','🥳']
    for(let learned=0;learned<=5;learned++){
      await wrapper.setProps({learned})
      expect(wrapper.get('.mood-face').text()).toBe(faces[learned])
      expect(wrapper.get('.daily-progress-fill').attributes('style')).toContain(`width: ${learned*20}%`)
      expect(wrapper.get('.daily-progress-track').attributes('aria-valuenow')).toBe(String(learned))
    }
    await wrapper.setProps({learned:0,reviewed:1})
    expect(wrapper.get('.mood-face').text()).toBe('😊')
    expect(wrapper.get('.mood-character').classes()).toContain('pop')
    expect(wrapper.get('.daily-review-value').text()).toBe('1 个')
    wrapper.unmount()
  })

  it('records deliberate daily learning and review separately, with undo and persistence', async () => {
    localStorage.setItem(progressKey,JSON.stringify(['15-express']))
    const wrapper=mount(LearningHub,{global:{plugins:[router]}})
    await pickLesson(wrapper,15)
    const action=()=>wrapper.get('.lesson-navigation .primary')
    expect(action().text()).toBe('完成复习')
    expect(wrapper.get('.daily-review-value').text()).toBe('0 个')
    await action().trigger('click')
    expect(wrapper.get('.daily-review-value').text()).toBe('1 个')
    expect(wrapper.get('.daily-learning-value').text()).toBe('0 / 5')
    expect(wrapper.get('.mood-face').text()).toBe('😊')
    expect(action().text()).toBe('✓ 今日已复习')
    await action().trigger('click')
    expect(wrapper.get('.daily-review-value').text()).toBe('0 个')
    expect(JSON.parse(localStorage.getItem(progressKey)||'[]')).toEqual(['15-express'])
    await action().trigger('click')
    await wrapper.findAll('.entry').find(el=>el.get('strong').text()==='Assure')!.trigger('click')
    expect(action().text()).toBe('标记已体验')
    await action().trigger('click')
    expect(wrapper.get('.daily-learning-value').text()).toBe('1 / 5')
    const saved=JSON.parse(localStorage.getItem(DAILY_PROGRESS_KEY)||'{}')
    expect(saved[dateKey()]).toEqual({learned:['15-assure'],reviewed:['15-express']})
    const express=wrapper.findAll('.entry').find(el=>el.get('strong').text()==='Express')!
    const assure=wrapper.findAll('.entry').find(el=>el.get('strong').text()==='Assure')!
    const convince=wrapper.findAll('.entry').find(el=>el.get('strong').text()==='Convince')!
    expect(express.get('.done-badge').attributes('aria-label')).toBe('已体验')
    expect(assure.get('.done-badge').attributes('aria-label')).toBe('已体验')
    expect(convince.find('.done-badge').exists()).toBe(false)
    expect(express.attributes('aria-pressed')).toBe('false')
    expect(assure.attributes('aria-pressed')).toBe('true')

    expect(dayProgress(saved,'2000-01-01')).toEqual({learned:[],reviewed:[]})
    expect(recordDaily(saved,dateKey(),'15-assure','reviewed')).toEqual(saved)
    wrapper.unmount()
    const restored=mount(LearningHub,{global:{plugins:[router]}})
    expect(restored.get('.daily-learning-value').text()).toBe('1 / 5')
    expect(restored.get('.daily-review-value').text()).toBe('1 个')
    restored.unmount()
  })

  it('hides the legacy entrance and preserves the current interaction and progress', async () => {
    await router.push('/')
    await router.isReady()
    const wrapper = mount(LearningHub, { global: { plugins: [router] } })
    expect(wrapper.text()).toContain('Word in Motion.')
    expect(wrapper.findAll('.hub-nav a')).toHaveLength(0)
    expect(wrapper.find('.legacy-link').exists()).toBe(false)
    await pickLesson(wrapper,13)
    const button = (label: string) => wrapper.findAll('button').find(el => el.text() === label)!
    await button('切换手机窄屏').trigger('click')
    await button('改成纵排').trigger('click')
    expect(wrapper.text()).toContain('这就是 adapt')
    await button('标记已体验').trigger('click')
    expect(JSON.parse(localStorage.getItem(progressKey) || '[]')).toHaveLength(1)
    wrapper.unmount()
    const restored = mount(LearningHub, { global: { plugins: [router] } })
    expect(restored.get('.daily-learning-value').text()).toBe('1 / 5')
    restored.unmount()
  })
})
