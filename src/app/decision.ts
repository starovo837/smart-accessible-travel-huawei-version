import { copyDictionary } from './copyDictionary.ts'
import type { CardField, DeviceCard } from './types.ts'
import { sampleDeviceField } from './travelSpecEvidence.ts'

export function confirmedValue(card:DeviceCard|undefined,key:CardField){
  if(!card || card.evidence?.[key]?.confirmed!==true || sampleDeviceField(card,key))return undefined
  const n=Number(card.values?.[key])
  return Number.isFinite(n)&&n>0?n:undefined
}
export function claims(text:string){
  // Prefer a promotional claim over a line that only gives folded dimensions.
  const priority=(s:string)=>/单手.{0,4}折叠|一键.{0,4}折叠|宣传|保证|轻松|超轻|直登/.test(s)?1:0
  const topics=new Set<string>()
  const out:{topic:string;quote:string;ask:string}[]=[]
  for(const quote of text.split(/[。！？；\r\n]+/).map(s=>s.trim()).sort((a,b)=>priority(b)-priority(a))){
    for(const [topic,words,ask] of copyDictionary.decision.rules){
      if(!topics.has(topic)&&words.some(word=>quote.includes(word))){
        topics.add(topic)
        out.push({topic,quote,ask})
      }
    }
  }
  return out
}
export function measure(width:number,opening:number,we:number,de:number,offset:number){
  if(![width,opening,we,de,offset].every(Number.isFinite)||width<=0||opening<=0||we<0||de<0)return null
  const base=(opening-width)/2
  const left=base+offset,right=base-offset,worst=opening-width-we-de
  const margin=worst/2-Math.abs(offset)
  return {left,right,worst,state:Math.min(left,right)<0?'hit':margin<=0?'check':'clear'} as const
}
export function project(w:number,l:number,deg:number){
  if(![w,l,deg].every(Number.isFinite)||w<=0||l<=0)return null
  const r=deg*Math.PI/180
  const c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r))
  return {width:+(w*c+l*s).toFixed(9),depth:+(w*s+l*c).toFixed(9),turn:Math.hypot(w,l),c}
}
// Intersect the rotated footprint with an ideal doorway at y=0.
export function doorSlice(w:number,l:number,a:number,x:number,y:number){
  const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r)
  const points=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([u,v])=>
    [x+(u*w*c-v*l*s)/2,y+(u*w*s+v*l*c)/2])
  const xs:number[]=[]
  points.forEach(([px,py],i)=>{
    const [qx,qy]=points[(i+1)%4]
    if(Math.abs(py)<1e-8) xs.push(px)
    if(py*qy<0) xs.push(px-py*(qx-px)/(qy-py))
  })
  return xs.length?{min:+Math.min(...xs).toFixed(8),max:+Math.max(...xs).toFixed(8)}:null
}
export type Row={id:string;name:string;width?:number;weight?:number;price?:number}
export type Key='width'|'weight'|'price'
export function rank(rows:Row[],key:Key,door?:number){
  const group=(r:Row)=>door!=null&&r.width!=null&&r.width>door?2:
    !Number.isFinite(r[key])||door!=null&&(r.width==null||r.width===door)?1:0
  return [...rows].sort((a,b)=>group(a)-group(b)||(a[key]??Infinity)-(b[key]??Infinity)||0)
}
