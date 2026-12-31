<script setup lang="ts">
import { computed } from 'vue'
import { inlineTokens } from '@/data/learningHub/content'
const props=defineProps<{text:string}>()
const tokens=computed(()=>inlineTokens(props.text))
</script>
<template><template v-for="(token,i) in tokens" :key="i"><strong v-if="token.kind==='strong'">{{token.text}}</strong><em v-else-if="token.kind==='em'">{{token.text}}</em><code v-else-if="token.kind==='code'">{{token.text}}</code><template v-else>{{token.text}}</template></template></template>
