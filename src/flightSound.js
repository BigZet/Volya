// The ear follows the rendered joint samples, including the interpolation
// delay of remote birds. A packet arrival is never an acoustic event.
import {localTo} from './airspace'
import {cast} from './flight'
import {planforms} from './airSense'

const {abs,min,max,hypot,sin,cos,sqrt,PI,exp,floor}=Math
const TAU=2*PI
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const rise=(x,l,h)=>{const u=clip((x-l)/(h-l));return u*u*(3-2*u)}
const ok=(x,otherwise=0)=>Number.isFinite(x)?x:otherwise
const fract=x=>x-floor(x)
const relax=(x,to,t,dt)=>to+(x-to)*exp(-dt/t)
const nominal=planforms.map(row=>row[0])
const size=[1.046,.796,.601,.906,.973,.89]
const pitch=[.932,1.103,1.229,1.002,.967,.931]
const otherCount=3
export const voiceLimit=14

// Foot contacts use the actual supporting segment. For a network bird
// recover its name from the nearby indexed rails only when a toe lands.
function railLabel(game,p){
 const rails=game.flight?.rails
 if(!rails?.length)return ''
 let best=.119*.119,name=''
 for(const s of localTo(rails,p,.12)){
  const {start:a,delta:d}=s
  if(!a||!d)continue
  const x=p.x-a.x,y=p.y-a.y,z=p.z-a.z
  const u=clip((x*d.x+y*d.y+z*d.z)/max(.00001,d.x*d.x+d.y*d.y+d.z*d.z))
  const b=(x-d.x*u)**2+(y-d.y*u)**2+(z-d.z*u)**2
  if(b<best){best=b;name=s.label||''}
 }
 return name
}
export function contactMaterial(game,p,d,own=false){
 const f=game.flight
 const seat=own?f?.seat:null
 const ceiling=d.invert>.4||seat?.ceiling||seat?.cling?.kind==='bars'
 if(ceiling)return 'steel'
 const branch=d.perch&&d.supportRadius>0
 if(d.perch||seat||d.climb>.3){
  const n=seat?.label||seat?.line?.label||railLabel(game,p)
  if(/плеч|крыльц.*ковр|ковр|диван|гамак|подуш|гнезд|гнёзд|банкетк|штор|тент|плед|мешок/i.test(n))return 'cloth'
  if(/прут|провод|карниз|цепь|фонар|перил|антенн|металл|реш[её]т|флюгер|кран|труб|вентилятор|трамва|автобус|машин|рельс|звонок|кабел/i.test(n))return 'steel'
  if(/камен|кирпич|гранит|мрамор|башн|фарфор|тарелк|плитк/i.test(n))return 'stone'
  if(/ветк|ветв|ж[ёе]рд|ствол|лоз|пальм|сосн|бер[её]з|дерев|сук\b/i.test(n))return 'branch'
  if(/скам|стол|шкаф|полк|доск|лодк|причал|балк[аи]|рам|палуб|мостк/i.test(n))return 'wood'
  if(branch)return 'branch'
 }
 const {x,y,z}=p,zone=game.s?.zone
 if(zone===0){
  // The walks use the same heights as the soft furnishings' hit boxes.
  if(y>.007&&y<.024)return 'cloth'
  if(y>.355&&y<1.01&&(abs(x+1.592)<.561&&abs(z-.218)<1.296||
    abs(x-9.78)<1.081&&abs(z+3.053)<1.329||
    abs(x-10.663)<1.19&&abs(z-.811)<.42))return 'cloth'
  if(abs(y-.97)<.031&&(x>4.56&&x<5.55&&z<-.38||x>2.24&&x<5.54&&z<-3.61))return 'stone'
  if(abs(x)<.959&&z>2.34&&z<3.96&&y>2.65)return 'steel'
  return 'wood'
 }
 if(zone===1)return d.rooftop&&y>2?'steel':'stone'
 const world=game.world
 if(zone===2&&world){
  if(Number.isFinite(world.waterLevel)&&y<=world.waterLevel+.075&&world.waterAt?.(x,z))return 'water'
  const floor=world.terrain?.(x,z)
  if(Number.isFinite(floor)&&abs(y-floor)>.042)return 'wood'
 }
 return 'soil'
}
export function remex(wing){
 // Vane angular velocity and spanwise curvature at the distal, middle
 // and inner primaries. A clipped wrist is quieter than the free one.
 const q=wing?.rig?.data
 if(!q||!wing.pivot?.visible)return 0
 let rate=0,flex=0
 for(let k=0;k<=6;k+=3){
  rate+=abs(ok(q[k]?.rate))
  flex+=abs(ok(q[k]?.curve))
 }
 return clip(.827*rate/25+.17*flex/1.26)
}
const pressure=(q,f)=>clip(ok(q.pressure,f*f),0,1.6)
const drag=(near,far,d)=>1-rise(d,near,far)
const crossed=(from,to,at)=>from<at&&to>=at||to<from&&(from<at||to>=at)
function seedFor(id){
 let s=311
 for(let i=0;i<id.length;i++)s=(Math.imul(s,37)^id.charCodeAt(i))>>>0
 return s
}

// One voice stores only the most recent pose and contact history.
// The three most audible neighbours share the same source budget.
export class FlightVoice{
 constructor(player,own){
  this.player=player
  this.actor=player.actor
  this.id=player.id;this.b=clip(player.bird|0,0,5)
  this.own=own
  this.ready=false
  this.lastStep=this.lastPull=this.lastRise=this.lastBrake=this.lastPass=-10
  this.salt=seedFor(String(player.id))
  this.plant=[0,0];this.noise=0;this.pan=0;this.radial=0
 }
 random(){
  this.salt=(Math.imul(this.salt,1664525)+1013904223)>>>0
  return this.salt/4294967296
 }
 listen(game,cam,dt,time){
  const p=this.player,a=p.actor,b=this.b,me=this.own,f=game.flight
  const u=this.d=(me?f.drive:p.onScreen||p.motion)||{}
  const flags=me?0:u.flags??p.flags??0
  this.fly=me?!!f.fly:!!(flags&1)
  this.walk=me?!!f.walk:!!(flags&2)
  this.q=me?f.p:a.obj.position
  const q=this.q,m=cam.matrixWorld.elements,ear=cam.position
  const x=q.x-ear.x,y=q.y+.138*size[b]-ear.y,z=q.z-ear.z
  const dist=hypot(x,y,z),range=max(.473,dist)
  const heading=me?ok(f.heading):ok(u.turn,ok(a.obj.rotation?.y))
  this.side=cos(heading)*m[0]-sin(heading)*m[2]
  this.prevPan=this.pan
  this.pan=me?0:.89*(x*m[0]+y*m[1]+z*m[2])/range
  const ratio=me?1:1/(1+.169*dist+.113*dist*dist)
  if(!me&&dist>.638&&dist<9.3&&f.boxes?.length&&f.limits&&(!this.checked||time>=this.checked)){
   const hit=cast(f.boxes,f.limits,ear,{x,y,z},1)
   this.behind=hit<1-.134/dist
   this.checked=time+.126+this.random()*.032
  }
  this.wall=me?0:relax(this.wall||0,+!!this.behind,.081,dt)
  this.level=me?1:ratio*(1-.683*this.wall)*drag(5,11,dist)*(1-.298*rise((x*m[8]+y*m[9]+z*m[10])/range,.04,.94))
  this.ranking=this.level*(this.fly?1.1:this.walk?.74:.117)
  const teleported=this.ready&&abs(this.dist-dist)>max(1.11,dt*47)
  if(teleported||this.ready&&time-this.last>.22)this.ready=false
  const radial=this.ready?(dist-this.dist)/max(.004,dt):0
  this.radial=me?0:relax(this.radial,clip(radial,-32,32),.041,dt)
  this.pitch=clip(339/(339+this.radial),.915,1.093)
  this.dist=dist;this.last=time
  if(me)this.speed=ok(f.airSpeed,hypot(f.v?.x||0,f.v?.y||0,f.v?.z||0))
  else{
   // The wire sends ground speed, but a friend gliding into the
   // wind is louder than a friend moving with it. Recover the course
   // from consecutive displayed positions, never packet timestamps.
   const dx=q.x-this.x,dz=q.z-this.z
   const travel=this.ready?hypot(dx,dz):0
   const g=ok(u.groundSpeed),c=cos(heading),s=sin(heading)
   const along=travel>.0005?g*(-s*dx-c*dz)/travel:g
   const across=travel>.0005?g*(c*dx-s*dz)/travel:0
   this.speed=hypot(along+ok(u.windHead),across-ok(u.windCross),ok(u.verticalSpeed)-ok(u.upflow))
   this.x=q.x;this.z=q.z
  }
  const left=a.vaneMotion?.[0]??remex(a.wings?.[0]),right=a.vaneMotion?.[1]??remex(a.wings?.[1])
  const mw=a.pose?.m?.wings
  const open=ok(a.open,this.fly?1:0)
  const l=ok(mw?.[0]?.open,open)*ok(u.leftRoom,1)
  const r=ok(mw?.[1]?.open,open)*ok(u.rightRoom,1)
  this.flex=.5*(left+right)
  this.spread=clip(.5*(l+r))
  this.asym=clip(.62*(r-l)+.39*(right-left),-1,1)
  // Drag below zero is the working stroke, not silence. Both thrust
  // and braking excite the outer vanes. Only an exposed wing can hiss.
  const dl=clip(ok(u.leftDrag),-1,1)*l,dr=clip(ok(u.rightDrag),-1,1)*r
  const ll=clip(ok(u.leftLoad),0,2.2)*l,lr=clip(ok(u.rightLoad),0,2.2)*r
  const sl=clip(ok(u.leftLag),-.21,.21)*l,sr=clip(ok(u.rightLag),-.21,.21)*r
  const dragDiff=.63*(abs(dr)-abs(dl))+.119*(dr-dl)
  this.balance=clip(.537*(lr-ll)+dragDiff,-1,1)
  this.leading=clip(4.12*(sr-sl),-1,1)
  this.advanced=.5*(sr+sl)
  this.edge=clip(.307*max(0,.5*(lr+ll)-.91)+.361*(abs(dr)+abs(dl))+.153*abs(this.balance))
  this.brush=clip(.34*(dr+dl),-.57,.57)
  const air=clip(this.speed/(game.s.zone===1?12:game.s.zone===2?8:3))
  this.pressure=pressure(u,air)
  this.load=clip(ok(u.load,1),0,3)
  this.rate=clip(ok(u.rate),0,48)
  this.hz=this.rate/TAU
  this.phase=fract(ok(a.clock,ok(u.phase))/TAU)
  this.force=clip(ok(u.power,this.rate>0?.94:0),0,1.3)
  this.stroke=clip(ok(u.strokeForce),0,1.55)
  this.brake=clip(ok(a.pose?.r?.arrival,u.landing||0))
  this.metal=b===5
  return this
 }
 advance(game,dt,time,sound){
  const u=this.d,a=this.actor,f=this.fly
  const p=this.phase,c=this.ready,was=this.wasAir
  const started=c&&f&&!was,landed=c&&!f&&was
  const hop=ok(u.hopTime,-1)>=0
  const preparing=!f&&u.launch>.18&&!hop
  const allow=sound&&this.level>.017
  const silence=!!game.dialog||this.own&&game.mount
  const local=allow&&!(silence&&this.own)
  const b=this.b,spread=this.spread
  if(!c||!local||f||u.climb>.15||u.invert>.16||u.launch>.04||hop){
   this.plant[0]=this.plant[1]=0
  }else if(!landed&&time-this.lastLand>.117){
   const gait=a.footCycle,m=a.pose?.m,bound=ok(m?.bounding)
   const stepping=this.walk||gait?.active||gait?.returning
   const legs=m?.legs
   if(stepping&&legs){
    let contact=0,loaded=0
    for(let i=0;i<2;i++){
     const leg=legs[i]
     if(!leg)continue
     const lift=ok(leg.lift)
     if(lift>.092)this.plant[i]=max(this.plant[i],lift)
     if((lift<.033||leg.pinned)&&this.plant[i]){
      loaded=max(loaded,this.plant[i])
      contact+=i?1:-1;this.plant[i]=0
     }
    }
    const minStep=bound>.43?.086:.058
    if(loaded&&time-this.lastStep>minStep){
     this.lastStep=time
     const pace=rise(ok(u.groundSpeed),.075,1.98)
     const force=(.364+.178*pace+.164*bound)*(.62+.38*loaded)*(gait?.returning?.74:1)
     const material=contactMaterial(game,this.q,u,this.own)
     sound.play(this,'foot',force,1+pace*.081,(1-bound)*contact*.127,0,material)
    }
   }else this.plant[0]=this.plant[1]=0
  }
  if(local&&c){
   if(preparing&&!this.preparing){
    this.launchSurface=contactMaterial(game,this.q,u,this.own)
    sound.play(this,'open',.196+.18*spread,1,0)
   }
   if(started){
    const kick=max(ok(u.push),ok(u.launch),rise(ok(u.verticalSpeed),.17,3.8))
    if(!hop&&kick>.17){
     const surface=this.launchSurface||contactMaterial(game,this.q,u,this.own)
     sound.play(this,'push',.263+.393*kick+.073*min(2,this.load),.97+.16*kick,0,0,surface)
    }
   }
   if(landed){
    const material=contactMaterial(game,this.q,u,this.own)
    const impact=clip(max(ok(u.impact),.814*rise(-this.sink,.29,game.s.zone?6.4:2.6)))
    this.lastLand=time
    this.launchSurface=null
    if(material!=='water'&&!u.climb&&!u.invert){
     sound.play(this,'land',.476+.708*impact,1.087-.199*impact,0,0,material)
     if(this.lastSpan>.32&&!hop)sound.play(this,'fold',.277+.317*impact+.129*this.flex,1-.084*impact,0)
    }
   }
   if(f){
    const fast=clip(this.hz*nominal[b],.67,1.45)
    const strokePitch=clip((.773+.227*fast)*sqrt(nominal[0]/nominal[b])*(1+.063*this.edge-.043*this.brush),.84,1.434)
    const last=started||this.lastRate<1?0:this.lastPhase
    const forward=fract(p-last)
    const sensible=started&&p>.112&&p<.49||
       forward>.001&&forward<min(.757,.15+dt*max(this.lastRate,this.rate)/TAU*1.76)
    const stroke=this.rate>1&&sensible&&spread>.137&&this.brake<.631&&!hop
    // At 1x the pressure transient begins at the catch, just before
    // take-off. Keep its peak at .41, also on the slow motion bench.
    const scale=clip(ok(game.timeScale,1),.125,1)
    const catchAt=.411-.217*scale,releaseAt=.773-.083*scale
    if(stroke&&crossed(last,p,catchAt)&&time-this.lastPull>.112){
     this.lastPull=time
     const snap=(.294+.584*this.force+.157*this.load+.163*this.flex+.191*this.stroke)*(.32+.68*spread)*(1+.12*this.edge)
     const delay=clip((fract(p-catchAt)+this.advanced/TAU)/(this.hz*scale),0,.052)
     sound.play(this,'pull',snap,strokePitch,.346*this.asym+.329*this.balance+.196*this.leading,delay)
    }
    if(stroke&&crossed(last,p,releaseAt)&&time-this.lastRise>.114&&time-this.lastPull>.048){
     this.lastRise=time
     const rustle=(.177+.142*this.force+.221*this.flex)*(.32+.68*spread)*(1+.151*this.edge)
     const delay=clip((fract(p-releaseAt)+this.advanced/TAU)/(this.hz*scale),0,.035)
     sound.play(this,this.metal?'ratchet':'return',rustle,strokePitch,-.237*this.asym+.256*this.balance+.174*this.leading,delay)
    }
    const close=ok(u.landingTime,2)
    if(close<=.091*scale&&this.approach>.091*scale&&spread>.34&&time-this.lastBrake>.37&&!u.surf){
     this.lastBrake=time
     sound.play(this,'flare',.281+.194*this.load+.196*this.flex+.132*this.edge,.978+.057*this.brush,.127*this.asym+.287*this.balance)
    }
    if(!this.own&&this.dist<1.78&&this.speed>3.64&&this.radial<-2.2&&time-this.lastPass>1.28){
     this.lastPass=time
     sound.play(this,'pass',.43+.58*rise(this.speed,3.64,13),.816+.317*rise(this.speed,2.1,14),0)
    }
   }
  }
  if(!c)this.lastLand=-10
  this.lastSpan=spread;this.wasAir=f;this.sink=ok(u.verticalSpeed);this.preparing=preparing
  this.lastPhase=p;this.lastRate=this.rate;this.approach=f?ok(u.landingTime,2):2;this.ready=true
 }
}

// Source atlas measured from the shipped field recordings. The first
// number of each clip is a transient, not the beginning of a sample.
// Isolate one sweep or toe per trigger and keep its attack at a known
// offset. That lets large and small parrots share the same recordings.
const cuts={
 // asset, transient (s), lead, length, level, turbulent component
 pull:['wings',[3.196,3.355,3.525,3.866],.061,.177,.0146,.448],
 brush:['wings',[.526,1.832,2.056,3.025],.035,.119,.0077,.156],
 flare:['wings',[.705,3.721],.056,.203,.0139,.72],
 toe:['foley',[4.119,4.384,4.706,5.031,5.341,5.675],.012,.094,.0091,0],
 heavy:['foley',[.096,.396,.693],.014,.14,.0124,0],
 metal:['foley',[10.32,10.668],.023,.107,.0087,0],
 pass:['slip',[.728,2.41,7.88],.073,.251,.017,.879]
}
// Soft surfaces absorb the treble of a touch and leave a brief rustle.
const surfaces={
 wood:[.925,.97,4190],branch:[.726,.893,2470],stone:[1.05,1.168,7190],
 cloth:[.455,.89,1190],soil:[.577,.762,2150],steel:[.911,1.263,8490],water:[.182,1.05,1130]
}
function voiceName(kind,mat){
 if(kind==='pull'||kind==='flare'||kind==='pass')return kind
 if(kind==='ratchet'||mat==='steel')return 'metal'
 if(mat==='cloth'||mat==='soil')return 'brush'
 if(kind==='land')return 'heavy'
 if(kind==='foot'||kind==='push')return 'toe'
 return 'brush'
}
function take(ac,samples,name,index){
 const [asset,centres,pre,seconds,level,air]=cuts[name]
 const file=samples[asset],stream=samples.slip
 if(!file)return
 const hz=file.sampleRate,frames=Math.round(hz*seconds)
 const start=Math.round((centres[index]-pre)*hz)
 const output=ac.createBuffer(air?2:1,frames,hz)
 let energy=0
 for(let c=0;c<output.numberOfChannels;c++){
  const out=output.getChannelData(c)
  const src=file.getChannelData(c%file.numberOfChannels)
  const wash=stream?.getChannelData(c%stream.numberOfChannels)
  const offset=Math.round((.487+index*1.468+c*.391)*hz)
  // Two independent paths around the vane. The pressure pulse has a
  // broad waist, the hiss peaks as the feather slots begin to reopen.
  let low=0,mid=0,sheen=0
  const sweep=name==='pull'||name==='brush'
  const down=name==='pull'
  const spacing=floor(hz*(.0181+.0071*c+.0023*index))
  const hem=floor(hz*([.492,.58,2.911,2.95][index%4]+c*.013))
  const lowK=min(.96,(sweep?1320:1094)/hz),midK=min(.973,(sweep?17086:15480)/hz)
  const trimK=min(.96,2325/hz)
  for(let i=0;i<frames;i++){
   const t=i/hz,x=src[start+i]||0
   const dry=rise(t,0,min(.009,pre*.54))*drag(.541*seconds,seconds,t)
   let signal=x*dry
   if(sweep){
    // Let adjacent vanes overlap in time. Keep the pressure cycle
    // broader than the very sharp transients in the raw wing foley.
    const y=.6*x+.37*(src[start+i-spacing]||0)+.24*(src[start+i+spacing]||0)
    // Let the softer friction of the outer feathers linger behind
    // the pressure pop. Both textures come from the same wing take.
    const trim=src[hem+floor(i*(down?.878:.93))]||0
    sheen+=trimK*(trim-sheen)
    const silk=(down?2.36:1.9)*.003*Math.tanh((trim-sheen)/.003)
    signal=.0111*Math.tanh(y/.012)*dry+silk*rise(t,0,.053)*drag(pre,seconds,t)
   }
   if(air&&wash){
    const value=wash[(i+offset)%wash.length]
    low+=lowK*(value-low);mid+=midK*(value-mid)
    const attack=rise(t,0,pre*1.156)*drag(pre,seconds,t)
    signal+=air*(mid-(name==='pass'?.732:sweep?.95:.914)*low)*attack
   }
   energy+=signal*signal
   out[i]=signal
  }
 }
 const gain=clip(level/sqrt(max(1e-10,energy/(frames*output.numberOfChannels))),.167,5.68)
 for(let c=0;c<output.numberOfChannels;c++){
  const out=output.getChannelData(c)
  for(let i=0;i<frames;i++)out[i]=.119*Math.tanh(gain*out[i]/.119)
 }
 return output
}
// Overlap the last part of the breeze with its opening so a sustained
// glide has no loop seam, even when the airspeed changes pitch.
function makeWind(ac,src){
 const cross=min(Math.round(.218*src.sampleRate),floor(src.length/4))
 const n=src.length-cross
 const buf=ac.createBuffer(src.numberOfChannels,n,src.sampleRate)
 for(let k=0;k<src.numberOfChannels;k++){
  const a=src.getChannelData(k),b=buf.getChannelData(k)
  b.set(a.subarray(cross))
  for(let i=0;i<cross;i++){
   const angle=rise(i,0,cross)*PI*.5
   b[n-cross+i]=b[n-cross+i]*cos(angle)+a[i]*sin(angle)
  }
 }
 if(src.numberOfChannels===2){
  // Keep the stereo field of a still breeze narrow. Most of the
  // panning comes from the actual local flow and the player's camera.
  const l=buf.getChannelData(0),r=buf.getChannelData(1)
  for(let i=0;i<n;i++){
   const a=l[i],b=r[i]
   l[i]=a*.713+b*.314
   r[i]=a*.291+b*.781
  }
 }
 return buf
}
// A stream striking a spread wing has a higher, irregular edge. Build
// a seamless mono layer out of the air and splayed-feather recordings.
// The two wings use different offsets, rates and source positions.
function* makeRush(ac,samples){
 const src=samples.slip,rate=src.sampleRate
 const n=Math.floor(rate*3.556),buf=ac.createBuffer(1,n,rate),out=buf.getChannelData(0)
 const air=src.getChannelData(0),foley=samples.wings?.getChannelData(0)
 const lowK=1-exp(-TAU*462/rate),midK=1-exp(-TAU*3170/rate)
 let slow=0,fast=0
 const cross=floor(.241*rate)
 for(let i=0;i<n+cross;i++){
  const x=air[(i+floor(3.606*rate))%air.length]
  slow+=lowK*(x-slow);fast+=midK*(x-fast)
  const y=fast-slow
  if(i>=n){
   const k=i-n,q=rise(k,0,cross)*PI*.5
   out[k]=y*cos(q)+out[k]*sin(q)
  }else out[i]=y
  if((i&16383)===16383)yield
 }
 if(foley){
  const hints=[.526,1.832,2.056,3.025,3.196,3.355,3.525,3.866]
  const len=floor(.149*rate)
  for(let j=0;j<57;j++){
   const offset=floor((j+.338*sin(j*1.72))*n/57),pace=.734+.229*cos(j*2.013)
   const start=floor((hints[(j*5+floor(j/7))%hints.length]-.058)*rate)
   slow=fast=0
   for(let i=0;i<len;i++){
    const x=foley[start+floor(i*pace)]||0
    slow+=2*lowK*(x-slow);fast+=midK*(x-fast)
    const env=rise(i,0,len*.269)*drag(len*.67,len,i)
    out[(i+offset)%n]+=.00221*env*Math.tanh((fast-slow)/.0054)
   }
   if(j%3===2)yield
  }
 }
 let power=0
 for(let i=0;i<n;i++)power+=out[i]*out[i]
 const gain=.0116/sqrt(max(1e-8,power/n))
 for(let i=0;i<n;i++){
  out[i]=.094*Math.tanh(gain*out[i]/.094)
  if((i&16383)===16383)yield
 }
 return buf
}
function chain(ac,buffer,to,pan=0){
 const node=ac.createBufferSource(),gain=ac.createGain()
 node.buffer=buffer
 const filter=ac.createBiquadFilter?.(),spatial=ac.createStereoPanner?.()
 if(filter){
  filter.type='lowpass';filter.Q.value=.616
  node.connect(filter).connect(gain)
 }else node.connect(gain)
 if(spatial){spatial.pan.value=clip(pan,-.966,.966);gain.connect(spatial).connect(to)}
 else gain.connect(to)
 node.onended=()=>{node.disconnect();gain.disconnect();filter?.disconnect();spatial?.disconnect()}
 return {node,gain,filter,spatial}
}
const set=(q,v,t,duration)=>q?.setTargetAtTime(v,t,duration)
const stop=(ch,t)=>{
 set(ch.gain.gain,0,t,.016)
 ch.node.stop(t+.104)
}
class WindTrack{
 constructor(index){this.index=index}
 apply(m,time,value,pan,rate,cutoff){
  const ac=m.ac
  if(!this.audio){
   if(value<.009||!m.samples.slip)return
   const buffer=this.index>=3?m.rush:(m.air??=makeWind(ac,m.samples.slip))
   if(!buffer)return
   const {node,gain,filter}=this.audio=chain(ac,buffer,m.bus,pan)
   gain.gain.value=0
   node.loop=true;node.playbackRate.value=rate
   if(filter)filter.frequency.value=cutoff
   node.start(time,((time+.37+3.611*this.index)%buffer.duration))
   this.last=0;this.next=-1
  }
  if(value>.007)this.last=time
  else if(time-this.last>.89){this.stop(time);return}
  if(time<this.next)return
  const near=this.index===0||this.index>=3
  this.next=time+(near?.009:.026)
  const {node,gain,filter,spatial}=this.audio
  set(gain.gain,value,time,near?(value>gain.gain.value?.013:.043):.055)
  set(spatial?.pan,clip(pan,-.93,.93),time,near?.047:.039)
  set(node.playbackRate,rate,time,near?.056:.063)
  set(filter?.frequency,cutoff,time,near?.033:.07)
 }
 stop(time){
  if(this.audio)stop(this.audio,time)
  this.audio=null;this.voice=null
 }
}
// Convert the true air mass (not the bird's velocity) into what strikes
// its beak and each wing. Positive crosswind carries us RIGHT, so it
// sounds from the LEFT. In a front camera the sound changes sides too.
export function airMix(f,cam,target={}){
 const a=cam.matrixWorld.elements,d=f.drive||{},w=f.wind||{}
 const h=ok(f.heading),c=cos(h),s=sin(h)
 const head=ok(d.windHead,ok(w.x)*s+ok(w.z)*c)
 const cross=ok(d.windCross,ok(w.x)*c-ok(w.z)*s)
 const up=ok(d.upflow,ok(w.y)+(f.updraft?1.38:0))
 const right=a[0]*c-a[2]*s,front=-a[0]*s-a[2]*c
 const side=(head*front-cross*right-up*a[1])/max(.111,hypot(head,cross,up))
 target.head=head;target.cross=cross;target.up=up
 target.face=Math.tanh(.652*head)
 target.flank=Math.tanh(.716*abs(cross))
 target.lift=Math.tanh(.864*max(0,up-.035))
 target.pan=clip(side,-1,1)
 return target
}
function wind(m,channel,v,g,cam,time){
 if(!v||!v.fly||g.dialog&&v.own||v.speed<.271||ok(v.d.hopTime,-1)>=0){
  channel.apply(m,time,0,0,.81,1720)
  if(channel.index===0){
   m.wind[3].apply(m,time,0,0,.91,2880)
   m.wind[4].apply(m,time,0,0,.95,3230)
  }
  return
 }
 const speed=clip(v.speed/12.18,0,1.83)
 const f=g.flight,d=v.d
 const flex=.132*v.flex*clip(v.spread)
 const effort=.076*max(0,v.load-1)
 const force=(.727+.273*sqrt(v.pressure))*(1+flex+effort+.258*v.stroke+.118*v.edge)
 const rate=clip(.689+.379*speed+.074*v.flex+.076*abs(ok(d.slip))+.071*v.edge,.62,1.55)
 if(v.own){
  const a=cam.matrixWorld.elements
  const {face,flank,lift,pan:source}=airMix(f,cam,m.field)
  const vx=f.v.x-ok(f.wind?.x),vy=f.v.y-ok(f.wind?.y),vz=f.v.z-ok(f.wind?.z)
  const side=(a[0]*vx+a[1]*vy+a[2]*vz)/max(.37,hypot(vx,vy,vz))
  const windward=max(0,face)
  const pan=.406*side+(.153*ok(d.slip)+.097*v.asym+.159*v.balance)*v.side+.352*source*flank
  const pitch=rate*(1+.064*max(0,-vy)/max(v.speed,.42)+.123*face+.086*v.stroke)
  const pressure=clip((speed**1.239)*force*(1.027+.112*abs(side)+.496*face+.221*flank+.274*lift),0,1.94)
  channel.apply(m,time,pressure,pan,pitch,718+2120*speed+716*v.flex+1870*windward+880*v.stroke)
  const width=.353+.647*v.spread
  const rush=width*(.116+.647*min(1.412,speed))*(.063+.879*windward+.862*flank)
  const shear=.47*v.asym+.667*v.balance+.143*v.leading
  const surge=width*(lift*(.639+.181*speed+.138*v.flex)+.508*v.stroke+
    (.136*v.flex+.284*v.edge+.216*abs(shear))*speed)
  const scale=.814+.186*clip(ok(g.timeScale,1),.125,1)
  // Split the windward stream from the much brighter opposing edge.
  // Maximum loudness follows the real muscular load, not a flapping LFO.
  m.wind[3].apply(m,time,min(1.42,rush),.928*source,(.649+.341*speed+.163*flank+.174*windward)*scale,
    1130+2090*flank+2420*windward+1490*speed)
  m.wind[4].apply(m,time,min(1.18,surge),shear*v.side-.231*source,
    (.914+.163*speed+.281*lift+.163*v.stroke+.16*v.edge-.105*v.brush)*scale,
    2060+3920*lift+2190*v.stroke+1440*v.flex+1870*v.edge+794*abs(v.leading))
 }else{
  const pressure=.694*min(1.71,speed**1.223*force)*v.level*(.69+.31*v.spread)
  const head=Math.tanh(.652*ok(d.windHead)),cross=Math.tanh(.716*ok(d.windCross))
  const pan=v.pan+(.143*v.balance-.074*cross)*v.side*v.level
  const tone=(682+1753*speed+.269*v.force*1117+878*v.edge+622*max(0,head)+384*abs(cross))*(1-.638*v.wall)
  channel.apply(m,time,pressure,pan,rate*v.pitch*(1+.075*head),tone)
 }
}

export class FlightSound{
 constructor(ac,samples,destination){
  this.ac=ac;this.samples=samples
  this.bus=ac.createGain()
  this.bus.gain.value=0;this.bus.connect(destination)
  this.clips=new Map()
  this.wind=[0,1,2,3,4].map(n=>new WindTrack(n))
  this.field={}
  this.voices=new Map();this.notes=new Set()
  this.others=[];this.frame=0;this.active=false
 }
 clip(name,index){
  const key=name+index
  let buf=this.clips.get(key)
  if(!buf){
   buf=take(this.ac,this.samples,name,index)
   if(buf)this.clips.set(key,buf)
  }
  return buf
 }
 prepare(){
  if(this.warming||!this.samples.slip||!this.samples.foley||!this.samples.wings)return
  this.warming=true
  // Decode the short cuts in idle slices. If a flight begins sooner,
  // only its first audible cut is prepared on the render path.
  const queue=[]
  for(const name of Object.keys(cuts))for(let i=0;i<cuts[name][1].length;i++)queue.push([name,i])
  const rush=makeRush(this.ac,this.samples)
  const defer=()=>window.requestIdleCallback?window.requestIdleCallback(fill,{timeout:92}):setTimeout(fill,8)
  const fill=deadline=>{
   if(!this.air)this.air=makeWind(this.ac,this.samples.slip)
   else{
    const begin=performance.now()
    do{
     if(!this.rush){
      const step=rush.next()
      if(step.done)this.rush=step.value
     }else{
      const [name,index]=queue.shift()
      this.clip(name,index)
     }
    }while(queue.length&&(deadline?.timeRemaining()??8)>3&&performance.now()-begin<1.73)
   }
   if(queue.length)defer()
  }
  defer()
 }
 play(v,kind,amount,rate=1,side=0,late=0,material=null){
  const n=voiceName(kind,material)
  const surface=surfaces[material]
  let gain=amount*v.level*size[v.b]
  if(surface)gain*=surface[0]
  if(!v.own)gain*=this.remote
  if(gain<.012||this.notes.size>=voiceLimit-(v.own?0:4))return false
  const c=cuts[n],count=c[1].length
  let k=floor(v.random()*count)
  const previous=v.variation??={}
  if(previous[n]===k)k=(k+1)%count
  previous[n]=k
  const buf=this.clip(n,k)
  if(!buf)return false
  const pitchScale=n==='pull'||n==='brush'?.76+.24*pitch[v.b]:pitch[v.b]
  const clock=.74+.26*clip(ok(this.game?.timeScale,1),.125,1)
  rate=clip(rate*clock*pitchScale*(surface?.[1]||1)*v.pitch*(.939+.122*v.random()),.641,1.843)
  const pan=v.pan+(v.own?.978:.273)*side*v.side
  const ch=chain(this.ac,buf,this.bus,pan)
  const t=this.ac.currentTime,{node,gain:envelope,spatial,filter}=ch
  if(filter){
   const cutoff=surface?.[2]||(v.metal?9280:n==='pull'?4690+2170*v.flex+1520*v.edge:7500)
   filter.frequency.value=clip(cutoff*(1-.658*v.wall)/(1+.098*(v.own?0:v.dist)),615,11640)
  }
  const span=buf.duration/rate
  node.playbackRate.value=rate
  if(n==='pull'||n==='brush'){
   const arc=n==='pull'?-.118:.086
   node.playbackRate.setValueAtTime(rate*(1-arc*.5),t)
   node.playbackRate.linearRampToValueAtTime(rate*(1+arc*.5),t+span*.85)
  }
  const lead=c[2]
  const skip=min(lead*.834,late*rate+(surface?lead*.626:0))
  const boost=clip(gain*(.952+.098*v.random()),.001,1.51)
  envelope.gain.setValueAtTime(.0001,t)
  envelope.gain.linearRampToValueAtTime(boost,t+.0026)
  const stagger=kind==='pull'||kind==='return'||kind==='ratchet'
  if(spatial&&(!v.own||stagger&&abs(v.leading)>.012)){
   // A leading wrist catches first. Slide the existing transient
   // towards the trailing wing and include the fly-by of a neighbour.
   const slope=v.own?0:clip((v.pan-v.prevPan)/max(.009,this.dt),-13.2,13.2)
   const lateWing=stagger?(v.own?.322:.085)*v.leading*v.side:0
   spatial.pan.setValueAtTime(clip(pan,-.962,.962),t)
   spatial.pan.linearRampToValueAtTime(clip(pan+.69*span*slope-lateWing,-.962,.962),t+span*.744)
  }
  const end=node.onended
  this.notes.add(ch)
  node.onended=()=>{end();this.notes.delete(ch)}
  node.start(t,skip)
  return true
 }
 draw(game,dt,cam=game?.cam){
  if(!game?.flight||!game.players||!cam?.matrixWorld||game.story||game.dead||game.active===false){
   this.quiet();return
  }
  const t=this.ac.currentTime
  if(this.active&&(this.game!==game||this.zone!==game.s.zone||t-this.last>.28))this.quiet()
  if(!this.active){
   this.game=game;this.zone=game.s.zone
   this.active=true;this.nextGate=-1
  }
  this.last=t
  this.dt=dt=clip(ok(dt,1/60),.001,.09)
  if(t>=this.nextGate||this.dialog!==game.dialog){
   // Disarm a looping gust if the game stops producing frames at all.
   this.nextGate=t+.128;this.dialog=game.dialog
   const bus=this.bus.gain
   bus.cancelScheduledValues(t)
   set(bus,game.dialog?.315:1,t,.029)
   set(bus,0,t+.38,.087)
  }
  let me=null
  const frame=++this.frame,all=this.others
  all.length=0
  for(const p of game.players.values()){
   if(!p.actor?.obj)continue
   const own=p.id===game.id
   if(!own&&p.path?.points?.length){
    const stamp=p.path.points.at(-1).s+p.path.bias
    if(performance.now()-stamp>482)continue
   }
   let v=this.voices.get(p.id)
   if(!v||v.player!==p||v.actor!==p.actor||v.b!==p.bird){
    v=new FlightVoice(p,own);this.voices.set(p.id,v)
   }
   v.frame=frame
   v.listen(game,cam,dt,t)
   if(own)me=v
   else all.push(v)
  }
  for(const [id,v] of this.voices)if(v.frame!==frame)this.voices.delete(id)
  if(me)me.advance(game,dt,t,this)
  all.sort((a,b)=>b.ranking-a.ranking)
  let weight=0
  for(let i=0;i<min(otherCount,all.length);i++)weight+=all[i].ranking
  this.remote=.877/sqrt(max(1,weight))
  for(let i=0;i<all.length;i++)all[i].advance(game,dt,t,i<otherCount?this:null)
  wind(this,this.wind[0],me,game,cam,t)
  const a=this.wind[1],b=this.wind[2]
  let first=null,second=null
  for(let i=0;i<min(otherCount,all.length);i++){
   const v=all[i]
   if(!v.fly||v.speed<.39||v.level<.022)continue
   if(!first)first=v
   else{second=v;break}
  }
  if(first&&(b.voice===first||second&&a.voice===second)){const q=second;second=first;first=q}
  a.voice=first;b.voice=second
  wind(this,a,first,game,cam,t);wind(this,b,second,game,cam,t)
 }
 quiet(){
  if(!this.active)return
  const t=this.ac.currentTime
  this.bus.gain.cancelScheduledValues(t);set(this.bus.gain,0,t,.018)
  for(const w of this.wind)w.stop(t)
  for(const q of this.notes)stop(q,t)
  this.voices.clear();this.others.length=0
  this.active=false;this.game=null
 }
}
