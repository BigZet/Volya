// Diffuse room light is broadened through two scales of a voxelised occlusion field.
// It is baked once when entering the room. No full-screen render or temporal filter.
import * as T from 'three'
const W=364,H=50,D=120,N=W*H*D,unit=.08,origin=[-12.16,-.24,-4.8]
function filter(src,dst,a,b,c,da,db,dc,k){
 const inv=1/(2*k+1)
 for(let z=0;z<c;z++)for(let y=0;y<b;y++){
  let p=z*dc+y*db,v=src[p]*(k+1)
  for(let n=1;n<=k;n++)v+=src[p+n*da]
  for(let x=0;x<a;x++){
   dst[p+x*da]=v*inv
   v+=src[p+Math.min(x+k+1,a-1)*da]-src[p+Math.max(x-k,0)*da]
  }
 }
}
function blur(field,swap,k){
 filter(field,swap,W,H,D,1,W,W*H,k)
 filter(swap,field,H,W,D,W,1,W*H,k)
 filter(field,swap,D,W,H,W*H,1,W,k)
}
function store(field,buf,ch){
 for(let i=0;i<N;i++)buf[4*i+ch]=Math.min(255,field[i]*255+.5)
}
function volume(boxes){
 const field=new Float32Array(N),tmp=new Float32Array(N),bytes=new Uint8Array(N*4)
 function mark(x0,y0,z0,x1,y1,z1){
  x0=Math.max(0,Math.floor((x0-origin[0])/unit+.02))
  y0=Math.max(0,Math.floor((y0-origin[1])/unit+.02))
  z0=Math.max(0,Math.floor((z0-origin[2])/unit+.02))
  x1=Math.min(W,Math.ceil((x1-origin[0])/unit-.02))
  y1=Math.min(H,Math.ceil((y1-origin[1])/unit-.02))
  z1=Math.min(D,Math.ceil((z1-origin[2])/unit-.02))
  if(x0>=x1)return
  for(let z=z0;z<z1;z++)for(let y=y0;y<y1;y++){
   let p=(z*H+y)*W
   field.fill(1,p+x0,p+x1)
  }
 }
 for(let b of boxes)mark(...b)
 mark(-13,-1,-5,18,0,5)
 mark(-13,3.45,-5,18,4,5)
 mark(16.5,0,-5,17,.51,5)
 mark(16.5,3.26,-5,17,3.45,5)
 mark(-5.62,0,4.5,5.62,3.45,5)
 mark(-5.62,0,-5,5.62,.78,-4.5)
 mark(-5.62,3.17,-5,5.62,3.45,-4.5)
 for(let [x1,x2] of [[-5.5,-3.54],[1.61,2.43],[4.27,5.5]])mark(x1,.78,-5,x2,3.17,-4.5)
 blur(field,tmp,1)
 store(tmp,bytes,0)
 blur(tmp,field,3)
 store(field,bytes,1)
 blur(field,tmp,6)
 store(tmp,bytes,2)
 let t=new T.Data3DTexture(bytes,W,H,D)
 t.format=T.RGBAFormat
 t.type=T.UnsignedByteType
 t.minFilter=t.magFilter=T.LinearFilter
 t.unpackAlignment=1;t.needsUpdate=true
 return t
}
export function ambientField(w,extra=[]){
 const data=volume([...w.boxes,...extra])
 w.cleanup.push(()=>data.dispose())
 const materials=new Map()
 const applyLight=w.applyIndoorLight=o=>{
  if(!o.isMesh||!o.material?.isMeshStandardMaterial||o.material.transparent||o.isSkinnedMesh||o.material.userData.skipBake)return
  let m=o.material
  if(!materials.has(m)){
   const p=m.userData.shared?m.clone():m
   p.userData.shared=false
   const original=m.onBeforeCompile
   p.onBeforeCompile=(shader,renderer)=>{
    if(m.userData.aviaryCut)original.call(p,shader,renderer)
    shader.uniforms.roomField={value:data}
    shader.vertexShader='varying vec3 roomXyz;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec4 vRoomPos=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      vRoomPos=instanceMatrix*vRoomPos;
     #endif
     roomXyz=(modelMatrix*vRoomPos).xyz;
    `)
    shader.fragmentShader='uniform highp sampler3D roomField; varying vec3 roomXyz;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     vec3 nRoom=inverseTransformDirection(normal,viewMatrix);
     vec3 roomScale=vec3(1./29.12,.25,1./9.6);
     vec3 roomUv=(roomXyz+vec3(12.16,.24,4.8))*roomScale;
     vec3 noff=nRoom*roomScale;
     float nearRoom=texture(roomField,roomUv+noff*.139).r;
     float midRoom=texture(roomField,roomUv+noff*.304).g;
     float farRoom=texture(roomField,roomUv+noff*.537).b;
     float occ=smoothstep(-4.88,-4.44,roomXyz.z)*smoothstep(.013,1.,clamp(.99*nearRoom+.92*midRoom+.69*farRoom,0.,1.));
     float floorBounce=1.-smoothstep(0.,2.6,roomXyz.y);
     float winLight=max(smoothstep(11.72,16.5,roomXyz.x),1.-smoothstep(-4.6,3.1,roomXyz.z));
     vec3 bounce=mix(vec3(1.04,.974,.87),vec3(1.18,1.17,1.1),winLight);
     bounce+=floorBounce*vec3(.059,.024,-.003);
     reflectedLight.indirectDiffuse*=bounce*mix(vec3(1.),vec3(.29,.23,.17),occ);
     reflectedLight.indirectSpecular*=1.-occ*.77;
     reflectedLight.directDiffuse*=1.-occ*.19;
    `)
   }
   materials.set(m,p)
  }
  o.material=materials.get(m)
 }
 w.scene.traverse(applyLight)
}
