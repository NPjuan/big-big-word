<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { catalog, lessonTitles, lessonNumbers, wordCount, occurrences, toBlocks, type LessonWord } from '@/data/learningHub/catalog'
import { motions, formWords } from '@/data/learningHub/motions'

const search=ref('')
const latestLesson=lessonNumbers[0] ?? 1
const lesson=ref<number>(latestLesson)
const selected=ref(catalog.find(w=>w.lesson===latestLesson)?.id ?? catalog[0]!.id)
const active=computed(()=>catalog.find(w=>w.id===selected.value) ?? catalog[0]!)
const groups=computed(()=>{
  const q=search.value.trim().toLowerCase()
  const pool=catalog.filter(w=>q ? [w.word,w.meaning,w.core,lessonTitles[w.lesson-1]].some(s=>s?.toLowerCase().includes(q)) : !lesson.value || w.lesson===lesson.value)
  const unique=new Map<string,LessonWord>()
  for(const w of [...pool].reverse()) if(!unique.has(w.key))unique.set(w.key,w)
  return lesson.value&&!q ? pool : [...unique.values()]
})
const tone=(key:string)=>{
  if(formWords.has(key)) return key
  // Stable theme by headword, not selection order.
  const n=[...key].reduce((total,c)=>total+c.charCodeAt(0),0)%3
  return ['adapt','adjust','transform'][n]!
}
const approvedForm={
 adapt:{action:'屏幕变窄以后，怎样让表单更好用？',example:'We adapted the form for smaller screens.',translation:'我们改造了表单，使其适应较小的屏幕。'},
 adjust:{action:'调整字段间距，观察结构是否发生改变。',example:'I adjusted the spacing between the fields.',translation:'我微调了表单字段之间的间距。'},
 transform:{action:'把一张完整表单变成分步骤流程。',example:'We transformed the form into a step-by-step wizard.',translation:'我们把表单改造成了分步骤的向导。'},
}
const form=computed(()=>active.value.motion ? undefined : approvedForm[active.value.key as keyof typeof approvedForm])
const scene=computed(()=>active.value.motion ?? motions[active.value.key])
const frame=ref(0)
const currentFrame=computed(()=>scene.value?.frames[frame.value]??[])
const complete=computed(()=>!!scene.value && frame.value>=scene.value.frames.length-1)
const blocks=computed(()=>toBlocks(active.value.body))
const phone=ref(false),stacked=ref(false),gap=ref(8),wizard=ref(false),step=ref(0)
const fields=['Name','Email','Company']
function reset(){phone.value=false;stacked.value=false;gap.value=8;wizard.value=false;step.value=0;frame.value=0}
function advance(){if(scene.value)frame.value=Math.min(frame.value+1,scene.value.frames.length-1)}
function choose(w:LessonWord){selected.value=w.id;reset();recall.value=false}
function selectLesson(){search.value='';const first=catalog.find(w=>!lesson.value||w.lesson===lesson.value);if(first)choose(first)}
const contextWords=computed(()=>occurrences(active.value.key))
const lessonWords=computed(()=>catalog.filter(w=>w.lesson===active.value.lesson))
function move(dir:number){const i=lessonWords.value.findIndex(w=>w.id===active.value.id);const next=lessonWords.value[i+dir];if(next){lesson.value=next.lesson;search.value='';choose(next)}}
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
const saved=ref(true)
function mark(){
 const id=active.value.id
 visited.value=visited.value.includes(id)?visited.value.filter(x=>x!==id):[...visited.value,id]
 try{localStorage.setItem(KEY,JSON.stringify(visited.value));saved.value=true}catch{saved.value=false}
}
function barLabel(s:string){return s.replace(/:\d+$/,'')}
function barValue(s:string){const n=Number(s.match(/:(\d+)$/)?.[1]??0);return Math.max(0,Math.min(100,n))}
watch(search,()=>{if(groups.value.length&&!groups.value.some(w=>w.key===active.value.key))choose(groups.value[0]!)})
</script>

<template>
  <main class="hub" :data-tone="tone(active.key)">
    <div class="shell">
      <header class="top">
        <div><div class="brand">English Learning Hub</div><p>Word in Motion · 个人英语学习</p></div>
        <nav class="hub-nav" aria-label="旧版功能">
          <router-link to="/legacy" class="back legacy-link" aria-label="旧版词库：原学习、复习和历史记录">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h14v4H5zM6 7v14h12V7M10 11h4"/></svg>
            <span>旧版词库</span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </router-link>
        </nav>
      </header>
      <div class="heading">
        <div class="heading-content"><h1>感受词义，而不只是背诵。</h1><p>{{ lessonNumbers.length }} 期课程，{{ wordCount }} 个不同词，{{ catalog.length }} 条学习记录。</p></div>
        <div class="progress-card"><span>互动体验</span><strong>{{ visited.length }} / {{ catalog.length }}</strong><div class="progress-track"><div :style="{width:visited.length/catalog.length*100+'%'}"></div></div></div>
      </div>
      <div class="layout">
        <aside class="catalog" aria-label="词汇">
          <label for="word-search">查找单词</label>
          <input id="word-search" v-model="search" type="search" placeholder="搜索英文或中文" />
          <label for="lesson-filter" class="lesson-label">课程</label>
          <select id="lesson-filter" v-model.number="lesson" @change="selectLesson"><option :value="0">全部词汇</option><option v-for="n in lessonNumbers" :key="n" :value="n">第 {{ String(n).padStart(2,'0') }} 期 · {{ lessonTitles[n-1] }}</option></select>
          <p class="small result-count">{{ search?'搜索全部课程':lesson?'本期词汇':'全部词汇' }} · {{ groups.length }} 个</p>
          <div class="entries">
            <button v-for="w in groups" :key="w.id" class="entry" :data-tone="tone(w.key)" :aria-pressed="selected===w.id || ((!lesson||Boolean(search)) && w.key===active.key)" @click="choose(w)">
              <strong>{{ w.word }} <small v-if="visited.includes(w.id)" class="done-mark">✓</small></strong><span>{{ w.meaning }}</span><small v-if="!lesson||search">第 {{ occurrences(w.key).map(o=>o.lesson).join('、') }} 期</small>
            </button>
          </div>
          <p v-if="!groups.length" class="muted">没有匹配的词汇，换个关键词试试。</p>
          <p class="small">互动记录独立保存在本浏览器，不覆盖原词库复习状态。</p>
        </aside>
        <article :key="active.id" class="word">
          <section class="intro">
            <div class="eyebrow">Lesson {{ String(active.lesson).padStart(2,'0') }} · {{ lessonTitles[active.lesson-1] }}<template v-if="active.date"> · {{ active.date }}</template></div>
            <h2>{{ active.word }}</h2><p class="phonetic">{{ active.pronunciation }}</p>
            <div v-if="contextWords.length>1" class="occurrences"><span>重复学习于</span><button v-for="w in contextWords" :key="w.id" class="secondary" :aria-pressed="w.id===active.id" @click="choose(w)">第 {{ w.lesson }} 期</button></div>
            <h3>{{ active.meaning }}</h3><p>{{ active.core }}</p>
          </section>
          <section class="card">
            <div class="card-heading"><div><span class="eyebrow">WORD IN MOTION</span><h3>亲手试一试</h3></div><button class="text-button" @click="reset">重置</button></div>
            <p>{{ form?.action || scene?.prompt }}</p>
            <template v-if="form">
            <div class="stage">
              <div v-if="active.key === 'adapt'" class="mock" :class="{ phone }">
                <div class="mock-bar"><span>Contact form</span><span>{{ phone ? 'Mobile' : 'Desktop' }}</span></div>
                <div class="mock-fields" :class="{ stacked: phone && stacked }">
                  <div v-for="field in fields" :key="field" class="mock-field"><span>{{ field }}</span><div class="field-line"></div></div>
                </div>
              </div>
              <div v-else-if="active.key === 'adjust'" class="mock">
                <div class="mock-bar"><span>Contact form</span><span>{{ gap }}px</span></div>
                <div class="mock-fields stacked" :style="{ gap: gap + 'px' }"><div v-for="field in fields" :key="field" class="mock-field"><span>{{ field }}</span><div class="field-line"></div></div></div>
              </div>
              <div v-else class="mock">
                <div class="mock-bar"><span>{{ wizard ? 'Contact wizard' : 'Contact form' }}</span><span>{{ wizard ? (step + 1) + ' / 3' : 'One page' }}</span></div>
                <div class="mock-fields stacked" v-if="!wizard"><div v-for="field in fields" :key="field" class="mock-field"><span>{{ field }}</span><div class="field-line"></div></div></div>
                <div v-else><div class="steps" aria-hidden="true"><span v-for="(_, i) in fields" :key="i" :class="{ filled: i <= step }"></span></div><div class="mock-field" :key="step"><span>{{ fields[step] }}</span><div class="field-line"></div></div><div class="wizard-actions"><button class="secondary" :disabled="step === 0" @click="step--">上一步</button><button class="secondary" :disabled="step === fields.length-1" @click="step++">下一步</button></div></div>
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
            <template v-else-if="scene">
              <div class="stage" :data-mode="scene.mode">
                <div class="scene-box">
                  <div class="scene-header"><span>{{ frame===0?'初始状态':complete?'操作结果':'变化中' }}</span><span>{{ frame+1 }} / {{ scene.frames.length }}</span></div>
                  <div v-if="scene.mode==='bars'" class="meters">
                    <div v-for="(item,i) in currentFrame" :key="i" class="meter">
                      <div class="meter-label"><strong>{{ barLabel(item) }}</strong><span>{{ barValue(item) }}</span></div>
                      <div class="meter-track"><span :style="{width:barValue(item)+'%'}"></span></div>
                    </div>
                    <p class="small">数值仅为词义示意，不代表实际测量。</p>
                  </div>
                  <div v-else :class="['scene-items',scene.mode,{changed:frame>0}]">
                    <div v-for="(item,i) in currentFrame" :key="i" class="scene-item"><span v-if="scene.mode==='stack'||scene.mode==='path'" class="item-index">{{ i+1 }}</span><span>{{ item }}</span></div>
                  </div>
                </div>
              </div>
              <div class="controls"><button class="primary" :disabled="complete" @click="advance">{{ complete?'已体验':scene.action }}</button><button v-if="frame" class="secondary" @click="frame--">返回上一步</button></div>
            </template>
            <div class="feedback" role="status">{{ feedback }}</div>
          </section>
          <section v-if="form" class="card">
            <span class="eyebrow">REAL-LIFE SCENE</span><h3>在工作中这样用</h3>
            <blockquote>{{ form.example }}</blockquote><p class="muted">{{ form.translation }}</p>
            <div class="compare inline-compare"><h3>三个词怎么区分？</h3><p><b>Adapt</b>：环境变了，要适应。<br><b>Adjust</b>：只微调一个细节。<br><b>Transform</b>：整体变成另一种形式。</p></div>
          </section>
          <section class="card lesson-content">
            <span class="eyebrow">SCENES &amp; USAGE</span><h3>场景、词源、搭配与辨析</h3>
            <p class="small">{{ active.date?'每日课程教学正文已同步，互动场景为网站重制。':active.supplement?'第 13 期原卡片全文暂未恢复；以下为补充教学。':'从历史课程恢复的可用内容；原交互图和可能缺失的段落未导入。' }}</p>
            <template v-for="(b,i) in blocks" :key="i">
              <h4 v-if="b.kind==='heading'">{{ b.text }}</h4>
              <div v-else-if="b.kind==='table'" class="table-scroll"><table><tbody><tr v-for="(row,j) in b.rows" :key="j"><template v-for="(c,k) in row" :key="k"><th v-if="j===0" scope="col">{{ c }}</th><td v-else>{{ c }}</td></template></tr></tbody></table></div>
              <p v-else>{{ b.text }}</p>
            </template>
          </section>
          <section class="card"><span class="eyebrow">ACTIVE RECALL</span><h3>试着用自己的话回忆词义</h3><p>{{ active.word }} 的核心感觉是什么？</p><button class="secondary recall" :aria-expanded="recall" @click="recall=!recall">{{ recall?'隐藏答案':'看看答案' }}</button><p v-if="recall" class="feedback">{{ active.core }}</p></section>
          <div class="lesson-navigation"><button class="secondary" :disabled="lessonWords[0]?.id===active.id" @click="move(-1)">上一个词</button><button class="primary" :aria-pressed="visited.includes(active.id)" @click="mark">{{ visited.includes(active.id)?'✓ 已体验 · 撤销':'标记已体验' }}</button><button class="secondary" :disabled="lessonWords[lessonWords.length-1]?.id===active.id" @click="move(1)">下一个词</button></div>
          <p v-if="!saved" class="small" role="alert">浏览器不能保存体验记录，此次标记仅本次会话有效。</p>
        </article>
      </div>
      <footer>English Learning Hub · V2.0 · {{ wordCount }} Words</footer>
    </div>
  </main>
</template>
<style scoped>
.hub{height:100dvh;overflow:auto;background:#f7f7f8;color:#202123;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;font-size:16px;line-height:1.65;color-scheme:light}
.shell{max-width:1080px;margin:auto;padding:28px 32px 12px}.top{display:flex;align-items:center;justify-content:space-between;padding-bottom:22px;border-bottom:1px solid #e4e4e7;gap:12px}.brand{font-size:19px;font-weight:700;letter-spacing:-.5px}.top p,.heading p{color:#63666b;margin:2px 0 0}.top p{font-size:13px}.back{font-size:14px;color:#444;text-decoration:none;border:1px solid #dedee1;background:#fff;border-radius:9px;padding:8px 13px;white-space:nowrap}.heading{padding:35px 0 26px}.heading h1{font-size:clamp(23px,4vw,34px);line-height:1.35;letter-spacing:-.8px;font-weight:680;margin:0 0 8px}.layout{display:grid;grid-template-columns:235px minmax(0,1fr);gap:26px;align-items:start}.catalog{background:#fff;border:1px solid #e0e0e3;border-radius:16px;padding:18px;position:sticky;top:16px}.catalog label{display:block;font-weight:650;font-size:14px;margin-bottom:8px}.catalog input{width:100%;border:1px solid #d9d9dc;border-radius:9px;background:#fff;color:#202123;padding:10px 11px;font:inherit;font-size:14px;min-width:0}.entries{display:grid;margin:14px 0;gap:4px}.entry{border:1px solid transparent;display:flex;flex-direction:column;align-items:start;text-align:left;background:transparent;color:#202123;padding:10px 12px;border-radius:9px;font:inherit;cursor:pointer}.entry span{color:#64676b;font-size:14px}.entry[aria-pressed=true]{background:#ededf0;border-color:#e3e3e6}.small,.eyebrow{font-size:12px;color:#6b6f75;line-height:1.7}.eyebrow{letter-spacing:.07em;font-weight:650}.muted{color:#62656b}.word{display:grid;gap:14px;min-width:0}.intro{padding:0 4px 6px}.intro h2{font-size:42px;line-height:1.2;font-weight:700;letter-spacing:-1.5px;margin:9px 0 2px}.phonetic{color:#686b70;margin-bottom:12px}.intro h3,.card h3,.compare h3{font-size:18px;font-weight:650;line-height:1.5;margin:4px 0 6px}.card{padding:22px;border:1px solid #e0e0e3;border-radius:16px;background:#fff;min-width:0}.card-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.text-button{font:inherit;font-size:14px;color:#62656b;cursor:pointer;padding:4px 8px;border-radius:6px}.stage{background:#f5f5f6;border:1px solid #e6e6e8;border-radius:12px;min-height:244px;display:grid;place-items:center;padding:20px 12px;margin:18px 0 14px;overflow:hidden}.mock{border:1px solid #d6d6da;background:#fff;border-radius:11px;padding:15px;width:100%;max-width:420px;transition:max-width .28s ease}.mock.phone{max-width:200px}.mock-bar{display:flex;justify-content:space-between;gap:8px;padding-bottom:11px;margin-bottom:14px;border-bottom:1px solid #e6e6e8;font-size:12px;font-weight:650}.mock-bar span+span{color:#686b70;font-weight:500}.mock-fields{display:flex;gap:8px}.mock-fields.stacked{flex-direction:column}.mock-field{flex:1;min-width:0}.mock-field span{display:block;font-size:12px;color:#555b62;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.field-line{background:#f6f6f7;border:1px solid #dddde0;height:27px;border-radius:5px;margin-top:3px}.steps{display:flex;gap:5px;margin-bottom:15px}.steps span{height:4px;background:#dcdddf;flex:1;border-radius:3px}.steps .filled{background:#34343a}.wizard-actions{display:flex;justify-content:space-between;gap:8px;margin-top:16px}.controls{display:flex;flex-wrap:wrap;gap:8px}.primary,.secondary{font:inherit;font-size:14px;font-weight:600;padding:10px 16px;min-height:44px;border-radius:9px;border:1px solid #28282b;background:#272729;color:white;cursor:pointer}.secondary{background:#fff;color:#272729;border-color:#d6d6d9}.primary:disabled,.secondary:disabled{opacity:.45;cursor:default}.feedback{margin-top:13px;background:#f3f4f4;border-radius:9px;padding:12px;font-size:14px;min-height:48px;color:#3b3d41}.card blockquote{border-left:3px solid #c8c9cc;padding:7px 0 7px 15px;font-size:19px;font-weight:600;margin:15px 0 8px;line-height:1.5}.compare{padding:12px 4px}.compare p{color:#4c4f55}.compare b{color:#202123}footer{text-align:center;color:#74767b;font-size:12px;margin:32px 0 14px}.hub :is(button,a,input):focus-visible{outline:3px solid #686f7c;outline-offset:3px}
@media(max-width:700px){.shell{padding:18px 16px 12px}.heading{padding:24px 0 20px}.layout{grid-template-columns:1fr;gap:22px}.catalog{position:static;padding:12px}.entries{display:flex;gap:6px;overflow-x:auto;margin:10px 0 5px}.entry{flex:1;min-width:88px;padding:8px}.entry span{font-size:12px}.catalog .small{margin-top:8px}.card{padding:17px}.stage{padding:14px 9px}.intro h2{font-size:36px}}
@media(prefers-reduced-motion:reduce){.hub *{transition:none!important;animation:none!important;scroll-behavior:auto!important}}


/* Color belongs to meaning and action, not decoration. */
.hub{
  --accent:#295acb; --accent-dark:#214aa8; --soft:#eef4ff; --surface:#e2ecff; --line:#c4d5f7;
  --ink:#20345d; --mark:#e3ecfe;
  background:#f7f8fc; color:#202638;
}
.hub[data-tone="adjust"], .entry[data-tone="adjust"]{
  --accent:#087b70; --accent-dark:#076459; --soft:#e6f7f2; --surface:#d4f0e8; --line:#b6e2d5; --ink:#174e45; --mark:#d8f1e9;
}
.hub[data-tone="transform"], .entry[data-tone="transform"]{
  --accent:#7650bc; --accent-dark:#5d36a4; --soft:#f3ecfc; --surface:#e9dcfa; --line:#dac7f3; --ink:#482c78; --mark:#eadff8;
}
.entry[data-tone="adapt"]{
  --accent:#295acb; --accent-dark:#214aa8; --soft:#eef4ff; --surface:#e2ecff; --line:#c4d5f7; --ink:#20345d; --mark:#e3ecfe;
}
.top{border-color:#e1e5ef}.brand{color:#25293d}
.brand::before{content:"";width:11px;height:11px;display:inline-block;margin-right:9px;border-radius:4px;background:#4265d6;vertical-align:1px}
.heading h1{color:#222a3d}.heading p,.top p{color:#5f6680}
.catalog,.card{border-color:#e1e5ef;box-shadow:0 3px 14px #202a4610}
.catalog label{color:#37415d}.catalog input{border-color:#d8ddeb}
.entry{border-color:#ebedf4;gap:2px;padding-left:13px}
.entry strong{color:var(--accent-dark)}
.entry[aria-pressed=true]{background:var(--soft);border-color:var(--line);box-shadow:inset 3px 0 0 var(--accent)}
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
@media(max-width:700px){.entry[aria-pressed=true]{box-shadow:inset 0 -3px 0 var(--accent)}.compare{padding:15px 17px}}


.hub-nav{display:flex;justify-content:flex-end;flex-shrink:0}
.legacy-link{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;color:#646b7c;border-color:#e1e5ef;background:transparent;transition:background .15s,color .15s}
.legacy-link:hover{background:#fff;color:#25293d;border-color:#cbd0dd}
.legacy-link svg{flex-shrink:0}
@media(max-width:360px){.top{flex-wrap:wrap}.hub-nav{margin-left:auto}}
.heading{display:flex;justify-content:space-between;align-items:center;gap:24px}
.progress-card{flex:0 0 176px;background:#fff;border:1px solid #e1e5ef;padding:13px 16px;border-radius:12px;display:grid;gap:3px;color:#5f6680;font-size:13px}
.progress-card strong{font-size:22px;color:var(--accent-dark)}.progress-track,.meter-track{height:9px;border-radius:10px;background:var(--surface);overflow:hidden}.progress-track>div,.meter-track span{height:100%;background:var(--accent);display:block;border-radius:10px;transition:width .35s ease}
.catalog{max-height:calc(100dvh - 42px);overflow:auto}.catalog select{width:100%;border:1px solid #d8ddeb;border-radius:9px;padding:10px 8px;background:#fff;color:#202638;font:inherit;font-size:13px}
.lesson-label{margin-top:14px}.result-count{margin-top:10px}.entry small{font-size:11px;color:var(--accent-dark)} .done-mark{margin-left:4px;color:#087b70}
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
</style>
