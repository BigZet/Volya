import * as T from 'three'
import {V,PI,TAU,group,oval,mat,pack,rng} from './geo'
import {clamp} from './shared'
import {billTip} from './duetPose'
const {abs,sin,cos,max}=Math
const {damp,smoothstep}=T.MathUtils
const envelope=(t,a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d))
const pulse=(t,start,duration)=>sin(PI*clamp((t-start)/duration,0,1))**2
const fruit=id=>id==='flower'||id.startsWith('fruit')
const height=[.329,.254,.202,.293,.337,.248]
const bills=[V(0,.039,-.168),V(0,-42,-215),V(0,-66,-302),V(0,-67,-276),V(0,-16,-198),V(0,.022,-.129)]
const point=V(),dummy=new T.Object3D(),front=V(),rim=V()
// Bite point between both jaws, in world metres. Larger objects rest
// against the tip instead of disappearing into the lower mandible.
export function billPoint(actor,out=V(),radius=0,sphere=false){
 const head=actor.head
 head.localToWorld(out.copy(bills[actor.b]))
 if(radius>.009){
   front.set(0,-.214,-1).transformDirection(head.matrixWorld)
   out.addScaledVector(front,radius-.009)
   // A ball or a tin makes contact at the cutting edge. Retain the
   // deeper grip of the lower mandible on a seed or a small trinket.
   if(radius>.033){
     const u=smoothstep(radius,.033,.049)
     head.localToWorld(billTip(actor,rim))
     // A sphere rests lower under the long hook of the macaw. Flat
     // faces (dominoes and the sides of cans) stop at its upper edge.
     const hook=sphere&&actor.b===0
     front.set(0,hook?-.337:-.226,-1).transformDirection(head.matrixWorld)
     front.y=clamp(front.y,hook?-.476:-.384,.451)
     rim.addScaledVector(front.normalize(),radius-(hook?.00645:.0034))
     out.lerp(rim,u)
   }
 }
 return out
}

// Actions can arrive through a room event, an interaction in the
// apartment, or the actor preview. A held key must not restart one once
// the bird has interrupted it by walking away.
export function comfort(a,t,fly,walk,climb){
 const {rest,bathe}=a.actions
 const blocked=fly||climb>.042||!!a.duet
 if(Number.isFinite(bathe)&&a.lastWash!==bathe){
   a.lastWash=bathe
   if(!blocked&&t-bathe<3.8)careSignal(a,bathe,'bath')
 }
 if(Number.isFinite(rest)&&a.lastNap!==rest){
   a.lastNap=rest
   if(!blocked&&!a.care&&t-rest<6.4){
     const x=a.obj?.position?.x||0
     a.snooze={side:((Math.floor(x*8)+a.b)&1)?1:-1,start:rest,age:t-rest}
   }
 }
 const nap=a.snooze
 if(!nap)return
 nap.age=t-nap.start
 if(blocked||a.care||walk&&nap.age>.082||nap.age>6.4||Object.values(a.actions).some(stamp=>stamp>nap.start))a.snooze=null
}

export function careSignal(a,t,id){
 const bath=id==='bath'
 const drink=id==='water'||id==='spring'||id==='fountain'
 a.care={start:t,bath,drink,fruit:fruit(String(id||'')),side:a.b%2?1:-1}
 if(bath){
   a.care.moisture=1-smoothstep(t-(a.dry??-100),-18,0)
   a.dry=t+19.36
 }
}
const clear={lift:0,nod:0,tuck:0,turn:0,roll:0,body:0,bob:0,throat:0,water:0,shake:0,blink:0,dip:0,gape:0,wet:0}
export function activity(a,t,dt,fly,walk){
 const c=a.care
 const wet=1-smoothstep(t-(a.dry??-100),-18,0)
 if(!c){
   if(wet>0){a.drying??={...clear};a.drying.wet=wet;return a.drying}
   return clear
 }
 const age=t-c.start
 if(age>(c.bath?3.8:c.drink?2.36:2.55)){
   a.care=null
   if(a.prop)a.prop.root.visible=false
   if(a.splash)a.splash.mesh.visible=false
   return activity(a,t,dt,fly,walk)
 }
 if(fly||walk||a.duet||a.clamber?.weight>.05)c.interrupt=true
 const live=c.live=damp(c.live??1,c.interrupt?0:1,19,dt)
 const feeding=c.bath||c.drink?0:envelope(age,.286,.706,1.906,2.43)*live
 const sip=c.drink?live:0
 const splashing=c.bath?envelope(age,.162,.613,1.937,2.526)*live:0
 const swallow=pulse(age,.708,.824)*sip+pulse(age,1.944,.49)*Number(!c.drink&&!c.bath)*live
 const crack=feeding*(.5+.5*cos(age*22.2))
 const plunge=splashing*(pulse(age,.387,.528)+.83*pulse(age,1.278,.577))
 const rip=splashing*sin(age*12.01)
 const shake=c.bath?envelope(age,2.151,2.443,3.035,3.474)*live:0
 const wash=shake*sin(age*38.29)
 c.age=age
 c.wet=c.bath?max(c.moisture,wet*smoothstep(age,.156,.866)):wet
 c.shake=wash;c.plunge=plunge
 c.dip=sip*envelope(age,.325,.503,.601,.846)
 c.lift=a.b===2||a.b===5?0:feeding
 c.bite=feeding
 c.visible=Number(!c.bath&&!c.drink)*live*envelope(age,.151,.239,1.899,2.228)
 c.water=splashing
 c.throat=swallow
 c.blink=max(.934*shake,.652*splashing,.638*swallow,.983*plunge)
 c.nod=-.691*c.lift-.062*crack+.426*swallow+.082*rip-.213*splashing-.465*plunge
 c.nod-=a.b===2?.106*feeding:0
 c.roll=-.184*c.side*c.lift-.107*wash+.096*rip+.169*c.side*plunge
 c.turn=-.414*c.side*c.lift+.214*wash-.027*crack*c.side+.177*c.side*plunge
 c.tuck=.662*c.side*c.lift
 c.body=(a.b===0?.092:.038)*c.lift-.106*splashing+.041*rip-.244*plunge
 c.bob=-.057*splashing-.044*plunge-.018*c.lift+.014*swallow+.018*rip
 c.gape=.201*crack+.076*feeding+.112*swallow+.112*c.dip+.091*splashing
 return c
}
export function careMotions(a,c,m){
 m.stow+=c.tuck
 m.puff=max(m.puff,.585*c.water+.613*abs(c.shake)+.218*c.throat)
 m.shiver+=c.shake
 for(let i=0;i<2;i++){
   const k=i?1:-1,leg=m.legs[i],w=m.wings[i]
   if(k===c.side){
    leg.hold=c.lift
    leg.loadRadius=c.fruit?.0092:.0079
    leg.curl=max(leg.curl,.979*c.lift)
   }
   if(c.water){
     w.wash=c.water
     const scoop=.5+.5*sin(c.age*10.31+k*1.126)
     w.raise=max(w.raise,c.water*(.384+.267*scoop+.137*c.plunge))
     w.fan=max(w.fan,(.514+.236*scoop)*c.water)
     w.puff+=.44*c.water
   }
   w.shiver+=k*c.shake
 }
}
function snack(parent){
 const root=group(parent),shell=group(root),berry=group(root)
 const cream=mat(0xe4c194,.649),husk=mat(0x5d3d21,.649)
 oval(shell,0,0,0,.009,.0078,.015,husk,14)
 for(let k of [-1,1]){
  oval(shell,k*.0053,.0036,0,.0024,.0025,.0133,cream,12).rotation.y=-.131*k
  oval(shell,k*.004,-.0039,0,.0024,.0023,.0136,cream,12).rotation.y=-.162*k
 }
 oval(shell,0,.001,-.012,.0051,.004,.0064,cream,12)
 const pulp=mat(0xcf2b0b,.427),leaf=mat(0x649321,.427)
 oval(berry,0,0,0,.0114,.0106,.0119,pulp,16)
 oval(berry,0,.011,-.0033,.0033,.0021,.0081,leaf,10).rotation.y=.611
 pack(shell);pack(berry)
 return {root,shell,berry}
}
function water(a){
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,7,5),mat(0xa6edf9,.176,.09,{transparent:true,opacity:.681,depthWrite:false}),39)
 a.obj.add(drops);drops.frustumCulled=false;drops.renderOrder=6
 const seed=rng(1316),data=[]
 for(let i=0;i<drops.count;i++)data.push([TAU*seed(),seed(),seed(),seed()])
 return {mesh:drops,data}
}
function droplets(a,c,p){
 if(!a.splash&&!c.bath&&!c.drink)return
 const {mesh,data}=a.splash??(a.splash=water(a))
 const time=c.age
 mesh.visible=(c.bath||c.drink)&&c.live>.045&&time>.135
 if(!mesh.visible)return
 let n=0
 const h=height[a.b]
 for(const [angle,distance,start,radius] of data){
   const shakeAge=time-2.324-start*.536
   if(c.bath&&shakeAge>0){
     const u=shakeAge/(.31+.193*distance)
     if(u>=1)continue
     const rad=h*(.0063+.009*radius)*(1-u*.58)*c.live
     const reach=h*(.21+u*(.487+.601*distance))
     const speed=.646+1.548*radius
     dummy.position.set(sin(angle)*reach,h*(1-u)*(.387+u*speed),cos(angle)*reach+.113*h)
     dummy.rotation.set(1.11-u*2.7,angle,angle)
     dummy.scale.set(rad,rad*1.41,rad*.86)
     dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix)
     continue
   }
   if(c.rain)continue
   const duration=c.bath?.457+.277*distance:.31
   const age=c.bath?time-.217-start*.916:time-.468-start*.511
   if(age<=0)continue
   const u=(c.bath?age%duration:age)/duration
   if(u>=1||!c.bath&&start>.27||time-u*duration>2.067)continue
   const k=sin(u*PI),r=h*(.011+.012*radius)*(.33+.67*k)
   if(c.bath){
     const reach=h*(.162+u*(.435+.619*distance))
     dummy.position.set(sin(angle)*reach,h*(.061+(u-u*u)*(1.396+1.733*radius)),cos(angle)*reach)
   }else{
     dummy.position.copy(p)
     dummy.position.y-=h*(.036+1.17*u*u)
     dummy.position.x+=h*sin(angle)*u*.124
     if(dummy.position.y<0)continue
   }
   dummy.rotation.set(1.122+u*2.7,angle,angle)
   dummy.scale.set(r*.74,r*(.997+.328*radius),r*.738).multiplyScalar(c.live)
   dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix)
 }
 mesh.count=n;mesh.instanceMatrix.needsUpdate=true
}
// Contact targets use model-space metres in the scan and the subject's
// original profile units in the other species.
export function grasp(a,pad,target){
 const size=a.b===0?.614:a.profile.foot
 a.root.worldToLocal(target)
 const down=a.b===0?.016:.029
 pad.set(clamp(target.x,-.16*size,.16*size),clamp(target.y-down*size,.184*size,.542*size),clamp(target.z+.036*size,-.394*size,-.104*size))
}
// The seed stays between the mandibles as the bird lifts it. The foot
// target comes from the actual moving bill instead of a fixed world point.
export function present(a,c){
 if(!c||!a.care){
   const spray=a.pose?.weather?.drops
   if(spray?.live)droplets(a,spray,point)
   else if(a.splash)a.splash.mesh.visible=false
   return
 }
 billPoint(a,point)
 a.obj.worldToLocal(point)
 if(c.visible>.002){
  const prop=a.prop??(a.prop=snack(a.obj))
  prop.root.visible=true;prop.berry.visible=c.fruit;prop.shell.visible=!c.fruit
  prop.root.position.copy(point)
  prop.root.rotation.set(.496+.18*cos(c.age*22),1.197*c.side,.196*sin(c.age*12))
  prop.root.scale.setScalar(c.visible*(.693+height[a.b]*1.18)*(.98-.131*c.gape))
  if(c.lift>.001){
   a.obj.localToWorld(point)
   grasp(a,c.pad??=V(),point)
  }
 }else if(a.prop)a.prop.root.visible=false
 droplets(a,c,point)
}
