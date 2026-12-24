import * as T from 'three'
import {V,mix,tint,group,oval,box,block,rod,cyl,pipe,ring,ao,flat,pack,PI,TAU,rng,mat,mesh,grid,tex,canvasTex,plane,dispose,textured,imageTex} from './geo'
import {paintLabel} from './postalArt'
import {xCell,zCell,level,seated} from './tiltRules'
const {abs,min,max,cos,sin,hypot,sqrt}=Math
const colour=[0xfc4b30,0x3ee1eb,0xffcf45],ink=['#de382d','#10afb8','#fbbe29']
const gold=0xc8964b,lime=0x9aefe3
function leather(){
 return textured('fabric_pattern_07',0x194462,.769,.171)
}
function tag(name,no){
 return paintLabel('pass-'+no,448,195,(c,W,H)=>{
  c.fillStyle='#e6cb9a';c.fillRect(0,0,W,H)
  c.fillStyle=c.strokeStyle='#79361e';c.textAlign='center'
  c.lineWidth=4;c.strokeRect(7,7,W-14,H-14);c.strokeRect(15,15,W-30,H-30)
  c.font='bold 42px Georgia';c.fillText('С . П . Б .',W*.5,66)
  c.font='bold 56px Georgia';c.fillText(name,W*.5,130,390)
  c.font='23px Georgia';c.fillText(no,W*.5,169)
 })
}
export function blueCase(w){
 const q=group(w.live,20.5,17.204,20.8),skin=leather(),brass=mat(0xb38649,.387,.562)
 const lining=mat(0x612c1c,.781),band=mat(0x321e17,.785),edge=mat(0x263943,.629,.129)
 q.rotation.y=Math.PI+.081
 const lid=group(q,0,.373,-.369)
 box(q,0,.19,0,1.154,.361,.801,skin,.059,3)
 box(lid,0,.069,.369,1.16,.157,.81,skin,.039,3)
 box(q,0,.352,0,1.17,.033,.821,lining,.014)
 box(lid,0,-.012,.369,1.169,.032,.822,band,.014)
 const inner=group(lid,0,-.035,.369)
 box(inner,0,0,0,1.071,.012,.744,lining,.007)
 plane(inner,0,-.012,0,.407,.187,tag('КРОНШТАДТ','17 • 08')).rotation.x=PI/2
 box(q,0,.382,0,1.073,.023,.744,band,.011)
 const board=group(q,0,.395,0)
 box(board,0,0,0,.588,.023,.589,0x1a393d,.012)
 for(let k=0;k<8;k++)for(let s of [0,1]){
   let b=group(board);b.rotation.y=s*PI/2
   box(b,0,.011,k*.08-.28,.56,.003,.0029,brass)
 }
 for(let [x,z,r,c]of [[1,0,.032,0xe13229],[-2,3,.029,0x37c4d3],[2,1,.029,0xffbc3f]])oval(board,x*.08,.043,z*.08,r,r,r,mat(c,.181,.352))
 for(let j of [-1,1]){
   const x=j*.391
   for(let k of [-1,1]){
     box(q,x,.185,k*.399,.076,.332,.018,lining,.006)
     box(lid,x,.068,k*.403+.369,.076,.099,.02,lining,.007)
     for(let a of [.061,.278])cyl(q,x,a,k*.413,.009,.009,brass,13).rotation.x=PI/2
     box(q,j*.543,.041,k*.369,.093,.055,.09,brass,.016)
     box(lid,j*.544,.117,k*.369+.369,.091,.066,.091,brass,.016)
   }
   box(q,x,.016,0,.083,.022,.728,lining,.011)
   box(lid,x,.148,.369,.083,.018,.738,lining,.009)
   box(q,x,.302,.423,.134,.134,.021,brass,.013)
   box(q,x,.348,.44,.068,.149,.019,brass,.017)
   cyl(q,x,.289,.453,.016,.009,band,19).rotation.x=PI/2
   cyl(q,j*.137,.28,.415,.037,.03,brass,19).rotation.x=PI/2
   cyl(q,j*.137,.28,.432,.019,.024,band,19).rotation.x=PI/2
   box(q,j*.346,.397,.13,.056,.013,.25,brass,.006)
   box(q,j*.346,.397,-.14,.056,.013,.25,brass,.006)
 }
 pipe(q,[[-.136,.28,.442],[-.145,.31,.482],[0,.348,.481],[.145,.31,.482],[.136,.28,.442]],.024,band,22,8)
 const paper=plane(lid,.021,.151,.23,.396,.183,tag('ОХТА','№ 17 / АРХИВ'))
 paper.rotation.set(-PI/2,.0,-.068)
 const pass=plane(lid,-.09,.151,.592,.271,.129,tag('ЛАГУНА','Багаж № 42'))
 pass.rotation.set(-PI/2,0,.268)
 ao(q,0,.001,0,2.151,1.518,.64)
 w.hit(20.5,17.476,20.8,1.137,.551,.8)
 w.perch([20.238,17.745,20.514],[20.773,17.745,20.514],'Чемодан Бруно')
 // Keep the hinges independent while batching each rigid half.
 lid.removeFromParent();pack(q);pack(lid);q.add(lid)
 return (f,s,dt)=>{
  q.visible=f.p.distanceToSquared(q.position)<21**2
  lid.rotation.x=T.MathUtils.damp(lid.rotation.x,s.band?-1.545:0,4,dt)
 }
}
function symbol(c,v,x,y,r,c2){
  c.fillStyle=c2
  c.save();c.translate(x,y)
  c.beginPath()
  if(v===0){
    c.moveTo(0,-r);c.lineTo(r*.963,r*.755);c.lineTo(-r*.963,r*.755)
  }else if(v===1){
    c.rotate(PI/4);c.rect(-r*.724,-r*.724,r*1.448,r*1.448)
  }else{
    for(let j=0;j<10;j++){
      let a=TAU*j/10,r0=r*(j%2?.499:1.081)
      c.lineTo(sin(a)*r0,-cos(a)*r0)
    }
  }
  c.closePath();c.fill();c.restore()
}
function brassTrack(l,n){
 const rnd=rng(117)
 return paintLabel('dockRail'+n,1300,1300,(c,W,H)=>{
   c.fillStyle='#16464b';c.fillRect(0,0,W,H)
   const r=W/n
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     let x=(i+.5)*r,y=(j+.5)*r
     c.lineWidth=1.56;c.strokeStyle='#c79c5b64'
     c.strokeRect(i*r,j*r,r,r)
     c.fillStyle=(i+j)%2?'#adfcef0d':'#091f2117'
     c.fillRect(i*r,j*r,r,r)
     c.fillStyle='#dbb47278'
     for(let a=0;a<4;a++){
       c.save();c.translate(x,y);c.rotate(a*PI*.5)
       c.fillRect(-r*.448,-r*.446,r*.096,2.5)
       c.fillRect(-r*.448,-r*.446,2.5,r*.096)
       c.restore()
     }
     c.beginPath();c.arc(x,y,3.9,0,TAU);c.fill()
   }
   // A small engraved compass rose beneath the playing grid.
   c.save();c.translate(W*.5,H*.5)
   c.lineWidth=2.7;c.strokeStyle='#d2af734d'
   for(let f of [.276,.292,.36]){c.beginPath();c.arc(0,0,f*W,0,TAU);c.stroke()}
   for(let i=0;i<48;i++){
     c.rotate(TAU/48)
     c.fillStyle='#ceab722c';c.fillRect(-1,.298*W,3,17)
     if(i%6)continue
     for(let a of [-1,1]){
       c.fillStyle=a<0?'#d1a55f21':'#09080426'
       c.beginPath();c.moveTo(0,0);c.lineTo(W*.051*a,W*.084);c.lineTo(0,W*(i%12?.28:.401));c.fill()
     }
   }
   c.restore()
   for(let j=0;j<190;j++){
     c.strokeStyle='#d5b47a1b';c.lineWidth=rnd()*1.9
     let x=rnd()*W,y=rnd()*H
     c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*56,y+rnd()*51);c.stroke()
   }
 },.633)
}
function socketLabel(i){
 return paintLabel('pinhole/hue'+i,152,152,(c,W,H)=>{
   c.fillStyle='#121a22';c.fillRect(0,0,W,H)
   c.lineWidth=12;c.strokeStyle=ink[i];c.beginPath();c.arc(76,76,68,0,TAU);c.stroke()
   symbol(c,i,76,76,47,ink[i])
 })
}
function screw(g,x,y,z,m){
 cyl(g,x,y,z,.037,.023,m,13);box(g,x,y+.0119,z,.064,.002,.009,0x30160d).rotation.y=x*8.23+z*5.11
}
export function desk(g,s){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,1,.1,96)
 scene.background=new T.Color(0x14201e);scene.environment=g.world.scene.environment;scene.environmentIntensity=.931
 const main=new T.DirectionalLight(0xffdfaf,3.32)
 main.position.set(-6.51,11,5.85);main.castShadow=true
 Object.assign(main.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.6,far:33})
 main.shadow.camera.updateProjectionMatrix();main.shadow.mapSize.set(1536,1536)
 main.shadow.bias=-.00014;main.shadow.normalBias=.013
 const fill=new T.DirectionalLight(0xa2e0ff,1.32)
 fill.position.set(5,6,-3)
 scene.add(main,main.target,fill,new T.HemisphereLight(0xffefdb,0x775138,1.066))
 const l=level(s.seed,s.chapter),n=l.n
 const xy=k=>[xCell(k,n)-(n-1)*.5,zCell(k,n)-(n-1)*.5]
 const base=group(scene),table=group(scene),frame=group(table)
 const bronze=mat(gold,.317,.68),copper=mat(0xac643b,.325,.6),old=mat(0x5c331d,.538,.336),steel=mat(0x9badb6,.366,.56),ebony=mat(0x241c14,.551),mahogany=textured('wood_table_001',0x9f5f45,.706,.327)
 const h=n*.5+.246
 block(base,0,-1.001,0,100,.31,65,textured('wood_table_001',0x69412b,.64,.374),18)
 box(base,0,-.691,0,n+3.63,.33,n+2.74,leather(),.19)
 box(base,0,-.501,0,n+3.38,.096,n+2.498,0x77512a,.046)
 box(base,0,-.439,0,n+3.24,.089,n+2.371,0x261917,.036)
 box(base,0,-.38,0,n+3.049,.067,n+2.19,0x542b22,.025)
 ao(base,0,-.342,0,n*1.956,n*1.975,.89)
 box(frame,0,-.126,0,n+.344,.233,n+.344,ebony,.071)
 plane(frame,0,0,0,n,n,brassTrack(l,n)).rotation.x=-PI/2
 for(let a=0;a<4;a++){
   let r=group(frame);r.rotation.y=a*PI*.5
   block(r,0,-.029,h,n+.963,.482,.473,mahogany,5.55,.056)
   box(r,0,.197,h,n+.977,.067,.117,bronze,.028)
   box(r,0,.11,h-.205,n+.006,.219,.051,bronze,.021)
   for(let j=0;j<n;j++){
     let x=j-(n-1)/2
     screw(r,x,.233,h,old)
   }
   for(let k of [-1,1]){
     box(r,k*(h-.057),.143,h,.398,.24,.572,bronze,.034)
     screw(r,k*(h-.057),.265,h,steel)
   }
   const handle=group(base);handle.rotation.y=a*PI*.5
   for(let side of [-1,1]){
    rod(handle,[side*(h-.96),-.331,h+.336],[side*(h-.96),.065,h+.336],.089,bronze)
    cyl(handle,side*(h-.96),.084,h+.336,.119,.061,copper)
    screw(handle,side*(h-.96),.119,h+.336,ebony)
   }
   for(let s of [-1,1]){
     rod(handle,[.249*s,.066,h+.603],[.27*s,-.357,h+.487],.072,bronze)
   }
   rod(handle,[-.272,.079,h+.624],[.272,.079,h+.624],.114,old,18)
   rod(handle,[-.196,.079,h+.624],[.196,.079,h+.624],.129,mahogany,18)
 }
 for(let k of l.wall){
  const [x,z]=xy(k)
  box(frame,x,.062,z,.977,.126,.977,ebony,.054)
  box(frame,x,.194,z,.896,.303,.896,old,.068)
  box(frame,x,.371,z,.848,.084,.848,bronze,.043)
  box(frame,x,.414,z,.676,.011,.676,copper,.005)
  ring(frame,x,.422,z,.222,.018,bronze,23).rotation.x=-PI/2
  screw(frame,x,.431,z,steel)
 }
 const stops=l.pins.map((line,j)=>{
   let block=group(table)
   for(let k of line){
     const [x,z]=xy(k)
     box(block,x,.137,z,.941,.307,.944,steel,.051)
     for(let a=-2;a<=2;a++)box(block,x+.135*a,.294,z,.066,.028,.556,0x34464d,.012).rotation.y=-.294
     for(let a of [-1,1])box(block,x,.3,z+.421*a,.802,.032,.076,0xffd77b,.013)
     box(frame,x,.006,z,.973,.018,.969,0x273335,.012)
     for(let c of [-1,1]){
      box(frame,x+.448*c,.018,z,.027,.014,.902,0xc9c7a8)
      for(let t=-1;t<2;t++)box(frame,x+.225*t,.018,z+.433*c,.154,.014,.046,0xffd585)
     }
   }
   block.position.y=j===s.lever?0:-.34
   return pack(block)
 })
 const goals=l.end.map((k,i)=>{
   const [x,z]=xy(k)
   cyl(frame,x,.008,z,.414,.016,ebony)
   ring(frame,x,.019,z,.405,.023,mat(colour[i],.3,.134),37).rotation.x=-PI/2
   const m=socketLabel(i)
   const item=plane(frame,x,.024,z,.772,.772,m);item.rotation.x=-PI/2
   const on=ring(table,x,.095,z,.441,.028,flat(colour[i]),34);on.rotation.x=-PI/2
   return on
 })
 pack(frame);pack(base)
 const parts=s.active.map((v,i)=>{
   const [x,z]=xy(v),q=group(table,x,0,z)
   const skin=mat(colour[i],.223,.279,{emissive:colour[i],emissiveIntensity:.133})
   const ball=oval(q,0,.348,0,.345,.345,.345,skin,42)
   let band=ring(ball,0,0,0,.997,.021,bronze,38)
   const spot=paintLabel('stencil'+i,118,118,(c,W,H)=>{
    c.clearRect(0,0,W,H);c.fillStyle='#fff1c8';c.beginPath();c.arc(59,59,56,0,TAU);c.fill();symbol(c,i,59,59,36,'#242427')
   })
   const med=plane(q,0,.697,0,.278,.278,spot);med.rotation.x=-PI/2
   ao(q,0,.029,0,.988,.99,.917)
   return {q,ball,med}
 })
 let previous=s.n,from=null,t0=0,span=0,dir=-1
 let frameNode=null
 function tick(g,d,dt){
   let now=g.now()
   if(d.n!==previous){
    previous=d.n;from=parts.map(e=>e.q.position.clone())
    span=max(133,d.until-now);t0=now;dir=d.dir
   }
   let u=span?min(1,max(0,(now-t0)/span)):1
   let bump=sin(u*PI)
   for(let j=0;j<2;j++)stops[j].position.y=T.MathUtils.damp(stops[j].position.y,j===d.lever?.037:-.343,17,dt)
   table.rotation.x=dir===0?bump*.047:dir===2?-bump*.047:0
   table.rotation.z=dir===3?bump*.047:dir===1?-bump*.047:0
   const step=min(1,u/.92)
   for(let i=0;i<parts.length;i++){
     const {q,ball}=parts[i],origin=from?.[i]
     const [x,z]=xy(d.active[i])
     const v=u<.92?step*step:1-.024*sin((u-.92)/.08*PI)
     let a=origin?mix(origin.x,x,v):x,b=origin?mix(origin.z,z,v):z
     ball.rotation.z-=(a-q.position.x)/.345;ball.rotation.x+=(b-q.position.z)/.345
     q.position.set(a,u<1&&dir===-1?.211*bump:0,b)
     goals[i].visible=d.active[i]===l.end[i]&&u>=.935
     goals[i].position.y=.111+.029*sin(g.t*6.17)
   }
   if(!frameNode?.isConnected)frameNode=document.querySelector('.lockPortal')
   if(!frameNode)return
   const {left,top,width,height}=frameNode.getBoundingClientRect()
   const w=innerWidth,h=innerHeight
   let dist=(n+2.681)/(2*Math.tan(27*PI/360))*max(1,height/width)
   cam.setViewOffset(width,height,-left,-top,w,h)
   cam.position.set(0,dist*.98466,dist*.175)
   cam.lookAt(0,0,.162)
   cam.updateMatrixWorld()
 }
 return {scene,cam,tick,dispose(){main.shadow.dispose();scene.environment=null;dispose(scene)}}
}
