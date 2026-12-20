import { modelKeys } from '../app/evidence'
import { useState,useEffect,useRef } from 'react'
import { copyDictionary } from '../app/copyDictionary'
import { readText,stopReading,copyText } from '../app/accessibility'
import { sampleDeviceField } from '../app/travelSpecEvidence'
import { swept,foldConflict,doorSlice,claims,confirmedValue,measure,project,rank,type Key } from '../app/decision'
import type {DeviceCard} from '../app/types'
import type {ProductSource} from '../app/product'
import {fieldLabels,formatCardValue} from '../app/journey'
import { Modal } from '../components/UI'
import { SpaceView,MotionControls } from './SpaceView'
import './decision.css'

const d=copyDictionary.decision
const fmt=(n:number)=>n!==0&&Math.abs(n)<0.001?String(n):Number(n.toFixed(3)).toString()
const positive=(v:string)=>Number.isFinite(+v)&&+v>0&&+v<=100000000?+v:undefined
const empty={name:'',width:'',length:'',weight:'',price:'',id:'',demo:false}
const origin={x:0,y:0,a:0,delta:0}
type Draft=typeof empty
function fromCard(card:DeviceCard,folded:boolean):Draft{
  return {...empty,id:card.id,name:card.name,
    width:String(confirmedValue(card,folded?'foldWidthCm':'widthCm')??''),
    length:String(confirmedValue(card,folded?'foldLengthCm':'lengthCm')??''),
    weight:String(confirmedValue(card,'weightKg')??'')}
}
export function ClaimReview({sources}:{sources:ProductSource[]}){
 const [msg,setMsg]=useState('')
 const variants=new Set(sources.flatMap(s=>[s.modelKey,...modelKeys(s.text||s.transcript||'')]).filter(Boolean))
 const hits=sources.flatMap(s=>claims(s.text||s.transcript||'').map(h=>({...h,name:s.name,kind:s.kind})))
 if(!hits.length)return null
 const questions=Array.from(new Set(hits.map(h=>h.ask))).join('\n')
 return <details className="task-panel decision">
  <summary>{d.claim} · {hits.length}</summary><p>{d.hint}</p>
  {variants.size>1?<p>{d.variants}</p>:foldConflict(hits.map(h=>h.quote))&&<p role="status">{d.conflict}</p>}
  {hits.map((h,i)=><article key={i}><strong>{d.kinds[h.kind]} · {h.name} · {h.topic}</strong><blockquote>{h.quote}</blockquote><p>{h.ask}</p></article>)}
  <button onClick={async()=>setMsg(await copyText(questions)?d.copied:d.copyFail)}>{d.copy}</button>
  <span role="status">{msg}</span>
 </details>
}
type Props={cards:DeviceCard[];door?:number;onTravel?:(card:DeviceCard)=>void}
export function DecisionLab(props:Props){
 const [open,setOpen]=useState(false)
 const [scene,setScene]=useState(0)
 const [demo,setDemo]=useState(false)
 return <><button className="lab-trigger" onClick={()=>setOpen(true)}>{d.open}</button>
 {open&&<Modal fullScreen title={d.title} onClose={()=>{setOpen(false);setDemo(false)}}>
  <div className="decision">
   <p>{d.rem}</p>
   <label>{d.scene}<select value={scene} onChange={e=>setScene(+e.target.value)}>
    {d.scenes.map((s,i)=><option key={s} value={i}>{s}</option>)}
   </select></label>
   <button onClick={()=>{stopReading();setDemo(!demo)}}>{demo?d.leaveDemo:d.startDemo}</button>
   {demo&&<p role="status">{d.example} · {d.demoHint}</p>}
   <div hidden={demo}><Lab hidden={demo} key={scene} {...props} scene={scene} close={()=>setOpen(false)}/></div>
   {demo&&<Lab key={'demo'+scene} cards={[]} demo scene={scene} close={()=>setDemo(false)}/>}
  </div>
 </Modal>}</>
}
function Lab({cards,door,scene,onTravel,close,demo=false,hidden=false}:Props&{scene:number;close:()=>void;demo?:boolean;hidden?:boolean}){
 const bounded=scene===1||scene===3
 const [rows,setRows]=useState<Draft[]>(()=>[demo?{...empty,name:d.demoName,width:'70',length:'112',demo:true}:cards.length?fromCard(cards[0],scene===3):empty])
 const [idx,index]=useState(0)
 const [room,setRoom]=useState(demo?{opening:'72',depth:'140',entry:'78',we:'3',de:'3'}:{opening:scene===0&&door?String(door):'',depth:'',entry:'',we:'',de:''})
 const [key,setKey]=useState<Key>('width')
 const [pos,setPos]=useState(origin)
 const audio=useRef<AudioContext|null>(null)
 const [sound,setSound]=useState(false)
 const [buzz,setBuzz]=useState(false)
 const [message,setMessage]=useState('')
 const [auto,setAuto]=useState(false)
 const row=rows[idx], card=cards.find(c=>c.id===row.id)
 const reset=()=>{setPos(origin);setAuto(false);stopReading();setMessage('')}
 const update=(value:Draft)=>{reset();setRows(rows.map((r,i)=>i===idx?value:r))}
 const field=(k:'width'|'length'|'price'|'weight')=><label>{d[k]}<input type="number" inputMode="decimal" min="0" step="any" value={row[k]} onChange={e=>update({...row,[k]:e.target.value,id:''})}/></label>
 const space=(k:keyof typeof room,label:string)=><label>{label}<input type="number" inputMode="decimal" min="0" step="any" value={room[k]} onChange={e=>{reset();setRoom({...room,[k]:e.target.value})}}/></label>
 const w=positive(row.width),l=positive(row.length),opening=positive(room.opening),entry=bounded?positive(room.entry):undefined
 const depth=bounded?positive(room.depth):l&&w?Math.hypot(l,w):undefined
 const errorKnown=room.we!==''&&room.de!==''
 const badError=(room.we==='')!==(room.de==='')||+room.we<0||+room.de<0||+room.we>=(w??Infinity)||+room.de>=Math.min(opening??Infinity,entry??Infinity)
 const {x,y,a}=pos
 const proj=w&&l?project(w,l,a):null
 const m=w&&opening&&!badError?measure(proj?.width??w,opening,+room.we*(proj?.c??1),+room.de,x):null
 const slice=scene===0&&w&&l?doorSlice(w,l,a,x,y):null
 const sliceText=scene===0&&opening&&l&&(!slice||a%180!==0)?(slice?d.slice+' · '+dist(d.left,opening/2+slice.min)+' · '+dist(d.right,opening/2-slice.max):d.outDoor):''
 const side=depth&&proj?(depth-proj.depth)/2:0
 const entryGap=entry&&w?entry-(proj?.width??w):undefined
 const entryWorst=entryGap!=null&&proj?entryGap-(+room.we)*proj.c-(+room.de):undefined
 const arc=w&&l&&pos.delta?swept(w+(+room.we),l,a-pos.delta,a):null
 const arcRisk=!!(arc&&opening&&(arc.width+2*Math.abs(x)+(+room.de)>=Math.min(opening,entry??Infinity)||
   bounded&&depth&&arc.depth+2*Math.abs(y)>=depth))
 const depthRisk=bounded&&w&&l&&depth&&project(w+(+room.we),l,a)!.depth+2*Math.abs(y)>=depth
 const turnRisk=bounded&&w&&l&&opening&&depth&&Math.hypot(w+(+room.we),l)>=Math.min(opening-(+room.de)-2*Math.abs(x),depth-2*Math.abs(y))
 const hit=m?.state==='hit'||(bounded&&!!depth&&!!proj&&side<Math.abs(y))||(entryGap!=null&&entryGap<0)
 const status=hit?d.hit:arcRisk||!errorKnown||!l||m?.state==='check'||(bounded&&(!depth||!entry||!l||depthRisk||(entryWorst!=null&&entryWorst<=0)||side===Math.abs(y)))?d.check:d.clear
 function dist(label:string,n:number){return label+' '+fmt(n)+' '+d.unit}
 const text=m?[demo?d.example:'',status,arcRisk?d.sweepRisk:'',sliceText,scene===0?d.sweep:'',dist(d.left,m.left),dist(d.right,m.right),errorKnown?dist(d.worst,m.worst):d.nominal,
 bounded&&depth&&proj?dist(d.front,side+y)+' · '+dist(d.rear,side-y):'',entryGap!=null?dist(d.entry,entryGap):'',
 entryWorst!=null&&errorKnown?dist(d.entryWorst,entryWorst):'',turnRisk?d.turnRisk:'',proj?d.angle+' '+a+'°':'',!bounded&&proj&&y!==0?dist(d.offset,-y):'',bounded&&proj?dist(d.turn,proj.turn):'',d.safety].filter(Boolean).join('。'):''
 useEffect(()=>()=>{stopReading();void audio.current?.close()},[])
 useEffect(()=>{
   if(!hit||!m||!sound||hidden||!audio.current)return
   try{
     const ctx=audio.current, oscillator=ctx.createOscillator(), gain=ctx.createGain()
     gain.gain.setValueAtTime(.04,ctx.currentTime)
     gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.15)
     oscillator.connect(gain).connect(ctx.destination)
     oscillator.start();oscillator.stop(ctx.currentTime+.16)
   }catch{setMessage(d.audioFail)}
 },[hit,sound,hidden,!!m])
 useEffect(()=>{if(!hidden&&m&&hit&&buzz&&navigator.vibrate)try{if(!navigator.vibrate([100,50,100]))setMessage(d.noBuzz)}catch{setMessage(d.noBuzz)}},[hidden,hit,buzz,!!m])
 useEffect(()=>{
   if(hidden){setAuto(false);return}
   if(!auto)return
   if(a>=90||hit||arcRisk){setAuto(false);return}
   const timer=setTimeout(()=>setPos(p=>({...p,a:p.a+15,delta:15})),750)
   return ()=>clearTimeout(timer)
 },[auto,a,hit,hidden,arcRisk])
 const widthLimit=entry&&opening?Math.min(entry,opening):entry??opening
 const riskFor=(r:Draft)=>{
   const width=positive(r.width),length=positive(r.length)
   if(width&&widthLimit&&width>widthLimit||bounded&&length&&depth&&length>depth)return 2
   if(!width||!length||!opening||!widthLimit||!errorKnown||+room.we<0||+room.de<0||
      +room.we>=width||+room.de>=widthLimit||bounded&&(!entry||!depth||length>=depth))return 1
   return measure(width,widthLimit,+room.we,+room.de,0)?.state==='clear'?0:1
 }
 const ranked=rank(rows.map((r,i)=>({risk:riskFor(r),id:String(i),name:r.name||d.alias+' '+(i+1),weight:positive(r.weight),price:positive(r.price),width:positive(r.width)})),key,widthLimit)
 const switchTo=(i:number)=>{index(i);reset()}
 return <>
 <p>{d.moreInfo} {d.info} {d.local}</p>
 <div className="space-buttons">{rows.map((r,i)=><button key={i} aria-pressed={idx===i} onClick={()=>switchTo(i)}>{r.name||d.alias+' '+(i+1)}</button>)}
 {rows.length<3&&<button onClick={()=>{setRows([...rows,{...empty,demo}]);switchTo(rows.length)}}>＋ {d.add}</button>}
 </div>
 {cards.length>0&&<><label>{d.choose}<select value={row.id} onChange={e=>{const item=cards.find(c=>c.id===e.target.value);update(item?fromCard(item,scene===3):empty)}}>
 <option value="">{d.manual}</option>{cards.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <p>{d.source} {d.folded} {d.manualEntry}</p></>}
 {card&&<details><summary>{d.basis}</summary>{Object.entries(card.evidence).map(([k,e])=><p key={k}><strong>{fieldLabels[k as keyof DeviceCard['values']]} · {formatCardValue(k as keyof DeviceCard['values'],card.values[k as keyof DeviceCard['values']])}</strong><br/>{e?.note} · {e?.confirmed&&!sampleDeviceField(card,k as keyof DeviceCard['values'])?d.confirm:d.unchecked}</p>)}</details>}
 <label>{d.name}<input value={row.name} maxLength={60} onChange={e=>update({...row,name:e.target.value,id:''})}/></label>
 <div className="space-grid">{field('width')}{field('length')}{space('opening',d.opening)}{bounded&&space('depth',d.depth)}{bounded&&space('entry',d.door)}</div>
 <details open={errorKnown||undefined}><summary>{d.error}</summary><div className="space-grid">{space('we',d.we)}{space('de',d.de)}</div></details>
 <div className="space-buttons">
 <button onClick={()=>{update({...empty,demo});setRoom({opening:'',depth:'',entry:'',we:'',de:''})}}>{d.resetHint}</button>
 </div>

 <p>{bounded?d.depthHint+' '+d.entryNote+' '+d.pathSteps:d.doorHint} {d.caution}</p>
 <p className="space-output" role="status">{text||(badError?d.recheck+' '+d.errorHint:d.invalid)}</p>
 {m&&<>
 {w&&opening&&l&&depth&&<>
 <SpaceView doorway={scene===0} slice={slice} chair={scene!==3&&(demo||!!card?.type.includes('wheelchair'))} w={w} l={l} room={opening} depth={depth} entry={entry} {...pos} hit={hit}/>
 <p>{d.cue} {d.angleNotice} {bounded&&d.turnHint}</p>
 <MotionControls reset={reset} move={(dx,dy,da)=>{
 setAuto(false);stopReading()
 setPos({x:Math.max(-opening/2,Math.min(opening/2,x+dx)),y:Math.max(-depth/2,Math.min(depth/2,y+dy)),delta:da,a:(a+da+360)%360})
 }}/>
 <button onClick={()=>{stopReading();if(!auto)setPos(origin);setAuto(!auto)}}>{auto?d.stop:d.auto}</button>
 </>}
 {!l&&<p>{d.widthOnly}</p>}
 <button onClick={async()=>{if(await readText(text)===false)setMessage(d.fail)}}>{d.speak}</button>
 {typeof AudioContext!=='undefined'&&<label className="switch-line"><input type="checkbox" checked={sound} onChange={async e=>{
   if(!e.target.checked){setSound(false);return}
   try{audio.current??=new AudioContext();await audio.current.resume();setSound(true)}
   catch{setMessage(d.audioFail)}
 }}/>{d.alertSound}</label>}
 {typeof navigator.vibrate==='function'&&<label className="switch-line"><input type="checkbox" checked={buzz} onChange={e=>setBuzz(e.target.checked)}/>{d.buzz}</label>}
 <span role="status">{message}</span>
 </>}
 <h3>{d.compare}</h3>
 <div className="space-grid">{field('price')}{field('weight')}</div>
 <label>{d.priority}<select value={key} onChange={e=>setKey(e.target.value as Key)}>
 {(['width','weight','price'] as const).map(k=><option key={k} value={k}>{d[k]}</option>)}</select></label>
 <p>{d.horizontal} {d.gapBasis} {d.best} {widthLimit?dist(d.narrow,widthLimit):''}</p>
 <ol>{ranked.map(r=>{
 const limit=widthLimit
 const gap=limit&&r.width?limit-r.width:null
 return <li key={r.id}><strong>{r.name}</strong> · {rows[+r.id].demo?d.example:''}
 <p>{d.width} {r.width??'—'} · {d.weight} {r.weight??'—'} · {d.price} {r.price??'—'}</p>
 <p>{!r[key]&&d.missing+' · '}{gap==null?(r[key]?d.missing:''):dist(d.nominalGap,gap)+' · '+(r.risk===2?d.hit:r.risk===1?d.check:d.clear)}</p>
 {gap!=null&&errorKnown&&+room.we>=0&&+room.de>=0&&+room.we<r.width!&&+room.de<limit!&&<p>{dist(d.worst,gap-(+room.we)-(+room.de))}</p>}
 {rows.length>1&&<button onClick={()=>{setRows(rows.filter((_,i)=>i!==+r.id));switchTo(0)}}>{d.remove} · {r.name}</button>}</li>
 })}</ol>
 {card&&!card.sample&&onTravel&&<button onClick={()=>{close();onTravel(card)}}>{d.route}</button>}
 </>
}
