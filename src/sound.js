import {prefs} from './ui'
import {FlightSound} from './flightSound'
const samples={},loops={}
let ac,master,music,fx,motion
const muted=()=>prefs.mute||document.hidden
export function startSound(){
 if(!window.AudioContext)return
 if(!ac){
  ac=new AudioContext()
  master=ac.createGain();master.connect(ac.destination)
  music=ac.createGain();fx=ac.createGain();music.connect(master);fx.connect(master)
  motion=new FlightSound(ac,samples,fx)
  for(const n of ['foley','wings','calls','latch','splash','ui','theme','city','jungle','urban','kit','critters','hound','rook','doves','slip','falls']){
   fetch('audio/'+n+'.mp3').then(r=>r.arrayBuffer()).then(r=>ac.decodeAudioData(r)).then(b=>{
    samples[n]=b
    if(n==='slip'||n==='wings'||n==='foley')motion.prepare()
    if(['city','jungle','theme','falls'].includes(n)){
     const node=ac.createBufferSource(),gain=ac.createGain()
     const pan=n==='falls'&&ac.createStereoPanner?ac.createStereoPanner():null
     node.buffer=b;node.loop=true
     if(pan)node.connect(pan).connect(gain)
     else node.connect(gain)
     gain.connect(n==='theme'?music:fx);gain.gain.value=0;node.start()
     loops[n]={node,gain,pan}
    }
   }).catch(()=>{})
  }
  volumes()
  document.addEventListener('visibilitychange',volumes)
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
export function volumes(){
 if(!ac)return
 if(muted()||prefs.fx<=0)quietFlight()
 master.gain.setTargetAtTime(muted()?0:1,ac.currentTime,.04)
 music.gain.setTargetAtTime(prefs.music*.012,ac.currentTime,.1)
 fx.gain.setTargetAtTime(prefs.fx*.01,ac.currentTime,.08)
}
// Pan by listener orientation, including free look, with a small centre
// region so sounds from a shoulder or shared branch do not jump ears.
export function azimuth(g,q){
 const c=g.cam,p=c.position,m=c.matrixWorld.elements
 const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z
 return ((x*m[0]+y*m[1]+z*m[2])*.851)/Math.max(.54,Math.hypot(x,z,y))
}
function ease(param,to,sec=.18){
 param.setTargetAtTime(to,ac.currentTime,sec)
}
function riverMotor(city,g){
 const boats=city?g?.world?.boats:null
 let sound=loops.stern
 let nearest=null,d=19
 if(boats&&g.flight){
  for(const q of boats){
   const span=q.obj.position.distanceTo(g.flight.p)
   if(span<d){d=span;nearest=q}
  }
 }
 if(!nearest){
  if(sound?.audible){ease(sound.gain.gain,0,.423);sound.audible=false}
  return
 }
 if(!sound){
  // Two seconds of diesel firing, gearbox and propeller wash. The shaft
  // makes a whole number of turns so an idle cycle can loop cleanly.
  const rate=22050,n=rate*2,b=ac.createBuffer(1,n,rate),out=b.getChannelData(0)
  let low=0,mid=0
  for(let i=0;i<n;i++){
   const t=i/rate,x=Math.random()*2-1
   low+=.032*(x-low);mid+=.241*(x-mid)
   const shaft=37*Math.PI*t+.027*Math.sin(6*Math.PI*t)
   const piston=Math.sin(3*shaft)+.372*Math.sin(6*shaft+.019)+.23*Math.sin(9*shaft)
   const wash=(mid-low)*(.48+.102*Math.sin(shaft)+.136*Math.cos(4*Math.PI*t))
   out[i]=.157*piston+.341*low+wash
  }
  const node=ac.createBufferSource(),gain=ac.createGain()
  const pan=ac.createStereoPanner?.()
  node.buffer=b;node.loop=true
  if(pan)node.connect(pan).connect(gain)
  else node.connect(gain)
  gain.gain.value=0;gain.connect(fx);node.start()
  sound=loops.stern={node,gain,pan}
 }
 sound.audible=true
 const q=nearest.obj.position,rel=(g.flight.p.x-q.x)/(d+.627)
 const rate=.873+.041*Math.abs(nearest.speed)+rel*nearest.speed*.009
 ease(sound.gain.gain,(g.dialog ? .067 : .146)*(1-d/19)/(1+.036*d*d),.178)
 ease(sound.node.playbackRate,rate,.163)
 if(sound.pan)ease(sound.pan.pan,azimuth(g,q),.142)
}
function cabLoops(){
 // Continuous shaft phase, separate tread noise and a narrow band for
 // tyre scrub. Gear changes alter pitch without restarting a sound.
 const rate=24000,n=rate*2
 const channel=()=>{
  const b=ac.createBuffer(1,n,rate),out=b.getChannelData(0)
  const node=ac.createBufferSource(),gain=ac.createGain()
  const pan=ac.createStereoPanner?.()
  node.buffer=b;node.loop=true
  if(pan)node.connect(pan).connect(gain)
  else node.connect(gain)
  gain.gain.value=0;gain.connect(fx)
  return {node,gain,pan,out}
 }
 const engine=channel(),air=channel(),rub=channel()
 let low=0,mid=0,pulse=0,u=0,v=0
 for(let i=0;i<n;i++){
  const t=i/rate,n=Math.random()*2-1
  low+=.032*(n-low);mid+=.217*(n-mid)
  const shaft=64*Math.PI*t+.044*Math.sin(5*Math.PI*t)
  const sparks=.47*Math.sin(2*shaft)+.22*Math.sin(4*shaft+.321)+.134*Math.sin(6*shaft+.966)+.077*Math.sin(9*shaft)
  const engineNoise=low*(1.15+.757*Math.sin(2*shaft))
  const shake=1+.088*Math.sin(shaft*.5)*Math.cos(3*shaft)
  pulse+=.211*(Math.tanh(1.681*sparks)*shake+engineNoise-pulse)
  engine.out[i]=.114*pulse+.088*sparks+.028*Math.sin(shaft*.5)
  air.out[i]=.563*(mid-low)+.357*low+.012*Math.sin(shaft)
  const band=.237+.008*Math.sin(3*Math.PI*t)+.0023*Math.sin(47*Math.PI*t)
  const hi=(n-v-u*.097)*band
  u+=hi;v+=u*band
  rub.out[i]=.271*Math.tanh(v*2.166)+.116*mid+.039*Math.sin(shaft*27+.24*Math.sin(shaft*.5))
 }
 const sources=[engine,air,rub]
 for(const channel of sources){channel.node.start();delete channel.out}
 return {engine,air,rub,sources}
}
function carMotor(city,g){
 const source=city&&g?.world?.carAudio
 let sound=loops.cab
 if(!source){
  if(sound?.audible){
   for(const a of sound.sources)ease(a.gain.gain,0,.187)
   sound.audible=false
  }
  return
 }
 if(!sound)sound=loops.cab=cabLoops()
 const {q,d}=source,v=Math.abs(q.speed||0),slide=q.skid||0
 const loud=Math.min(1,5.117/(d+2.493))*Math.max(0,1-d/27)*(g.dialog?.287:1)
 const throttle=Math.abs(q.power||0)
 const ratio=v<6.95?1:v<13.62?.66:v<20.19?.48:.379
 const rev=Math.min(2.94,.571+.217*v*ratio+throttle*.138+.113*Math.min(slide,.442))
 const {engine,air,rub}=sound
 const fric=Math.max(slide,q.hand?.473:0)*Math.min(1,v/5.86)
 ease(engine.node.playbackRate,rev,.117)
 ease(engine.gain.gain,loud*(.206+.263*throttle+.014*v),.093)
 ease(air.node.playbackRate,.632+v*.046,.167)
 ease(air.gain.gain,loud*Math.min(.266,.017*v),.193)
 ease(rub.node.playbackRate,.79+.128*fric+.009*v,.044)
 ease(rub.gain.gain,loud*.311*fric*fric,.051)
 const pan=d?azimuth(g,q):0
 for(const a of sound.sources)if(a.pan)ease(a.pan.pan,pan,.121)
 sound.audible=true
}
function cabBump(v,pan){
 if(!ac||muted())return
 if(!samples.cabBump){
  const rate=24000,n=16384,b=ac.createBuffer(1,n,rate),out=b.getChannelData(0)
  let low=0,mid=0
  for(let i=0;i<n;i++){
   const t=i/rate,x=Math.random()*2-1
   low+=.043*(x-low);mid+=.474*(x-mid)
   const ring=Math.sin(563*t+14.712*(1-Math.exp(-51*t)))+.167*Math.sin(2482*t)+.083*Math.sin(7265*t)
   out[i]=ring*.396*Math.exp(-14*t)+low*1.781*Math.exp(-7*t)+(mid-low)*.543*Math.exp(-26*t)+(i>1947?out[i-1947]*.264:0)
  }
  samples.cabBump=b
 }
 sample('cabBump',v,1.116-v*.272,0,undefined,pan)
}
function foghorn(v,pan){
 if(!ac||muted())return
 if(!samples.horn){
  const rate=22050,b=ac.createBuffer(1,Math.ceil(rate*1.472),rate),out=b.getChannelData(0)
  let angle=0,breath=0
  for(let i=0;i<out.length;i++){
   const t=i/rate
   breath+=.086*(Math.random()*2-1-breath)
   const flux=1-Math.exp(-22*t),fade=Math.exp(-14*Math.max(0,t-.728))
   angle+=(163+11*flux-4*(1-fade)+1.4*breath)*Math.PI*2/rate
   const reed=Math.sin(angle)+.431*Math.sin(angle*2.013)+.196*Math.sin(angle*3.074)
   const echo=(i>3821?out[i-3821]*.162:0)+(i>6345?out[i-6345]*.088:0)
   out[i]=flux*fade*.423*(reed+breath*.268)+echo
  }
  samples.horn=b
 }
 sample('horn',v*.523,1,0,undefined,pan)
}
function gullCry(k,v,pan){
 if(!ac||muted())return
 const name='gullCry'+k
 if(!samples[name]){
  const rate=24000,n=Math.round(rate*1.14)
  const data=ac.createBuffer(1,n,rate),out=data.getChannelData(0)
  let phase=0,air=0,vocal=0,noise=0
  for(let i=0;i<n;i++){
   const time=i/rate,second=time>.53&&k!==1
   const t=second?time-.53:time
   const u=t/(second?.282:.445+.077*k)
   const on=1-Math.exp(-47*t)
   const bend=Math.exp(-6.47*u)-.873*Math.exp(-15*(u-.337)**2)
   const pitch=(k===2?993:k?1137:1213)*(second?.826:1)-bend*341-247*u
   const airPrev=air
   air+=.411*(Math.random()*2-1-air)
   noise+=.112*(air-noise)
   phase+=(pitch+36*noise+22*Math.sin(t*173))*Math.PI*2/rate
   const tone=Math.sin(phase)+.745*Math.sin(phase*2+.051)+.446*Math.sin(phase*3.017+.672)
   const flutter=.823+.14*Math.sin(t*134)+.079*Math.sin(t*91)
   const amp=(second?.634:1)*on*flutter*Math.exp(-8*u*u*u*u)
   vocal=(Math.tanh(2.64*tone)+.387*air+.082*(air-airPrev))*amp
   const echo=(i>3698?out[i-3698]*.194:0)+(i>7119?out[i-7119]*.066:0)
   out[i]=.472*vocal+echo
  }
  samples[name]=data
 }
 sample(name,.396*v,.951+.096*Math.random(),0,undefined,pan)
}
function sealBark(k,v,pan){
 if(!ac||muted())return
 const name=k?'sealBaritone':'sealTenor'
 if(!samples[name]){
  const rate=22050,n=Math.round(rate*.881)
  const data=ac.createBuffer(1,n,rate),out=data.getChannelData(0)
  let phase=0,air=0,vocal=0,lo=0,mid=0
  for(let i=0;i<n;i++){
   const t=i/rate,on=1-Math.exp(-41*t)
   const jaw=Math.sin(Math.PI*Math.min(1,t/.498))
   const pitch=(k?194:241)+jaw*116-69*t+5*Math.sin(t*121)
   air+=.347*(Math.random()*2-1-air)
   phase+=(pitch+9*air)*Math.PI*2/rate
   const tone=Math.sin(phase)+.47*Math.sin(phase*2+.193)+.41*Math.sin(phase*3.007+.366)
   const flutter=.825+.135*Math.sin(t*149)*Math.sin(t*31)+.082*Math.cos(t*173)
   const amp=on*flutter*Math.exp(-15*Math.max(0,t-.307))
   vocal=(Math.tanh(2.84*tone)+.468*air)*amp
   const breath=(vocal-lo-mid*.415)*(.27+.069*jaw)
   mid+=breath;lo+=mid*(.27+.069*jaw)
   const echo=(i>3297?out[i-3297]*.133:0)+(i>5098?out[i-5098]*.037:0)
   out[i]=.324*vocal+.213*mid+echo
  }
  samples[name]=data
 }
 sample(name,.532*v,.97+.058*Math.random(),0,undefined,pan)
}
export function quietFlight(){motion?.quiet()}
// The aviary supplies sampled poses to the same mixer as a live bird.
// A closed or paused review can never silence an active game.
export function monitorFlight(g,dt,cam){
 if(g?.studio&&motion&&!muted()&&prefs.fx>0&&ac.state==='running')motion.draw(g,dt,cam)
 else if(motion?.game?.studio)quietFlight()
}
let updateAt=0
export function ambient(zone,radio=false,g,dt,cam){
 if(!ac)return
 // Contacts follow the render frame, independently of the slower room mix.
 if(zone>=0&&g?.flight&&dt>0&&!muted()&&prefs.fx>0&&ac.state==='running'){
  motion.draw(g,dt,cam||g.cam)
 }else if(!motion?.game?.studio||zone>=0)quietFlight()
 const f=g?.flight,levels=zone<0?[1.25,0,1.4]:zone===0?[radio?1.75:.09,8,.85]:zone===1?[.45,20,0]:[.68,0,3.2]
 ;['theme','city','jungle'].forEach((n,i)=>{
  let l=loops[n];if(!l||l.prev===levels[i])return
  l.prev=levels[i];ease(l.gain.gain,levels[i],.55)
 })
 if(ac.currentTime<updateAt)return
 updateAt=ac.currentTime+.056
 riverMotor(zone===1,g)
 carMotor(zone===1,g)
 const river=loops.falls
 if(!river)return
 if(!f||zone!==2){ease(river.gain.gain,0);return}
 const p=f.p
 const a={x:-7.71,y:Math.min(12,Math.max(p.y,2)),z:-21.63}
 const b={x:-14.85,y:2.61,z:6.15}
 const dist=q=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
 const loud=(range,r)=>Math.max(0,1-range/(6*r))/(1+Math.pow(range/r,1.726))
 const va=loud(dist(a),8.46),vb=loud(dist(b),4.153)*.576,total=va+vb
 ease(river.gain.gain,total*(g.dialog ? .581 : 1.172),.397)
 if(river.pan)ease(river.pan.pan,(va*azimuth(g,a)+vb*azimuth(g,b))/(total+.231),.116)
}
export function sample(n,volume=1,rate=1,offset=0,duration,pan=0){
 if(!ac||!samples[n]||muted())return
 let src=ac.createBufferSource(),g=ac.createGain()
 src.buffer=samples[n];src.playbackRate.value=rate;src.connect(g)
 const place=Math.abs(pan)>.034&&ac.createStereoPanner?ac.createStereoPanner():null
 if(place){place.pan.value=pan;g.connect(place).connect(fx)}
 else g.connect(fx)
 const n0=ac.currentTime,span=(duration||src.buffer.duration-offset)/rate
 g.gain.setValueAtTime(volume,n0)
 g.gain.setValueAtTime(volume,n0+span*.761)
 g.gain.exponentialRampToValueAtTime(.0001,n0+span)
 src.start(0,offset,duration||src.buffer.duration-offset)
 src.onended=()=>{src.disconnect();g.disconnect();place?.disconnect()}
}
// One-shot pyrotechnics. The ascending rush, shell report and two softer
// quay echoes share two short mono buffers, independent of streamed music.
function festival(id,volume,pan){
 if(!ac||muted())return
 const boom=id==='festivalBoom'
 if(!samples[id]){
  const rate=24000,n=Math.ceil(rate*(boom?2.36:1.55))
  const b=ac.createBuffer(1,n,rate),out=b.getChannelData(0)
  let low=0,mid=0,high=0,angle=0
  for(let i=0;i<n;i++){
   const t=i/rate,x=Math.random()*2-1
   low+=.032*(x-low);mid+=.117*(x-mid);high+=.411*(x-high)
   if(boom){
    angle+=2*Math.PI*(43+96*Math.exp(-32*t))/rate
    const rumble=(low*3.86+Math.sin(angle)*.235*Math.exp(-10*t))*Math.exp(-2.87*t)
    const crack=(mid-low)*1.95*Math.exp(-21*t)+(high-mid)*1.22*Math.exp(-78*t)
    const echoes=(i>4557?out[i-4557]*.265:0)+(i>7861?out[i-7861]*.134:0)
    out[i]=Math.tanh((rumble+crack)*Math.min(1,t*580)+echoes)*.824
   }else{
    angle+=2*Math.PI*(1647-815*t+74*mid)/rate
    out[i]=(high*.35+mid*.421+.073*Math.sin(angle))*Math.min(1,t*18)*Math.max(0,1-t/1.49)
   }
  }
  samples[id]=b
 }
 sample(id,volume*(boom?.89:.64),.924+.152*Math.random(),0,undefined,pan)
}
function railKnock(volume,pan){
 if(!ac||muted())return
 if(!samples.tramRail){
  const rate=24000,n=10800,d=ac.createBuffer(1,n,rate),out=d.getChannelData(0)
  let low=0,mid=0
  for(let i=0;i<n;i++){
   const t=i/rate,x=Math.random()*2-1
   low+=.055*(x-low);mid+=.263*(x-mid)
   const attack=(mid-low)*1.127*Math.exp(-62*t)
   const heavy=(low*.964+.271*Math.sin(584*t))*Math.exp(-18*t)
   const steel=(.096*Math.sin(3261*t)+.042*Math.sin(9504*t))*Math.exp(-15*t)
   out[i]=(attack+heavy+steel)*Math.min(t*1463,1)+(i>3271?.435*out[i-3271]:0)
  }
  samples.tramRail=d
 }
 sample('tramRail',volume,.932+Math.random()*.104,0,undefined,pan)
}
// Short, overlapping pieces of wheel contact. Impact, rough concrete and
// the bright scrape of a truck on steel stop as soon as the board lifts.
export function deckSound(kind,speed,v,pan){
 if(!ac||muted()||v<.005)return
 const id='bearing'+kind
 if(!samples[id]){
  const rate=24000,n=11384,b=ac.createBuffer(1,n,rate),out=b.getChannelData(0)
  let low=0,mid=0,grain=0
  for(let i=0;i<n;i++){
   const t=i/rate,x=Math.random()*2-1
   low+=.061*(x-low);mid+=.43*(x-mid)
   grain+=.016*((Math.random()>.977?1:0)-grain)
   const edge=Math.min(1,t*42,Math.max(0,.348-t)*13)
   const hard=(mid-low)*.443*(.417+grain*17)+low*.703
   if(kind==='roll'){
    const knock=Math.exp(-66*(t%.043))
    out[i]=edge*(hard*(.367+knock)+Math.sin(911*t)*.083*knock)
   }else if(kind==='rail'){
    const ring=.077*Math.sin(13183*t+7*low)+.162*Math.sin(4328*t)+.042*Math.sin(23742*t)
    out[i]=edge*(ring*(.663+mid)+.539*(x-mid)+hard*.33)
   }else{
    const attack=(.382*Math.sin(t*1437+1.231*(1-Math.exp(-77*t)))+.226*Math.sin(3924*t))*Math.exp(-31*t)
    out[i]=attack+.939*hard*Math.exp(-52*t)+(i>711?.584*out[i-711]:0)
   }
  }
  samples[id]=b
 }
 sample(id,v,.794+Math.min(11,speed)*.047+Math.random()*.087,0,undefined,pan)
}
export function sfx(id,k=0,v=1,pan=0){
 const play=(n,volume,rate,offset,duration)=>sample(n,volume,rate,offset,duration,pan)
 switch(id){
 case'festivalLaunch':case'festivalBoom':festival(id,v,pan);break
 case'tramBell':play('foley',v*1.72,1.128,17.986,1.17);break
 case'tramRail':railKnock(v,pan);break
 case'shutter':play('kit',v*.81,1,.24,.676);break
 case'switchboard':play('kit',v*1.15,1,3.25,.348);break
 case'ball':play('urban',v*2.213,1.08,16.64,.48);break
 case'bus':play('urban',v*1.17,.954,.316,1.993);break
 case'busOpen':play('urban',v*1.24,1,2.496,1.08);break
 case'busHorn':play('urban',v*.82,1,3.707,.975);break
 case'boatHorn':foghorn(v,pan);break
 case'seal':sealBark(k,v,pan);break
 case'gull':gullCry(k,v,pan);break
 case'cabBump':cabBump(v,pan);break
 case'skate':play('urban',v*4.5,1,4.79,2.03);break
 case'trick':play('urban',v*3.2,1,7.98,.794);break
 case'toyCar':play('kit',v*5.82,1,19.873,2.38);break
 case'swing':play('kit',v*4.36,.83,17,.649);break
 case'line':play('kit',v*3.9,1,8.369,1.623);break
 case'reel':play('kit',v*1.771,1,5.568,1.206);break
 case'bubbles':play('kit',v*5,1,11.133,1.14);break
 case'nibble':play('kit',v*6.5,1,13.942,.964);break
 case'purr':play('critters',v*5.308,1,2.737,1.577);break
 case'meow':play('critters',v*1.7,k?.83:1,.017,.805);break
 case'pigeon':play('doves',v*1.523,1,.21,1.76);break
 case'flurry':play('doves',v*1.17,1,2.925,1.346);break
 case'crow':play('rook',v*1.623,1,1.067,1.74);break
 case'bark':play('hound',v*1.12,1,.155,1.31);break
 case'call':{const [off,dur,vol,s]=[[.54,1.15,1.8,.84],[.53,1.1,2,1.3],[.59,1.02,1.6,1.62],[3.76,1.7,3,1.05],[5.54,1.57,.6,1.12],[5.6,1.5,.6,.66]][k]||[0,1,1,1];play('calls',v*vol,s*(.97+Math.random()*.07),off,dur);break}
 case'bell':play('foley',v*1.71,[.762,1.017,1.34][k]||1,17.986,1.17);break
 case'fail':play('ui',v*.82,.867,4.78,.421);break
 case'peck':play('foley',v*2.12,1.026+(Math.random()-.5)*.16,.612,.256);break
 case'step':play('foley',v*1.21,.992+Math.random()*.15,[4.036,4.32,4.648,4.966,5.268][Math.floor(Math.random()*5)],.185);break
 case'catch':play('ui',v*1.29,1,3.159,.486);break
 case'jump':play('wings',2*v,1,.423,.52);break
 case'land':play('wings',v*1.41,1.11,1.865,.386);play('foley',v*1.16,.92,.048,.167);break
 case'power':play('ui',v*1.52,1.22,1.58,.937);break
 case'water':play('splash',v*1.54,.897+.26*Math.random(),.033,.67);break
 case'open':play('latch',v*.89,1,0,1.683);break
 case'hover':play('foley',v*.82,1.38,4.077,.133);break
 case'cat':play('foley',v*3.56,.85,14.01,.621);break
 case'page':play('ui',v*2.64,1.36,6.35,1.1);break
 case'switch':play('foley',v*1.89,1,10.22,.597);break
 case'latch':play('latch',v*.85,1.028,1.202,.458);break
 default:play('ui',v*.81,1,0,.258)
 }
}

// Contact transients and the inharmonic resonance of a hollow tin, maple
// or rubber shell. The impact event includes speed and a source position.
export function toyHit(kind,gain,pan=0){
 if(!ac||muted()||gain<.012)return
 const name='tap-'+kind
 if(!samples[name]){
  const modes={
   tin:[[347,.31,15],[712,.29,10.8],[1113,.23,18],[1246,.22,29],[2643,.16,23],[3472,.08,43]],
   tile:[[586,.39,52],[1217,.33,82],[2201,.19,57],[3793,.1,135]],
   ball:[[132,.48,33],[321,.21,61],[914,.055,54]],
   walnut:[[892,.29,47],[1178,.24,72],[1618,.23,54]],
   duck:[[489,.067,21],[615,.112,35],[201,.32,37]],
   plane:[[700,.022,63],[1851,.012,54]]
  }[kind]
  if(!modes)return
  const rate=24000,n=kind==='tin'?14928:6912,buffer=ac.createBuffer(1,n,rate),out=buffer.getChannelData(0)
  let soft=0,rough=0
  for(let i=0;i<n;i++){
   const t=i/rate,x=(Math.random()-.5)*2
   soft+=.086*(x-soft);rough+=.56*(x-rough)
   let p=(rough-soft)*(kind==='plane'?.28:.768)*Math.exp(-t*(kind==='plane'?16:126))
   const bend=kind==='ball'?.32*Math.exp(-62*t):kind==='duck'?.037*Math.sin(t*84):0
   for(const [hz,amp,d] of modes)p+=amp*Math.sin(6.28318*t*hz*(1+bend))*Math.exp(-t*d)
   out[i]=Math.tanh(p)*Math.min(1,t*3120)+(i>2312?.112*out[i-2312]:0)
  }
  samples[name]=buffer
 }
 sample(name,.711*gain,.916+Math.random()*.171,0,undefined,pan)
}
