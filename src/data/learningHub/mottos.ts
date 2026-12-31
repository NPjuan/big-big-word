/** Short, original lines for the welcome area — deliberately no unverified quote attributions. */
export const welcomeMottos=[
  '今天学几个词，明天少几个“那个”。',
  'Language is a map, not a checklist.',
  '那些说不出口的想法，也许只差一个词。',
  'A word a day keeps the awkward pause away.',
  '看不懂是序章，看懂了是彩蛋。',
  'Small words. Wide horizons.',
  '你不是在背词，你在给未来的自己攒表达。',
  'English is a playground, not a courtroom.',
  '别把词汇当清单，要把它们变成自己的表达。',
  'Curiosity is a surprisingly good teacher.',
  '有些词先混个脸熟，后来就成了朋友。',
  'Words are the smallest tools for big ideas.',
  '今天不追求完美，追求一个恍然大悟。',
  'Make mistakes. Make meaning.',
  '新词不是来考你的，是来帮你表达的。',
  'One word can change the whole conversation.',
  '学词就像逛街，拐个弯可能发现新世界。',
  'The best shortcut is showing up again.',
  '词汇是工具箱，不是奖杯。',
  'Think in pictures. Speak in words.',
  '别怕卡壳，大脑也是需要加载的。',
  'A clever phrase is a tiny superpower.',
  '先成为语言的朋友，再成为它的高手。',
  'The dictionary has a thousand doors. Pick one.',
  '学一点，就已经比昨天多一点。',
  'Don’t just learn the word. Meet the idea.',
  '少一点死记硬背，多一点灵光一现。',
  'Keep a little space in your day for wonder.',
  '把英语学成生活的一部分，而不是试卷的一部分。',
  'Your next favorite word is still out there.',
] as const
export const MOTTO_KEY='word-in-motion:welcome-mottos:v1'
type MottoState={remaining:number[];last:number}
export function nextWelcomeMotto(storage:Pick<Storage,'getItem'|'setItem'>|null):string{
  const all=welcomeMottos.map((_,i)=>i)
  let remaining:number[]=[],last=-1
  try{
    const state:Partial<MottoState>=JSON.parse(storage?.getItem(MOTTO_KEY)??'{}')
    if(typeof state.last==='number'&&all.includes(state.last))last=state.last
    if(Array.isArray(state.remaining)&&state.remaining.every(i=>all.includes(i)))remaining=[...new Set(state.remaining)].filter(i=>i!==last)
  }catch{/* A blocked or invalid store should never prevent opening the learning page. */}
  if(!remaining.length){
    remaining=[...all]
    for(let i=remaining.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[remaining[i],remaining[j]]=[remaining[j]!,remaining[i]!]
    }
    if(remaining.length>1&&remaining[remaining.length-1]===last){
      ;[remaining[0],remaining[remaining.length-1]]=[remaining[remaining.length-1]!,remaining[0]!]
    }
  }
  last=remaining.pop()!
  try{storage?.setItem(MOTTO_KEY,JSON.stringify({remaining,last}))}catch{/* Keep the one-time text even without persistence. */}
  return welcomeMottos[last]!
}
export function welcomeMottoForVisit():string{
  try{return nextWelcomeMotto(window.localStorage)}catch{return nextWelcomeMotto(null)}
}
