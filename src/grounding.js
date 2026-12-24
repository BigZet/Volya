import * as T from 'three'
import {group,plane} from './geo'

// The broad contact shadow shows clearance during the last few beats of
// a landing. Narrow lobes under each digit move with alternating steps.
export function grounding(parent,actor,height){
 const root=group(parent)
 const stance=[.038,.024,.023,.023,.023,.012][actor.b]/height
 const aspect=actor.b===0||actor.b===1?1.56:1
 const phase=new T.Vector4(),info=new T.Vector2()
 const m=new T.ShaderMaterial({
  uniforms:{stepFeet:{value:phase},clearance:{value:info}},
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec2 pt;
    void main(){pt=(uv-vec2(.5,.7))*vec2(1.29,-2.154);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`varying vec2 pt;
   uniform vec4 stepFeet;
   uniform vec2 clearance;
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
     float k=i==0?-1.:1.;
     float lifted=max(0.,k*stepFeet.z);
     vec2 sole=pt-k*vec2(stepFeet.x+${stance.toFixed(4)},stepFeet.y);
     pads+=(1.-lifted)*(.347*oval(sole,vec2(.057,.115))+.163*oval(sole,vec2(.092,.138)));
    }
    float occ=(keel+pads*max(0.,1.-low*4.))*clearance.y;
    gl_FragColor=vec4(.066,.045,.026,min(occ,.782));
   }`
 })
 const o=plane(root,0,0,.431*height,1.29*height,2.154*height,m)
 o.rotation.x=-Math.PI/2;o.renderOrder=1
 root.visible=false
 root.place=(position,yaw,delta)=>{
   root.visible=delta>-.02&&delta<height*1.09
   if(!root.visible)return
   root.rotation.y=yaw
   root.position.copy(position);root.position.y+=.0025-Math.max(0,delta)
   const f=Math.max(0,delta/height)
   info.set(f,Math.exp(-3.06*f))
   const p=actor.pose
   if(!p)return
   const sign=actor.b===0?-1:1
   phase.set(sign*p.stepX*.067,sign*p.stepZ*.119,sign*p.step,0)
 }
 return root
}
