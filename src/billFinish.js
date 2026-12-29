import * as T from 'three'
import {rng,tex} from './geo'

// Dry growth bands, fine longitudinal scoring and the occasional chip.
// One seeded, mip-filtered height field for the horn on every species.
// The transverse lines wrap across the culmen rather than stopping at
// the seam of a colour photograph.
function keratin(){
 return tex('bill/growth',()=>{
  const canvas=document.createElement('canvas'),s=512
  canvas.width=canvas.height=s
  const p=canvas.getContext('2d',{willReadFrequently:true}),r=rng(248)
  p.fillStyle='#777';p.fillRect(0,0,s,s)
  p.lineCap='round'
  for(let i=0;i<980;i++){
    const length=i<97?54+r()*208:6+r()*43
    const base=i<97?.079:r()<.32?1.968:.064
    const a=base+(r()-.5)*(i<97?.314:1.524)
    const x=r()*s,y=r()*s,u=Math.cos(a)*length,v=Math.sin(a)*length
    const bend=(r()-.5)*.136
    const width=i<97?.56+2.35*r():.32+1.03*r()
    const light=r()>.45
    p.lineWidth=width
    p.strokeStyle=light?'#f5edda':'#171410'
    p.globalAlpha=(i<97?.196:.107)+r()*(i<97?.164:.151)
    const ox=x+u*.48-v*bend,oy=y+v*.48+u*bend
    for(let nx=-s;nx<=s;nx+=s)for(let ny=-s;ny<=s;ny+=s){
      if(Math.min(x,x+u,ox)+nx>s+3||Math.max(x,x+u,ox)+nx< -3||
         Math.min(y,y+v,oy)+ny>s+3||Math.max(y,y+v,oy)+ny< -3)continue
      p.beginPath()
      p.moveTo(x+nx,y+ny)
      p.quadraticCurveTo(ox+nx,oy+ny,x+u+nx,y+v+ny)
      p.stroke()
    }
  }
  const bytes=p.getImageData(0,0,s,s).data,field=new Uint8Array(s*s)
  for(let i=0;i<field.length;i++)field[i]=bytes[4*i]+r()*9
  canvas.width=canvas.height=1
  const q=new T.DataTexture(field,s,s,T.RedFormat)
  q.wrapS=q.wrapT=T.RepeatWrapping
  q.magFilter=T.LinearFilter;q.minFilter=T.LinearMipmapLinearFilter
  q.anisotropy=4;q.generateMipmaps=true;q.needsUpdate=true
  return q
 })
}

const macaw=`
  float hMax=1.-smoothstep(-.207,-.187,birdLocal.z);
  hMax*=smoothstep(.428,.446,birdLocal.y)*(1.-smoothstep(.531,.541,birdLocal.y));
  // The lower jaw ends inside the outer edge of the upper one.
  float hLow=smoothstep(.444,.469,birdLocal.y)*(1.-smoothstep(.482,.503,birdLocal.y));
  hLow*=(1.-smoothstep(-.176,-.157,birdLocal.z))*(1.-smoothstep(.023,.16,max(raw.r,max(raw.g,raw.b))));
  float hasHorn=max(hMax,hLow);
  vec2 hCoord=birdLocal.zy+vec2(.222,-.514);
  float hWidth=birdLocal.x;
  vec2 hUv=vec2(.49+8.64*hWidth+1.87*hCoord.y-1.11*hCoord.x,
   .623+8.76*(hCoord.y-.3*hCoord.x)+.153*pow(abs(hWidth)*34.,1.7)+.031*sin(hWidth*89.));
  // Place the two nostrils directly on the scanned cere. As the upper
  // beak turns the raised edge remains flush with both sides of the skull.
  vec2 nares=birdLocal.zy+vec2(.2108,-.5416);
  float rimDistance=length(vec2(nares.x/.00427,(nares.y+.329*nares.x)/.00227));
  float rimAA=clamp(.65*fwidth(rimDistance),.047,.54);
  float sideOfCere=smoothstep(.006,.0096,abs(hWidth));
  float puncture=sideOfCere*(1.-smoothstep(.798-rimAA,.798+rimAA,rimDistance));
  float rimRise=sideOfCere*exp(-pow(abs(rimDistance-.997),2.)*9.51);
  float rimDepth=rimRise*.00069-.00088*puncture;
  float rollCere=birdLocal.y+3.01*(hWidth*hWidth)+.014*(birdLocal.z+.211);
  float bareSkin=smoothstep(.5337,.5382,rollCere)*(1.-smoothstep(.5463,.5485,rollCere));
  bareSkin*=1.-smoothstep(-.211,-.183,birdLocal.z);
  bareSkin*=1.-smoothstep(.017,.027,abs(hWidth));
  float cereNoise=sin(2247.*hWidth+1138.*birdLocal.z)*sin(1825.*nares.y);
  vec3 skinCere=vec3(.692,.497,.412)*(.731+.19*smoothstep(-.002,.007,nares.y)+.062*cereNoise);
  diffuseColor.rgb=mix(diffuseColor.rgb,skinCere,bareSkin);
  diffuseColor.rgb+=vec3(.057,.041,.035)*rimRise*(.9-271.*nares.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.0052,.0038),puncture);
`
const smaller=`
  vec2 hUv=vec2(.427+.0039*hornRest.x+.0018*hornRest.z,
      .43+.00373*hornRest.y-.00185*hornRest.z+.049*sin(.014*hornRest.x));
  float hasHorn=1.;
  float rimDepth=0.;
`
const gloss=`
  float hornHeight=texture2D(hornGrooves,hUv).r-.484;
  float buildup=texture2D(hornGrooves,vec2(hUv.x*.56,hUv.y*.914)+.317).r-.484;
  float keratinGrain=hornHeight+.43*buildup;
  vec3 worn=vec3(.328,.302,.273)*max(0.,keratinGrain-.059);
  diffuseColor.rgb+=hasHorn*(worn+diffuseColor.rgb*(keratinGrain*.97));
`
const surface=`
  // Tangents come from screen derivatives. Clamp the relief where
  // the depth gradient collapses at grazing angles and distant LODs.
  vec3 kDx=dFdx(-vViewPosition),kDy=dFdy(-vViewPosition);
  vec3 kU=cross(kDy,normal),kV=cross(normal,kDx);
  float kArea=dot(kDx,kU);
  float kDetail=.000206*hasHorn*keratinGrain+rimDepth;
  vec3 relief=(kU*dFdx(kDetail)+kV*dFdy(kDetail))*sign(kArea)/max(1.e-10,abs(kArea));
  normal=normalize(normal-relief*min(1.,.51/max(.001,length(relief))));
`
export function billFinish(shader,scan=false){
 shader.uniforms.hornGrooves={value:keratin()}
 let header='uniform sampler2D hornGrooves;\n'
 if(!scan){
   shader.vertexShader='varying vec3 hornRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhornRest=position;')
   header+='varying vec3 hornRest;\n'
 }
 shader.fragmentShader=header+shader.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(scan?macaw:smaller)+gloss)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,clamp(.524+hornHeight*.39,.462,.59),hasHorn);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+surface)
}
