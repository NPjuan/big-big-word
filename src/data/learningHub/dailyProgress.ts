export const DAILY_PROGRESS_KEY='english-learning-hub:daily-activity:v1'
export const DAILY_GOAL=5
export interface DayProgress {learned:string[];reviewed:string[]}
export type DailyProgress=Record<string,DayProgress>
const localDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'})
export function dateKey(now:Date=new Date()):string {
 const parts=Object.fromEntries(localDate.formatToParts(now).map(p=>[p.type,p.value]))
 return `${parts.year}-${parts.month}-${parts.day}`
}
export function dayProgress(log:DailyProgress,date:string):DayProgress {
 return log[date]??{learned:[],reviewed:[]}
}
export function readDailyProgress(raw:string|null,validIds:ReadonlySet<string>):DailyProgress {
 try {
 const parsed:unknown=JSON.parse(raw??'{}')
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {}
 const ids=(v:unknown)=>Array.isArray(v)?[...new Set(v.filter((id):id is string=>typeof id==='string'&&validIds.has(id)))]:[]
 const log:DailyProgress={}
 for(const [date,value] of Object.entries(parsed)){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!value||typeof value!=='object')continue
  const learned=ids(value.learned)
  log[date]={learned,reviewed:ids(value.reviewed).filter(id=>!learned.includes(id))}
 }
 return log
 }catch{return {}}
}
/** One word counts at most once each day, and cannot be both newly learned and reviewed. */
export function recordDaily(log:DailyProgress,date:string,id:string,kind:'learned'|'reviewed',remove=false):DailyProgress {
 const current=dayProgress(log,date)
 const next={learned:[...current.learned],reviewed:[...current.reviewed]}
 if(remove)next[kind]=next[kind].filter(w=>w!==id)
 else if(!next.learned.includes(id)&&!next.reviewed.includes(id))next[kind].push(id)
 return {...log,[date]:next}
}
