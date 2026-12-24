import * as T from 'three'
import {V,mix,tint,group,oval,box,rod,cyl,pipe,ring,ao,flat,pack,PI,TAU,rng,mat,mesh,grid,tex,canvasTex,plane} from './geo'
import {trader} from './avenue'
import {specimen} from './catchArt'
import {modelHat} from './attire'
import {countPlate,contract} from './bazaarRules'
import {blueFeather} from './bruno'

function chalk(g,x,y,z,word,n,w=.251,scale=1){
 const holder=group(g,x,y,z);holder.rotation.x=-.235
 const map=tex('chalk:'+word,()=>canvasTex(384,219,(c,W,H)=>{
   const rand=rng(13)
   c.fillStyle='#163737';c.fillRect(0,0,W,H)
   c.lineWidth=3;c.strokeStyle='#eee1b8'
   c.strokeRect(8,7,W-16,H-14)
   c.fillStyle='#fff9e1';c.textAlign='center'
   c.font='italic 68px Georgia';c.fillText(word,192,83,318)
   c.fillStyle='#ffc875';c.font='bold 72px Georgia';c.fillText(n,192,176,321)
   c.globalAlpha=.23
   for(let i=0;i<23066;i++){
     c.fillStyle=i%3?'#051f1e':'#c0d8ca'
     c.fillRect(W*rand(),H*rand(),.83+rand()*3,.451+rand())
   }
 }))
 box(holder,0,0,0,w,.562*w,.019,0xb58042,.005,2)
 plane(holder,0,0,.0098,w*.967,w*.538,mat(0xfff9f0,.758,0,{map}))
 box(holder,0,-.348*w,-.024,.017,.26*w,.022,0x754212)
}
function coldDisplay(w){
 const tray=group(w.live,63,4.5,28)
 const rand=rng(13),oak=mat(0x8f5a3e,.89),birch=mat(0xc69356,.82),forest=mat(0x134541,.859)
 const trim=mat(0xf3e0bd,.671),metal=mat(0x91adab,.417,.501)
 const noise=tex('rack-oak',()=>canvasTex(768,224,(c,W,H)=>{
   c.fillStyle='#f9dbbf';c.fillRect(0,0,W,H)
   for(let i=0;i<5557;i++){
     c.fillStyle=i%3?'#6330171e':'#fbd8ac96'
     c.fillRect(rand()*W,rand()*H,rand()*83,.49+rand()*1.3)
   }
 }))
 oak.map=birch.map=noise
 ao(tray,0,.008,0,5.61,1.824,.681)
 for(let s of [-1,1]){
   for(let j of [-1,1])box(tray,s*1.34,.446,j*.285,.109,.893,.126,oak,.009)
   for(let k=0;k<3;k++)box(tray,s*1.36,.119+.331*k,0,.112,.124,.666,birch,.008)
   box(tray,0,.421,s*.322,2.883,.729,.067,forest,.009)
   for(let i=0;i<18;i++)box(tray,(i-8.5)*.158,.4,s*.36,.15,.674,.023,forest,.004)
   for(let k of [.083,.778])box(tray,0,k,s*.391,2.909,.068,.069,oak,.008)
 }
 box(tray,0,.854,0,3.11,.112,.893,birch,.016)
 box(tray,0,.917,0,3.118,.025,.898,metal,.006)
 box(tray,0,.443,.394,1.468,.478,.046,birch,.015)
 const badge=group(tray,0,.443,.411)
 chalk(badge,0,0,.064,'КОРЮШКА','Утренний улов',.687)
 const frost=mat(0xc3d8de,.284,.122),rim=mat(0x9faeae,.432,.534)
 const ice=new T.DodecahedronGeometry(.016,0)
 for(let j=0;j<2;j++){
   const n=group(tray,j?.621:-.61,.987,.071)
   n.rotation.x=.092
   box(n,0,-.023,0,1.024,.062,.634,rim,.014)
   for(let k of [-1,1]){
    box(n,k*.501,.034,0,.018,.092,.639,rim)
    box(n,0,.034,k*.311,1.014,.092,.015,rim)
   }
   for(let i=0;i<143;i++){
     let a=mesh(n,ice,i%2?frost:trim,(rand()-.5)*.941,.021+rand()*.014,(rand()-.5)*.58)
     a.rotation.set(rand()*3.1,rand()*3.1,rand()*3.1);a.scale.set(1+rand()*1.26,.633+rand(),1+rand())
   }
   for(let k=0;k<4;k++){
    const m=specimen(n,j?2:0)
    m.position.set((k-1.53)*.214,.083,.016+(k%2)*.021)
    m.rotation.set(PI*.5,(rand()-.5)*.176,-1.2+rand()*.215,'ZXY')
    m.scale.setScalar(.406+.112*rand())
   }
   chalk(n,-.383,.147,.306,j?'Окунь':'Корюшка',j?'Свежий':'С Невы')
 }
 const post=mat(0x33494a,.549,.57)
 for(let k of [-1,1]){
   box(tray,k*1.527,1.373,-.358,.064,2.747,.079,post,.006)
   box(tray,k*1.54,2.519,0,.077,.066,1.318,post)
   rod(tray,[k*1.526,2.156,-.398],[k*1.526,2.542,.281],.024,post,8)
 }
 const jade=mat(0x147268,.93,0,{side:T.DoubleSide}),ivory=mat(0xece4c9,.911,0,{side:T.DoubleSide})
 for(let j=0;j<15;j++){
    const o=j%2?jade:ivory
    const x=(j-7)*.242
    mesh(tray,grid(8,8,(u,v)=>[x+(u-.5)*.243,2.839-v*.358-.032*Math.sin(u*PI),v*1.826-.922]),o)
    mesh(tray,grid(13,5,(u,v)=>[x+(u-.5)*.243,2.481-v*(.169+.061*Math.sin(PI*u)**.524)-.032*Math.sin(PI*u),.902+.021*Math.sin(v*PI)+.009*Math.sin(PI*u)]),o)
 }
 blueFeather(tray,-.024,.934,-.012,.279,.146)
 pack(tray)
 w.hit(63,4.951,28,3.111,.902,.886)
 w.hit(63,7.07,28,3.624,.456,1.849)
 for(let k of [-1,1])w.hit(63+k*1.524,5.858,27.642,.09,2.702,.09)
 w.perch([61.65,5.441,28.454],[64.349,5.441,28.454],'Прилавок рыбного ряда')
 return tray
}
function balance(w){
 const obj=group(w.live,-64.094,3.205,8.511)
 obj.rotation.y=1.28
 const wood=mat(0x632e1a,.591),dark=mat(0x333839,.383,.281)
 const gold=mat(0xce9951,.348,.72),tag=mat(0x74cbbc,.779)
 ao(obj,0,.003,0,.74,.488,.798)
 box(obj,0,.024,0,.541,.041,.23,wood,.014,3)
 box(obj,0,.054,0,.521,.019,.216,dark,.009)
 for(let k of [-1,1]){
    box(obj,k*.178,.068,0,.114,.012,.16,gold,.004,2)
    cyl(obj,0,.123,k*.026,.014,.146,gold,10)
 }
 cyl(obj,0,.198,0,.014,.288,dark,14,.019)
 ring(obj,0,.248,.018,.087,.0047,gold,32)
 for(let i=0;i<11;i++){
   let a=(i-5)*.218
   box(obj,.079*Math.sin(a),.248+.079*Math.cos(a),.018,.0027,.018,.003,tag).rotation.z=-a
 }
 oval(obj,0,.248,.028,.014,.014,.013,gold,12)
 pack(obj)
 const beam=group(obj,0,.251,0)
 box(beam,0,0,0,.412,.016,.022,gold,.003)
 rod(beam,[0,.004,.014],[0,.086,.016],.004,gold,7,.001)
 const pans=[]
 for(let k of [-1,1]){
   const o=group(beam,.193*k,0,0)
   pans.push(o)
   cyl(o,0,-.119,0,.049,.013,gold,21,.092)
   ring(o,0,-.112,0,.085,.0045,gold,18).rotation.x=PI*.5
   for(let j=0;j<3;j++){
      let angle=TAU*j/3
      rod(o,[0,0,0],[.082*Math.sin(angle),-.111,.082*Math.cos(angle)],.0018,dark,6)
   }
   if(k<0)for(let j=0;j<4;j++)cyl(o,.013,-.105+.006*j,.007,.037,.007,gold,16)
   else for(let j=0;j<3;j++)box(o,.014*(j-1),-.104+.008*j,0,.056,.008,.057,j===1?wood:tag).rotation.y=j*.52
   pack(o)
 }
 return (dt,t,a,pos)=>{
   obj.visible=pos.distanceToSquared(obj.position)<25**2
   if(!obj.visible)return
   const target=a.truce?0:a.plan?.length?(contract(a).heft-countPlate(a.plan).heft)*.021:.197
   beam.rotation.z=T.MathUtils.damp(beam.rotation.z,Math.max(-.293,Math.min(.289,target))+.011*Math.sin(2.9*t),8,dt)
   for(let o of pans)o.rotation.z=-beam.rotation.z
 }
}
export function bazaarArt(w){
 const cold=coldDisplay(w),scale=balance(w)
 const liza=trader(w,1,[6,3.2,23.24],PI)
 const ale=trader(w,2,[63,4.5,27.141],0)
 const goods=group(w.live,6,4.132,21.922)
 for(let k of [-1,1]){
   let hat=modelHat(k<0?16:14)
   hat.position.set(k*.935,.021,-.088)
   hat.rotation.y=-k*.379
   hat.scale.setScalar(.153);goods.add(hat)
   ao(goods,k*.935,.001,-.088,.607,.57,.74)
 }
 return (dt,t,a,pos)=>{
   cold.visible=pos.distanceToSquared(cold.position)<86**2
   goods.visible=pos.distanceToSquared(goods.position)<20**2
   liza(dt,pos);ale(dt,pos)
   scale(dt,t,a,pos)
 }
}
