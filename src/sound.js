import {prefs} from './ui'
const samples={},loops={}
let ac,master,music,fx
const muted=()=>prefs.mute||document.hidden
export function startSound(){
 if(!window.AudioContext)return
 if(!ac){
  ac=new AudioContext()
  master=ac.createGain();master.connect(ac.destination)
  music=ac.createGain();fx=ac.createGain();music.connect(master);fx.connect(master)
  for(const n of ['foley','wings','calls','latch','splash','ui','theme','city','jungle','urban','kit','critters','hound','rook','doves','slip','falls']){
   fetch('audio/'+n+'.mp3').then(r=>r.arrayBuffer()).then(r=>ac.decodeAudioData(r)).then(b=>{
    samples[n]=b
    if(['city','jungle','theme','slip','falls'].includes(n)){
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
let updateAt=0
export function ambient(zone,radio=false,g){
 if(!ac)return
 const f=g?.flight,levels=zone<0?[1.25,0,1.4]:zone===0?[radio?1.75:.09,8,.85]:zone===1?[.45,20,0]:[.68,0,3.2]
 ;['theme','city','jungle'].forEach((n,i)=>{
  let l=loops[n];if(!l||l.prev===levels[i])return
  l.prev=levels[i];ease(l.gain.gain,levels[i],.55)
 })
 if(ac.currentTime<updateAt)return
 updateAt=ac.currentTime+.056
 const v=loops.slip
 if(v){
  const air=f&&f.fly&&zone>0?Math.hypot(f.speed,f.v.y):0
  const force=Math.min(1.5,Math.max(0,air/(zone===1?16.4:11.52)-.129))
  ease(v.gain.gain,(g?.dialog ? .37 : 1)*Math.pow(force,1.58)*2.87,.119)
  ease(v.node.playbackRate,.648+force*.519,.214)
 }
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
export function sfx(id,k=0,v=1,pan=0){
 const play=(n,volume,rate,offset,duration)=>sample(n,volume,rate,offset,duration,pan)
 switch(id){
 case'shutter':play('kit',v*.81,1,.24,.676);break
 case'switchboard':play('kit',v*1.15,1,3.25,.348);break
 case'ball':play('urban',v*2.213,1.08,16.64,.48);break
 case'bus':play('urban',v*1.17,.954,.316,1.993);break
 case'busOpen':play('urban',v*1.24,1,2.496,1.08);break
 case'busHorn':play('urban',v*.82,1,3.707,.975);break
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
