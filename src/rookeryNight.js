import * as T from 'three'
import {V,C,PI,group,mesh,plane,dispose} from './geo'
import {Z,SEA,mix,ease,shade} from './rookeryRules'

// One sky and a shallow specular wash share the normal forest render.
// There is no second camera, capture target or additional shadow pass.
export function nightWatch(w){
 const groupNode=group(w.scene),scene=w.scene
 const moon={value:V(1,.293,.059).normalize()},clock={value:0},opacity={value:0}
 const sky=new T.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,side:T.BackSide,
  uniforms:{time:clock,moon,weight:opacity},
  vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
   }
  `,fragmentShader:`
   uniform float time;
   uniform float weight;
   uniform vec3 moon;
   varying vec3 direction;
   float random(vec2 p){
    vec3 n=fract(.1031*vec3(p.xyx));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p);
    vec2 f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(random(i),random(i+vec2(1.,0.)),f.x),mix(random(i+vec2(0.,1.)),random(i+vec2(1.)),f.x),f.y);
   }
   void main(){
    vec3 ray=normalize(direction);
    float h=max(.0,ray.y);
    float d=distance(ray,moon);
    vec3 dusk=vec3(.024,.067,.117)+vec3(.199,.072,.061)*pow(max(0.,ray.x),2.3);
    vec3 col=mix(dusk,vec3(.0072,.026,.067),smoothstep(.0,.463,h));
    col=mix(col,vec3(.002,.006,.023),smoothstep(.419,1.,h));
    vec2 cloud=ray.xz/(h+.093)*vec2(.762,1.363)+vec2(time*.00461,0.);
    float vapor=noise(cloud)*.68+noise(cloud*3.4)*.269+noise(cloud*11.)*.13;
    col+=.461*vec3(.163,.19,.272)*smoothstep(.493,.863,vapor)*smoothstep(.023,.213,h);
    vec2 pos=ray.xz/(h+.71)*472.;
    vec2 cell=floor(pos);
    float sp=random(cell),radius=length(fract(pos)-.5);
    float flash=.586+.414*sin(sp*547.+time*2.7);
    col+=vec3(.738,.922,1.)*(1.-smoothstep(.024,.271,radius))*step(.985,sp)*flash*smoothstep(.102,.424,h);
    col+=vec3(.223,.436,.736)*exp(-d*10.4)+vec3(.52,.744,1.03)*exp(-d*27.);
    float a=atan(ray.z-moon.z,ray.y-moon.y);
    vec2 uv=vec2(sin(a),cos(a))*d*93.;
    float crater=noise(uv)*.74+noise(uv*3.8)*.21+noise(uv*12.1)*.142;
    vec3 disc=vec3(.82,.92,1.043)*(.407+1.17*crater);
    col=mix(col,disc,1.-smoothstep(.044,.0453,d));
    gl_FragColor=vec4(col,weight);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 })
 const shell=mesh(groupNode,new T.SphereGeometry(1,28,21),sky)
 shell.frustumCulled=false;shell.renderOrder=-39
 shell.castShadow=shell.receiveShadow=false
 const glare=new T.ShaderMaterial({
  uniforms:{moon,time:clock,weight:opacity},transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 p;
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }
  `,fragmentShader:`
   varying vec3 p;
   uniform vec3 moon;
   uniform float time,weight;
   void main(){
    vec3 eye=cameraPosition-p;
    vec3 aim=normalize(vec3(-eye.x,eye.y,-eye.z));
    float spec=pow(max(0.,dot(aim,moon)),47.);
    vec2 v=p.xz;
    float choppy=sin(v.x*9.36+v.y*11.82-time*.78)+cos(v.x*1.643-v.y*3.166-time*1.776);
    float high=sin(v.x*31.+choppy*2.17+time*3.079)*.53+sin(v.x*18.-v.y*5.31+time*2.53)*.41;
    float low=sin(v.y*9.63+v.x*4.06+time*.816)+.6*cos(v.y*36.8-v.x*15.3+time*.767);
    float swell=.48+.31*sin(v.x*2.699+time*1.458+v.y*1.13)+.18*cos(v.y*5.89-time*1.4);
    float crest=spec*smoothstep(.117,.874,high+low*.353)*swell;
    float edge=1.-smoothstep(8.67,19.5,length(v-vec2(-18.24,70.63)));
    vec3 ink=vec3(.003,.031,.061)+vec3(.379,.861,1.28)*crest;
    float density=mix(.421,.917,crest);
    gl_FragColor=vec4(ink,weight*edge*density);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 })
 const veil=plane(groupNode,-18.24,SEA+.005,Z,42,42,glare)
 veil.rotation.x=-PI/2;veil.castShadow=veil.receiveShadow=false;veil.renderOrder=-1
 const skyLight=scene.children.find(o=>o.isHemisphereLight)
 const cool=C(0xb7d8ff),dim=C(0x446577),horizon=C(0x365574)
 groupNode.visible=false
 return {
  update(t,dt,p,on){
   const distance=Math.hypot(p.x+21.4,p.z-Z)
   const target=on?1-shade(14.55,24.38,distance):0
   const k=opacity.value=ease(opacity.value,target,dt,on?1.137:1.886)
   groupNode.visible=k>.005
   if(!groupNode.visible)return
   clock.value=t
   // The island's atmosphere resets these channels at the start of every frame.
   w.sun.intensity*=mix(1,.273,k)
   w.sun.color.lerp(cool,k)
   scene.fog.color.lerp(horizon,k)
   scene.fog.density+=.016*k
   scene.environmentIntensity*=mix(1,.368,k)
   skyLight.groundColor.lerp(dim,k)
   skyLight.intensity*=mix(1,.48,k)
  },
  dispose(){dispose(groupNode)}
 }
}
