import {MathUtils} from 'three'
import {gustAt} from './airshed'
import {vortex} from './shared'
const {abs,min,max,sin,cos,hypot}=Math
const {damp,clamp,smoothstep:ease}=MathUtils
const still=Object.freeze({
 across:0,back:0,rise:0,speed:0,rain:0,wet:0,ripple:0,shake:0,guard:0,
 look:0,level:0,toss:0,shear:0,wave:0,ruffle:0,steady:0
})

// Sample once per actor, before pose evaluation. Both spectators and
// players see the same windsock, open sash, rain cover and thermal.
export function exposure(g,p){
 const local=g.id===p.id,f=g.flight,a=p.actor
 const s=g.s,zone=s?.zone
 if(!a||!s||!f)return
 if(!zone&&!s.window&&!a.weather){a.surround=null;return}
 const at=local?f.p:a.obj.position
 const heading=local?f.heading:a.obj.rotation.y
 const x=cos(heading),z=sin(heading)
 const q=a.surround??(a.surround={wind:{}})
 const now=g.now()
 const flow=gustAt(zone,at,now,s,q.wind)
 q.time=(now-(s.start||0))*.001
 q.across=(flow.x*x-flow.z*z)*.236
 q.back=(flow.x*z+flow.z*x)*.236
 q.speed=hypot(q.across,q.back)
 q.rain=zone?clamp(g.world?.rainAt?.(at)??g.world?.rain??0,0,1):0
 q.wake=local?f.wake?.strength||0:0
 q.rise=flow.y*.517
 if(zone){
   const currents=f.thermals||(zone===1?vortex:null)
   if(currents)for(const v of currents){
     const dx=at.x-v[0],dz=at.z-v[2],dy=v[1]-at.y
     const r=v[3]??3.26,h=v[4]??9.55
     if(abs(dx)>r||abs(dz)>r||dy>h+.45||dy< -h)continue
     const factor=ease(r-hypot(dx,dz),0,r*.52)*ease(dy,-h,-h+2.4)*(v[5]||1)
     q.rise+=factor
     q.across+=.312*(x*dz+z*dx)*factor/r
   }
 }
}

function shakeOff(a,q,t,dt,quiet,air,m){
 const isIdle=quiet&&air<.051&&m.nap<.15&&abs(m.stow)<.17
 const waiting=q.nextShake??(q.nextShake=t+3.1+a.phase*.449)
 if(q.wet>.373&&isIdle&&t>waiting&&a.still>.37&&m.itch<.03&&abs(m.unfold)<.02){
   q.start=t
   q.nextShake=t+9.727+a.phase*.839
 }
 if(!isIdle)q.start=-5
 const age=t-(q.start??-5)
 const live=age>=0&&age<1.175
 const arc=ease(age,0,.137)*(1-ease(age,.438,.68))
 const level=q.level=damp(q.level,live?arc:0,live?36:20,dt)
 const frequency=[35.6,42.3,47.1,37.9,36.8,29.3][a.b]
 const phase=age*frequency
 q.toss=level*sin(phase)
 q.shake=level*sin(phase-1.812)
 q.wet=max(0,q.wet-dt*level*.377)
 if(!live||a.detailTier>1){
   if(q.drops)q.drops.live=0
   return
 }
 const water=q.drops??(q.drops={bath:true,rain:true})
 water.live=clamp(.377+q.wet,0,1)
 water.age=2.203+age
}

// Loads oppose the wind across a perch. The head looks into a gust
// independently of the torso. Airborne, the two wrists are free to
// correct the roll while the tail and the crest trail behind.
export function weatherPose(a,t,dt,air,flight,m,quiet){
 const input=a.surround
 if(!input&&!a.weather&&!flight?.surf){
   for(const w of m.wings)w.cross=w.drag=w.updraft=0
   return still
 }
 const q=a.weather??(a.weather={across:0,back:0,rise:0,wet:0,level:0,look:0})
 const side=q.across=damp(q.across,input?.across||0,8.84,dt)
 const back=q.back=damp(q.back,input?.back||0,7.24,dt)
 const rising=q.rise=damp(q.rise,clamp(input?.rise||0,-.8,1.34),9.62,dt)
 const speed=q.speed=hypot(side,back)
 const rain=q.rain=input?.rain||0
 const wet=max(rain*.91,.721*(flight?.surf||0))
 q.wet=damp(q.wet,wet,wet>q.wet?(flight?.surf?2.16:.448):.076+.067*air,dt)
 shakeOff(a,q,t,dt,quiet,air,m)
 const time=input?.time??t
 const wave=q.wave=.773*sin(time*7.039+.316*a.phase)+.227*sin(time*14.175+a.phase)
 const buffeting=clamp(speed*.712+.518*max(0,rising)+.358*(input?.wake||0),0,1)
 const gust=ease(speed,.316,.817)
 const watch=gust*ease(sin(time*1.651+.673*a.phase),-.32,.49)
 const ready=quiet?watch*(1-m.nap)*(1-m.itch):0
 q.look=damp(q.look,ready*clamp(.367*side,-.41,.41),quiet?12.3:19.1,dt)
 const brace=1-clamp(m.cling.weight+Number(a.tricks.busy)+Number(!!a.duet),0,1)
 const exposed=brace*(1-.83*m.nap)
 const planted=(1-air)*exposed
 q.steady=planted*side
 q.ripple=buffeting*wave
 q.guard=max(.89*q.level,(.399*rain+.157*gust)*ease(sin(time*3.468+a.phase),.414,.971))
 q.ruffle=clamp(.157*max(0,-back)+.091*abs(side)+.237*max(0,rising)*air+.223*q.level,0,.43)
 q.shear=.081*q.steady+.027*air*side+.017*q.ripple*air
 m.rock+=q.shear+.062*q.shake
 m.transfer+=.341*q.steady
 m.translate-=.017*planted*back
 m.rise-=.016*planted*gust
 m.nod+=-.081*planted*rain+.023*q.toss-.042*air*rising
 m.tilt+=.147*q.toss-.063*q.steady+.022*q.ripple*planted
 m.puff+=.233*q.ruffle+.216*q.level
 m.shiver+=q.shake*.584
 for(let i=0;i<2;i++){
   const k=i?1:-1,w=m.wings[i]
   w.cross=side*k*air
   w.updraft=air*rising
   w.drag=back*air
   w.flutter+=q.ripple*1.306
   w.shiver+=k*(.693*q.shake+.046*q.ripple)
   w.puff+=.441*q.level+.139*planted*max(0,side*k)
 }
 return q
}
