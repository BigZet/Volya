import {Bone,MathUtils} from 'three'
const {abs,sin,PI}=Math
const {damp,clamp,smoothstep:ease}=MathUtils
const scale=[1,1.211,1.371,1.142,1.083]
const inBand=(x,a,b,c,d)=>ease(x,a,b)*(1-ease(x,c,d))

// Breast and shoulder travel independently on the two sides. Take only
// part of the trunk's existing influence; a finger, eyelid or feather
// already bound to another bone must keep its full weight.
export function breastWeights(geo,profile=null,feathers=false){
 const base=profile?7:17
 const h=profile?.foot||.614,offset=profile?.center||0
 const {position,skinWeight,skinIndex}=geo.attributes
 const total=position.count,each=feathers?12:1
 const w=skinWeight.array,ids=skinIndex.array
 for(let first=0;first<total;first+=each){
   const root=feathers?first+4:first
   const x=position.getX(root)/h,z=(position.getZ(root)-offset)/h
   const y=position.getY(root)/h+(profile?1:0)
   if(y<.134||y>.692||z>.204||abs(x)>.31)continue
   const side=x>0?1:0,mid=abs(x)<.053
   const shoulder=inBand(y,.257,.41,.536,.692)*ease(abs(x),.054,.165)*inBand(z,-.221,-.084,.093,.204)
   const chest=inBand(y,.137,.327,.479,.655)*(1-ease(z,-.109,.054))
   const squeeze=.924*chest*(1-.951*shoulder)
   const left=mid?1-ease(x,-.053,.053):1
   const firstWeight=squeeze*left
   const secondWeight=mid?squeeze*(1-left):.951*shoulder
   if(firstWeight+secondWeight<.0003)continue
   for(let j=first;j<first+each;j++){
     let trunk=-1,a=-1,b=-1
     for(let i=4*j;i<4*j+4;i++){
       if(ids[i]===0&&w[i]>.0001)trunk=i
       if(w[i]===0){if(a<0)a=i;else if(b<0)b=i}
     }
     if(trunk<0||a<0)continue
     const original=w[trunk]
     if(b<0&&secondWeight>firstWeight){b=a;a=-1}
     if(a>=0){
       ids[a]=mid?base:base+side
       w[a]=original*firstWeight
       w[trunk]-=w[a]
     }
     if(b>=0){
       ids[b]=mid?base+1:base+2+side
       w[b]=original*secondWeight
       w[trunk]-=w[b]
     }
   }
 }
}

export function chestRig(a,parent){
 const p=a.profile,h=p?.foot||.614
 const parts=[]
 for(let i=0;i<4;i++){
   const k=i%2?1:-1,scapula=i>=2
   const bone=new Bone()
   bone.name=(scapula?'Shoulder':'Breast')+(k<0?' L':' R')
   bone.position.set(k*h*(scapula?.152:.087),h*((scapula?.518:.351)-(p?1:0)),
                      (p?.center||0)-h*(scapula?.054:.117))
   bone.userData.rest=bone.position.clone()
   parent.add(bone);parts.push(bone)
 }
 a.chest={parts,h,energy:.17,breath:a.phase||0}
 return parts
}

// Small protraction on the power stroke and an upward roll as the
// wrist recovers. The shoulder cap and the aerodynamic arm socket use
// precisely the same displacement.
export function shoulderTravel(w,open){
 const c=w.stroke
 const s=ease(open,.093,.526)
 const force=w.flow?.force||0,recoil=w.flow?.recoil||0
 const traction=c.hingePull||0
 const load=clamp(s*(.668*c.down+.154*c.tension+.501*force+.109*recoil+.346*traction),0,1.397)
 const pull=s*(c.elevate-.244*recoil-.179*traction+.082*(c.wristRate||0))
 const travel=s*sin(c.upper)
 w.press=load;w.recover=pull
 w.socketY=.026*travel+.021*pull-.014*load
 w.socketZ=-.036*load+.019*pull+.02*s*c.recovery
}

export function chestPose(a,t,dt){
 const c=a.chest
 if(!c)return
 const p=a.pose,{m,r,load,air}=p,speed=scale[a.b]
 const work=air*clamp(r.flow.hold+.29*load.weight,0,1)
 const energy=clamp(work+.41*a.walking+.71*r.windup+.23*p.call,0,1.21)
 c.energy=damp(c.energy,energy,energy>c.energy?3.9:.73,dt)
 c.breath=(c.breath+dt*speed*(3.46+2.18*c.energy))%(PI*2)
 const breath=(.5+.5*sin(c.breath))*(.0069+.0084*c.energy)
 const draw=breath+.012*p.call+.022*m.puff+.01*m.nap
 // The contour feathers lie flatter against the keel in a fast pass.
 // Carry the narrowing in path coordinates. The humerus joint and the
 // bill stay rigid even when the bird flares above a perch.
 const trim=(p.streamline||0)*[.038,.036,.032,.037,.039][a.b]
 const theta=(p.attitude||0)*.64-p.tilt
 const rise=trim*Math.cos(theta),aft=trim*sin(theta)
 const h=c.h
 for(let i=0;i<2;i++){
   const k=i?1:-1,w=m.wings[i],active=w.open>.064
   const breast=c.parts[i],arm=c.parts[i+2]
   const compress=active?w.press:0,pull=active?w.recover:0
   const lean=clamp(k*(p.bank+.29*r.flow.rudder),-1,1)
   const delay=clamp(.17+.62*w.open,0,1)
   const tight=compress-.247*pull
   const pad=(.0165*compress+.0072*pull+.0054*lean*air+.61*draw)
   breast.position.copy(breast.userData.rest)
   breast.position.x+=k*h*pad
   breast.position.y+=h*(.013*tight-.005*pull-.377*breath+rise)
   breast.position.z-=h*(.023*tight+draw+.004*lean*delay-aft)
   breast.rotation.set(-.031*tight,k*.029*compress,-k*.038*tight,'YXZ')
   arm.position.copy(arm.userData.rest)
   arm.position.y+=h*((active?w.socketY:0)+breath*.284)
   arm.position.x+=h*k*(.0068*pull-.004*compress+.012*w.puff+.011*w.brush)
   arm.position.z+=h*(active?w.socketZ:0)
   arm.rotation.set(-.069*pull+.027*tight,k*.071*delay*lean,k*(pull*.124-.057*compress),'ZXY')
 }
}
