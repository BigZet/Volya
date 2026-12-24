import * as T from 'three'
import {V,rng,PI,TAU,ring,rod,ao,pack,mesh,mat,cyl,box,plane,group,flat,label,glow,canvasTex} from './geo'
import {lamp,screen,rows,extent,foot} from './escapeFilmRules.js'

function reel(g,z){
 const a=group(g,.157,.168,z)
 const iron=mat(0x746e61,.35,.64),rim=mat(0xddb374,.33,.54)
 cyl(a,0,0,0,.096,.034,0x2a1e14,44).rotation.z=PI/2
 for(let side of [-1,1]){
  const k=group(a,.019*side,0,0);k.rotation.y=PI/2
  ring(k,0,0,0,.117,.005,iron,56)
  ring(k,0,0,0,.105,.0085,rim,52)
  cyl(k,0,0,0,.044,.007,iron,24).rotation.x=PI/2
  cyl(k,0,0,.003*side,.022,.018,rim,16).rotation.x=PI/2
  for(let i=0;i<6;i++){
   const m=group(k);m.rotation.z=i*TAU/6
   box(m,0,.07,0,.018,.073,.006,iron,.0027)
   cyl(m,0,.031,.004*side,.004,.004,rim,8).rotation.x=PI/2
  }
 }
 a.rotation.x=z*6
 pack(a)
 return a
}
export function projector(w){
 const root=w.sections?.study||w.live
 const rig=group(root,...lamp)
 rig.rotation.x=-.23;rig.rotation.y=-.0168
 const g=group(rig)
 const brass=mat(0xd6aa6b,.38,.67),brushed=mat(0x687878,.41,.61)
 const shell=mat(0x244e51,.42,.18),dark=mat(0x172022,.36,.45),red=mat(0xb53924,.36,.35)
 const base=group(root,9.43,2.424,4.115)
 ao(base,0,.002,0,.555,.573,.83)
 box(base,0,.022,0,.312,.035,.345,dark,.009)
 box(base,0,.046,0,.292,.022,.331,brushed,.006)
 for(let k of [-1,1]){
  box(base,k*.119,.106,.024,.026,.155,.192,shell,.008).rotation.x=-.2
  cyl(base,k*.149,.17,.011,.032,.039,brass,21).rotation.z=PI/2
  cyl(base,k*.17,.17,.011,.025,.011,dark,16).rotation.z=PI/2
 }
 pack(base)
 box(g,0,-.022,.308,.254,.242,.375,shell,.023)
 box(g,0,-.023,.303,.263,.213,.348,dark,.013)
 box(g,-.003,-.028,.309,.264,.208,.342,shell,.011)
 box(g,-.012,.096,.296,.221,.01,.319,brass,.004)
 for(let i=0;i<11;i++){
  box(g,-.047,.104,.374-i*.019,.112,.005,.009,dark,.002)
  box(g,-.134,-.011,.422-i*.011,.012,.11,.006,dark,.002)
  box(g,.132,-.031,.422-i*.016,.009,.082,.008,dark,.002)
 }
 for(let k of [-1,1])for(let j of [-1,1]){
  const x=k*.104,y=j*.079-.026
  cyl(g,x,y,.124,.008,.015,brass,10).rotation.x=PI/2
  box(g,x,y,.115,.008,.002,.002,dark)
 }
 for(let [z,r,d,m]of [[.11,.093,.063,dark],[.091,.09,.015,brass],[.058,.076,.06,brushed],[.024,.081,.024,dark],[.008,.079,.008,brass]]){
  cyl(g,0,0,z,r,d,m,48).rotation.x=PI/2
 }
 for(let i=0;i<46;i++){
  const m=group(g);m.rotation.z=i*TAU/46
  box(m,0,.076,.056,.005,.004,.043,dark,.001)
 }
 ring(g,0,0,.012,.068,.007,dark,48)
 const glass=mat(0x478e99,.1,.42,{emissive:0xffd492,emissiveIntensity:0})
 cyl(g,0,0,.009,.066,.008,glass,48).rotation.x=PI/2
 for(let i=0;i<3;i++){
  cyl(g,-.14,-.08,.174+i*.048,.018,.032,[red,brass,brushed][i],16).rotation.z=PI/2
  box(g,-.158,-.075,.174+i*.048,.005,.012,.004,dark)
 }
 for(let z of [.169,.462]){
  const o=group(g,.127,.114,z+(z>.4?-.046:.046))
  o.rotation.x=z>.4?.677:-.677
  box(o,0,0,0,.018,.192,.023,brushed,.006)
  box(o,.015,.076,0,.04,.024,.022,brass,.005)
 }
 box(g,.158,.108,.3,.009,.006,.297,0x2e2116)
 for(let z of [.186,.45]){
  cyl(g,.161,.064,z,.016,.033,brass,21).rotation.z=PI/2
 }
 box(g,-.135,-.014,.211,.006,.078,.133,brass,.003)
 const sign=label(g,'НЕВА   17',-.139,-.014,.211,.127,.066,'#153338','#ffddb2','bold',288)
 sign.rotation.y=-PI/2
 pack(g)
 const r1=reel(rig,.164),r2=reel(rig,.451)
 const bloom=glow(rig,0,0,-.019,.553,0xffde9d,.99)
 const rays=[]
 const random=rng(2685)
 for(let i=0;i<134;i++){
  const d=random()*.83+.06
  rays.push((random()-.5)*extent[0]*d,(random()-.5)*extent[1]*d,-d*3.175)
 }
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.Float32BufferAttribute(rays,3))
 const points=new T.Points(motes,new T.PointsMaterial({color:0xffe8c4,transparent:true,depthWrite:false,opacity:.49,size:.0051,blending:T.AdditiveBlending,toneMapped:false}))
 rig.add(points)
 w.hit(9.43,2.569,4.119,.272,.29,.335)
 return (t,dt,value)=>{
  bloom.visible=points.visible=!!value
  glass.emissiveIntensity=value*1.05
  if(!value)return
  points.rotation.z=.016*Math.sin(t*.84);points.position.y=.026*Math.sin(t*.75)
  points.position.x=.017*Math.cos(t*.6)
  r1.rotation.x-=dt*1.74*value;r2.rotation.x-=dt*1.75*value
  bloom.material.opacity=(.83+.13*Math.sin(t*28))*value
 }
}
const ceiling=3.319
export function sheet(w){
 const root=w.sections?.study||w.live
 const [x,y,z]=screen,[width,height]=extent,top=y+height*.5
 const mount=group(root,x,top,z-.035),all=group(root,x,top,z)
 const copper=mat(0xc79962,.35,.56),bark=mat(0x87542c,.76,.02),ink=mat(0x242124,.53,.35)
 for(let side of [-1,1]){
  const xx=(width*.5-.054)*side
  rod(mount,[xx,.033,0],[xx,ceiling-top,0],.007,ink)
  cyl(mount,xx,ceiling-top,0,.034,.056,copper)
  box(mount,xx,.03,0,.045,.095,.053,ink,.009)
 }
 const half=width*.5
 rod(mount,[-half-.06,.014,0],[half+.06,.014,0],.043,ink,32)
 for(let side of [-1,1]){
  const u=half*side
  rod(mount,[u,.014,0],[u+.034*side,.014,0],.046,copper,32)
  rod(all,[u,-.026,0],[u,-height+.013,0],.01,ink)
 }
 const screenMat=flat(0xffeaca,{side:T.DoubleSide,toneMapped:false})
 const image=plane(all,0,-height*.5,0,width,height,screenMat)
 rod(all,[-half-.015,-height,0],[half+.015,-height,0],.021,bark,18)
 for(let side of [-1,1])rod(all,[half*side,-height,0],[(half+.03)*side,-height,0],.022,copper,18)
 pack(mount);pack(all)
 const rods=rows.map((row,i)=>{
  const line=[foot(i,-1.058),foot(i,1.058),row.name+' · '+(i+1)]
  const [a,b]=line,span=b[0]-a[0],h=ceiling-a[1]
  const g=group(root,a[0],ceiling,a[2])
  rod(g,[-.04,-h-.017,0],[span+.04,-h-.017,0],.017,bark,16)
  const tint=flat(row.color,{toneMapped:false})
  for(let side of [0,1]){
   const x=side*span+(side?.017:-.017)
   rod(g,[x,0,0],[x,-h-.011,0],.0037,0xcdad83,8)
   cyl(g,x,.015,0,.021,.068,copper,10)
   rod(g,[x-.026,-h-.017,0],[x+.026,-h-.017,0],.0195,copper,14)
   rod(g,[x-.012,-h-.017,0],[x+.012,-h-.017,0],.021,tint,14)
   for(let j=0;j<i+1;j++)cyl(g,x,-h+.028+j*.031,0,.0096,.021,tint,9)
  }
  pack(g)
  const mark=group(g,span*.5,-h-.069)
  ring(mark,0,0,0,.043,.0037,tint,26)
  label(mark,String(i+1),0,0,0,.067,.054,'#201f20',row.color,'bold',96)
  const cue=group(g,0,-h-.017)
  rod(cue,[-.061,0,0],[.061,0,0],.0189,tint,12)
  rod(cue,[-.012,0,0],[.012,0,0],.02,ink,12)
  return {g,line,cue,span}
 })
 let assembled=false,texture
 const entries=rods.map(r=>r.line)
 function setRails(f,on){
  if(on===assembled)return
  if(on)w.perches.push(...entries)
  else{
   for(let row of entries){
    const i=w.perches.indexOf(row)
    if(i>=0)w.perches.splice(i,1)
   }
   if(entries.includes(f?.seat?.line?.data))f.unseat(true)
   if(entries.includes(f?.dock?.choice?.line?.data)){
    f.dock=null;f.fly=true;f.ignoreSeat=.37
   }
  }
  if(f)f.rails=null
  assembled=on
 }
 return {
  set(value,f,lit,poses){
   const stretch=value*value*(3-2*value)
   all.visible=value>.015
   all.scale.y=Math.max(.005,stretch)
   setRails(f,lit&&stretch>.976)
   for(let [i,row]of rods.entries()){
    const {g,cue,span}=row
    g.visible=all.visible
    g.scale.y=all.scale.y
    const p=poses?.find(t=>t.row===i&&!t.print)
    cue.visible=!!p
    if(p)cue.position.x=span*.5+p.u*p.d
   }
  },
  canvas(render){
   if(!texture){
    texture=canvasTex(render.W,render.H,()=>{})
    texture.anisotropy=2;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
    screenMat.map=texture;screenMat.color.setHex(0xffffff)
    screenMat.needsUpdate=true
   }
   texture.needsUpdate=true;return texture.image.getContext('2d')
  },
  entries
 }
}
