import * as T from 'three'
import {Bird} from './birds'
import {dispose,group} from './geo'
import {get,set} from './ui'
import {RaceLine,Replay,loadLine,saveLine} from './partyTrace.js'

function spectralMaterial(){
 const mat=new T.MeshMatcapMaterial({color:0x76ffeb,toneMapped:false,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:true})
 mat.forceSinglePass=true
 mat.userData.molt={value:0}
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=pow(1.-abs(dot(normal,viewDir)),1.64);
   float light=clamp(dot(normal,vec3(-.37,.78,.51))*.5+.5,0.,1.);
   outgoingLight=mix(vec3(.018,.14,.19),vec3(.107,.898,.76),light)+vec3(.67,1.,.93)*rim;
   diffuseColor.a*=.81+rim*.19;
   #include <opaque_fragment>`)
 }
 mat.customProgramCacheKey=()=> 'party-record-bird-1'
 return mat
}
class Wake{
 constructor(parent){
  this.last=0;this.valid=false
  const geometry=new T.BufferGeometry()
  let colors=[],count=16
  this.points=new Float32Array(count*2*3)
  for(let i=0;i<count;i++){
   let alpha=Math.max(0,1-i/(count-1))
   colors.push(.19,1,.85,alpha*.78,.19,1,.85,alpha*.78)
  }
  this.position=new T.BufferAttribute(this.points,3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',this.position)
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const indices=[]
  for(let i=0;i<count*2-2;i+=2)indices.push(i,i+2,i+1,i+1,i+2,i+3)
  geometry.setIndex(indices)
  this.obj=new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}))
  this.obj.material.forceSinglePass=true
  this.obj.frustumCulled=false;this.obj.visible=false;parent.add(this.obj)
 }
 hide(){this.valid=false;this.obj.visible=false}
 step(t,frame,s){
  const [,x,y,z,heading,,bank]=frame
  let xyz=this.points
  if(t-this.last>.22)this.valid=false
  const r=s*frame[13]*.39,cx=Math.cos(heading),cz=-Math.sin(heading)
  const a=y+.141-.086*frame[9]
  if(!this.valid){
   for(let i=0;i<xyz.length;i+=3){xyz[i]=x;xyz[i+1]=a;xyz[i+2]=z}
   this.valid=true;this.last=t
  }else if(t-this.last>.022){
   xyz.copyWithin(6,0,xyz.length-6);this.last=t
  }
  let px=x-Math.sin(heading)*.03,pz=z-Math.cos(heading)*.03
  xyz[0]=px+cx*r;xyz[1]=a+bank*r;xyz[2]=pz+cz*r
  xyz[3]=px-cx*r;xyz[4]=a-bank*r;xyz[5]=pz-cz*r
  this.obj.visible=true;this.position.needsUpdate=true
 }
}
const span=[.528,.341,.214,.391,.498,.232]
class Spectre{
 constructor(parent,b){
  this.b=b;this.assembly=group(parent)
  const pilot=this.pilot=new Bird(this.assembly,b,0)
  this.paint=spectralMaterial();this.original=[]
  pilot.obj.traverse(o=>{
   if(!o.isMesh)return
   this.original.push([o,o.material])
   o.castShadow=false;o.receiveShadow=false
   o.material=this.paint
  })
  this.wake=new Wake(this.assembly)
  this.assembly.visible=false
 }
 hide(){
  this.assembly.visible=false
  this.wake.hide()
 }
 frame(g,dt,l){
  const v=l.frame,f=g.flight
  const o=this.pilot.obj
  o.position.fromArray(v,1);o.rotation.y=v[4]
  const gap=f.p.distanceTo(o.position),dist=g.cam.position.distanceTo(o.position)
  if(gap<.53||dist<.51||dist>[10,63,34][f.zone]){
   this.hide();return
  }
  this.assembly.visible=true
  const flags=v[7],fly=!!(flags&1)
  this.paint.opacity=.69*T.MathUtils.smoothstep(Math.min(dist,gap),.51,1.37)
  this.pilot.update(g.t,dt,fly,!!(flags&2),!!(flags&4),v[5],v[6],v[8],v[9],l.pose)
  if(fly&&dist>1.24&&gap>.77)this.wake.step(g.t,v,span[this.b])
  else this.wake.hide()
 }
 destroy(){
  for(const [o,mat] of this.original)o.material=mat
  this.pilot.dispose();this.paint.dispose()
  dispose(this.assembly)
 }
}
export class RaceGhost{
 constructor(view){
  this.m=view.m
  this.course=view.course
  const {a,g,me}=this.m
  const line=this.run=new RaceLine(a,this.course,me.bird)
  this.show=a.members.length===1&&get('raceGhost',true)
  this.penalty=0;this.time=0;this.dead=false;this.written=false
  if(a.phase==='live'&&a.data.liveAt&&g.now()-a.data.liveAt>420)line.lost=true
  if(!line.lost)line.capture(0,g.flight)
  loadLine(line.key,this.course).then(last=>{
   if(this.dead||!last)return
   this.old=last;this.replay=new Replay(last)
   if(this.show)this.ensure()
  })
 }
 ensure(){
  if(this.replay&&!this.actor&&!this.dead)this.actor=new Spectre(this.m.group,this.old.bird)
 }
 toggle(){
  if(!this.replay)return
  this.show=!this.show
  if(this.m.a.members.length===1)set('raceGhost',this.show)
  if(this.show)this.ensure()
  else this.actor?.hide()
  this.m.hud.toast(this.show?'Призрак рекорда включён':'Призрак рекорда скрыт','ghost','#84ffdd',1100)
 }
 returned(ms){this.penalty+=ms}
 state(){
  const {a,me,g}=this.m
  if(!me||a.phase!=='live')return
  let n=me.score
  if(n>0&&n<=this.course.gates.length){
   const t=me.time||me.split+this.course.gates[n-1].pilot
   this.run.gate(n,t)
  }
  if(me.time&&!this.written){
   this.written=true
   const record=this.run.finish(g.flight,me.time)
   if(record){
    const before=this.old
    this.m.raceResult={sid:a.sid,gates:record.gates,previous:before?.gates}
    if(!before||record.time<before.time)saveLine(record)
   }
  }
 }
 frame(now,dt){
  const {a,g,me}=this.m
  if(!a.data.liveAt||a.phase!=='live'||me.time){this.actor?.hide();return}
  this.time=Math.round(now-a.data.liveAt+Math.max(me.penalty||0,this.penalty))
  if(this.time>0)this.run.capture(this.time,g.flight)
  if(!this.actor||!this.show)return
  if(!this.replay.at(this.time)){this.actor.hide();return}
  this.actor.frame(g,dt,this.replay)
 }
 split(){
  let i=this.run.gates.length-1
  if(!this.show||!this.old||i<0)return
  return this.run.gates[i]-this.old.gates[i]
 }
 destroy(){
  this.dead=true
  this.actor?.destroy()
 }
}
