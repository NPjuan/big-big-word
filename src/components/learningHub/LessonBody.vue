<script setup lang="ts">
import { computed } from 'vue'
import { toBlocks } from '@/data/learningHub/content'
import InlineText from './InlineText.vue'
const props=defineProps<{body:string}>()
const blocks=computed(()=>toBlocks(props.body))
</script>
<template>
 <div class="lesson-body">
  <template v-for="(block,index) in blocks" :key="index">
   <h4 v-if="block.kind==='heading'"><InlineText :text="block.text"/></h4>
   <div v-else-if="block.kind==='table'" class="table-scroll"><table><thead><tr><th v-for="(cell,k) in block.rows[0]" :key="k" scope="col"><InlineText :text="cell"/></th></tr></thead><tbody><tr v-for="(row,j) in block.rows.slice(1)" :key="j"><td v-for="(cell,k) in row" :key="k"><InlineText :text="cell"/></td></tr></tbody></table></div>
   <component v-else-if="block.kind==='list'" :is="block.ordered?'ol':'ul'" class="lesson-list"><li v-for="(item,j) in block.items" :key="j"><InlineText :text="item"/></li></component>
   <blockquote v-else-if="block.kind==='quote'"><InlineText :text="block.text"/></blockquote>
   <figure v-else-if="block.kind==='etymology'" class="root-formula" aria-label="词根构词拆解">
    <div class="root-parts">
     <template v-for="(part,j) in block.parts" :key="j"><span v-if="j" class="root-plus" aria-label="加">+</span><div class="root-part"><strong><InlineText :text="part.root"/></strong><span><InlineText :text="part.meaning"/></span></div></template>
    </div>
    <figcaption v-if="block.result"><InlineText :text="block.result"/></figcaption>
   </figure>
   <p v-else><InlineText :text="block.text"/></p>
  </template>
 </div>
</template>
<style scoped>
.lesson-body{min-width:0;color:#34435a;overflow-wrap:anywhere}.lesson-body h4{font-size:16px;line-height:1.5;color:#294b82;font-weight:700;margin:23px 0 9px}.lesson-body p{margin:9px 0;line-height:1.75;white-space:pre-line}.lesson-body :deep(strong){color:#243d62;font-weight:700}.lesson-body :deep(em){font-style:italic}.lesson-body :deep(code){font-family:ui-monospace,SFMono-Regular,Consolas,monospace;background:#edf2fa;padding:1px 4px;border-radius:4px;font-size:.92em}.lesson-list{padding-left:23px;margin:9px 0;line-height:1.75}.lesson-list li{padding:2px 0}.lesson-list li::marker{color:#7590b6}.lesson-body blockquote{border-left:3px solid #b9cff4;margin:12px 0;padding:8px 12px;background:#f5f8ff;border-radius:0 8px 8px 0;white-space:pre-line;font:inherit}.table-scroll{overflow-x:auto;scrollbar-gutter:stable;border:1px solid #dce6f5;border-radius:10px;margin:12px 0}.table-scroll table{border-collapse:collapse;width:100%;font-size:14px;min-width:260px}.table-scroll :is(th,td){padding:9px 10px;text-align:left;border-bottom:1px solid #e1e9f5;vertical-align:top;line-height:1.65}.table-scroll th{background:#edf4ff;color:#294b82;font-weight:700}.table-scroll tbody tr:last-child td{border:0}
.root-formula{margin:13px 0 16px;padding:14px;background:linear-gradient(135deg,#f0f6ff,#f8fbff);border:1px solid #d7e5fb;border-radius:13px}.root-parts{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.root-part{flex:1 1 95px;display:grid;gap:4px;min-width:0;text-align:center;background:white;border:1px solid #dce6f5;border-radius:10px;padding:12px 9px;min-height:76px;align-content:center;box-shadow:0 2px 7px #20365b08}.root-part strong{font-size:18px;color:#285baf;line-height:1.3;overflow-wrap:anywhere}.root-part span{font-size:13px;color:#5a7495;line-height:1.5}.root-plus{font-weight:750;font-size:18px;color:#83a0c7;flex-shrink:0}.root-formula figcaption{font-size:14px;color:#28518c;font-weight:650;text-align:center;padding-top:10px;margin-top:11px;border-top:1px solid #d8e4f4}.root-formula figcaption:empty{display:none}@media(max-width:480px){.root-formula{padding:10px}.root-part{padding:9px 5px;min-height:69px}.root-parts{gap:6px}}
</style>
