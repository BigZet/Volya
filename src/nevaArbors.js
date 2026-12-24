import * as T from 'three'
import {C,PI,TAU,rng,mat,mesh,imageTex} from './geo'
import {scenery} from './worldProps'
import {inGarden} from './nevaGardens'
import {WALK,ROAD,wet,roads,inList,inBuilding,heightAt,busLane} from './nevaPlan'
import {Panorama,district,coords} from './nevaMesh'

// Anchor each landing to the upward-facing edge of an actual branch. Points
// are in the tree's local model space, in metres, before variation in height
// and planting angle. The same transform places the GLB and its landing.
const arbors={
 Birch:{"h":17.022,"segs":[[[3.038,6.677,-0.119],[2.262,6.505,-0.03]],[[-2.2,6.054,2.517],[-1.562,5.92,2.058]],[[1.893,8.459,-2.091],[2.433,8.662,-2.646]],[[-3.163,8.454,-1.165],[-2.549,8.462,-0.94]]]},
 Alder:{"h":10.811,"segs":[[[1.245,3.03,-0.126],[2.306,3.088,0.223]],[[-1.865,4.953,2.396],[-1.528,4.703,1.357]],[[2.215,7.54,2.634],[1.312,7.149,1.928]],[[-1.074,3.143,1.598],[-1.234,3.193,2.341]]]},
 Aspen:{"h":15.614,"segs":[[[1.661,8.174,-0.868],[2.316,8.171,-1.195]],[[-1.053,6.341,-1.199],[-0.551,6.341,-0.676]],[[-1.981,9.306,1.68],[-1.782,9.307,0.987]],[[1.093,5.615,0.214],[0.473,5.55,-0.135]]]},
 Maple:{"h":17.672,"segs":[[[-1.497,12.651,6.146],[-1.381,12.206,4.717]],[[-1.132,8.765,4.664],[-1.756,9.18,5.777]],[[1.14,9.242,-4.923],[1.449,9.673,-6.327]],[[-3.775,8.482,-5.154],[-4.275,8.679,-6.158]]]},
 Rowan:{"h":7.72,"segs":[[[1.269,3.213,0.745],[1.416,3.256,1.7]],[[-1.495,3.318,-1.261],[-0.734,3.131,-0.696]],[[0.958,5.558,1.718],[0.506,5.576,0.865]],[[1.975,4.564,-0.719],[1.101,4.361,-0.277]]]},
 Poplar:{"h":25.644,"segs":[]},
 Apple:{"h":4.611,"segs":[[[1.169,1.993,1.68],[0.791,1.993,1.33]],[[0.961,1.457,0.507],[1.575,1.457,0.481]],[[-0.177,2.007,-1.346],[-0.091,2.012,-0.737]],[[1.296,1.821,0.672],[1.764,1.947,0.868]]]},
}
const names={Alder:'Ветка ольхи',Maple:'Кленовая ветвь',Aspen:'Ветка осины',Rowan:'Ветка рябины',Birch:'Ветка берёзы',Apple:'Ветка яблони'}
const species=['Maple','Aspen','Birch','Rowan','Maple','Birch','Alder','Aspen','Maple','Poplar','Rowan','Birch']
const grove=[
 [1.319,8.729,'Rowan',7.733],[7.979,6.77,'Birch',9.413],[10.297,-2.8,'Rowan',7.312],[1.421,-4.371,'Maple',9.926],
 [26.32,4.187,'Birch',10.593],[26.374,-3.857,'Aspen',10.12],[22.721,11.466,'Rowan',6.971],[12.467,10.746,'Birch',7.321],
 [4.113,31.238,'Apple',5.167],[16.946,31.426,'Alder',7.828],[16.375,41.019,'Apple',4.791],
 [-16.267,7.363,'Maple',10.373],[-27.684,7.449,'Aspen',9.173],[-35.417,10.489,'Rowan',6.74],
 [-26.337,-16.521,'Rowan',7.723],[-25.41,-23.51,'Alder',8.016],[-18.027,-15.213,'Birch',10.736],
 [-60.849,1.184,'Aspen',10.573],[-69.827,16.267,'Maple',10.168],[-68.238,2.432,'Rowan',7.222]
]
const hedgerow=[
 [-42.171,48.861,'Birch',11.241],[-39.461,49.183,'Aspen',10.16],
 [-31.391,48.717,'Maple',11.737],[-26.197,48.333,'Aspen',11.276],
 [-18.407,48.641,'Birch',11.783],
 [-73.735,-57.462,'Rowan',6.829],[-51.184,-57.143,'Aspen',9.178],
 [-78.243,-52.143,'Birch',10.643],[-51.477,-28.731,'Maple',10.649],
 [4.342,32.616,'Aspen',11.29],[18.778,37.125,'Aspen',9.662],
 [6.974,-4.414,'Aspen',9.628],[23.319,-5.764,'Birch',11.714],
 [-2.637,-1.761,'Birch',10.368],
 [8.734,-12.674,'Aspen',10.624],[14.648,-10.221,'Rowan',7.389],
 [-63.872,18.596,'Birch',10.411],[-70.036,-1.877,'Birch',9.378],
 [-72.823,74.645,'Poplar',14.378],[-72.914,82.412,'Poplar',16.781],
 [76.642,84.719,'Birch',11.346],[70.831,88.46,'Aspen',12.688],
 [-115.641,40.423,'Maple',13.781],[-111.414,-.613,'Aspen',11.266],
 [66.489,42.649,'Aspen',9.615],[82.707,38.682,'Birch',10.228],
 [106.337,-17.561,'Aspen',9.368],[114.473,-17.428,'Aspen',11.383],
 [-51.482,-108.151,'Birch',11.133],[-58.771,-106.381,'Maple',11.267],
 [-1.187,-111.483,'Aspen',11.659],[15.695,-137.314,'Birch',10.648],
 [-33.382,-136.211,'Alder',8.788],[-30.639,-136.953,'Aspen',9.577],
 [-10.347,-140.447,'Birch',10.61],[-6.229,-138.833,'Aspen',11.735],
 [21.338,-133.668,'Alder',9.488],[24.228,-134.94,'Birch',12.18]
]
function transfer(x,y,z,sx,sy,ry){
 const c=Math.cos(ry)*sx,s=Math.sin(ry)*sx
 return p=>[x+c*p[0]+s*p[2],y+sy*p[1]+.006,z-s*p[0]+c*p[2]]
}
const realDistance=109
const treeIndex=['Maple','Aspen','Birch','Rowan','Alder','Poplar','Apple']
function skylineLeaves(w,pools){
 // Reuse the orthographic tree bakes for the crowns beyond the near streets.
 // Each pair of quads gradually emerges as the costly branch meshes leave.
 const q=new Panorama(),centres=[],radius={value:realDistance}
 const material=new T.MeshBasicMaterial({
  map:imageTex('textures/nevskyGroves.webp'),alphaTest:.321,vertexColors:true,
  side:T.DoubleSide,toneMapped:false
 })
 material.onBeforeCompile=shader=>{
  shader.uniforms.nearGroves=radius
  shader.vertexShader='attribute vec4 stem; uniform float nearGroves;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec3 dist=(cameraPosition-stem.xyz)*vec3(1.,.84,1.);
   if(dot(dist,dist)<pow(nearGroves+stem.w,2.))gl_Position=vec4(0.,0.,2.,1.);
  `)
 }
 material.customProgramCacheKey=()=>'neva-distant-groves'
 w.tick(()=>radius.value=realDistance*(w.quality===0?.569:w.quality===1?.816:1))
 for(let [name,plants] of Object.entries(pools)){
  const id=treeIndex.indexOf(name)
  const uv=coords(id%4*.25+.003,(id<4?.5:0)+.003,.244,.494)
  for(let {x,y,z,ry,sy,sx,color} of plants){
   const b=sy*arbors[name].h,h=b*(name==='Alder'||name==='Apple'?1.323:1.04)
   for(let yaw of [ry+.386,ry+1.957]){
    q.cloneAt(x,z,yaw).plane(0,y+h*.5-.073,0,h*sx/sy,h,material,color,uv,[.769,.769,1.373,1.373])
    for(let j=0;j<4;j++)centres.push(x,y+b*.5,z,b*.329)
   }
  }
 }
 const root=q.flush(w.scene,{name:'Дальние кроны',cast:false,receive:false})
 root.children[0].geometry.setAttribute('stem',new T.Float32BufferAttribute(centres,4))
}
export function streetPark(w,m,sites,basin,scatter){
 const pools={},plants={Lawn:[],Grass:[],Dandelion:[],Wildflower:[]}
 const near=new Map()
 let next=rng(79313)
 for(let [i,item] of [...sites,...hedgerow].entries()){
  let [x,z,h]=item,id
  let free=i>=sites.length
  if(free)[x,z,id,h]=item
  else if(grove[i]&&grove[i][0]===x)[x,z,id,h]=grove[i]
  else{
   const canal=Math.abs(x-39.07)<.13
   id=canal?['Aspen','Birch','Rowan','Birch','Aspen'][i%5]:species[(i*7)%species.length]
   if(id==='Poplar')h*=1.611
   else if(id==='Rowan')h*=.871
   else if(id==='Maple')h*=1.229
   else h*=1.332
  }
  if(inBuilding(x,z,.627)||wet(x,z)||heightAt(x,z)!==WALK||busLane(x,z,2.03))continue
  if(free&&w.boxes.some(b=>x>b[0]-.48&&x<b[3]+.48&&z>b[2]-.48&&z<b[5]+.48&&b[1]<5.3&&b[4]>3.414))continue
  const y=WALK-.006,ry=next()*TAU
  const data=arbors[id]
  const sy=h/data.h,sx=sy*(.912+.159*next())
  const p=transfer(x,y,z,sx,sy,ry)
  const r=(id==='Rowan'||id==='Apple'?.0189:.01441)*h
  const color=C([0xfffded,0xeef8fa,0xfdf3dd,0xffebc5,0xfdf0e1][Math.floor(5*next())]).multiplyScalar(.89+.357*next())
  ;(pools[id]??=[]).push({x,y,z,ry,sx,sy,sz:sx,color})
  w.hit(x,WALK+h*.21,z,r*1.771,h*.42,r*1.771)
  for(let [start,end] of data.segs)w.perch(p(start),p(end),names[id])
  const q=district(near,x,z,53)
  if(!inGarden(x,z))basin(q,m,h,x,z,r)
  scatter(q,m,x,z,next)
  w.darkenStreet?.(x,z,h*.391,h*.399,.279)
  w.darkenStreet?.(x,z,.59,.63,.728)
  for(let j=0;j<7;j++){
   let a=next()*TAU,d=.26+.242*next()
   let u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
   const herb=j===0?'Wildflower':j<2?'Dandelion':'Grass'
   plants[herb].push([u,WALK+.005,v,next()*TAU,.331+next()*.516,color])
  }
 }
 skylineLeaves(w,pools)
 for(let [name,list] of Object.entries(pools)){
  scenery(w,name,list,{
   distance:realDistance,wind:.061,tag:'Лиственные деревья',
   include:o=>!o.name.includes('autumn'),
   prepare:(batch,o)=>{
    if(!o.material.alphaTest)return
    const m=batch.material
    m.alphaTest=.351
    m.color.multiplyScalar(name==='Maple'?1.254:1.066)
    m.roughness=.745
   }
  })
 }
 for(let [name,list] of Object.entries(plants)){
  scenery(w,name,list,{distance:26,cast:false,wind:.027,tag:'Приствольная трава'})
 }
 for(let p of near.values())p.flush(w.scene,{name:'Корни и листья',cast:false,w,distance:39})
}
