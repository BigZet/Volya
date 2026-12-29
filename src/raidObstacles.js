import {indexAirspace} from './airspace'
import {raidDock,routes,hoist,axleAt} from './raidRules'

const solid=(x,y,z,rx,rz,h)=>[x-rx,y,z-rz,x+rx,y+h,z+rz]
const dock=[
 solid(raidDock[0],0,raidDock[2]-.661,.312,.08,.19),
 solid(raidDock[0]+.447,0,raidDock[2]-.466,.046,.039,.391),
 solid(raidDock[0]+.447,.23,raidDock[2]-.466,.252,.047,.268),
 solid(raidDock[0]+.411,0,raidDock[2]+.051,.095,.073,.12)
]
const spools=routes.map(({posts})=>posts.map(([x,y,z,type])=>{
 if(type==='reel')return solid(x,0,z,.124,.124,y)
 if(type==='case')return solid(x,0,z,.225,.191,y)
 return null
}).filter(Boolean))
const lift=[
 solid(hoist[0],0,hoist[2],.203,.213,.87),
 solid(hoist[0],.84,hoist[2],.133,.041,.927),
 solid(hoist[0]-.064,.835,hoist[2]+.232,.274,.073,.072)
]
// Flight keeps a copy of the apartment collision mesh. Only splice in
// rectangles owned by this quest. Changing rooms, opening the balcony
// or removing a departing train must leave ordinary furniture intact.
export class SolidProps{
 constructor(){this.last='';this.boxes=new Set()}
 release(){
  if(!this.f)return
  const f=this.f
  for(const list of [f.boxes,f.cameraBoxes])if(list){
   for(let i=list.length-1;i>=0;i--)if(this.boxes.has(list[i]))list.splice(i,1)
   indexAirspace(list,1.55)
  }
  this.boxes.clear();this.last='';this.list=null;this.f=null
 }
 update(f,d,idle,visible=true){
  if(!f||f.zone)return
  const key=d?.phase||'base'
  const train=d?.ride||idle
  const stop=!!train&&(!d||key==='relay'||key==='manifest'||key==='lobby'||key==='result')
  const sp=key==='relay'?d.items.map(it=>it.mode==='post'?it.id:'').join(''):''
  const signature=key+sp+Number(visible)
  if(this.list===f.boxes&&this.last===signature)return
  this.release()
  this.last=signature;this.list=f.boxes;this.f=f
  if(!visible)return
  const extra=dock.slice()
  if(stop){
   const t=key==='result'?idle:train
   extra.push(solid(t.q[0],0,t.q[2],.214,.214,.164))
   if(key==='relay'||key==='manifest'){
    const [x,,z]=axleAt(t);extra.push(solid(x,0,z,.154,.122,.177))
   }
  }
  if(d&&!['lobby','result'].includes(key)){
   extra.push(...lift)
   if(key==='relay')for(let i=0;i<spools.length;i++)if(d.items[i]?.mode==='post')extra.push(...spools[i])
  }
  const p=f.p
  for(const q of extra){
   // A new stage may materialise near a bird already on the ground.
   if(p.x>q[0]-.071&&p.x<q[3]+.071&&p.z>q[2]-.071&&p.z<q[5]+.071&&p.y<q[4]&&p.y>q[1]-.12){
    if(q[4]-p.y<.195)p.y=q[4]+.001
    else continue
   }
   this.boxes.add(q)
  }
  for(const list of [f.boxes,f.cameraBoxes]){
   list.push(...this.boxes)
   indexAirspace(list,1.55)
  }
 }
}
