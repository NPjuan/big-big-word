<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
interface Particle {id:number;x:number;y:number;dx:number;dy:number;size:number;color:string;angle:number;delay:number;duration:number;shape:'heart'|'star'}
const colors=['#e7a5bb','#db80a4','#a1b9ed','#b5a4dd','#eec77d','#a7c9d7']
// Shuffle the whole pool before repeating a line. Each click should feel like a discovery.
const messages=[
 'Made with curiosity.',
 'Hello, world. Hello, word.',
 '404：放弃学习未找到。',
 '今天的词，明天的嘴替。',
 'Vocabulary loading… no coffee required.',
 '这个彩蛋没有 KPI。',
 'Stay curious, Panjunyuan.',
 '新词 +1，知识库更新成功。',
 'Plot twist: context was the answer.',
 '今日词汇已提交，记得 push 到脑子里。',
 'Not a bug. A tiny celebration.',
 '每个陌生词，都是未来的老朋友。',
 'Cache miss? Time for a little review.',
 '不要催，词汇正在后台悄悄增长。',
 'A little more English, a little more world.',
 '词可以忘，彩蛋不能忘。',
 'One more word, one less awkward silence.',
 '你刚刚找到了一个不考单词的地方。',
 'Keep calm and conjugate.',
 '背不下来？那就先混个脸熟。',
 '今天没有白学，至少这个彩蛋学会了。',
 'Commit to curiosity.',
 '会说一种语言，就多一扇窗。',
 'No deadlines here, just a little progress.',
 '你的大脑正在悄悄更新版本。',
 'You unlocked one more way to say it.',
 '别急，语言学习没有 fast-forward。',
 'A tiny word, a bigger world.',
 '生词最怕你每天回来两分钟。',
 'Slow progress is still progress.',
 '你可以慢慢学，世界又不会跑掉。',
 '今天的好奇心，已成功部署。',
 'Your future self says: nice work.',
 '今天也给自己一个小小的赞。',
 'Less memorizing, more discovering.',
 '这不是考试，这是和世界打个招呼。',
]
const particles=ref<Particle[]>([])
const note=ref('')
let id=0
let bag:string[]=[]
let previous=''
let particleTimer:ReturnType<typeof setTimeout>|undefined
let noteTimer:ReturnType<typeof setTimeout>|undefined
function nextMessage(){
 if(!bag.length){
  bag=[...messages]
  for(let i=bag.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[bag[i],bag[j]]=[bag[j]!,bag[i]!]
  }
  if(bag.length>1&&bag[bag.length-1]===previous){
   ;[bag[0],bag[bag.length-1]]=[bag[bag.length-1]!,bag[0]!]
  }
 }
 previous=bag.pop()!
 return previous
}
function surprise(event:MouseEvent){
 const rect=(event.currentTarget as HTMLElement).getBoundingClientRect()
 const x=rect.left+rect.width/2,y=rect.top+rect.height/2
 if(particleTimer!==undefined)clearTimeout(particleTimer)
 if(noteTimer!==undefined)clearTimeout(noteTimer)
 note.value=nextMessage()
 if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  const width=Math.max(100,Math.min(235,window.innerWidth*.48))
  particles.value=Array.from({length:18},(_,i)=>({
   id:id++,x,y,dx:-width+Math.random()*(width+30),dy:35+Math.random()*175,size:12+Math.random()*18,
   color:colors[i%colors.length]!,angle:-35+Math.random()*70,delay:Math.random()*.16,duration:1.1+Math.random()*.55,shape:i%3===0?'star':'heart'
  }))
 }else particles.value=[]
 particleTimer=setTimeout(()=>{particles.value=[]},1900)
 noteTimer=setTimeout(()=>{note.value=''},4400)
}
onBeforeUnmount(()=>{if(particleTimer!==undefined)clearTimeout(particleTimer);if(noteTimer!==undefined)clearTimeout(noteTimer)})
</script>
<template>
 <div class="signature-wrap">
  <button class="author-signature" type="button" aria-label="Panjunyuan，点击发现彩蛋" title="A little surprise" @click="surprise"><span class="signature-prefix">by</span> <span>Panjunyuan</span></button>
  <div v-if="note" class="signature-note" role="status">{{note}} <span aria-hidden="true">✦</span></div>
  <Teleport to="body">
   <div v-if="particles.length" class="signature-burst" aria-hidden="true">
    <svg v-for="p in particles" :key="p.id" class="signature-particle" viewBox="0 0 24 24" :style="{left:p.x+'px',top:p.y+'px',width:p.size+'px',height:p.size+'px',color:p.color,'--dx':p.dx+'px','--dy':p.dy+'px','--angle':p.angle+'deg',animationDelay:p.delay+'s',animationDuration:p.duration+'s'}">
     <path v-if="p.shape==='heart'" fill="currentColor" d="M12 21s-9-5.75-9-11.1C3 6.6 5.2 4 8.4 4c1.8 0 3 1 3.6 2.1C12.6 5 13.8 4 15.6 4 18.8 4 21 6.6 21 9.9 21 15.25 12 21 12 21Z"/>
     <path v-else fill="currentColor" d="M12 1.8 14.5 9.5 22.2 12 14.5 14.5 12 22.2 9.5 14.5 1.8 12 9.5 9.5Z"/>
    </svg>
   </div>
  </Teleport>
 </div>
</template>
<style scoped>
.signature-wrap{position:relative;flex-shrink:0}.author-signature{display:flex;align-items:baseline;gap:4px;padding:6px 1px;border:0;background:transparent;color:#6985ad;font-family:Georgia,"Times New Roman",serif;font-style:italic;font-size:17px;letter-spacing:-.2px;cursor:pointer;transition:color .18s,transform .18s}.signature-prefix{font-size:11px;color:#a1b1c7;font-style:normal}.author-signature:hover{color:#275db6;transform:translateY(-1px)}.author-signature:active{transform:scale(.96)}
.signature-note{position:absolute;right:0;top:calc(100% + 6px);width:max-content;max-width:min(292px,calc(100vw - 28px));z-index:30;border:1px solid #e5ddec;border-radius:11px;box-shadow:0 6px 20px #243b641a;padding:8px 11px;background:#fff9fc;color:#7e6187;font-size:12px;line-height:1.45;font-weight:550;animation:note-in .24s ease-out}.signature-note span{color:#d79bb7}
.signature-burst{position:fixed;inset:0;z-index:10020;pointer-events:none;overflow:hidden}.signature-particle{position:absolute;opacity:0;transform:translate(-50%,-50%) scale(.35);animation:signature-float 1.5s cubic-bezier(.16,.7,.18,1) both;will-change:transform,opacity}
@keyframes signature-float{0%{opacity:0;transform:translate(-50%,-50%) scale(.25)}14%{opacity:.9}50%{opacity:.85;transform:translate(calc(-50% + var(--dx)*.55),calc(-50% + var(--dy)*.45)) scale(1.08) rotate(var(--angle))}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.6) rotate(var(--angle))}}
@keyframes note-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:760px){.author-signature{font-size:14px;gap:3px}.signature-prefix{font-size:9px}}@media(max-width:360px){.author-signature{font-size:12px}.signature-prefix{display:none}}
@media(prefers-reduced-motion:reduce){.author-signature,.signature-note{animation:none;transition:none}.signature-burst{display:none}}
</style>
