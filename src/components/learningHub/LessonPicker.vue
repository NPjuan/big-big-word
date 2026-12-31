<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
const props=defineProps<{modelValue:number; lessons:{number:number;title:string;date?:string}[]}>()
const emit=defineEmits<{'update:modelValue':[value:number];change:[]}>()
const open=ref(false)
const root=ref<HTMLElement|null>(null)
const trigger=ref<HTMLButtonElement|null>(null)
const active=ref(0)
const above=ref(false)
const menuHeight=ref(248)
const menu=ref<HTMLElement|null>(null)
const entries=computed(()=>[{number:0,title:'全部词汇',date:undefined},...props.lessons])
const current=computed(()=>entries.value.find(item=>item.number===props.modelValue)??entries.value[0]!)
function fmt(n:number){return String(n).padStart(2,'0')}
function close(focus=false){open.value=false;if(focus)trigger.value?.focus()}
async function show(){
 const rect=trigger.value?.getBoundingClientRect()
 if(rect){
  const below=window.innerHeight-rect.bottom-12
  const before=rect.top-12
  above.value=below<248&&before>below
  menuHeight.value=Math.max(80,Math.min(248,above.value?before:below))
 }
 open.value=true;active.value=Math.max(0,entries.value.findIndex(item=>item.number===props.modelValue));await nextTick();focusActive()
}
function focusActive(){
 const option=root.value?.querySelector<HTMLButtonElement>(`[data-index="${active.value}"]`)
 option?.focus({preventScroll:true})
 if(option&&menu.value){
  const list=menu.value.getBoundingClientRect(), item=option.getBoundingClientRect()
  if(item.top<list.top)menu.value.scrollTop+=item.top-list.top-4
  if(item.bottom>list.bottom)menu.value.scrollTop+=item.bottom-list.bottom+4
 }
}
function select(n:number){emit('update:modelValue',n);emit('change');close(true)}
function keydown(event:KeyboardEvent){
 const key=event.key
 if(!open.value){if(key==='ArrowDown'||key==='ArrowUp'){event.preventDefault();void show()}return}
 if(key==='Escape'){event.preventDefault();close(true);return}
 const last=entries.value.length-1
 if(key==='ArrowDown'||key==='ArrowUp'||key==='Home'||key==='End'){event.preventDefault();active.value=key==='Home'?0:key==='End'?last:key==='ArrowDown'?Math.min(last,active.value+1):Math.max(0,active.value-1);focusActive()}
}
function focusout(e:FocusEvent){if(e.relatedTarget instanceof Node&&!root.value?.contains(e.relatedTarget))close()}
</script>
<template>
  <div ref="root" class="lesson-picker" @keydown="keydown" @focusout="focusout">
    <button ref="trigger" id="lesson-filter" class="picker-trigger" type="button" aria-haspopup="listbox" :aria-expanded="open" :aria-controls="open?'lesson-picker-list':undefined" @click="open?close():show()">
      <span class="picker-icon" aria-hidden="true"><svg v-if="current.number===0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg><template v-else>{{fmt(current.number)}}</template></span>
      <span class="picker-label"><b>{{current.number?`第 ${fmt(current.number)} 期`:'全部词汇'}}</b><small>{{current.number?current.title:'浏览所有已学词汇'}}</small></span>
      <svg class="picker-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>
    </button>
    <div v-if="open" ref="menu" id="lesson-picker-list" class="picker-list" :class="{above}" :style="{maxHeight:menuHeight+'px'}" role="listbox" aria-label="选择课程">
      <button v-for="(entry,index) in entries" :key="entry.number" role="option" :aria-selected="entry.number===modelValue" :data-index="index" :data-lesson="entry.number" class="picker-option" type="button" :tabindex="index===active?0:-1" @focus="active=index" @click="select(entry.number)">
        <span class="option-number">{{entry.number?fmt(entry.number):'ALL'}}</span><span class="option-name"><b>{{entry.title}}</b><small v-if="entry.date">{{entry.date}}</small></span><span v-if="entry.number===modelValue" class="selected-check" aria-hidden="true">✓</span>
      </button>
    </div>
  </div>
</template>
<style scoped>
.lesson-picker{position:relative;min-width:0}.picker-trigger{width:100%;display:flex;align-items:center;gap:9px;min-height:56px;padding:8px 10px;background:linear-gradient(140deg,#fff,#f8fbff);border:1px solid #dce5ef;border-radius:12px;text-align:left;cursor:pointer;color:#334155;font:inherit;transition:border-color .16s,box-shadow .16s,background .16s}.picker-trigger:hover,.picker-trigger[aria-expanded=true]{border-color:#92b8ef;background:#f5f9ff;box-shadow:0 0 0 3px #e7f0fe}.picker-icon{border-radius:8px;background:#e7efff;color:#2254b3;font-size:13px;font-weight:800;display:grid;place-items:center;width:33px;height:33px;flex-shrink:0;font-variant-numeric:tabular-nums}.picker-icon svg{width:17px;height:17px}.picker-label{flex:1;min-width:0;display:grid;gap:2px}.picker-label b{font-size:13px;font-weight:700;line-height:1.4;color:#243b5f}.picker-label small{font-size:11px;color:#627891;line-height:1.45;overflow-wrap:anywhere}.picker-chevron{width:17px;height:17px;color:#6b7e98;flex-shrink:0;transition:transform .18s}.picker-trigger[aria-expanded=true] .picker-chevron{transform:rotate(180deg)}.picker-list{position:absolute;z-index:20;top:calc(100% + 6px);left:0;right:0;max-height:248px;overflow:auto;scrollbar-gutter:stable;padding:5px;border:1px solid #d4e2f3;border-radius:12px;box-shadow:0 10px 22px #29476f12;background:#fff;display:grid;gap:3px;animation:picker-appear .16s ease}.picker-list.above{top:auto;bottom:calc(100% + 6px)}.picker-option{display:flex;gap:7px;align-items:center;width:100%;text-align:left;padding:8px;border-radius:8px;border:1px solid transparent;background:#fff;color:#334155;font:inherit;cursor:pointer;min-height:42px}.picker-option:hover,.picker-option:focus-visible{background:#f0f6ff;outline:2px solid #bfd6fb;outline-offset:-2px}.picker-option[aria-selected=true]{background:#edf5ff;border-color:#c6ddff;color:#1d4ed8}.option-number{color:#476791;font-size:11px;font-weight:700;min-width:26px;text-align:center;background:#f0f4fa;border-radius:5px;padding:3px 4px}.picker-option[aria-selected=true] .option-number{background:#dce9ff;color:#1d4ed8}.option-name{display:grid;flex:1;gap:2px;min-width:0;overflow-wrap:anywhere}.option-name b{font-size:12px;line-height:1.5;font-weight:650}.option-name small{font-size:10px;color:#64748b}.selected-check{font-weight:800;font-size:14px;color:#2563eb}@keyframes picker-appear{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.picker-list,.picker-trigger,.picker-chevron{animation:none;transition:none}}
</style>
