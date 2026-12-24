import * as T from 'three'
import {Bird} from './birds'
import {wear} from './attire'
import {paintBird} from './pigment'
import {group,box,mesh,mat,C,V,oval,ring,grid,flat,ao,glow,pack,cyl,rod,pipe,dispose,rng,canvasTex,plane,textured} from './geo'
import {gameColors} from './partyRules.js'
import {echoX,echoWidth,poses} from './partyEcho.js'
import {clamp} from './partyTracks.js'
import {tau} from './partyArena.js'

const red=0x751627,cream=0xfcdfa2,violet=0x31162a
const orange=0xffb74f
const durations=[.368,.77,1.04,2.1,2.36,4.3]
function proscenium(stage,size){
 const set=group(stage),foreground=group(stage),lights=group(stage)
 const seed=rng(8823),width=size*2+.84,veneer=textured('oak_veneer_01',0xb36c48,.54,.32)
 const gold=mat(0xd28c36,.324,.34),darkGold=mat(0x814a2b,.41,.46)
 const wood=mat(0x6e3624,.43,.03),lamp=flat(0xffeca6,{toneMapped:false})
 const cloth=textured('fabric_pattern_07',red,.93,.24)
 const wrinkled=textured('fabric_pattern_07',0x451424,.88,.19)
 cloth.side=wrinkled.side=T.DoubleSide
 const dark=mat(0x193e42,.83,0,{side:T.DoubleSide})
 const green=mat(0x11353b,.92,.01,{side:T.DoubleSide})
 const back=group(set,0,.19,-.722)
 // Velvet pleats, side swags and gilded rosettes.
 const step=width*.277
 for(let sign of [-1,1]){
  const wing=group(set,sign*size,-.214,-.277)
  const pleat=(u,v)=>{
   const angle=.76*Math.sin(v*3.67+.37)
   return [sign*(.78*u+.031*Math.sin(18*v)-(.46*Math.max(v-.52,0)**2)),1.66*v,.035*Math.sin(37*u+angle)+.026*Math.cos(71*u+angle)]
  }
  mesh(wing,grid(70,25,pleat),cloth)
  pipe(wing,Array.from({length:21},(_,k)=>pleat(.008,k/20)),.017,gold,25,7)
  for(let i=0;i<3;i++)pipe(wing,Array.from({length:21},(_,k)=>[sign*k/26,.758+.071*Math.sin(Math.PI*k/20+i*.39)+.029*i,.087]),.012,gold,25,7)
  for(let s=0;s<2;s++){
   const strip=(u,v)=>{
    const t=u*6*Math.PI
    return [sign*size*(1.12-u*.97),.73+.76*v+.095*s+.19*Math.cos(u*3.61),.247+.056*s+.018*Math.sin(t*1.89)]
   }
   mesh(wing,grid(62,17,strip),s===1?cloth:wrinkled)
   pipe(wing,Array.from({length:35},(_,k)=>strip(k/34,0)),.009,cream,39,6)
  }
  let x=sign*(size-.016)
  for(let k=0;k<5;k++){
   const y=-.113+k*.084
   rod(foreground,[x,y,-.208],[x,y+.053,-.209],.014,gold,9)
   oval(foreground,x,y-.01,-.196,.022,.022,.024,darkGold,11)
  }
 }
 const radius=size+.277
 // Art-deco rays on a recessed blue-green fan.
 for(let i=0;i<28;i++){
  const theta=(i-14)*Math.PI/28
  const panel=grid(2,9,(u,v)=>{
   const a=theta+Math.PI*u/28,r=.039+v*radius*2.16
   return [Math.sin(a)*r,Math.cos(a)*r-.441,.014*Math.sin(u*Math.PI)]
  })
  mesh(back,panel,i%2?dark:green)
  rod(back,[0,-.441,.018],[Math.sin(theta)*radius*2.13,Math.cos(theta)*radius*2.13-.441,.018],.00183,darkGold,4)
 }
 for(let s=0;s<4;s++){
  const r=radius*(.71+.056*s),y=-.381
  const arc=ring(back,0,y,.041,r,.0088,s===0?darkGold:gold,65,Math.PI)
  for(let i=0;s===1&&i<24;i++){
   const t=(i+.5)*Math.PI/24
   const x=Math.cos(t)*r,z=Math.sin(t)*r+y
   oval(back,x,z,.069,.016,.016,.016,lamp,9)
   if(i%2===0)glow(back,x,z,.076,.147,0xffae4f,.66)
  }
 }
 // The riser is built of separate lacquered boards. Gold inlay is set
 // just above the joints, so the thin lines never fight with the grain.
 for(let i=0;i<26;i++){
  let x=(i-12.5)*(width+.82)/26
  box(set,x,-.217,.102,(width+.82)/26-.001,.055,2.04,veneer)
 }
 for(let dir of [-1,1]){
  for(let k=0;k<4;k++)ring(set,0,-.188,0,(.18+.038*k)*size,.0014,k%2?gold:wood,56).rotation.x=Math.PI/2
  for(let j=-8;j<=8;j++)rod(set,[j*size/8,-.187,.262*dir],[j*size/8,-.187,.329*dir],.0017,knot(j)?cream:darkGold,4)
  function knot(x){return x%3===0}
 }
 box(set,0,-.276,.449,width+.77,.13,.225,wood,.028)
 rod(set,[-width*.62,-.223,.551],[width*.62,-.223,.551],.009,gold,8)
 for(let i=-11;i<=11;i++){
  let x=i*.107*size
  cyl(set,x,-.181,.418,.029,.024,darkGold,12)
  oval(set,x,-.171,.418,.021,.02,.021,lamp,9)
  if(i%2===1)glow(set,x,-.153,.418,.092,0xffb953,.63)
 }
 pack(set);pack(foreground)
 return stage
}
function rostrum(parent,count,index,color){
 let x=echoX(index,count)
 const pivot=group(parent,x,0,0),diam=echoWidth(count)
 const radius=diam*.421,base=group(pivot)
 const edge=mat(0xd99748,.284,.39),plate=textured('wood_table_001',0xfbd8a6,.53,.27)
 const screen=mat(color,.53,.08)
 cyl(base,0,-.111,0,radius*.89,.16,0x521c21,38,radius*.81)
 cyl(base,0,-.024,0,radius,.041,edge,44)
 cyl(base,0,-.008,0,radius*.91,.016,plate,44)
 for(let i=0;i<23;i++){
  const t=tau*i/23
  rod(base,[Math.sin(t)*radius*.845,-.16,Math.cos(t)*radius*.845],[Math.sin(t)*radius*.831,-.045,Math.cos(t)*radius*.831],.0054,edge,6)
 }
 for(let y of [-.046,-.17])ring(base,0,y,0,radius*.921,.012,edge,38).rotation.x=Math.PI/2
 const glowline=ring(pivot,0,-.021,0,radius,.008,flat(color),38)
 glowline.rotation.x=Math.PI/2
 const shadow=ao(base,0,0,0,.365,.212,.62)
 ao(pivot,0,-.188,0,radius*3.07,radius*2.53,.63)
 pack(base)
 return {pivot,glowline,base,x}
}
export class Theatre{
 constructor(m){
  this.m=m;this.g=m.g;this.players=[]
  const scene=this.scene=new T.Scene()
  scene.background=C(0x1c2530)
  scene.environment=m.g.world.scene.environment
  scene.environmentIntensity=.37
  const cam=this.cam=new T.PerspectiveCamera(29,1,.02,28)
  this.view={cam,scene}
  const base=new T.HemisphereLight(0xffeed5,0xf79d71,1.53)
  scene.add(base)
  function key(color,intensity,x,y,z){
   const light=new T.DirectionalLight(color,intensity)
   light.position.set(x,y,z);scene.add(light)
  }
  key(0xffefc9,2.06,-2,3,2);key(0xbcebf9,1.73,.33,1,-1);key(0xffb957,.71,3,.5,2)
  const backdrop=group(scene)
  const n=m.a.members.length
  this.size=echoWidth(n)*n*.5
  proscenium(backdrop,this.size+.195)
  for(let i=0;i<n;i++){
   const who=m.a.members[i],id=who.id,b=who.bird,p=m.g.players.get(id)
   const tint=gameColors[who.place%6],prop=rostrum(scene,n,i,tint)
   const bird=new Bird(scene,b,p?.skin||0)
   if(p){wear(bird,p.hat||0);paintBird(bird,p.art)}
   bird.obj.position.set(prop.x,0,0)
   const yaw=Math.PI+.29*(i<(n-1)/2?1:-1)
   bird.obj.rotation.y=yaw
   bird.obj.traverse(o=>o.castShadow=false)
   const mark=glow(prop.pivot,0,.125,-.244,.809,0xffb666,.09)
   this.players.push({...prop,tint,id,bird,mark,yaw,index:-1,at:0,length:1})
  }
 }
 pose(id,i,now){
  const p=this.players.find(x=>x.id===id)
  if(!p)return
  for(let [key]of poses)delete p.bird.actions?.[key]
  p.index=i;p.at=now;p.length=this.m.a.data.beat*.912
 }
 update(now,dt){
  const {m,g,cam}=this
  const ratio=g.width/g.height
  if(cam.aspect!==ratio){cam.aspect=ratio;cam.updateProjectionMatrix()}
  const h=Math.max(.861,(this.size*2+.28)/ratio),distance=h/(2*Math.tan(cam.fov*Math.PI/360))
  cam.position.set(.018*Math.sin(g.t*.376),.153+distance*.079,distance)
  cam.lookAt(0,.159,0);cam.updateMatrixWorld()
  for(let p of this.players){
   const {bird,index}=p,who=m.a.members.find(u=>u.id===p.id),inGame=who&&!who.left&&!who.offline
   bird.obj.visible=inGame
   if(!inGame)continue
   const t=clamp((now-p.at)/p.length),active=index>=0&&t<1,part=active?Math.sin(Math.PI*t):0
   const ease=t*t*(3-2*t)
   if(active&&bird.actions)bird.move(poses[index][0],g.t-durations[index]*t)
   if(!active&&index>=0){delete bird.actions?.[poses[index][0]];p.index=-1}
   const turn=active&&index===5?tau*ease:0
   p.base.rotation.y=turn
   bird.obj.rotation.y=p.yaw+turn
   const interest=.051*Math.sin(g.t*1.79+p.yaw)
   const pitch=active&&index===0?-.391*part:index===1?.23*part:interest
   bird.update(g.t,dt,false,false,false,pitch,0,0,0)
   p.glowline.material.color.set(active?poses[index][3]:p.tint)
   p.mark.material.color.set(active?poses[index][3]:p.tint)
   p.mark.material.opacity=.113+.74*part
  }
 }
 destroy(){
  for(let p of this.players)p.bird.dispose()
  this.players=[]
  this.scene.environment=null;dispose(this.scene)
 }
}
