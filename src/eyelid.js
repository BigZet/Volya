import {tiered} from './birdLod'
import * as T from 'three'
import {C,grid,mat,mesh,TAU,canvasTex,tex,rng} from './geo'
import {clamp} from './shared'

const irisColours=[
 ['#7c715d','#cfbf9a','#f0e2b9','#65563e'],
 ['#241712','#3d251a','#613622','#231a1b'],
 ['#211515','#321e19','#4e2f20','#1e1719'],
 ['#947448','#d6bb81','#e8ddae','#635746'],
 ['#301c18','#432923','#583822','#211b1b']
]
const corneas=new Map()
const lids=[0xe4cdb9,0xdacdc1,0xecc5a5,0xcac1b2,0xa9bbc2]
const aperture=[.509,.744,.762,.474,.713]

// A radial stroma in a shared atlas. Pupil contraction remaps the iris
// towards the limbus so its ridges never slide over the black disc.
function iris(b){
 return tex('iris/'+b,()=>canvasTex(256,256,(c,w,h)=>{
  const random=rng(3919+b*13),stops=irisColours[b]
  c.translate(w*.5,h*.5)
  const gradient=c.createRadialGradient(0,0,0,0,0,128)
  ;[0,.331,.733,1].forEach((at,i)=>gradient.addColorStop(at,stops[i]))
  c.fillStyle=gradient;c.fillRect(-128,-128,256,256)
  const amber=b===0||b===3
  const raised=amber?'#f8dc9673':'#d99c6027'
  const trench=amber?'#36211148':'#1608033b'
  for(let i=0;i<895;i++){
   const a=TAU*random(),s=6+random()*54,l=s+(119-s)*(.375+random()*.66)
   c.strokeStyle=i%3?trench:raised
   c.lineWidth=.34+random()*1.14
   c.beginPath();c.moveTo(Math.cos(a)*s,Math.sin(a)*s)
   const m=a+.052*(random()-.5),y=(s+l)*.5
   c.quadraticCurveTo(Math.cos(m)*y,Math.sin(m)*y,Math.cos(a+.016)*l,Math.sin(a+.016)*l)
   c.stroke()
  }
 }))
}

export function eyeSurface(parent,side,r,b,axial=false){
 const gaze={value:new T.Vector4(0,0,aperture[b],0)}
 const veil={value:new T.Vector4(0,0,0,side)}
 const lens=mat(0xffffff,.231,.004,{map:iris(b),side:T.DoubleSide})
 lens.customProgramCacheKey=()=>'cornea-fovea'
 lens.onBeforeCompile=s=>{
  s.uniforms.gaze=gaze;s.uniforms.veil=veil
  s.vertexShader='uniform vec4 gaze;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ntransformed.z-=max(0.,position.z)*gaze.w*.287;')
  s.uniforms.rimTone={value:C(lids[b])}
  s.fragmentShader='uniform vec4 gaze;uniform vec4 veil;uniform vec3 rimTone;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
     vec2 orbital=vMapUv;
     float radius=length(orbital);
     float aa=clamp(.65*fwidth(radius),.006,.25);
     float span=sqrt(max(0.,1.0-orbital.x*orbital.x));
     float slant=.039*veil.w*orbital.x;
     float dome=.087*span*span;
     // Active blinks are led by the upper lid. The lower lid rises
     // slowly at rest and follows the upper one during a quick blink.
     float seam=(veil.y-veil.x)*span+dome+slant;
     float openEye=(1.-gaze.w)*span;
     float lower=seam-openEye*1.071-orbital.y;
     float upper=orbital.y-seam-openEye*.826;
     float underLid=max(radius-1.0,max(lower,upper));
     float cover=max(smoothstep(-aa,aa,underLid),smoothstep(.955,.996,gaze.w));
     // The thin third lid sweeps from the nasal side a fraction ahead
     // of the opaque lid and catches a very narrow glint at its edge.
     float edge=veil.w*orbital.x+.209*orbital.y+.14*orbital.y*orbital.y;
     float slip=edge-(1.14-veil.z*2.293);
     float film=smoothstep(-aa-.016,aa+.016,slip)*smoothstep(.0,.13,veil.z);
     float border=(1.-smoothstep(.009,.051+aa,abs(slip)))*film;
     vec2 d=orbital-gaze.xy;
     d.x+=.12*orbital.x*dot(d,d);
     float zoom=length(d);
     float crypt=.011*sin(22.*d.x+6.*d.y)*cos(14.*d.y-8.*d.x);
     zoom+=crypt*(1.-smoothstep(.0,.244,aa));
     float ring=clamp((zoom-gaze.z)/(.988-gaze.z),0.,1.);
     vec3 irisColour=texture2D(map,.5+.49*d*ring/max(.001,zoom)).rgb;
     vec3 dark=vec3(.0019,.0013,.0013);
     irisColour*=.84+.221*smoothstep(.119,.462,ring);
     vec3 colour=mix(dark,irisColour,smoothstep(gaze.z-aa,gaze.z+aa,zoom));
     colour=mix(colour,dark,smoothstep(.894,.991,zoom));
     colour*=1.-.57*smoothstep(-.113,.864,orbital.y);
     colour*=.438+.562*smoothstep(.008,.277,-underLid);
     vec3 mist=vec3(.132,.157,.148)+colour*.683;
     colour=mix(colour,mist,.443*film)+vec3(.137,.156,.118)*border;
     float detail=1.-smoothstep(.036,.16,aa);
     float fold=underLid+.014*sin(21.*orbital.x+orbital.y*9.1);
     float creases=sin(orbital.x*32.+orbital.y*42.)*.062*sin(orbital.y*22.);
     creases+=.07*cos(44.*fold)*smoothstep(.072,.18,underLid);
     float seamShade=.193+.69*smoothstep(-.025,.146,underLid);
     vec3 lid=rimTone*(seamShade+detail*creases-.16*smoothstep(.091,.288,underLid));
     lid*=1.-.154*smoothstep(.024,.593,orbital.y);
     float closed=smoothstep(.71,.97,gaze.w);
     float crease=1.-smoothstep(.017,.048+aa,abs(orbital.y-seam));
     lid*=1.-.873*closed*crease*(1.-smoothstep(.674,.951,radius));
     diffuseColor.rgb=mix(colour,lid,cover);
    `)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.845,cover);')
   .replace('#include <opaque_fragment>',`
     // A curved highlight of the sky on the moist cornea. Only the
     // central catchlight stays legible at a normal playing distance.
     vec3 ray=reflect(-normalize(vViewPosition),normal);
     float arc=smoothstep(.18,.61,ray.y)*(1.-smoothstep(.28,.934,length(ray.xy)));
     vec2 skyPoint=ray.xy-vec2(-.291,.494);
     skyPoint.y+=.414*skyPoint.x;
     float spot=1.-smoothstep(.0008,.012+aa*aa,dot(skyPoint,skyPoint*vec2(.73,1.67)));
     vec3 reflection=vec3(.019,.032,.061)*arc+vec3(1.,.945,.849)*(.282*spot);
     vec2 clear=orbital-.189*ray.xy-vec2(.136,.209)-.417*gaze.xy;
     clear.y+=.384*clear.x;
     float glow=dot(clear,clear*vec2(.74,1.328));
     float star=1.-smoothstep(.0009,.008+.331*aa*aa,glow);
     star+=.068*(1.-smoothstep(.009,.049,glow));
     vec2 point=clear+vec2(.208,.027);
     star+=.17*(1.-smoothstep(.0005,.003+.228*aa*aa,dot(point,point)));
     float sky=smoothstep(-.17,.54,orbital.y+.08*sin(4.21*orbital.x))*(1.-smoothstep(.446,.982,radius));
     vec3 skylight=vec3(.016,.022,.035)*sky+.626*vec3(1.,.989,.917)*star;
     outgoingLight+=(reflection*max(0.,ray.z)+skylight)*(1.-.387*film)*(1.-cover)*(1.-smoothstep(.72,.989,radius));
     #include <opaque_fragment>
    `)
 }
 // The cornea is convex. The outer annulus descends into the eye socket.
 const shell=corneas.get(r)||grid(48,17,(u,v)=>{
   const d=v*1.272,a=TAU*u
   const z=.247-.179*d*d-.338*T.MathUtils.smoothstep(d,.945,1.275)
   const x=d*Math.cos(a),y=d*Math.sin(a)
   return {p:[x*r,y*r,z*r],uv:[x,y]}
 },true)
 if(!corneas.has(r))corneas.set(r,tiered(shell,[[48,17]]))
 const cornea=mesh(parent,shell,lens)
 if(!axial)cornea.rotation.y=side*Math.PI*.5
 cornea.castShadow=false;cornea.receiveShadow=false
 return {pivot:parent,eye:parent,lens:cornea,e:cornea,side,gaze,veil}
}

const {smoothstep,damp}=T.MathUtils
const {abs,min,max,cos,sin}=Math
const shutter=t=>smoothstep(t,0,.043)*(1-smoothstep(t,.057,.142))
const fringe=t=>smoothstep(t,0,.033)*(1-smoothstep(t,.053,.105))

function blinkAt(bird,t,peck,dt){
 const h=bird.disposition,m=bird.manner
 const {preen,nibble}=bird.pose
 const time=t+bird.phase*3.21
 const cycle=(time*[.923,1.103,1.172,.994,1.07][bird.b])%14.63
 const d=min(abs(cycle-1.87),abs(cycle-5.09),abs(cycle-5.397),abs(cycle-10.121))
 const primary=1-smoothstep(d,.016,.083)
 const sleepy=m.nap*(.994+.006*cos(t*2.7+bird.phase))
 const shiver=m.puff
 const awake=max(primary,.812*shutter(t-h.dart),h.eyelid,shutter(t-(bird.actions.blink??-12)))
 const preening=max(preen*(.189+.581*nibble),bird.duet?.rest||0,bird.duet?.kiss||0)
 const gust=bird.pose.r?.flow
 const squint=gust?(.073*gust.dive+.042*gust.pressure*gust.active+.029*abs(gust.rudder)):0
 const guard=max(squint,bird.pose.weather.guard,bird.pose.load.blink,awake,.854*smoothstep(peck,.641,.976),bird.nut?.cover||0,bird.care?.blink||0,.59*shiver)
 const slow=max(sleepy,bird.scratch?.blink||0,.924*m.yawn,.937*preening)
 const closed=max(slow,guard)
 const delayed=bird.lower=damp(bird.lower||0,slow,slow>(bird.lower||0)?23:12,dt)
 const lid=bird.blink=max(closed,.81*delayed)
 const film=bird.film=max(fringe(t-h.dart),primary,.946*guard,.757*preening)
 const balance=.242+.344*smoothstep(max(delayed,slow)-guard*.287,0,.857)
 const leading=bird.quick=lid*(1-balance)
 const lower=lid-leading
 bird.follower=damp(bird.follower??leading,leading,84,dt)
 bird.lowerFollower=damp(bird.lowerFollower??lower,lower,70,dt)
 bird.filmFollower=damp(bird.filmFollower??film,film,74,dt)
 return lower
}
export function updateEyes(bird,t,dt,peck){
 const lower=blinkAt(bird,t,peck,dt)
 const h=bird.disposition
 const interest=max(bird.pose.load.aim,bird.duet?.touch||0,bird.meet||0,peck,bird.nut?.focus||0,bird.pose.call,bird.pose.love,bird.manner.cling.lock,h.focus)
 // A short bout of pupil pinning accompanies an alert, a call or
 // social contact. Sun conures and lovebirds keep much darker eyes.
 const latency=[.177,.088,.061,.215,.081][bird.b]
 const pin=latency*interest*(.686+.246*sin(t*19.583+bird.phase)+.173*sin(t*10.903))
 const target=clamp(aperture[bird.b]-pin+.021*sin(1.84*t+bird.phase)+.152*h.drop,.24,.816)
 const pupil=bird.pupil=damp(bird.pupil??target,target,17.1,dt)
 const turn=bird.glance[1]+bird.sight+h.yaw
 const look=bird.glance[0]+bird.incline
 const lead=clamp((bird.target[1]||0)-bird.glance[1],-.31,.31)
 const lag=clamp((bird.eyeYaw??turn)-turn,-.27,.27)
 bird.eyeYaw=damp(bird.eyeYaw??turn,turn,16,dt)
 const glance=clamp(.084*turn+.174*lead*(1-bird.air)*(1-bird.pose.load.look)+.229*lag,-.124,.124)
 const nod=clamp(.068*(bird.nut?.toss||0)+look*.073-.046*peck,-.091,.084)
 for(const {gaze,side,veil} of bird.eyes){
  const first=side*(bird.phase>Math.PI?1:-1)>0
  const u=first?bird.quick:bird.follower,l=first?lower:bird.lowerFollower
  const echo=first?bird.film:bird.filmFollower
  const shut=clamp(u+l,0,1)
  const skim=.013*sin(t*2.231+side)*interest
  gaze.value.set(glance+.018*interest*side+skim,nod,pupil,shut)
  veil.value.set(u,l,echo,side)
 }
}
