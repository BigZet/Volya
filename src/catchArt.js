import * as T from 'three'
import {V,group,grid,stitch,mesh,pipe,oval,ring,pack,rng,TAU,PI,tex,canvasTex,mat,mix,tint,C} from './geo'
import {fish} from './quayRules'

const {sin,cos,round,abs,max,min,pow,sqrt}=Math
const color=k=>'#'+k.toString(16).padStart(6,'0')
function paint(index){
 return tex('dace'+index,()=>canvasTex(832,368,(c,w,h)=>{
   const [,,,,back,side,light,fin,shape,scheme]=fish[index],next=rng(index*80171+135)
   c.save()
   // Both flanks read from the dorsal ridge to the belly. Small asymmetries
   // in scale placement are intentional.
   for(let face of [-1,1]){
    c.setTransform(1,0,0,face,0,face<0?h:0)
    const H=h/2
    const g=c.createLinearGradient(0,0,0,H)
    g.addColorStop(0,color(back));g.addColorStop(.24,color(back))
    g.addColorStop(.49,color(side));g.addColorStop(.61,color(side));g.addColorStop(.86,color(light));g.addColorStop(1,color(light))
    c.fillStyle=g;c.fillRect(0,0,w,H)
    if(scheme==='pike'||scheme==='gold'||scheme==='silver'){
      for(let j=0;j<154;j++){
        const x=next()*w,y=next()*H*.615
        c.fillStyle=scheme==='pike'?'#d4cb7593':'#0e12192e'
        c.beginPath();c.ellipse(x,y,4+next()*6,2.7+next()*5,.083,0,TAU);c.fill()
      }
    }
    if(['perch','butterfly','trevally'].includes(scheme)){
      const n=scheme==='butterfly'?3:scheme==='perch'?7:6
      for(let j=0;j<n;j++){
       const px=(.226+.768*j/n)*w,hh=scheme==='butterfly'?H:H*(.51+next()*.212)
       const d=(.4+next()*.41)*w/n*.31
       c.fillStyle=scheme==='butterfly'?'#112334dc':scheme==='trevally'?'#3f2013a3':'#1728208a'
       c.beginPath();c.moveTo(px-d*1.433,0);c.lineTo(px+d,0)
       c.bezierCurveTo(px+d,.44*hh,px+8,.67*hh,px+12,hh)
       c.bezierCurveTo(px-d*.38,.83*hh,px-d*.929,.57*hh,px-d*1.433,0);c.fill()
      }
    }
    if(scheme==='parrot'||scheme==='snapper'){
     for(let i=0;i<4;i++){
       c.strokeStyle=scheme==='parrot'?'#e65e66da':'#e5c276dd';c.lineWidth=4
       c.beginPath();c.moveTo(23,43+i*12);c.quadraticCurveTo(140,18+i*31,273,87+i*12);c.stroke()
     }
    }
    if(scheme==='silver'||scheme==='snapper'){
       c.fillStyle=scheme==='silver'?'#f3f5eb93':'#7c132160';c.fillRect(.16*w,H*.477,.84*w,H*.066)
    }
    for(let j=0;j<22;j++)for(let i=0;i<62;i++){
      let x=i*14+(j%2)*7,y=j*8.58
      if(x<w*.178+abs(y-91)*.67)continue
      const a=.053+next()*.218
      c.strokeStyle='rgba(0,14,20,'+a+')';c.lineWidth=1.4
      c.beginPath();c.arc(x,y,7,-.955,.955);c.stroke()
      c.strokeStyle='rgba(255,253,216,'+(.075+next()*.37)+')'
      c.beginPath();c.arc(x-1.3,y-1,6,-1.03,.23);c.stroke()
    }
    c.strokeStyle='#10212379';c.lineWidth=2.5;c.setLineDash([1.2,5.5])
    c.beginPath();c.moveTo(w*.208,H*.43);c.quadraticCurveTo(w*.586,H*.533,w,H*.49);c.stroke()
    c.setLineDash([])
    for(let i=0;i<5200;i++){
      c.fillStyle=i%2?'#edfff32e':'#080b1426'
      c.fillRect(w*next(),H*next(),next()*3.1,next()*1.9)
    }
   }
   c.restore()
 }))
}
const palettes=[
  [1,.47,.33,.24,.265,.22,.103], // depth profile factors below
  [1.06,.42,.39,.284,.247,.27,.116],
  [1.41,.445,.49,.289,.283,.28,.109],
  [.83,.45,.315,.234,.276,.212,.087]
]
function cross(t,shape){
 const [h,wide]=palettes[shape]
 const n=Math.sin(PI*t)
 const u=pow(max(n,0),.666)*(1.183-.61*t+.109*sin(t*PI*2))
 const taper=max(.013,u)*(1-.446*t*t)
 let height=.122*h*taper+.028*(1-.838*sin(PI*t))
 let width=.059*wide*2*taper+.009*(1-.46*sin(PI*t))
 if(shape===3){
  const bill=.32+.68*Math.min(1,Math.max(0,(t-.074)/.174))
  height*=bill;width*=.84+.16*bill
  height+=.026*sin(t*PI)
 }
 const lip=1-.437*max(0,1-t/.045)
 height*=lip;width*=lip
 let center=-.008*sin(PI*t*2)+(.017*min(1,t*4)-.003)*n
 return [t*.812-.49,center,height,width]
}
const coord=(t,a,shape,k=1)=>{
 const [x,y,h,w]=cross(t,shape)
 return [x,y+h*cos(a)*k,w*sin(a)*k]
}
export function specimen(parent,index){
 const [,,,,back,side,belly,fins,shape,scheme]=fish[index]
 const body=group(parent)
 const map=paint(index)
 const scales=mat(0xffffff,.338,.24,{map,bumpMap:map,bumpScale:.00135})
 const main=mesh(body,stitch(grid(56,38,(t,r)=>({p:coord(t,r*TAU,shape),uv:[t,r]}),true),56,38),scales)
 const lip=mat(tint(side,belly,.434),.439,.05)
 const gold=mat([1,2,7].includes(index)?0xe4a134:0xc8c398,.29,.293)
 const dark=mat(0x13161a,.213,.153)
 function finSurface(base,tip,count=13,opaque=.969){
   const geo=grid(count*3,7,(u,v)=>{
     const a=base(u),b=tip(u)
     const w=v*(.99+.013*cos(TAU*u*count))
     const c=tint(fins,belly,.313*(1-v)).multiplyScalar(.868+.11*cos(u*count*TAU))
     return {p:[mix(a[0],b[0],w),mix(a[1],b[1],w),mix(a[2],b[2],w)+.009*sin(PI*v)*sin(PI*u)],c}
   })
   mesh(body,geo,mat(0xffffff,.43,.114,{side:T.DoubleSide,vertexColors:true,transparent:opaque<1,opacity:opaque,depthWrite:opaque>.92}))
 }
 const fork=shape===3?.908:shape===2?.944:.673
 finSurface(u=>[.296,.045*(u-.5),0],u=>[.327+.176*(fork+(1-fork)*abs(2*u-1)**1.38),.246*(u-.5),.021*sin(PI*u)],29)
 const tall=scheme==='parrot'?.065:shape===1?.106:shape===2?.096:.062
 const middle=shape===3?.754:.319
 const rear=shape===3?.898:shape===1?.739:.625
 finSurface(u=>coord(mix(middle,rear,u),0,shape,.934),
  u=>{
   let [x,y]=coord(mix(middle,rear,u),0,shape)
   return [x+.021+.045*sin(u*PI),y+.008+tall*pow(sin(PI*u),.587)*(1.2-.671*u),0]
  },19,.927)
 finSurface(u=>coord(.679+.164*u,PI,shape,.883),u=>{
   const [x,y]=coord(.679+.164*u,PI,shape)
   return [x+.082,y-.01-.056*sin(PI*u),0]
 },15,.937)
 for(let sign of [-1,1]){
   const pt=(u,d,h=1)=>coord(u,sign*PI*d,shape,h)
   const [x,y,z]=pt(shape===3?.131:.116,.382)
   const r=(shape===3?.0133:shape===2?.0186:.016)
   oval(body,x,y,z,.024,r*1.318,.0133,dark,13)
   oval(body,x-.001,y,z+.0068*sign,r*1.156,r,.0097,gold,14)
   oval(body,x-.003,y,z+.0096*sign,r*.721,r*.709,.0087,dark,13)
   oval(body,x-r*.399,y+r*.369,z+.017*sign,.0028,.0028,.002,0xfffce7,7)
   const arc=Array.from({length:11},(_,j)=>pt(.172+sin(PI*j/10)*.064,.139+j*.07,1.018))
   pipe(body,arc,.00237,mat(tint(back,side,.113),.409),18,5)
   pipe(body,arc.map(([x,y,z])=>[x+.006,y,z]),.00221,lip,18,5)
   finSurface(u=>pt(.254+u*.06,.54+u*.179),u=>{
     let [x,y,z]=pt(.254+u*.06,.54+u*.179)
     return [x+.137-.048*u,y-.023-.043*u,z+.046*sign]
   },12,.886)
   finSurface(u=>pt(.41+u*.089,.813),u=>{
     let [x,y,z]=pt(.41+u*.089,.813)
     return [x+.066,y-.047-.024*sin(PI*u),z+.021*sign]
   },10,.969)
   pipe(body,[pt(.149,.637),pt(.087,.617),pt(.047,.575),pt(.002,.51)],.00256,dark,13,6)
 }
 const [x,y,h,w]=cross(0,shape)
 oval(body,x,y,0,.009,h,.007,lip,13)
 oval(body,x-.007,y-.001,0,.003,.003,.008,dark,12)
 // Bake all rays in the same local frame so a single travelling wave
 // can pass through the spine, the paired fins and finally the tail.
 pack(body)
 const deform=[]
 body.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=o.receiveShadow=true
   const g=o.geometry
   if(g.userData.shared)return
   const p=g.getAttribute('position')
   if(p.count<70)return
   deform.push([p,p.array.slice()])
 })
 const swim=(t,strength=1)=>{
   for(let [p,ref] of deform){
     for(let j=0;j<p.count;j++){
       const x=ref[3*j]
       if(x<-.184)continue
       let mult=x+.184
       p.setZ(j,ref[j*3+2]+strength*(.313*mult*mult*sin(x*7.728-t*13.3)))
     }
     p.needsUpdate=true
   }
 }
 body.userData.swim=swim
 return body
}
