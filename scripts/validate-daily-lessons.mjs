import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative, resolve } from 'node:path'
import assert from 'node:assert/strict'

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../src/data/learningHub/lessons/', import.meta.url))
const walk = dir => readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):e.name.endsWith('.json')?[join(dir,e.name)]:[])
const records=walk(root).map(path=>({path,lesson:JSON.parse(readFileSync(path,'utf8'))})).sort((a,b)=>a.lesson.lesson-b.lesson.lesson)
const modes=new Set(['flow','bars','cards','stack','path'])
const nonempty=v=>typeof v==='string'&&v.trim().length>0
assert.ok(records.length>0,'No dated lesson files')
const dates=new Set()
let previous=''
for(const [index,{path,lesson:l}] of records.entries()){
  assert.equal(l.lesson,index+1,'Lesson numbers must be continuous and stable')
  assert.match(l.date,/^\d{4}-\d{2}-\d{2}$/)
  assert.equal(new Date(l.date+'T00:00:00Z').toISOString().slice(0,10),l.date,'Invalid date')
  assert.equal(relative(root,path).replaceAll('\\','/'),l.date.replaceAll('-','/')+'.json','Date must match the year/month/day file path')
  assert.ok(l.date>previous&&!dates.has(l.date),'Date must be unique and increasing');previous=l.date;dates.add(l.date)
  assert.equal(l.source,index<12?'historical':index===12?'supplement':'daily','Invalid lesson source')
  assert.ok(nonempty(l.title),'Missing lesson theme')
  assert.ok(Array.isArray(l.words)&&l.words.length===5,'Every lesson needs exactly five words')
  const distinct=new Set()
  for(const w of l.words){
    for(const key of ['word','pronunciation','meaning','core','body'])assert.ok(nonempty(w[key]),`Missing ${key} in lesson ${l.lesson}`)
    const id=w.word.trim().toLowerCase().replace(/\s+/g,'-')
    assert.ok(!distinct.has(id),`Duplicate word ${w.word} within lesson ${l.lesson}`);distinct.add(id)
    assert.ok(!/Current (?:value|selection) unavailable|>\s*\*\*Slider\*\*|chatgpt\.com\/c\/|\bmessageId=|<script\b/i.test(JSON.stringify(w)),`Invalid or private imported markup: ${w.word}`)
    if(l.source!=='daily'&&!w.motion)continue
    assert.ok(w.motion&&modes.has(w.motion.mode),`Missing or invalid motion for ${w.word}`)
    assert.ok(w.motion.presentation===undefined||['interactive','static'].includes(w.motion.presentation),`Invalid presentation: ${w.word}`)
    for(const key of ['prompt','insight'])assert.ok(nonempty(w.motion[key]),`Missing visual ${key} for ${w.word}`)
    const isStatic=w.motion.presentation==='static'
    if(!isStatic)assert.ok(nonempty(w.motion.action),`Missing interaction action: ${w.word}`)
    const f=w.motion.frames
    assert.ok(Array.isArray(f)&&f.length>=(isStatic?1:2)&&f.length<=5&&f.every(frame=>Array.isArray(frame)&&frame.length>0&&frame.every(nonempty)),`Invalid interaction frames: ${w.word}`)
    if(!isStatic)assert.ok(f.some((frame,i)=>i>0&&JSON.stringify(frame)!==JSON.stringify(f[i-1])),`Interaction must change: ${w.word}`)
    if(w.motion.mode==='bars')assert.ok(f.every(frame=>frame.every(s=>/:\d+$/.test(s)&&Number(s.match(/:(\d+)$/)[1])<=100)),`Bar values must be 0–100: ${w.word}`)
  }
}
console.log(`Validated ${records.length} dated lessons: ${records.length*5} word entries.`)
