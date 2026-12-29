import * as T from 'three'
import {PI,TAU,V,mesh,group,oval,grid,pack,mat,flat,tex,canvasTex} from './geo'
import {relative,surface,reefHeight,SEA,horizontal,clamp,smooth} from './rookeryRules'
const {cos,sin}=Math

function footprints(water){
 return tex('moonwatch/trail/'+water,()=>canvasTex(128,128,c=>{
  c.lineCap='round'
  if(water){
   for(let n=0;n<3;n++){
    c.strokeStyle=['#ffffff8e','#fffcdc64','#fff9ec35'][n]
    c.lineWidth=4-n
    for(const s of [-1,1]){
     c.beginPath()
     c.ellipse(64,64,42+n*8,39+n*7,.817,s*1.41,s*1.41+1.964)
     c.stroke()
    }
   }
  }else{
   for(let i=0;i<2;i++){
    c.strokeStyle=i?'#3e2e1cd4':'#ebc48a8f'
    c.lineWidth=i?9:13
    for(const s of [-1,1]){
     const z=s===1?10:29
     c.beginPath();c.moveTo(64+s*18,z+8);c.quadraticCurveTo(64+s*51,z+30,64+s*53,z+52);c.stroke()
     c.beginPath();c.moveTo(64+s*11,z+52);c.quadraticCurveTo(64+s*29,z+62,64+s*29,z+74);c.stroke()
    }
    c.lineWidth=i?2:4
    c.beginPath();c.moveTo(62,23);c.bezierCurveTo(57,44,74,68,64,118);c.stroke()
   }
  }
 }))
}
function trailGroup(parent,n,water){
 const material=flat(0xffffff,{transparent:true,opacity:water?.615:.527,map:footprints(water),depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const geom=new T.PlaneGeometry(1,1)
 geom.rotateX(-PI/2)
 const group=new T.InstancedMesh(geom,material,n)
 group.setColorAt(0,new T.Color(1,1,1))
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=vColor.r;')
 }
 material.customProgramCacheKey=()=>'moon-prints-v1'
 group.frustumCulled=false;group.renderOrder=2;group.count=0
 parent.add(group)
 const tmp=new T.Object3D(),rows=Array.from({length:n},()=>({t:-100}))
 let turn=0
 return {
  at(q,yaw,t,size){
   let gx=0,gz=0
   if(!water){
    const sample=(x,z)=>{const a=relative(q,yaw,x,0,z);return surface(a[0],a[2])}
    const s=size*.176
    gx=Math.atan2(sample(0,s)-sample(0,-s),2*s)
    gz=Math.atan2(sample(s,0)-sample(-s,0),2*s)
   }
   Object.assign(rows[turn],{x:q[0],y:water?SEA+.009:q[1]+.005,z:q[2],yaw,size,gx,gz,t})
   turn=(turn+1)%n
  },
  advance(t){
   let count=0
   for(const p of rows){
    const age=(t-p.t)/(water?1.546:21.49)
    if(age<0||age>=1)continue
    tmp.position.set(p.x,p.y,p.z)
    tmp.rotation.set(p.gx,p.yaw,p.gz,'YXZ')
    const r=p.size*(water?(.285+.891*age):(1-.157*age))
    tmp.scale.set(r,1,r*(water?.78:.816))
    tmp.updateMatrix();group.setMatrixAt(count,tmp.matrix)
    const f=water?smooth(1-age):Math.min(1,(1-age)*3.1)
   group.setColorAt(count,new T.Color(f,f,f))
    count++
   }
   group.count=count;group.instanceMatrix.needsUpdate=true
   if(group.instanceColor)group.instanceColor.needsUpdate=true
  },
  dispose(){group.dispose()}
 }
}
export function coastalTrails(parent){
 const sand=trailGroup(parent,182,false),water=trailGroup(parent,84,true)
 const prev=new Map()
 return {
  step(id,q,yaw,t,size,sea){
   if(q[1]<.079)return
   const old=prev.get(id),min=Math.max(.083,size*.255)
   if(old&&horizontal(old.q,q)<min&&(!sea||t<old.t+.438))return
   if(sea)water.at(q,yaw,t,size*1.597)
   else if(reefHeight(q[0],q[2])>.25)sand.at(q,yaw,t,size*.881)
   prev.set(id,{q:q.slice(),t})
  },
  splash(q,t,size=.69){water.at(q,t*.56,t,size)},
  update(t){sand.advance(t);water.advance(t)},
  dispose(){sand.dispose();water.dispose()}
 }
}

export function egg(parent,q,seed=1){
 const g=group(parent,...q),m=mat(0xe9dec1,.813,.031,{side:T.DoubleSide})
 const pieces=[]
 for(let i=0;i<2;i++){
  const shape=grid(22,9,(u,v,j)=>{
   const a=u*TAU,jag=(j%2?1:-1)*(.05+.116*(.5+.5*sin(seed+j)))
   let lat=i===1?-.033+jag+(PI/2+.033-jag)*v:-.033+jag+(-PI/2+.033-jag)*v
   const r=.052*cos(lat)
   return [sin(a)*r,.062+.061*sin(lat),cos(a)*r]
  },i===0)
  pieces.push(mesh(g,shape,m))
 }
 g.rotation.y=seed*2.568
 return {
  pose(k,t){
   g.visible=k<1.097
   const f=smooth((k-.058)*2.78)
   g.rotation.z=.116*sin(t*22.87+seed)*Math.min(1,k*14)*(1-f)
   pieces[0].position.y=-.021-.049*f
   pieces[1].position.set(f*.084,-.021+.056*sin(f*PI)+f*.041,0)
   pieces[1].rotation.z=-f*1.473
  }
 }
}
