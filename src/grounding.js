import * as T from 'three'
import {group,plane} from './geo'
import {ankle,sideUnit,deepUnit} from './footwork'

// The broad contact shadow shows clearance during the last few beats of
// a landing. Narrow lobes under each digit move with alternating steps.
export function grounding(parent,actor,height){
 const root=group(parent)
 const b=actor.b
 const aspect=actor.b===0||actor.b===1?1.56:1
 const pads=[new T.Vector4(),new T.Vector4()],info=new T.Vector2()
 const extent=new T.Vector4(0,0,9,9),axis=new T.Vector2(1,0),lip=new T.Vector3(0,0,9)
 const m=new T.ShaderMaterial({
  uniforms:{stepFeet:{value:pads},clearance:{value:info},extent:{value:extent},deckAxis:{value:axis},lip:{value:lip}},
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec2 pt;
    void main(){pt=(uv-vec2(.5,.7))*vec2(1.29,-2.154);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`varying vec2 pt;
   uniform vec4 stepFeet[2];
   uniform vec2 clearance;
   uniform vec4 extent;
   uniform vec2 deckAxis;
   uniform vec3 lip;
   float oval(vec2 p,vec2 w){
    vec2 q=p/w;
    return exp(-dot(q,q));
   }
   void main(){
    float low=clearance.x;
    float d=oval(pt-vec2(0.,.061),vec2(.247,.398)+.185*low);
    float keel=.278*d+.097*oval(pt-vec2(0.,.334),vec2(.148,${(.261*aspect).toFixed(3)}));
    float pads=0.;
    for(int i=0;i<2;i++){
     vec4 foot=stepFeet[i];
     float c=cos(foot.w),s=sin(foot.w);
     vec2 sole=mat2(c,s,-s,c)*(pt-foot.xy);
     float contact=.397*oval(sole,vec2(.046,.089))+.134*oval(sole,vec2(.091,.134));
     vec2 toe=vec2(abs(sole.x)-.027,sole.y+.062);
     pads+=foot.z*(contact+.128*oval(toe,vec2(.014,.036)));
    }
    float occ=(keel+pads*max(0.,1.-low*4.))*clearance.y;
    vec2 edge=smoothstep(vec2(.019),vec2(.151),vec2(.645,1.077)-abs(pt-vec2(0.,.431)));
    vec2 deck=mat2(deckAxis.x,-deckAxis.y,deckAxis.y,deckAxis.x)*pt+extent.xy;
    edge*=smoothstep(vec2(.0),vec2(.035),extent.zw-abs(deck));
    edge.x*=smoothstep(.0,.022,lip.z-dot(pt,lip.xy));
    gl_FragColor=vec4(.066,.045,.026,min(occ,.782)*edge.x*edge.y);
   }`
 })
 const o=plane(root,0,0,.431*height,1.29*height,2.154*height,m)
 o.rotation.x=-Math.PI/2;o.renderOrder=1
 root.visible=false
 root.place=(position,yaw,delta,surface)=>{
   root.visible=delta>-.02&&delta<height*1.09
   if(!root.visible)return
   lip.set(0,0,9)
   if(surface){
    // Clip the lobes to the roof, not to the bird. A turn in place must
    // rotate the toes without bringing a strip of shadow over the edge.
    const r=surface.yaw,t=yaw-r,c=Math.cos(r),s=Math.sin(r)
    const x=position.x-surface.x,z=position.z-surface.z
    root.rotation.set(surface.pitch,r,surface.roll,'YXZ')
    root.rotateY(t)
    axis.set(Math.cos(t),Math.sin(t))
    extent.set((surface.dx+x*c-z*s)/height,(surface.dz+x*s+z*c)/height,surface.width/height,surface.depth/height)
   }else{
    root.rotation.set(0,yaw,0,'YXZ')
    extent.set(0,0,9,9)
    const support=actor.sway
    if(support&&!support.flat)root.quaternion.multiply(support.angle)
    if(support?.lip<.35)lip.set(-Math.sin(support.lipYaw),-Math.cos(support.lipYaw),support.lip/height)
   }
   root.position.copy(position);root.position.y+=.0025-Math.max(0,delta)
   const m=actor.manner
   const f=Math.max(0,delta/height)+(m?.hop||0)
   info.set(f,Math.exp(-3.06*f))
   // Each foot can now be planted in world space independently, even
   // through a pivot. Use the same targets as the leg IK and its units.
   for(let i=0;i<2;i++){
    const leg=m?.legs?.[i],side=i?1:-1
    const x=(side*ankle[b]+sideUnit[b]*(leg?.x||0))/height
    const z=deepUnit[b]*(leg?.z||0)/height
    const free=Math.max(leg?.lift||0,leg?.rest||0,leg?.tuck||0,leg?.hold||0)
    pads[i].set(x,z,Math.max(0,1-1.42*free),leg?.yaw||0)
   }
 }
 return root
}
