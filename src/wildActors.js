import * as T from 'three'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {V,group,oval,box,rod,cyl,pipe,ring,ao,lathe,flat,pack,PI,rng,mat} from './geo'
import {loadCharacter} from './worldActors'

const {max,min,sin,cos,abs,exp}=Math
const clamp=(u,a=0,b=1)=>min(b,max(a,u))
const ramp=(x,a,b)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function bind(w,root,name,axis,dy,k,setup){
 const holder=group(root)
 loadCharacter(w,name,scene=>{
   let ref
   scene.traverse(o=>{if(o.isMesh)ref=o})
   const geo=ref.geometry.clone()
   geo.userData={shared:false}
   // The scanning turntable's forward direction is not the hind-leg axis.
   geo.rotateY(-axis);geo.translate(0,dy,0);geo.scale(k,k,k)
   const material=ref.material.clone()
   material.userData={shared:false};material.roughness=.917;material.metalness=0
   const model=new T.SkinnedMesh(geo,material)
   const bones=[]
   function bone(x=0,y=0,z=0,parent=model){
     let b=new T.Bone();b.position.set(x,y,z);parent.add(b);b.index=bones.length;bones.push(b)
     return b
   }
   const base=bone(),joint=setup({bone,base,model,material})
   const xyz=geo.attributes.position
   const ids=new Uint16Array(xyz.count*4),weight=new Float32Array(xyz.count*4)
   for(let i=0;i<xyz.count;i++){
     const s=joint(xyz.getX(i),xyz.getY(i),xyz.getZ(i))
     if(!s){weight[i*4]=1;continue}
     let sum=0
     for(let [j,v]of s.entries()){const [b,r]=v;sum+=r;ids[i*4+j]=b.index;weight[i*4+j]=r}
     if(sum<1)weight[i*4+s.length]=1-sum
   }
   geo.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
   geo.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
   const skeleton=new T.Skeleton(bones)
   model.updateMatrixWorld(true);model.bind(skeleton);model.frustumCulled=false
   model.castShadow=model.receiveShadow=true
   w.cleanup.push(()=>skeleton.dispose())
   holder.add(model)
 })
 return holder
}
const ties=[0xd44228,0x43b7c4,0xc4a36d,0xb6462b,0x537db9]
function tag(neck,hound,i){
 const chain=group(neck,hound?0:.009,hound?.039:.052,hound?.023:.036)
 chain.rotation.x=hound?.441:.421
 chain.rotation.z=hound?-.017:-.083
 const strap=mat(ties[i%ties.length],.682),copper=mat(0xe2ad5b,.329,.517),stitches=mat(0xefd196,.791)
 const n=hound?.095:.069,height=hound?.014:.009
 const hoop=group(chain)
 hoop.scale.z=hound?1.126:1.053
 const leather=lathe(hoop,0,0,0,[[n-.004,-height],[n,-height],[n+.002,-height+.0015],[n+.002,height-.0015],[n,height],[n-.004,height],[n-.004,-height]],strap,36)
 leather.material.side=T.DoubleSide
 for(let s of [-1,1])ring(hoop,0,height*s,0,n,.00184,strap,36).rotation.x=PI*.5
 for(let j=0;j<49;j++){
    const a=PI*2*j/49
    const b=box(hoop,(n+.0022)*sin(a),-.57*height,(n+.0022)*cos(a),.0054,.001,.00082,stitches)
    b.rotation.y=a
 }
 for(let s of [-1,1])oval(hoop,s*(n+.002),.001,0,.0025,.0041,.0041,copper,8)
 const medal=group(chain,0,-height*.8,(n+.002)*hoop.scale.z)
 medal.rotation.x=-.567
 ring(medal,0,-.003,0,.0082,.0022,copper,14).rotation.y=PI*.5
 cyl(medal,0,-.024,0,.0155,.003,copper,19).rotation.x=PI*.5
 ring(medal,0,-.024,.00169,.013,.0007,copper,16)
 oval(medal,0,-.027,.00192,.006,.0049,.0008,0x443021,7)
 for(let j=0;j<3;j++)oval(medal,(j-1)*.0054,-.021-.001*abs(j-1),.00196,.0019,.0024,.001,0x443021,6)
 pack(chain)
}
export function animal(w,name,i){
 const dog=name==='hound'
 const obj=group(w.live),shade=ao(obj,dog?.039:-.037,.005,-.05,dog?.83:.431,dog?1.473:.768,.59)
 let pose=()=>{}
 const body=bind(w,obj,name,dog?.391:-.678,0,1,({bone,base,model,material})=>{
  if(!dog){
    const tints=[0xfff3dc,0xe5d5c5,0xffbd83,0xbabdc9,0xd0cabb]
    material.color.setHex(tints[i%5])
  }
  const neck=bone(dog?.04:-.037,dog?.467:.246,dog?.194:.099,base)
  const head=bone(dog?-.013:.031,dog?.118:.083,dog?.079:.069,neck)
  const tail=bone(dog?.012:-.036,dog?.447:.242,dog?-.309:-.153,base)
  const tip=bone(0,dog?-.082:.087,dog?-.092:-.047,tail)
  const feet=[]
  for(let front of [false,true])for(let s of [-1,1]){
   const x=s*(dog?(front?.083:.103):(front?.044:.055))+(dog?.04:-.039),y=dog?(front?.369:.382):.192,z=dog?(front?.181:-.254):(front?.087:-.136)
   const leg=bone(x,y,z,base)
   const knee=bone(0,-y*.539,front?(dog?-.014:-.009):-.015,leg)
   const toe=bone(0,-y*.348,0,knee)
   const contact=ao(obj,x,.004,z,dog?.171:.111,dog?.235:.132,.65)
   feet.push({leg,knee,toe,s,front,contact})
  }
  tag(neck,dog,i)
  if(!dog){
   const frill=group(head,.071,.002,.038)
   frill.rotation.y=1.065
   let whisker=mat(0xecdabc,.801,0,{transparent:true,opacity:.81})
   for(let s of [-1,1])for(let j=0;j<4;j++)rod(frill,[.013*s,-.003*j,.009],[s*(.065+.01*j),.01-.011*j,.021+.005*j],.00047,whisker,4,.0001)
   if(i===0){
    const crown=group(head,.007,.068,.007)
    crown.scale.setScalar(.491)
    crown.rotation.z=-.124;crown.rotation.x=.067
    const gold=mat(0xe9b638,.36,.625),coat=mat(0x452139,.741)
    cyl(crown,0,.006,0,.076,.025,coat,24,.073)
    ring(crown,0,.002,0,.078,.006,gold,24).rotation.x=PI*.5
    for(let j=0;j<7;j++){
      let a=j*PI*2/7
      const b=group(crown,.068*sin(a),.018,.068*cos(a))
      b.rotation.y=a;cyl(b,0,.011,0,.021,.043,gold,5,.003)
      oval(b,0,.034,0,.006,.006,.006,j%2?0x8c2242:0x43c587,8)
    }
    pack(crown)
   }
  }
  let look=0
  pose=(t,dt,walk,phase,jump,ang,attentive)=>{
    const w=clamp(walk),beat=phase+PI*.5
    const pounce=clamp(jump),run=clamp(walk-1)
    look=T.MathUtils.damp(look,clamp(ang,-1.02,1.02),12,dt)
    base.position.y=w*(dog?.022:.012)*(-.357-.66*cos(2*beat))+.003*sin(3.61*t)-pounce*.028
    base.rotation.x=-pounce*.198+.041*w*sin(beat*2)
    base.rotation.z=.027*w*sin(beat)
    neck.rotation.set((attentive?-.124:0)+.043*sin(t*2.93)+w*.127,.16*look+(dog?.036:-.091),0)
    head.rotation.set(-.041*cos(t*3.91)-.081*w,.761*look+(dog?.098:-.664),.074*sin(t*1.516+i*2))
    tail.rotation.set(.109*sin(t*3.4)+pounce*.27,.163*sin(t*3.92),sin(t*(dog?9.44:3.98))*(dog?.32:.179))
    tip.rotation.set(-.091+.265*sin(t*2.3),.15*cos(t*5.6),.185*cos(t*3.9))
    for(let [j,{leg,knee,toe,s,front,contact}] of feet.entries()){
      let a=beat+(front?PI:0)+(s>0?PI:0)+(front?.247:0)+run*s*.267
      const stride=sin(a)*w,lift=max(0,cos(a))*w
      leg.rotation.x=(front?-.398:-.333)*stride+(front?.112:-.162)*lift-(front?.228:0)*pounce
      knee.rotation.x=(front?.347:-.302)*lift+.094*stride+(front?.105:-.176)*run
      toe.rotation.x=(front?-.169:.235)*lift+.077*stride
      leg.position.y=(dog?(front?.369:.382):.192)+lift*(dog?.029:.017)
      contact.position.y=shade.position.y+.0014
      contact.position.z=leg.position.z+(front?(dog?.041:.022):dog?-.051:-.016)-(leg.rotation.x+.4*knee.rotation.x+.062*toe.rotation.x)*leg.position.y
      contact.material.opacity=.69*max(0,1-2*lift-5*pounce)
      contact.visible=contact.material.opacity>.045
    }
  }
  return (x,y,z)=>{
    const chin=dog?.409:.221
    const throat=ramp(y,chin,dog?.551:.307)*ramp(z,dog?.082:.019,dog?.178:.108)
    if(throat>0){
     const h=throat*ramp(y+(dog?.39:.27)*(z-(dog?.254:.155)),dog?.516:.288,dog?.61:.348)
     return [[head,h],[neck,throat-h]]
    }
    const fur=dog?ramp(-z,.326,.406)*ramp(y,.179,.267):ramp(y,.194,.296)*ramp(-z,.131,.215)
    if(fur>0){
      const tuft=fur*(dog?ramp(-z,.4,.493):ramp(y,.306,.407))
      return [[tip,tuft],[tail,fur-tuft]]
    }
    const front=z>(dog?-.019:0)
    const side=x>(dog?(front?.034:-.013):-.027)
    const f=feet[2*Number(front)+Number(side)]
    const amount=(1-ramp(y,dog?.245:.089,dog?.397:.211))*ramp(abs(z),dog?.055:.019,dog?.16:.064)
    if(amount<.001)return
    const bend=amount*(1-ramp(y,dog?.133:.064,dog?.23:.128))
    const toe=bend*(1-ramp(y,dog?.036:.018,dog?.075:.056))
    return [[f.leg,amount-bend],[f.knee,bend-toe],[f.toe,toe]]
  }
 })
 if(!dog)obj.scale.setScalar([1.077,.97,.916,.96,1.021][i%5])
 return {obj,shade,body,pose(...x){pose(...x)}}
}
export function pigeon(w,i){
 const obj=group(w.live),shadow=ao(obj,0,.005,.021,.287,.416,.65)
 let pose=()=>{}
 const model=bind(w,obj,'pigeon',0,.877126,.158,({base,bone,material})=>{
  material.color.setHex([0xf7f8f9,0xa1afbd,0xc4c9cf,0xfedabd,0xf8f7f8,0xafacbf,0xdbdee0][i%7])
  const body=bone(0,.065,.025,base),neck=bone(0,.091,.033,body),head=bone(0,.066,.031,neck)
  const leg1=bone(.026,.047,.017,base),leg2=bone(-.026,.047,.017,base)
  pose=(t,n,walk,watch,phase)=>{
   const nod=sin(t*6+i*3)
   body.rotation.x=n*.881+.027*nod+walk*.1
   body.position.y=.063-n*.005+abs(nod)*.006*walk
   neck.rotation.x=n*.365+.064*cos(phase)-watch*.173
   neck.position.z=.036-.008*walk*cos(phase*2)
   head.rotation.y=(.159*sin(phase*.67)+.265*sin(phase*1.2))*max(0,1-n*1.6)
   head.rotation.x=.425*n-.07*sin(phase*.47)
   head.rotation.z=watch*.27
   leg1.rotation.x=.39*walk*sin(phase*4.3)
   leg2.rotation.x=-leg1.rotation.x
  }
  return (x,y,z)=>{
    const b=ramp(y,.024,.056)
    if(z<-.005)return [[body,1]]
    const n=ramp(y,.122,.182),h=ramp(y,.182,.221)
    if(n)return [[body,1-n],[neck,n-h],[head,h]]
    return [[body,b],[x>.006?leg1:leg2,1-b]]
  }
 })
 return {obj,pose(...params){pose(...params)}}
}
export function rook(w,i){
 const obj=group(w.live),shadow=ao(obj,0,.003,0,.439,.634,.502)
 let step=()=>{},beak=null
 loadCharacter(w,'hood',(source,clips)=>{
   const actor=cloneRig(source)
   actor.traverse(o=>{
    if(o.isSkinnedMesh){o.frustumCulled=false;w.cleanup.push(()=>o.skeleton.dispose())}
    if(o.isBone&&o.name==='head')beak=o
   })
   const mixer=new T.AnimationMixer(actor)
   const clipsByName=Object.fromEntries(clips.map(c=>[c.name,mixer.clipAction(c)]))
   let state='',old=null
   step=(dt,flight,fast,nibble)=>{
     const name=flight?'fly':nibble?'peck':'idle'
     if(name!==state){
       if(old)old.fadeOut(.164)
       const act=clipsByName[name];act.reset().play()
       if(old)act.fadeIn(.169)
       old=act;act.time=.03+(i*.032%act.getClip().duration)
       state=name
     }
     mixer.update(dt*(fast?1.466:1))
     shadow.visible=!flight
     actor.rotation.x=T.MathUtils.damp(actor.rotation.x,flight?.404:0,17,dt)
     actor.position.y=T.MathUtils.damp(actor.position.y,flight?.119:0,18,dt)
   }
   w.cleanup.push(()=>{mixer.stopAllAction();mixer.uncacheRoot(actor)})
   obj.add(actor);step(.07,false,false)
 })
 return {obj,step(...args){step(...args)},beak:()=>beak}
}
