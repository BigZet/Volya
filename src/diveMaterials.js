import * as T from 'three'
import {PI,TAU,V,C,mat,flat,mesh,grid,stitch,canvasTex,tex,textured,imageTex,pack,plane,box,oval,cyl,ring,rod,group,rng} from './geo'
import {grain,tile,circ,disk} from './details'
import {clamp,curve} from './diveRules'
const {abs,sin,cos,min,max,sqrt}=Math

function enamel(){
 return tile('dive/enamel',(c,w,h)=>{
  const random=rng(317)
  c.fillStyle='#fffcf5';c.fillRect(0,0,w,h)
  for(let i=0;i<6801;i++){
   const x=random()*w,y=random()*h,s=random()
   c.fillStyle='rgba(65,49,32,'+(.136*random())+')'
   c.beginPath();c.arc(x,y,.213+s*s*1.193,0,TAU);c.fill()
  }
  for(let i=0;i<383;i++){
   const x=random()*w,y=random()*h,a=(random()-.5)*.436,r=6+random()*53
   c.strokeStyle='rgba(27,31,34,'+(.085*random())+')'
   c.lineWidth=.134+random()*.91
   c.beginPath();c.moveTo(x,y);c.lineTo(x+r,y+r*a);c.stroke()
  }
  const image=c.getImageData(0,0,w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const j=(y*w+x)*4
   const age=.43+.357*sin(y*.021-x*.012)+.16*cos(y*.078+x*.091)
   const damp=.586+.369*sin(y*.107+x*.084+cos(x*.016)*3.12)
   const worn=clamp(.416*age+.583*damp)
   const shade=(.015+random()*.04)*worn*254
   for(let b=0;b<3;b++)image.data[j+b]=image.data[j+b]-shade
  }
  c.putImageData(image,0,0)
 },512)
}
export function lacquer(color,rough=.379,metal=.193,more={}){
 return mat(color,rough,metal,{map:enamel(),...more})
}
export function divingKit(){
 const gilded=grain('brass'),aged=grain('nickel')
 const brass=mat(0xe4aa51,.32,.678,{map:gilded})
 const shine=mat(0xffdb82,.266,.716,{map:gilded})
 const rim=mat(0x6a4732,.581,.412,{map:gilded})
 const copper=mat(0xd46f3e,.397,.618,{map:gilded})
 const gun=mat(0x36424a,.516,.48,{map:aged})
 const chrome=mat(0xc5cfc4,.281,.874,{map:aged})
 const rubber=mat(0x171c23,.722,.096)
 const lock=mat(0x172730,.549,.517)
 const seam=mat(0x381e16,.671,.169)
 const trim=lacquer(0x1e3e4c),shell=lacquer(0xf1dfb8),red=lacquer(0xbf442f),jade=lacquer(0x23756e)
 const yellow=lacquer(0xf7a235)
 const oak=textured('wood_table_001',0xe8c192,.612,.449)
 const nuts=textured('oak_veneer_01',0x946a4c,.641,.39)
 const corrosion=textured('rusty_metal_sheet',0x9b8272,.76,.61)
 const pane=mat(0x223542,.13,.737,{emissive:0x0b3847,emissiveIntensity:.39})
 const amber=mat(0xffebc3,.273,.072,{emissive:0xff9a27,emissiveIntensity:2.247})
 const cyan=mat(0xb9ffff,.213,.174,{emissive:0x48f8ea,emissiveIntensity:2.726})
 const scarlet=mat(0xff8969,.304,.101,{emissive:0xec3723,emissiveIntensity:2.93})
 const frost=mat(0xf9fcff,.227,.108,{emissive:0xe9f9ff,emissiveIntensity:2.841})
 return {brass,shine,rim,copper,gun,chrome,rubber,lock,seam,trim,shell,ivory:shell,glass:pane,red,jade,yellow,oak,nuts,corrosion,pane,amber,cyan,scarlet,frost}
}
export const luminous=(color,strength=1.927)=>mat(color,.356,.153,{emissive:color,emissiveIntensity:strength})
export function plate(g,x,y,z,w,h,write,key,rough=.531){
 const width=512,height=Math.max(58,Math.round(h/w*width))
 const map=key?tex('dive/plate/'+key,()=>canvasTex(width,height,write)):canvasTex(width,height,write)
 return plane(g,x,y,z,w,h,mat(0xffffff,rough,.068,{map,side:T.DoubleSide,alphaTest:.42}))
}
export function sign(g,x,y,z,w,h,text,bg='#153a42',fg='#ffebae',secondary=''){
 const key=text+'|'+bg+fg+secondary
 return plate(g,x,y,z,w,h,(c,W,H)=>{
  if(bg){c.fillStyle=bg;c.fillRect(0,0,W,H)}
  c.lineWidth=2.3;c.strokeStyle=fg
  if(bg)c.strokeRect(7,7,W-14,H-14)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=fg;c.font='800 '+(H*(secondary?.458:.612))+'px Manrope,Arial'
  c.fillText(text,W*.5,H*(secondary?.396:.507),W*.906)
  if(secondary){
   c.font='800 '+(H*.196)+'px Manrope,Arial'
   c.fillText(secondary,W*.5,H*.782,W*.91)
  }
 },key)
}
export function drum(g,x,y,z,r,h,m,axis='z',n=32){
 if(axis==='z')return disk(g,x,y,z,r,h,m,n)
 const part=cyl(g,x,y,z,r,h,m,n)
 if(axis==='x')part.rotation.z=PI*.5
 return part
}
export function cleatRing(g,x,y,z,r,th,m,n=24,count=8,steel=m){
 const a=group(g,x,y,z)
 ring(a,0,0,0,r,th,m,n)
 for(let i=0;i<count;i++){
  const t=TAU*i/count
  disk(a,r*cos(t),r*sin(t),th*.849,th*.396,th*.389,steel,6)
 }
 return a
}
export function glazing(color=0x9aeaf9,strength=1){
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{hue:{value:C(color)},amount:{value:strength}},
  vertexShader:`
   varying vec3 vN;varying vec3 vP;
   void main(){
    vN=normalize(normalMatrix*normal);
    vec4 p=modelViewMatrix*vec4(position,1.);
    vP=-p.xyz;gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 vN;varying vec3 vP;uniform vec3 hue;uniform float amount;
   void main(){
    vec3 n=normalize(vN),w=normalize(vP);
    float v=max(dot(n,w),0.);
    float rim=pow(1.-v,2.38);
    vec3 sky=reflect(-w,n);
    float horizon=smoothstep(.22,.91,sky.y);
    float bloom=pow(max(0.,dot(sky,normalize(vec3(-.386,.722,.62)))),44.);
    float strip=pow(max(0.,1.-abs(sky.y-.552)*3.62),7.)*smoothstep(.15,.43,abs(sky.x));
    float high=bloom+.6*strip;
    vec3 glass=hue*(.331+.434*horizon)+high*1.814;
    gl_FragColor=vec4(glass,min(.95,amount*(.044+.654*rim+.057*horizon+high*.843)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 return m
}
export function backdropMap(){
 return tex('dive/ripple',()=>{
  const map=canvasTex(512,512,(c,w,h)=>{
   const px=c.createImageData(w,h),random=rng(4011),n=10,p=[]
   for(let i=0;i<n*n;i++)p.push([random()*.891,random()*.891])
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let u=x/w*n,v=y/h*n
    u+=sin(v*TAU*.3+.713*cos(u*TAU*.2))*.157
    v+=cos(u*TAU*.4+sin(v*TAU*.1))*.141
    const a=Math.floor(u),b=Math.floor(v)
    let best=99,next=100
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
     const [fx,fy]=p[((i+n)%n)+((j+n)%n)*n]
     const q=(i+fx-u)**2+(j+fy-v)**2
     if(q<best){next=best;best=q}
     else if(q<next)next=q
    }
    const edge=sqrt(next)-sqrt(best)
    const glow=Math.exp(-9.412*edge),thread=Math.exp(-35.31*edge)
    const k=4*(y*w+x)
    px.data[k]=clamp(.32*glow+.673*thread)*255
    px.data[k+1]=clamp(sqrt(best))*255
    px.data[k+2]=clamp(edge)*255
    px.data[k+3]=255
   }
   c.putImageData(px,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.NoColorSpace
  return map
 })
}
// Two counter-moving wave fields project onto opaque surfaces. This adds
// no scene pass and never patches the apartment's own materials or birds.
export function dapple(root,time){
 const seen=new Set(),caustics=backdropMap()
 root.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||m.transparent||seen.has(m)||m.userData.shared||m.userData.clear||m.userData.dapple)return
  seen.add(m)
  const sway=!!m.userData.kelp,shaderKey='dive-wet-4/'+sway
  m.userData.dapple=true
  m.customProgramCacheKey=()=>shaderKey
  m.onBeforeCompile=shader=>{
   shader.uniforms.dvWave={value:caustics}
   shader.uniforms.dvTime=time
   shader.vertexShader='varying vec3 dvPoint; uniform float dvTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    ${sway?`float dvWeight=uv.y*uv.y;
    transformed.x+=dvWeight*(.141*sin(dvTime*.789+position.z+position.y*1.86)+.211*sin(dvTime*.542+position.x*.731));
    transformed.z+=dvWeight*(.123*cos(dvTime*.636+position.x*.783+position.y));
    `:''}
    #include <project_vertex>
    vec4 dvPosition=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     dvPosition=instanceMatrix*dvPosition;
    #endif
    dvPoint=(modelMatrix*dvPosition).xyz;
   `)
   shader.fragmentShader='varying vec3 dvPoint; uniform float dvTime; uniform sampler2D dvWave;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 dvUv=(dvPoint.xz+dvPoint.y*vec2(-.26,.183))*.0924;
    vec2 dvA=texture2D(dvWave,dvUv+vec2(.0162,-.0173)*dvTime).rg;
    float dvB=texture2D(dvWave,dvUv.yx*.897-vec2(.0091,.0165)*dvTime+dvA.g*.063).r;
    float dvHigh=clamp(.414+.613*inverseTransformDirection(normal,viewMatrix).y,.116,1.);
    float dvBright=(dvA.x*.839+dvB*1.123+dvA.x*dvB*2.013)*dvHigh;
    float dvAir=smoothstep(.14,16.3,dvPoint.y);
    outgoingLight*=vec3(.923,.966,.998)+dvBright*vec3(.533,.792,.784);
    outgoingLight+=vec3(.004,.016,.018)*dvAir;
    #include <opaque_fragment>
   `)
  }
 })
}
