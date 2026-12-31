<script setup lang="ts">
import { computed, ref, watch } from 'vue'
type DatedLesson = {number:number;title:string;date:string}
const props=defineProps<{modelValue:number;lessons:DatedLesson[];completed?:number[]}>()
const emit=defineEmits<{'update:modelValue':[value:number];change:[]}>()
const sorted=computed(()=>[...props.lessons].sort((a,b)=>a.date.localeCompare(b.date)))
const byDate=computed(()=>new Map(sorted.value.map(l=>[l.date,l])))
const selected=computed(()=>sorted.value.find(l=>l.number===props.modelValue))
const month=ref((selected.value?.date??sorted.value.at(-1)?.date??'2026-12-01').slice(0,7))
const firstMonth=computed(()=>sorted.value[0]?.date.slice(0,7)??month.value)
const lastMonth=computed(()=>sorted.value.at(-1)?.date.slice(0,7)??month.value)
const week=['一','二','三','四','五','六','日']
const parts=computed(()=>month.value.split('-').map(Number))
const monthLabel=computed(()=>`${parts.value[0]}年 ${parts.value[1]}月`)
const cells=computed(()=>{
 const [year,m]=parts.value as [number,number]
 const leading=(new Date(year,m-1,1).getDay()+6)%7
 const count=new Date(year,m,0).getDate()
 const blanks=Array.from({length:leading},()=>({day:0,date:'',lesson:undefined as DatedLesson|undefined}))
 const days=Array.from({length:count},(_,i)=>{
  const date=`${month.value}-${String(i+1).padStart(2,'0')}`
  return {day:i+1,date,lesson:byDate.value.get(date)}
 })
 return [...blanks,...days]
})
const monthLessons=computed(()=>sorted.value.filter(l=>l.date.startsWith(month.value)).length)
function moveMonth(dir:number){
 const [year,m]=parts.value as [number,number]
 const date=new Date(year,m-1+dir,1)
 const next=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`
 if(next>=firstMonth.value&&next<=lastMonth.value)month.value=next
}
function choose(number:number){emit('update:modelValue',number);emit('change')}
watch(selected,l=>{if(l)month.value=l.date.slice(0,7)})
function dateLabel(l:DatedLesson){const [year,m,d]=l.date.split('-').map(Number);return `${year}年${m}月${d}日 · 第${l.number}期 · ${l.title}`}
</script>
<template>
 <div class="lesson-calendar" aria-label="课程日历">
  <div class="calendar-toolbar">
   <button type="button" class="month-nav" aria-label="上个月" :disabled="month<=firstMonth" @click="moveMonth(-1)"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 5-5 5 5 5"/></svg></button>
   <strong>{{monthLabel}}</strong>
   <button type="button" class="month-nav" aria-label="下个月" :disabled="month>=lastMonth" @click="moveMonth(1)"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5"/></svg></button>
  </div>
  <div class="calendar-grid" role="group" :aria-label="monthLabel">
   <span v-for="day in week" :key="'weekday-'+day" class="weekday">{{day}}</span>
   <template v-for="(cell,index) in cells" :key="cell.date||'blank-'+index">
    <button v-if="cell.lesson" type="button" class="calendar-day available" :class="{completed:completed?.includes(cell.lesson.number)}" :aria-label="dateLabel(cell.lesson)" :title="dateLabel(cell.lesson)" :aria-pressed="modelValue===cell.lesson.number" :data-lesson="cell.lesson.number" :data-date="cell.date" @click="choose(cell.lesson.number)"><span>{{cell.day}}</span><i aria-hidden="true"/></button>
    <span v-else class="calendar-day unavailable" aria-hidden="true">{{cell.day||''}}</span>
   </template>
  </div>
  <div class="calendar-legend"><span><i/>课程</span><span><i class="done-dot"/>已体验</span><span class="calendar-month-count">{{monthLessons}} 天</span></div>
  <div class="calendar-selection" v-if="selected"><span class="selected-date">{{selected.date.slice(5).replace('-',' / ')}}</span><div><b>第 {{String(selected.number).padStart(2,'0')}} 期</b><small>{{selected.title}}</small></div></div>
  <button class="all-lessons" type="button" :aria-pressed="modelValue===0" @click="choose(0)"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="12" y="3" width="5" height="5" rx="1"/><rect x="3" y="12" width="5" height="5" rx="1"/><rect x="12" y="12" width="5" height="5" rx="1"/></svg>全部词汇</button>
 </div>
</template>
<style scoped>
.lesson-calendar{border:1px solid #dce5f0;border-radius:14px;padding:8px;background:linear-gradient(160deg,#fff,#f9fbfe);min-width:0}
.calendar-toolbar{display:grid;grid-template-columns:28px 1fr 28px;align-items:center;text-align:center;gap:3px;margin-bottom:7px}.calendar-toolbar strong{font-size:13px;color:#243b5f;font-weight:750}.month-nav{display:grid;place-items:center;width:28px;height:28px;border:1px solid #e4eaf3;background:white;border-radius:8px;color:#55739c;cursor:pointer;padding:0}.month-nav svg{width:15px;height:15px}.month-nav:hover:not(:disabled){background:#eaf2ff;color:#2563eb}.month-nav:disabled{opacity:.32;cursor:default}
.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center}.weekday{font-size:11px;color:#8797ad;font-weight:600;padding-bottom:5px}.calendar-day{position:relative;min-width:0;display:grid;place-content:center;aspect-ratio:1/.98;border:1px solid transparent;border-radius:7px;padding:0 0 4px;font:inherit;font-size:12px;font-variant-numeric:tabular-nums;line-height:1;color:#aab5c5;background:transparent}.calendar-day.available{color:#345789;background:#edf4ff;font-weight:650;cursor:pointer}.calendar-day.available:hover{background:#dbeafe;color:#1d4ed8}.calendar-day.available i{width:4px;height:4px;position:absolute;bottom:2px;left:calc(50% - 2px);border-radius:50%;background:#6995e9}.calendar-day.completed i{background:#16a34a}.calendar-day[aria-pressed=true]{background:#2563eb;color:white;border-color:#2563eb;box-shadow:0 2px 7px #2563eb23}.calendar-day[aria-pressed=true] i{background:#fff}.calendar-day[aria-pressed=true].completed i{background:#b6f4ca}.calendar-day.unavailable{color:#b4becb}
.calendar-legend{display:flex;align-items:center;gap:8px;margin-top:9px;padding:0 1px 7px;font-size:10px;color:#7b8da5;white-space:nowrap}.calendar-legend>span{display:flex;align-items:center;gap:4px}.calendar-legend i{width:5px;height:5px;border-radius:50%;background:#6995e9}.calendar-legend i.done-dot{background:#16a34a}.calendar-legend .calendar-month-count{margin-left:auto}
.calendar-selection{display:flex;align-items:center;gap:7px;border-top:1px solid #e1e9f3;padding:9px 1px 7px}.selected-date{align-self:start;flex-shrink:0;font-variant-numeric:tabular-nums;color:#3562aa;background:#e7efff;border-radius:6px;font-size:11px;padding:4px 6px;font-weight:700}.calendar-selection>div{min-width:0;display:grid;gap:2px}.calendar-selection b{font-size:12px;font-weight:700;color:#314765;line-height:1.45}.calendar-selection small{font-size:11px;line-height:1.45;color:#687f9b;overflow-wrap:anywhere}.all-lessons{width:100%;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid #e1e8f1;border-radius:8px;padding:6px 8px;margin-top:5px;min-height:32px;color:#5d7494;background:#fff;font:inherit;font-size:12px;font-weight:650;cursor:pointer}.all-lessons svg{width:14px;height:14px}.all-lessons:hover,.all-lessons[aria-pressed=true]{background:#eaf2ff;color:#1d4ed8;border-color:#b5cdf7}.all-lessons[aria-pressed=true]{box-shadow:inset 0 0 0 1px #c1d8fc}
@media(max-width:760px){.lesson-calendar{padding:10px}.calendar-grid{gap:4px}.calendar-day{aspect-ratio:auto;min-height:33px;font-size:13px}.calendar-toolbar{margin-bottom:9px}.calendar-legend{font-size:11px}}
</style>
