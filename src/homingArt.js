import * as T from 'three'
import {V,TAU,PI,box,block,mesh,cyl,ring,rod,oval,pipe,grid,group,mat,ao,pack,rng,textured,mix,plane,glow} from './geo'
import {cloth,metal,grain,curved} from './details'
import {nestLining} from './wildNest'
import {Bird} from './birds'
import {Rig} from './rig'
import {paintLabel} from './postalArt'
import {sfx} from './sound'
import {wrapAngle,distance} from './reserveRules'
import {equipped} from './rescueRules'
import {travel,route,restNames,seats,segment,perchAt} from './homingRules'
const {sin,cos,min,max,abs,exp}=Math
const cord=0x975d38,pin=0xdaab76,iron=0x494335,white=0xe9dec4
function nest(w){
  const [x,y,z]=route[0]
  const root=group(w.live,x,33,z)
  const random=rng(29411)
  const bark=textured('bark_brown_01',0x9d6b50,.883,.847)
  const straw=mat(0xe4bd88,.868,.012,{map:grain('matte')})
  const colors=[0xbe7942,0xaa8160,0xba8056,0xc8a574,0x79492c,0x67361f,0xdcb981]
  const profile=[[.001,-.012],[.55,.018],[.721,.067],[.892,.207],[.91,.322],[.79,.393],[.59,.336],[.52,.325],[0,.327]]
  const base=grid(53,profile.length-1,(t,q,k,j)=>{
     const a=t*TAU,r=profile[j][0]+.011*cos(a*9),h=profile[j][1]+.019*r*sin(a*7)
     return {p:[r*cos(a),h,r*sin(a)],uv:[t*6,q*1.37]}
  },true)
  bark.side=T.DoubleSide
  mesh(root,base,bark)
  for(let i=0;i<159;i++){
     const t=random()*TAU,level=random(),len=random()*1.776+.625
     const stem=[],size=.007+random()*.0192
     const base=.66+.214*Math.sqrt(1-(level-.53)**2*3.05)
     for(let j=0;j<=7;j++){
        let a=t+j/7*len
        let r=base+.029*cos(a*13.2)+random()*.06
        stem.push([r*cos(a),.081+.305*level+.017*sin(a*8)+.061*(random()-.5),r*sin(a)])
     }
     pipe(root,stem,size,colors[i%7],11,5)
     if(i%5===0){
        let cap=stem[6],fork=[cap[0]*1.196,cap[1]+.051,cap[2]*1.16]
        rod(root,cap,fork,size*.61,colors[(i+4)%7],5,size*.42)
     }
  }
  const down=group(root,0,.013,0)
  down.scale.set(.751,.715,.751)
  nestLining(down,null,random)
  pack(root)
  const snow=mat(0xc1d1d7,.932,.063,{map:grain('matte')})
  for(let j=0;j<16;j++){
     let a=j*TAU/16,r=.86+random()*.107
     let lump=oval(root,r*cos(a),-.001,r*sin(a),.163+.13*random(),.07+.098*random(),.354,snow,9)
     lump.rotation.y=-a
     if(j%2===0){
        const high=.379
        w.hit(x+.747*cos(a),33.228,z+.747*sin(a),.454,.304,.444)
     }
  }
  pack(root)
  ao(root,0,.004,0,2.96,2.88,.719)
  w.hit(x,33.166,z,1.293,.348,1.264)
  w.perch([x-.48,33.386,z+.721],[x+.491,33.386,z+.721],'Тёплое гнездо')
  w.perch([x-.48,33.386,z-.721],[x+.491,33.386,z-.721],'Гнездо на перевале')
  w.perch([x+.72,33.386,z-.491],[x+.72,33.386,z+.461],'Лоза на краю гнезда')
  return root
}
function pennant(g,idx,x,y,z,night){
  const post=group(g,x,y,z)
  const wood=mat(0x995326,.691,.315,{map:grain('brass')})
  const h=idx===0?2.012:1.063
  cyl(post,0,h*.5,0,.024,h,wood,12,.021)
  for(let a of [.03,.23,h-.063,h-.282]){
    cyl(post,0,a,0,.031,.039,0x91622f,14)
    ring(post,0,a+.006,0,.032,.003,white,13).rotation.x=PI/2
  }
  oval(post,0,h+.017,0,.034,.041,.034,0xdca546,13)
  pack(post)
  const c=mat(0xe6482d,.88,.01,{map:grain('silk'),side:T.DoubleSide,emissive:0xbc2b1b,emissiveIntensity:.18})
  let geo=grid(21,6,(u,v)=>({p:[u,-v*.318,0]}))
  const fabric=mesh(post,geo,c,0,h-.009,0)
  const pos=geo.attributes.position
  fabric.frustumCulled=false
  return (t,bright)=>{
     const rate=1.861*idx+t*3.43
     for(let j=0;j<7;j++)for(let i=0;i<22;i++){
       const u=i/21,v=j/6
       pos.setXYZ(j*22+i,u*(.781-.201*(.5-abs(v-.5))*2)+.018,
          -.079*u-.303*v+.047*u*sin(5.171*u-rate*.731),
          (.04+.089*u)*sin(u*9.084-rate)*Math.min(1,u*4)+.014*v*sin(9*u+4*v-rate*.634))
     }
     pos.needsUpdate=true;geo.computeVertexNormals()
     c.emissiveIntensity=bright?.521+.216*sin(6.1*t):.034
  }
}
function waypoint(w,i,high){
   const [x,y,z]=route[i]
   let g=group(w.live,x,y,z),flag
   const brass=metal(0xc99b63,.471,.649)
   let light
   if(!i){
      let base=33-y
      flag=pennant(g,i,.998,base,-1.434)
      w.hit(x+.998,y+base+.96,z-1.434,.064,1.97,.066)
      light=glow(g,.99,base+2.1,-1.43,1.74,0xff9147,.25)
   }else{
      const branch=group(g)
      const oak=textured('bark_brown_02',0xd2a680,.786,.692)
      const amber=mat(0xc98b4f,.843,.267,{map:grain('matte')})
      const pole=(x0,z0)=>{
        let foot=(w.terrain?.(x+x0,z+z0)??y-5)-y-.77
        rod(branch,[x0,foot,z0],[x0,-.058,z0],.114,oak,12,.075)
        rod(branch,[x0,-.979,z0],[x0-Math.sign(x0)*.764,-.105,z0],.044,amber,9)
        w.hit(x+x0,y+foot/2-.043,z+z0,.199,-foot-.074,.19)
        for(let k=0;k<6;k++){
           const r=ring(branch,x0,-.158-k*.024,z0,.085,.015,cord,13)
           r.rotation.x=PI*.5
        }
      }
      pole(-1.538,0);pole(1.424,0)
      rod(branch,[-1.879,-.063,0],[1.812,-.063,0],.069,oak,17,.059)
      w.hit(x-.033,y-.064,z,3.676,.124,.127)
      const paint=mat(0xa83824,.736,.267,{map:grain('brass')}),stripe=mat(0xf4e0b4,.599,.152)
      for(let k of [-1,1])for(let j=0;j<6;j++){
        const a=k*(1.516+j*.056)
        rod(branch,[a,-.058,0],[a+.055*k,-.058,0],.0696,j%2?stripe:paint)
      }
      box(branch,-.139,-.522,-.005,.91,.363,.06,amber,.011)
      const panel=paintLabel('post17-'+i,589,227,(ctx,W,H)=>{
        ctx.fillStyle='#3c5141';ctx.fillRect(0,0,W,H)
        ctx.fillStyle=ctx.strokeStyle='#ffe8ab';ctx.lineWidth=5;ctx.strokeRect(9,9,W-18,H-18)
        ctx.font='bold 51px Georgia';ctx.textAlign='center'
        ctx.fillText('СТОЯНКА  0'+i,W/2,84)
        ctx.font='60px Georgia';ctx.fillText(restNames[i],W/2,168,W-51)
      })
      for(let side of [1,-1]){
        plane(branch,-.139,-.522,.032*side,.892,.341,panel).rotation.y=side>0?0:PI
        curved(branch,[[side*.328-.141,-.372,-.048],[side*.319-.141,.018,-.048],[side*.322-.141,.018,.061],[side*.328-.141,-.372,.051]],.0096,cord,9)
      }
      w.hit(x-.139,y-.516,z,.905,.364,.065)
      w.perch([x-.613,y,z],[x-.281,y,z],restNames[i])
      w.perch([x+.293,y,z],[x+1.29,y,z],'Пост · '+restNames[i])
      flag=pennant(g,i,1.433,-.09,-.012)
      w.hit(x+1.433,y+.418,z-.011,.062,1.076,.059)
      pack(branch)
      light=glow(g,1.431,1.027,-.011,1.62,0xffbb58,.43)
   }
   return {g,flag,light}
}
function nameBand(bird){
    const band=group(bird.feet[1],-.003,-.084,.013)
    const ruby=metal(0xc32010,.361,.415),gold=metal(0xe09843)
    cyl(band,0,0,0,.024,.031,ruby,22)
    for(let k of [-1,1])cyl(band,0,k*.016,0,.0248,.003,gold,23)
    const ink=paintLabel('number17',230,141,(c,W,H)=>{
       c.fillStyle='#af2517';c.fillRect(0,0,W,H)
       c.fillStyle='#fff5d6';c.textAlign='center';c.font='bold 124px Arial';c.fillText('17',115,117)
    })
    for(let j=0;j<3;j++){
       let a=j*TAU/3+.196
       mesh(band,grid(10,1,(u,v)=>{const ang=a+(u-.5)*1.39;return {p:[.0245*sin(ang),.024*(v-.5),.0245*cos(ang)],uv:[u,v]}}),ink)
    }
    pack(band)
}
function cast(w,id){
   let adult=id===1,mama=id===2
   const bird=adult?new Rig(w.live,0,0):new Bird(w.live,2)
   if(adult)nameBand(bird)
   if(!id)bird.obj.scale.setScalar(.786)
   const shade=ao(w.live,0,0,0,adult?.418:.278,adult?.362:.244,.518)
   let set=false
   const cue=(t,a,volume)=>{
      bird.move(a,t)
      if(a==='call')sfx('call',bird.b,volume)
      if(a==='peck')sfx('peck',bird.b,volume)
   }
   return {bird,cue,
    frame(g,dt,q,active){
       const t=g.t
       shade.visible=bird.obj.visible=active
       if(!active){set=false;return}
       const fly=q.fly
       let r=bird.obj.rotation
       bird.obj.position.fromArray(q.p)
       if(!set){r.y=q.yaw;set=true}
       r.y+=wrapAngle(q.yaw-r.y)*(1-exp(-13.11*dt))
       const perched=!q.fly&&q.sit
       shade.visible=!q.fly&&!perched
       shade.position.copy(bird.obj.position);shade.position.y+=.019
       const beat=adult?18.133:28.49
       const state=fly?
        {phase:t*beat,rate:beat,span:1,path:q.pitch,bank:q.roll,cruise:q.cruise,brake:q.flare,landing:q.flare}:
        {perch:perched,look:sin(t*.847+id)*.426,span:1}
       const glide=fly?min(1,q.glide*(adult?1.122:.842)):0
       bird.update(t,dt,fly,false,false,q.pitch||0,q.roll||0,glide,q.flare||0,state)
    },
    dispose(){bird.dispose()}
   }
}
export function homingCast(w){
   let hill=nest(w)
   let posts=route.slice(0,seats).map((_,i)=>waypoint(w,i))
   const flock=[]
   let lastCue='',wasNear=false,greeted=0
   const mother=[.271,6.486,-10.145]
   const get=k=>flock[k]||(flock[k]=cast(w,k))
   let along=0
   return {posts,flock,hill,clear(){for(let bird of flock)bird?.dispose()},
     frame(g,dt,o,now,showGroup){
       const t=g.t,f=g.flight.p
       const k=o.stops
       hill.visible=f.distanceToSquared(hill.position)<48**2
       for(let [i,{g:root,flag,light}] of posts.entries()){
         root.visible=f.distanceToSquared(root.position)<44**2
         if(!root.visible)continue
         const lit=equipped(o)&&i===(k+(o.departed?1:0))
         flag(t,lit);light.visible=lit
         if(lit)light.material.opacity=.372+.151*sin(t*5.131+i)
       }
       if(!equipped(o))return
       const chick=travel(o,now,false),friend=travel(o,now,true)
       const d=f.distanceTo(V(...chick.p))
       const near=showGroup||d<34.84
       if(near||wasNear){
         const a=get(0),b=get(1)
         let sit=k>0&&k<seats&&!o.departed
         chick.sit=sit;friend.sit=sit
         if(!o.train&&g.t>greeted+8.651&&d<15.83){
            b.cue(t,'wave',.48);b.cue(t,'call',.48);greeted=t
         }
         if(o.train===1&&o.tutors.length&&o.startCall&&d<8.77){
           const q=segment(o,now)
           let next=o.startCall+'_'+q.n
           if(lastCue!==next&&q.act){
             a.cue(t,q.act,.651)
             if(q.act==='call')a.cue(t,'wave',.412)
             lastCue=next
           }
         }
         if(o.departed&&along!==o.departed&&chick.fly){
            along=o.departed;sfx('jump',2,.61)
         }
         a.frame(g,dt,chick,near)
         b.frame(g,dt,friend,near)
       }
       wasNear=near
       const visit=showGroup||f.distanceToSquared(V(...mother))<19**2
       if(visit||flock[2]){
         let happy=k===seats
         let motion={p:mother,yaw:happy?.937:-.917,fly:false}
         get(2).frame(g,dt,motion,visit)
       }
     },
     cheer(g){
       if(!flock.length)return
       flock[0]?.cue(g.t,'call',.492)
       flock[1]?.cue(g.t,'wave',.734)
       flock[2]?.cue(g.t,'preen',.3)
     }
   }
}
