import {localTo} from './airspace'
import {rise,relax} from './airSense'
import {clamp} from './shared'
const {abs,min,max,hypot,exp}=Math

// Detect the body corridor, not the camera's ray. A fast bird can look
// through a doorway while travelling towards a jamb. The feathers sense
// lateral clearance separately in wingClearance. Tiny rods are footholds.
const footX=[0,0,0],footV=[0,0,0],low=[0,0,0],high=[0,0,0]
function sight(f,dt){
 const p=f.p,v=f.v,limits=f.limits
 const speed=hypot(v.x,v.z),h=f.height
 const ahead=min(f.zone?.312:.298,(f.zone?3.48:1.415)/max(.2,speed))
 const rad=.057
 footX[0]=p.x;footX[1]=p.y;footX[2]=p.z
 footV[0]=v.x;footV[1]=v.y;footV[2]=v.z
 low[0]=low[2]=rad;high[0]=high[2]=rad
 low[1]=-.056*h;high[1]=.818*h
 let near=ahead,axis=-1,box=null
 for(let k=0;k<3;k++){
   const r=footV[k]
   if(abs(r)<.016||k===1&&r<0)continue
   const gap=(r>0?limits[k+3]-high[k]:limits[k]+low[k])-footX[k]
   const time=gap/r
   if(time<near&&time>-.016){axis=k;near=max(0,time)}
 }
 let roof=limits[4]-p.y-.86*h
 const boxes=localTo(f.boxes,p,speed*ahead+rad)
 for(const q of boxes){
   if(q[4]<=p.y+.008&&v.y>=0||f.rods.has(q))continue
   if(q[1]>p.y+.854*h-.001&&q[0]<p.x+.035&&q[3]>p.x-.035&&q[2]<p.z+.035&&q[5]>p.z-.035)roof=min(roof,q[1]-p.y-.86*h)
   let contact=-1,t0=-.006,t1=near
   for(let k=0;k<3;k++){
    const r=footV[k],l=q[k]-high[k]-footX[k],u=q[k+3]+low[k]-footX[k]
    if(abs(r)<.001){
     if(l>=0||u<=0){t1=-1;break}
    }else{
     let start=r>0?l/r:u/r,end=r>0?u/r:l/r
     if(start>t0){contact=k;t0=start}
     if(end<t1)t1=end
     if(t1<=t0)break
    }
   }
   if(t1<=t0||contact<0||t0>=near||contact===1&&v.y<0)continue
   near=max(0,t0);axis=contact;box=q
 }
 f.overhead=max(0,roof)
 const normal=axis<0?0:abs(footV[axis])
 const incoming=axis===1?v.y:speed
 const alignment=normal/max(.01,incoming)
 const speedGain=rise(normal,.134,f.caged?.836:f.zone?4.7:1.53)
 const timeWeight=1-rise(near,.029,ahead)
 const active=timeWeight*speedGain*rise(alignment,.09,.714)
 const response=axis===1?.71:1
 const intensity=active*response
 f.warnAxis=axis
 f.warnDepth=near
 f.obstacle=box
 f.cushion=relax(f.cushion||0,intensity,intensity>f.cushion?32:12,dt)
 return intensity
}

export function brakeForClearance(f,dt,input){
 if(!f.fly||f.dock||f.seat||f.surf){
   f.cushion=0;f.overhead=Infinity
   return
 }
 const power=sight(f,dt)
 const a=f.drive,v=f.v
 if(f.cushion>.012){
  const turn=f.warnAxis
  const headroom=turn===1
  // Feet come out and the tail fans before the wall. A glancing pass
  // costs only the speed normal to that wall; no fabricated yaw impulse.
  const brace=f.cushion*(headroom?.46:1)
  a.brake=max(a.brake,brace)
  f.flare=max(f.flare,brace*.768)
  a.reach=max(a.reach,brace*.61)
 }
 if(power<.002)return
 const key=f.warnAxis===0?'x':f.warnAxis===1?'y':'z'
 const contact=max(.005,f.warnDepth)
 const arrest=clamp(.895/(.053+contact),3.42,14.61)*(f.dash?.31:1)
 const before=abs(v[key])
 v[key]*=exp(-power*dt*arrest)
 if(key!=='y'&&f.obstacle&&f.dash<=0){
   const b=f.obstacle,up=b[4]-f.p.y
   const lift=!input.down&&input.forward>.1&&(input.up||f.pitch>.071)&&up>0&&up<f.height*1.35&&f.overhead>up+.097
   if(lift&&v.y>-.6){
    // Ride the last few centimetres over a lip by trading horizontal
    // energy for upward velocity, keeping the total below incoming.
    const give=max(0,before*before-v[key]*v[key])
    const vy=v.y
    v.y+=min(clamp((up+.034)*6.85-v.y,0,(f.zone?19:8.4)*dt),max(0,Math.sqrt(vy*vy+give*.53)-max(0,vy)))
   }
 }
}

export function strike(f,k,speed){
 if(!f.fly||k===1&&speed<0)return
 const trim=max(.72,f.cruise||2.18),hit=abs(speed)
 if(hit<trim*.193)return
 const amount=rise(hit/trim,.174,1.14)
 const a=f.drive
 const vertical=k===1
 // A deliberate wall push or a dive has enough residual momentum to
 // recoil. Soft touches leave velocity tangent to the surface alone.
 const recoil=amount*min(1.63,.19*hit)*(vertical?.51:1)
 const key=k===0?'x':vertical?'y':'z'
 f.v[key]=-Math.sign(speed)*recoil
 f.dash=0
 if(vertical)f.rise=0
 a.impact=max(a.impact,amount*(vertical?.5:.84))
 f.tuck*=.36
 if(!vertical){
   a.brake=max(a.brake,amount)
   f.flare=max(f.flare,amount*.521)
 }
 if(amount>.155&&!f.bumpWait){
   f.bumpWait=.594
   f.on('bump',amount)
 }
}
