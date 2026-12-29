// The studio sends the same controls to the same integrator as a live
// session. Nothing in this reel supplies the bird with an animated path.
import {Vector3,MathUtils} from 'three'
import {Flight,wrap} from './flight'
import {halfSpan} from './wingClearance'
import {setWeather,TrackingRig} from './flightLabAir'
import {makeRoomFlight} from './flightLabRooms'

export const labHz=60
export const labFrames=895
export const labDuration=labFrames/labHz
export const chapterMarks=[
 [0,'Ходьба','footprints','Шаг и перенос веса'],
 [136,'Прыжок','arrow-up-right','Отталкивание от настила'],
 [177,'Жёрдочка','bird','Хват и боковые шаги'],
 [281,'Взлёт','arrow-up','Толчок и первые взмахи'],
 [426,'Планирование','wind','Крылья под нагрузкой'],
 [486,'Вираж','rotate-ccw','Крен и фиксация головы'],
 [598,'Пикирование','arrow-down','Сложение крыла'],
 [658,'Выход','arrow-up-right','Нагрузка на маховые'],
 [706,'Торможение','hand','Раскрытие хвоста'],
 [758,'Посадка','target','Подлёт и захват опоры']
]
// A paused tap should show the requested pose, not the last millisecond
// of the previous movement. In motion, always rewind the entire episode.
export const chapterStills=[56,155,213,320,456,559,632,677,732,794]
export const airMarks=[
 [0,'Прямой полёт','wind','Горизонтальный полёт без взмахов'],
 [64,'Разгон','fast-forward','Набор скорости перед поворотом'],
 [165,'Глубокий вираж','rotate-ccw','Поворот вправо под нагрузкой'],
 [348,'Смена крена','rotate-ccw','Перекладка влево'],
 [444,'Пикирование','arrow-down','Разгон на снижении'],
 [565,'Вывод','arrow-up-right','Плавный выход на скорости'],
 [675,'Горка','arrow-up','Набор высоты'],
 [778,'Равновесие','feather','Переход к планированию']
]
export const airStills=[32,121,253,399,547,613,716,829]
export const liveMarks=[[0,'Свой полёт','bird','Движение под вашим управлением']]
export const programs=[['Движения','clapperboard'],['Пилотаж','wind'],['Управление','gamepad-2']]
export const marksFor=mode=>mode===2?liveMarks:mode===1?airMarks:chapterMarks
export const chapterEntry=(k,playing,mode=0)=>playing?marksFor(mode)[k]?.[0]??0:mode===1?airStills[k]??0:mode===2?0:chapterStills[k]??0
export const labChapter=(index,mode=0)=>{
 const marks=marksFor(mode)
 for(let i=marks.length-1;i>0;i--)if(index>=marks[i][0])return i
 return 0
}
const {sin,cos,hypot}=Math
const {smoothstep}=MathUtils
const offset=(p,yaw,x,y,z)=>new Vector3(p.x+x*cos(yaw)-z*sin(yaw),p.y+y,p.z-x*sin(yaw)-z*cos(yaw))
function support(p,yaw,radius){
 const start=offset(p,yaw,-.581,0,0),end=offset(p,yaw,.581,0,0)
 const delta=end.clone().sub(start),width=delta.length()
 const label='Жёрдочка'
 const line={start,end,delta,width,label,radius,data:[start,end,label]}
 return {p:p.clone(),yaw,radius,choice:{line,label,t:.5},at:-1}
}
const ease=(i,a,b)=>smoothstep(i,a,b)
function controls(i){
 const walk=i>=14&&i<109
 const across=i>=184&&i<208?1:i>=228&&i<256?-1:0
 const cruise=i>=286&&i<712
 const brake=i>=712&&i<759
 const up=i>=286&&i<400||i>=493&&i<536||i>=566&&i<581
 const down=i>=603&&i<657
 const turn=1.984*ease(i,489,594)
 const yaw=.376*ease(i,49,94)-.376*ease(i,97,135)+.426*ease(i,184,207)-.668*ease(i,227,264)+.242*ease(i,264,286)-turn
 const pitch=.047*sin(i*.058)+.216*ease(i,271,313)-.26*ease(i,367,421)+.128*ease(i,481,525)
  -1.032*ease(i,581,617)+1.426*ease(i,643,683)-.572*ease(i,691,766)+.09*ease(i,812,852)
 const keys={forward:walk||cruise?1:brake?-1:0,right:across,up:up?1:0,down:down?1:0,run:false,assist:0}
 return {keys,pitch,yaw}
}
function record(f,i,keys){
 const p=f.p.clone(),v=f.v.clone()
 const support=!!(f.seat&&!f.seat.cling||f.perched&&!f.perched.id)
 const drive={...f.drive,perch:support}
 const bits=(keys.forward===1?1:keys.forward<0?2:0)|(keys.right===1?4:keys.right===-1?8:0)|(keys.up?16:0)|(keys.down?32:0)|(f.dock?64:0)|
  (keys.turn<0?128:keys.turn>0?256:0)|(keys.incline<0?512:keys.incline>0?1024:0)|(keys.run?2048:0)
 return {i,p,v,speed:hypot(drive.groundSpeed,v.y),heading:f.heading,yaw:f.yaw,fly:f.fly,walk:f.walk,fast:f.fast,
  airSpeed:f.airSpeed,wind:{...f.wind},stall:f.stall,updraft:f.updraft,shear:f.shear,chop:f.chop,gustRoll:f.gustRoll,
  liftAim:f.liftAim,bend:f.bend,realTime:f.airTime,
  pitch:f.pitch+f.orbitPitch,lean:f.lean,glide:f.glide,land:f.land,drive,bits,dive:f.diveLoad,pullout:f.pullout,energy:f.energy,
  air:f.fly&&!f.dock,ground:f.ground,seat:support,shift:f.launching,strokes:f.strokes}
}
function step(f,i,keys,s,rig,previous,seconds=1/labHz){
 const n=Math.max(1,Math.ceil(seconds*120-1e-8)),dt=seconds/n
 let rise=0,run=0
 for(let sub=0;sub<n;sub++){
  f.stepPhysics(dt,keys,s)
  rise+=f.flapRise;run+=f.flapRun
 }
 f.shoulders(seconds)
 const frame=record(f,i,keys)
 frame.pushRise=rise
 frame.pushRun=run
 rig.sample(f,frame,previous,seconds)
 return frame
}
export function motionReel(b,mode=0,weather=0,strength=100){
 if(mode===1){
  const pilot=new Pilot(b,weather,strength)
  for(let i=0;i<labFrames;i++)pilot.step(null)
  return pilot.reel
 }
 const s={zone:2,open:true},world={boxes:[],limits:[-160,0,-160,160,52,160],terrain:()=>0,perches:[]}
 const events=[],frames=[],supports=[],peak={speed:0,climb:0,drop:0,roll:0}
 let i=0
 const f=new Flight(world,s,[0,0,0],b,[0,0],kind=>events.push({i,kind}))
 const rig=new TrackingRig(labHz)
 setWeather(f,s,weather,strength)
 const addPerch=(q,yaw)=>{
  const perch=support(q,yaw,b===2?.0137:b===1?.0187:.022)
  perch.at=i
  supports.push(perch)
  world.perches.push(perch.choice.line.data)
  return f.settle(q.toArray(),yaw,perch.choice)
 }
 for(;i<labFrames;i++){
  const {keys,yaw,pitch}=controls(i)
  f.yaw=wrap(yaw);f.pitch=pitch
  if(i===140)addPerch(offset(f.p,f.yaw,0,.303,.548),f.yaw)
  if(i===286)f.flap()
  if(i===763)addPerch(offset(f.p,f.yaw,0,-.243,2.638),f.yaw)
  const frame=step(f,i,keys,s,rig,frames.at(-1))
  frames.push(frame)
  peak.speed=Math.max(peak.speed,frame.speed)
  peak.climb=Math.max(peak.climb,f.v.y)
  peak.drop=Math.min(peak.drop,f.v.y)
  peak.roll=Math.max(peak.roll,Math.abs(f.lean))
 }
 return {frames,events,supports,peak,b,height:f.height,span:halfSpan[b]*2}
}

// In an empty volume, the pilot and the demonstration have exactly the
// street wing loading, gravity, inertia, bank authority and fatigue. The
// choreography supplies sight angles and key states only.
const along=(i,a,b)=>i>=a&&i<b
function automatic(f,i){
 const yaw=-3.624*ease(i,166,337)+1.82*ease(i,345,443)-.383*ease(i,776,889)
 const pitch=.047+.174*ease(i,59,103)-.143*ease(i,157,211)+.13*ease(i,278,339)
  -.267*ease(i,351,439)-1.153*ease(i,438,491)+2.214*ease(i,545,636)
  -.559*ease(i,651,744)-.379*ease(i,741,849)
 const turn=Math.sign(wrap(f.yaw-yaw)),incline=Math.sign(f.pitch-pitch)
 f.yaw=wrap(yaw);f.pitch=pitch
 return {forward:1,right:0,turn,incline,assist:0,run:false,
  up:+(along(i,68,122)||along(i,169,211)||along(i,254,286)||along(i,366,395)||along(i,672,716)),
  down:+along(i,456,565)}
}
export const pilotKeys=['KeyW','KeyS','KeyA','KeyD','Space','KeyX','KeyZ','ControlLeft','ControlRight','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowDown','ArrowUp']
function controlled(f,keys,seconds){
 const held=k=>+keys.has(k)
 const turn=held('ArrowRight')-held('ArrowLeft'),incline=held('ArrowDown')-held('ArrowUp')
 f.look(turn*1.99*seconds,incline*1.53*seconds)
 return {forward:held('KeyW')-held('KeyS'),right:held('KeyD')-held('KeyA'),turn,incline,assist:0,
  up:held('Space'),perch:held('KeyZ'),down:Math.max(held('KeyX'),held('ControlLeft'),held('ControlRight')),run:!!(held('ShiftLeft')||held('ShiftRight'))}
}
export class Pilot{
 constructor(b,weather=0,strength=100,room=0,other=false){
  const s=this.s={zone:1,open:true,ring:0,vanes:[],depart:0}
  const world={boxes:[],limits:[-50000,0,-50000,50000,5000,50000],terrain:()=>0,perches:[]}
  const events=[],frames=[],supports=[],peak={speed:0,climb:0,drop:0,roll:0}
  this.i=0;this.seconds=-1/labHz;this.latest=null
  this.rig=new TrackingRig(labHz)
  this.controls=new Set()
  if(room){
   const {f,s:session,def,low}=makeRoomFlight(b,room,other,weather,strength,kind=>events.push({i:this.i,kind}))
   this.low=low
   this.flight=f;this.s=session
   if(def.pole){
    const {h,r,z}=def.pole
    supports.push({...support(new Vector3(def.x,h,z),0,r),at:-60,span:def.pole.span})
   }
   this.reel={b,frames,events,supports,peak,height:f.height,span:halfSpan[b]*2,free:true,room}
   return
  }
  const f=this.flight=new Flight(world,s,[0,56,0],b,[0,.047],kind=>events.push({i:this.i,kind}))
  this.weather(weather,strength)
  f.thermals=[]
  f.v.set(0,-.331,-12.56);f.glide=.965;f.drive.landingTime=2
  this.reel={b,frames,events,supports,peak,height:f.height,span:halfSpan[b]*2,free:true}
 }
 weather(index,strength){setWeather(this.flight,this.s,index,strength)}
 prime(){
  if(!this.low)return this.step()
  // The very first low pass frame is the spawn pose. Keep its exact
  // clearance and velocity while shader compilation and rig warmup run.
  const f=this.flight
  f.shoulders(1/labHz)
  const initial=record(f,0,{})
  initial.pushRun=initial.pushRise=initial.time=initial.slot=0
  this.rig.sample(f,initial,null)
  this.i=1;this.seconds=0;this.latest=initial
  this.reel.frames.push(initial)
  return initial
 }
 step(pressed=this.controls,seconds=1/labHz,save=true){
  const f=this.flight,{frames,events,peak}=this.reel
  const keys=pressed===null?automatic(f,this.i):controlled(f,pressed,seconds)
  if(pressed!==null)keys.assist=this.assist||0
  const frame=step(f,this.i,keys,this.s,this.rig,this.latest,seconds)
  this.latest=frame
  frame.time=this.seconds+=seconds
  frame.slot=frame.i%labFrames
  if(save){
   this.i++
   frames.push(frame)
   if(frames.length>labFrames)frames.shift()
   while(events.length&&events[0].i<frames[0].i)events.shift()
  }
  peak.speed=Math.max(peak.speed,frame.speed)
  peak.climb=Math.max(peak.climb,f.v.y)
  peak.drop=Math.min(peak.drop,f.v.y)
  peak.roll=Math.max(peak.roll,Math.abs(f.lean))
  return frame
 }
}
