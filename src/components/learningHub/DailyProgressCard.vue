<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
const props=withDefaults(defineProps<{learned:number;reviewed:number;goal:number;mode?:'dock'|'panel'}>(),{mode:'dock'})
const goalReached=computed(()=>props.learned>=props.goal)
const started=computed(()=>props.learned+props.reviewed>0)
const mood=computed(()=>goalReached.value?'celebrate':started.value?'smile':'ready')
const stages=[
 {face:'🙂',label:'准备学习'},
 {face:'😊',label:'开了个好头'},
 {face:'😄',label:'逐渐进入状态'},
 {face:'😁',label:'稳步积累'},
 {face:'🤩',label:'快达成目标了'},
 {face:'🥳',label:'目标达成'},
]
const stage=computed(()=>{
 if(goalReached.value)return stages[5]!
 // The new-word goal drives the expression; reviews also encourage a fresh start.
 const n=props.learned>0?props.learned:props.reviewed
 return stages[Math.min(4,Math.max(0,n))]!
})
const completionKey=computed(()=>`${props.learned}:${props.reviewed}`)
const animate=ref(false)
watch(completionKey,()=>{animate.value=true})
const progressPercent=computed(()=>props.goal>0?Math.max(0,Math.min(100,props.learned/props.goal*100)):0)
const expanded=ref(false)
const root=ref<HTMLElement|null>(null)
const trigger=ref<HTMLButtonElement|null>(null)
function close(restore=false){expanded.value=false;if(restore)trigger.value?.focus({preventScroll:true})}
function outside(event:PointerEvent){if(expanded.value&&event.target instanceof Node&&!root.value?.contains(event.target))close()}
function focusout(event:FocusEvent){if(expanded.value&&event.relatedTarget instanceof Node&&!root.value?.contains(event.relatedTarget))close()}
onMounted(()=>{if(props.mode==='dock')document.addEventListener('pointerdown',outside)})
onBeforeUnmount(()=>document.removeEventListener('pointerdown',outside))
</script>
<template>
 <div ref="root" class="progress-dock" :class="[mood,mode==='panel'?'mode-panel':'mode-dock']" @keydown.esc.stop.prevent="close(true)" @focusout="focusout">
  <button v-if="mode==='dock'" ref="trigger" type="button" class="progress-toggle" :aria-expanded="expanded" aria-controls="today-progress-details" :aria-label="`今日进度，新学 ${learned} / ${goal}，复习 ${reviewed} 个`" title="查看今日学习进度" @click="expanded=!expanded">
   <span class="mood-face dock-mood" role="img" :aria-label="stage.label"><span :key="completionKey" class="mood-character" :class="{pop:animate&&started}" aria-hidden="true">{{stage.face}}</span></span>
   <span class="dock-caption">今日</span><span class="dock-count" aria-live="polite">{{learned}}<small>/{{goal}}</small></span>
   <span class="dock-review">复习 {{reviewed}}</span>
   <svg class="dock-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg>
  </button>
 <aside v-show="mode==='panel'||expanded" :id="mode==='dock'?'today-progress-details':undefined" class="today-card" :class="mood" :role="mode==='dock'?'dialog':undefined" aria-label="今日学习与复习进度">
  <div class="today-top"><span class="today-title">今日进度</span><span class="mood-face" role="img" :aria-label="stage.label" :title="stage.label"><span :key="completionKey" class="mood-character" :class="{pop:animate&&started}" aria-hidden="true">{{stage.face}}</span></span></div>
  <div class="today-counts" aria-live="polite">
   <div class="daily-metric"><span>新学</span><strong class="daily-learning-value">{{learned}}<small> / {{goal}}</small></strong></div>
   <div class="daily-metric review"><span>复习</span><strong class="daily-review-value">{{reviewed}}<small> 个</small></strong></div>
  </div>
  <div class="daily-progress-track" role="progressbar" aria-label="今日新学目标" :aria-valuemin="0" :aria-valuemax="goal" :aria-valuenow="Math.min(learned,goal)"><span class="daily-progress-fill" :style="{width:progressPercent+'%'}"/></div>
 </aside>
 </div>
</template>
<style scoped>
.today-card{position:absolute;top:calc(100% + 8px);right:0;z-index:45;width:230px;max-width:calc(100vw - 24px);display:grid;gap:9px;padding:12px 15px;border:1px solid #dce5f0;border-radius:16px;background:#fff;box-shadow:0 12px 32px #20365b20,0 2px 6px #20365b0b;min-width:0;transition:border-color .2s,background .2s}.today-top{display:flex;align-items:center;justify-content:space-between;gap:6px}.today-title{font-size:12px;font-weight:650;color:#637c9c}.mood-face{display:grid;place-items:center;background:#f3f6fc;border-radius:50%;width:30px;height:30px;font-size:21px;line-height:1;transition:background .2s,transform .2s}.smile .mood-face{background:#edf5ff;transform:scale(1.06)}.today-card.celebrate{background:linear-gradient(135deg,#fff,#f3f9f8);border-color:#cfe3df}.celebrate .mood-face{background:#e1f1ed;transform:scale(1.08)}.today-counts{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}.daily-metric{display:grid;gap:2px;min-width:0}.daily-metric>span{font-size:11px;color:#7b8da7;line-height:1}.daily-metric strong{font-size:23px;color:#285ebf;line-height:1.2;font-variant-numeric:tabular-nums;font-weight:760;white-space:nowrap}.daily-metric strong small{font-size:12px;font-weight:550;color:#93a6c1}.daily-metric.review{border-left:1px solid #e5ebf4;padding-left:12px}.daily-metric.review strong{color:#48678e}.celebrate .daily-learning-value{color:#477c74}.daily-progress-track{height:6px;overflow:hidden;border-radius:999px;background:#e7edf8;margin-top:2px}.daily-progress-fill{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#4c7bd7,#82a5ee);transition:width .35s cubic-bezier(.2,.7,.25,1),background .25s}.celebrate .daily-progress-track{background:#e0ece9}.celebrate .daily-progress-fill{background:linear-gradient(90deg,#558f86,#82b8ac)}
.progress-dock{position:relative;flex-shrink:0}
.progress-toggle{display:flex;align-items:center;gap:6px;padding:4px 9px;min-height:37px;border:1px solid #dce5f0;border-radius:999px;background:#fff;color:#56749a;cursor:pointer;font:inherit;white-space:nowrap;transition:border-color .18s,background .18s}
.progress-toggle:hover,.progress-toggle[aria-expanded=true]{border-color:#b3c9eb;background:#f4f8ff}
.dock-mood{width:23px;height:23px;font-size:17px;flex-shrink:0;transform:none!important;background:transparent!important}
.dock-caption{font-size:11px;color:#8295ae}
.dock-count{font-weight:750;font-size:14px;line-height:1;color:#2d61bb;font-variant-numeric:tabular-nums}
.dock-count small{font-size:10px;color:#879cb7;font-weight:550}
.dock-review{color:#7289a5;font-size:11px;padding-left:6px;border-left:1px solid #e4eaf2}
.dock-chevron{width:13px;height:13px;color:#8ba0bc;transition:transform .15s;flex-shrink:0}
.progress-toggle[aria-expanded=true] .dock-chevron{transform:rotate(180deg)}
.progress-dock.celebrate .progress-toggle{background:#f3faf8;border-color:#d4e7e3}.progress-dock.celebrate .dock-count{color:#487b74}
@media(max-width:760px){
 .progress-toggle{gap:4px;padding:4px 7px;min-height:32px}
 .dock-mood{width:20px;height:20px;font-size:16px}
 .dock-count{font-size:12px}
 .dock-count small{font-size:9px}
 .dock-caption,.dock-review,.dock-chevron{display:none}
 .today-card{width:220px;padding:12px}
}
@media(max-width:360px){.progress-toggle{padding:3px 5px;gap:3px}.dock-mood{width:18px;height:18px;font-size:14px}}
.mood-character{display:block;transform-origin:center}
.mood-character.pop{animation:mood-pop .35s cubic-bezier(.2,.8,.35,1.25)}
@keyframes mood-pop{0%{transform:scale(.8) rotate(-6deg);opacity:.75}55%{transform:scale(1.18) rotate(3deg);opacity:1}100%{transform:scale(1) rotate(0)}}
@media(prefers-reduced-motion:reduce){.today-card,.mood-face,.daily-progress-fill{transition:none}.mood-character.pop{animation:none}}
.mode-panel{width:214px;flex:0 0 214px;align-self:flex-start}.mode-panel .today-card{position:static;width:100%;max-width:none;box-shadow:0 5px 18px #20365b08;padding:12px 15px;gap:9px}
</style>
