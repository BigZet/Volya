import * as T from 'three'
import {ao,box,cyl,flat,group,mat,oval,pack,pipe,plane,ring,rod,V,PI,TAU,mesh} from './geo'
import {Bird} from './birds'
import {paintLabel} from './postalArt'
import {sightings,sightLine,sightBird,wrapAngle} from './reserveRules'
import {sfx} from './sound'
const {sin,cos}=Math
export function surveyCamera(w,i){
 const q=sightings[i],a=q.cam,h=a[1]-q.foot
 const g=group(w.live,a[0],q.foot,a[2])
 const enamel=mat(0x193339,.387,.574),brass=mat(0xd69d54,.371,.593)
 const shade=mat(0x101716,.562,.347),paint=mat(q.tone,.478,.341),panels=mat(0x765338,.722)
 const glass=mat(0x225478,.138,.492,{emissive:0x112d48,emissiveIntensity:.66})
 const barrel=group(g,0,h,0)
 const yaw=sightLine(i,0)
 g.rotation.y=yaw.yaw
 barrel.rotation.x=yaw.pitch
 for(let j=0;j<3;j++){
   const side=j*TAU/3
   const leg=group(g)
   leg.rotation.y=side
   const r=i===2?.297:.418
   for(let k of [-1,1]){
     rod(leg,[.016*k,h-.299,.081],[.013*k,.054,r],.0229,panels,8)
     rod(leg,[.018*k,h-.299,.079],[.017*k,h-.376,.109],.0268,brass,9)
   }
   rod(leg,[0,(h-.214)*.416,r*.635],[0,.019,r],.024,brass)
   box(leg,0,.026,r,.114,.046,.074,shade,.012)
   box(leg,0,.109,r-.033,.094,.067,.057,enamel,.011)
   ao(leg,0,.003,r,.31,.219,.586)
   rod(leg,[0,h-.511,0],[0,h-.609,r*.573],.01,enamel,8)
 }
 cyl(g,0,h-.301,0,.135,.074,enamel,20)
 cyl(g,0,h-.253,0,.108,.037,brass,25)
 cyl(g,0,h-.319,0,.033,.393,shade,17)
 cyl(g,0,h-.194,0,.07,.103,enamel,19)
 for(let k of [-1,1]){
   box(g,.144*k,h-.071,0,.031,.233,.087,brass,.013)
   rod(g,[.061*k,h-.191,0],[.146*k,h-.138,0],.044,enamel)
   rod(g,[.118*k,h,0],[.174*k,h,0],.039,enamel)
   rod(g,[.179*k,h,0],[.191*k,h,0],.025,brass)
 }
 box(barrel,0,0,0,.265,.254,.203,enamel,.022)
 for(const [z1,z2,r,m]of [[-.1,-.161,.107,shade],[-.164,-.199,.14,brass],[-.199,-.282,.125,enamel],[-.212,-.236,.131,paint],[-.277,-.289,.115,shade],[-.289,-.292,.099,glass],[.11,.176,.077,brass],[.173,.213,.085,shade],[.213,.215,.059,glass]]){
   rod(barrel,[0,0,z1],[0,0,z2],r,m,27)
 }
 for(let j=0;j<23;j++){
   const n=j*TAU/23
   box(barrel,.123*cos(n),.123*sin(n),-.257,.015,.014,.033,enamel)
 }
 for(let z of [-.05,.036]){
    cyl(barrel,-.072,.135,z,.036,.037,brass,18)
    cyl(barrel,-.072,.155,z,.022,.006,shade,18)
 }
 box(barrel,.065,.132,0,.076,.041,.134,shade,.012)
 cyl(barrel,.067,.155,-.019,.017,.023,paint,15)
 const tag=paintLabel('cameraPlate'+i,330,119,(c,W,H)=>{
   c.fillStyle='#f7d296';c.fillRect(0,0,W,H)
   c.font='bold 57px Georgia';c.fillStyle='#23231a';c.textAlign='center'
   c.fillText('Л У Ч — 0'+(i+1),W*.5,84)
   c.strokeStyle='#76512d';c.lineWidth=4;c.strokeRect(8,8,W-16,H-16)
 })
 plane(barrel,0,.095,.103,.177,.057,tag)
 pack(g)
 const lens=oval(barrel,0,0,-.293,.091,.091,.009,glass,24)
 const pulse=mat(q.tone,.36,.17,{emissive:q.tone,emissiveIntensity:.48})
 oval(barrel,0,-.103,.108,.017,.017,.016,pulse)
 // Labels and optical axis stay attached to the rotating camera body.
 w.hit(a[0],q.foot+h*.5,a[2],.228,h+.114,.226)
 return {g,barrel,pulse,yaw:yaw.yaw,angle:yaw.pitch,lens}
}
export function wildLookout(w,i){
 let camera=surveyCamera(w,i),o=sightings[i]
 let actor,mode=false,called=0,pose=null
 return {
   dispose(){actor?.dispose();actor=null},
   tick(g,r,t,dt,now,peering){
     let a=sightBird(i,r,now)
     camera.g.visible=!peering&&g.flight.p.distanceToSquared(camera.g.position)<46**2
     if(camera.g.visible)camera.pulse.emissiveIntensity=r.observed[i]===3?.26:1.72+sin(t*2.51)*.761
     const inRange=peering||g.flight.p.distanceToSquared(V(...a.p))<30**2
     if(!inRange){if(actor)actor.obj.visible=false;return}
     if(!actor){
       actor=new Bird(w.live,o.bird)
       actor.obj.rotation.y=a.yaw
       // A split ring on the tarsus, under the feathers.
       const ringAnchor=actor.feet?.[0]||actor.legs?.[0]?.userData?.claw
       if(ringAnchor){
          const scale=actor.feet?1:actor.profile.foot/.615
          const mount=group(ringAnchor);mount.scale.setScalar(scale)
          const y=actor.feet?-.094:.046
          const gold=mat(0xc77a27,.285,.632)
          for(let [dy,h,c] of [[0,.031,mat(o.tone,.41,.225)],[-.014,.004,gold],[.014,.004,gold]])cyl(mount,0,y+dy,0,.022,h,c,15)
       }
     }
     actor.obj.visible=true
     actor.obj.position.fromArray(a.p)
     actor.obj.rotation.y+=wrapAngle(a.yaw-actor.obj.rotation.y)*(1-Math.exp(-dt*12.3))
     if(r.call[i]&&r.call[i]!==called&&now>=r.call[i]){
       called=r.call[i]
       if(now-called<980){
         actor.move('wave',t);actor.move('call',t)
         sfx('call',o.bird,peering?.94:.42)
       }
     }
     const flying=a.fly,landing=a.flare||0
     if(flying!==mode&&peering)sfx(flying?'jump':'step',o.bird,.46)
     mode=flying
     const flight=flying?{phase:t*20.63,cruise:.772,perch:false}:{perch:true}
     actor.update(t,dt,flying,false,false,a.pitch||.025*sin(t),flying?.12*sin(3.12*t):0,0,landing,flight)
   }
 }
}
