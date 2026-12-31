import source from './sourceLessons.json'
import lesson2 from './lesson2.json'
import lesson13 from './lesson13.json'
import dailyData from './dailyLessons.json'
import type { Motion } from './motions'

const baseLessonTitles = [
  '认知、判断与行动','理解、判断与解决问题','注意力、影响与行动','沟通、理解与人际关系',
  '行动、选择与资源分配','潜力、成长与持续行动','认知偏差、证据与判断','情绪、态度与心理感受',
  '变化、积累与事物的发展','选择、边界与决策','理解、视角与深层认知','逻辑、条件与因果关系','适应、应对与自我成长',
] as const

type DailyWord = Pick<LessonWord, 'word' | 'pronunciation' | 'meaning' | 'core' | 'body'> & { motion: Motion }
export interface DailyLesson { lesson: number; date: string; title: string; words: DailyWord[] }
export const dailyLessons = dailyData as DailyLesson[]
/* Historical dates verified against the original lessons; new dates come from sync. */
const historicalDates = ['2026-12-17','2026-12-18','2026-12-19','2026-12-20','2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27','2026-12-28','2026-12-29'] as const
export const lessonDates: Record<number,string> = Object.fromEntries([...historicalDates.map((date,i)=>[i+1,date]),...dailyLessons.map(l=>[l.lesson,l.date])])
export const lessonTitles = [...baseLessonTitles, ...dailyLessons.map(l => l.title)]

export interface LessonWord {
  id: string
  lesson: number
  word: string
  pronunciation: string
  meaning: string
  core: string
  body: string
  supplement: boolean
  key: string
  motion?: Motion
  date?: string
}

const normalize = (word: string) => word.trim().toLowerCase().replace(/\s+/g,'-')
const raw = [...source, ...lesson2, ...lesson13, ...dailyLessons.flatMap(l => l.words.map(w => ({ ...w, lesson: l.lesson, date: l.date })))].sort((a,b)=>a.lesson-b.lesson)
export const catalog: readonly LessonWord[] = raw.map(w => ({
  ...w, id: String(w.lesson).padStart(2,'0') + '-' + normalize(w.word),
  key:normalize(w.word), supplement:w.lesson===13
}))
export const lessonNumbers = [...new Set(catalog.map(w=>w.lesson))].sort((a,b)=>b-a)
export const wordCount = new Set(catalog.map(w=>w.key)).size
export const occurrences = (key: string) => catalog.filter(w=>w.key===key)

/** A simple content model for retained teaching text. No HTML injection. */
export type TextBlock = {kind:'heading'|'text'|'table'; text:string; rows?:string[][]}
export function toBlocks(body: string): TextBlock[] {
  const result:TextBlock[] = []
  const clean = (s:string) => s.replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\*([^*]+)\*/g,'$1').replace(/\\([.!?+\-])/g,'$1').replace(/^#+\s*/,'')
  for (const block of body.split(/\n\s*\n/)) {
    const value=block.trim()
    if(!value||value==='---')continue
    if(value.startsWith('|')){
      const rows=value.split('\n').filter(l=>l.startsWith('|')&&!/^\|[\s:|-]+\|$/.test(l)).map(l=>l.split('|').slice(1,-1).map(c=>clean(c.trim())))
      if(rows.length)result.push({kind:'table',text:'',rows})
      continue
    }
    const heading=/^#{1,4}\s|^\*\*[^*]+\*\*$/.test(value)
    result.push({kind:heading?'heading':'text',text:clean(value)})
  }
  return result
}
