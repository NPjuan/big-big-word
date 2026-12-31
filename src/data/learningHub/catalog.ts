import type { Motion } from './motions'
export { toBlocks } from './content'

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
type StoredWord = Pick<LessonWord,'word'|'pronunciation'|'meaning'|'core'|'body'|'motion'>
type DailyWord = StoredWord & {motion:Motion}
interface StoredLesson {lesson:number;date:string;title:string;source:'historical'|'supplement'|'daily';words:StoredWord[]}
export interface DailyLesson extends StoredLesson {source:'daily';words:DailyWord[]}

const modules=import.meta.glob<StoredLesson>('./lessons/*/*/*.json',{eager:true,import:'default'})
/** New date files are discovered automatically; never maintain a second index. */
export const lessons=Object.values(modules).sort((a,b)=>a.lesson-b.lesson)
export const dailyLessons=lessons.filter((l):l is DailyLesson=>l.source==='daily')
export const lessonDates:Record<number,string>=Object.fromEntries(lessons.map(l=>[l.lesson,l.date]))
export const lessonTitles=lessons.map(l=>l.title)
const normalize=(word:string)=>word.trim().toLowerCase().replace(/\s+/g,'-')
export const catalog:readonly LessonWord[]=lessons.flatMap(l=>l.words.map(w=>({
  ...w,lesson:l.lesson,date:l.source==='daily'?l.date:undefined,supplement:l.source==='supplement',
  id:String(l.lesson).padStart(2,'0')+'-'+normalize(w.word),key:normalize(w.word)
})))
export const lessonNumbers=lessons.map(l=>l.lesson).reverse()
export const wordCount=new Set(catalog.map(w=>w.key)).size
export const occurrences=(key:string)=>catalog.filter(w=>w.key===key)
