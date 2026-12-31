<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
type DatedLesson = {number:number;title:string;date:string;words?:string[]}
const props=defineProps<{modelValue:number;lessons:DatedLesson[];completed?:number[];progress?:Record<number,number>}>()
const emit=defineEmits<{'update:modelValue':[value:number];change:[]}>()
const sorted=computed(()=>[...props.lessons].sort((a,b)=>a.date.localeCompare(b.date)))
const byDate=computed(()=>new Map(sorted.value.map(l=>[l.date,l])))
const selected=computed(()=>sorted.value.find(l=>l.number===props.modelValue))
const latest=computed(()=>sorted.value[sorted.value.length-1])
const month=ref((selected.value?.date??latest.value?.date??'2026-12-01').slice(0,7))
const firstMonth=computed(()=>sorted.value[0]?.date.slice(0,7)??month.value)
const lastMonth=computed(()=>latest.value?.date.slice(0,7)??month.value)
const open=ref(false),root=ref<HTMLElement|null>(null),trigger=ref<HTMLButtonElement|null>(null)
const hovered=ref<DatedLesson>()
const tooltipPosition=ref({left:0,top:0,width:255})
const above=ref(false),beside=ref(false),panelWidth=ref(362),panelLeft=ref(0),panelHeight=ref(460),panelTop=ref(0)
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
const monthLessons=computed(()=>sorted.value.filter(l=>l.date.startsWith(month.value)))
function showPreview(lesson:DatedLesson,event:MouseEvent|FocusEvent){
 const el=event.currentTarget as HTMLElement|null
 if(!el)return
 const rect=el.getBoundingClientRect(),width=Math.min(255,window.innerWidth-24)
 const right=window.innerWidth-rect.right-12,left=rect.left-12
 const edge=10,estimatedHeight=144
 let x:number,y:number
 if(right>=width+edge){x=rect.right+edge;y=rect.top-8}
 else if(left>=width+edge){x=rect.left-width-edge;y=rect.top-8}
 else{x=rect.left+(rect.width-width)/2;y=window.innerHeight-rect.bottom>=estimatedHeight+edge?rect.bottom+edge:rect.top-estimatedHeight-edge}
 tooltipPosition.value={width,left:Math.max(12,Math.min(x,window.innerWidth-width-12)),top:Math.max(12,Math.min(y,window.innerHeight-estimatedHeight-12))}
 hovered.value=lesson
}
function hidePreview(){hovered.value=undefined}
function dateLabel(l:DatedLesson){const [year,m,d]=l.date.split('-').map(Number);return `${year}年${m}月${d}日 · 第${l.number}期 · ${l.title}`}
function shortDate(date:string){const [,m,d]=date.split('-').map(Number);return `${m}月${d}日`}
function progressFor(l:DatedLesson){return props.progress?.[l.number]??(props.completed?.includes(l.number)?l.words?.length??5:0)}
function moveMonth(dir:number){
 const [year,m]=parts.value as [number,number],date=new Date(year,m-1+dir,1)
 const next=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`
 if(next>=firstMonth.value&&next<=lastMonth.value){month.value=next;hovered.value=undefined}
}
function measure(){
 const rect=trigger.value?.getBoundingClientRect()
 if(!rect)return
 panelWidth.value=Math.min(362,window.innerWidth-24)
 const below=window.innerHeight-rect.bottom-14,before=rect.top-14
 beside.value=window.innerWidth-rect.right>=panelWidth.value+22
 if(beside.value){
  above.value=false
  panelHeight.value=Math.min(392,window.innerHeight-24)
  panelLeft.value=rect.width+10
  panelTop.value=Math.max(12,Math.min(rect.top,window.innerHeight-panelHeight.value-12))-rect.top
 }else{
  panelLeft.value=Math.min(0,window.innerWidth-12-rect.left-panelWidth.value)
  above.value=below<360&&before>below
  panelHeight.value=Math.max(140,Math.min(392,above.value?before:below))
 }

}
function show(){
 month.value=(selected.value?.date??latest.value?.date??month.value).slice(0,7)
 hovered.value=undefined;measure();open.value=true
}
function close(restore=false){open.value=false;hovered.value=undefined;if(restore)void nextTick(()=>trigger.value?.focus({preventScroll:true}))}
function choose(number:number){emit('update:modelValue',number);emit('change');close(true)}
function outside(event:PointerEvent){if(open.value&&event.target instanceof Node&&!root.value?.contains(event.target))close()}
function focusout(event:FocusEvent){if(open.value&&event.relatedTarget instanceof Node&&!root.value?.contains(event.relatedTarget))close()}
function resize(){hidePreview();if(open.value)measure()}
onMounted(()=>{document.addEventListener('pointerdown',outside);window.addEventListener('resize',resize);document.addEventListener('scroll',hidePreview,true)})
onBeforeUnmount(()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',resize);document.removeEventListener('scroll',hidePreview,true)})
watch(selected,l=>{if(l&&!open.value)month.value=l.date.slice(0,7)})
</script>
<template>
 <div ref="root" class="lesson-calendar" @keydown.esc.stop.prevent="close(true)" @focusout="focusout">
  <button ref="trigger" class="calendar-trigger" type="button" aria-label="打开课程日历" aria-haspopup="dialog" :aria-expanded="open" :aria-controls="open?'lesson-calendar-popover':undefined" @click="open?close():show()">
   <span class="date-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M7.5 3.5v4M16.5 3.5v4M3.5 10.5h17"/><path d="M8 15h2m4 0h2"/></svg></span>
   <span class="calendar-selection"><b>{{selected?shortDate(selected.date):'全部词汇'}}</b><small>{{selected?('第 '+String(selected.number).padStart(2,'0')+' 期'):'所有课程'}}</small></span>
   <svg class="trigger-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg>
  </button>
  <div v-if="open" id="lesson-calendar-popover" class="calendar-popover" :class="{above,beside}" :style="{width:panelWidth+'px',left:panelLeft+'px',maxHeight:panelHeight+'px','--panel-top':panelTop+'px'}" role="dialog" aria-label="选择课程日期">
   <div class="calendar-top"><span>选择学习日期</span><span>{{monthLessons.length}} 天课程</span></div>
   <div class="calendar-toolbar">
    <strong>{{monthLabel}}</strong>
    <div class="calendar-arrows"><button type="button" class="month-nav" aria-label="上个月" :disabled="month<=firstMonth" @click="moveMonth(-1)"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 5-5 5 5 5"/></svg></button><button type="button" class="month-nav" aria-label="下个月" :disabled="month>=lastMonth" @click="moveMonth(1)"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5"/></svg></button></div>
   </div>
   <div class="calendar-grid" role="group" :aria-label="monthLabel">
    <span v-for="day in week" :key="'weekday-'+day" class="weekday">{{day}}</span>
    <template v-for="(cell,index) in cells" :key="cell.date||'blank-'+index">
     <button v-if="cell.lesson" type="button" class="calendar-day available" :class="{completed:completed?.includes(cell.lesson.number)}" :aria-label="dateLabel(cell.lesson)" :aria-pressed="modelValue===cell.lesson.number" :data-lesson="cell.lesson.number" :data-date="cell.date" :aria-describedby="hovered?.number===cell.lesson.number?'calendar-date-tooltip':undefined" @mouseenter="showPreview(cell.lesson,$event)" @mouseleave="hidePreview" @focus="showPreview(cell.lesson,$event)" @blur="hidePreview" @click="choose(cell.lesson.number)"><span>{{cell.day}}</span><i aria-hidden="true"/></button>
     <span v-else class="calendar-day unavailable" aria-hidden="true">{{cell.day||''}}</span>
    </template>
   </div>
   <div class="calendar-legend"><span><i/>有课程</span><span><i class="done-dot"/>已体验</span><button type="button" class="all-lessons" :aria-pressed="modelValue===0" @click="choose(0)">浏览全部词汇 ↗</button></div>
  </div>
  <Teleport to="body">
   <div v-if="open&&hovered" id="calendar-date-tooltip" class="date-preview" role="tooltip" :style="{left:tooltipPosition.left+'px',top:tooltipPosition.top+'px',width:tooltipPosition.width+'px'}">
    <div class="preview-meta"><span>{{shortDate(hovered.date)}} · 第 {{String(hovered.number).padStart(2,'0')}} 期</span><span>{{progressFor(hovered)}} / {{hovered.words?.length??5}} 已体验</span></div>
    <strong>{{hovered.title}}</strong>
    <div class="preview-words" v-if="hovered.words?.length"><span v-for="word in hovered.words" :key="word">{{word}}</span></div>
    <p v-else>当天课程包含 5 个词汇</p>
   </div>
  </Teleport>
 </div>
</template>
<style scoped>
.lesson-calendar{position:relative;min-width:0}
.calendar-trigger{width:100%;display:flex;align-items:center;gap:10px;padding:10px 11px;background:#fff;border:1px solid #dce5f0;border-radius:12px;text-align:left;font:inherit;cursor:pointer;min-height:56px;transition:background .15s,border-color .15s,box-shadow .15s}.calendar-trigger:hover,.calendar-trigger[aria-expanded=true]{border-color:#a1bff1;background:#f7faff;box-shadow:0 0 0 3px #e9f1ff}.date-icon{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:#edf4ff;color:#4773bb;flex-shrink:0}.date-icon svg{width:20px;height:20px}.calendar-selection{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}.calendar-selection b{font-size:14px;line-height:1.4;color:#2b4161;font-weight:750;white-space:nowrap}.calendar-selection small{font-size:11px;line-height:1.4;color:#7890ad}.trigger-chevron{width:17px;height:17px;color:#7389a6;transition:transform .15s;flex-shrink:0}.calendar-trigger[aria-expanded=true] .trigger-chevron{transform:rotate(180deg)}
.calendar-popover{position:absolute;top:calc(100% + 9px);z-index:40;padding:18px;border:1px solid #dce5f0;background:white;border-radius:19px;box-shadow:0 18px 50px #1f365a25,0 3px 10px #1f365a0b;overflow:auto;scrollbar-width:thin;scrollbar-color:#d0d5dc transparent;scrollbar-gutter:stable;animation:cal-appear .15s ease}.calendar-popover.above{top:auto;bottom:calc(100% + 9px)}.calendar-popover.beside{top:var(--panel-top);bottom:auto}@keyframes cal-appear{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
.calendar-top{display:flex;justify-content:space-between;align-items:center;color:#8a9bb2;font-size:11px;font-weight:650;letter-spacing:.02em;margin-bottom:9px}.calendar-top span:last-child{font-weight:500}.calendar-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}.calendar-toolbar strong{font-size:20px;letter-spacing:-.7px;color:#263d60;font-weight:750}.calendar-arrows{display:flex;gap:6px}.month-nav{display:grid;place-items:center;width:31px;height:31px;border:1px solid #e4eaf3;background:#fff;border-radius:9px;color:#52739d;cursor:pointer;padding:0}.month-nav svg{width:17px;height:17px}.month-nav:hover:not(:disabled){background:#eaf2ff;color:#2563eb}.month-nav:disabled{opacity:.32;cursor:default}
.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}.weekday{font-size:11px;color:#929fb1;font-weight:600;padding:2px 0 6px}.calendar-day{position:relative;min-width:0;min-height:37px;display:grid;place-content:center;border:1px solid transparent;border-radius:10px;padding:0 0 4px;font:inherit;font-size:14px;font-variant-numeric:tabular-nums;line-height:1;background:transparent;color:#bdc6d1}.calendar-day.available{color:#355174;font-weight:650;cursor:pointer}.calendar-day.available:hover,.calendar-day.available:focus-visible{background:#edf4ff;color:#2563eb;border-color:#d6e5ff;outline:none}.calendar-day.available i{width:5px;height:5px;position:absolute;bottom:4px;left:calc(50% - 2.5px);border-radius:50%;background:#7aa6ec}.calendar-day.completed i{background:#22a55a}.calendar-day[aria-pressed=true]{background:#2563eb;color:white;border-color:#2563eb;box-shadow:0 3px 8px #2563eb2b}.calendar-day[aria-pressed=true]:hover,.calendar-day[aria-pressed=true]:focus-visible{background:#1d4ed8;color:white;border-color:#1d4ed8}.calendar-day[aria-pressed=true] i{background:#fff}.calendar-day[aria-pressed=true].completed i{background:#b6f4ca}.calendar-day.unavailable{color:#bdc6d1}
.calendar-legend{display:flex;align-items:center;gap:10px;margin-top:11px;padding:0 0 2px;font-size:11px;color:#8494a9;white-space:nowrap}.calendar-legend>span{display:flex;align-items:center;gap:4px}.calendar-legend i{width:6px;height:6px;border-radius:50%;background:#7aa6ec}.calendar-legend i.done-dot{background:#22a55a}.all-lessons{margin-left:auto;border:0;padding:4px 0;color:#466eaf;font:inherit;font-weight:650;cursor:pointer;background:transparent}.all-lessons:hover,.all-lessons[aria-pressed=true]{color:#1d4ed8;text-decoration:underline}
.date-preview{position:fixed;z-index:10000;pointer-events:none;display:grid;align-content:start;gap:6px;background:#fff;border:1px solid #dbe5f2;box-shadow:0 10px 28px #1e3b6429,0 2px 5px #1e3b640a;border-radius:12px;padding:12px;max-width:calc(100vw - 24px);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;line-height:1.45;animation:tooltip-in .12s ease-out}@keyframes tooltip-in{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:translateY(0)}}.preview-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;color:#7490b3;font-size:11px;font-weight:650}.preview-meta span:last-child{font-weight:500;color:#6c819e}.date-preview>strong{font-size:14px;line-height:1.45;color:#2d476b;font-weight:720;min-width:0;overflow-wrap:anywhere}.preview-words{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px;align-content:start}.preview-words span{display:inline-flex;align-items:center;font-size:11px;font-weight:600;color:#41628d;background:#f3f7ff;border:1px solid #e0e9f5;padding:3px 6px;border-radius:6px;line-height:1.35}.date-preview p{font-size:11px;color:#7d8da4;margin:0}
@media(max-width:420px){.calendar-popover{padding:15px}.calendar-grid{gap:3px}.calendar-day{min-height:35px}.calendar-legend{gap:6px;font-size:10px}.date-preview{padding:10px}}@media(prefers-reduced-motion:reduce){.calendar-popover,.calendar-trigger,.trigger-chevron,.date-preview{animation:none;transition:none}}
</style>
