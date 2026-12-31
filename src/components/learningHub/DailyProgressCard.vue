<script setup lang="ts">
import { computed } from 'vue'
const props=defineProps<{learned:number;reviewed:number;goal:number}>()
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
const progressPercent=computed(()=>props.goal>0?Math.max(0,Math.min(100,props.learned/props.goal*100)):0)
</script>
<template>
 <aside class="today-card" :class="mood" aria-label="今日学习与复习进度">
  <div class="today-top"><span class="today-title">今日进度</span><span class="mood-face" role="img" :aria-label="stage.label" :title="stage.label"><span :key="completionKey" class="mood-character" :class="{pop:started}" aria-hidden="true">{{stage.face}}</span></span></div>
  <div class="today-counts" aria-live="polite">
   <div class="daily-metric"><span>新学</span><strong class="daily-learning-value">{{learned}}<small> / {{goal}}</small></strong></div>
   <div class="daily-metric review"><span>复习</span><strong class="daily-review-value">{{reviewed}}<small> 个</small></strong></div>
  </div>
  <div class="daily-progress-track" role="progressbar" aria-label="今日新学目标" :aria-valuemin="0" :aria-valuemax="goal" :aria-valuenow="Math.min(learned,goal)"><span class="daily-progress-fill" :style="{width:progressPercent+'%'}"/></div>
 </aside>
</template>
<style scoped>
.today-card{flex:0 0 215px;display:grid;gap:9px;padding:12px 15px;border:1px solid #dce5f0;border-radius:16px;background:#fff;box-shadow:0 5px 20px #20365b08;min-width:0;transition:border-color .2s,background .2s}.today-top{display:flex;align-items:center;justify-content:space-between;gap:6px}.today-title{font-size:12px;font-weight:650;color:#637c9c}.mood-face{display:grid;place-items:center;background:#f3f6fc;border-radius:50%;width:30px;height:30px;font-size:21px;line-height:1;transition:background .2s,transform .2s}.smile .mood-face{background:#edf5ff;transform:scale(1.06)}.celebrate{background:linear-gradient(135deg,#fff,#f3f9f8);border-color:#cfe3df}.celebrate .mood-face{background:#e1f1ed;transform:scale(1.08)}.today-counts{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}.daily-metric{display:grid;gap:2px;min-width:0}.daily-metric>span{font-size:11px;color:#7b8da7;line-height:1}.daily-metric strong{font-size:23px;color:#285ebf;line-height:1.2;font-variant-numeric:tabular-nums;font-weight:760;white-space:nowrap}.daily-metric strong small{font-size:12px;font-weight:550;color:#93a6c1}.daily-metric.review{border-left:1px solid #e5ebf4;padding-left:12px}.daily-metric.review strong{color:#48678e}.celebrate .daily-learning-value{color:#477c74}.daily-progress-track{height:6px;overflow:hidden;border-radius:999px;background:#e7edf8;margin-top:2px}.daily-progress-fill{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#4c7bd7,#82a5ee);transition:width .35s cubic-bezier(.2,.7,.25,1),background .25s}.celebrate .daily-progress-track{background:#e0ece9}.celebrate .daily-progress-fill{background:linear-gradient(90deg,#558f86,#82b8ac)}
@media(max-width:760px){.today-card{flex:1 1 100%;grid-template-columns:1fr 2fr;align-items:center;gap:7px 12px;padding:11px 13px}.today-top{justify-content:flex-start;gap:8px}.today-counts{gap:10px}.daily-metric strong{font-size:20px}.mood-face{width:27px;height:27px;font-size:19px}.daily-progress-track{grid-column:1/-1}}
.mood-character{display:block;transform-origin:center}
.mood-character.pop{animation:mood-pop .35s cubic-bezier(.2,.8,.35,1.25)}
@keyframes mood-pop{0%{transform:scale(.8) rotate(-6deg);opacity:.75}55%{transform:scale(1.18) rotate(3deg);opacity:1}100%{transform:scale(1) rotate(0)}}
@media(prefers-reduced-motion:reduce){.today-card,.mood-face,.daily-progress-fill{transition:none}.mood-character.pop{animation:none}}
</style>
