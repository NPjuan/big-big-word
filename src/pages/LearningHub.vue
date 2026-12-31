<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { catalog, lessonDates, lessonTitles, lessonNumbers, wordCount, occurrences, type LessonWord } from '@/data/learningHub/catalog'
import { motions } from '@/data/learningHub/motions'
import MotionLab, { type LabKind } from '@/components/learningHub/MotionLab.vue'
import LessonCalendar from '@/components/learningHub/LessonCalendar.vue'
import LessonBody from '@/components/learningHub/LessonBody.vue'
import DailyProgressCard from '@/components/learningHub/DailyProgressCard.vue'
import AuthorSignature from '@/components/learningHub/AuthorSignature.vue'
import BrandMark from '@/components/learningHub/BrandMark.vue'
import { DAILY_GOAL, DAILY_PROGRESS_KEY, dateKey, dayProgress, readDailyProgress, recordDaily, type DailyProgress } from '@/data/learningHub/dailyProgress'

const search=ref('')
const latestLesson=lessonNumbers[0] ?? 1
const lesson=ref<number>(latestLesson)
const lessonOptions=lessonNumbers.map(number=>({ number,title:lessonTitles[number-1]??'',date:lessonDates[number]!,words:catalog.filter(w=>w.lesson===number).map(w=>w.word) }))
const selected=ref(catalog.find(w=>w.lesson===latestLesson)?.id ?? catalog[0]!.id)
const active=computed(()=>catalog.find(w=>w.id===selected.value) ?? catalog[0]!)
const dictionaryUrl=computed(()=>`https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(active.value.word.trim().toLowerCase().replace(/\s+/g,'-'))}`)
const speaking=ref(false)
const speechError=ref('')
let utterance:SpeechSynthesisUtterance|null=null
function stopPronunciation(){
 if(utterance){
  utterance.onend=null;utterance.onerror=null
  utterance=null
  window.speechSynthesis?.cancel()
 }
 speaking.value=false
}
function playPronunciation(){
 if(speaking.value){stopPronunciation();return}
 speechError.value=''
 const synth=window.speechSynthesis
 if(!synth||typeof window.SpeechSynthesisUtterance!=='function'){
  speechError.value='此浏览器暂不支持朗读，点击单词可在剑桥词典听原声。'
  return
 }
 try{
  const speech=new window.SpeechSynthesisUtterance(active.value.word)
  speech.lang='en-US';speech.rate=.88
  const voices=synth.getVoices()
  const voice=voices.find(v=>v.lang.toLowerCase()==='en-us'&&v.localService)??voices.find(v=>v.lang.toLowerCase()==='en-us')??voices.find(v=>v.lang.toLowerCase().startsWith('en'))
  if(voice){speech.voice=voice;speech.lang=voice.lang}
  utterance=speech;speaking.value=true
  speech.onend=()=>{if(utterance===speech){utterance=null;speaking.value=false}}
  speech.onerror=()=>{if(utterance===speech){utterance=null;speaking.value=false;speechError.value='朗读暂不可用，可点击单词到剑桥词典听原声。'}}
  synth.speak(speech)
 }catch{utterance=null;speaking.value=false;speechError.value='朗读暂不可用，可点击单词到剑桥词典听原声。'}
}
watch(()=>active.value.id,()=>{stopPronunciation();speechError.value=''})
onBeforeUnmount(stopPronunciation)

const groups=computed(()=>{
  const q=search.value.trim().toLowerCase()
  const pool=catalog.filter(w=>q ? [w.word,w.meaning,w.core,lessonTitles[w.lesson-1]].some(s=>s?.toLowerCase().includes(q)) : !lesson.value || w.lesson===lesson.value)
  const unique=new Map<string,LessonWord>()
  for(const w of [...pool].reverse()) if(!unique.has(w.key))unique.set(w.key,w)
  return lesson.value&&!q ? pool : [...unique.values()]
})
const labs:Record<string,LabKind>={'14-identify':'identify','14-anticipate':'anticipate','14-weigh':'weigh','15-negotiate':'negotiate'}
const lab=computed(()=>labs[active.value.id])
const labReset=ref(0)
const modeLabels={flow:'关联与传递',bars:'程度与变化',cards:'辨析与观察',stack:'结构与顺序',path:'过程与行动'}
const approvedForm={
 adapt:{action:'屏幕变窄以后，怎样让表单更好用？',example:'We adapted the form for smaller screens.',translation:'我们改造了表单，使其适应较小的屏幕。'},
 adjust:{action:'调整字段间距，观察结构是否发生改变。',example:'I adjusted the spacing between the fields.',translation:'我微调了表单字段之间的间距。'},
 transform:{action:'把一张完整表单变成分步骤流程。',example:'We transformed the form into a step-by-step wizard.',translation:'我们把表单改造成了分步骤的向导。'},
}
const form=computed(()=>active.value.motion ? undefined : approvedForm[active.value.key as keyof typeof approvedForm])
const scene=computed(()=>active.value.motion ?? motions[active.value.key])
// Some concepts read better as a direct comparison, with no forced click.
const pictureWords=new Set(['recognize','genuine','reliable','distinguish','subtle','perspective','ambiguous','underlying','constraint','feasible','correspond','alternative','infer','imply','consistent','perceive','reluctant','express','reconcile'])
const staticScene=computed(()=>!!scene.value&&!lab.value&&!form.value&&(scene.value.presentation==='static'||(scene.value.presentation===undefined&&pictureWords.has(active.value.key))))
const pictureFrames=computed(()=>{const frames=scene.value?.frames??[];return frames.length===1?frames:frames.length>1?[frames[0]!,frames[frames.length-1]!]:[]})

const frame=ref(0)
const currentFrame=computed(()=>scene.value?.frames[frame.value]??[])
const complete=computed(()=>!!scene.value && frame.value>=scene.value.frames.length-1)
const phone=ref(false),stacked=ref(false),gap=ref(8),wizard=ref(false),step=ref(0)
const fields=['Name','Email','Company']
function reset(){labReset.value++;phone.value=false;stacked.value=false;gap.value=8;wizard.value=false;step.value=0;frame.value=0}
function advance(){if(scene.value)frame.value=Math.min(frame.value+1,scene.value.frames.length-1)}
function choose(w:LessonWord){selected.value=w.id;reset();recall.value=false}
const mobileCatalogOpen=ref(false)
const catalogRoot=ref<HTMLElement|null>(null)
const mobileCatalogTrigger=ref<HTMLButtonElement|null>(null)
function closeMobileCatalog(restore=false){
 if(!mobileCatalogOpen.value)return
 mobileCatalogOpen.value=false
 if(restore)void nextTick(()=>mobileCatalogTrigger.value?.focus({preventScroll:true}))
}
function toggleMobileCatalog(){if(mobileCatalogOpen.value)closeMobileCatalog();else mobileCatalogOpen.value=true}
function closeOutsideCatalog(event:PointerEvent){if(mobileCatalogOpen.value&&event.target instanceof Node&&!catalogRoot.value?.contains(event.target))closeMobileCatalog()}
onMounted(()=>document.addEventListener('pointerdown',closeOutsideCatalog))
onBeforeUnmount(()=>document.removeEventListener('pointerdown',closeOutsideCatalog))
function chooseEntry(w:LessonWord){choose(w);closeMobileCatalog(true)}
function selectLesson(){search.value='';const first=catalog.find(w=>!lesson.value||w.lesson===lesson.value);if(first)choose(first);if(lesson.value)closeMobileCatalog(true)}
const contextWords=computed(()=>occurrences(active.value.key))
const lessonWords=computed(()=>catalog.filter(w=>w.lesson===active.value.lesson))
const mobileLessonCaption=computed(()=>{
 if(search.value)return '搜索结果'
 if(!lesson.value)return '全部词汇'
 const date=lessonDates[lesson.value]?.split('-').map(Number)
 return date?`${date[1]}月${date[2]}日`:'课程日期'
})
const mobileWordPosition=computed(()=>Math.max(1,lessonWords.value.findIndex(w=>w.id===active.value.id)+1))

function move(dir:number){const i=lessonWords.value.findIndex(w=>w.id===active.value.id);const next=lessonWords.value[i+dir];if(next){lesson.value=next.lesson;search.value='';choose(next);closeMobileCatalog();if(window.matchMedia?.('(max-width: 760px)').matches)void nextTick(()=>document.getElementById('active-word')?.scrollIntoView({block:'start',behavior:'auto'}))}}
const feedback=computed(()=>{
 if(form.value && active.value.key==='adapt')return !phone.value?'先改变使用环境：切换到窄屏。':stacked.value?'这就是 adapt：根据新环境，改变原来的布局。':'环境已经改变，横排字段现在显得拥挤。试试改成纵排。'
 if(form.value && active.value.key==='adjust')return gap.value===8?'原来的间距为 8px。点击 + 或 − 微调。':'这就是 adjust：间距变了，表单的结构和内容没变。'
 if(form.value && active.value.key==='transform')return wizard.value?'这就是 transform：同样的内容，变成了全新的使用方式。':'现在是普通表单，所有字段在同一页。'
 return complete.value ? scene.value?.insight : frame.value ? '继续操作，观察发生了什么变化。' : '操作后观察画面变化，再体会这个词的含义。'
})
const recall=ref(false)
const KEY='english-learning-hub:experienced:v1'
function readProgress():string[]{
  try{const raw:unknown=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(raw)?raw.filter((x):x is string=>typeof x==='string'&&catalog.some(w=>w.id===x)):[]}catch{return []}
}
const visited=ref(readProgress())
const validIds=new Set(catalog.map(w=>w.id))
function loadDaily():DailyProgress{try{return readDailyProgress(localStorage.getItem(DAILY_PROGRESS_KEY),validIds)}catch{return {}}}
const dailyLog=ref(loadDaily())
const today=ref(dateKey())
const currentDay=computed(()=>dayProgress(dailyLog.value,today.value))
const newlyLearned=computed(()=>currentDay.value.learned.length)
const reviewedToday=computed(()=>currentDay.value.reviewed.length)
function refreshDate(){today.value=dateKey()}
let dateTimer:ReturnType<typeof setInterval>|undefined
onMounted(()=>{dateTimer=setInterval(refreshDate,60000);window.addEventListener('focus',refreshDate)})
onBeforeUnmount(()=>{if(dateTimer!==undefined)clearInterval(dateTimer);window.removeEventListener('focus',refreshDate)})
const saved=ref(true)
const activeDayKind=computed(()=>currentDay.value.learned.includes(active.value.id)?'learned':currentDay.value.reviewed.includes(active.value.id)?'reviewed':undefined)
const completionLabel=computed(()=>activeDayKind.value==='learned'?'✓ 今日已学习':activeDayKind.value==='reviewed'?'✓ 今日已复习':visited.value.includes(active.value.id)?'完成复习':'标记已体验')
function persistProgress(){
 try{localStorage.setItem(KEY,JSON.stringify(visited.value));localStorage.setItem(DAILY_PROGRESS_KEY,JSON.stringify(dailyLog.value));saved.value=true}catch{saved.value=false}
}
function mark(){
 refreshDate()
 const id=active.value.id,kind=activeDayKind.value
 if(kind){dailyLog.value=recordDaily(dailyLog.value,today.value,id,kind,true);if(kind==='learned')visited.value=visited.value.filter(x=>x!==id)}
 else if(visited.value.includes(id))dailyLog.value=recordDaily(dailyLog.value,today.value,id,'reviewed')
 else{visited.value=[...visited.value,id];dailyLog.value=recordDaily(dailyLog.value,today.value,id,'learned')}
 persistProgress()
}
function undoExperience(){
 refreshDate()
 const id=active.value.id
 visited.value=visited.value.filter(x=>x!==id)
 const kind=activeDayKind.value
 if(kind)dailyLog.value=recordDaily(dailyLog.value,today.value,id,kind,true)
 persistProgress()
}
function barLabel(s:string){return s.replace(/:\d+$/,'')}
function barValue(s:string){const n=Number(s.match(/:(\d+)$/)?.[1]??0);return Math.max(0,Math.min(100,n))}
watch(search,()=>{if(groups.value.length&&!groups.value.some(w=>search.value.trim()||!lesson.value ? w.key===active.value.key : w.id===active.value.id))choose(groups.value[0]!)})
</script>

<template>
  <main class="hub">
    <div class="shell">
      <header class="top">
        <div class="brand" aria-label="Word in Motion"><BrandMark/><div class="brand-copy"><div class="brand-wordmark">Word <i>in</i> <span>Motion<span class="brand-period">.</span></span></div></div></div>
        <div class="header-tools"><AuthorSignature/><DailyProgressCard class="mobile-progress-dock" :learned="newlyLearned" :reviewed="reviewedToday" :goal="DAILY_GOAL"/></div>
      </header>
      <div class="layout">
        <aside ref="catalogRoot" class="catalog" :class="{'catalog-open':mobileCatalogOpen}" aria-label="词汇" @keydown.esc="closeMobileCatalog(true)">
          <button ref="mobileCatalogTrigger" class="mobile-catalog-toggle" type="button" :aria-expanded="mobileCatalogOpen" aria-controls="catalog-controls" @click="toggleMobileCatalog">
            <span class="mobile-catalog-icon" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M7 5h10M7 10h10M7 15h10"/><circle cx="3" cy="5" r=".75"/><circle cx="3" cy="10" r=".75"/><circle cx="3" cy="15" r=".75"/></svg></span>
            <span class="mobile-catalog-caption"><b>{{mobileLessonCaption}}</b><small>{{mobileCatalogOpen?'收起词汇列表':'选择课程或查找单词'}}</small></span>
            <span class="mobile-catalog-count">{{mobileWordPosition}} / {{lessonWords.length}}</span>
            <svg class="mobile-catalog-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg>
          </button>
          <div id="catalog-controls" class="catalog-controls">
          <label for="word-search">查找单词</label>
          <div class="searchbox"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/></svg><input id="word-search" v-model="search" type="search" placeholder="搜索英文或中文…" autocomplete="off"/><button v-if="search" type="button" class="search-clear" aria-label="清除搜索" @click="search=''">×</button></div>
          <span class="lesson-label calendar-label">课程日历</span>
          <LessonCalendar v-model="lesson" :lessons="lessonOptions" :today="today" @change="selectLesson"/>
          <p class="small result-count">{{ search?'搜索全部课程':lesson?'本期词汇':'全部词汇' }} · {{ groups.length }} 个</p>
          <div class="entries">
            <button v-for="w in groups" :key="w.id" class="entry" :aria-pressed="selected===w.id || ((!lesson||Boolean(search)) && w.key===active.key)" @click="chooseEntry(w)">
              <strong>{{ w.word }}</strong><span>{{ w.meaning }}</span><small v-if="!lesson||search">{{ occurrences(w.key).map(o=>lessonDates[o.lesson]).join('、') }}</small>
              <span v-if="visited.includes(w.id)" class="done-badge" role="img" aria-label="已体验" title="已体验"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 6.2 2.2 2.2 4.7-5"/></svg></span>
            </button>
          </div>
          <p v-if="!groups.length" class="muted">没有匹配的词汇，换个关键词试试。</p>
          <p class="small catalog-footnote">学习记录保存在当前浏览器。</p>
          </div>
        </aside>
        <article id="active-word" :key="active.id" class="word">
          <section class="intro">
            <div class="intro-main">
            <div class="word-title-row">
            <h2><a :href="dictionaryUrl" target="_blank" rel="noopener noreferrer" class="dictionary-word" :aria-label="'在剑桥词典查询 '+active.word+'（新标签页）'" title="打开剑桥词典">{{ active.word }}<svg class="dictionary-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4h5v5M16 4l-7 7M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3"/></svg></a></h2>
              <time class="lesson-date" :class="{'mobile-date-redundant':lesson===active.lesson&&!search}" :datetime="lessonDates[active.lesson]" :title="lessonTitles[active.lesson-1]">{{lessonDates[active.lesson]}}</time>
            </div>
            <div class="pronunciation-row"><span class="phonetic">{{ active.pronunciation }}</span><button class="pronunciation-button" type="button" :aria-label="speaking?'停止播放':'播放 '+active.word+' 的发音'" :aria-pressed="speaking" :title="speaking?'停止播放':'播放浏览器英语发音'" @click="playPronunciation"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z"/><template v-if="!speaking"><path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></template><template v-else><path d="M16 9h5v6h-5z"/></template></svg></button></div>
            <p v-if="speechError" class="speech-error" role="status">{{speechError}}</p>
            <div v-if="contextWords.length>1" class="occurrences"><span>重复学习于</span><button v-for="w in contextWords" :key="w.id" class="secondary" :aria-pressed="w.id===active.id" @click="choose(w)">{{lessonDates[w.lesson]}}</button></div>
            <h3>{{ active.meaning }}</h3><p>{{ active.core }}</p>
            </div>
            <DailyProgressCard class="desktop-progress" mode="panel" :learned="newlyLearned" :reviewed="reviewedToday" :goal="DAILY_GOAL"/>
          </section>
          <section class="card motion-card">
            <div class="card-heading"><div><span class="eyebrow motion-eyebrow"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 1.8v4M10 14.2v4M1.8 10h4M14.2 10h4M4.3 4.3l2.8 2.8m5.8 5.8 2.8 2.8m0-11.4-2.8 2.8m-5.8 5.8-2.8 2.8" stroke-linecap="round"/></svg> {{staticScene?'WORD IN PICTURE':'WORD IN MOTION'}}</span><h3>{{staticScene?'一眼看懂词义':'亲手试一试'}}</h3></div><button v-if="!staticScene" class="text-button reset-button" @click="reset"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 10a7 7 0 1 1 2 5M3 10V4m0 6h6" stroke-linecap="round" stroke-linejoin="round"/></svg>重置</button></div>
            <p>{{ form?.action || scene?.prompt }}</p>
            <MotionLab v-if="lab" :key="active.id + labReset" :kind="lab"/>
            <template v-else-if="form">
            <div class="stage form-stage" :class="{'is-complete':stacked||gap!==8||wizard}">
              <div v-if="active.key === 'adapt'" class="mock" :class="{ phone }">
                <div class="mock-bar"><span>Contact form</span><span>{{ phone ? 'Mobile' : 'Desktop' }}</span></div>
                <div class="mock-fields" :class="{ stacked: phone && stacked }">
                  <div v-for="field in fields" :key="field" class="mock-field"><span>{{ field }}</span><div class="field-line"><span aria-hidden="true">Enter {{ field.toLowerCase() }}</span></div></div>
                </div>
              </div>
              <div v-else-if="active.key === 'adjust'" class="mock">
                <div class="mock-bar"><span>Contact form</span><span>{{ gap }}px</span></div>
                <div class="mock-fields stacked" :style="{ gap: gap + 'px' }"><div v-for="field in fields" :key="field" class="mock-field"><span>{{ field }}</span><div class="field-line"><span aria-hidden="true">Enter {{ field.toLowerCase() }}</span></div></div></div>
              </div>
              <div v-else class="mock">
                <div class="mock-bar"><span>{{ wizard ? 'Contact wizard' : 'Contact form' }}</span><span>{{ wizard ? (step + 1) + ' / 3' : 'One page' }}</span></div>
                <div class="mock-fields stacked" v-if="!wizard"><div v-for="field in fields" :key="field" class="mock-field"><span>{{ field }}</span><div class="field-line"><span aria-hidden="true">Enter {{ field.toLowerCase() }}</span></div></div></div>
                <div v-else><div class="steps" aria-hidden="true"><span v-for="(_, i) in fields" :key="i" :class="{ filled: i <= step }"></span></div><div class="mock-field" :key="step"><span>{{ fields[step] }}</span><div class="field-line"><span aria-hidden="true">Enter {{ fields[step]?.toLowerCase() }}</span></div></div><div class="wizard-actions"><button class="secondary" :disabled="step === 0" @click="step--">上一步</button><button class="secondary" :disabled="step === fields.length-1" @click="step++">下一步</button></div></div>
              </div>
            </div>
            <div v-if="active.key === 'adapt'" class="controls">
              <button class="secondary" :aria-pressed="phone" @click="phone = !phone; stacked = false">{{ phone ? '切回桌面' : '切换手机窄屏' }}</button>
              <button class="primary" :disabled="!phone || stacked" @click="stacked = true">改成纵排</button>
            </div>
            <div v-else-if="active.key === 'adjust'" class="controls">
              <button class="secondary" aria-label="减小间距" :disabled="gap <= 4" @click="gap -= 4">− 4px</button><button class="primary" aria-label="增大间距" :disabled="gap >= 24" @click="gap += 4">+ 4px</button>
            </div>
            <div v-else class="controls"><button class="primary" :aria-pressed="wizard" @click="wizard = !wizard; step = 0">{{ wizard ? '还原普通表单' : '转变为分步向导' }}</button></div>
            </template>
            <template v-else-if="staticScene && scene">
              <div class="picture-stage" :data-mode="scene.mode">
                <div class="picture-caption"><span><i></i> {{ modeLabels[scene.mode] }}</span><span>词义图解 · 无需操作</span></div>
                <div v-if="active.id==='15-express'" class="word-illustration express-picture" role="img" aria-label="一个人的内心想法经由说话成为另一个人能够接收的信息。">
                  <svg viewBox="0 0 580 170" aria-hidden="true"><defs><linearGradient id="express-paper" x1="0" x2="1"><stop stop-color="#e5efff"/><stop offset="1" stop-color="#d9f4fa"/></linearGradient></defs><rect x="3" y="4" width="574" height="162" rx="17" fill="url(#express-paper)" stroke="#d9e7f7"/><g transform="translate(25 11)"><circle cx="82" cy="91" r="27" fill="#93c5fd"/><path d="M38 145Q41 113 82 113Q123 113 126 145" fill="#4775ba"/><path d="M36 47Q31 23 50 17Q69 4 87 16Q108 1 128 19Q153 15 157 35Q170 52 148 62H55Q42 58 36 47Z" fill="white" stroke="#b1c9e6" stroke-width="2"/><circle cx="91" cy="69" r="5" fill="white" stroke="#b1c9e6"/><circle cx="83" cy="77" r="3" fill="white" stroke="#b1c9e6"/><text x="99" y="42" fill="#345684" font-size="14" text-anchor="middle" font-weight="600">我担心延期</text></g><g transform="translate(210 64)"><path d="M0 20h139m-13-13 13 13-13 13" stroke="#2563eb" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="68" y="7" text-anchor="middle" fill="#2563eb" font-size="13" font-weight="700">Express</text><text x="68" y="41" text-anchor="middle" fill="#64748b" font-size="11">思想 → 语言</text></g><g transform="translate(380 11)"><circle cx="132" cy="91" r="27" fill="#a7e1dd"/><path d="M88 145Q91 113 132 113Q173 113 176 145" fill="#0f766e"/><rect x="-4" y="12" width="179" height="49" rx="12" fill="white" stroke="#9dd6da" stroke-width="2"/><path d="M133 61l5 14 12-14" fill="white" stroke="#9dd6da" stroke-width="2"/><text x="85" y="32" fill="#275867" font-size="11" text-anchor="middle" font-weight="700">I’m concerned about</text><text x="85" y="47" fill="#275867" font-size="11" text-anchor="middle" font-weight="700">the deadline.</text></g></svg>
                </div>
                <div v-else-if="active.id==='15-reconcile'" class="word-illustration reconcile-picture" role="img" aria-label="工作与生活原本相互冲突，通过协调产生一个两者共存的空间。">
                  <svg viewBox="0 0 580 150" aria-hidden="true"><rect x="3" y="3" width="574" height="144" rx="17" fill="#edf4ff" stroke="#d8e5f5"/><circle cx="83" cy="75" r="40" fill="#dbeafe" stroke="#6da0ee" stroke-width="2.5"/><circle cx="186" cy="75" r="40" fill="#fef3c7" stroke="#f3b54c" stroke-width="2.5"/><path d="M126 76h13" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/><text x="83" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#2858a5">工作</text><text x="186" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#925312">生活</text><path d="M245 75h70m-10-9 10 9-10 9" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="280" y="59" text-anchor="middle" font-size="12" font-weight="700" fill="#2563eb">Reconcile</text><circle cx="407" cy="75" r="53" fill="#93c5fd" fill-opacity=".7" stroke="#60a5fa" stroke-width="2"/><circle cx="472" cy="75" r="53" fill="#6ee7b7" fill-opacity=".72" stroke="#34d399" stroke-width="2"/><text x="387" y="79" text-anchor="middle" font-size="13" font-weight="700" fill="#1e40af">工作</text><text x="492" y="79" text-anchor="middle" font-size="13" font-weight="700" fill="#166534">生活</text><text x="439" y="70" text-anchor="middle" font-size="11" font-weight="750" fill="#14532d">协调</text><text x="439" y="86" text-anchor="middle" font-size="11" font-weight="750" fill="#14532d">共存</text></svg>
                </div>
                <div class="picture-grid" :class="{single:pictureFrames.length===1}">
                  <template v-for="(items,i) in pictureFrames" :key="i">
                    <div v-if="i===1" class="picture-arrow" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14h18m-7-7 7 7-7 7"/></svg></div>
                    <div class="picture-panel" :class="{'picture-result':i===1}">
                      <div class="picture-heading"><span>{{pictureFrames.length===1?'词义示意':i===0?'A · 起点':'B · 结果 / 对照'}}</span></div>
                      <div v-if="scene.mode==='bars'" class="picture-meters"><div v-for="(item,j) in items" :key="j"><div><span>{{barLabel(item)}}</span><b>{{barValue(item)}}</b></div><span class="picture-meter-track"><i :style="{width:barValue(item)+'%'}"></i></span></div></div>
                      <div v-else class="picture-items"><div v-for="(item,j) in items" :key="j"><span class="picture-dot" aria-hidden="true">{{scene.mode==='path'||scene.mode==='stack'?j+1:'•'}}</span><span>{{item}}</span></div></div>
                    </div>
                  </template>
                </div>
                <p v-if="scene.mode==='bars'" class="small">数值仅为词义示意，不代表实际测量。</p>
              </div>
              <div class="feedback picture-insight" role="note"><span>↳</span> {{scene.insight}}</div>
            </template>
            <template v-else-if="scene">
              <div class="stage" :data-mode="scene.mode" :class="{'is-complete':complete,'is-changing':frame>0&&!complete}">
                <div class="scene-box">
                  <div class="scene-header"><span class="scene-state"><i></i>{{ frame===0?'初始状态':complete?'操作结果':'变化中' }}</span><span class="scene-type">{{modeLabels[scene.mode]}}</span><span class="step-count">{{ frame+1 }} / {{ scene.frames.length }}</span></div>
                  <div v-if="scene.mode==='bars'" class="meters">
                    <div v-for="(item,i) in currentFrame" :key="i" class="meter">
                      <div class="meter-label"><strong>{{ barLabel(item) }}</strong><span>{{ barValue(item) }}</span></div>
                      <div class="meter-track"><span :style="{width:barValue(item)+'%'}"></span></div>
                    </div>
                    <p class="small">数值仅为词义示意，不代表实际测量。</p>
                  </div>
                  <div v-else :key="frame" :class="['scene-items',scene.mode,{changed:frame>0}]">
                    <div v-for="(item,i) in currentFrame" :key="i" class="scene-item" :style="{'--item-delay':i*55+'ms'}">
                      <span v-if="scene.mode==='stack'||scene.mode==='path'" class="item-index">{{ i+1 }}</span><span v-else-if="scene.mode==='cards'" class="card-symbol" aria-hidden="true">{{ String(i+1).padStart(2,'0') }}</span><span class="scene-item-label">{{ item }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="motion-timeline" aria-label="互动阶段">
                <button v-for="(_,i) in scene.frames" :key="i" type="button" :class="{active:i===frame,done:i<frame}" :aria-pressed="i===frame" :aria-label="'体验第 '+(i+1)+' 步'" @click="frame=i"><span>{{i+1}}</span><small>{{i===0?'起始':i===scene.frames.length-1?'结果':'变化'}}</small></button>
              </div>
              <div v-if="scene.mode==='bars'" class="scrub-control"><label for="scene-scrub">拖动观察变化</label><input id="scene-scrub" v-model.number="frame" type="range" min="0" :max="scene.frames.length-1" step="1" :style="{'--range-fill':frame/(scene.frames.length-1)*100+'%'}"/></div>
              <div class="controls"><button class="primary main-action" :disabled="complete" @click="advance">{{ complete?'已体验':scene.action }} <span aria-hidden="true">{{ complete?'✓':'→' }}</span></button><button v-if="frame" class="secondary" @click="frame--">返回上一步</button></div>
            </template>
            <div v-if="!lab && !staticScene" class="feedback" :class="{outcome:form ? stacked||gap!==8||wizard : complete}" role="status">{{ feedback }}</div>
          </section>
          <section v-if="form" class="card">
            <span class="eyebrow">REAL-LIFE SCENE</span><h3>在工作中这样用</h3>
            <blockquote>{{ form.example }}</blockquote><p class="muted">{{ form.translation }}</p>
            <div class="compare inline-compare"><h3>三个词怎么区分？</h3><p><b>Adapt</b>：环境变了，要适应。<br><b>Adjust</b>：只微调一个细节。<br><b>Transform</b>：整体变成另一种形式。</p></div>
          </section>
          <section class="card lesson-content">
            <span class="eyebrow">SCENES &amp; USAGE</span><h3>场景、词源、搭配与辨析</h3>
            <p class="small">{{ active.date?'每日课程教学正文已同步，词义图解与互动为网站重制。':active.supplement?'12月29日原卡片全文暂未恢复；以下为补充教学。':'从历史课程恢复的可用内容；原交互图和可能缺失的段落未导入。' }}</p>
            <LessonBody :body="active.body"/>
          </section>
          <section class="card"><span class="eyebrow">ACTIVE RECALL</span><h3>试着用自己的话回忆词义</h3><p>{{ active.word }} 的核心感觉是什么？</p><button class="secondary recall" :aria-expanded="recall" @click="recall=!recall">{{ recall?'隐藏答案':'看看答案' }}</button><p v-if="recall" class="feedback">{{ active.core }}</p></section>
          <div class="lesson-navigation" :class="{'mobile-navigation-hidden':mobileCatalogOpen}" aria-label="词汇学习操作"><button class="secondary nav-prev" aria-label="上一个词" :disabled="lessonWords[0]?.id===active.id" @click="move(-1)"><svg class="nav-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.5 5-5 5 5 5"/></svg><span>上一个词</span></button><button class="primary" :aria-pressed="Boolean(activeDayKind)" :title="activeDayKind?'点击撤销今天的完成记录':undefined" @click="mark">{{ completionLabel }}</button><button class="secondary nav-next" aria-label="下一个词" :disabled="lessonWords[lessonWords.length-1]?.id===active.id" @click="move(1)"><span>下一个词</span><svg class="nav-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 5 5 5-5 5"/></svg></button></div>
          <div v-if="visited.includes(active.id)&&activeDayKind!=='learned'" class="undo-experience"><button type="button" class="text-button" @click="undoExperience">取消累计体验标记</button></div>
          <p v-if="!saved" class="small" role="alert">浏览器不能保存体验记录，此次标记仅本次会话有效。</p>
        </article>
      </div>
      <footer>Word in Motion · {{ wordCount }} Words</footer>
    </div>
  </main>
</template>
<style scoped>
.hub{height:100dvh;overflow:auto;background:#f7f7f8;color:#202123;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;font-size:16px;line-height:1.65;color-scheme:light}
.shell{max-width:1080px;margin:auto;padding:28px 32px 12px}.top{display:flex;align-items:center;justify-content:space-between;padding-bottom:22px;border-bottom:1px solid #e4e4e7;gap:12px}.brand{font-size:19px;font-weight:700;letter-spacing:-.5px}.top p,.heading p{color:#63666b;margin:2px 0 0}.top p{font-size:13px}.back{font-size:14px;color:#444;text-decoration:none;border:1px solid #dedee1;background:#fff;border-radius:9px;padding:8px 13px;white-space:nowrap}.heading{padding:35px 0 26px}.heading h1{font-size:clamp(23px,4vw,34px);line-height:1.35;letter-spacing:-.8px;font-weight:680;margin:0 0 8px}.layout{display:grid;grid-template-columns:235px minmax(0,1fr);gap:26px;align-items:start}.catalog{background:#fff;border:1px solid #e0e0e3;border-radius:16px;padding:18px;position:sticky;top:16px}.catalog label{display:block;font-weight:650;font-size:14px;margin-bottom:8px}.catalog input{width:100%;border:1px solid #d9d9dc;border-radius:9px;background:#fff;color:#202123;padding:10px 11px;font:inherit;font-size:14px;min-width:0}.entries{display:grid;margin:14px 0;gap:4px}.entry{border:1px solid transparent;display:flex;flex-direction:column;align-items:start;text-align:left;background:transparent;color:#202123;padding:10px 12px;border-radius:9px;font:inherit;cursor:pointer}.entry span{color:#64676b;font-size:14px}.entry[aria-pressed=true]{background:#ededf0;border-color:#e3e3e6}.small,.eyebrow{font-size:12px;color:#6b6f75;line-height:1.7}.eyebrow{letter-spacing:.07em;font-weight:650}.muted{color:#62656b}.word{display:grid;gap:14px;min-width:0}.intro{padding:0 4px 6px}.intro h2{font-size:42px;line-height:1.2;font-weight:700;letter-spacing:-1.5px;margin:9px 0 2px}.phonetic{color:#686b70;margin-bottom:12px}.intro h3,.card h3,.compare h3{font-size:18px;font-weight:650;line-height:1.5;margin:4px 0 6px}.card{padding:22px;border:1px solid #e0e0e3;border-radius:16px;background:#fff;min-width:0}.card-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.text-button{font:inherit;font-size:14px;color:#62656b;cursor:pointer;padding:4px 8px;border-radius:6px}.stage{background:#f5f5f6;border:1px solid #e6e6e8;border-radius:12px;min-height:244px;display:grid;place-items:center;padding:20px 12px;margin:18px 0 14px;overflow:hidden}.mock{border:1px solid #d6d6da;background:#fff;border-radius:11px;padding:15px;width:100%;max-width:420px;transition:max-width .28s ease}.mock.phone{max-width:200px}.mock-bar{display:flex;justify-content:space-between;gap:8px;padding-bottom:11px;margin-bottom:14px;border-bottom:1px solid #e6e6e8;font-size:12px;font-weight:650}.mock-bar span+span{color:#686b70;font-weight:500}.mock-fields{display:flex;gap:8px}.mock-fields.stacked{flex-direction:column}.mock-field{flex:1;min-width:0}.mock-field span{display:block;font-size:12px;color:#555b62;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.field-line{background:#f6f6f7;border:1px solid #dddde0;height:27px;border-radius:5px;margin-top:3px}.steps{display:flex;gap:5px;margin-bottom:15px}.steps span{height:4px;background:#dcdddf;flex:1;border-radius:3px}.steps .filled{background:#34343a}.wizard-actions{display:flex;justify-content:space-between;gap:8px;margin-top:16px}.controls{display:flex;flex-wrap:wrap;gap:8px}.primary,.secondary{font:inherit;font-size:14px;font-weight:600;padding:10px 16px;min-height:44px;border-radius:9px;border:1px solid #28282b;background:#272729;color:white;cursor:pointer}.secondary{background:#fff;color:#272729;border-color:#d6d6d9}.primary:disabled,.secondary:disabled{opacity:.45;cursor:default}.feedback{margin-top:13px;background:#f3f4f4;border-radius:9px;padding:12px;font-size:14px;min-height:48px;color:#3b3d41}.card blockquote{border-left:3px solid #c8c9cc;padding:7px 0 7px 15px;font-size:19px;font-weight:600;margin:15px 0 8px;line-height:1.5}.compare{padding:12px 4px}.compare p{color:#4c4f55}.compare b{color:#202123}footer{text-align:center;color:#74767b;font-size:12px;margin:32px 0 14px}.hub :is(button,a,input):focus-visible{outline:3px solid #686f7c;outline-offset:3px}
@media(max-width:700px){.shell{padding:18px 16px 12px}.heading{padding:24px 0 20px}.layout{grid-template-columns:1fr;gap:22px}.catalog{position:static;padding:12px}.entries{display:flex;gap:6px;overflow-x:auto;margin:10px 0 5px}.entry{flex:1;min-width:88px;padding:8px}.entry span{font-size:12px}.catalog .small{margin-top:8px}.card{padding:17px}.stage{padding:14px 9px}.intro h2{font-size:36px}}
@media(prefers-reduced-motion:reduce){.hub *{transition:none!important;animation:none!important;scroll-behavior:auto!important}}


/* Shared semantic accent variables are defined in the V2.1 theme below. */
.top{border-color:#e1e5ef}.brand{color:#25293d}
.brand::before{content:"";width:11px;height:11px;display:inline-block;margin-right:9px;border-radius:4px;background:#4265d6;vertical-align:1px}
.heading h1{color:#222a3d}.heading p,.top p{color:#5f6680}
.catalog,.card{border-color:#e1e5ef;box-shadow:0 3px 14px #202a4610}
.catalog label{color:#37415d}.catalog input{border-color:#d8ddeb}
.entry{border-color:#ebedf4;gap:2px;padding-left:13px}
.entry strong{color:var(--accent-dark)}
.entry[aria-pressed=true]{background:var(--soft);border-color:var(--line)}
.entry[aria-pressed=true] span{color:var(--ink)}
.intro h2{color:var(--accent-dark)}
.intro .eyebrow{display:inline-block;padding:4px 10px;border-radius:7px;background:var(--soft);color:var(--accent-dark);border:1px solid var(--line)}
.intro h3{color:#2d364b}
.card .eyebrow{color:var(--accent-dark);display:inline-block;font-weight:750}
.card-heading h3{color:#263148}
.stage{background:var(--soft);border-color:var(--line)}
.mock{border-color:var(--line);box-shadow:0 7px 18px #35435c13}
.mock-bar{border-color:var(--line);color:var(--accent-dark)}
.mock-bar span+span{border-radius:5px;padding:1px 6px;background:var(--mark);color:var(--ink)}
.field-line{background:var(--soft);border-color:var(--line)}
.steps span{background:var(--line)}.steps .filled{background:var(--accent)}
.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.primary:hover:not(:disabled){background:var(--accent-dark);border-color:var(--accent-dark)}
.secondary{color:var(--accent-dark);border-color:var(--line);background:#fff}
.secondary:hover:not(:disabled){background:var(--soft)}
.feedback{border:1px solid var(--line);background:var(--soft);color:var(--ink)}
.card blockquote{border-left:3px solid var(--accent);color:var(--ink);background:var(--soft);padding:12px 14px;border-radius:0 8px 8px 0}
.compare{background:#fff;border:1px solid #e1e5ef;border-radius:14px;padding:17px 22px}
.compare b:nth-of-type(1){color:#214aa8}.compare b:nth-of-type(2){color:#076459}.compare b:nth-of-type(3){color:#5d36a4}
.hub :is(button,a,input):focus-visible{outline-color:var(--accent)}
@media(max-width:700px){.entry[aria-pressed=true]{box-shadow:none}.compare{padding:15px 17px}}


.hub-nav{display:flex;justify-content:flex-end;flex-shrink:0}
.legacy-link{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;color:#646b7c;border-color:#e1e5ef;background:transparent;transition:background .15s,color .15s}
.legacy-link:hover{background:#fff;color:#25293d;border-color:#cbd0dd}
.legacy-link svg{flex-shrink:0}
@media(max-width:360px){.top{flex-wrap:wrap}.hub-nav{margin-left:auto}}
.heading{display:flex;justify-content:space-between;align-items:center;gap:24px}
.progress-card{flex:0 0 176px;background:#fff;border:1px solid #e1e5ef;padding:13px 16px;border-radius:12px;display:grid;gap:3px;color:#5f6680;font-size:13px}
.progress-card strong{font-size:22px;color:var(--accent-dark)}.progress-track,.meter-track{height:9px;border-radius:10px;background:var(--surface);overflow:hidden}.progress-track>div,.meter-track span{height:100%;background:var(--accent);display:block;border-radius:10px;transition:width .35s ease}
.catalog{max-height:calc(100dvh - 42px);overflow:auto}.catalog select{width:100%;border:1px solid #d8ddeb;border-radius:9px;padding:10px 8px;background:#fff;color:#202638;font:inherit;font-size:13px}
.lesson-label{margin-top:14px}.result-count{margin-top:10px}.entry small{font-size:11px;color:var(--accent-dark)}
.occurrences{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:13px;color:#5f6680;margin-bottom:10px}.occurrences button{min-height:30px;padding:4px 10px;font-size:12px}.occurrences button[aria-pressed=true]{background:var(--soft)}
.scene-box{max-width:500px;width:100%;background:white;border:1px solid var(--line);padding:18px;border-radius:12px;box-shadow:0 7px 18px #35435c13}
.scene-header{display:flex;justify-content:space-between;gap:10px;font-size:13px;font-weight:600;color:var(--accent-dark);padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--line)}
.scene-items{display:grid;gap:10px}.scene-items.cards{grid-template-columns:repeat(auto-fit,minmax(115px,1fr))}.scene-items.flow,.scene-items.path{grid-template-columns:repeat(auto-fit,minmax(90px,1fr));align-items:stretch}
.scene-item{min-width:0;padding:14px 10px;border:1px solid var(--line);background:var(--soft);border-radius:8px;font-size:14px;color:var(--ink);display:flex;align-items:center;justify-content:center;gap:7px;text-align:center;min-height:60px;overflow-wrap:anywhere;transition:background .2s,border .2s}
.scene-items.stack .scene-item{justify-content:flex-start;text-align:left}.scene-items.changed .scene-item{background:var(--surface);border-color:var(--line)}
.scene-items.flow .scene-item + .scene-item::before{content:"→";color:var(--accent);font-weight:700}
.item-index{display:grid;place-items:center;width:25px;height:25px;flex-shrink:0;background:var(--accent);color:white;font-size:12px;border-radius:50%}
.meters{display:grid;gap:11px}.meter-label{display:flex;justify-content:space-between;gap:6px;font-size:13px;color:var(--ink);margin-bottom:4px}
.meter-track{height:13px}.inline-compare{margin-top:18px;box-shadow:none;background:var(--soft);border-color:var(--line)}
.lesson-content h4{font-size:16px;margin-top:22px;color:var(--accent-dark);font-weight:650}.lesson-content p{margin:8px 0;white-space:pre-line;overflow-wrap:anywhere}
.table-scroll{overflow-x:auto;border:1px solid var(--line);border-radius:8px;margin:10px 0}.lesson-content table{border-collapse:collapse;width:100%;font-size:14px;min-width:260px}.lesson-content td,.lesson-content th{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line)}.lesson-content th{background:var(--soft);font-weight:650;color:var(--ink)}.lesson-content tr:last-child td{border:0}
.recall{margin-top:10px}.lesson-navigation{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.lesson-navigation button{flex:1;white-space:nowrap}
@media(max-width:700px){.heading{flex-wrap:wrap;gap:10px}.progress-card{flex:1 1 100%;grid-template-columns:1fr auto;align-items:center;padding:10px 13px}.progress-card .progress-track{grid-column:1/-1}.catalog{max-height:none;overflow:visible}.entries{max-height:150px;overflow:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.entry{min-width:0}.entry span{white-space:normal;overflow-wrap:anywhere}.top{align-items:flex-start}.hub-nav{gap:4px}.hub-nav .back{padding:6px 8px;font-size:12px}.scene-items.flow,.scene-items.path{grid-template-columns:repeat(2,minmax(0,1fr))}.lesson-navigation button{font-size:13px;padding:10px 8px}}

/* V2.1: the primary navigation has one stable color; stages use color for state. */
.hub{--accent:#2563eb;--accent-dark:#1d4ed8;--soft:#eff6ff;--surface:#dbeafe;--line:#c6dbf8;--ink:#253e61;--mark:#e0edff;--success:#15803d;--success-soft:#edfdf3;--success-line:#bbf7d0;background:radial-gradient(ellipse at 70% -20%,#e5efff 0,transparent 45%),#f6f8fb;color:#243047}
.shell{max-width:1140px;padding:25px 32px 16px}.top{padding-bottom:16px;border-color:#e0e7f0}.brand{display:flex;align-items:center;gap:9px;font-size:20px;letter-spacing:-.7px}.brand::before{display:none}.brand-mark{width:32px;height:32px;display:grid;place-items:center;background:linear-gradient(150deg,#2563eb,#4f83ff);color:white;border-radius:10px;box-shadow:0 5px 11px #2563eb28}.brand-mark svg{width:22px;height:22px}.top p{padding-left:41px;font-size:12px}.heading{padding:29px 0 24px}.heading-kicker{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:750;letter-spacing:.11em;color:#426a9c;margin-bottom:7px}.status-dot{width:7px;height:7px;border-radius:50%;background:#16a34a;box-shadow:0 0 0 3px #dcfce7}.heading h1{font-size:clamp(24px,3.6vw,35px);font-weight:720;letter-spacing:-1.1px}.progress-card{border:1px solid #dce5f0;border-radius:16px;box-shadow:0 7px 20px #20365b08}.progress-track{height:7px}.progress-track>div{background:linear-gradient(90deg,#2563eb,#60a5fa)}.layout{grid-template-columns:245px minmax(0,1fr);gap:26px}.catalog{border-radius:18px;padding:18px;box-shadow:0 6px 20px #20365b08}.catalog input,.catalog select{border-color:#dce5ef;box-shadow:0 1px 2px #20365b06;min-height:43px}.catalog .entries{gap:5px}.entry{border-color:transparent;background:#fff;padding:10px 12px;border-radius:12px;transition:background .15s,border .15s,transform .15s}.entry:hover{background:#f4f7fb}.entry[aria-pressed=true]:hover{background:#edf5ff}.entry strong{color:#32435c;font-size:14px}.entry[aria-pressed=true]{background:#edf5ff;border-color:#d0e2fb;box-shadow:none}.entry[aria-pressed=true] strong{color:#1d4ed8}.word{gap:17px}.intro{padding:6px 4px 10px}.intro .eyebrow{background:#f0f5ff;color:#365b9b;border-color:#dbE7fa;border-radius:20px;padding:5px 11px;font-size:11px}.intro h2{font-size:clamp(39px,5.7vw,61px);letter-spacing:-2px;line-height:1.13;color:#142b4f;font-weight:760;margin:11px 0 4px}.phonetic{font-size:14px;color:#718096}.intro h3{font-size:21px;margin-top:10px;color:#2f4264}.intro>p:last-child{font-size:15px;max-width:680px;color:#485a71;line-height:1.7}.card{border-radius:19px;border-color:#e0e7ef;padding:24px;box-shadow:0 4px 18px #253e6110}.motion-card{border-color:#cdddf3;box-shadow:0 9px 28px #24477610;position:relative}.motion-card .card-heading h3{font-size:22px;letter-spacing:-.35px;margin-top:5px}.motion-eyebrow{display:flex!important;align-items:center;gap:5px;color:#1d4ed8!important}.motion-eyebrow svg{width:16px;height:16px}.motion-card>p{color:#51627c;font-size:14px;line-height:1.75}.reset-button{display:flex;align-items:center;gap:5px;border:1px solid #dce5ef;background:white;padding:7px 10px;border-radius:9px;color:#57708d;font-size:13px}.reset-button svg{width:14px;height:14px}.reset-button:hover{background:#f0f6ff;color:#1d4ed8}.stage{min-height:230px;background:radial-gradient(circle at 95% 0%,#dceaff 0,transparent 42%),linear-gradient(140deg,#eff6ff,#f8fbff 75%);border:1px solid #d5e3f7;border-radius:16px;padding:22px 14px;transition:background .28s,border .28s}.stage.is-changing{background:radial-gradient(circle at 10% 10%,#ffedd5,transparent 45%),linear-gradient(140deg,#fff9ed,#f4f7fc);border-color:#f8ddad}.stage.is-complete{background:radial-gradient(circle at 90% 0%,#c7f7db,transparent 48%),linear-gradient(140deg,#edfcf2,#f7fdfb);border-color:#bce8cd}.scene-box{background:#ffffffdd;border:1px solid #d9e5f3;border-radius:15px;box-shadow:0 9px 24px #234a7c10;width:100%;max-width:630px;padding:15px 18px 19px;backdrop-filter:blur(12px)}.scene-header{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:9px;margin-bottom:16px;padding-bottom:10px;border-color:#dce6f4;font-size:12px}.scene-state{display:flex;align-items:center;gap:7px;white-space:nowrap}.scene-state i{width:9px;height:9px;border-radius:50%;background:#3b82f6;box-shadow:0 0 0 4px #dbeafe}.is-changing .scene-state i{background:#f59e0b;box-shadow:0 0 0 4px #fef3c7}.is-complete .scene-state{color:#166534}.is-complete .scene-state i{background:#16a34a;box-shadow:0 0 0 4px #dcfce7}.scene-type{font-size:11px;font-weight:500;color:#718096}.step-count{border-radius:20px;background:#eff6ff;color:#3d5f98;font-size:11px;padding:3px 8px;white-space:nowrap}.is-complete .step-count{background:#dcfce7;color:#166534}.scene-items{gap:8px}.scene-items.flow,.scene-items.path{display:flex;flex-wrap:wrap;align-items:stretch;justify-content:center;gap:20px}.scene-items.flow .scene-item,.scene-items.path .scene-item{flex:1 1 100px;max-width:220px;min-height:88px;position:relative;overflow:visible;flex-direction:column;gap:8px}.scene-items.flow .scene-item+.scene-item::before,.scene-items.path .scene-item+.scene-item::before{content:'→';position:absolute;left:-17px;top:50%;transform:translateY(-50%);font-size:16px;font-weight:800;color:#94a3b8}.scene-items.path .scene-item{flex-direction:column}.scene-items.cards .scene-item{display:grid;justify-items:start;text-align:left;min-height:90px;gap:8px}.card-symbol{font-weight:750;font-size:11px;letter-spacing:.08em;color:#64748b;background:#fff;border:1px solid #d8e5f6;border-radius:7px;padding:4px 6px}.scene-items.stack{grid-template-columns:1fr;max-width:460px;margin:auto;gap:7px}.scene-items.stack .scene-item{min-height:48px;box-shadow:0 3px 8px #234a7c0a;padding:8px 12px;position:relative}.scene-item{padding:13px;background:#f2f7ff;border:1px solid #d3e3f9;border-radius:12px;line-height:1.55;animation:scene-arrive .28s ease both;animation-delay:var(--item-delay,0ms);color:#2f4b73;font-weight:550}.scene-item-label{min-width:0;overflow-wrap:anywhere}.item-index{background:#2563eb;width:26px;height:26px;font-size:12px}.is-changing .scene-items.changed .scene-item{background:#fff7ed;border-color:#fed7aa;color:#92400e}.is-changing .item-index{background:#d97706}.is-complete .scene-items.changed .scene-item{background:#edfcf1;border-color:#bce8cd;color:#166534}.is-complete .item-index{background:#16a34a}.is-complete .card-symbol{border-color:#bbf7d0;color:#166534}.meter-track{height:12px;background:#e8eef6}.meter-track span{background:linear-gradient(90deg,#3b82f6,#76a7fb);transition:width .55s cubic-bezier(.2,.8,.2,1),background .3s}.is-changing .meter-track span{background:linear-gradient(90deg,#f59e0b,#fbbf24)}.is-complete .meter-track span{background:linear-gradient(90deg,#16a34a,#4ade80)}.meter-label span{font-variant-numeric:tabular-nums;font-weight:750;color:#274778}.motion-timeline{display:flex;gap:4px;margin:0 0 12px}.motion-timeline button{position:relative;display:flex;align-items:center;gap:5px;flex:1;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 8px;cursor:pointer;min-height:38px;color:#64748b;justify-content:center;min-width:0}.motion-timeline button span{display:grid;place-items:center;width:21px;height:21px;background:#e6edf6;font-size:11px;font-weight:750;border-radius:50%;flex-shrink:0}.motion-timeline button small{font-size:11px;white-space:nowrap}.motion-timeline button.active{background:#edf5ff;border-color:#b9d6ff;color:#1e40af;font-weight:650}.motion-timeline button.active span{background:#2563eb;color:#fff}.motion-timeline button.done{background:#f2fbf5;border-color:#d3eedb;color:#166534}.motion-timeline button.done span{color:#166534;background:#dcfce7}.scrub-control{display:flex;align-items:center;gap:12px;color:#64748b;font-size:12px;margin:0 0 12px}.scrub-control input{flex:1;min-width:0;accent-color:#2563eb;height:28px;cursor:grab}.primary{border-color:#2563eb;background:#2563eb;color:#fff;border-radius:11px;box-shadow:0 3px 9px #2563eb24}.primary:hover:not(:disabled){background:#1d4ed8;border-color:#1d4ed8}.secondary{border-radius:11px;background:#fff;border-color:#d4e2f4;color:#28518a}.main-action{display:flex;align-items:center;gap:12px;justify-content:center}.main-action span{font-size:17px}.main-action:disabled{opacity:1;color:#166534;background:#edfdf3;border-color:#bbf7d0;box-shadow:none}.feedback{background:#f4f7fb;border-color:#dce6f0;line-height:1.65;font-size:14px;border-radius:11px;color:#3d5270}.feedback.outcome{background:#edfdf3;border-color:#c9ead4;color:#166534}.mock{background:white;border-color:#d3e3f9;border-radius:13px;box-shadow:0 9px 24px #234a7c13}.mock-bar{border-color:#dce6f4}.field-line{background:linear-gradient(100deg,#eaf2fd,#f5f9ff);border-color:#d3e3f9}.is-complete .field-line{background:#edfdf3;border-color:#bce8cd}.is-complete .steps .filled{background:#16a34a}.lesson-content h4{color:#314a73}.lesson-content th{background:#edf3fc;color:#314a73}.lesson-content table{border-color:#dce5ef}.lesson-content td,.lesson-content th{border-color:#e3eaf4}.lesson-navigation{gap:8px}.lesson-navigation .primary[aria-pressed=true]{background:#edfdf3;color:#166534;border-color:#bbf7d0;box-shadow:none}.hub :is(button,a,input,select):focus-visible{outline:3px solid #80aefa;outline-offset:2px}
@keyframes scene-arrive{from{opacity:.15;transform:translateY(8px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(max-width:760px){.shell{padding:15px 16px 16px}.top{padding-bottom:11px}.brand{font-size:17px;gap:6px}.brand-mark{width:27px;height:27px;border-radius:8px}.brand-mark svg{width:19px;height:19px}.top p{padding-left:33px;font-size:11px}.heading{padding:21px 0 17px;gap:11px}.heading-kicker{font-size:10px}.heading h1{font-size:25px}.heading p{font-size:13px}.progress-card{padding:9px 12px;gap:2px}.progress-card strong{font-size:18px}.layout{grid-template-columns:1fr;gap:17px}.catalog{padding:13px;border-radius:15px}.entry{padding:8px}.entry[aria-pressed=true]{box-shadow:none}.entry:hover{transform:none}.intro{padding:2px 3px 6px}.intro h2{font-size:43px}.intro h3{font-size:18px}.card{padding:16px;border-radius:17px}.motion-card .card-heading h3{font-size:20px}.stage{min-height:190px;padding:14px 10px;border-radius:13px}.scene-box{padding:12px 10px;margin:0}.scene-header{gap:5px;font-size:11px;grid-template-columns:1fr auto auto}.scene-type{font-size:10px}.scene-items.flow,.scene-items.path{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.scene-items.flow .scene-item+.scene-item::before,.scene-items.path .scene-item+.scene-item::before{display:none}.scene-items.flow .scene-item,.scene-items.path .scene-item{min-height:72px;max-width:none}.scene-item{font-size:12px;padding:10px}.scene-items.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.motion-timeline button{padding:6px 4px}.motion-timeline button small{font-size:10px}.reset-button{padding:6px 8px}.main-action{flex:1;font-size:13px}}
/* Inputs feel like components rather than browser defaults. */
.searchbox{display:flex;align-items:center;gap:7px;background:#fff;border:1px solid #dce5ef;border-radius:12px;padding:0 10px;min-height:45px;transition:border-color .18s,box-shadow .18s;box-shadow:0 1px 2px #20365b06}.searchbox>svg{height:18px;width:18px;flex-shrink:0;color:#7c92ad}.searchbox:focus-within{border-color:#85b0ec;box-shadow:0 0 0 3px #e5effe}.catalog .searchbox input{min-width:0;flex:1;padding:10px 0;border:0;background:transparent;box-shadow:none;outline:none;font-size:13px;min-height:42px}.catalog .searchbox input::placeholder{color:#8a9bb1;font-weight:400}.catalog .searchbox input:focus-visible{outline:0}.searchbox input::-webkit-search-cancel-button{display:none}.search-clear{height:24px;width:24px;display:grid;place-items:center;flex-shrink:0;border:0;border-radius:50%;background:#edf2f9;color:#617892;cursor:pointer;font-size:19px;line-height:1}.search-clear:hover{background:#e0ecfc;color:#1d4ed8}.catalog .lesson-label{margin-top:15px}.field-line{height:36px;border-radius:9px;display:flex;align-items:center;padding:0 8px;min-width:0;box-shadow:inset 0 1px 2px #29476f05;background:#fff;border-color:#d5e2f3}.mock-field .field-line span{font-size:10px;color:#8b9db5;line-height:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mock-field>span{font-weight:650;color:#485e7b;font-size:11px;margin:0 0 4px}.form-stage .mock{padding:18px}.form-stage .mock-bar{display:flex;align-items:center;justify-content:space-between}.form-stage .mock-bar>span:first-child::before{content:'';width:7px;height:7px;background:#2563eb;border-radius:50%;display:inline-block;margin-right:5px;vertical-align:1px}.scrub-control input{-webkit-appearance:none;appearance:none;background:transparent;height:28px;outline-offset:2px}.scrub-control input::-webkit-slider-runnable-track{height:7px;border-radius:10px;background:linear-gradient(90deg,#2563eb var(--range-fill),#dbe4f0 var(--range-fill));box-shadow:inset 0 1px 2px #20365b12}.scrub-control input::-webkit-slider-thumb{-webkit-appearance:none;width:21px;height:21px;background:#fff;border:2px solid #2563eb;border-radius:50%;margin-top:-7px;box-shadow:0 3px 8px #2563eb24}.scrub-control input::-moz-range-track{height:7px;background:#dbe4f0;border-radius:10px}.scrub-control input::-moz-range-progress{height:7px;background:#2563eb;border-radius:10px}.scrub-control input::-moz-range-thumb{width:19px;height:19px;border:2px solid #2563eb;background:#fff;border-radius:50%}
@media(prefers-reduced-motion:reduce){.hub *{animation:none!important;transition:none!important}}

/* Static diagrams communicate the relationship without hiding it behind a click. */
.picture-stage{margin:17px 0 13px;border:1px solid #d6e3f4;border-radius:17px;background:radial-gradient(circle at 0 0,#e5efff,transparent 45%),linear-gradient(140deg,#f2f6fc,#f7fbff);padding:18px;display:grid;gap:12px}.picture-caption{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#64748b;font-size:11px;flex-wrap:wrap}.picture-caption>span:first-child{display:flex;align-items:center;gap:6px;font-weight:700;color:#3b5c8d}.picture-caption i{width:8px;height:8px;border-radius:50%;background:#2563eb}.picture-grid{display:grid;grid-template-columns:minmax(0,1fr) 32px minmax(0,1fr);align-items:center;gap:8px}.picture-grid.single{grid-template-columns:1fr}.picture-panel{background:#fff;border:1px solid #d9e5f3;border-radius:13px;padding:14px;min-width:0;box-shadow:0 5px 16px #20365b09;align-self:stretch;display:grid;gap:10px;align-content:start}.picture-panel.picture-result{background:#f5fbff;border-color:#b9d9f0}.picture-heading{font-weight:750;color:#356598;font-size:11px;letter-spacing:.05em;padding-bottom:8px;border-bottom:1px solid #e1ebf6}.picture-result .picture-heading{color:#0e7490}.picture-arrow{display:grid;place-items:center;color:#6b9cc8}.picture-arrow svg{width:26px;height:26px}.picture-items{display:grid;gap:7px}.picture-items>div{display:flex;align-items:flex-start;gap:7px;font-size:13px;line-height:1.6;color:#34516e;background:#f0f6ff;border:1px solid #dbe7f5;border-radius:8px;padding:9px 8px;overflow-wrap:anywhere}.picture-result .picture-items>div{background:#eef9fc;border-color:#d3e9f0;color:#1e6173}.picture-dot{display:grid;place-items:center;min-width:18px;height:18px;background:#dbeafe;color:#1d4ed8;border-radius:6px;font-weight:750;font-size:10px;flex-shrink:0}.picture-result .picture-dot{color:#0e7490;background:#ccebf3}.picture-meters{display:grid;gap:9px}.picture-meters>div>div{display:flex;justify-content:space-between;gap:5px;font-size:11px;color:#34516e}.picture-meters b{font-weight:750}.picture-meter-track{display:block;height:8px;background:#e2e8f0;border-radius:6px;overflow:hidden;margin-top:4px}.picture-meter-track i{display:block;height:100%;background:#6496f3;border-radius:6px}.picture-result .picture-meter-track i{background:#0891b2}.picture-insight{background:#f0f7fc;color:#285071;border-color:#d2e6f3}.picture-insight span{color:#2563eb;font-weight:800;margin-right:5px}.picture-stage .small{font-size:11px;color:#64748b}@media(max-width:540px){.picture-stage{padding:12px}.picture-grid{grid-template-columns:1fr;gap:6px}.picture-arrow svg{transform:rotate(90deg);width:20px;height:20px}.picture-panel{padding:11px}.picture-items{gap:4px}.picture-items>div{padding:7px 8px;font-size:12px}}

.word-illustration{border-radius:13px;overflow:hidden;max-width:100%;background:transparent}.word-illustration svg{display:block;width:100%;height:auto;min-height:90px;overflow:visible}
/* Keep scrolling neutral and local to the Learning Hub; reserve the gutter once. */
.hub,.hub :deep(*){scrollbar-width:thin;scrollbar-color:#c5cad1 transparent}
.hub,.entries{scrollbar-gutter:stable}
.hub::-webkit-scrollbar,.hub :deep(*::-webkit-scrollbar){width:7px;height:7px}
.hub::-webkit-scrollbar-track,.hub :deep(*::-webkit-scrollbar-track){background:transparent}
.hub::-webkit-scrollbar-thumb,.hub :deep(*::-webkit-scrollbar-thumb){background:#c5cad1;border:1px solid transparent;background-clip:padding-box;border-radius:8px}
.hub::-webkit-scrollbar-thumb:hover,.hub :deep(*::-webkit-scrollbar-thumb:hover){background:#a9b1bc;background-clip:padding-box;border-color:transparent}
.catalog{max-height:none;overflow:visible;z-index:2}
.catalog .entries{max-height:clamp(120px,calc(100dvh - 315px),480px);overflow:auto;min-width:0}
@media(max-width:760px){.catalog{position:static}.catalog .entries{max-height:150px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}
.dictionary-word{display:inline-flex;align-items:baseline;gap:9px;max-width:100%;color:inherit;text-decoration:none;overflow-wrap:anywhere}.dictionary-word:hover{color:#1d4ed8}.dictionary-arrow{width:18px;height:18px;color:#7792b5;flex-shrink:0;align-self:center;transition:color .16s;transform:translateY(1px)}.dictionary-word:hover .dictionary-arrow{color:#2563eb}
.pronunciation-row{display:flex;align-items:center;flex-wrap:wrap;gap:7px 10px;margin:4px 0 12px}.pronunciation-row .phonetic{margin:0;font-size:15px}.pronunciation-button{display:grid;place-items:center;flex-shrink:0;width:34px;height:34px;padding:0;border:0;border-radius:6px;background:transparent;color:#7893b8;cursor:pointer;transition:color .16s ease}.pronunciation-button svg{width:20px;height:20px;flex-shrink:0}.pronunciation-button:hover,.pronunciation-button[aria-pressed=true],.pronunciation-button:focus-visible{background:transparent;color:#2563eb}.speech-error{font-size:12px;color:#7b5b31;margin:0 0 9px}
.calendar-label{display:block;color:#37415d;font-weight:650;font-size:14px;margin-bottom:8px}
@media(max-height:520px){.catalog{position:static}}
.daily-motto{max-width:100%;color:#5e728e}.undo-experience{display:flex;justify-content:center;margin-top:-8px}.undo-experience button{font-size:12px;color:#7c8da6;background:transparent;border:0}.undo-experience button:hover{color:#385f9c;text-decoration:underline}
/* A compact editorial wordmark: the W doubles as a moving path. */
.brand{gap:11px;align-items:center;min-width:0}.brand-mark{width:43px;height:43px;border-radius:13px;background:linear-gradient(145deg,#2158dc,#4d83ee);box-shadow:0 5px 12px #2563eb20;flex:0 0 auto}.brand-mark svg{width:32px;height:32px;transition:transform .24s ease}.brand-copy{display:flex;flex-direction:column;gap:3px;min-width:0}.brand-wordmark{font-size:25px;line-height:1.08;letter-spacing:-1.25px;font-weight:760;color:#24334f;white-space:nowrap}.brand-wordmark i{font-family:Georgia,serif;font-weight:500;font-size:.86em;letter-spacing:-.8px;color:#7794bd}.brand-wordmark>span{color:#2c5fb8}.brand-period{color:#6098f4}
@media(max-width:760px){.brand{gap:8px}.brand-mark{width:34px;height:34px;border-radius:10px}.brand-mark svg{width:26px;height:26px}.brand-wordmark{font-size:20px;letter-spacing:-.8px}}@media(max-width:360px){.brand-wordmark{font-size:18px}.brand-mark{width:31px;height:31px}}
/* A muted sea-glass badge stays distinct from the blue selected state. */
.entry{position:relative;padding-right:27px;padding-bottom:11px}
.entry .done-badge,.entry[aria-pressed=true] .done-badge{position:absolute;right:6px;bottom:6px;display:grid;place-items:center;width:21px;height:21px;border-radius:50%;background:#e4f0ef;border:1px solid #cadfdd;color:#4d7977;pointer-events:none}
.done-badge svg{width:12px;height:12px;color:inherit}
.entry[aria-pressed=true] .done-badge{background:#dfeeed;border-color:#c5dcd9}
@media(max-width:760px){.entry{padding-right:25px;padding-bottom:11px}.entry .done-badge{right:5px;bottom:5px;width:20px;height:20px}}
/* Mobile starts with the lesson, not a large stack of navigation controls. */
.mobile-catalog-toggle{display:none}
@media(max-width:760px){
 .shell{padding:11px 13px 16px}
 .top{padding-bottom:9px}
 .heading{padding:10px 0 12px;gap:6px;align-items:stretch}
 .heading-content{order:2;flex:1 1 100%;min-width:0}
 .heading-kicker,.heading-content h1{display:none}
 .heading-content .daily-motto{font-size:11px;line-height:1.4;margin:0;padding:0 2px;color:#6b819d}
 .heading :deep(.today-card){order:1;padding:8px 11px;gap:5px 10px}
 .heading :deep(.daily-progress-track){margin-top:0}
 .layout{gap:13px}
 .catalog{position:relative!important;top:auto;z-index:5;background:transparent;border:0;box-shadow:none;padding:0;max-height:none;overflow:visible}
 .mobile-catalog-toggle{width:100%;display:flex;align-items:center;gap:9px;background:#fff;border:1px solid #dce5f0;border-radius:12px;text-align:left;padding:8px 10px;min-height:47px;font:inherit;cursor:pointer;color:#334d70}
 .mobile-catalog-toggle[aria-expanded=true]{border-color:#a8c4ee;background:#f8fbff}
 .mobile-catalog-icon{width:29px;height:29px;display:grid;place-items:center;border-radius:8px;background:#eef4fb;color:#5a79a8;flex-shrink:0}
 .mobile-catalog-icon svg{width:18px;height:18px}
 .mobile-catalog-caption{flex:1;min-width:0;display:grid;gap:1px}
 .mobile-catalog-caption b{font-size:12px;font-weight:700;line-height:1.35}
 .mobile-catalog-caption small{font-size:10px;color:#8598b1;line-height:1.35}
 .mobile-catalog-count{font-size:11px;color:#758da9;white-space:nowrap;font-variant-numeric:tabular-nums}
 .mobile-catalog-chevron{width:16px;height:16px;color:#7087aa;flex-shrink:0;transition:transform .15s}
 .mobile-catalog-toggle[aria-expanded=true] .mobile-catalog-chevron{transform:rotate(180deg)}
 .catalog-controls{display:none}
 .catalog.catalog-open .catalog-controls{display:block;position:absolute;top:calc(100% + 7px);left:0;right:0;background:white;border:1px solid #dbe5f3;padding:13px;border-radius:15px;box-shadow:0 12px 32px #20365b20;z-index:20}
 .catalog .entries{max-height:min(34dvh,210px);margin:6px 0;overflow:auto;grid-template-columns:repeat(2,minmax(0,1fr))}
 .catalog-footnote{margin-bottom:0;font-size:10px}
 .word{scroll-margin-top:12px}
 .intro{padding:3px 2px 0}
 .intro h2{margin-top:6px}
}
@media(prefers-reduced-motion:reduce){.mobile-catalog-chevron{transition:none}}
.top{align-items:center}.word-title-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}.word-title-row h2{flex:1;min-width:0}.intro .lesson-date{flex-shrink:0;color:#8194ae;font-size:12px;font-weight:550;font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:.015em}
@media(max-width:760px){.word-title-row{gap:7px}.intro .lesson-date{font-size:10px}.intro .lesson-date.mobile-date-redundant{display:none}}
/* Reader-first layout: a short sticky masthead replaces the oversized hero and dashboard. */
.shell{padding-top:8px}
.top{position:sticky;top:0;z-index:30;gap:12px;padding:9px 0;border-bottom:1px solid #e1e8f2;background:rgba(246,248,252,.96);backdrop-filter:blur(12px)}
.header-tools{display:flex;align-items:center;gap:15px;flex-shrink:0}
.brand-mark{width:36px;height:36px;border-radius:10px}.brand-mark svg{width:28px;height:28px}.brand-wordmark{font-size:22px;letter-spacing:-.9px}
.heading{padding:12px 0 15px;gap:0;align-items:center;min-height:0}
.heading-content{display:flex;gap:7px 14px;align-items:baseline;flex-wrap:wrap;min-width:0}
.heading .heading-kicker{display:none}
.heading h1{font-size:18px;line-height:1.4;letter-spacing:-.3px;margin:0;font-weight:700}
.heading-content .daily-motto{font-size:13px;margin:0;line-height:1.5;color:#71839d}
.catalog{top:70px}
.nav-arrow{display:none}
@media(max-width:760px){
 .shell{padding:5px 12px calc(72px + env(safe-area-inset-bottom,0px))}
 .top{padding:7px 0;gap:6px}
 .header-tools{gap:7px}
 .brand{gap:6px}.brand-mark{width:30px;height:30px;border-radius:9px}.brand-mark svg{width:23px;height:23px}.brand-wordmark{font-size:18px;letter-spacing:-.65px}
 .heading{padding:9px 0 10px}.heading-content{display:block}
 .heading h1{display:none}.heading-content .daily-motto{font-size:11px;line-height:1.5;padding:0 1px}
 .catalog{top:auto}
 .word{scroll-margin-top:62px}
 .lesson-navigation{position:fixed;z-index:25;bottom:0;left:0;right:0;padding:7px 13px max(7px,env(safe-area-inset-bottom,0px));background:rgba(250,251,254,.96);backdrop-filter:blur(12px);border-top:1px solid #dce5f2;box-shadow:0 -4px 18px #33496d0a;display:flex;flex-wrap:nowrap;align-items:center;gap:9px}
 .lesson-navigation button{min-height:43px;border-radius:11px;margin:0}
 .lesson-navigation .nav-prev,.lesson-navigation .nav-next{flex:0 0 44px;display:grid;place-items:center;padding:0}
 .nav-prev span,.nav-next span{display:none}
 .nav-arrow{display:block;width:20px;height:20px}
 .lesson-navigation .primary{flex:1 1 auto;font-size:14px}
 .lesson-navigation.mobile-navigation-hidden{visibility:hidden;pointer-events:none}
}
@media(max-width:360px){.header-tools{gap:5px}.brand{gap:5px}.brand-mark{width:26px;height:26px}.brand-mark svg{width:20px;height:20px}.brand-wordmark{font-size:16px;letter-spacing:-.55px}}
/* Desktop keeps a comfortable full progress card beside the word, mobile uses the dock. */
.layout{padding-top:15px}
.mobile-progress-dock{display:none}
.intro{display:flex;align-items:flex-start;gap:17px}
.intro-main{flex:1;min-width:0}
.desktop-progress{margin-top:7px}
@media(min-width:761px) and (max-width:980px){.intro{flex-wrap:wrap}.intro-main{flex:1 1 100%}.desktop-progress{margin-top:0;margin-left:auto}}
@media(max-width:760px){.layout{padding-top:10px}.mobile-progress-dock{display:block}.desktop-progress{display:none}.intro{display:block}.intro-main{width:100%}}
</style>
