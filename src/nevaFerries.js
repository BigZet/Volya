// Low passenger launches. Their roofs fit under all three spans of the Neva
// bridges, including the feather clearance of a bird riding on top.
import * as T from 'three'
import {C,flat,group,mat,PI,rng,TAU} from './geo'
import {saturate,tile} from './details'
import {fbm} from './land'
import {coords,Panorama} from './nevaMesh'
import {boatAt,ferries} from './nevaRoutes'
import {centred,scuff} from './nevaSigns'

const cream=0xe8e4d7,navy=0x213952,gold=0xe0b472,trim=0x24343a
const colors=[0x19405d,0x317071,0x2e5244,0xb24532,0x254457,0x26777c,0xb44429,0x304553]
const moored={name:'Окунь',width:1.854,length:4.38,deck:1.918}
function launchAtlas(){
 const canvas=tile('river/fleet',(c,W,H)=>{
  const r=rng(53171)
  c.fillStyle='#e7e5d8';c.fillRect(0,0,W,H)
  for(const [i,f] of [...ferries,moored].entries()){
   const x=i%2*512,y=(i>>1)*96
   c.fillStyle='#244057';c.fillRect(x,y,512,96)
   c.fillStyle='#d4b47f';c.fillRect(x,82+y,512,4)
   centred(c,f.name.toUpperCase(),x+256,y+44,451,51,'#fff2d4','Georgia','bold',true)
  }
  for(let i=0;i<8;i++){
   const x=i%4*256,y=384+(i>>2)*256
   c.save()
   c.translate(x,y)
   c.beginPath();c.rect(0,0,256,256);c.clip()
   const glass=c.createLinearGradient(0,0,0,256)
   glass.addColorStop(0,'#2b434d');glass.addColorStop(.33,'#74909b')
   glass.addColorStop(.46,'#425962');glass.addColorStop(.9,'#10232a')
   c.fillStyle=glass;c.fillRect(0,0,256,256)
   for(let j=0;j<6;j++){
    let u=48*j
    c.fillStyle='rgba(16,42,51,.29)'
    c.fillRect(u,78+r()*51,47,160)
    c.fillStyle='rgba(242,218,164,.25)'
    for(let k=0;k<4;k++)c.fillRect(u+7+k*9,130,5,11)
   }
   for(let j=0;j<2;j++){
    let u=r()*173+48,v=112+r()*58
    c.fillStyle='#192932'
    c.beginPath();c.arc(u,v,21+r()*8,0,TAU);c.fill()
    c.beginPath();c.ellipse(u+7,v+77,48,52,0,0,TAU);c.fill()
   }
   c.strokeStyle='rgba(190,212,222,.124)';c.lineWidth=25
   c.beginPath();c.moveTo(174,0);c.lineTo(42,260);c.stroke()
   c.fillStyle='#172733';c.fillRect(0,224,256,32)
   c.restore()
  }
  scuff(c,W,H,393,.092)
 },1024,1024)
 const material=mat(0xffffff,.278,.197,{map:canvas,vertexColors:true})
 material.userData.shadow=false
 return material
}
function foamMaterial(w){
 const map=tile('river/wake',(c,W,H)=>{
  const next=rng(5819)
  const data=c.createImageData(W,H)
  for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++){
   const u=x/(W-1),v=Math.abs(y/(H-1)-.5)*2
   const crest=fbm(x*.041,y*.117,4)
   const sun=next()*.379
   const turbulence=saturate(.243+.642*crest+sun)
   const power=saturate(1-v*v)*turbulence*saturate(u*7)*saturate(11*(1-u))
   data.data[k++]=204;data.data[k++]=229;data.data[k++]=219;data.data[k++]=Math.round(255*power)
  }
  c.putImageData(data,0,0)
 },512,96)
 const material=flat(0xf6fff9,{map,transparent:true,opacity:.69,side:T.DoubleSide,depthWrite:false})
 material.userData.shadow=false
 const time={value:0}
 material.onBeforeCompile=s=>{
  s.uniforms.wakeTime=time
  s.fragmentShader='uniform float wakeTime;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float streak=texture2D(map,vec2(fract(vMapUv.x+.41*wakeTime),vMapUv.y)).a;
    diffuseColor.a*=.74+1.46*streak;
  `)
 }
 material.customProgramCacheKey=()=>'wakeSplash'
 w.tick(t=>time.value=t)
 return material
}
function wake(p,m,f){
 const y=-f.deck+.319
 const r=f.width*.487
 p.floor(-7.1,y,0,7.12,1.976,m.foam,0xffffff,coords())
 for(let side of [-1,1]){
  const shade=0xffffff
  p.quad(m.foam,shade,p.point(-11.3,y+.001,side*(r+4.827)),p.point(3.66,y+.001,side*(r-.233)),
   p.point(3.69,y+.001,side*(r-.74)),p.point(-11.34,y+.001,side*(r+2.793)),coords())
  p.quad(m.foam,shade,p.point(-3.87,y+.002,side*(r+.691)),p.point(3.779,y+.002,side*(r-.136)),
   p.point(3.771,y+.002,side*(r-.816)),p.point(-3.924,y+.002,side*(r-.226)),coords())
 }
}
function hull(p,m,f,color){
 const r=f.width*.5+.128
 // Sections run from stern to stem. Keel, bevel, antifouling boot,
 // painted clinkers, rub rail and coaming each have their own contour.
 const rows=[[-3.877,.854,-.843],[-3.576,.913,-.886],[-2.664,1,-.921],[1.757,1,-.921],[2.533,.93,-.876],[3.183,.791,-.801],[3.818,.473,-.672],[4.181,.231,-.598],[4.43,.006,-.56]]
 const layers=[[-2.061,.453,trim],[-1.718,.769,0x742c23],[-1.523,.873,color],[-1.392,.921,cream],[-1.35,.935,color],[-1.017,.982,trim],[-.983,1,trim],[-.894,.983,gold],[-.843,.981,cream]]
 for(let side of [-1,1]){
  let path=null
  for(let [x,b,top] of rows){
   const strip=layers.map(([h,k])=>p.point(x+(h+2)*Math.max(0,x-2.72)*.087,
     h+(h+2.061)/1.218*(top+.843),side*b*r*k))
   const crown=strip.at(-1)
   strip.push([crown[0],crown[1],0])
   if(path){
    for(let j=0;j<strip.length-1;j++){
     const face=[path[j],strip[j],strip[j+1],path[j+1]]
     if(side<0)face.reverse()
     p.quad(j===strip.length-2?m.wood:m.sheet,layers[j][2],...face)
    }
   }else{
    for(let j=0;j<strip.length-2;j++){
     const face=[strip[j],strip[j].slice(),strip[j+1].slice(),strip[j+1]]
     face[1][2]=0;face[2][2]=0
     if(side>0)face.reverse()
     p.quad(m.sheet,layers[j][2],...face)
    }
   }
   path=strip
  }
  for(let j=0;j<=6;j++){
   const x=j*.838-3.648,z=side*r*.928
   p.pole([x,-.916,z],[x,-.557,z],.016,m.cast,cream,5)
   if(j>0)p.pole([x-.847,-.557,z],[x+.014,-.557,z],.021,m.cast,cream,5)
  }
  let rail=[1.38,-.557,side*r*.928]
  for(let [x,b,top] of rows.slice(4)){
   let z=b*r*side*.893
   let pos=[x+.103,top+.345,z]
   p.pole([x+.104,top,z],pos,.021,m.cast,cream,5)
   p.pole(rail,pos,.024,m.cast,cream,5)
   rail=pos
  }
  for(let x of [-3.143,-1.444,1.371]){
   const z=(x< -3?r*.937:r)*side
   p.pole([x,-.567,z],[x,-.934,z+side*.063],.011,m.cast,0xd2b77b,4)
   p.pole([x,-1.37,z+side*.087],[x,-.953,z+side*.074],.092,m.sheet,0xe2e0c6,7,.092,true)
   p.pole([x,-1.451,z+side*.088],[x,-1.351,z+side*.087],.032,m.sheet,navy,7,.092,true)
   p.pole([x,-.964,z+side*.074],[x,-.911,z+side*.072],.092,m.sheet,navy,7,.031,true)
  }
 }
}
function launch(p,m,f,id){
 const roof=f.length,r=f.width*.5,col=colors[id]
 hull(p,m,f,col)
 p.box(0,-.459,0,roof-.45,.892,f.width-.092,m.sheet,cream)
 p.box(0,-.082,0,roof-.076,.142,f.width-.036,m.sheet,col)
 p.box(0,-.033,0,roof,.066,f.width,m.sheet,cream)
 for(let i=-4;i<=4;i++)p.box(0,.003,i*r*.198,roof-.341,.006,.024,m.sheet,0xb5b6ac,8)
 for(let side of [-1,1]){
  const q=p.cloneAt(0,side*(r-.042),side<0?PI:0)
  const count=6,span=roof-.492
  for(let i=0;i<count;i++){
   const u=(i+.5)/count-.5,n=(i+id+(side<0?3:0))%8
   q.plane(u*span,-.411,.008,span/count-.079,.486,m.cabin,0xffffff,coords(n%4*.25+.006,1-(2.5+(n>>2))*.25+.006,.238,.238))
   q.box(u*span,-.674,.027,span/count-.035,.024,.054,m.cast,col,15)
  }
  q.box(0,-.786,.011,span+.143,.178,.07,m.sheet,col)
  q.plane(0,-.784,.048,1.385,.173,m.cabin,0xffffff,coords(id%2*.5+.003,1-((id>>1)+1)*96/1024+.002,.494,.09))
  const ends=p.cloneAt(side*(roof*.5-.223),0,side*PI*.5)
  for(let k of [-1,1]){
   ends.plane(k*r*.411,-.427,.009,r*.737,.519,m.cabin,0xffffff,coords(.261,.137,.229,.226))
   ends.box(k*r*.411,-.699,.012,r*.795,.027,.032,m.sheet,trim)
  }
  ends.box(0,-.782,.027,1.117,.136,.053,m.sheet,navy)
  ends.plane(0,-.781,.056,1.113,.128,m.cabin,0xffffff,coords(id%2*.5+.003,1-((id>>1)+1)*96/1024+.002,.494,.09))
 }
 // Rolled canvas, mooring cleats, bow lantern and aft signal flag.
 p.pole([3.049,-.791,0],[3.049,-.422,0],.059,m.cast,navy,6)
 p.pole([3.049,-.432,0],[3.049,-.324,0],.094,m.sheet,cream,8,.091,true)
 p.pole([3.049,-.322,0],[3.049,-.282,0],.098,m.cast,gold,8,.067,true)
 p.pole([-3.681,-.87,0],[-3.873,.032,0],.018,m.cast,gold,7)
 for(let i=0;i<3;i++){
  let y=-.023-i*.091
  const shade=[0xf2f1ec,0x2354a6,0xb92a2d][i]
  for(let k=0;k<5;k++){
   const pt=(j,d)=>p.point(-3.854-j*.099-d*.019,y-d*.092-.02*Math.sin(j*.76),.052*Math.sin(j*1.68))
   p.quad(m.sheet,shade,pt(k,0),pt(k+1,0),pt(k+1,1),pt(k,1))
   p.quad(m.sheet,shade,pt(k,1),pt(k+1,1),pt(k+1,0),pt(k,0))
  }
 }
 p.box(-3.141,-.757,0,.591,.203,1.634,m.wood,0xd1a976)
 p.box(-3.321,-.534,0,.146,.311,1.65,m.wood,col)
 p.pole([2.79,-.857,-.487],[2.79,-.851,.497],.071,m.sheet,0xb99a69,8,.07,true)
}
export function boats(w,m){
 m.cabin=launchAtlas()
 m.foam=foamMaterial(w)
 w.boats=ferries.map((f,id)=>{
  const q=new Panorama()
  launch(q,m,f,id)
  wake(q,m,f)
  const obj=q.flush(w.live,{name:'Катер «'+f.name+'»',cast:false})
  obj.rotation.y=f.speed<0?PI:0
  let entry={...f,obj}
  w.tick((t,dt,s,p,now)=>{
   const [x,y,z]=boatAt(id,now)
   obj.position.set(x,y,z)
   entry.deck=y
   obj.visible=obj.position.distanceToSquared(p)<214**2
  })
  return entry
 })
 const q=new Panorama()
 launch(q,m,moored,7)
 const fixed=q.flush(w.scene,{name:'Рейдовый катер у причала'})
 fixed.position.set(53.101,moored.deck,36.165)
 w.hit(53.101,1.051,36.165,moored.length,2*moored.deck-2.102,moored.width)
 w.hit(53.286,.541,36.165,7.771,.921,1.93)
 w.perch([51.187,moored.deck,36.165],[55.123,moored.deck,36.165],'Крыша катера')
 const shore=new Panorama()
 for(let x of [51.731,54.688]){
  shore.pole([x,1.102,35.164],[x-.191,2.296,34.636],.023,m.sheet,0xcbb180,5)
  shore.pole([x-.191,2.232,34.636],[x-.191,2.429,34.636],.068,m.cast,trim,8,.054)
  shore.pole([x-.191,2.418,34.636],[x-.191,2.46,34.636],.09,m.cast,trim,8,.092,true)
 }
 shore.flush(w.scene,{name:'Швартовы'})
}
