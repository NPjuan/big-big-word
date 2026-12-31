/** Plain data blocks only: never render lesson source as raw HTML. */
export type InlineToken={kind:'text'|'strong'|'em'|'code';text:string}
const escapePattern=/\\([\u0021-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u007e])/g
function unescape(text:string){return text.replace(escapePattern,'$1').replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g,s=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '}[s]??s))}
export function inlineTokens(source:string):InlineToken[]{
  const tokens:InlineToken[]=[]
  const pattern=/\\[\u0021-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u007e]|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`/g
  let at=0
  for(const m of source.matchAll(pattern)){
    const index=m.index??0
    if(index>at)tokens.push({kind:'text',text:unescape(source.slice(at,index))})
    if(m[0].startsWith('\\'))tokens.push({kind:'text',text:unescape(m[0])})
    else if(m[1]!==undefined)tokens.push({kind:'strong',text:unescape(m[1])})
    else if(m[2]!==undefined)tokens.push({kind:'em',text:unescape(m[2])})
    else tokens.push({kind:'code',text:unescape(m[3]??'')})
    at=index+m[0].length
  }
  if(at<source.length)tokens.push({kind:'text',text:unescape(source.slice(at))})
  return tokens
}
const plain=(source:string)=>inlineTokens(source).map(t=>t.text).join('')
type RootPart={root:string;meaning:string}
export type TextBlock=
  | {kind:'heading'|'text'|'quote';text:string}
  | {kind:'table';rows:string[][]}
  | {kind:'list';items:string[];ordered:boolean}
  | {kind:'etymology';parts:RootPart[];result?:string}

const heading=/^#{1,6}\s+(.+)$/s
const strongHeading=/^\*\*([^*\n]+)\*\*$/
const bullet=/^\s*[-*+]\s+(.+)$/
const ordered=/^\s*\d+\.\s+(.+)$/
function rows(value:string){
  return value.split('\n').filter(l=>l.trim().startsWith('|')&&!/^\|[\s:|-]+\|$/.test(l.trim()))
    .map(l=>l.trim().split(/(?<!\\)\|/).slice(1,-1).map(c=>c.trim()))
}
function basicBlocks(body:string):TextBlock[]{
  const result:TextBlock[]=[]
  for(const raw of body.split(/\n\s*\n/)){
    const value=raw.trim();if(!value||value==='---')continue
    if(value.startsWith('|')){const table=rows(value);if(table.length)result.push({kind:'table',rows:table});continue}
    const lines=value.split('\n')
    if(lines.every(l=>bullet.test(l))||lines.every(l=>ordered.test(l))){
      const isOrdered=lines.every(l=>ordered.test(l));result.push({kind:'list',ordered:isOrdered,items:lines.map(l=>l.match(isOrdered?ordered:bullet)![1]!)})
      continue
    }
    if(lines.every(l=>l.startsWith('>'))){result.push({kind:'quote',text:lines.map(l=>l.replace(/^>\s?/,'')).join('\n')});continue}
    const h=value.match(heading)??value.match(strongHeading)
    if(h&&lines.length===1){result.push({kind:'heading',text:h[1]!});continue}
    result.push({kind:'text',text:value})
  }
  return result
}
function isText(b:TextBlock|undefined,kind:'heading'|'text'):b is {kind:'heading'|'text';text:string}{return b?.kind===kind}
/** Imported root diagrams often arrive as five separate headings/paragraphs.
 * Turn root + root into a compact, semantic formula instead of giant headings.
 */
export function toBlocks(body:string):TextBlock[]{
  const blocks=basicBlocks(body), result:TextBlock[]=[]
  for(let i=0;i<blocks.length;i++){
    const a=blocks[i],b=blocks[i+1],plus=blocks[i+2],c=blocks[i+3],d=blocks[i+4]
    if(isText(a,'heading')&&isText(b,'text')&&isText(plus,'heading')&&plain(plus.text).trim()==='+'&&isText(c,'heading')&&isText(d,'text')){
      const parts=[{root:a.text,meaning:b.text},{root:c.text,meaning:d.text}]
      let j=i+5
      // Support a multi-root formula when the imported diagram includes more terms.
      while(isText(blocks[j],'heading')&&plain((blocks[j] as {text:string}).text).trim()==='+'&&isText(blocks[j+1],'heading')&&isText(blocks[j+2],'text')){
        parts.push({root:(blocks[j+1] as {text:string}).text,meaning:(blocks[j+2] as {text:string}).text});j+=3
      }
      const arrow=blocks[j]
      const formula={kind:'etymology' as const,parts,...(isText(arrow,'text')&&plain(arrow.text).includes('→')&&!arrow.text.includes('\n')?{result:arrow.text}:{})}
      if(formula.result)j++
      result.push(formula);i=j-1;continue
    }
    if(a)result.push(a)
  }
  return result
}
