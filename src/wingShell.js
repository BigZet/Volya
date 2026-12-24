// Architecture of the west utility rooms and the eastern residential wing.
import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'

export function wingPalette(m){
 const wall=c=>textured('plastered_wall_02',c,.83,.54)
 m.whitewash=wall(0xf8ead7)
 m.blush=wall(0xd19b78)
 m.eucalyptus=wall(0x779e88)
 m.parquet=textured('herringbone_parquet',0xfff0dd,.467,.61)
 m.deepblue=wall(0x234454)
 m.sunrise=wall(0xdab473)
 m.whitewood=mat(0xf3e8d0,.53,.03,{map:grain('silk')})
 m.lining=mat(0xc2b799,.52,.04,{map:grain('silk')})
 m.deepwood=mat(0x193f3c,.52,.07,{map:grain('silk')})
 m.screen=mat(0x82b2bb,.068,.45,{envMapIntensity:1.39,transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide})
 m.screen.forceSinglePass=true
 m.trim=mat(0x9d663b,.47,.14,{map:grain('brass')})
 m.rattan=mat(0xffd58a,.74,0,{map:grain('speckle')})
 m.dusk=mat(0x21252c,.27,.26,{map:grain('matte')})
 m.snow=china(0xeee9d6)
}
export function contact(g,x,y,z,w,d,a=.55){
 const o=ao(g,x,y,z,w,d,a)
 o.renderOrder=2
 return o
}
// A wall is split into actual panels. Door transoms and sills have matching AABBs.
function wall(g,w,m,axis,pos,l,r,col,openings=[],width=.14,style=m.whitewood,border=true){
 const along=axis==='x'
 const node=group(g,along?0:pos,0,along?pos:0)
 if(!along)node.rotation.y=-PI*.5
 function slab(x,y,ww,h,material,solid=true,depth=width,z=0,rep=3.04){
  if(ww<.0001||h<.0001)return
  block(node,x,y,z,ww,h,depth,material,rep)
  if(solid){
   if(along)w.hit(x,y,pos+z,ww,h,depth)
   else w.hit(pos-z,y,x,depth,h,ww)
  }
 }
 function molding(a,b,lower=true){
  if(!border||b<=a)return
  for(let sign of [-1,1]){
   if(lower){
    box(node,(a+b)/2,.063,sign*(width*.5+.011),b-a,.126,.025,style)
    box(node,(a+b)/2,.123,sign*(width*.5+.016),b-a,.022,.039,style)
    box(node,(a+b)/2,.017,sign*(width*.5+.018),b-a,.031,.043,style)
   }
   box(node,(a+b)/2,3.389,sign*(width*.5+.017),b-a,.126,.038,style)
   box(node,(a+b)/2,3.422,sign*(width*.5+.036),b-a,.061,.068,style)
   box(node,(a+b)/2,3.314,sign*(width*.5+.009),b-a,.024,.026,style)
  }
 }
 let point=l
 for(let [a,b,y=0,h=2.57,subdiv=0,shades=false] of openings){
  const x=(a+b)/2,d=b-a
  slab((point+a)/2,1.725,a-point,3.45,col)
  molding(point,a)
  slab(x,y*.5,d,y,col)
  slab(x,(3.45+h)*.5,d,3.45-h,col)
  molding(a,b,!!y)
  // Profiled casings, deployed on both sides around each opening.
  const edge=.058
  for(let sign of [-1,1]){
   for(let side of [-1,1]){
    let z=side*(width*.5+.012)
    box(node,x+sign*(d*.5+.026),(h+y)*.5,z,.079,h-y+.016,.032,style)
    box(node,x+sign*(d*.5+.057),(h+y)*.5,z+side*.015,.019,h-y+.011,.015,m.lining)
    box(node,x+sign*(d*.5+.012),(h+y)*.5,z+side*.017,.021,h-y+.002,.019,style)
   }
   box(node,x,h+.033,sign*(width*.5+.011),d+.143,.079,.029,style)
   box(node,x,h+.071,sign*(width*.5+.017),d+.159,.021,.044,style)
   box(node,x+sign*(d*.5-.004),(h+y)*.5,0,.016,h-y,width+.039,style)
  }
  if(!y){
   box(node,x,.002,0,d,.004,width+.091,m.oak)
   for(let sign of [-1,1])box(node,x,.005,sign*(width*.5+.037),d,.003,.006,m.antique)
  }
  if(subdiv){
   const bay=(d-.022)/subdiv
   for(let i=0;i<subdiv;i++){
    let u=x+(i+.5-subdiv*.5)*bay
    const frame=group(node,u,(h+y)*.5,0)
    edging(frame,0,0,0,bay-.005,h-y-.04,.096,edge,style)
    edging(frame,0,0,-.005,bay-.113,h-y-.145,.042,.014,m.lining)
    const glass=plane(frame,0,0,0,bay-.135,h-y-.162,m.screen)
    glass.castShadow=false
    box(frame,0,(h-y)*.241,0,bay-.116,.042,.061,style)
    if(i%2!==1)box(frame,bay*.5-.034,-.211,.086,.023,.173,.071,m.antique,.006,1)
   }
   const sill=y+.015
   slab(x,sill,d+.18,.052,m.cane,true,width+.245,.027,1.26)
   if(shades){
    const valance=group(node,x,h-.066,.122)
    box(valance,0,0,0,d+.057,.078,.109,style,.023,1)
    for(let i=0;i<15;i++){
     let slat=box(valance,0,-.042-.036*i,.004,d+.019,.007,.079,m.cane)
     slat.rotation.x=-.195+.017*Math.sin(i*1.22)
    }
    for(let a of [-1,1]){
     rod(valance,[a*d*.377,0,.036],[a*d*.377,-.56,.036],.004,m.lining,4)
    }
    rod(valance,[d*.467,0,.041],[d*.467,-1.064,.041],.0025,m.lining,4)
    oval(valance,d*.467,-1.063,.041,.016,.033,.016,m.nut,9)
   }
  }
  point=b
 }
 slab((point+r)*.5,1.725,r-point,3.45,col)
 molding(point,r)
}
function glazedWall(w,g,m){
 // The two doors share a brass threshold and overlook the same winter garden.
 const frame=m.deepwood
 wall(g,w,m,'z',13.88,-4.5,4.5,m.eucalyptus,[[-3.82,-1.67,.14,3.21,2],[-1.53,-.276,0,2.79],[.28,1.65,0,2.79],[1.8,3.911,.14,3.21,2]],.14,frame)
 for(let [a,b] of [[-3.82,-1.67],[1.8,3.911]])w.hit(13.87,1.658,(a+b)*.5,.078,2.964,b-a)
 const g2=group(g,16.523,0,0)
 g2.rotation.y=-PI*.5
 for(let [x,d] of [[0,9.1]]){
  block(g2,x,.22,0,d,.44,.122,m.eucalyptus,1.81)
  box(g2,x,.397,.014,d,.064,.149,m.whitewood)
  block(g2,x,3.364,0,d,.17,.143,m.whitewood,1.91)
  for(let y of [.489,1.098,2.815,3.244])box(g2,x,y,0,d,.056,.091,frame)
  for(let i=-4;i<=4;i++){
   let u=i*1.124
   box(g2,u,1.868,0,.063,2.85,.095,frame)
   box(g2,u,1.868,.044,.044,2.85,.018,m.iron)
   if(i<4){
    let glass=plane(g2,u+.562,1.86,0,1.09,2.807,m.screen)
    glass.castShadow=false
   }
  }
  for(let j=-32;j<=32;j++)rod(g2,[.14*j,.47,.077],[.14*j,1.071,.077],.011,frame,8)
  block(g2,0,1.126,.043,9.024,.054,.157,m.oak,2.6,.009)
 }
 for(let z of [-4.571,4.571])wall(g,w,m,'x',z,13.95,16.51,m.whitewash,[[14.025,16.426,.399,3.241,2]],.14,frame)
}
function tiledMaterial(){
 const map=tile('wing/marble',(c,w,h)=>{
  const next=rng(947)
  c.fillStyle='#a8a18d';c.fillRect(0,0,w,h)
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
   const x=w*i/6,y=h*j/6,S=w/6
   let dark=(i+j)%2
   const grad=c.createLinearGradient(x,y,x+S*.723,y+S)
   grad.addColorStop(0,dark?'#5f8983':'#e2d3ba')
   grad.addColorStop(1,dark?'#4f736d':'#e1d4be')
   c.fillStyle=grad;c.fillRect(x+1.8,y+1.8,S-3.6,S-3.6)
   c.strokeStyle='#fff4dc40';c.lineWidth=1
   c.strokeRect(x+2,y+2,S-5,S-5)
   for(let k=0;k<43;k++){
    c.strokeStyle=next()>.5?'#b886690e':'#efe5bd1a'
    c.beginPath()
    const a=x+next()*S,b=y+next()*S
    c.moveTo(a,b);c.bezierCurveTo(a-9,b+10,a-13,b+14,a-26,b+23);c.stroke()
   }
  }
  let p=c.getImageData(0,0,w,h)
  for(let i=0;i<p.data.length;i+=4){
   let d=(next()-.5)*13
   p.data[i]+=d;p.data[i+1]+=d;p.data[i+2]+=d
  }
  c.putImageData(p,0,0)
 },768)
 const t=textured('concrete_floor_02',0xfffff7,.322,.19)
 t.map=map
 return t
}
function pendant(w,g,m,x,z,r,drop,light){
 const lamp=group(g,x,3.45-drop,z)
 cyl(lamp,0,drop-.027,0,.104,.054,m.antique,21,.109)
 rod(lamp,[0,drop-.046,0],[0,.15,0],.008,m.iron,8)
 cyl(lamp,0,.181,0,.048,.165,m.antique,17,.035)
 const fabric=cloth(0xe8b778,.49);fabric.side=T.DoubleSide
 const points=[[r,-.06],[r,.005],[r*.89,.083],[r*.61,.165],[.057,.212],[.047,.204],[.052,.171]]
 const shade=profile(lamp,0,0,0,points,fabric,32)
 circ(lamp,0,-.062,0,r,.013,m.oak,27)
 circ(lamp,0,.003,0,r,.009,m.nut,31)
 circ(lamp,0,.192,0,r*.339,.009,m.nut,22)
 const bulb=mat(0xfedb9e,.34,.01,{emissive:0xffc976,emissiveIntensity:.361})
 oval(lamp,0,.06,0,.067,.103,.067,bulb,17)
 const glow1=glow(lamp,0,-.05,0,r*3.91,0xffc271,.217)
 for(let j=0;j<21;j++){
  let a=j*TAU/21,s=Math.sin(a),c=Math.cos(a)
  curved(lamp,[[r*s,-.06,r*c],[r*s,.005,r*c],[r*.89*s,.083,r*.89*c],[r*.61*s,.165,r*.61*c],[.052*s,.21,.052*c]],.005,m.rattan,8,4)
 }
 w.hit(x,3.45-drop+.063,z,r*1.62,.211,r*1.62)
 w.tick((t,dt,s)=>{
  const value=s.lights?1:.15
  glow1.material.opacity=.22*value
  bulb.emissiveIntensity=2.2*value
  fabric.emissive.setHex(0xffc66c)
  fabric.emissiveIntensity=light*value
 })
}
export function wingShell(w,m){
 wingPalette(m)
 const shell=w.chunk(),tiles=tiledMaterial()
 w.sunShell=[shell]
 for(let [l,r] of [[-11.86,-5.6],[5.6,16.54]]){
  const x=(l+r)*.5,dx=r-l
  block(shell,x,3.52,0,dx,.14,9.2,m.whitewash,3.8)
 }
 for(let [l,r,a,b,col] of [[-11.88,-5.6,-4.6,-.04,tiles],[-11.88,-5.6,-.04,4.6,m.parquet],[5.6,13.88,-4.6,4.6,m.parquet],[13.88,16.59,-4.6,4.6,tiles]]){
  block(shell,(l+r)*.5,-.09,(a+b)*.5,r-l,.18,b-a,col,col===tiles?1.93:3.26)
 }
 wall(shell,w,m,'z',-5.57,-4.5,4.5,m.deepwood,[[.74,1.82]],.14,m.whitewood,false)
 wall(shell,w,m,'z',5.57,-4.5,4.5,m.whitewash,[[2.2,3.75]],.14,m.whitewood,false)
 // Facing plasters match the central studio. They never cover a portal.
 for(let [x,col,L,R] of [[-5.499,textured('plastered_wall_02',0x477c74,.86,.43),.74,1.82],[5.499,textured('plastered_wall_02',0xffebcc,.86,.63),2.2,3.75]]){
  for(let [a,b] of [[-4.5,L],[R,4.5]])block(shell,x,1.725,(a+b)/2,.004,3.45,b-a,col,3.62)
  block(shell,x,3.01,(L+R)/2,.004,.88,R-L,col,3.62)
 }
 wall(shell,w,m,'z',-11.87,-4.5,4.5,m.whitewash)
 wall(shell,w,m,'x',-4.57,-11.8,-5.64,m.eucalyptus,[[-9.35,-6.209,1.374,3.105,3,true]])
 wall(shell,w,m,'x',4.57,-11.8,-5.64,m.blush,[[-10.8,-8.06,.976,3.055,3]])
 wall(shell,w,m,'x',-.059,-11.8,-5.64,m.whitewash,[[-8.385,-6.714]],.118,m.deepwood)
 wall(shell,w,m,'z',7.611,-4.5,4.5,m.whitewash,[[-2.445,-.792],[.923,2.51]],.138,m.deepwood)
 wall(shell,w,m,'x',-.059,7.68,13.81,m.whitewash,[],.118)
 wall(shell,w,m,'x',-4.57,5.64,7.542,m.sunrise,[[5.883,7.32,.863,3.033,2]])
 wall(shell,w,m,'x',-4.57,7.68,13.81,m.eucalyptus,[[7.975,8.972,.833,3.063,1,true],[11.069,13.521,.833,3.063,2,true]])
 wall(shell,w,m,'x',4.57,5.64,7.542,m.sunrise)
 wall(shell,w,m,'x',4.57,7.68,13.81,m.deepblue)
 glazedWall(w,shell,m)
 for(let [x,z,r,h,p] of [[6.607,2.71,.201,.589,.4],[6.607,-2.013,.201,.589,.4],[10.214,-2.033,.33,.853,.47],[-8.915,2.173,.346,.746,.38],[15.01,.461,.204,.853,.29]])pendant(w,shell,m,x,z,r,h,p)
 pack(shell)
}
