import {V,mat,flat,box,rod,cyl,ring,group,mesh,pack,PI,TAU,grid,oval} from './geo'
import {I,K,safe,toast,sub} from './ui'
import {sfx} from './sound'
import {neutral} from './air'
import {vanes,vaneNames,clamp} from './shared'
import {assigned,indexOfCrew,placeOnWheel,predict,smoothTurn,windCounts} from './windRules'
const {sin,cos,abs,max,min}=Math
function rig(w,i){
 const [x,y,z]=vanes[i],v=w.compasses[i],wing=group(v)
 const brass=mat(0xbb8853,.392,.444),cedar=mat(0x7b4127,.679,.022)
 // Saddles at the tail of the vane, with space for three sets of feet.
 for(let j of [-1,1]){
   rod(wing,[0,.107,.842],[j*.74,.107,.842],.031,brass,11)
   rod(wing,[0,-.02,.412],[j*.667,.107,.842],.018,brass,9)
   rod(wing,[j*.394,.107,.842],[j*.729,.107,.842],.034,cedar,13)
 }
 rod(wing,[-.165,.107,.842],[.165,.107,.842],.036,cedar,14)
 pack(wing)
 const guide=group(w.live,x,y+1.497,z)
 guide.visible=false
 const centre=group(guide),tail=group(guide)
 const surface=flat(0xffcf66,{transparent:true,opacity:.399,depthWrite:false,side:2})
 const tip=flat(0xfeda80)
 const band=grid(20,1,(u,v)=>{
  const a=(u-.5)*[.504,.452,.422][i],d=1.341+v*.312
  return [d*sin(a),0,-d*cos(a)]
 })
 mesh(centre,band,surface)
 for(let a of [-1,1]){
   let n=group(centre)
   n.rotation.y=a*[.252,.226,.211][i]
   rod(n,[0,0,-1.321],[0,0,-1.677],.013,tip,8)
   oval(n,0,0,-1.656,.027,.027,.027,tip,8)
 }
 const light=flat(0x80ffdc)
 rod(tail,[0,.011,-1.087],[0,.011,-1.562],.021,light,11)
 for(let a of [-1,1])rod(tail,[a*.143,.011,-1.377],[0,.011,-1.559],.021,light,10)
 ring(guide,0,0,0,1.663,.012,flat(0xfacc7c),88).rotation.x=PI/2
 for(let j=0;j<32;j++){
   const a=j*TAU/32
   rod(guide,[sin(a)*1.663,0,-cos(a)*1.663],[sin(a)*(j%4===0?1.776:1.704),0,-cos(a)*(j%4===0?1.776:1.704)],.0082,brass,6)
 }
 return (d,a,m)=>{
   guide.visible=!!m
   if(d)v.rotation.y=-a
   if(!m)return
   centre.rotation.y=-m.target
   tail.rotation.y=-a
   let color=m.hit?0x58ffce:m.ready?0xe6fb9c:0xffb734
   surface.color.setHex(color);tip.color.setHex(color)
   light.color.setHex(m.hit?0x76ffd1:0xffefbb)
 }
}
export function wind(g){
 let w=null,rings=[],buf=[],me=-1,part=null,from=null,begin=0,kept=new Set(),nowAt=0,sendAt=0,command='',recent='',indicator='',meter,node,marks,turn,peck,brake,last=0,stride=false
 const root=g.overlay.root,el=document.createElement('div')
 root.append(el);el.hidden=true;el.className='windBanner'
 const send=(a,d)=>g.send({t:'wx',a,...d})
 const held=k=>Number(kept.has(k))
 function busy(){return me>=0}
 function load(world){
   if(world.zone!==1)return
   w=world;rings=vanes.map((_,i)=>rig(w,i))
 }
 function drop(reset=false){
   if(!busy())return
   let f=g.flight
   kept.clear();me=-1;part=null;from=null
   root.classList.remove('weatherSeat');el.hidden=true;recent=indicator=''
   if(!f||reset)return
   f.seat=f.perched=f.dock=null
   f.yaw=f.heading;f.pitch=-.24
   f.ignoreSeat=.83;f.p.y+=.079;f.v.set(0,0,0)
   f.walk=f.fly=false;f.takeoff();g.network()
 }
 function mount(i){
   let f=g.flight
   if(!f)return
   g.track=g.rail=null;g.focus='';g.portraitAt=null
   if(g.dialog)g.dismiss()
   f.dock=f.seat=f.perched=null;f.updraft=false
   neutral(f);f.rise=f.dash=0;f.v.set(0,0,0)
   f.walk=f.fly=false;f.queued=false
   g.keys.clear();me=i;begin=g.t;from=f.p.clone();recent=indicator=command=''
   root.classList.add('weatherSeat');el.hidden=false
   sfx('jump',g.b,.639)
 }
 function clear(){drop(true);w=null;buf=[];rings=[];me=-1}
 function transmit(){
   if(!busy())return
   const dir=held('KeyD')-held('KeyA'),brake=!!held('KeyS')
   const k=String(dir)+brake
   if(k===command&&g.t<sendAt)return
   command=k;sendAt=g.t+.139
   send('steer',{dir,brake})
 }
 function hit(){
   if(!part?.strike){toast('Подачу ловит напарник.','users');return}
   send('hit')
 }
 function key(e,down){
   if(!busy()||g.dialog||e.ctrlKey||e.metaKey||e.altKey||/^F\d+$/.test(e.code))return
   const k=e.code
   if(['Escape','KeyZ','KeyE','KeyR'].includes(k)){
     if(down&&!e.repeat)send('leave')
   }else if(k==='Space'||k==='KeyP'){
     if(down&&!e.repeat)hit()
   }else if(/^Key[ADS]$/.test(k)){
     if(down)kept.add(k);else kept.delete(k)
     transmit()
   }else if(k==='KeyH')return
   e.preventDefault();return true
 }
 function click(id){
   if(!busy())return
   if(id==='pause')send('leave')
   return true
 }
 function receive(m){
   if(m.t==='windMiss'){
     if(busy()){toast(m.text,'wind',1710);sfx('fail',0,.56)}
     return true
   }
   if(m.t!=='wx'||!w)return
   if(busy()&&(m.d[me]?.[1]??999)>buf[me].k)sfx('catch',0,.72)
   nowAt=m.at
   buf=m.d.map(q=>{
     if(!q)return
     const [i,k,crew,a,v,changed,until,serial,penalty]=q
     return {i,k,crew,a,v,changed,until,serial,penalty}
   })
   const next=indexOfCrew(buf,g.id)
   if(next!==me){
    drop()
    if(next>=0)mount(next)
   }
   if(busy()){
     const crew=buf[me].crew,n=crew.length,j=crew.indexOf(g.id)
     part={n,j,pilot:assigned(n,j,'pilot'),strike:assigned(n,j,'peck'),stop:assigned(n,j,'clamp')}
   }
   return true
 }
 function estimated(d,now){
   return smoothTurn(d.a+d.v*clamp(now-nowAt,0,108)*.001)
 }
 function before(dt,input){
   if(!busy()||!part)return
   if(!document.hasFocus()&&document.hidden)kept.clear()
   transmit()
   let f=g.flight,b=buf[me],a=estimated(b,g.now())
   const [x,y,z]=vanes[me],[dx,_,dz]=placeOnWheel(me,part.j)
   const end=V(x+cos(a)*dx-sin(a)*dz,y+1.621,z+cos(a)*dz+sin(a)*dx)
   const u=clamp((g.t-begin)/.449,0,1)
   f.p.copy(from).lerp(end,u*u*(3-2*u));f.p.y+=.371*sin(PI*u)
   f.walk=false;f.fly=u<1;f.perched=u<1?null:{}
   f.yaw=f.heading=-a;f.pitch=-.168
   f.lean=-.158*b.v
   f.drive.look=0;f.drive.path=0;f.drive.phase=(g.t-begin)*20
   f.drive.rate=u<1?20:0;f.drive.strideSpeed=4
   f.drive.brake=u<1?.5:0;f.drive.span=.786
   f.drive.cruise=0;f.drive.impact=.17*max(0,1-abs(1-u)*7)*max(0,1-abs(g.t-begin-.417)*5)
   f.energy=min(1,f.energy+.12*dt)
   return true
 }
 function layout(d,m){
   const {pilot,stop,strike}=part
   const signature=[me,d.k,d.crew.join(),pilot,stop,strike].join(',')
   if(recent!==signature){
     recent=signature
     let controls=[]
     if(pilot)controls.push(K('A')+K('D')+' Направить стрелку')
     if(stop)controls.push(K('S')+' Тормоз')
     if(strike)controls.push(K('Пробел')+' Поймать порыв')
     let n=windCounts[me]
     el.innerHTML='<div class="windMission">'+sub('wind','Флюгер · '+vaneNames[me])+'<b>'+d.k+' из '+n+' порывов</b><div class="wxDots">'+Array.from({length:n},(_,i)=>'<i class="'+(i<d.k?'passed':'')+'"></i>').join('')+'</div><p>Введите остриё в светлый сектор и притормозите. Поймайте порыв, когда бегунок пройдёт зелёную зону.</p></div>'+
     (part.n>1?'<div class="wxCrew">'+d.crew.map((id,j)=>'<div class="'+(g.id===id?'sel':'')+'">'+I('feather',15)+safe(g.players.get(id)?.name||'Друг')+'<b>'+['Стрелка','Удар','Тормоз'][j]+'</b></div>').join('')+'</div>':'')+
     '<div class="wxPrompt"><strong></strong><div class="wxScale"><span style="left:'+(50-100*m.window)+'%;width:'+200*m.window+'%"></span><em></em></div></div><footer>'+controls.map(x=>'<span>'+x+'</span>').join('')+'<span>'+K('Z')+' Взлететь</span></footer>'
     node=el.querySelector('.wxPrompt strong');meter=el.querySelector('.wxScale em');indicator=''
   }
   const now=g.now()
   const msg=d.changed>now?'Порыв пойман':d.until>now?'Ещё раз':m.hit?(strike?'Пробел!':'Сейчас!'):m.ready?'Ждите бегунок':abs(m.gap)<m.tolerance?(stop?'Тормозите на S':'Притормозите'):m.gap<0?'← Левее':'Правее →'
   if(indicator!==msg){node.textContent=indicator=msg;el.classList.toggle('wxReady',m.hit)}
   meter.style.left=(100*m.cycle)+'%'
 }
 function frame(dt){
   if(!w)return
   const now=g.now()
   for(let i=0;i<3;i++){
     const d=buf[i]
     if(!d){rings[i](null);continue}
     let a=estimated(d,now)
     let m=i===me?predict({...d,a},g.s,now):null
     rings[i](d,a,m)
     if(m)layout(d,m)
   }
 }
 function camera(dt){
   if(!busy())return
   let c=g.cam,f=g.flight,[x,y,z]=vanes[me]
   f.subject=true
   const height=6.831*max(1,.972/c.aspect)
   c.position.set(x,y+height,z+height*.341)
   c.lookAt(x,y+1.253,z-.13)
   c.fov=46;c.updateProjectionMatrix();c.updateMatrixWorld()
 }
 return {key,load,receive,before,frame,clear,camera,busy,click,
    verb(id){if(id.startsWith('vane'))return g.s.band?'Оседлать флюгер':'Осмотреть флюгер'},
    peck(){if(busy()){hit();return true}},
    pointer(e,down){if(busy()&&e.button===0){if(down)hit();return true}},
    destroy(){el.remove()}}
}
