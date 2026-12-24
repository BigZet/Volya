import * as T from 'three'

// Window outlines seen from the sun. Each bounds includes a margin for trim,
// the 14 cm wall depth, polygon offsets and the widest PCF footprint.
// The east conservatory is glazed on three sides and stays untrimmed.
function lit(x0,x1,y0,y1){
 if(x1>13.63||x0< -11.68)return true
 if(x1< -9.491||y1<.632||y0>3.334)return false
 if(x1>=-3.682&&x0<=1.754||x1>=2.293&&x0<=4.417)return true
 if(x1>=-9.491&&x0<=-6.061&&y1>=1.236&&y0<=3.252)return true
 if(x1>=5.744&&x0<=7.474&&y1>=.728&&y0<=3.171)return true
 if(y1<.689||y0>3.215)return false
 return x1>=7.834&&x0<=9.136||x1>=10.929&&x0<=13.668
}

function stationary(root,list){
 if(!root.visible||root.userData.mobileRoom||root.userData.dynamic)return
 if(root.isMesh&&root.castShadow&&!root.isSkinnedMesh&&!root.isInstancedMesh&&!root.morphTargetInfluences&&!root.customDepthMaterial){
  const m=root.material,g=root.geometry,a=g.attributes.position
  if(m.visible&&!m.transparent&&!m.alphaTest&&!m.displacementMap&&!m.userData.skipBake&&a?.array instanceof Float32Array&&a.itemSize===3&&!a.isInterleavedBufferAttribute&&g.drawRange.count===Infinity&&!g.groups.length)list.push(root)
 }
 for(let item of root.children)stationary(item,list)
}

// Fixed directional light. Build one position-only batch per visible room.
// Keep original moving casters and cutouts (curtains, feathers, leaves).
// The main camera always sees the original mesh with its full surface data.
export function shadowVolumes(w){
 const light=w.sun.target.position.clone().sub(w.sun.position)
 const rx=light.x/light.z,ry=light.y/light.z
 const material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
 material.shadowSide=T.DoubleSide
 const stats=w.roomShadows=[]
 w.scene.updateMatrixWorld(true)
 for(let id of ['shell','main','bed','hall','study','porch','pets','bath']){
  const parent=id==='shell'?w.scene:w.sections[id]
  const parts=[]
  if(id==='shell'){
   stationary(w.g,parts)
   for(let a of w.sunShell||[])stationary(a,parts)
  }else stationary(parent,parts)
  if(!parts.length)continue
  let count=0,max=0,total=0
  for(let a of parts){
   const n=a.geometry.attributes.position.count
   count+=n;total+=a.geometry.index?.count||n;max=Math.max(max,n)
  }
  const screen=new Float32Array(6*max),written=new Int32Array(max)
  const output=new Float32Array(3*count),index=new Uint32Array(total)
  let vertices=0,indices=0
  function retain(i){
   let j=written[i]
   if(j===-1){
    j=vertices++
    written[i]=j
    output[j*3]=screen[i*6];output[j*3+1]=screen[i*6+1];output[j*3+2]=screen[i*6+2]
   }
   index[indices++]=j
  }
  for(let o of parts){
   o.castShadow=false
   const a=o.geometry.attributes.position.array,tri=o.geometry.index?.array
   const matrix=o.matrixWorld.elements
   const side=o.material.shadowSide??(o.material.side===T.DoubleSide?T.DoubleSide:1-o.material.side)
   const facing=(side===T.DoubleSide?0:side===T.BackSide?1:-1)*(o.matrixWorld.determinant()<0?-1:1)
   written.fill(-1,0,a.length/3)
   for(let i=0;i<a.length;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2],n=i*2
    const X=matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12]
    const Y=matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13]
    const Z=matrix[2]*x+matrix[6]*y+matrix[10]*z+matrix[14]
    screen[n]=X;screen[n+1]=Y;screen[n+2]=Z
    screen[n+3]=X-rx*(Z+4.517)
    screen[n+4]=Y-ry*(Z+4.517)
   }
   const n=tri?.length||a.length/3
   for(let k=0;k<n;k+=3){
    const ia=tri?tri[k]:k,ib=tri?tri[k+1]:k+1,ic=tri?tri[k+2]:k+2
    const u=ia*6,v=ib*6,r=ic*6
    const x=screen[u+3],y=screen[u+4],bx=screen[v+3],by=screen[v+4],cx=screen[r+3],cy=screen[r+4]
    const cross=(bx-x)*(cy-y)-(by-y)*(cx-x)
    if(facing*cross< -1e-9)continue
    if(screen[u+2]>-4.381&&screen[v+2]>-4.381&&screen[r+2]>-4.381&&!lit(Math.min(x,bx,cx),Math.max(x,bx,cx),Math.min(y,by,cy),Math.max(y,by,cy)))continue
    retain(ia);retain(ib);retain(ic)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(output.slice(0,3*vertices),3))
  geo.setIndex(new T.BufferAttribute(vertices<65536?new Uint16Array(index.subarray(0,indices)):index.slice(0,indices),1))
  geo.setDrawRange(0,0)
  const mesh=new T.Mesh(geo,material)
  mesh.name='Солнечные тени / '+id
  mesh.castShadow=true
  mesh.onBeforeShadow=()=>geo.setDrawRange(0,indices)
  mesh.onAfterShadow=()=>geo.setDrawRange(0,0)
  mesh.raycast=()=>{}
  parent.add(mesh)
  stats.push({id,before:total/3,after:indices/3,draws:parts.length,bytes:geo.attributes.position.array.byteLength+geo.index.array.byteLength})
 }
}
