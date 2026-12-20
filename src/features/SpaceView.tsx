import { copyDictionary } from '../app/copyDictionary'
const d=copyDictionary.decision

// Orthographic projection of the floor and the rotated device envelope in cm.
export function SpaceView({w,l,room,depth,x,y,a,hit,entry,chair,doorway,slice}:{
 w:number;l:number;room:number;depth:number;x:number;y:number;a:number;hit:boolean;entry?:number;chair:boolean;doorway:boolean;slice:{min:number;max:number}|null
}){
 const angle=a*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle)
 const scale=Math.min(158/(.82*Math.max(room/2,Math.abs(x)+Math.hypot(w,l)/2)+.46*Math.max(depth/2,Math.abs(y)+Math.hypot(w,l)/2)),102/(.26*Math.max(room/2,Math.abs(x)+Math.hypot(w,l)/2)+.46*Math.max(depth/2,Math.abs(y)+Math.hypot(w,l)/2)))
 const p=(u:number,v:number,z=0)=>[180+(u*.82-v*.46)*scale,137+(u*.26+v*.46-z)*scale].join(',')
 const at=(u:number,v:number,z=0)=>p(x+u*c-v*s,y+u*s+v*c,z)
 const rect=(f:typeof p,b:number,h:number,z=0)=>[f(-b,-h,z),f(b,-h,z),f(b,h,z),f(-b,h,z)].join(' ')
 const b=room/2,h=depth/2,r=w/2,q=l/2,z=Math.min(86,74/scale)
 const rad=Math.min(q/2,z*.36),small=rad*.45
 const color=hit?'#ad391a':'#086549'
 return <svg viewBox="0 0 360 256" width="100%" aria-hidden="true" className="space-scene">
  <polygon points={rect(p,b,h)} fill="#e6f1e9" stroke="#497862" strokeWidth="2"/>
  {doorway?<>
    <polyline points={[p(-b,0),p(b,0)].join(' ')} stroke="#175950" strokeDasharray="3 3"/>
    {[-b,b].map(u=><polyline key={u} points={[p(u,0),p(u,0,z)].join(' ')} stroke="#264959" strokeWidth="5"/>)}
  </>:[-b,b].map(u=><polygon key={u} points={[p(u,-h),p(u,h),p(u,h,z),p(u,-h,z)].join(' ')} fill="#83abae" fillOpacity=".24" stroke="#5e848d"/>)}
  {entry!=null&&[-1,1].map(side=><polyline key={side} points={[p(b*side,h),p(entry/2*side,h),p(entry/2*side,h,z)].join(' ')} fill="none" stroke="#294450" strokeWidth="4"/>)}
  <polygon points={rect(at,r,q)} fill={color} fillOpacity=".24" stroke={color} strokeDasharray="5 3" strokeWidth="2"/>
  {chair?<g strokeWidth="1.6" strokeLinejoin="round">
{[r,-r].map(x=>(
  <polygon key={'a'+x} strokeWidth="3" stroke={color} fill="none" points={[...Array(36)].map((_,i)=>{
    let a=i*Math.PI/18;
    return at(x,q/2+rad*Math.cos(a),rad+rad*Math.sin(a));
  }).join(' ')} />
))}
{[r,-r].map(x=>(
  <polyline key={'b'+x} stroke={color} fill="none" points={[...Array(6)].map((_,i)=>{
    let a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
    return at(x,q/2+rad*c,rad+rad*s)+' '+at(x,q/2,rad)+' '+at(x,q/2-rad*c,rad-rad*s);
  }).join(' ')} />
))}
{[r,-r].map(x=>(
  <polygon key={'c'+x} strokeWidth="3" stroke={color} fill="none" points={[...Array(8)].map((_,i)=>{
    let a=i*Math.PI/4;
    return at(x,-q/2+small*Math.cos(a),small+small*Math.sin(a));
  }).join(' ')} />
))}
{[r,-r].map(x=>(
  <polyline key={'d'+x} stroke={color} fill="none" points={[at(x,q/2,z*0.7),at(x,-q/2,z*0.7),at(x*0.8,-q/2,z*0.7),at(x*0.8,q/2,z*0.7),at(x,q/2,z*0.7)].join(' ')} />
))}
{[r,-r].map(x=>(
  <polyline key={'e'+x} stroke={color} fill="none" points={at(x*0.8,-q/2,z/2)+' '+at(x*0.8,-q*0.8,small)+' '+at(x*0.4,-q*0.8,small)} />
))}<polygon stroke={color} fill={color} fillOpacity="0.84" points={at(r,q/2,z/2)+' '+at(-r,q/2,z/2)+' '+at(-r,-q/2,z/2)+' '+at(r,-q/2,z/2)} />
<polygon stroke={color} fill={color} fillOpacity="0.84" points={at(r,q/2,z/2)+' '+at(-r,q/2,z/2)+' '+at(-r,q/2,z)+' '+at(r,q/2,z)} />
<g fill="none" stroke="#15463e" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
  <polyline points={[at(-0.82*r, q/2+q/6, z), at(0.82*r, q/2+q/6, z)].join(' ')} strokeWidth={3} />
  <polyline points={[at(-0.72*r, q/2, z*0.86), at(-0.82*r, q/2+q/6, z)].join(' ')} />
  <polyline points={[at(0.72*r, q/2, z*0.86), at(0.82*r, q/2+q/6, z)].join(' ')} />
  <polygon points={[at(-0.72*r, q/2, z/2), at(0.72*r, q/2, z/2), at(0.72*r, q/2, z*0.86), at(-0.72*r, q/2, z*0.86)].join(' ')} fill="#d9eefb" />
  <polyline points={[at(-0.72*r, q/2, z/2), at(-0.72*r, q/2, z*0.86), at(0.72*r, q/2, z*0.86), at(0.72*r, q/2, z/2)].join(' ')} />
  <polygon points={[at(-0.72*r, -q/2, z/2), at(0.72*r, -q/2, z/2), at(0.72*r, q/2, z/2), at(-0.72*r, q/2, z/2)].join(' ')} fill="#82c7ba" />
  <polyline points={[at(-0.72*r, -q/2, z/2), at(0.72*r, -q/2, z/2), at(0.72*r, q/2, z/2), at(-0.72*r, q/2, z/2), at(-0.72*r, -q/2, z/2)].join(' ')} />
  <polyline points={[at(-0.9*r, -q*0.32, z*0.72), at(-0.9*r, q*0.38, z*0.72)].join(' ')} strokeWidth={3} />
  <polyline points={[at(0.9*r, -q*0.32, z*0.72), at(0.9*r, q*0.38, z*0.72)].join(' ')} strokeWidth={3} />
  <polyline points={[at(-0.9*r, -q*0.32, z/2), at(-0.9*r, -q*0.32, z*0.72)].join(' ')} />
  <polyline points={[at(-0.9*r, q*0.38, z/2), at(-0.9*r, q*0.38, z*0.72)].join(' ')} />
  <polyline points={[at(0.9*r, -q*0.32, z/2), at(0.9*r, -q*0.32, z*0.72)].join(' ')} />
  <polyline points={[at(0.9*r, q*0.38, z/2), at(0.9*r, q*0.38, z*0.72)].join(' ')} />
</g>
  <polygon points={[at(-.78*r,q/2,z*.5),at(.78*r,q/2,z*.5),at(.78*r,q/2,z*.95),at(-.78*r,q/2,z*.95)].join(' ')} fill={color} stroke="#123e34"/>
  <polygon points={[at(0,-q*.92,0),at(-r*.32,-q*.57,0),at(r*.32,-q*.57,0)].join(' ')} fill={color}/>
  </g>:<>
  <polygon points={rect(at,r,q,z*.33)} fill={color} opacity=".85"/>
  <polygon points={[at(-r,q,z*.33),at(r,q,z*.33),at(r,q,z),at(-r,q,z)].join(' ')} fill={color} stroke="#fff"/>
  <polygon points={[at(0,-q*.85,z*.34),at(-r*.35,0,z*.34),at(r*.35,0,z*.34)].join(' ')} fill="white"/>
  </>}
  {slice&&[slice.min,slice.max].map((u,i)=><circle key={i} cx={180+u*.82*scale} cy={137+u*.26*scale} r={5} stroke="white" strokeWidth={2} fill={Math.abs(u)>b?'#ae3615':'#146952'}/>)}
 </svg>
}
export function MotionControls({move,reset}:{move:(dx:number,dy:number,da:number)=>void;reset:()=>void}){
 const keys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
 const steps:[string,number,number,number][]=[[d.forward,0,-5,0],[d.back,0,5,0],[d.moveL,-5,0,0],[d.moveR,5,0,0],[d.turnL,0,0,-15],[d.turnR,0,0,15]]
 return <div className="space-buttons" onKeyDown={e=>{
  const i=keys.indexOf(e.key)
  if(i<0||e.altKey||e.metaKey||e.ctrlKey)return
  e.preventDefault()
  const [,x,y,a]=steps[i];move(x,y,a)
 }}>
 {steps.map(([label,x,y,a])=><button key={label} onClick={()=>move(x,y,a)}>{label}</button>)}
 <button onClick={reset}>{d.reset}</button>
 </div>
}
