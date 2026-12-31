import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const lessons = JSON.parse(readFileSync(process.argv[2] || new URL('../src/data/learningHub/dailyLessons.json', import.meta.url), 'utf8'))
const modes = new Set(['flow', 'bars', 'cards', 'stack', 'path'])
const nonempty = v => typeof v === 'string' && v.trim().length > 0
assert.ok(Array.isArray(lessons), 'Daily content must be an array')
let date = '2026-12-29'
const dates = new Set()
for (const [index, l] of lessons.entries()) {
  assert.equal(l.lesson, 14 + index, 'Lesson numbers must be append-only and continuous')
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(l.date) && l.date > date && !dates.has(l.date), 'Date must be ISO, unique and increasing')
  assert.equal(new Date(l.date+'T00:00:00Z').toISOString().slice(0,10), l.date, 'Invalid date')
  date = l.date
  dates.add(date)
  assert.ok(nonempty(l.title), 'Missing lesson theme')
  assert.ok(Array.isArray(l.words) && l.words.length === 5, 'Every daily lesson needs exactly five words')
  const distinct = new Set()
  for (const w of l.words) {
    for (const key of ['word','pronunciation','meaning','core','body']) assert.ok(nonempty(w[key]), `Missing ${key} in lesson ${l.lesson}`)
    const id=w.word.trim().toLowerCase().replace(/\s+/g,'-')
    assert.ok(!distinct.has(id),`Duplicate word ${w.word} within lesson ${l.lesson}`)
    distinct.add(id)
    assert.ok(w.motion && modes.has(w.motion.mode), `Missing or invalid motion for ${w.word}`)
    assert.ok(w.motion.presentation===undefined || ['interactive','static'].includes(w.motion.presentation), `Invalid presentation: ${w.word}`)
    for (const key of ['prompt','insight']) assert.ok(nonempty(w.motion[key]),`Missing visual ${key} for ${w.word}`)
    const isStatic=w.motion.presentation==='static'
    if(!isStatic) assert.ok(nonempty(w.motion.action),`Missing interaction action: ${w.word}`)
    const f=w.motion.frames
    assert.ok(Array.isArray(f) && f.length>=(isStatic?1:2) && f.length<=5 && f.every(frame=>Array.isArray(frame) && frame.length>0 && frame.every(nonempty)), `Invalid interaction frames: ${w.word}`)
    if (!isStatic) assert.ok(f.some((frame,i)=>i>0 && JSON.stringify(frame)!==JSON.stringify(f[i-1])), `Interaction must change: ${w.word}`)
    if(w.motion.mode==='bars') assert.ok(f.every(frame=>frame.every(s=>/:\d+$/.test(s)&&Number(s.match(/:(\d+)$/)[1])<=100)), `Bar values must be 0–100: ${w.word}`)
    assert.ok(!/chatgpt\.com\/c\/|\bmessageId=|<script\b/i.test(JSON.stringify(w)), 'Do not publish private links or executable text')
  }
}
console.log(`Validated ${lessons.length} daily lessons: ${lessons.length*5} word entries.`)
