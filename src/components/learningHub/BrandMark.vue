<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
const root=ref<HTMLElement|null>(null)
const x=ref(0),y=ref(0)
const glance=computed(()=>`translate(${x.value}px,${y.value}px)`)
let frame:number|null=null
let pointer:{x:number;y:number}|null=null
let motionQuery:MediaQueryList|undefined
function reset(){
 pointer=null
 if(frame!==null){cancelAnimationFrame(frame);frame=null}
 x.value=0;y.value=0
}
function track(event:PointerEvent){
 if(event.pointerType&&event.pointerType!=='mouse')return
 if(motionQuery?.matches){reset();return}
 pointer={x:event.clientX,y:event.clientY}
 if(frame!==null)return
 frame=requestAnimationFrame(()=>{
  frame=null
  const rect=root.value?.getBoundingClientRect()
  if(!rect||!pointer)return
  const dx=pointer.x-(rect.left+rect.width/2),dy=pointer.y-(rect.top+rect.height/2)
  const distance=Math.hypot(dx,dy),scale=Math.min(1,distance/54)
  x.value=distance?Number((dx/distance*1.8*scale).toFixed(2)):0
  y.value=distance?Number((dy/distance*1.45*scale).toFixed(2)):0
 })
}
function motionChange(){if(motionQuery?.matches)reset()}
onMounted(()=>{
 motionQuery=window.matchMedia?.('(prefers-reduced-motion: reduce)')
 motionQuery?.addEventListener?.('change',motionChange)
 document.addEventListener('pointermove',track,{passive:true})
 document.addEventListener('pointerleave',reset)
 window.addEventListener('blur',reset)
})
onBeforeUnmount(()=>{
 document.removeEventListener('pointermove',track)
 document.removeEventListener('pointerleave',reset)
 window.removeEventListener('blur',reset)
 motionQuery?.removeEventListener?.('change',motionChange)
 reset()
})
</script>
<template>
 <span ref="root" class="brand-mark" aria-hidden="true">
  <svg viewBox="0 0 32 32" fill="none">
   <path d="M5.5 9.7 10.7 23 16 13.3 21.3 23 26.5 9.7" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
   <g class="brand-eyes" :style="{transform:glance}">
    <path d="M4 5.8h6.5M2.8 9.7h2.7" stroke="#9dc6ff" stroke-width="2" stroke-linecap="round"/>
    <circle cx="26.5" cy="5.8" r="2" fill="#b8e7ff"/>
   </g>
  </svg>
 </span>
</template>
<style scoped>
.brand-mark svg{display:block;width:100%;height:100%;padding:4px;box-sizing:border-box}
.brand-eyes{transition:transform .13s ease-out;will-change:transform}
@media(prefers-reduced-motion:reduce){.brand-eyes{transition:none}}
</style>
